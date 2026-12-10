import mongoose from 'mongoose';
import {
  BOOKING_STATUS,
  PERSISTED_BOOKING_STATUSES,
} from '../constants/bookingStates.js';
import { ALL_ROLES } from '../constants/roles.js';

const gateEventSchema = new mongoose.Schema(
  {
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
      immutable: true,
      index: true,
    },
    warehouseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Warehouse',
      required: true,
      immutable: true,
      index: true,
    },
    bayId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Bay',
      required: true,
      immutable: true,
    },
    fromStatus: {
      type: String,
      enum: [BOOKING_STATUS.AVAILABLE, ...PERSISTED_BOOKING_STATUSES],
      required: true,
      immutable: true,
    },
    toStatus: {
      type: String,
      enum: PERSISTED_BOOKING_STATUSES,
      required: true,
      immutable: true,
    },
    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      immutable: true,
    },
    actorRole: {
      type: String,
      enum: ALL_ROLES,
      required: true,
      immutable: true,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
      immutable: true,
    },
    occurredAt: {
      type: Date,
      default: Date.now,
      required: true,
      immutable: true,
      index: true,
    },
  },
  {
    collection: 'gate_events',
    timestamps: false,
    versionKey: false,
  }
);

gateEventSchema.index({ warehouseId: 1, occurredAt: -1 });
gateEventSchema.index({ bookingId: 1, occurredAt: 1 });

function blockMutation() {
  throw new Error('gate_events is append-only and cannot be modified or deleted');
}

gateEventSchema.pre('updateOne', blockMutation);
gateEventSchema.pre('updateMany', blockMutation);
gateEventSchema.pre('findOneAndUpdate', blockMutation);
gateEventSchema.pre('replaceOne', blockMutation);
gateEventSchema.pre('deleteOne', blockMutation);
gateEventSchema.pre('deleteMany', blockMutation);
gateEventSchema.pre('findOneAndDelete', blockMutation);

export const GateEvent = mongoose.model('GateEvent', gateEventSchema);
