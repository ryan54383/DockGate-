import crypto from 'crypto';
import {
  ACTIVE_BOOKING_STATUSES,
  ALLOWED_TRANSITIONS,
  BOOKING_STATUS,
  canTransition,
} from '../constants/bookingStates.js';
import { ROLES } from '../constants/roles.js';
import { Bay, Booking, GateEvent, Truck, Warehouse } from '../models/index.js';
import {
  getUtcDayRange,
  isExactHourUtc,
  isWithinOperatingHours,
  normalizePlate,
} from '../utils/dateUtils.js';
import { AppError } from '../utils/errors.js';

async function generateGatePassPin(warehouseId) {
  for (let attempt = 0; attempt < 15; attempt += 1) {
    const pin = String(crypto.randomInt(1000, 10000));
    const exists = await Booking.exists({
      warehouseId,
      gatePassCode: pin,
      status: { $in: [BOOKING_STATUS.APPROVED, BOOKING_STATUS.CHECKED_IN] },
    });
    if (!exists) return pin;
  }
  return String(crypto.randomInt(100000, 1000000));
}

function validateSlotTimestamp(slotStart) {
  const start = new Date(slotStart);
  if (!isExactHourUtc(start)) {
    throw new AppError(
      400,
      'slotStart must be an exact top-of-the-hour IST timestamp',
      'INVALID_SLOT_BOUNDARY'
    );
  }

  const istOffsetMs = 330 * 60 * 1000;
  const nowIst = new Date(Date.now() + istOffsetMs);
  const currentIstHourStart = new Date(
    Date.UTC(
      nowIst.getUTCFullYear(),
      nowIst.getUTCMonth(),
      nowIst.getUTCDate(),
      nowIst.getUTCHours(),
      0,
      0,
      0
    ) - istOffsetMs
  );
  if (start < currentIstHourStart) {
    throw new AppError(
      400,
      'Cannot book a loading bay slot in the past',
      'PAST_SLOT'
    );
  }

  return start;
}

/**
 * Creates a supplier booking either for a specific bayId OR by auto-assigning
 * an open ACTIVE bay matching (warehouseId, dockType) at slotStart.
 * Retries automatically across candidate bays if a concurrent 11000 conflict occurs.
 */
export async function createSupplierBooking({
  supplierUser,
  bayId,
  warehouseId,
  dockType = 'STANDARD',
  slotStart,
  plateNumber,
  driverName,
  driverPhone,
  vehicleType,
  poNumber,
  cargoType,
  notes,
}) {
  const start = validateSlotTimestamp(slotStart);
  const slotEnd = new Date(start.getTime() + 60 * 60 * 1000);

  let candidateBays = [];
  let targetWarehouseId = warehouseId;

  if (bayId) {
    const bay = await Bay.findById(bayId).lean();
    if (!bay) {
      throw new AppError(404, 'Loading bay not found', 'BAY_NOT_FOUND');
    }
    if (bay.status !== 'ACTIVE') {
      throw new AppError(409, 'Selected bay is currently under repair', 'BAY_UNAVAILABLE');
    }
    candidateBays = [bay];
    targetWarehouseId = bay.warehouseId;
  } else {
    if (!targetWarehouseId) {
      throw new AppError(400, 'Either bayId or warehouseId is required', 'MISSING_WAREHOUSE_ID');
    }
    const allBaysOfType = await Bay.find({
      warehouseId: targetWarehouseId,
      dockType,
      status: 'ACTIVE',
    })
      .sort({ bayCode: 1 })
      .lean();

    if (allBaysOfType.length === 0) {
      throw new AppError(404, `No active ${dockType} bays available`, 'NO_BAYS_AVAILABLE');
    }

    const busyBookings = await Booking.find({
      warehouseId: targetWarehouseId,
      slotStart: start,
      status: { $in: ACTIVE_BOOKING_STATUSES },
      bayId: { $in: allBaysOfType.map((b) => b._id) },
    })
      .select('bayId')
      .lean();

    const busySet = new Set(busyBookings.map((b) => b.bayId.toString()));
    candidateBays = allBaysOfType.filter((b) => !busySet.has(b._id.toString()));

    if (candidateBays.length === 0) {
      throw new AppError(
        409,
        `All ${dockType} bays are booked for this time slot`,
        'SLOT_ALREADY_BOOKED'
      );
    }
  }

  const warehouse = await Warehouse.findById(targetWarehouseId).lean();
  if (!warehouse || !warehouse.isActive) {
    throw new AppError(404, 'Warehouse not found or inactive', 'WAREHOUSE_INACTIVE');
  }

  // Enforce per-bay custom operating hours when configured by Supervisor
  const istHour = new Date(start.getTime() + 330 * 60 * 1000).getUTCHours();
  candidateBays = candidateBays.filter((b) => {
    const bStart = b.operatingHours?.startHour ?? warehouse.operatingHours.startHour;
    const bEnd = b.operatingHours?.endHour ?? warehouse.operatingHours.endHour;
    return istHour >= bStart && istHour < bEnd;
  });
  if (candidateBays.length === 0) {
    throw new AppError(
      409,
      'Selected bay or truck type is closed during this time slot',
      'BAY_CLOSED_FOR_SLOT'
    );
  }

  if (!isWithinOperatingHours(start, warehouse.operatingHours)) {
    throw new AppError(
      400,
      `Slot hour must be within warehouse operating hours (${warehouse.operatingHours.startHour}:00–${warehouse.operatingHours.endHour}:00 IST)`,
      'OUTSIDE_OPERATING_HOURS'
    );
  }

  // Prevent same truck plate from double-booking the same hour
  const normPlate = normalizePlate(plateNumber);
  const plateConflict = await Booking.exists({
    warehouseId: warehouse._id,
    normalizedPlate: normPlate,
    slotStart: start,
    status: { $in: ACTIVE_BOOKING_STATUSES },
  });
  if (plateConflict) {
    throw new AppError(
      409,
      'This truck already has an active booking for this time slot',
      'PLATE_ALREADY_BOOKED'
    );
  }

  // Anti-hoarding quota: max 2 active bookings per hour & max 8 active bookings per day per supplier
  const istDayStr = new Date(start.getTime() + 330 * 60 * 1000).toISOString().slice(0, 10);
  const dayRange = getUtcDayRange(istDayStr);
  const [hourCount, dayCount] = await Promise.all([
    Booking.countDocuments({
      supplierId: supplierUser._id,
      slotStart: start,
      status: { $in: ACTIVE_BOOKING_STATUSES },
    }),
    Booking.countDocuments({
      supplierId: supplierUser._id,
      slotStart: { $gte: dayRange.start, $lte: dayRange.end },
      status: { $in: ACTIVE_BOOKING_STATUSES },
    }),
  ]);
  if (hourCount >= 2) {
    throw new AppError(
      429,
      'Limit reached: maximum 2 active bookings per hour per supplier',
      'SUPPLIER_HOURLY_LIMIT'
    );
  }
  if (dayCount >= 8) {
    throw new AppError(
      429,
      'Limit reached: maximum 8 active bookings per day per supplier',
      'SUPPLIER_DAILY_LIMIT'
    );
  }

  const resolvedPo =
    (poNumber || '').trim().toUpperCase() ||
    `CH-${crypto.randomInt(1000, 10000)}`;

  for (const bay of candidateBays) {
    try {
      const gatePassCode = await generateGatePassPin(warehouse._id);
      const driverToken = crypto.randomBytes(6).toString('hex');
      const booking = await Booking.create({
        warehouseId: warehouse._id,
        bayId: bay._id,
        supplierId: supplierUser._id,
        slotStart: start,
        slotEnd,
        status: BOOKING_STATUS.APPROVED,
        gatePassCode,
        driverToken,
        plateNumber,
        driverName,
        driverPhone: driverPhone || '',
        vehicleType: vehicleType || '20ft Container',
        poNumber: resolvedPo,
        cargoType: cargoType || 'General Palletized',
        notes: notes || '',
      });

      await GateEvent.create({
        bookingId: booking._id,
        warehouseId: booking.warehouseId,
        bayId: booking.bayId,
        fromStatus: BOOKING_STATUS.AVAILABLE,
        toStatus: BOOKING_STATUS.APPROVED,
        actorId: supplierUser._id,
        actorRole: ROLES.SUPPLIER,
        note: `Instant auto-approved & assigned ${bay.bayCode} (PIN ${gatePassCode})`,
      });

      // Auto-register/update this truck in the supplier's known fleet for 1-tap reuse
      const normPlate = normalizePlate(plateNumber);
      if (normPlate) {
        await Truck.findOneAndUpdate(
          { supplierId: supplierUser._id, normalizedPlate: normPlate },
          {
            $set: {
              plateNumber: plateNumber.toUpperCase(),
              normalizedPlate: normPlate,
              driverName,
              driverPhone: driverPhone || '',
              vehicleType: vehicleType || '20ft Container',
              isActive: true,
            },
          },
          { upsert: true, runValidators: true }
        );
      }

      await booking.populate('bayId', 'bayCode name dockType');
      return booking;
    } catch (err) {
      if (err?.code === 11000 && candidateBays.length > 1) {
        // Concurrent request took this bay; try next open bay
        continue;
      }
      throw err;
    }
  }

  throw new AppError(
    409,
    'All bays of this type were just booked; please pick another time',
    'SLOT_ALREADY_BOOKED'
  );
}

export async function updateSupplierBookingVehicle({
  bookingId,
  supplierUser,
  plateNumber,
  driverName,
  driverPhone,
  vehicleType,
}) {
  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw new AppError(404, 'Booking not found', 'BOOKING_NOT_FOUND');
  }

  if (booking.supplierId.toString() !== supplierUser._id.toString()) {
    throw new AppError(403, 'You can only update your own bookings', 'FORBIDDEN');
  }

  if (
    booking.status !== BOOKING_STATUS.REQUESTED &&
    booking.status !== BOOKING_STATUS.APPROVED
  ) {
    throw new AppError(
      409,
      'Truck or driver can only be changed before gate check-in',
      'VEHICLE_UPDATE_LOCKED'
    );
  }

  const updates = {};
  if (plateNumber !== undefined) {
    const newNorm = normalizePlate(plateNumber);
    const conflict = await Booking.exists({
      _id: { $ne: booking._id },
      warehouseId: booking.warehouseId,
      normalizedPlate: newNorm,
      slotStart: booking.slotStart,
      status: { $in: ACTIVE_BOOKING_STATUSES },
    });
    if (conflict) {
      throw new AppError(
        409,
        'This truck already has an active booking for this time slot',
        'PLATE_ALREADY_BOOKED'
      );
    }
    updates.plateNumber = plateNumber;
    updates.normalizedPlate = newNorm;
  }
  if (driverName !== undefined) updates.driverName = driverName;
  if (driverPhone !== undefined) updates.driverPhone = driverPhone;
  if (vehicleType !== undefined) updates.vehicleType = vehicleType;

  const updated = await Booking.findOneAndUpdate(
    { _id: booking._id, status: booking.status },
    { $set: updates },
    { new: true, runValidators: true }
  );

  if (!updated) {
    throw new AppError(409, 'Booking was modified concurrently', 'CONCURRENT_MODIFICATION');
  }

  await GateEvent.create({
    bookingId: updated._id,
    warehouseId: updated.warehouseId,
    bayId: updated.bayId,
    fromStatus: updated.status,
    toStatus: updated.status,
    actorId: supplierUser._id,
    actorRole: ROLES.SUPPLIER,
    note: `Updated truck/driver: ${updated.plateNumber} (${updated.driverName})`,
  });

  return updated;
}

export async function transitionBookingStatus({
  bookingId,
  toStatus,
  actor,
  note = '',
  rejectionReason = '',
}) {
  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw new AppError(404, 'Booking not found', 'BOOKING_NOT_FOUND');
  }

  if (
    actor.role === ROLES.SUPPLIER &&
    booking.supplierId.toString() !== actor._id.toString()
  ) {
    throw new AppError(403, 'You can only manage your own bookings', 'FORBIDDEN');
  }

  if (
    (actor.role === ROLES.GUARD || actor.role === ROLES.SUPERVISOR) &&
    (!actor.warehouseId ||
      booking.warehouseId.toString() !== actor.warehouseId.toString())
  ) {
    throw new AppError(
      403,
      'You can only manage bookings for your assigned warehouse',
      'WAREHOUSE_SCOPE_VIOLATION'
    );
  }

  const possibleTargets = ALLOWED_TRANSITIONS[booking.status] || {};
  if (!possibleTargets[toStatus]) {
    throw new AppError(
      409,
      `Cannot transition booking from ${booking.status} to ${toStatus}`,
      'INVALID_STATE_TRANSITION'
    );
  }

  if (!canTransition(booking.status, toStatus, actor.role)) {
    throw new AppError(
      403,
      `Role '${actor.role}' is not authorized to transition from ${booking.status} to ${toStatus}`,
      'FORBIDDEN_TRANSITION'
    );
  }

  const updateFields = { status: toStatus };

  if (toStatus === BOOKING_STATUS.REJECTED) {
    const cleanReason = (rejectionReason || note || '').trim();
    if (!cleanReason) {
      throw new AppError(
        400,
        'A rejectionReason is required when rejecting a booking',
        'REJECTION_REASON_REQUIRED'
      );
    }
    updateFields.rejectionReason = cleanReason;
  }

  if (toStatus === BOOKING_STATUS.APPROVED) {
    updateFields.gatePassCode = await generateGatePassPin(booking.warehouseId);
    if (!booking.driverToken) {
      updateFields.driverToken = crypto.randomBytes(6).toString('hex');
    }
  }

  if (toStatus === BOOKING_STATUS.CHECKED_IN) {
    const todayRange = getUtcDayRange();
    if (
      booking.slotStart < todayRange.start ||
      booking.slotStart > todayRange.end
    ) {
      throw new AppError(
        409,
        'Gate guards can only check in vehicles scheduled for today',
        'NOT_TODAY_SCHEDULE'
      );
    }
    updateFields.checkedInAt = new Date();
  }

  if (toStatus === BOOKING_STATUS.COMPLETED) {
    updateFields.completedAt = new Date();
  }

  const fromStatus = booking.status;
  const updated = await Booking.findOneAndUpdate(
    { _id: booking._id, status: fromStatus },
    { $set: updateFields },
    { new: true }
  );

  if (!updated) {
    throw new AppError(
      409,
      'Booking state was modified concurrently; please refresh and try again',
      'CONCURRENT_MODIFICATION'
    );
  }

  await GateEvent.create({
    bookingId: updated._id,
    warehouseId: updated.warehouseId,
    bayId: updated.bayId,
    fromStatus,
    toStatus,
    actorId: actor._id,
    actorRole: actor.role,
    note: updateFields.rejectionReason || note || '',
  });

  return updated;
}

const NO_SHOW_GRACE_MS = 30 * 60 * 1000;

/**
 * Automatically marks APPROVED bookings as NO_SHOW once slotEnd + 30 min grace has passed.
 */
export async function autoExpireNoShows(warehouseId) {
  if (!warehouseId) return 0;
  const cutoff = new Date(Date.now() - NO_SHOW_GRACE_MS);
  const expired = await Booking.find({
    warehouseId,
    status: BOOKING_STATUS.APPROVED,
    slotEnd: { $lt: cutoff },
  })
    .select('_id warehouseId bayId supplierId')
    .lean();

  let count = 0;
  for (const bk of expired) {
    const updated = await Booking.findOneAndUpdate(
      { _id: bk._id, status: BOOKING_STATUS.APPROVED },
      { $set: { status: BOOKING_STATUS.NO_SHOW } },
      { new: true }
    );
    if (updated) {
      count += 1;
      await GateEvent.create({
        bookingId: updated._id,
        warehouseId: updated.warehouseId,
        bayId: updated.bayId,
        fromStatus: BOOKING_STATUS.APPROVED,
        toStatus: BOOKING_STATUS.NO_SHOW,
        actorId: bk.supplierId,
        actorRole: ROLES.SUPERVISOR,
        note: 'Auto-marked missed slot after 30m grace period',
      });
    }
  }
  return count;
}

/**
 * Automatically reassigns upcoming REQUESTED/APPROVED bookings when a bay is paused for repair.
 */
export async function reassignBookingsFromPausedBay({ bay, actor }) {
  const now = new Date();
  const affected = await Booking.find({
    bayId: bay._id,
    status: { $in: [BOOKING_STATUS.REQUESTED, BOOKING_STATUS.APPROVED] },
    slotEnd: { $gt: now },
  }).lean();

  if (affected.length === 0) {
    return { reassignedCount: 0, strandedCount: 0 };
  }

  const candidateBays = await Bay.find({
    warehouseId: bay.warehouseId,
    dockType: bay.dockType,
    status: 'ACTIVE',
    _id: { $ne: bay._id },
  })
    .sort({ bayCode: 1 })
    .lean();

  let reassignedCount = 0;
  let strandedCount = 0;

  for (const bk of affected) {
    let moved = false;
    for (const altBay of candidateBays) {
      const busy = await Booking.exists({
        bayId: altBay._id,
        slotStart: bk.slotStart,
        status: { $in: ACTIVE_BOOKING_STATUSES },
      });
      if (busy) continue;

      try {
        const updated = await Booking.findOneAndUpdate(
          { _id: bk._id, bayId: bay._id, status: bk.status },
          { $set: { bayId: altBay._id } },
          { new: true }
        );
        if (updated) {
          reassignedCount += 1;
          moved = true;
          await GateEvent.create({
            bookingId: updated._id,
            warehouseId: updated.warehouseId,
            bayId: altBay._id,
            fromStatus: updated.status,
            toStatus: updated.status,
            actorId: actor._id,
            actorRole: actor.role,
            note: `Auto-reassigned from ${bay.bayCode} (paused) to ${altBay.bayCode}`,
          });
          break;
        }
      } catch (err) {
        if (err?.code === 11000) continue;
        throw err;
      }
    }
    if (!moved) strandedCount += 1;
  }

  return { reassignedCount, strandedCount };
}
