const IST_OFFSET_MS = 330 * 60 * 1000;

export function todayUtcDateStr() {
  const ist = new Date(Date.now() + IST_OFFSET_MS);
  return ist.toISOString().slice(0, 10);
}

export function normalizePlate(str = '') {
  return String(str).replace(/[\s-]+/g, '').toLowerCase();
}

export function formatLocalHourShort(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatLocalHourWindow(slotStart, slotEnd) {
  if (!slotStart || !slotEnd) return '—';
  const opts = { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit' };
  const s = new Date(slotStart).toLocaleTimeString('en-IN', opts);
  const e = new Date(slotEnd).toLocaleTimeString('en-IN', opts);
  return `${s} – ${e}`;
}

export function formatLocalDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatLocalDateTime(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

const STATUS_LABELS = {
  AVAILABLE: 'Open',
  OCCUPIED: 'Booked',
  REQUESTED: 'Pending Approval',
  APPROVED: 'Approved',
  CHECKED_IN: 'At Dock',
  COMPLETED: 'Completed',
  REJECTED: 'Declined',
  NO_SHOW: 'Missed Slot',
  CANCELLED: 'Cancelled',
  ACTIVE: 'Open',
  MAINTENANCE: 'Under Repair',
};

export function formatStatusLabel(status) {
  return STATUS_LABELS[status] || status;
}

const DOCK_TYPE_LABELS = {
  STANDARD: 'Standard',
  REFRIGERATED: 'Cold Storage',
  HAZMAT: 'Hazmat',
  FLATBED: 'Flatbed',
};

export function formatDockType(type) {
  return DOCK_TYPE_LABELS[type] || type;
}

export const VEHICLE_TYPE_OPTIONS = [
  'Tempo / Tata Ace',
  '14ft Truck',
  '20ft Container',
  '32ft Container',
  'Cold / Reefer Truck',
  'Flatbed / Trailer',
  'Hazmat Tanker',
];

export const VEHICLE_TO_DOCK = {
  'Tempo / Tata Ace': 'STANDARD',
  '14ft Truck': 'STANDARD',
  '20ft Container': 'STANDARD',
  '32ft Container': 'STANDARD',
  'Cold / Reefer Truck': 'REFRIGERATED',
  'Flatbed / Trailer': 'FLATBED',
  'Hazmat Tanker': 'HAZMAT',
};

export const BOOKABLE_VEHICLE_CARDS = [
  {
    id: '20ft Container',
    label: 'Standard Truck',
    subtitle: 'Tempo / 14ft / 20ft / 32ft',
    dockType: 'STANDARD',
  },
  {
    id: 'Cold / Reefer Truck',
    label: 'Cold / Reefer Truck',
    subtitle: 'Temperature controlled',
    dockType: 'REFRIGERATED',
  },
  {
    id: 'Flatbed / Trailer',
    label: 'Flatbed / Trailer',
    subtitle: 'Open / heavy cargo',
    dockType: 'FLATBED',
  },
  {
    id: 'Hazmat Tanker',
    label: 'Hazmat Tanker',
    subtitle: 'Chemical / hazardous',
    dockType: 'HAZMAT',
  },
];
