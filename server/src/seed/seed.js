import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { connectDB, disconnectDB } from '../config/db.js';
import { BOOKING_STATUS } from '../constants/bookingStates.js';
import { ROLES } from '../constants/roles.js';
import { Bay, Booking, GateEvent, Truck, User, Warehouse } from '../models/index.js';
import { getUtcDayRange, makeIstSlotDate } from '../utils/dateUtils.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEMO_PASSWORD = process.env.SEED_PASSWORD || 'DockGate123!';

async function runSeed() {
  const raw = fs.readFileSync(path.join(__dirname, 'seedData.json'), 'utf8');
  const data = JSON.parse(raw);

  await connectDB();
  console.log('Connected to MongoDB for seeding...');

  // Ensure all schema indexes (including partial unique index) are created
  await Promise.all([
    Warehouse.syncIndexes(),
    User.syncIndexes(),
    Bay.syncIndexes(),
    Booking.syncIndexes(),
    Truck.syncIndexes(),
    GateEvent.syncIndexes(),
  ]);

  // Clear existing data for a clean day-one seed
  await Promise.all([
    GateEvent.collection.drop().catch(() => {}),
    Booking.deleteMany({}),
    Truck.deleteMany({}),
    Bay.deleteMany({}),
    User.deleteMany({}),
    Warehouse.deleteMany({}),
  ]);
  await GateEvent.syncIndexes();

  const warehouse = await Warehouse.create(data.warehouse);
  console.log(`Created warehouse: ${warehouse.code} (${warehouse.name})`);

  const bays = await Bay.insertMany(
    data.bays.map((b) => ({
      ...b,
      warehouseId: warehouse._id,
    }))
  );
  console.log(`Created ${bays.length} loading bays`);

  const passwordHash = await User.hashPassword(DEMO_PASSWORD);
  const createdUsers = {};
  for (const u of data.users) {
    const user = await User.create({
      ...u,
      passwordHash,
      warehouseId:
        u.role === ROLES.SUPPLIER ? null : warehouse._id,
    });
    createdUsers[u.email] = user;
  }
  console.log(`Created ${Object.keys(createdUsers).length} users (password: ${DEMO_PASSWORD})`);

  // Seed sample bookings for today (IST)
  const { istDateStr } = getUtcDayRange();
  const makeTodaySlot = (hour) => makeIstSlotDate(istDateStr, hour);

  const supervisor = createdUsers['supervisor@dockgate.local'];
  const guard = createdUsers['guard@dockgate.local'];
  const supplier1 = createdUsers['supplier1@acme-logistics.local'];
  const supplier2 = createdUsers['supplier2@veridian-freight.local'];

  // Seed known fleet trucks for each supplier
  await Truck.insertMany([
    {
      supplierId: supplier1._id,
      plateNumber: 'KA-01-HG-4421',
      normalizedPlate: 'KA01HG4421',
      driverName: 'Rajesh Kumar',
      driverPhone: '+91-9876543210',
      vehicleType: '20ft Container',
    },
    {
      supplierId: supplier1._id,
      plateNumber: 'TN-09-FL-3310',
      normalizedPlate: 'TN09FL3310',
      driverName: 'Arjun Patel',
      driverPhone: '+91-9822011223',
      vehicleType: '32ft Container',
    },
    {
      supplierId: supplier2._id,
      plateNumber: 'MH-12-TR-9088',
      normalizedPlate: 'MH12TR9088',
      driverName: 'Vikram Singh',
      driverPhone: '+91-9811122233',
      vehicleType: 'Cold / Reefer Truck',
    },
  ]);

  // 1. APPROVED booking for today
  const slot1 = makeTodaySlot(14);
  const b1 = await Booking.create({
    warehouseId: warehouse._id,
    bayId: bays[0]._id,
    supplierId: supplier1._id,
    slotStart: slot1,
    slotEnd: new Date(slot1.getTime() + 3600000),
    status: BOOKING_STATUS.APPROVED,
    plateNumber: 'KA-01-HG-4421',
    driverName: 'Rajesh Kumar',
    driverPhone: '+91-9876543210',
    vehicleType: '20ft Container',
    poNumber: 'PO-2026-8812',
    cargoType: 'Electronics Pallets',
    gatePassCode: '4829',
    driverToken: 'pass4829demo',
    tracking: {
      lat: 19.265,
      lng: 73.031,
      updatedAt: new Date(),
      isSharing: true,
    },
  });

  await GateEvent.insertMany([
    {
      bookingId: b1._id,
      warehouseId: warehouse._id,
      bayId: bays[0]._id,
      fromStatus: BOOKING_STATUS.AVAILABLE,
      toStatus: BOOKING_STATUS.REQUESTED,
      actorId: supplier1._id,
      actorRole: ROLES.SUPPLIER,
      note: 'Seeded booking request',
    },
    {
      bookingId: b1._id,
      warehouseId: warehouse._id,
      bayId: bays[0]._id,
      fromStatus: BOOKING_STATUS.REQUESTED,
      toStatus: BOOKING_STATUS.APPROVED,
      actorId: supervisor._id,
      actorRole: ROLES.SUPERVISOR,
      note: 'Approved for afternoon dock window',
    },
  ]);

  // 2. CHECKED_IN booking for today
  const slot2 = makeTodaySlot(12);
  const b2 = await Booking.create({
    warehouseId: warehouse._id,
    bayId: bays[2]._id,
    supplierId: supplier2._id,
    slotStart: slot2,
    slotEnd: new Date(slot2.getTime() + 3600000),
    status: BOOKING_STATUS.CHECKED_IN,
    plateNumber: 'MH-12-TR-9088',
    driverName: 'Vikram Singh',
    driverPhone: '+91-9811122233',
    vehicleType: '14ft Truck',
    poNumber: 'PO-2026-8819',
    cargoType: 'Chilled Dairy',
    gatePassCode: '7314',
    checkedInAt: new Date(),
  });

  await GateEvent.insertMany([
    {
      bookingId: b2._id,
      warehouseId: warehouse._id,
      bayId: bays[2]._id,
      fromStatus: BOOKING_STATUS.AVAILABLE,
      toStatus: BOOKING_STATUS.REQUESTED,
      actorId: supplier2._id,
      actorRole: ROLES.SUPPLIER,
      note: 'Seeded cold-chain booking',
    },
    {
      bookingId: b2._id,
      warehouseId: warehouse._id,
      bayId: bays[2]._id,
      fromStatus: BOOKING_STATUS.REQUESTED,
      toStatus: BOOKING_STATUS.APPROVED,
      actorId: supervisor._id,
      actorRole: ROLES.SUPERVISOR,
      note: 'Approved for Cold Chain A',
    },
    {
      bookingId: b2._id,
      warehouseId: warehouse._id,
      bayId: bays[2]._id,
      fromStatus: BOOKING_STATUS.APPROVED,
      toStatus: BOOKING_STATUS.CHECKED_IN,
      actorId: guard._id,
      actorRole: ROLES.GUARD,
      note: 'Verified plate and gate pass at main gate',
    },
  ]);

  // 3. REQUESTED booking awaiting supervisor approval
  const slot3 = makeTodaySlot(16);
  const b3 = await Booking.create({
    warehouseId: warehouse._id,
    bayId: bays[4]._id,
    supplierId: supplier1._id,
    slotStart: slot3,
    slotEnd: new Date(slot3.getTime() + 3600000),
    status: BOOKING_STATUS.REQUESTED,
    plateNumber: 'TN-09-FL-3310',
    driverName: 'Arjun Patel',
    poNumber: 'PO-2026-8830',
    cargoType: 'Steel Coils',
  });

  await GateEvent.create({
    bookingId: b3._id,
    warehouseId: warehouse._id,
    bayId: bays[4]._id,
    fromStatus: BOOKING_STATUS.AVAILABLE,
    toStatus: BOOKING_STATUS.REQUESTED,
    actorId: supplier1._id,
    actorRole: ROLES.SUPPLIER,
    note: 'Awaiting supervisor approval',
  });

  console.log('Seeded 3 sample bookings and gate_events successfully.');
  await disconnectDB();
}

runSeed().catch(async (err) => {
  console.error('Seed failed:', err);
  await disconnectDB();
  process.exit(1);
});
