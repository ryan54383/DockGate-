import { Router } from 'express';
import { BOOKING_STATUS } from '../constants/bookingStates.js';
import { ROLES } from '../constants/roles.js';
import { requireAuth } from '../middleware/auth.js';
import { Booking, Warehouse } from '../models/index.js';
import { getUtcDayRange } from '../utils/dateUtils.js';
import { asyncHandler } from '../utils/errors.js';

const router = Router();

/**
 * GET /api/tracking/inbound
 * Role-isolated inbound truck map feed:
 * - Supplier: sees warehouse + ONLY their own APPROVED/CHECKED_IN trucks
 * - Guard: sees warehouse + today's APPROVED/CHECKED_IN trucks (no PO/supplier leakage)
 * - Supervisor: sees warehouse + all APPROVED/CHECKED_IN trucks for their warehouse
 */
router.get(
  '/inbound',
  requireAuth,
  asyncHandler(async (req, res) => {
    let warehouse;
    const query = {
      status: { $in: [BOOKING_STATUS.APPROVED, BOOKING_STATUS.CHECKED_IN] },
    };

    if (req.user.role === ROLES.SUPPLIER) {
      query.supplierId = req.user._id;
      warehouse = await Warehouse.findOne({ isActive: true })
        .select('_id code name address location')
        .lean();
    } else {
      query.warehouseId = req.user.warehouseId;
      warehouse = await Warehouse.findById(req.user.warehouseId)
        .select('_id code name address location')
        .lean();
    }

    if (req.user.role === ROLES.GUARD) {
      const todayRange = getUtcDayRange();
      query.slotStart = { $gte: todayRange.start, $lte: todayRange.end };
    }

    const bookings = await Booking.find(query)
      .select('_id bayId plateNumber driverName status slotStart slotEnd gatePassCode tracking')
      .populate('bayId', 'bayCode')
      .sort({ slotStart: 1 })
      .limit(50)
      .lean();

    res.json({
      warehouse: warehouse || {
        code: 'WH-NORTH-01',
        name: 'Warehouse Hub',
        address: '',
        location: { lat: 19.2813, lng: 73.0483 },
      },
      trucks: bookings.map((b) => ({
        _id: b._id,
        plateNumber: b.plateNumber,
        driverName: b.driverName,
        bayCode: b.bayId?.bayCode || '',
        status: b.status,
        slotStart: b.slotStart,
        slotEnd: b.slotEnd,
        gatePassCode: b.gatePassCode || null,
        tracking: b.tracking || { lat: null, lng: null, isSharing: false },
      })),
    });
  })
);

export default router;
