import { Router } from 'express';
import { z } from 'zod';
import { BOOKING_STATUS } from '../constants/bookingStates.js';
import { ROLES } from '../constants/roles.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import crypto from 'node:crypto';
import { Bay, Booking, GateEvent, DOCK_TYPES } from '../models/index.js';
import {
  autoExpireNoShows,
  transitionBookingStatus,
} from '../services/bookingService.js';
import { getUtcDayRange, normalizePlate } from '../utils/dateUtils.js';
import { asyncHandler } from '../utils/errors.js';

const router = Router();

const noteSchema = z.object({
  note: z.string().trim().max(500).optional().default(''),
});

router.use(requireAuth, requireRole(ROLES.GUARD));

function toGuardVehicleView(booking, bayCode) {
  return {
    _id: booking._id,
    bayCode: bayCode || booking.bayId?.bayCode || '',
    plateNumber: booking.plateNumber,
    driverName: booking.driverName,
    status: booking.status,
    slotStart: booking.slotStart,
    slotEnd: booking.slotEnd,
    gatePassCode: booking.gatePassCode || null,
    checkedInAt: booking.checkedInAt || null,
    completedAt: booking.completedAt || null,
  };
}

/**
 * GET /api/guard/queue
 * Strict role isolation:
 * - Only today's (UTC) APPROVED and CHECKED_IN vehicles for the guard's warehouse
 * - Projection strictly limited to plateNumber, driverName, bayCode, status (+ slot window & gatePassCode)
 * - Never exposes poNumber, cargoType, notes, or supplier details
 */
router.get(
  '/bays',
  asyncHandler(async (req, res) => {
    const bays = await Bay.find({ warehouseId: req.user.warehouseId })
      .select('_id bayCode name dockType status operatingHours')
      .sort({ bayCode: 1 })
      .lean();
    res.json({ bays });
  })
);

router.get(
  '/queue',
  asyncHandler(async (req, res) => {
    await autoExpireNoShows(req.user.warehouseId);
    const todayRange = getUtcDayRange();
    const query = {
      warehouseId: req.user.warehouseId,
      status: { $in: [BOOKING_STATUS.APPROVED, BOOKING_STATUS.CHECKED_IN] },
      slotStart: { $gte: todayRange.start, $lte: todayRange.end },
    };

    if (req.query.search) {
      const rawTerm = String(req.query.search).trim();
      const normTerm = normalizePlate(rawTerm);
      if (normTerm) {
        const fuzzyPlatePattern = normTerm
          .split('')
          .map((c) => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
          .join('[\\s-]*');
        query.$or = [
          { plateNumber: { $regex: fuzzyPlatePattern, $options: 'i' } },
          { gatePassCode: { $regex: normTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' } },
        ];
      }
    }

    const [bookings, completedBookings] = await Promise.all([
      Booking.find(query)
        .select(
          '_id bayId plateNumber driverName status slotStart slotEnd gatePassCode checkedInAt completedAt'
        )
        .populate('bayId', 'bayCode')
        .sort({ slotStart: 1 })
        .lean(),
      Booking.find({
        warehouseId: req.user.warehouseId,
        status: { $in: [BOOKING_STATUS.COMPLETED, BOOKING_STATUS.NO_SHOW] },
        slotStart: { $gte: todayRange.start, $lte: todayRange.end },
      })
        .select(
          '_id bayId plateNumber driverName status slotStart slotEnd gatePassCode checkedInAt completedAt'
        )
        .populate('bayId', 'bayCode')
        .sort({ completedAt: -1, slotStart: -1 })
        .lean(),
    ]);

    res.json({
      date: todayRange.istDateStr,
      vehicles: bookings.map((b) => toGuardVehicleView(b)),
      completedToday: completedBookings.map((b) => toGuardVehicleView(b)),
    });
  })
);

router.post(
  '/bookings/:id/check-in',
  asyncHandler(async (req, res) => {
    const { note } = noteSchema.parse(req.body || {});
    const updated = await transitionBookingStatus({
      bookingId: req.params.id,
      toStatus: BOOKING_STATUS.CHECKED_IN,
      actor: req.user,
      note,
    });
    const bay = await Bay.findById(updated.bayId).select('bayCode').lean();
    res.json({ vehicle: toGuardVehicleView(updated, bay?.bayCode) });
  })
);

router.post(
  '/bookings/:id/check-out',
  asyncHandler(async (req, res) => {
    const { note } = noteSchema.parse(req.body || {});
    const updated = await transitionBookingStatus({
      bookingId: req.params.id,
      toStatus: BOOKING_STATUS.COMPLETED,
      actor: req.user,
      note,
    });
    const bay = await Bay.findById(updated.bayId).select('bayCode').lean();
    res.json({ vehicle: toGuardVehicleView(updated, bay?.bayCode) });
  })
);

router.post(
  '/walk-in',
  asyncHandler(async (req, res) => {
    const payload = z
      .object({
        plateNumber: z.string().trim().min(2).max(24),
        driverName: z.string().trim().min(2).max(100),
        dockType: z.enum(DOCK_TYPES).optional().default('STANDARD'),
      })
      .parse(req.body || {});

    const now = new Date();
    const slotStart = new Date(now);
    slotStart.setUTCMinutes(0, 0, 0);
    const slotEnd = new Date(slotStart.getTime() + 60 * 60 * 1000);

    const activeBays = await Bay.find({
      warehouseId: req.user.warehouseId,
      status: 'ACTIVE',
    }).lean();
    const ordered = [
      ...activeBays.filter((b) => b.dockType === payload.dockType),
      ...activeBays.filter((b) => b.dockType !== payload.dockType),
    ];

    let openBay = null;
    for (const c of ordered) {
      const clash = await Booking.exists({
        bayId: c._id,
        slotStart,
        status: { $in: ['REQUESTED', 'APPROVED', 'CHECKED_IN'] },
      });
      if (!clash) {
        openBay = c;
        break;
      }
    }
    if (!openBay) {
      res.status(409).json({
        error: {
          code: 'NO_OPEN_BAY',
          message: 'All loading bays are currently occupied for this hour',
        },
      });
      return;
    }

    const pin = String(crypto.randomInt(1000, 10000));
    const driverToken = crypto.randomBytes(8).toString('hex');
    const created = await Booking.create({
      warehouseId: req.user.warehouseId,
      bayId: openBay._id,
      supplierId: req.user._id,
      slotStart,
      slotEnd,
      status: BOOKING_STATUS.CHECKED_IN,
      plateNumber: payload.plateNumber.toUpperCase(),
      driverName: payload.driverName,
      vehicleType: '20ft Container',
      poNumber: `WALKIN-${pin}`,
      cargoType: 'Walk-In Delivery',
      gatePassCode: pin,
      driverToken,
      checkedInAt: now,
    });

    await GateEvent.create({
      bookingId: created._id,
      warehouseId: req.user.warehouseId,
      bayId: openBay._id,
      fromStatus: BOOKING_STATUS.AVAILABLE,
      toStatus: BOOKING_STATUS.CHECKED_IN,
      actorId: req.user._id,
      actorRole: req.user.role,
      note: `Walk-in truck checked in at main gate → ${openBay.bayCode}`,
    });

    res.status(201).json({ vehicle: toGuardVehicleView(created, openBay.bayCode) });
  })
);

export default router;
