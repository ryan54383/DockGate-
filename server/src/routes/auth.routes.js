import crypto from 'node:crypto';
import { Router } from 'express';
import { OAuth2Client } from 'google-auth-library';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { env } from '../config/env.js';
import { ROLES } from '../constants/roles.js';
import { User } from '../models/index.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { createRateLimiter } from '../middleware/rateLimit.js';
import {
  FIRM_DOMAIN,
  GSTIN_REGEX,
  seedSupplierFleet,
} from '../services/keystoneBootstrap.js';
import { Warehouse } from '../models/index.js';
import { AppError, asyncHandler } from '../utils/errors.js';

const router = Router();
const authLimiter = createRateLimiter({ windowMs: 60_000, max: 30 });

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const registerSchema = z.object({
  role: z.enum([ROLES.SUPPLIER, ROLES.GUARD, ROLES.SUPERVISOR]).optional().default(ROLES.SUPPLIER),
  email: z.string().email(),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  name: z.string().min(2).max(100),
  companyName: z.string().trim().max(120).optional().default(''),
  gstin: z.string().trim().max(20).optional().default(''),
  primaryPlate: z.string().trim().max(24).optional().default(''),
  fleetRcNumber: z.string().trim().max(40).optional().default(''),
  staffId: z.string().trim().max(24).optional().default(''),
  warehouseCode: z.string().trim().max(32).optional().default(''),
});

const verifySupplierSchema = z.object({
  companyName: z.string().trim().min(2).max(120),
  gstin: z
    .string()
    .trim()
    .regex(GSTIN_REGEX, 'Enter a valid 15-character GSTIN (e.g. 27AABCU9603R1ZM)'),
  primaryPlate: z.string().trim().min(4, 'Enter a valid truck plate number').max(24),
  fleetRcNumber: z.string().trim().min(4, 'Enter a valid RC / fleet registration #').max(40),
});

function signToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
      warehouseId: user.warehouseId ? user.warehouseId.toString() : null,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

function sanitizeUser(user) {
  return {
    id: user._id,
    email: user.email,
    name: user.name,
    role: user.role,
    companyName: user.companyName || '',
    gstin: user.gstin || '',
    primaryPlate: user.primaryPlate || '',
    fleetRcNumber: user.fleetRcNumber || '',
    staffId: user.staffId || '',
    fleetVerified: Boolean(user.fleetVerified || user.role !== ROLES.SUPPLIER),
    warehouseId: user.warehouseId || null,
  };
}

router.post(
  '/login',
  authLimiter,
  asyncHandler(async (req, res) => {
    const { email, password } = loginSchema.parse(req.body);
    const user = await User.findOne({ email: email.toLowerCase() }).select(
      '+passwordHash'
    );

    if (!user || !user.isActive) {
      throw new AppError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const valid = await user.comparePassword(password);
    if (!valid) {
      throw new AppError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const token = signToken(user);
    res.json({
      token,
      user: sanitizeUser(user),
    });
  })
);

router.post(
  '/register',
  authLimiter,
  asyncHandler(async (req, res) => {
    const data = registerSchema.parse(req.body);
    const email = data.email.trim().toLowerCase();
    const existing = await User.findOne({ email }).lean();
    if (existing) {
      throw new AppError(409, 'Email is already registered', 'EMAIL_IN_USE');
    }

    const passwordHash = await User.hashPassword(data.password);
    let user;

    if (data.role === ROLES.SUPPLIER) {
      if (!data.companyName || data.companyName.length < 2) {
        throw new AppError(400, 'Company name is required', 'INVALID_COMPANY');
      }
      if (!GSTIN_REGEX.test(data.gstin)) {
        throw new AppError(
          400,
          'Enter a valid 15-character GSTIN (e.g. 27AABCU9603R1ZM)',
          'INVALID_GSTIN'
        );
      }
      if (data.primaryPlate.length < 4 || data.fleetRcNumber.length < 4) {
        throw new AppError(
          400,
          'Primary truck plate and Vehicle RC # are required',
          'INVALID_FLEET_PROOF'
        );
      }
      user = await User.create({
        email,
        passwordHash,
        name: data.name,
        companyName: data.companyName,
        gstin: data.gstin.toUpperCase(),
        primaryPlate: data.primaryPlate.toUpperCase(),
        fleetRcNumber: data.fleetRcNumber.toUpperCase(),
        fleetVerified: true,
        role: ROLES.SUPPLIER,
        warehouseId: null,
      });
      await seedSupplierFleet(user._id, data.primaryPlate, data.name);
    } else {
      const cleanId = data.staffId.toUpperCase();
      if (data.role === ROLES.GUARD && !/^GRD(0[1-9]|1[0-9]|20)$/.test(cleanId)) {
        throw new AppError(
          400,
          'Enter a valid Guard Badge ID between GRD01 and GRD20',
          'INVALID_STAFF_ID'
        );
      }
      if (data.role === ROLES.SUPERVISOR && !/^SUP0[1-2]$/.test(cleanId)) {
        throw new AppError(
          400,
          'Enter a valid Supervisor Manager ID (SUP01 or SUP02)',
          'INVALID_STAFF_ID'
        );
      }
      const takenStaff = await User.findOne({ staffId: cleanId }).lean();
      if (takenStaff) {
        throw new AppError(
          409,
          `Staff ID ${cleanId} is already assigned to another account. Please use an unassigned ID.`,
          'STAFF_ID_IN_USE'
        );
      }
      const wh =
        (data.warehouseCode
          ? await Warehouse.findOne({ code: data.warehouseCode.toUpperCase() })
          : null) || (await Warehouse.findOne());
      if (!wh) throw new AppError(500, 'No warehouse configured', 'NO_WAREHOUSE');
      user = await User.create({
        email,
        passwordHash,
        name: data.name,
        companyName: wh.name,
        staffId: cleanId,
        fleetVerified: true,
        role: data.role,
        warehouseId: wh._id,
      });
    }

    const token = signToken(user);
    res.status(201).json({
      token,
      user: sanitizeUser(user),
    });
  })
);

router.post(
  '/google',
  authLimiter,
  asyncHandler(async (req, res) => {
    const { credential } = z
      .object({ credential: z.string().min(1) })
      .parse(req.body || {});
    const clientId = (process.env.GOOGLE_CLIENT_ID || '').trim();
    if (!clientId) {
      throw new AppError(
        500,
        'GOOGLE_CLIENT_ID is not configured on the server',
        'GOOGLE_NOT_CONFIGURED'
      );
    }

    let payload;
    try {
      const googleClient = new OAuth2Client(clientId);
      const ticket = await googleClient.verifyIdToken({
        idToken: credential,
        audience: clientId,
      });
      payload = ticket.getPayload();
    } catch (verifyErr) {
      throw new AppError(
        401,
        `Google sign-in verification failed: ${verifyErr?.message || 'invalid token or client ID mismatch'}`,
        'INVALID_GOOGLE_TOKEN'
      );
    }
    if (!payload?.email) {
      throw new AppError(401, 'Invalid Google token', 'INVALID_GOOGLE_TOKEN');
    }

    const email = payload.email.toLowerCase();
    let user = await User.findOne({ email });
    if (!user) {
      const randomPassword = crypto.randomBytes(24).toString('hex');
      const passwordHash = await User.hashPassword(randomPassword);
      user = await User.create({
        email,
        passwordHash,
        name: payload.name || email.split('@')[0],
        companyName: '',
        fleetVerified: false,
        role: ROLES.SUPPLIER,
        warehouseId: null,
      });
    } else if (!user.isActive) {
      throw new AppError(401, 'Account is disabled', 'ACCOUNT_DISABLED');
    }

    const token = signToken(user);
    res.json({
      token,
      user: sanitizeUser(user),
    });
  })
);

router.post(
  '/complete-google',
  requireAuth,
  asyncHandler(async (req, res) => {
    const schema = z.object({
      role: z.enum([ROLES.SUPPLIER, ROLES.GUARD, ROLES.SUPERVISOR]),
      companyName: z.string().trim().max(120).optional().default(''),
      gstin: z.string().trim().max(20).optional().default(''),
      primaryPlate: z.string().trim().max(24).optional().default(''),
      fleetRcNumber: z.string().trim().max(40).optional().default(''),
      staffId: z.string().trim().max(24).optional().default(''),
      warehouseCode: z.string().trim().max(32).optional().default(''),
    });
    const data = schema.parse(req.body || {});
    const user = await User.findById(req.user._id);
    if (!user) throw new AppError(404, 'User not found', 'NOT_FOUND');

    user.role = data.role;
    if (data.role === ROLES.SUPPLIER) {
      user.companyName = data.companyName || `${user.name}'s Fleet`;
      user.gstin = data.gstin.toUpperCase();
      user.primaryPlate = data.primaryPlate.toUpperCase();
      user.fleetRcNumber = data.fleetRcNumber.toUpperCase();
      user.warehouseId = null;
      user.fleetVerified = true;
      await user.save();
      await seedSupplierFleet(user._id, data.primaryPlate, user.name);
    } else {
      const cleanId = data.staffId.toUpperCase();
      if (data.role === ROLES.GUARD && !/^GRD(0[1-9]|1[0-9]|20)$/.test(cleanId)) {
        throw new AppError(
          400,
          'Enter a valid Guard Badge ID between GRD01 and GRD20',
          'INVALID_STAFF_ID'
        );
      }
      if (data.role === ROLES.SUPERVISOR && !/^SUP0[1-2]$/.test(cleanId)) {
        throw new AppError(
          400,
          'Enter a valid Supervisor Manager ID (SUP01 or SUP02)',
          'INVALID_STAFF_ID'
        );
      }
      const takenStaff = await User.findOne({
        staffId: cleanId,
        _id: { $ne: user._id },
      }).lean();
      if (takenStaff) {
        throw new AppError(
          409,
          `Staff ID ${cleanId} is already assigned to another account. Please use an unassigned ID.`,
          'STAFF_ID_IN_USE'
        );
      }
      const wh =
        (data.warehouseCode
          ? await Warehouse.findOne({ code: data.warehouseCode.toUpperCase() })
          : null) || (await Warehouse.findOne());
      if (!wh) throw new AppError(500, 'No warehouse configured', 'NO_WAREHOUSE');
      user.staffId = cleanId;
      user.warehouseId = wh._id;
      user.companyName = wh.name;
      user.fleetVerified = true;
      await user.save();
    }

    const token = signToken(user);
    res.json({ token, user: sanitizeUser(user) });
  })
);

router.post(
  '/verify-supplier',
  requireAuth,
  requireRole(ROLES.SUPPLIER),
  asyncHandler(async (req, res) => {
    const data = verifySupplierSchema.parse(req.body || {});
    const user = await User.findById(req.user._id);
    if (!user) throw new AppError(404, 'User not found', 'NOT_FOUND');

    user.companyName = data.companyName;
    user.gstin = data.gstin.toUpperCase();
    user.primaryPlate = data.primaryPlate.toUpperCase();
    user.fleetRcNumber = data.fleetRcNumber.toUpperCase();
    user.fleetVerified = true;
    await user.save();

    await seedSupplierFleet(user._id, data.primaryPlate, user.name);

    res.json({ user: sanitizeUser(user) });
  })
);

router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json({ user: sanitizeUser(req.user) });
  })
);

router.patch(
  '/profile',
  requireAuth,
  asyncHandler(async (req, res) => {
    const schema = z.object({
      name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
      companyName: z.string().trim().max(120).optional(),
      gstin: z.string().trim().max(20).optional(),
      primaryPlate: z.string().trim().max(24).optional(),
      fleetRcNumber: z.string().trim().max(40).optional(),
    });
    const data = schema.parse(req.body || {});
    const user = await User.findById(req.user._id);
    if (!user) throw new AppError(404, 'User not found', 'NOT_FOUND');

    user.name = data.name;
    if (user.role === ROLES.SUPPLIER) {
      if (data.companyName !== undefined) user.companyName = data.companyName;
      if (data.gstin !== undefined) {
        if (data.gstin && !GSTIN_REGEX.test(data.gstin)) {
          throw new AppError(
            400,
            'Enter a valid 15-character GSTIN (e.g. 27AABCU9603R1ZM)',
            'INVALID_GSTIN'
          );
        }
        user.gstin = data.gstin.toUpperCase();
      }
      if (data.primaryPlate !== undefined) {
        user.primaryPlate = data.primaryPlate.toUpperCase();
      }
      if (data.fleetRcNumber !== undefined) {
        user.fleetRcNumber = data.fleetRcNumber.toUpperCase();
      }
    }

    await user.save();
    res.json({ user: sanitizeUser(user) });
  })
);

router.post(
  '/change-password',
  requireAuth,
  authLimiter,
  asyncHandler(async (req, res) => {
    const schema = z.object({
      currentPassword: z.string().optional().default(''),
      newPassword: z
        .string()
        .min(6, 'New password must be at least 6 characters')
        .max(128),
    });
    const { currentPassword, newPassword } = schema.parse(req.body || {});
    const user = await User.findById(req.user._id).select('+passwordHash');
    if (!user) throw new AppError(404, 'User not found', 'NOT_FOUND');

    if (currentPassword) {
      const valid = await user.comparePassword(currentPassword);
      if (!valid) {
        throw new AppError(401, 'Current password is incorrect', 'INVALID_PASSWORD');
      }
    }

    user.passwordHash = await User.hashPassword(newPassword);
    await user.save();
    res.json({ ok: true, message: 'Password updated successfully' });
  })
);

export default router;
