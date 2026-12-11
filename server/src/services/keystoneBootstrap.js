import { ROLES } from '../constants/roles.js';
import { Bay, Truck, User, Warehouse } from '../models/index.js';
import { normalizePlate } from '../utils/dateUtils.js';

export const FIRM_DOMAIN = 'keystonecargo.in';
export const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/i;

const DRIVER_POOL = [
  { name: 'Suresh Patil', phone: '+91-9823011402', state: 'MH', rto: '12', type: '20ft Container' },
  { name: 'Ramesh Yadav', phone: '+91-9811450291', state: 'KA', rto: '01', type: 'Refrigerated' },
  { name: 'Manoj Tiwari', phone: '+91-9871223344', state: 'TN', rto: '09', type: 'Flatbed' },
  { name: 'Deepak Verma', phone: '+91-9845099812', state: 'GJ', rto: '03', type: 'Hazmat Tanker' },
  { name: 'Kiran Deshmukh', phone: '+91-9867123490', state: 'MH', rto: '14', type: '20ft Container' },
  { name: 'Harish Nair', phone: '+91-9847055612', state: 'KL', rto: '07', type: 'Refrigerated' },
  { name: 'Santosh Chauhan', phone: '+91-9829033411', state: 'RJ', rto: '14', type: 'Flatbed' },
  { name: 'Prakash Gowda', phone: '+91-9880144522', state: 'KA', rto: '51', type: '20ft Container' },
];

function randomLetters() {
  const chars = 'ABCDEFGHJKLMNPRSTUVWXYZ';
  return chars[Math.floor(Math.random() * chars.length)] + chars[Math.floor(Math.random() * chars.length)];
}

export async function seedSupplierFleet(supplierId, primaryPlate, ownerName = '') {
  const existingCount = await Truck.countDocuments({ supplierId, isActive: true });
  if (existingCount >= 5) return;

  const docs = [];
  const usedPlates = new Set();

  if (primaryPlate) {
    const clean = primaryPlate.trim().toUpperCase();
    const norm = normalizePlate(clean);
    usedPlates.add(norm);
    docs.push({
      supplierId,
      plateNumber: clean,
      normalizedPlate: norm,
      driverName: ownerName ? `${ownerName.split(' ')[0]} (Lead Driver)` : 'Rajesh Kumar',
      driverPhone: '+91-9876543210',
      vehicleType: '20ft Container',
      isActive: true,
    });
  }

  const shuffled = DRIVER_POOL.slice().sort(() => Math.random() - 0.5);
  for (const d of shuffled) {
    if (docs.length + existingCount >= 5) break;
    const num = Math.floor(1000 + Math.random() * 9000);
    const plate = `${d.state}-${d.rto}-${randomLetters()}-${num}`;
    const norm = normalizePlate(plate);
    if (usedPlates.has(norm)) continue;
    usedPlates.add(norm);
    docs.push({
      supplierId,
      plateNumber: plate,
      normalizedPlate: norm,
      driverName: d.name,
      driverPhone: d.phone,
      vehicleType: d.type,
      isActive: true,
    });
  }

  if (docs.length > 0) {
    await Truck.insertMany(docs, { ordered: false }).catch(() => {});
  }
}

export async function ensureKeystoneRoster() {
  let warehouse = await Warehouse.findOne({ code: 'WH-KEYSTONE-01' });
  if (!warehouse) {
    warehouse = await Warehouse.findOne();
    if (warehouse) {
      warehouse.code = 'WH-KEYSTONE-01';
      warehouse.name = 'Keystone Cargo Hub';
      await warehouse.save();
    } else {
      warehouse = await Warehouse.create({
        code: 'WH-KEYSTONE-01',
        name: 'Keystone Cargo Hub',
        address: '4500 Logistics Parkway, Bhiwandi Hub',
        location: { lat: 19.2813, lng: 73.0483 },
        timezone: 'Asia/Kolkata',
        operatingHours: { startHour: 6, endHour: 22 },
        slotDurationMinutes: 60,
      });
    }
  }

  const bayCount = await Bay.countDocuments({ warehouseId: warehouse._id });
  if (bayCount === 0) {
    await Bay.insertMany([
      { warehouseId: warehouse._id, bayCode: 'BAY-01', name: 'Keystone Dock 1', dockType: 'STANDARD', maxWeightKg: 28000 },
      { warehouseId: warehouse._id, bayCode: 'BAY-02', name: 'Keystone Dock 2', dockType: 'STANDARD', maxWeightKg: 28000 },
      { warehouseId: warehouse._id, bayCode: 'BAY-03', name: 'Cold Chain A', dockType: 'REFRIGERATED', maxWeightKg: 24000 },
      { warehouseId: warehouse._id, bayCode: 'BAY-04', name: 'Cold Chain B', dockType: 'REFRIGERATED', maxWeightKg: 24000 },
      { warehouseId: warehouse._id, bayCode: 'BAY-05', name: 'Heavy Flatbed 1', dockType: 'FLATBED', maxWeightKg: 40000 },
      { warehouseId: warehouse._id, bayCode: 'BAY-06', name: 'Heavy Flatbed 2', dockType: 'FLATBED', maxWeightKg: 40000 },
      { warehouseId: warehouse._id, bayCode: 'BAY-07', name: 'Hazmat Containment', dockType: 'HAZMAT', maxWeightKg: 20000 },
      { warehouseId: warehouse._id, bayCode: 'BAY-08', name: 'Overflow Dock 8', dockType: 'STANDARD', maxWeightKg: 25000 },
    ]);
  }

  // Ensure 2 Supervisors (SUP01..SUP02) + 20 Gate Guards (GRD01..GRD20)
  const staffSpecs = [];
  for (let i = 1; i <= 2; i += 1) {
    const id = `SUP${String(i).padStart(2, '0')}`;
    const email = `${id.toLowerCase()}@${FIRM_DOMAIN}`;
    staffSpecs.push({
      email,
      password: email,
      name: `Keystone Supervisor ${String(i).padStart(2, '0')}`,
      role: ROLES.SUPERVISOR,
      companyName: 'Keystone Cargo',
      warehouseId: warehouse._id,
      fleetVerified: true,
    });
  }
  for (let i = 1; i <= 20; i += 1) {
    const id = `GRD${String(i).padStart(2, '0')}`;
    const email = `${id.toLowerCase()}@${FIRM_DOMAIN}`;
    staffSpecs.push({
      email,
      password: email,
      name: `Keystone Guard ${String(i).padStart(2, '0')}`,
      role: ROLES.GUARD,
      companyName: 'Keystone Cargo Security',
      warehouseId: warehouse._id,
      fleetVerified: true,
    });
  }

  const existingEmails = new Set(
    (
      await User.find({ email: { $in: staffSpecs.map((s) => s.email) } })
        .select('email')
        .lean()
    ).map((u) => u.email)
  );

  const missing = staffSpecs.filter((spec) => !existingEmails.has(spec.email));
  if (missing.length > 0) {
    const docs = await Promise.all(
      missing.map(async (spec) => ({
        email: spec.email,
        passwordHash: await User.hashPassword(spec.password),
        name: spec.name,
        role: spec.role,
        companyName: spec.companyName,
        warehouseId: spec.warehouseId,
        fleetVerified: true,
      }))
    );
    await User.insertMany(docs, { ordered: false }).catch(() => {});
  }

  // Ensure demo supplier exists for Quick Switch
  const demoSupEmail = 'supplier1@acme-logistics.local';
  let demoSup = await User.findOne({ email: demoSupEmail });
  if (!demoSup) {
    const passwordHash = await User.hashPassword('DockGate123!');
    demoSup = await User.create({
      email: demoSupEmail,
      passwordHash,
      name: 'Priya Nair',
      role: ROLES.SUPPLIER,
      companyName: 'Acme Logistics Ltd.',
      gstin: '27AABCU9603R1ZM',
      primaryPlate: 'KA-01-HG-4421',
      fleetRcNumber: 'RC-KA01-2026-881',
      fleetVerified: true,
      warehouseId: null,
    });
    await seedSupplierFleet(demoSup._id, 'KA-01-HG-4421', 'Priya Nair');
  }
}
