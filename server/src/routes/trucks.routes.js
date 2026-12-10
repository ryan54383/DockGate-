import { Router } from 'express';
import { z } from 'zod';
import { ROLES } from '../constants/roles.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { Truck, VEHICLE_TYPES } from '../models/index.js';
import { normalizePlate } from '../utils/dateUtils.js';
import { AppError, asyncHandler } from '../utils/errors.js';

const router = Router();

const upsertTruckSchema = z.object({
  plateNumber: z.string().trim().min(2).max(24),
  driverName: z.string().trim().min(2).max(100),
  driverPhone: z.string().trim().max(30).optional().default(''),
  vehicleType: z.enum(VEHICLE_TYPES).optional().default('20ft Container'),
});

router.use(requireAuth, requireRole(ROLES.SUPPLIER));

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const query = { supplierId: req.user._id, isActive: true };
    if (req.query.search) {
      const raw = String(req.query.search).trim();
      const norm = normalizePlate(raw);
      const safeRaw = raw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.$or = [
        { normalizedPlate: { $regex: norm, $options: 'i' } },
        { driverName: { $regex: safeRaw, $options: 'i' } },
      ];
    }
    const trucks = await Truck.find(query).sort({ updatedAt: -1 }).lean();
    res.json({ trucks });
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const payload = upsertTruckSchema.parse(req.body);
    const normalizedPlate = normalizePlate(payload.plateNumber);

    const truck = await Truck.findOneAndUpdate(
      { supplierId: req.user._id, normalizedPlate },
      {
        $set: {
          plateNumber: payload.plateNumber.toUpperCase(),
          normalizedPlate,
          driverName: payload.driverName,
          driverPhone: payload.driverPhone,
          vehicleType: payload.vehicleType,
          isActive: true,
        },
      },
      { new: true, upsert: true, runValidators: true }
    ).lean();

    res.status(201).json({ truck });
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const truck = await Truck.findOneAndUpdate(
      { _id: req.params.id, supplierId: req.user._id },
      { $set: { isActive: false } },
      { new: true }
    ).lean();

    if (!truck) {
      throw new AppError(404, 'Truck not found', 'TRUCK_NOT_FOUND');
    }

    res.json({ deleted: true });
  })
);

export default router;
