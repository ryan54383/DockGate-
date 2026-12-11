import mongoose from 'mongoose';

export const DOCK_TYPES = Object.freeze([
  'STANDARD',
  'REFRIGERATED',
  'HAZMAT',
  'FLATBED',
]);

export const BAY_STATUSES = Object.freeze(['ACTIVE', 'MAINTENANCE']);

const baySchema = new mongoose.Schema(
  {
    warehouseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Warehouse',
      required: true,
      index: true,
    },
    bayCode: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    dockType: {
      type: String,
      enum: DOCK_TYPES,
      default: 'STANDARD',
    },
    maxWeightKg: {
      type: Number,
      default: 25000,
      min: 500,
    },
    status: {
      type: String,
      enum: BAY_STATUSES,
      default: 'ACTIVE',
    },
    operatingHours: {
      startHour: { type: Number, min: 0, max: 23, default: null },
      endHour: { type: Number, min: 1, max: 24, default: null },
    },
  },
  {
    timestamps: true,
  }
);

baySchema.index({ warehouseId: 1, bayCode: 1 }, { unique: true });

export const Bay = mongoose.model('Bay', baySchema);
