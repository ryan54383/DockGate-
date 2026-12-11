// In-memory offline preview store mirroring the DockGate backend API (IST + 4-digit PIN)
// Used automatically when the Express backend on port 5000 is unreachable.

const IST_OFFSET_MS = 330 * 60 * 1000;

let EXTRA_WAREHOUSES = [
  {
    _id: 'wh-pune-02',
    code: 'WH-PUNE-02',
    name: 'Westgate Cold & Freight Hub',
    address: 'Plot 18, MIDC Chakan Industrial Area, Pune',
    location: { lat: 18.7606, lng: 73.8636 },
    timezone: 'Asia/Kolkata',
    operatingHours: { startHour: 6, endHour: 22 },
    slotDurationMinutes: 60,
  },
];

const WAREHOUSE = {
  _id: 'wh-north-01',
  code: 'WH-KEYSTONE-01',
  name: 'Keystone Cargo Hub',
  address: '4500 Logistics Parkway, Bhiwandi Hub',
  location: { lat: 19.2813, lng: 73.0483 },
  timezone: 'Asia/Kolkata',
  operatingHours: { startHour: 6, endHour: 22 },
  slotDurationMinutes: 60,
};

const FIRM_DOMAIN = 'keystonecargo.in';
const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/i;

const KEYSTONE_STAFF = [
  ...Array.from({ length: 2 }, (_, idx) => {
    const num = String(idx + 1).padStart(2, '0');
    const email = `sup${num}@${FIRM_DOMAIN}`;
    return {
      id: `u-ks-sup-${num}`,
      _id: `u-ks-sup-${num}`,
      email,
      password: email,
      name: `Keystone Supervisor ${num}`,
      role: 'supervisor',
      companyName: 'Keystone Cargo',
      fleetVerified: true,
      warehouseId: WAREHOUSE._id,
    };
  }),
  ...Array.from({ length: 20 }, (_, idx) => {
    const num = String(idx + 1).padStart(2, '0');
    const email = `grd${num}@${FIRM_DOMAIN}`;
    return {
      id: `u-ks-grd-${num}`,
      _id: `u-ks-grd-${num}`,
      email,
      password: email,
      name: `Keystone Guard ${num}`,
      role: 'guard',
      companyName: 'Keystone Cargo Security',
      fleetVerified: true,
      warehouseId: WAREHOUSE._id,
    };
  }),
];

const USERS = [
  ...KEYSTONE_STAFF,
  {
    id: 'u-sup',
    _id: 'u-sup',
    email: 'supervisor@dockgate.local',
    password: 'DockGate123!',
    name: 'Elena Vance',
    role: 'supervisor',
    companyName: 'Keystone Cargo',
    fleetVerified: true,
    warehouseId: WAREHOUSE._id,
  },
  {
    id: 'u-guard',
    _id: 'u-guard',
    email: 'guard@dockgate.local',
    password: 'DockGate123!',
    name: 'Marcus Cole',
    role: 'guard',
    companyName: 'Keystone Cargo Security',
    fleetVerified: true,
    warehouseId: WAREHOUSE._id,
  },
  {
    id: 'u-sup1',
    _id: 'u-sup1',
    email: 'supplier1@acme-logistics.local',
    password: 'DockGate123!',
    name: 'Priya Nair',
    role: 'supplier',
    companyName: 'Acme Logistics Ltd.',
    gstin: '27AABCU9603R1ZM',
    primaryPlate: 'KA-01-HG-4421',
    fleetRcNumber: 'RC-KA01-2026-881',
    fleetVerified: true,
    warehouseId: null,
  },
  {
    id: 'u-sup2',
    _id: 'u-sup2',
    email: 'supplier2@veridian-freight.local',
    password: 'DockGate123!',
    name: 'Liam Mercer',
    role: 'supplier',
    companyName: 'Veridian Freight Co.',
    gstin: '29AABCV4412R1Z5',
    primaryPlate: 'MH-12-TR-9088',
    fleetRcNumber: 'RC-MH12-2026-442',
    fleetVerified: true,
    warehouseId: null,
  },
];

const MOCK_DRIVER_POOL = [
  { name: 'Suresh Patil', phone: '+91-9823011402', state: 'MH', rto: '12', type: '20ft Container' },
  { name: 'Ramesh Yadav', phone: '+91-9811450291', state: 'KA', rto: '01', type: 'Refrigerated' },
  { name: 'Manoj Tiwari', phone: '+91-9871223344', state: 'TN', rto: '09', type: 'Flatbed' },
  { name: 'Deepak Verma', phone: '+91-9845099812', state: 'GJ', rto: '03', type: 'Hazmat Tanker' },
  { name: 'Kiran Deshmukh', phone: '+91-9867123490', state: 'MH', rto: '14', type: '20ft Container' },
  { name: 'Harish Nair', phone: '+91-9847055612', state: 'KL', rto: '07', type: 'Refrigerated' },
];

function seedMockFleetForSupplier(supplierId, primaryPlate, ownerName = '') {
  const existing = trucks.filter((t) => t.supplierId === supplierId && t.isActive);
  if (existing.length >= 5) return;
  const used = new Set(existing.map((t) => t.normalizedPlate));
  const added = [];
  if (primaryPlate) {
    const clean = primaryPlate.trim().toUpperCase();
    const n = normPlate(clean);
    if (!used.has(n)) {
      used.add(n);
      added.push({
        _id: `trk-${Date.now()}-0`,
        supplierId,
        plateNumber: clean,
        normalizedPlate: n,
        driverName: ownerName ? `${ownerName.split(' ')[0]} (Lead Driver)` : 'Rajesh Kumar',
        driverPhone: '+91-9876543210',
        vehicleType: '20ft Container',
        isActive: true,
      });
    }
  }
  const letters = 'ABCDEFGHJKLMNPRSTUVWXYZ';
  const shuffled = MOCK_DRIVER_POOL.slice().sort(() => Math.random() - 0.5);
  let idx = 1;
  for (const d of shuffled) {
    if (existing.length + added.length >= 5) break;
    const l1 = letters[Math.floor(Math.random() * letters.length)];
    const l2 = letters[Math.floor(Math.random() * letters.length)];
    const num = Math.floor(1000 + Math.random() * 9000);
    const plate = `${d.state}-${d.rto}-${l1}${l2}-${num}`;
    const n = normPlate(plate);
    if (used.has(n)) continue;
    used.add(n);
    added.push({
      _id: `trk-${Date.now()}-${idx++}`,
      supplierId,
      plateNumber: plate,
      normalizedPlate: n,
      driverName: d.name,
      driverPhone: d.phone,
      vehicleType: d.type,
      isActive: true,
    });
  }
  trucks.unshift(...added);
}

let bays = [
  { _id: 'bay-1', warehouseId: WAREHOUSE._id, bayCode: 'BAY-01', name: 'North Dock 1', dockType: 'STANDARD', maxWeightKg: 28000, status: 'ACTIVE' },
  { _id: 'bay-2', warehouseId: WAREHOUSE._id, bayCode: 'BAY-02', name: 'North Dock 2', dockType: 'STANDARD', maxWeightKg: 28000, status: 'ACTIVE' },
  { _id: 'bay-3', warehouseId: WAREHOUSE._id, bayCode: 'BAY-03', name: 'Cold Chain A', dockType: 'REFRIGERATED', maxWeightKg: 24000, status: 'ACTIVE' },
  { _id: 'bay-4', warehouseId: WAREHOUSE._id, bayCode: 'BAY-04', name: 'Cold Chain B', dockType: 'REFRIGERATED', maxWeightKg: 24000, status: 'ACTIVE' },
  { _id: 'bay-5', warehouseId: WAREHOUSE._id, bayCode: 'BAY-05', name: 'Heavy Flatbed 1', dockType: 'FLATBED', maxWeightKg: 40000, status: 'ACTIVE' },
  { _id: 'bay-6', warehouseId: WAREHOUSE._id, bayCode: 'BAY-06', name: 'Heavy Flatbed 2', dockType: 'FLATBED', maxWeightKg: 40000, status: 'ACTIVE' },
  { _id: 'bay-7', warehouseId: WAREHOUSE._id, bayCode: 'BAY-07', name: 'Hazmat Containment', dockType: 'HAZMAT', maxWeightKg: 20000, status: 'ACTIVE' },
  { _id: 'bay-8', warehouseId: WAREHOUSE._id, bayCode: 'BAY-08', name: 'Overflow Dock 8', dockType: 'STANDARD', maxWeightKg: 25000, status: 'ACTIVE' },
  { _id: 'bay-p1', warehouseId: 'wh-pune-02', bayCode: 'BAY-01', name: 'Westgate Standard 1', dockType: 'STANDARD', maxWeightKg: 28000, status: 'ACTIVE' },
  { _id: 'bay-p2', warehouseId: 'wh-pune-02', bayCode: 'BAY-02', name: 'Westgate Cold A', dockType: 'REFRIGERATED', maxWeightKg: 24000, status: 'ACTIVE' },
  { _id: 'bay-p3', warehouseId: 'wh-pune-02', bayCode: 'BAY-03', name: 'Westgate Flatbed 1', dockType: 'FLATBED', maxWeightKg: 40000, status: 'ACTIVE' },
  { _id: 'bay-p4', warehouseId: 'wh-pune-02', bayCode: 'BAY-04', name: 'Westgate Hazmat 1', dockType: 'HAZMAT', maxWeightKg: 20000, status: 'ACTIVE' },
];

function todayIstDateStr() {
  return new Date(Date.now() + IST_OFFSET_MS).toISOString().slice(0, 10);
}

function makeIstSlotIso(dateStr, istHour) {
  const parsed = new Date(`${dateStr}T00:00:00.000Z`);
  const utcMs =
    Date.UTC(
      parsed.getUTCFullYear(),
      parsed.getUTCMonth(),
      parsed.getUTCDate(),
      istHour,
      0,
      0,
      0
    ) - IST_OFFSET_MS;
  return new Date(utcMs).toISOString();
}

function plusOneHour(iso) {
  return new Date(new Date(iso).getTime() + 3600000).toISOString();
}

function toIstDateStr(iso) {
  return new Date(new Date(iso).getTime() + IST_OFFSET_MS).toISOString().slice(0, 10);
}

function normPlate(p = '') {
  return String(p).replace(/[\s-]+/g, '').toUpperCase();
}

const TODAY_IST = todayIstDateStr();

let trucks = [
  {
    _id: 'trk-1',
    supplierId: 'u-sup1',
    plateNumber: 'KA-01-HG-4421',
    normalizedPlate: 'KA01HG4421',
    driverName: 'Rajesh Kumar',
    driverPhone: '+91-9876543210',
    vehicleType: '20ft Container',
    isActive: true,
  },
  {
    _id: 'trk-2',
    supplierId: 'u-sup1',
    plateNumber: 'TN-09-FL-3310',
    normalizedPlate: 'TN09FL3310',
    driverName: 'Arjun Patel',
    driverPhone: '+91-9822011223',
    vehicleType: '32ft Container',
    isActive: true,
  },
  {
    _id: 'trk-3',
    supplierId: 'u-sup2',
    plateNumber: 'MH-12-TR-9088',
    normalizedPlate: 'MH12TR9088',
    driverName: 'Vikram Singh',
    driverPhone: '+91-9811122233',
    vehicleType: 'Cold / Reefer Truck',
    isActive: true,
  },
];

let bookings = [
  {
    _id: 'bk-1',
    warehouseId: WAREHOUSE._id,
    bayId: 'bay-1',
    supplierId: 'u-sup1',
    slotStart: makeIstSlotIso(TODAY_IST, 14),
    slotEnd: plusOneHour(makeIstSlotIso(TODAY_IST, 14)),
    status: 'APPROVED',
    plateNumber: 'KA-01-HG-4421',
    driverName: 'Rajesh Kumar',
    driverPhone: '+91-9876543210',
    vehicleType: '20ft Container',
    poNumber: 'PO-2026-8812',
    cargoType: 'Electronics Pallets',
    gatePassCode: '4829',
    driverToken: 'pass4829demo',
    tracking: {
      lat: 19.268,
      lng: 73.033,
      updatedAt: new Date().toISOString(),
      isSharing: true,
    },
    checkedInAt: null,
    completedAt: null,
    createdAt: new Date().toISOString(),
  },
  {
    _id: 'bk-2',
    warehouseId: WAREHOUSE._id,
    bayId: 'bay-3',
    supplierId: 'u-sup2',
    slotStart: makeIstSlotIso(TODAY_IST, 12),
    slotEnd: plusOneHour(makeIstSlotIso(TODAY_IST, 12)),
    status: 'CHECKED_IN',
    plateNumber: 'MH-12-TR-9088',
    driverName: 'Vikram Singh',
    driverPhone: '+91-9811122233',
    vehicleType: '14ft Truck',
    poNumber: 'PO-2026-8819',
    cargoType: 'Chilled Dairy',
    gatePassCode: '7314',
    driverToken: 'pass7314demo',
    tracking: {
      lat: 19.2813,
      lng: 73.0483,
      updatedAt: new Date().toISOString(),
      isSharing: true,
    },
    checkedInAt: new Date().toISOString(),
    completedAt: null,
    createdAt: new Date().toISOString(),
  },
  {
    _id: 'bk-3',
    warehouseId: WAREHOUSE._id,
    bayId: 'bay-5',
    supplierId: 'u-sup1',
    slotStart: makeIstSlotIso(TODAY_IST, 16),
    slotEnd: plusOneHour(makeIstSlotIso(TODAY_IST, 16)),
    status: 'REQUESTED',
    plateNumber: 'TN-09-FL-3310',
    driverName: 'Arjun Patel',
    driverPhone: '',
    vehicleType: '32ft Container',
    poNumber: 'PO-2026-8830',
    cargoType: 'Steel Coils',
    gatePassCode: null,
    checkedInAt: null,
    completedAt: null,
    createdAt: new Date().toISOString(),
  },
];

let events = [
  {
    _id: 'ev-1',
    bookingId: 'bk-1',
    bayId: 'bay-1',
    fromStatus: 'REQUESTED',
    toStatus: 'APPROVED',
    actorId: 'u-sup',
    actorRole: 'supervisor',
    note: 'Approved for afternoon dock window',
    occurredAt: new Date().toISOString(),
  },
  {
    _id: 'ev-2',
    bookingId: 'bk-2',
    bayId: 'bay-3',
    fromStatus: 'APPROVED',
    toStatus: 'CHECKED_IN',
    actorId: 'u-guard',
    actorRole: 'guard',
    note: 'Verified plate and gate pass at main gate',
    occurredAt: new Date().toISOString(),
  },
  {
    _id: 'ev-3',
    bookingId: 'bk-3',
    bayId: 'bay-5',
    fromStatus: 'AVAILABLE',
    toStatus: 'REQUESTED',
    actorId: 'u-sup1',
    actorRole: 'supplier',
    note: 'Awaiting supervisor approval',
    occurredAt: new Date().toISOString(),
  },
];

const STORAGE_KEY = 'dockgate_mock_state_v1';

function getAllWarehouses() {
  return [WAREHOUSE, ...EXTRA_WAREHOUSES];
}

function findWarehouse(id) {
  return getAllWarehouses().find((w) => w._id === id) || WAREHOUSE;
}

function saveMockState() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        operatingHours: WAREHOUSE.operatingHours,
        extraWarehouses: EXTRA_WAREHOUSES,
        users: USERS,
        bays,
        trucks,
        bookings,
        events,
      })
    );
  } catch {
    // ignore storage quota errors
  }
}

function loadMockState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    if (parsed.operatingHours) WAREHOUSE.operatingHours = parsed.operatingHours;
    if (Array.isArray(parsed.extraWarehouses)) EXTRA_WAREHOUSES = parsed.extraWarehouses;
    if (Array.isArray(parsed.users)) {
      for (const u of parsed.users) {
        if (!USERS.some((x) => x.id === u.id)) USERS.push(u);
      }
    }
    if (Array.isArray(parsed.bays)) bays = parsed.bays;
    if (Array.isArray(parsed.trucks)) trucks = parsed.trucks;
    if (Array.isArray(parsed.bookings)) bookings = parsed.bookings;
    if (Array.isArray(parsed.events)) events = parsed.events;
    return true;
  } catch {
    return false;
  }
}

function generateUniqueMockPin() {
  const activePins = new Set(
    bookings
      .filter((b) => ['APPROVED', 'CHECKED_IN'].includes(b.status) && b.gatePassCode)
      .map((b) => b.gatePassCode)
  );
  for (let i = 0; i < 40; i += 1) {
    const pin = String(Math.floor(1000 + Math.random() * 9000));
    if (!activePins.has(pin)) return pin;
  }
  return String(Math.floor(1000 + Math.random() * 9000));
}

function getCurrentMockUser() {
  let token = '';
  try {
    token = sessionStorage.getItem('dockgate_token') || '';
  } catch {
    token = '';
  }
  if (!token.startsWith('mock:')) return null;
  const userId = token.slice(5);
  return USERS.find((u) => u.id === userId) || null;
}

function hydrateBooking(b, includeSupplier = false) {
  const bay = bays.find((x) => x._id === b.bayId);
  const wh = findWarehouse(b.warehouseId);
  const sup = USERS.find((u) => u.id === b.supplierId);
  return {
    ...b,
    bayId: bay ? { _id: bay._id, bayCode: bay.bayCode, name: bay.name, dockType: bay.dockType } : null,
    warehouseId: { _id: wh._id, code: wh.code, name: wh.name },
    ...(includeSupplier
      ? { supplierId: sup ? { _id: sup.id, name: sup.name, companyName: sup.companyName, email: sup.email } : null }
      : {}),
  };
}

function autoExpireMockNoShows() {
  const cutoff = Date.now() - 30 * 60 * 1000;
  let changed = false;
  for (const bk of bookings) {
    if (bk.status === 'APPROVED' && new Date(bk.slotEnd).getTime() < cutoff) {
      bk.status = 'NO_SHOW';
      changed = true;
      events.unshift({
        _id: `ev-${Date.now()}-${bk._id}`,
        bookingId: bk._id,
        bayId: bk.bayId,
        fromStatus: 'APPROVED',
        toStatus: 'NO_SHOW',
        actorId: 'u-sup',
        actorRole: 'supervisor',
        note: 'Auto-marked missed slot after 30m grace period',
        occurredAt: new Date().toISOString(),
      });
    }
  }
  if (changed) saveMockState();
}

export async function handleMockRequest(path, options = {}) {
  loadMockState();
  autoExpireMockNoShows();
  const method = (options.method || 'GET').toUpperCase();
  const body = options.body ? JSON.parse(options.body) : {};
  const [pathname, queryStr = ''] = path.split('?');
  const params = new URLSearchParams(queryStr);

  // Public Driver Pass (no auth required)
  const driverPassGet = pathname.match(/^\/driver-pass\/([^/]+)$/);
  if (driverPassGet && method === 'GET') {
    const token = driverPassGet[1];
    const bk = bookings.find((b) => b.driverToken === token);
    if (!bk) throw new Error('Driver pass not found or expired');
    const bay = bays.find((x) => x._id === bk.bayId);
    const wh = findWarehouse(bk.warehouseId);
    return {
      pass: {
        plateNumber: bk.plateNumber,
        driverName: bk.driverName,
        bayCode: bay?.bayCode || '',
        bayName: bay?.name || '',
        warehouseName: wh.name,
        warehouseAddress: wh.address,
        warehouseLocation: wh.location,
        slotStart: bk.slotStart,
        slotEnd: bk.slotEnd,
        gatePassCode: bk.gatePassCode || null,
        status: bk.status,
        tracking: bk.tracking || { lat: null, lng: null, isSharing: false },
      },
    };
  }

  const driverPassLoc = pathname.match(/^\/driver-pass\/([^/]+)\/location$/);
  if (driverPassLoc && method === 'POST') {
    const token = driverPassLoc[1];
    const bk = bookings.find(
      (b) =>
        b.driverToken === token &&
        ['APPROVED', 'CHECKED_IN'].includes(b.status)
    );
    if (!bk) throw new Error('Active driver pass not found');
    bk.tracking = {
      lat: body.lat,
      lng: body.lng,
      updatedAt: new Date().toISOString(),
      isSharing: body.isSharing ?? true,
    };
    saveMockState();
    return { tracking: bk.tracking };
  }

  if (pathname === '/auth/login' && method === 'POST') {
    const email = (body.email || '').trim().toLowerCase();
    const user = USERS.find((u) => u.email.toLowerCase() === email);
    if (!user) throw new Error('Invalid email or password');
    if (user.password && body.password !== user.password) {
      throw new Error('Invalid email or password');
    }
    return { token: `mock:${user.id}`, user };
  }

  if (pathname === '/auth/google' && method === 'POST') {
    const demoEmail = 'google.supplier@gmail.com';
    let user = USERS.find((u) => u.email === demoEmail);
    if (!user) {
      user = {
        id: `u-google-${Date.now()}`,
        _id: `u-google-${Date.now()}`,
        email: demoEmail,
        name: 'Google Supplier',
        companyName: '',
        gstin: '',
        primaryPlate: '',
        fleetRcNumber: '',
        fleetVerified: false,
        role: 'supplier',
        warehouseId: null,
      };
      USERS.push(user);
      saveMockState();
    }
    return { token: `mock:${user.id}`, user };
  }

  if (pathname === '/auth/register' && method === 'POST') {
    const email = (body.email || '').trim().toLowerCase();
    const role = body.role || 'supplier';
    const existing = USERS.find((u) => u.email.toLowerCase() === email);
    if (existing) throw new Error('Email is already registered');

    const newId = `u-${Date.now()}`;
    let newUser;
    if (role === 'supplier') {
      if (!GSTIN_REGEX.test((body.gstin || '').trim())) {
        throw new Error('Enter a valid 15-character GSTIN (e.g. 27AABCU9603R1ZM)');
      }
      if ((body.primaryPlate || '').trim().length < 4 || (body.fleetRcNumber || '').trim().length < 4) {
        throw new Error('Enter your primary truck plate and RC / fleet registration #');
      }
      newUser = {
        id: newId,
        _id: newId,
        email,
        password: body.password,
        name: body.name,
        companyName: body.companyName,
        gstin: body.gstin.trim().toUpperCase(),
        primaryPlate: body.primaryPlate.trim().toUpperCase(),
        fleetRcNumber: body.fleetRcNumber.trim().toUpperCase(),
        fleetVerified: true,
        role: 'supplier',
        warehouseId: null,
      };
      USERS.push(newUser);
      seedMockFleetForSupplier(newId, newUser.primaryPlate, newUser.name);
    } else {
      const cleanId = (body.staffId || '').trim().toUpperCase();
      if (role === 'guard' && !/^GRD(0[1-9]|1[0-9]|20)$/.test(cleanId)) {
        throw new Error('Enter a valid Guard Badge ID between GRD01 and GRD20');
      }
      if (role === 'supervisor' && !/^SUP0[1-2]$/.test(cleanId)) {
        throw new Error('Enter a valid Supervisor Manager ID (SUP01 or SUP02)');
      }
      newUser = {
        id: newId,
        _id: newId,
        email,
        password: body.password,
        name: body.name,
        companyName: WAREHOUSE.name,
        staffId: cleanId,
        fleetVerified: true,
        role,
        warehouseId: WAREHOUSE._id,
      };
      USERS.push(newUser);
    }
    saveMockState();
    return { token: `mock:${newUser.id}`, user: newUser };
  }

  if (pathname === '/auth/complete-google' && method === 'POST') {
    const curUser = getCurrentMockUser();
    if (!curUser) throw new Error('Authentication required');
    curUser.role = body.role || 'supplier';
    if (curUser.role === 'supplier') {
      curUser.companyName = (body.companyName || `${curUser.name}'s Fleet`).trim();
      curUser.gstin = (body.gstin || '').trim().toUpperCase();
      curUser.primaryPlate = (body.primaryPlate || '').trim().toUpperCase();
      curUser.fleetRcNumber = (body.fleetRcNumber || '').trim().toUpperCase();
      curUser.warehouseId = null;
      curUser.fleetVerified = true;
      seedMockFleetForSupplier(curUser.id, curUser.primaryPlate, curUser.name);
    } else {
      const cleanId = (body.staffId || '').trim().toUpperCase();
      if (curUser.role === 'guard' && !/^GRD(0[1-9]|1[0-9]|20)$/.test(cleanId)) {
        throw new Error('Enter a valid Guard Badge ID between GRD01 and GRD20');
      }
      if (curUser.role === 'supervisor' && !/^SUP0[1-2]$/.test(cleanId)) {
        throw new Error('Enter a valid Supervisor Manager ID (SUP01 or SUP02)');
      }
      curUser.staffId = cleanId;
      curUser.warehouseId = WAREHOUSE._id;
      curUser.companyName = WAREHOUSE.name;
      curUser.fleetVerified = true;
    }
    saveMockState();
    return { token: `mock:${curUser.id}`, user: curUser };
  }

  if (pathname === '/auth/verify-supplier' && method === 'POST') {
    const curUser = getCurrentMockUser();
    if (!curUser) throw new Error('Authentication required');
    if (!GSTIN_REGEX.test((body.gstin || '').trim())) {
      throw new Error('Enter a valid 15-character GSTIN (e.g. 27AABCU9603R1ZM)');
    }
    if ((body.primaryPlate || '').trim().length < 4 || (body.fleetRcNumber || '').trim().length < 4) {
      throw new Error('Enter your primary truck plate and RC / fleet registration #');
    }
    curUser.companyName = (body.companyName || '').trim();
    curUser.gstin = body.gstin.trim().toUpperCase();
    curUser.primaryPlate = body.primaryPlate.trim().toUpperCase();
    curUser.fleetRcNumber = body.fleetRcNumber.trim().toUpperCase();
    curUser.fleetVerified = true;
    seedMockFleetForSupplier(curUser.id, curUser.primaryPlate, curUser.name);
    saveMockState();
    return { user: curUser };
  }

  if (pathname === '/auth/me') {
    const user = getCurrentMockUser();
    if (!user) throw new Error('Authentication required');
    return { user };
  }

  const user = getCurrentMockUser();
  if (!user) throw new Error('Authentication required');

  if (pathname === '/warehouses' && method === 'GET') {
    return { warehouses: [WAREHOUSE, ...EXTRA_WAREHOUSES] };
  }

  if (pathname === '/warehouses' && method === 'POST') {
    const newWhId = `wh-${Date.now()}`;
    const newWh = {
      _id: newWhId,
      code: (body.code || `WH-${Math.floor(100 + Math.random() * 900)}`).toUpperCase(),
      name: body.name || 'New Warehouse Hub',
      address: body.address || 'Industrial Logistics Park',
      location: body.location || { lat: 19.076, lng: 72.8777 },
      timezone: 'Asia/Kolkata',
      operatingHours: {
        startHour: Number(body.startHour ?? 6),
        endHour: Number(body.endHour ?? 22),
      },
      slotDurationMinutes: 60,
    };
    EXTRA_WAREHOUSES.push(newWh);
    const count = Math.min(Math.max(Number(body.bayCount) || 4, 1), 32);
    const types = ['STANDARD', 'STANDARD', 'REFRIGERATED', 'FLATBED', 'HAZMAT'];
    for (let i = 1; i <= count; i += 1) {
      bays.push({
        _id: `bay-${newWhId}-${i}`,
        warehouseId: newWhId,
        bayCode: `BAY-${String(i).padStart(2, '0')}`,
        name: `${newWh.name.split(' ')[0]} Dock ${i}`,
        dockType: types[(i - 1) % types.length],
        maxWeightKg: 28000,
        status: 'ACTIVE',
      });
    }
    saveMockState();
    return { warehouse: newWh };
  }

  if (pathname === '/warehouses/operating-hours' && method === 'PATCH') {
    const wh = findWarehouse(body.warehouseId);
    wh.operatingHours = { startHour: Number(body.startHour), endHour: Number(body.endHour) };
    saveMockState();
    return { warehouse: wh };
  }

  if (pathname === '/slots' && method === 'GET') {
    const dateStr = params.get('date') || todayIstDateStr();
    const targetWh = findWarehouse(params.get('warehouseId'));
    const activeBays = bays.filter((b) => b.warehouseId === targetWh._id);

    const baySlots = activeBays.map((bay) => {
      const bayStart = bay.operatingHours?.startHour ?? targetWh.operatingHours.startHour;
      const bayEnd = bay.operatingHours?.endHour ?? targetWh.operatingHours.endHour;
      const isBayOpen = bay.status === 'ACTIVE';
      const slots = [];
      for (let h = targetWh.operatingHours.startHour; h < targetWh.operatingHours.endHour; h += 1) {
        const slotStart = makeIstSlotIso(dateStr, h);
        const slotEnd = plusOneHour(slotStart);
        const match = bookings.find(
          (bk) =>
            bk.bayId === bay._id &&
            bk.slotStart === slotStart &&
            ['REQUESTED', 'APPROVED', 'CHECKED_IN'].includes(bk.status)
        );
        const withinBayHours = h >= bayStart && h < bayEnd;

        if (!isBayOpen || !withinBayHours) {
          slots.push({ slotStart, slotEnd, status: 'CLOSED', isOwnBooking: false });
        } else if (!match) {
          slots.push({ slotStart, slotEnd, status: 'AVAILABLE', isOwnBooking: false });
        } else if (user.role === 'supplier') {
          const isOwn = match.supplierId === user.id;
          slots.push({
            slotStart,
            slotEnd,
            status: isOwn ? match.status : 'OCCUPIED',
            isOwnBooking: isOwn,
          });
        } else {
          slots.push({ slotStart, slotEnd, status: match.status, bookingId: match._id });
        }
      }
      return { bay, slots };
    });

    return { warehouse: targetWh, date: dateStr, bays: baySlots };
  }

  if (pathname === '/bookings/open-challans' && method === 'GET') {
    const pool =
      user.id === 'u-sup2'
        ? [
            { poNumber: 'PO-2026-9105', label: 'PO-2026-9105 · Cold Dairy' },
            { poNumber: 'CH-2026-2204', label: 'CH-2026-2204 · Fresh Produce' },
          ]
        : [
            { poNumber: 'PO-2026-9041', label: 'PO-2026-9041 · Electronics' },
            { poNumber: 'CH-2026-1182', label: 'CH-2026-1182 · Palletized' },
            { poNumber: 'LR-8832-MUM', label: 'LR-8832-MUM · Spare Parts' },
          ];
    const used = new Set(
      bookings
        .filter(
          (b) =>
            b.supplierId === user.id &&
            ['REQUESTED', 'APPROVED', 'CHECKED_IN'].includes(b.status)
        )
        .map((b) => b.poNumber)
    );
    return { challans: pool.filter((c) => !used.has(c.poNumber)) };
  }

  if (pathname === '/bookings' && method === 'GET') {
    const status = params.get('status');
    const dateFilter = params.get('date');
    const whFilter = params.get('warehouseId');
    const search = normPlate(params.get('search') || '');
    const rawSearch = (params.get('search') || '').trim().toLowerCase();
    const page = Math.max(Number(params.get('page')) || 1, 1);
    const limit = Math.min(Math.max(Number(params.get('limit')) || 25, 1), 100);

    let list = bookings;
    if (user.role === 'supplier') {
      list = list.filter((b) => b.supplierId === user.id);
    }
    if (whFilter) {
      list = list.filter((b) => b.warehouseId === whFilter);
    }
    if (dateFilter) {
      list = list.filter((b) => toIstDateStr(b.slotStart) === dateFilter);
    }
    if (status) {
      list = list.filter((b) => b.status === status);
    }
    if (rawSearch) {
      list = list.filter(
        (b) =>
          normPlate(b.plateNumber).includes(search) ||
          b.poNumber?.toLowerCase().includes(rawSearch) ||
          b.gatePassCode?.toLowerCase().includes(rawSearch) ||
          b.driverName?.toLowerCase().includes(rawSearch)
      );
    }

    const sorted = list.slice().sort((a, b) => b.slotStart.localeCompare(a.slotStart));
    const total = sorted.length;
    const sliced = sorted.slice((page - 1) * limit, page * limit);
    const whScoped = whFilter ? bookings.filter((b) => b.warehouseId === whFilter) : bookings;
    const pendingCount = whScoped.filter((b) => b.status === 'REQUESTED').length;
    const atDockCount = whScoped.filter((b) => b.status === 'CHECKED_IN').length;

    return {
      bookings: sliced.map((b) => hydrateBooking(b, user.role === 'supervisor')),
      summary: { pendingCount, atDockCount },
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(Math.ceil(total / limit), 1),
      },
    };
  }

  if (pathname === '/bookings' && method === 'POST') {
    // Same-plate overlap check
    const nPlateCheck = normPlate(body.plateNumber);
    const plateConflict = bookings.find(
      (b) =>
        normPlate(b.plateNumber) === nPlateCheck &&
        b.slotStart === body.slotStart &&
        ['REQUESTED', 'APPROVED', 'CHECKED_IN'].includes(b.status)
    );
    if (plateConflict) {
      throw new Error('This truck already has an active booking for this time slot');
    }

    // Supplier anti-hoarding limits (max 2/hr, max 8/day)
    const slotIstDay = toIstDateStr(body.slotStart);
    const activeOwn = bookings.filter(
      (b) =>
        b.supplierId === user.id &&
        ['REQUESTED', 'APPROVED', 'CHECKED_IN'].includes(b.status)
    );
    if (activeOwn.filter((b) => b.slotStart === body.slotStart).length >= 2) {
      throw new Error('Limit reached: maximum 2 active bookings per hour per supplier');
    }
    if (activeOwn.filter((b) => toIstDateStr(b.slotStart) === slotIstDay).length >= 8) {
      throw new Error('Limit reached: maximum 8 active bookings per day per supplier');
    }

    const targetWh = findWarehouse(body.warehouseId);
    let targetBayId = body.bayId;
    let assignedBay = null;

    if (targetBayId) {
      assignedBay = bays.find((b) => b._id === targetBayId && b.status === 'ACTIVE');
      if (!assignedBay) throw new Error('Loading bay unavailable');
      const conflict = bookings.find(
        (b) =>
          b.bayId === targetBayId &&
          b.slotStart === body.slotStart &&
          ['REQUESTED', 'APPROVED', 'CHECKED_IN'].includes(b.status)
      );
      if (conflict) throw new Error('This bay slot is already booked');
    } else {
      const dockType = body.dockType || 'STANDARD';
      const candidates = bays.filter(
        (b) =>
          b.warehouseId === targetWh._id &&
          b.dockType === dockType &&
          b.status === 'ACTIVE'
      );
      assignedBay = candidates.find(
        (bay) =>
          !bookings.some(
            (b) =>
              b.bayId === bay._id &&
              b.slotStart === body.slotStart &&
              ['REQUESTED', 'APPROVED', 'CHECKED_IN'].includes(b.status)
          )
      );
      if (!assignedBay) {
        throw new Error(`All ${dockType} bays are booked for this time slot`);
      }
      targetBayId = assignedBay._id;
    }

    const pin = generateUniqueMockPin();
    const resolvedPo =
      (body.poNumber || '').trim().toUpperCase() ||
      `CH-${Math.floor(1000 + Math.random() * 9000)}`;
    const newBk = {
      _id: `bk-${Date.now()}`,
      warehouseId: targetWh._id,
      bayId: targetBayId,
      supplierId: user.id,
      slotStart: body.slotStart,
      slotEnd: plusOneHour(body.slotStart),
      status: 'APPROVED',
      plateNumber: body.plateNumber.toUpperCase(),
      driverName: body.driverName,
      driverPhone: body.driverPhone || '',
      vehicleType: body.vehicleType || '20ft Container',
      poNumber: resolvedPo,
      cargoType: body.cargoType || 'General Palletized',
      notes: body.notes || '',
      gatePassCode: pin,
      driverToken: `pass${pin}demo`,
      tracking: {
        lat: targetWh.location.lat - 0.018,
        lng: targetWh.location.lng - 0.015,
        updatedAt: new Date().toISOString(),
        isSharing: false,
      },
      checkedInAt: null,
      completedAt: null,
      createdAt: new Date().toISOString(),
    };
    bookings.unshift(newBk);
    events.unshift({
      _id: `ev-${Date.now()}`,
      bookingId: newBk._id,
      bayId: newBk.bayId,
      fromStatus: 'AVAILABLE',
      toStatus: 'APPROVED',
      actorId: user.id,
      actorRole: user.role,
      note: `Instant auto-approved & assigned ${assignedBay.bayCode} (PIN ${pin})`,
      occurredAt: new Date().toISOString(),
    });

    // Auto-register/update truck in supplier's known fleet
    const nPlate = normPlate(body.plateNumber);
    if (nPlate) {
      const existingTruck = trucks.find(
        (t) => t.supplierId === user.id && t.normalizedPlate === nPlate
      );
      if (existingTruck) {
        existingTruck.plateNumber = body.plateNumber.toUpperCase();
        existingTruck.driverName = body.driverName;
        existingTruck.driverPhone = body.driverPhone || '';
        existingTruck.vehicleType = body.vehicleType || '20ft Container';
        existingTruck.isActive = true;
      } else {
        trucks.unshift({
          _id: `trk-${Date.now()}`,
          supplierId: user.id,
          plateNumber: body.plateNumber.toUpperCase(),
          normalizedPlate: nPlate,
          driverName: body.driverName,
          driverPhone: body.driverPhone || '',
          vehicleType: body.vehicleType || '20ft Container',
          isActive: true,
        });
      }
    }

    saveMockState();
    return { booking: hydrateBooking(newBk) };
  }

  if (pathname === '/bookings/batch-approve' && method === 'POST') {
    const ids = body.bookingIds || [];
    let approvedCount = 0;
    for (const id of ids) {
      const bk = bookings.find((b) => b._id === id && b.status === 'REQUESTED');
      if (bk) {
        bk.status = 'APPROVED';
        bk.gatePassCode = generateUniqueMockPin();
        approvedCount += 1;
        events.unshift({
          _id: `ev-${Date.now()}-${approvedCount}`,
          bookingId: bk._id,
          bayId: bk.bayId,
          fromStatus: 'REQUESTED',
          toStatus: 'APPROVED',
          actorId: user.id,
          actorRole: user.role,
          note: 'Batch approved by supervisor',
          occurredAt: new Date().toISOString(),
        });
      }
    }
    saveMockState();
    return { approvedCount, failed: [] };
  }

  const vehicleUpdateMatch = pathname.match(/^\/bookings\/([^/]+)\/vehicle$/);
  if (vehicleUpdateMatch && method === 'PATCH') {
    const bk = bookings.find((b) => b._id === vehicleUpdateMatch[1]);
    if (!bk) throw new Error('Booking not found');
    if (bk.supplierId !== user.id) throw new Error('Forbidden');
    if (!['REQUESTED', 'APPROVED'].includes(bk.status)) {
      throw new Error('Truck or driver can only be changed before gate check-in');
    }
    if (body.plateNumber) {
      const newNorm = normPlate(body.plateNumber);
      const conflict = bookings.find(
        (b) =>
          b._id !== bk._id &&
          normPlate(b.plateNumber) === newNorm &&
          b.slotStart === bk.slotStart &&
          ['REQUESTED', 'APPROVED', 'CHECKED_IN'].includes(b.status)
      );
      if (conflict) {
        throw new Error('This truck already has an active booking for this time slot');
      }
      bk.plateNumber = body.plateNumber.toUpperCase();
    }
    if (body.driverName) bk.driverName = body.driverName;
    if (body.driverPhone !== undefined) bk.driverPhone = body.driverPhone;
    if (body.vehicleType) bk.vehicleType = body.vehicleType;
    events.unshift({
      _id: `ev-${Date.now()}`,
      bookingId: bk._id,
      bayId: bk.bayId,
      fromStatus: bk.status,
      toStatus: bk.status,
      actorId: user.id,
      actorRole: user.role,
      note: `Updated truck/driver: ${bk.plateNumber} (${bk.driverName})`,
      occurredAt: new Date().toISOString(),
    });
    saveMockState();
    return { booking: bk };
  }

  const rescheduleMatch = pathname.match(/^\/bookings\/([^/]+)\/reschedule$/);
  if (rescheduleMatch && method === 'PATCH') {
    const bk = bookings.find((b) => b._id === rescheduleMatch[1]);
    if (!bk) throw new Error('Booking not found');
    if (bk.supplierId !== user.id) throw new Error('Forbidden');
    if (!['REQUESTED', 'APPROVED'].includes(bk.status)) {
      throw new Error('Only upcoming bookings can be rescheduled');
    }
    const newStart = body.slotStart;
    if (!newStart) throw new Error('New time slot is required');
    const plateClash = bookings.find(
      (b) =>
        b._id !== bk._id &&
        normPlate(b.plateNumber) === normPlate(bk.plateNumber) &&
        b.slotStart === newStart &&
        ['REQUESTED', 'APPROVED', 'CHECKED_IN'].includes(b.status)
    );
    if (plateClash) {
      throw new Error('This truck already has a booking in that time slot');
    }
    const curBay = bays.find((x) => x._id === bk.bayId);
    const dockType = curBay?.dockType || 'STANDARD';
    const candidates = bays.filter(
      (b) =>
        b.warehouseId === bk.warehouseId &&
        b.dockType === dockType &&
        b.status === 'ACTIVE'
    );
    const ordered = [
      ...candidates.filter((b) => b._id === bk.bayId),
      ...candidates.filter((b) => b._id !== bk.bayId),
    ];
    const openBay = ordered.find(
      (bay) =>
        !bookings.some(
          (other) =>
            other._id !== bk._id &&
            other.bayId === bay._id &&
            other.slotStart === newStart &&
            ['REQUESTED', 'APPROVED', 'CHECKED_IN'].includes(other.status)
        )
    );
    if (!openBay) {
      throw new Error(`No open ${dockType} bays available in that time slot`);
    }
    bk.bayId = openBay._id;
    bk.slotStart = newStart;
    bk.slotEnd = plusOneHour(newStart);
    events.unshift({
      _id: `ev-${Date.now()}`,
      bookingId: bk._id,
      bayId: openBay._id,
      fromStatus: bk.status,
      toStatus: bk.status,
      actorId: user.id,
      actorRole: user.role,
      note: `Rescheduled slot to ${openBay.bayCode}`,
      occurredAt: new Date().toISOString(),
    });
    saveMockState();
    return { booking: hydrateBooking(bk) };
  }

  const bookingActionMatch = pathname.match(/^\/bookings\/([^/]+)\/(approve|reject|no-show|cancel)$/);
  if (bookingActionMatch && method === 'POST') {
    const [, id, action] = bookingActionMatch;
    const bk = bookings.find((b) => b._id === id);
    if (!bk) throw new Error('Booking not found');
    const fromStatus = bk.status;
    if (action === 'approve') {
      bk.status = 'APPROVED';
      bk.gatePassCode = generateUniqueMockPin();
    } else if (action === 'reject') {
      bk.status = 'REJECTED';
      bk.rejectionReason = body.rejectionReason;
    } else if (action === 'no-show') {
      bk.status = 'NO_SHOW';
    } else if (action === 'cancel') {
      bk.status = 'CANCELLED';
    }
    events.unshift({
      _id: `ev-${Date.now()}`,
      bookingId: bk._id,
      bayId: bk.bayId,
      fromStatus,
      toStatus: bk.status,
      actorId: user.id,
      actorRole: user.role,
      note: body.rejectionReason || body.note || '',
      occurredAt: new Date().toISOString(),
    });
    saveMockState();
    return { booking: bk };
  }

  if (pathname === '/bays' && method === 'GET') {
    const whId = params.get('warehouseId');
    return { bays: whId ? bays.filter((b) => b.warehouseId === whId) : bays };
  }
  if (pathname === '/bays' && method === 'POST') {
    const targetWh = findWarehouse(body.warehouseId);
    const newBay = {
      _id: `bay-${Date.now()}`,
      warehouseId: targetWh._id,
      bayCode: body.bayCode.toUpperCase(),
      name: body.name,
      dockType: body.dockType || 'STANDARD',
      maxWeightKg: body.maxWeightKg || 25000,
      status: 'ACTIVE',
    };
    bays.push(newBay);
    saveMockState();
    return { bay: newBay };
  }
  const bayUpdateMatch = pathname.match(/^\/bays\/([^/]+)$/);
  if (bayUpdateMatch && method === 'PATCH') {
    const bay = bays.find((b) => b._id === bayUpdateMatch[1]);
    if (!bay) throw new Error('Bay not found');
    Object.assign(bay, body);

    let reassignedCount = 0;
    let strandedCount = 0;
    if (body.status === 'MAINTENANCE') {
      const now = Date.now();
      const affected = bookings.filter(
        (bk) =>
          bk.bayId === bay._id &&
          ['REQUESTED', 'APPROVED'].includes(bk.status) &&
          new Date(bk.slotEnd).getTime() > now
      );
      const candidates = bays.filter(
        (b) => b._id !== bay._id && b.dockType === bay.dockType && b.status === 'ACTIVE'
      );
      for (const bk of affected) {
        const alt = candidates.find(
          (c) =>
            !bookings.some(
              (other) =>
                other.bayId === c._id &&
                other.slotStart === bk.slotStart &&
                ['REQUESTED', 'APPROVED', 'CHECKED_IN'].includes(other.status)
            )
        );
        if (alt) {
          bk.bayId = alt._id;
          reassignedCount += 1;
          events.unshift({
            _id: `ev-${Date.now()}-${bk._id}`,
            bookingId: bk._id,
            bayId: alt._id,
            fromStatus: bk.status,
            toStatus: bk.status,
            actorId: user.id,
            actorRole: user.role,
            note: `Auto-reassigned from ${bay.bayCode} (paused) to ${alt.bayCode}`,
            occurredAt: new Date().toISOString(),
          });
        } else {
          strandedCount += 1;
        }
      }
    }

    saveMockState();
    return { bay, reassignedCount, strandedCount };
  }

  if (pathname === '/guard/bays' && method === 'GET') {
    return {
      bays: bays
        .filter((b) => b.warehouseId === WAREHOUSE._id)
        .map((b) => ({
          _id: b._id,
          bayCode: b.bayCode,
          name: b.name,
          dockType: b.dockType,
          status: b.status,
          operatingHours: b.operatingHours || null,
        })),
    };
  }

  if (pathname === '/guard/queue' && method === 'GET') {
    const term = normPlate(params.get('search') || '');
    const today = todayIstDateStr();
    let list = bookings.filter(
      (b) =>
        ['APPROVED', 'CHECKED_IN'].includes(b.status) &&
        toIstDateStr(b.slotStart) === today
    );
    if (term) {
      list = list.filter(
        (b) =>
          normPlate(b.plateNumber).includes(term) ||
          (b.gatePassCode && b.gatePassCode.includes(term))
      );
    }
    return {
      date: today,
      vehicles: list.map((b) => ({
        _id: b._id,
        bayCode: bays.find((x) => x._id === b.bayId)?.bayCode || '',
        plateNumber: b.plateNumber,
        driverName: b.driverName,
        status: b.status,
        slotStart: b.slotStart,
        slotEnd: b.slotEnd,
        gatePassCode: b.gatePassCode,
        checkedInAt: b.checkedInAt,
      })),
    };
  }

  const guardActionMatch = pathname.match(/^\/guard\/bookings\/([^/]+)\/(check-in|check-out)$/);
  if (guardActionMatch && method === 'POST') {
    const [, id, action] = guardActionMatch;
    const bk = bookings.find((b) => b._id === id);
    if (!bk) throw new Error('Booking not found');
    const fromStatus = bk.status;
    if (action === 'check-in') {
      bk.status = 'CHECKED_IN';
      bk.checkedInAt = new Date().toISOString();
    } else {
      bk.status = 'COMPLETED';
      bk.completedAt = new Date().toISOString();
    }
    events.unshift({
      _id: `ev-${Date.now()}`,
      bookingId: bk._id,
      bayId: bk.bayId,
      fromStatus,
      toStatus: bk.status,
      actorId: user.id,
      actorRole: user.role,
      note: action === 'check-in' ? 'Checked in at main gate' : 'Checked out',
      occurredAt: new Date().toISOString(),
    });
    saveMockState();
    return { vehicle: bk };
  }

  if (pathname === '/guard/walk-in' && method === 'POST') {
    const plate = String(body.plateNumber || '').trim().toUpperCase();
    const driver = String(body.driverName || '').trim();
    if (plate.length < 2 || driver.length < 2) {
      throw new Error('Truck plate and driver name are required');
    }
    const nowIst = new Date(Date.now() + IST_OFFSET_MS);
    const dateStr = nowIst.toISOString().slice(0, 10);
    const istHour = nowIst.getUTCHours();
    const slotStart = makeIstSlotIso(dateStr, istHour);
    const slotEnd = plusOneHour(slotStart);
    const dockType = body.dockType || 'STANDARD';
    const activeBays = bays.filter(
      (b) => b.warehouseId === WAREHOUSE._id && b.status === 'ACTIVE'
    );
    const preferred = [
      ...activeBays.filter((b) => b.dockType === dockType),
      ...activeBays.filter((b) => b.dockType !== dockType),
    ];
    const openBay = preferred.find(
      (bay) =>
        !bookings.some(
          (other) =>
            other.bayId === bay._id &&
            other.slotStart === slotStart &&
            ['REQUESTED', 'APPROVED', 'CHECKED_IN'].includes(other.status)
        )
    );
    if (!openBay) {
      throw new Error('All loading bays are currently occupied for this hour');
    }
    const pin = generateUniqueMockPin();
    const nowIso = new Date().toISOString();
    const walkInBk = {
      _id: `bk-walkin-${Date.now()}`,
      warehouseId: WAREHOUSE._id,
      bayId: openBay._id,
      supplierId: 'u-sup1',
      slotStart,
      slotEnd,
      status: 'CHECKED_IN',
      plateNumber: plate,
      driverName: driver,
      driverPhone: '',
      vehicleType: '20ft Container',
      poNumber: `WALKIN-${pin}`,
      cargoType: 'Walk-In Delivery',
      gatePassCode: pin,
      driverToken: `pass${pin}demo`,
      tracking: {
        lat: WAREHOUSE.location.lat,
        lng: WAREHOUSE.location.lng,
        updatedAt: nowIso,
        isSharing: true,
      },
      checkedInAt: nowIso,
      completedAt: null,
      createdAt: nowIso,
    };
    bookings.unshift(walkInBk);
    events.unshift({
      _id: `ev-${Date.now()}`,
      bookingId: walkInBk._id,
      bayId: openBay._id,
      fromStatus: 'AVAILABLE',
      toStatus: 'CHECKED_IN',
      actorId: user.id,
      actorRole: user.role,
      note: `Walk-in truck checked in at main gate → ${openBay.bayCode}`,
      occurredAt: nowIso,
    });
    saveMockState();
    return {
      vehicle: {
        _id: walkInBk._id,
        bayCode: openBay.bayCode,
        plateNumber: walkInBk.plateNumber,
        driverName: walkInBk.driverName,
        status: walkInBk.status,
        slotStart: walkInBk.slotStart,
        slotEnd: walkInBk.slotEnd,
        gatePassCode: walkInBk.gatePassCode,
        checkedInAt: walkInBk.checkedInAt,
      },
    };
  }

  if (pathname === '/trucks' && method === 'GET') {
    const q = normPlate(params.get('search') || '');
    const rawQ = (params.get('search') || '').trim().toLowerCase();
    let list = trucks.filter((t) => t.supplierId === user.id && t.isActive);
    if (rawQ) {
      list = list.filter(
        (t) =>
          t.normalizedPlate.includes(q) ||
          t.driverName.toLowerCase().includes(rawQ)
      );
    }
    return { trucks: list };
  }

  if (pathname === '/trucks' && method === 'POST') {
    const nPlate = normPlate(body.plateNumber);
    let trk = trucks.find((t) => t.supplierId === user.id && t.normalizedPlate === nPlate);
    if (trk) {
      trk.plateNumber = body.plateNumber.toUpperCase();
      trk.driverName = body.driverName;
      trk.driverPhone = body.driverPhone || '';
      trk.vehicleType = body.vehicleType || '20ft Container';
      trk.isActive = true;
    } else {
      trk = {
        _id: `trk-${Date.now()}`,
        supplierId: user.id,
        plateNumber: body.plateNumber.toUpperCase(),
        normalizedPlate: nPlate,
        driverName: body.driverName,
        driverPhone: body.driverPhone || '',
        vehicleType: body.vehicleType || '20ft Container',
        isActive: true,
      };
      trucks.unshift(trk);
    }
    saveMockState();
    return { truck: trk };
  }

  const truckDelMatch = pathname.match(/^\/trucks\/([^/]+)$/);
  if (truckDelMatch && method === 'DELETE') {
    const trk = trucks.find((t) => t._id === truckDelMatch[1] && t.supplierId === user.id);
    if (trk) trk.isActive = false;
    saveMockState();
    return { deleted: true };
  }

  if (pathname === '/tracking/inbound' && method === 'GET') {
    const today = todayIstDateStr();
    const whId = params.get('warehouseId');
    const targetWh = findWarehouse(whId);
    let list = bookings.filter((b) =>
      ['APPROVED', 'CHECKED_IN'].includes(b.status)
    );
    if (whId) {
      list = list.filter((b) => b.warehouseId === targetWh._id);
    }
    if (user.role === 'supplier') {
      list = list.filter((b) => b.supplierId === user.id);
    } else if (user.role === 'guard') {
      list = list.filter((b) => toIstDateStr(b.slotStart) === today);
    }
    return {
      warehouse: targetWh,
      trucks: list.map((b) => ({
        _id: b._id,
        plateNumber: b.plateNumber,
        driverName: b.driverName,
        bayCode: bays.find((x) => x._id === b.bayId)?.bayCode || '',
        status: b.status,
        slotStart: b.slotStart,
        slotEnd: b.slotEnd,
        gatePassCode: b.gatePassCode || null,
        tracking: b.tracking || { lat: null, lng: null, isSharing: false },
      })),
    };
  }

  if (pathname === '/events' && method === 'GET') {
    const page = Math.max(Number(params.get('page')) || 1, 1);
    const limit = Math.min(Math.max(Number(params.get('limit')) || 25, 1), 100);
    const total = events.length;
    const sliced = events.slice((page - 1) * limit, page * limit);
    return {
      events: sliced.map((ev) => {
        const bay = bays.find((x) => x._id === ev.bayId);
        const actor = USERS.find((u) => u.id === ev.actorId);
        const bk = bookings.find((b) => b._id === ev.bookingId);
        return {
          ...ev,
          bayId: bay ? { bayCode: bay.bayCode, name: bay.name } : null,
          actorId: actor ? { name: actor.name, role: actor.role } : null,
          bookingId: bk ? { plateNumber: bk.plateNumber, poNumber: bk.poNumber } : null,
        };
      }),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(Math.ceil(total / limit), 1),
      },
    };
  }

  throw new Error(`Mock endpoint not implemented: ${method} ${pathname}`);
}
