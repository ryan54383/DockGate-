import { handleMockRequest } from './mockApi.js';

const API_BASE = '/api';

// Clear any legacy persistent token so closing the browser always logs out
try {
  localStorage.removeItem('dockgate_token');
} catch {
  // ignore
}

export function getStoredToken() {
  try {
    return sessionStorage.getItem('dockgate_token');
  } catch {
    return null;
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      sessionStorage.setItem('dockgate_token', token);
    } else {
      sessionStorage.removeItem('dockgate_token');
    }
  } catch {
    // ignore
  }
}

export function isOfflinePreview() {
  const token = getStoredToken();
  return Boolean(token && token.startsWith('mock:'));
}

async function request(path, options = {}) {
  const token = getStoredToken();

  // If already in offline preview session, stay in mock mode consistently
  if (token && token.startsWith('mock:')) {
    return handleMockRequest(path, options);
  }

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });
  } catch {
    return handleMockRequest(path, options);
  }

  const data = await res.json().catch(() => ({}));

  // If Vite proxy returned 500/502/504 because port 5000 is down (no JSON error payload),
  // seamlessly fall back to offline preview mode so UI design & testing are never blocked.
  if (res.status >= 500 && !data?.error?.code) {
    return handleMockRequest(path, options);
  }

  if (!res.ok) {
    const message =
      data?.error?.message || `Request failed with status ${res.status}`;
    const err = new Error(message);
    err.status = res.status;
    err.code = data?.error?.code;
    throw err;
  }
  return data;
}

export const api = {
  login: (body) => request('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  googleLogin: (credential) =>
    request('/auth/google', { method: 'POST', body: JSON.stringify({ credential }) }),
  completeGoogle: (body) =>
    request('/auth/complete-google', { method: 'POST', body: JSON.stringify(body) }),
  verifySupplier: (body) =>
    request('/auth/verify-supplier', { method: 'POST', body: JSON.stringify(body) }),
  register: (body) => request('/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  me: () => request('/auth/me'),

  getWarehouses: () => request('/warehouses'),
  createWarehouse: (body) =>
    request('/warehouses', { method: 'POST', body: JSON.stringify(body) }),
  updateOperatingHours: (body) =>
    request('/warehouses/operating-hours', { method: 'PATCH', body: JSON.stringify(body) }),

  getSlots: (warehouseId, date) =>
    request(`/slots?warehouseId=${encodeURIComponent(warehouseId)}&date=${encodeURIComponent(date)}`),

  getBookings: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '')
    ).toString();
    return request(`/bookings${qs ? `?${qs}` : ''}`);
  },
  createBooking: (body) =>
    request('/bookings', { method: 'POST', body: JSON.stringify(body) }),
  updateBookingVehicle: (id, body) =>
    request(`/bookings/${id}/vehicle`, { method: 'PATCH', body: JSON.stringify(body) }),
  rescheduleBooking: (id, slotStart) =>
    request(`/bookings/${id}/reschedule`, {
      method: 'PATCH',
      body: JSON.stringify({ slotStart }),
    }),
  cancelBooking: (id, note = '') =>
    request(`/bookings/${id}/cancel`, { method: 'POST', body: JSON.stringify({ note }) }),
  batchApproveBookings: (bookingIds) =>
    request('/bookings/batch-approve', {
      method: 'POST',
      body: JSON.stringify({ bookingIds }),
    }),

  getTrucks: (search = '') =>
    request(`/trucks${search ? `?search=${encodeURIComponent(search)}` : ''}`),
  getOpenChallans: () => request('/bookings/open-challans'),
  saveTruck: (body) => request('/trucks', { method: 'POST', body: JSON.stringify(body) }),
  deleteTruck: (id) => request(`/trucks/${id}`, { method: 'DELETE' }),

  getDriverPass: (token) => request(`/driver-pass/${encodeURIComponent(token)}`),
  sendDriverLocation: (token, body) =>
    request(`/driver-pass/${encodeURIComponent(token)}/location`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  getInboundTracking: (warehouseId = '') =>
    request(
      `/tracking/inbound${
        warehouseId ? `?warehouseId=${encodeURIComponent(warehouseId)}` : ''
      }`
    ),
  approveBooking: (id, note = '') =>
    request(`/bookings/${id}/approve`, { method: 'POST', body: JSON.stringify({ note }) }),
  rejectBooking: (id, rejectionReason) =>
    request(`/bookings/${id}/reject`, {
      method: 'POST',
      body: JSON.stringify({ rejectionReason }),
    }),
  markNoShow: (id, note = '') =>
    request(`/bookings/${id}/no-show`, { method: 'POST', body: JSON.stringify({ note }) }),

  getBays: (warehouseId = '') =>
    request(
      `/bays${
        warehouseId ? `?warehouseId=${encodeURIComponent(warehouseId)}` : ''
      }`
    ),
  createBay: (body) => request('/bays', { method: 'POST', body: JSON.stringify(body) }),
  updateBay: (id, body) =>
    request(`/bays/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),

  getGuardQueue: (search = '') =>
    request(`/guard/queue${search ? `?search=${encodeURIComponent(search)}` : ''}`),
  getGuardBays: () => request('/guard/bays'),
  checkInVehicle: (id, note = '') =>
    request(`/guard/bookings/${id}/check-in`, {
      method: 'POST',
      body: JSON.stringify({ note }),
    }),
  checkOutVehicle: (id, note = '') =>
    request(`/guard/bookings/${id}/check-out`, {
      method: 'POST',
      body: JSON.stringify({ note }),
    }),
  walkInCheckIn: (body) =>
    request('/guard/walk-in', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  getEvents: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '')
    ).toString();
    return request(`/events${qs ? `?${qs}` : ''}`);
  },
};
