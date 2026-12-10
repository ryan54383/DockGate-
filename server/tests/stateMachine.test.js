import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BOOKING_STATUS,
  canTransition,
} from '../src/constants/bookingStates.js';
import { ROLES } from '../src/constants/roles.js';
import {
  getUtcDayRange,
  isExactHourUtc,
  isWithinOperatingHours,
  makeIstSlotDate,
  normalizePlate,
} from '../src/utils/dateUtils.js';

test('Booking state machine enforces strict role-based transitions', () => {
  assert.equal(canTransition(BOOKING_STATUS.REQUESTED, BOOKING_STATUS.APPROVED, ROLES.SUPERVISOR), true);
  assert.equal(canTransition(BOOKING_STATUS.REQUESTED, BOOKING_STATUS.REJECTED, ROLES.SUPERVISOR), true);
  assert.equal(canTransition(BOOKING_STATUS.REQUESTED, BOOKING_STATUS.APPROVED, ROLES.SUPPLIER), false);
  assert.equal(canTransition(BOOKING_STATUS.REQUESTED, BOOKING_STATUS.APPROVED, ROLES.GUARD), false);

  assert.equal(canTransition(BOOKING_STATUS.APPROVED, BOOKING_STATUS.CHECKED_IN, ROLES.GUARD), true);
  assert.equal(canTransition(BOOKING_STATUS.CHECKED_IN, BOOKING_STATUS.COMPLETED, ROLES.GUARD), true);
  assert.equal(canTransition(BOOKING_STATUS.APPROVED, BOOKING_STATUS.CHECKED_IN, ROLES.SUPERVISOR), false);

  assert.equal(canTransition(BOOKING_STATUS.APPROVED, BOOKING_STATUS.NO_SHOW, ROLES.SUPERVISOR), true);
  assert.equal(canTransition(BOOKING_STATUS.APPROVED, BOOKING_STATUS.NO_SHOW, ROLES.GUARD), false);

  // Supplier can cancel REQUESTED or APPROVED before check-in; cannot cancel after check-in
  assert.equal(canTransition(BOOKING_STATUS.REQUESTED, BOOKING_STATUS.CANCELLED, ROLES.SUPPLIER), true);
  assert.equal(canTransition(BOOKING_STATUS.APPROVED, BOOKING_STATUS.CANCELLED, ROLES.SUPPLIER), true);
  assert.equal(canTransition(BOOKING_STATUS.CHECKED_IN, BOOKING_STATUS.CANCELLED, ROLES.SUPPLIER), false);
  assert.equal(canTransition(BOOKING_STATUS.REQUESTED, BOOKING_STATUS.CANCELLED, ROLES.GUARD), false);

  assert.equal(canTransition(BOOKING_STATUS.COMPLETED, BOOKING_STATUS.APPROVED, ROLES.SUPERVISOR), false);
  assert.equal(canTransition(BOOKING_STATUS.REJECTED, BOOKING_STATUS.APPROVED, ROLES.SUPERVISOR), false);
  assert.equal(canTransition(BOOKING_STATUS.NO_SHOW, BOOKING_STATUS.CHECKED_IN, ROLES.GUARD), false);
  assert.equal(canTransition(BOOKING_STATUS.CANCELLED, BOOKING_STATUS.APPROVED, ROLES.SUPERVISOR), false);
});

test('IST slot boundary, operating hours, and plate normalization work correctly', () => {
  // 14:00 IST == 08:30 UTC
  const ist14 = makeIstSlotDate('2026-12-02', 14);
  assert.equal(ist14.toISOString(), '2026-12-02T08:30:00.000Z');
  assert.equal(isExactHourUtc(ist14), true);
  assert.equal(isExactHourUtc(new Date('2026-12-02T08:45:00.000Z')), false);

  const hours = { startHour: 6, endHour: 22 };
  assert.equal(isWithinOperatingHours(makeIstSlotDate('2026-12-02', 6), hours), true);
  assert.equal(isWithinOperatingHours(makeIstSlotDate('2026-12-02', 21), hours), true);
  assert.equal(isWithinOperatingHours(makeIstSlotDate('2026-12-02', 22), hours), false);
  assert.equal(isWithinOperatingHours(makeIstSlotDate('2026-12-02', 5), hours), false);

  const range = getUtcDayRange('2026-12-02');
  assert.equal(range.istDateStr, '2026-12-02');
  assert.equal(range.start.toISOString(), '2026-12-01T18:30:00.000Z');
  assert.equal(range.end.toISOString(), '2026-12-02T18:29:59.999Z');
  assert.equal(getUtcDayRange('invalid-date'), null);

  assert.equal(normalizePlate('mh 12-tr 9088'), 'MH12TR9088');
  assert.equal(normalizePlate('KA-01-HG-4421'), 'KA01HG4421');
});
