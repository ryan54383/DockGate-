import mongoose from 'mongoose';

const warehouseSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    address: {
      type: String,
      trim: true,
      default: '',
    },
    location: {
      lat: { type: Number, default: 19.2813 },
      lng: { type: Number, default: 73.0483 },
    },
    timezone: {
      type: String,
      default: 'UTC',
      trim: true,
    },
    operatingHours: {
      startHour: {
        type: Number,
        required: true,
        min: 0,
        max: 23,
        default: 6,
      },
      endHour: {
        type: Number,
        required: true,
        min: 1,
        max: 24,
        default: 22,
      },
    },
    slotDurationMinutes: {
      type: Number,
      default: 60,
      immutable: true,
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

warehouseSchema.pre('validate', function (next) {
  if (
    this.operatingHours &&
    this.operatingHours.startHour >= this.operatingHours.endHour
  ) {
    return next(
      new Error('operatingHours.startHour must be less than operatingHours.endHour')
    );
  }
  next();
});

export const Warehouse = mongoose.model('Warehouse', warehouseSchema);
