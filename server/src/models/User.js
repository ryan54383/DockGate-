import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { ALL_ROLES, ROLES } from '../constants/roles.js';

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    role: {
      type: String,
      enum: ALL_ROLES,
      required: true,
    },
    companyName: {
      type: String,
      trim: true,
      default: '',
    },
    gstin: {
      type: String,
      trim: true,
      uppercase: true,
      default: '',
    },
    primaryPlate: {
      type: String,
      trim: true,
      uppercase: true,
      default: '',
    },
    fleetRcNumber: {
      type: String,
      trim: true,
      uppercase: true,
      default: '',
    },
    staffId: {
      type: String,
      trim: true,
      uppercase: true,
      default: '',
    },
    fleetVerified: {
      type: Boolean,
      default: false,
    },
    warehouseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Warehouse',
      default: null,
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

userSchema.index(
  { staffId: 1 },
  {
    unique: true,
    partialFilterExpression: { staffId: { $type: 'string', $gt: '' } },
  }
);

userSchema.pre('validate', function (next) {
  if (
    (this.role === ROLES.GUARD || this.role === ROLES.SUPERVISOR) &&
    !this.warehouseId
  ) {
    return next(
      new Error(`Users with role '${this.role}' must be assigned a warehouseId`)
    );
  }
  next();
});

userSchema.methods.comparePassword = function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.passwordHash);
};

userSchema.statics.hashPassword = function (plainPassword) {
  return bcrypt.hash(plainPassword, 10);
};

export const User = mongoose.model('User', userSchema);
