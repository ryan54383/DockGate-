import { Router } from 'express';
import {
  ACTIVE_BOOKING_STATUSES,
  BOOKING_STATUS,
} from '../constants/bookingStates.js';
import { ROLES } from '../constants/roles.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { Bay, Booking, Warehouse } from '../models/index.js';
import { getUtcDayRange, makeIstSlotDate } from '../utils/dateUtils.js';
import { AppError, asyncHandler } from '../utils/errors.js';

const router = Router();

/**
 * GET /api/slots?warehouseId=...&date=YYYY-MM-DD
 * Suppliers receive anonymized AVAILABLE / OCCUPIED status for other suppliers' slots,
 * and full status only for their own bookings.
 */
router.get(
  '/',
  requireAuth,
  requireRole(ROLES.SUPPLIER, ROLES.SUPERVISOR),
  asyncHandler(async (req, res) => {
    const targetWarehouseId =
      req.user.role === ROLES.SUPERVISOR
        ? req.user.warehouseId
        : req.query.warehouseId;

    if (!targetWarehouseId) {
      throw new AppError(400, 'warehouseId is required', 'MISSING_WAREHOUSE_ID');
    }

    const dayRange = getUtcDayRange(req.query.date);
    if (!dayRange) {
      throw new AppError(400, 'date must be in YYYY-MM-DD format', 'INVALID_DATE');
    }

    const warehouse = await Warehouse.findById(targetWarehouseId).lean();
    if (!warehouse || !warehouse.isActive) {
      throw new AppError(404, 'Warehouse not found or inactive', 'WAREHOUSE_NOT_FOUND');
    }

    const bays = await Bay.find({
      warehouseId: warehouse._id,
    })
      .select('_id bayCode name dockType maxWeightKg status operatingHours')
      .sort({ bayCode: 1 })
      .lean();

    const bookingProjection =
      req.user.role === ROLES.SUPPLIER
        ? '_id bayId slotStart status supplierId'
        : '_id bayId slotStart status supplierId plateNumber driverName poNumber gatePassCode';

    const activeBookings = await Booking.find({
      warehouseId: warehouse._id,
      status: { $in: ACTIVE_BOOKING_STATUSES },
      slotStart: { $gte: dayRange.start, $lte: dayRange.end },
    })
      .select(bookingProjection)
      .lean();

    const bookingMap = new Map();
    for (const b of activeBookings) {
      bookingMap.set(`${b.bayId.toString()}_${b.slotStart.toISOString()}`, b);
    }

    const { startHour, endHour } = warehouse.operatingHours;
    const userIdStr = req.user._id.toString();

    const baySlots = bays.map((bay) => {
      const bayStart = bay.operatingHours?.startHour ?? startHour;
      const bayEnd = bay.operatingHours?.endHour ?? endHour;
      const isBayOpen = bay.status === 'ACTIVE';
      const slots = [];
      for (let hour = startHour; hour < endHour; hour += 1) {
        const slotStart = makeIstSlotDate(dayRange.istDateStr, hour);
        const slotEnd = new Date(slotStart.getTime() + 60 * 60 * 1000);
        const key = `${bay._id.toString()}_${slotStart.toISOString()}`;
        const booking = bookingMap.get(key);
        const withinBayHours = hour >= bayStart && hour < bayEnd;

        if (!isBayOpen || !withinBayHours) {
          slots.push({
            slotStart: slotStart.toISOString(),
            slotEnd: slotEnd.toISOString(),
            status: 'CLOSED',
            isOwnBooking: false,
          });
        } else if (!booking) {
          slots.push({
            slotStart: slotStart.toISOString(),
            slotEnd: slotEnd.toISOString(),
            status: BOOKING_STATUS.AVAILABLE,
            isOwnBooking: false,
          });
        } else if (req.user.role === ROLES.SUPPLIER) {
          const isOwn = booking.supplierId.toString() === userIdStr;
          slots.push({
            slotStart: slotStart.toISOString(),
            slotEnd: slotEnd.toISOString(),
            status: isOwn ? booking.status : 'OCCUPIED',
            isOwnBooking: isOwn,
            ...(isOwn ? { bookingId: booking._id } : {}),
          });
        } else {
          slots.push({
            slotStart: slotStart.toISOString(),
            slotEnd: slotEnd.toISOString(),
            status: booking.status,
            bookingId: booking._id,
            plateNumber: booking.plateNumber,
            driverName: booking.driverName,
            poNumber: booking.poNumber,
            gatePassCode: booking.gatePassCode || null,
          });
        }
      }

      return {
        bay,
        slots,
      };
    });

    res.json({
      warehouse: {
        _id: warehouse._id,
        code: warehouse.code,
        name: warehouse.name,
        operatingHours: warehouse.operatingHours,
      },
      date: dayRange.istDateStr,
      bays: baySlots,
    });
  })
);

export default router;
