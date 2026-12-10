import { Router } from 'express';
import { ROLES } from '../constants/roles.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { GateEvent } from '../models/index.js';
import { getUtcDayRange } from '../utils/dateUtils.js';
import { AppError, asyncHandler } from '../utils/errors.js';

const router = Router();

/**
 * Append-only audit log: paginated read-only GET endpoint for supervisors.
 */
router.get(
  '/',
  requireAuth,
  requireRole(ROLES.SUPERVISOR),
  asyncHandler(async (req, res) => {
    const query = { warehouseId: req.user.warehouseId };

    if (req.query.bookingId) {
      query.bookingId = req.query.bookingId;
    }

    if (req.query.date) {
      const range = getUtcDayRange(req.query.date);
      if (!range) {
        throw new AppError(400, 'date must be in YYYY-MM-DD format', 'INVALID_DATE');
      }
      query.occurredAt = { $gte: range.start, $lte: range.end };
    }

    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 25, 1), 100);
    const skip = (page - 1) * limit;

    const [events, total] = await Promise.all([
      GateEvent.find(query)
        .populate('bayId', 'bayCode name')
        .populate('actorId', 'name role companyName')
        .populate('bookingId', 'plateNumber poNumber gatePassCode status slotStart')
        .sort({ occurredAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      GateEvent.countDocuments(query),
    ]);

    res.json({
      events,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(Math.ceil(total / limit), 1),
      },
    });
  })
);

export default router;
