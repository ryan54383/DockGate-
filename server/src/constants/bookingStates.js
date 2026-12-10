import { ROLES } from './roles.js';

export const BOOKING_STATUS = Object.freeze({
  AVAILABLE: 'AVAILABLE',
  REQUESTED: 'REQUESTED',
  APPROVED: 'APPROVED',
  CHECKED_IN: 'CHECKED_IN',
  COMPLETED: 'COMPLETED',
  REJECTED: 'REJECTED',
  NO_SHOW: 'NO_SHOW',
  CANCELLED: 'CANCELLED',
});

/**
 * Active statuses occupy a (bayId, slotStart) slot and are enforced by
 * the partial unique index on Booking.
 */
export const ACTIVE_BOOKING_STATUSES = Object.freeze([
  BOOKING_STATUS.REQUESTED,
  BOOKING_STATUS.APPROVED,
  BOOKING_STATUS.CHECKED_IN,
]);

export const PERSISTED_BOOKING_STATUSES = Object.freeze([
  BOOKING_STATUS.REQUESTED,
  BOOKING_STATUS.APPROVED,
  BOOKING_STATUS.CHECKED_IN,
  BOOKING_STATUS.COMPLETED,
  BOOKING_STATUS.REJECTED,
  BOOKING_STATUS.NO_SHOW,
  BOOKING_STATUS.CANCELLED,
]);

export const TERMINAL_BOOKING_STATUSES = Object.freeze([
  BOOKING_STATUS.COMPLETED,
  BOOKING_STATUS.REJECTED,
  BOOKING_STATUS.NO_SHOW,
  BOOKING_STATUS.CANCELLED,
]);

/**
 * Strict state machine transitions with authorized roles for each transition.
 * AVAILABLE -> REQUESTED is handled at booking creation (by supplier).
 */
export const ALLOWED_TRANSITIONS = Object.freeze({
  [BOOKING_STATUS.REQUESTED]: {
    [BOOKING_STATUS.APPROVED]: [ROLES.SUPERVISOR],
    [BOOKING_STATUS.REJECTED]: [ROLES.SUPERVISOR],
    [BOOKING_STATUS.CANCELLED]: [ROLES.SUPPLIER],
  },
  [BOOKING_STATUS.APPROVED]: {
    [BOOKING_STATUS.CHECKED_IN]: [ROLES.GUARD],
    [BOOKING_STATUS.NO_SHOW]: [ROLES.SUPERVISOR],
    [BOOKING_STATUS.CANCELLED]: [ROLES.SUPPLIER],
  },
  [BOOKING_STATUS.CHECKED_IN]: {
    [BOOKING_STATUS.COMPLETED]: [ROLES.GUARD],
  },
  [BOOKING_STATUS.COMPLETED]: {},
  [BOOKING_STATUS.REJECTED]: {},
  [BOOKING_STATUS.NO_SHOW]: {},
  [BOOKING_STATUS.CANCELLED]: {},
});

export function canTransition(fromStatus, toStatus, actorRole) {
  const allowedTargets = ALLOWED_TRANSITIONS[fromStatus];
  if (!allowedTargets) return false;
  const allowedRoles = allowedTargets[toStatus];
  if (!allowedRoles) return false;
  return allowedRoles.includes(actorRole);
}
