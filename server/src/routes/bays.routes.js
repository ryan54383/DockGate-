import { Router } from 'express';
import { z } from 'zod';
import { ROLES } from '../constants/roles.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { Bay, BAY_STATUSES, DOCK_TYPES } from '../models/index.js';
import { reassignBookingsFromPausedBay } from '../services/bookingService.js';
import { AppError, asyncHandler } from '../utils/errors.js';

const router = Router();

const bayHoursSchema = z
  .object({
    startHour: z.number().int().min(0).max(23).nullable(),
    endHour: z.number().int().min(1).max(24).nullable(),
  })
  .optional();

const createBaySchema = z.object({
  bayCode: z.string().trim().min(2).max(20),
  name: z.string().trim().min(2).max(80),
  dockType: z.enum(DOCK_TYPES).optional().default('STANDARD'),
  maxWeightKg: z.number().int().min(500).max(100000).optional().default(25000),
  operatingHours: bayHoursSchema,
});

const updateBaySchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  dockType: z.enum(DOCK_TYPES).optional(),
  maxWeightKg: z.number().int().min(500).max(100000).optional(),
  status: z.enum(BAY_STATUSES).optional(),
  operatingHours: bayHoursSchema,
});

router.use(requireAuth, requireRole(ROLES.SUPERVISOR));

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const bays = await Bay.find({ warehouseId: req.user.warehouseId })
      .sort({ bayCode: 1 })
      .lean();
    res.json({ bays });
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const payload = createBaySchema.parse(req.body);
    const bay = await Bay.create({
      warehouseId: req.user.warehouseId,
      ...payload,
    });
    res.status(201).json({ bay });
  })
);

router.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const updates = updateBaySchema.parse(req.body);
    const bay = await Bay.findOneAndUpdate(
      { _id: req.params.id, warehouseId: req.user.warehouseId },
      { $set: updates },
      { new: true, runValidators: true }
    ).lean();

    if (!bay) {
      throw new AppError(404, 'Loading bay not found', 'BAY_NOT_FOUND');
    }

    let reassignment = { reassignedCount: 0, strandedCount: 0 };
    if (updates.status === 'MAINTENANCE') {
      reassignment = await reassignBookingsFromPausedBay({ bay, actor: req.user });
    }

    res.json({ bay, ...reassignment });
  })
);

export default router;
