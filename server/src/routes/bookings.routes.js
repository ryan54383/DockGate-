import { Router } from 'express';
import { z } from 'zod';
import { BOOKING_STATUS, PERSISTED_BOOKING_STATUSES } from '../constants/bookingStates.js';
import { ROLES } from '../constants/roles.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { createRateLimiter } from '../middleware/rateLimit.js';
import { Bay, Booking, BookingEvent, DOCK_TYPES, VEHICLE_TYPES } from '../models/index.js';
import {
  autoExpireNoShows,
  createSupplierBooking,
  transitionBookingStatus,
  updateSupplierBookingVehicle,
} from '../services/bookingService.js';
import { getUtcDayRange, normalizePlate } from '../utils/dateUtils.js';
import { AppError, asyncHandler } from '../utils/errors.js';

const router = Router();
const bookingWriteLimiter = createRateLimiter({ windowMs: 60_000, max: 30 });

const createBookingSchema = z
  .object({
    bayId: z.string().min(1).optional(),
    warehouseId: z.string().min(1).optional(),
    dockType: z.enum(DOCK_TYPES).optional().default('STANDARD'),
    slotStart: z.string().datetime(),
    plateNumber: z.string().min(2).max(24),
    driverName: z.string().min(2).max(100),
    driverPhone: z.string().max(30).optional().default(''),
    vehicleType: z.enum(VEHICLE_TYPES).optional().default('20ft Container'),
    poNumber: z.string().max(60).optional().default(''),
    cargoType: z.string().max(100).optional().default('General Palletized'),
    notes: z.string().max(500).optional().default(''),
  })
  .refine((v) => Boolean(v.bayId || v.warehouseId), {
    message: 'Either bayId or warehouseId is required',
  });

const updateVehicleSchema = z.object({
  plateNumber: z.string().min(2).max(24).optional(),
  driverName: z.string().min(2).max(100).optional(),
  driverPhone: z.string().max(30).optional(),
  vehicleType: z.enum(VEHICLE_TYPES).optional(),
});

const rejectSchema = z.object({
  rejectionReason: z.string().trim().min(3).max(500),
});

const optionalNoteSchema = z.object({
  note: z.string().trim().max(500).optional().default(''),
});

const batchApproveSchema = z.object({
  bookingIds: z.array(z.string().min(1)).min(1).max(50),
});

/**
 * GET /api/bookings?page=1&limit=25&status=...&date=YYYY-MM-DD&search=...
 */
router.get(
  '/',
  requireAuth,
  requireRole(ROLES.SUPPLIER, ROLES.SUPERVISOR),
  asyncHandler(async (req, res) => {
    const query = {};

    if (req.user.role === ROLES.SUPPLIER) {
      query.supplierId = req.user._id;
    } else if (req.user.role === ROLES.SUPERVISOR) {
      query.warehouseId = req.user.warehouseId;
      await autoExpireNoShows(req.user.warehouseId);
    }

    if (req.query.status) {
      if (!PERSISTED_BOOKING_STATUSES.includes(req.query.status)) {
        throw new AppError(400, 'Invalid booking status filter', 'INVALID_STATUS');
      }
      query.status = req.query.status;
    }

    if (req.query.date) {
      const range = getUtcDayRange(req.query.date);
      if (!range) {
        throw new AppError(400, 'date must be in YYYY-MM-DD format', 'INVALID_DATE');
      }
      query.slotStart = { $gte: range.start, $lte: range.end };
    }

    if (req.query.search) {
      const raw = String(req.query.search).trim();
      const norm = normalizePlate(raw);
      if (norm) {
        const fuzzyPlate = norm
          .split('')
          .map((c) => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
          .join('[\\s-]*');
        const safeRaw = raw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        query.$or = [
          { plateNumber: { $regex: fuzzyPlate, $options: 'i' } },
          { poNumber: { $regex: safeRaw, $options: 'i' } },
          { gatePassCode: { $regex: safeRaw, $options: 'i' } },
          { driverName: { $regex: safeRaw, $options: 'i' } },
        ];
      }
    }

    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 25, 1), 100);
    const skip = (page - 1) * limit;

    let dbQuery = Booking.find(query)
      .populate('bayId', 'bayCode name dockType')
      .populate('warehouseId', 'code name')
      .sort({ slotStart: -1 })
      .skip(skip)
      .limit(limit);

    if (req.user.role === ROLES.SUPERVISOR) {
      dbQuery = dbQuery.populate('supplierId', 'name companyName email');
    }

    const summaryPromise =
      req.user.role === ROLES.SUPERVISOR
        ? Promise.all([
            Booking.countDocuments({
              warehouseId: req.user.warehouseId,
              status: BOOKING_STATUS.REQUESTED,
            }),
            Booking.countDocuments({
              warehouseId: req.user.warehouseId,
              status: BOOKING_STATUS.CHECKED_IN,
            }),
          ])
        : Promise.resolve([0, 0]);

    const [bookings, total, [pendingCount, atDockCount]] = await Promise.all([
      dbQuery.lean(),
      Booking.countDocuments(query),
      summaryPromise,
    ]);

    res.json({
      bookings,
      summary: { pendingCount, atDockCount },
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(Math.ceil(total / limit), 1),
      },
    });
  })
);

router.get(
  '/open-challans',
  requireAuth,
  requireRole(ROLES.SUPPLIER),
  asyncHandler(async (req, res) => {
    const defaults = [
      { poNumber: 'PO-2026-9041', label: 'PO-2026-9041 · Electronics' },
      { poNumber: 'CH-2026-1182', label: 'CH-2026-1182 · Palletized' },
      { poNumber: 'LR-8832-MUM', label: 'LR-8832-MUM · Spare Parts' },
    ];
    const active = await Booking.find({
      supplierId: req.user._id,
      status: { $in: ['REQUESTED', 'APPROVED', 'CHECKED_IN'] },
    })
      .select('poNumber')
      .lean();
    const used = new Set(active.map((b) => b.poNumber));
    res.json({
      challans: defaults.filter((c) => !used.has(c.poNumber)),
    });
  })
);

router.post(
  '/',
  bookingWriteLimiter,
  requireAuth,
  requireRole(ROLES.SUPPLIER),
  asyncHandler(async (req, res) => {
    const payload = createBookingSchema.parse(req.body);
    const booking = await createSupplierBooking({
      supplierUser: req.user,
      ...payload,
    });
    res.status(201).json({ booking });
  })
);

router.patch(
  '/:id/vehicle',
  requireAuth,
  requireRole(ROLES.SUPPLIER),
  asyncHandler(async (req, res) => {
    const payload = updateVehicleSchema.parse(req.body);
    const booking = await updateSupplierBookingVehicle({
      bookingId: req.params.id,
      supplierUser: req.user,
      ...payload,
    });
    res.json({ booking });
  })
);

router.patch(
  '/:id/reschedule',
  requireAuth,
  requireRole(ROLES.SUPPLIER),
  asyncHandler(async (req, res) => {
    const { slotStart } = z
      .object({ slotStart: z.string().datetime() })
      .parse(req.body || {});
    const booking = await Booking.findById(req.params.id);
    if (!booking) throw new AppError(404, 'Booking not found', 'NOT_FOUND');
    if (String(booking.supplierId) !== String(req.user._id)) {
      throw new AppError(403, 'You can only reschedule your own bookings', 'FORBIDDEN');
    }
    if (![BOOKING_STATUS.REQUESTED, BOOKING_STATUS.APPROVED].includes(booking.status)) {
      throw new AppError(400, 'Only upcoming bookings can be rescheduled', 'INVALID_STATE');
    }

    const newStart = new Date(slotStart);
    const newEnd = new Date(newStart.getTime() + 60 * 60 * 1000);
    const curBay = await Bay.findById(booking.bayId).lean();
    const candidates = await Bay.find({
      warehouseId: booking.warehouseId,
      dockType: curBay?.dockType || 'STANDARD',
      status: 'ACTIVE',
    }).lean();

    let openBay = null;
    for (const c of candidates) {
      const conflict = await Booking.exists({
        _id: { $ne: booking._id },
        bayId: c._id,
        slotStart: newStart,
        status: { $in: ['REQUESTED', 'APPROVED', 'CHECKED_IN'] },
      });
      if (!conflict) {
        openBay = c;
        break;
      }
    }
    if (!openBay) {
      throw new AppError(409, 'No open bay available in that time slot', 'SLOT_CONFLICT');
    }

    booking.bayId = openBay._id;
    booking.slotStart = newStart;
    booking.slotEnd = newEnd;
    await booking.save();

    await BookingEvent.create({
      bookingId: booking._id,
      warehouseId: booking.warehouseId,
      bayId: openBay._id,
      fromStatus: booking.status,
      toStatus: booking.status,
      actorId: req.user._id,
      actorRole: req.user.role,
      note: `Rescheduled slot to ${openBay.bayCode}`,
    });

    res.json({ booking });
  })
);

router.post(
  '/:id/cancel',
  requireAuth,
  requireRole(ROLES.SUPPLIER),
  asyncHandler(async (req, res) => {
    const { note } = optionalNoteSchema.parse(req.body || {});
    const booking = await transitionBookingStatus({
      bookingId: req.params.id,
      toStatus: BOOKING_STATUS.CANCELLED,
      actor: req.user,
      note: note || 'Cancelled by supplier',
    });
    res.json({ booking });
  })
);

router.post(
  '/batch-approve',
  requireAuth,
  requireRole(ROLES.SUPERVISOR),
  asyncHandler(async (req, res) => {
    const { bookingIds } = batchApproveSchema.parse(req.body);
    const results = await Promise.allSettled(
      bookingIds.map((id) =>
        transitionBookingStatus({
          bookingId: id,
          toStatus: BOOKING_STATUS.APPROVED,
          actor: req.user,
          note: 'Batch approved by supervisor',
        })
      )
    );

    const approvedCount = results.filter((r) => r.status === 'fulfilled').length;
    const failed = results
      .map((r, idx) =>
        r.status === 'rejected'
          ? { bookingId: bookingIds[idx], message: r.reason?.message }
          : null
      )
      .filter(Boolean);

    res.json({ approvedCount, failed });
  })
);

router.post(
  '/:id/approve',
  requireAuth,
  requireRole(ROLES.SUPERVISOR),
  asyncHandler(async (req, res) => {
    const { note } = optionalNoteSchema.parse(req.body || {});
    const booking = await transitionBookingStatus({
      bookingId: req.params.id,
      toStatus: BOOKING_STATUS.APPROVED,
      actor: req.user,
      note,
    });
    res.json({ booking });
  })
);

router.post(
  '/:id/reject',
  requireAuth,
  requireRole(ROLES.SUPERVISOR),
  asyncHandler(async (req, res) => {
    const { rejectionReason } = rejectSchema.parse(req.body);
    const booking = await transitionBookingStatus({
      bookingId: req.params.id,
      toStatus: BOOKING_STATUS.REJECTED,
      actor: req.user,
      rejectionReason,
    });
    res.json({ booking });
  })
);

router.post(
  '/:id/no-show',
  requireAuth,
  requireRole(ROLES.SUPERVISOR),
  asyncHandler(async (req, res) => {
    const { note } = optionalNoteSchema.parse(req.body || {});
    const booking = await transitionBookingStatus({
      bookingId: req.params.id,
      toStatus: BOOKING_STATUS.NO_SHOW,
      actor: req.user,
      note,
    });
    res.json({ booking });
  })
);

export default router;
