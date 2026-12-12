import { Router } from 'express';
import { BOOKING_STATUS } from '../constants/bookingStates.js';
import { ROLES } from '../constants/roles.js';
import { requireAuth } from '../middleware/auth.js';
import { Booking, Warehouse } from '../models/index.js';
import { getUtcDayRange } from '../utils/dateUtils.js';
import { asyncHandler } from '../utils/errors.js';

const router = Router();

// Deterministic approach highway vectors around a warehouse (in degrees ~2.5-6 km)
const APPROACH_VECTORS = [
  { dLat: 0.024, dLng: -0.028 },
  { dLat: -0.021, dLng: 0.032 },
  { dLat: 0.031, dLng: 0.019 },
  { dLat: -0.028, dLng: -0.022 },
  { dLat: 0.014, dLng: 0.038 },
  { dLat: -0.016, dLng: -0.034 },
];

function hashSeed(str = '') {
  let h = 0;
  for (let i = 0; i < str.length; i += 1) {
    h = (h * 31 + str.charCodeAt(i)) >>> 0;
  }
  return h;
}

function resolveTruckTracking(booking, center) {
  // Real driver phone GPS always takes priority when active
  if (
    booking.tracking?.isSharing &&
    booking.tracking?.lat != null &&
    booking.tracking?.lng != null
  ) {
    return booking.tracking;
  }

  const seed = hashSeed(String(booking._id || booking.plateNumber || '0'));

  // Checked-in trucks snap right onto the warehouse loading apron (spaced slightly by bay)
  if (booking.status === BOOKING_STATUS.CHECKED_IN) {
    const bayNum = parseInt(String(booking.bayId?.bayCode || '').replace(/\D/g, ''), 10) || (seed % 8) + 1;
    const offset = (bayNum - 4.5) * 0.00028;
    return {
      lat: Number((center.lat + 0.00035).toFixed(6)),
      lng: Number((center.lng + offset).toFixed(6)),
      isSharing: false,
      estimated: true,
      updatedAt: booking.checkedInAt || new Date(),
    };
  }

  // Approved approaching trucks start 2.2-6 km along an approach corridor and progress gently
  const vec = APPROACH_VECTORS[seed % APPROACH_VECTORS.length];
  const jitter = 0.78 + ((seed % 45) / 100); // 0.78 .. 1.22
  return {
    lat: Number((center.lat + vec.dLat * jitter).toFixed(6)),
    lng: Number((center.lng + vec.dLng * jitter).toFixed(6)),
    isSharing: false,
    estimated: true,
    updatedAt: booking.updatedAt || new Date(),
  };
}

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

    const resolvedWarehouse = warehouse || {
      code: 'WH-KEYSTONE-01',
      name: 'Keystone Cargo Hub',
      address: '',
      location: { lat: 19.2813, lng: 73.0483 },
    };
    const center = resolvedWarehouse.location || { lat: 19.2813, lng: 73.0483 };

    res.json({
      warehouse: resolvedWarehouse,
      trucks: bookings.map((b) => ({
        _id: b._id,
        plateNumber: b.plateNumber,
        driverName: b.driverName,
        bayCode: b.bayId?.bayCode || '',
        status: b.status,
        slotStart: b.slotStart,
        slotEnd: b.slotEnd,
        gatePassCode: b.gatePassCode || null,
        tracking: resolveTruckTracking(b, center),
      })),
    });
  })
);

export default router;
