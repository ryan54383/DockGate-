import crypto from 'node:crypto';
import { Router } from 'express';
import { OAuth2Client } from 'google-auth-library';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { env } from '../config/env.js';
import { ROLES } from '../constants/roles.js';
import { User } from '../models/index.js';
import { requireAuth } from '../middleware/auth.js';
import { createRateLimiter } from '../middleware/rateLimit.js';
import { AppError, asyncHandler } from '../utils/errors.js';

const router = Router();
const authLimiter = createRateLimiter({ windowMs: 60_000, max: 30 });
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID || '');

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const registerSupplierSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  name: z.string().min(2).max(100),
  companyName: z.string().min(2).max(120),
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
    const data = registerSupplierSchema.parse(req.body);
    const existing = await User.findOne({ email: data.email.toLowerCase() }).lean();
    if (existing) {
      throw new AppError(409, 'Email is already registered', 'EMAIL_IN_USE');
    }

    const passwordHash = await User.hashPassword(data.password);
    const user = await User.create({
      email: data.email.toLowerCase(),
      passwordHash,
      name: data.name,
      companyName: data.companyName,
      role: ROLES.SUPPLIER,
      warehouseId: null,
    });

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
    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId) {
      throw new AppError(
        500,
        'GOOGLE_CLIENT_ID is not configured on the server',
        'GOOGLE_NOT_CONFIGURED'
      );
    }

    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: clientId,
    });
    const payload = ticket.getPayload();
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
        companyName: payload.hd || 'Google Workspace',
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

router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json({ user: sanitizeUser(req.user) });
  })
);

export default router;
