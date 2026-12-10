import { Router } from 'express';
import { z } from 'zod';
import { ROLES } from '../constants/roles.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { Bay, Warehouse } from '../models/index.js';
import { AppError, asyncHandler } from '../utils/errors.js';

const router = Router();

const operatingHoursSchema = z
  .object({
    startHour: z.number().int().min(0).max(23),
    endHour: z.number().int().min(1).max(24),
  })
  .refine((v) => v.startHour < v.endHour, {
    message: 'startHour must be less than endHour',
  });

router.get(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    const query =
      req.user.role === ROLES.SUPPLIER
        ? { isActive: true }
        : { _id: req.user.warehouseId, isActive: true };

    const warehouses = await Warehouse.find(query)
      .select('_id code name address location timezone operatingHours slotDurationMinutes')
      .sort({ code: 1 })
      .lean();

    res.json({ warehouses });
  })
);

const createWarehouseSchema = z.object({
  code: z.string().trim().min(2).max(24).optional(),
  name: z.string().trim().min(2).max(120),
  address: z.string().trim().min(2).max(240),
  bayCount: z.number().int().min(1).max(32).default(4),
  startHour: z.number().int().min(0).max(23).default(6),
  endHour: z.number().int().min(1).max(24).default(22),
});

router.post(
  '/',
  requireAuth,
  requireRole(ROLES.SUPERVISOR),
  asyncHandler(async (req, res) => {
    const data = createWarehouseSchema.parse(req.body);
    const code = (
      data.code || `WH-${Math.floor(1000 + Math.random() * 9000)}`
    ).toUpperCase();

    const warehouse = await Warehouse.create({
      code,
      name: data.name,
      address: data.address,
      timezone: 'Asia/Kolkata',
      operatingHours: { startHour: data.startHour, endHour: data.endHour },
      slotDurationMinutes: 60,
      isActive: true,
    });

    const bays = Array.from({ length: data.bayCount }, (_, i) => ({
      warehouseId: warehouse._id,
      bayCode: `BAY-${String(i + 1).padStart(2, '0')}`,
      name: `Loading Bay ${i + 1}`,
      dockType: i === data.bayCount - 1 ? 'REFRIGERATED' : 'STANDARD',
      status: 'ACTIVE',
      maxWeightKg: 25000,
    }));
    await Bay.insertMany(bays);

    res.status(201).json({ warehouse });
  })
);

router.patch(
  '/operating-hours',
  requireAuth,
  requireRole(ROLES.SUPERVISOR),
  asyncHandler(async (req, res) => {
    const { startHour, endHour } = operatingHoursSchema.parse(req.body);
    const warehouse = await Warehouse.findByIdAndUpdate(
      req.user.warehouseId,
      { $set: { operatingHours: { startHour, endHour } } },
      { new: true, runValidators: true }
    ).lean();

    if (!warehouse) {
      throw new AppError(404, 'Warehouse not found', 'WAREHOUSE_NOT_FOUND');
    }

    res.json({ warehouse });
  })
);

export default router;
