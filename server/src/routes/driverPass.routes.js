import { Router } from 'express';
import { z } from 'zod';
import { BOOKING_STATUS } from '../constants/bookingStates.js';
import { createRateLimiter } from '../middleware/rateLimit.js';
import { Booking } from '../models/index.js';
import { AppError, asyncHandler } from '../utils/errors.js';

const router = Router();
const pingLimiter = createRateLimiter({ windowMs: 60_000, max: 60 });

const locationSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  isSharing: z.boolean().optional().default(true),
});

/**
 * Public zero-login Driver Pass endpoint.
 * Strictly projects only driver-needed details (never PO/Challan # or other trucks).
 */
router.get(
  '/:token',
  asyncHandler(async (req, res) => {
    const booking = await Booking.findOne({ driverToken: req.params.token })
      .select(
        '_id bayId warehouseId plateNumber driverName status slotStart slotEnd gatePassCode tracking'
      )
      .populate('bayId', 'bayCode name')
      .populate('warehouseId', 'code name address location')
      .lean();

    if (!booking) {
      throw new AppError(404, 'Driver pass not found or expired', 'PASS_NOT_FOUND');
    }

    res.json({
      pass: {
        plateNumber: booking.plateNumber,
        driverName: booking.driverName,
        bayCode: booking.bayId?.bayCode || '',
        bayName: booking.bayId?.name || '',
        warehouseName: booking.warehouseId?.name || '',
        warehouseAddress: booking.warehouseId?.address || '',
        warehouseLocation: booking.warehouseId?.location || { lat: 19.2813, lng: 73.0483 },
        slotStart: booking.slotStart,
        slotEnd: booking.slotEnd,
        gatePassCode: booking.gatePassCode || null,
        status: booking.status,
        tracking: booking.tracking || { lat: null, lng: null, isSharing: false },
      },
    });
  })
);

router.post(
  '/:token/location',
  pingLimiter,
  asyncHandler(async (req, res) => {
    const { lat, lng, isSharing } = locationSchema.parse(req.body);
    const booking = await Booking.findOneAndUpdate(
      {
        driverToken: req.params.token,
        status: { $in: [BOOKING_STATUS.APPROVED, BOOKING_STATUS.CHECKED_IN] },
      },
      {
        $set: {
          tracking: {
            lat,
            lng,
            updatedAt: new Date(),
            isSharing,
          },
        },
      },
      { new: true }
    )
      .select('tracking')
      .lean();

    if (!booking) {
      throw new AppError(404, 'Active driver pass not found', 'PASS_NOT_FOUND');
    }

    res.json({ tracking: booking.tracking });
  })
);

export default router;
