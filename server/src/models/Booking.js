import mongoose from 'mongoose';
import {
  ACTIVE_BOOKING_STATUSES,
  BOOKING_STATUS,
  PERSISTED_BOOKING_STATUSES,
} from '../constants/bookingStates.js';
import { isExactHourUtc, normalizePlate } from '../utils/dateUtils.js';

export const VEHICLE_TYPES = Object.freeze([
  'Tempo / Tata Ace',
  '14ft Truck',
  '20ft Container',
  '32ft Container',
  'Cold / Reefer Truck',
  'Refrigerated',
  'Flatbed / Trailer',
  'Flatbed',
  'Flatbed Trailer',
  'Hazmat Tanker',
]);

const bookingSchema = new mongoose.Schema(
  {
    warehouseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Warehouse',
      required: true,
      index: true,
    },
    bayId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Bay',
      required: true,
      index: true,
    },
    supplierId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    slotStart: {
      type: Date,
      required: true,
    },
    slotEnd: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: PERSISTED_BOOKING_STATUSES,
      default: BOOKING_STATUS.REQUESTED,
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
    poNumber: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      maxlength: 60,
    },
    cargoType: {
      type: String,
      trim: true,
      maxlength: 100,
      default: 'General Palletized',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    rejectionReason: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    gatePassCode: {
      type: String,
      trim: true,
      uppercase: true,
    },
    driverToken: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },
    tracking: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
      updatedAt: { type: Date, default: null },
      isSharing: { type: Boolean, default: false },
    },
    checkedInAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

/**
 * Compound unique partial index on (bayId, slotStart) for active bookings
 * so two suppliers can never double-book the same 1-hour bay slot.
 */
bookingSchema.index(
  { bayId: 1, slotStart: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ACTIVE_BOOKING_STATUSES },
    },
    name: 'uniq_active_bay_slot',
  }
);

/**
 * Partial unique index for active 4-digit Gate Pass PINs.
 */
bookingSchema.index(
  { warehouseId: 1, gatePassCode: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: [BOOKING_STATUS.APPROVED, BOOKING_STATUS.CHECKED_IN] },
      gatePassCode: { $type: 'string' },
    },
    name: 'uniq_active_gate_pass_pin',
  }
);

bookingSchema.index(
  { warehouseId: 1, normalizedPlate: 1, slotStart: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ACTIVE_BOOKING_STATUSES },
    },
    name: 'uniq_active_plate_slot',
  }
);

bookingSchema.index({ warehouseId: 1, slotStart: 1, status: 1 });
bookingSchema.index({ supplierId: 1, slotStart: -1 });

bookingSchema.pre('validate', function (next) {
  if (this.plateNumber) {
    this.normalizedPlate = normalizePlate(this.plateNumber);
  }
  if (this.slotStart) {
    const start = new Date(this.slotStart);
    if (!isExactHourUtc(start)) {
      return next(new Error('slotStart must align to an exact IST hour boundary'));
    }
    this.slotEnd = new Date(start.getTime() + 60 * 60 * 1000);
  }
  next();
});

export const Booking = mongoose.model('Booking', bookingSchema);
