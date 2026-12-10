import mongoose from 'mongoose';
import { VEHICLE_TYPES } from './Booking.js';
import { normalizePlate } from '../utils/dateUtils.js';

const truckSchema = new mongoose.Schema(
  {
    supplierId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    plateNumber: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      maxlength: 24,
    },
    normalizedPlate: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },
    driverName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    driverPhone: {
      type: String,
      trim: true,
      maxlength: 30,
      default: '',
    },
    vehicleType: {
      type: String,
      enum: VEHICLE_TYPES,
      default: '20ft Container',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

truckSchema.index({ supplierId: 1, normalizedPlate: 1 }, { unique: true });

truckSchema.pre('validate', function (next) {
  if (this.plateNumber) {
    this.normalizedPlate = normalizePlate(this.plateNumber);
  }
  next();
});

export const Truck = mongoose.model('Truck', truckSchema);
