import { ZodError } from 'zod';
import { AppError } from '../utils/errors.js';

export function errorHandler(err, req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        ...(err.details ? { details: err.details } : {}),
      },
    });
  }

  if (err instanceof ZodError) {
    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid request payload',
        details: err.errors.map((e) => ({
          path: e.path.join('.'),
          message: e.message,
        })),
      },
    });
  }

  if (err?.code === 11000) {
    const isPlateConflict =
      err.message?.includes('uniq_active_plate_slot') ||
      (err.keyPattern && err.keyPattern.normalizedPlate);
    if (isPlateConflict) {
      return res.status(409).json({
        error: {
          code: 'PLATE_ALREADY_BOOKED',
          message: 'This truck already has an active booking for this time slot',
        },
      });
    }
    const isSlotConflict =
      err.message?.includes('uniq_active_bay_slot') ||
      (err.keyPattern && err.keyPattern.bayId && err.keyPattern.slotStart);
    return res.status(409).json({
      error: {
        code: isSlotConflict ? 'SLOT_ALREADY_BOOKED' : 'DUPLICATE_KEY',
        message: isSlotConflict
          ? 'This bay slot is already booked'
          : 'A record with these unique values already exists',
      },
    });
  }

  if (err?.name === 'ValidationError') {
    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: err.message,
      },
    });
  }

  if (err?.name === 'CastError') {
    return res.status(400).json({
      error: {
        code: 'INVALID_ID',
        message: `Invalid identifier for ${err.path}`,
      },
    });
  }

  console.error('Unhandled error:', err);
  return res.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred',
    },
  });
}
