import { useEffect, useState } from 'react';
import {
  Building2,
  Check,
  Clock,
  Download,
  History,
  LayoutDashboard,
  Link2,
  Plus,
  RefreshCw,
  X,
} from 'lucide-react';
import AppShellLayout from '../components/AppShellLayout.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import WarehouseMap from '../components/WarehouseMap.jsx';
import { api } from '../lib/api.js';
import {
  formatDockType,
  formatLocalDate,
  formatLocalDateTime,
  formatLocalHourWindow,
  todayUtcDateStr,
} from '../lib/format.js';

export default function SupervisorDashboard() {
  const [activeNav, setActiveNav] = useState('docks');
  const [search, setSearch] = useState('');
  const [warehouses, setWarehouses] = useState([]);
  const [selectedWhId, setSelectedWhId] = useState('');
  const [bookings, setBookings] = useState([]);
  const [summary, setSummary] = useState({ pendingCount: 0, atDockCount: 0 });
  const [bookingsPage, setBookingsPage] = useState(1);
  const [bookingsPagination, setBookingsPagination] = useState({
    page: 1,
    totalPages: 1,
    total: 0,
  });
  const [bays, setBays] = useState([]);
  const [trackingData, setTrackingData] = useState({
    warehouse: null,
    trucks: [],
  });
  const [todayOnly, setTodayOnly] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');
  const [batchApproving, setBatchApproving] = useState(false);
  const [events, setEvents] = useState([]);
  const [eventsTab, setEventsTab] = useState('ALL');
  const [eventsSearch, setEventsSearch] = useState('');
  const [eventsPage, setEventsPage] = useState(1);
  const [eventsPagination, setEventsPagination] = useState({
    page: 1,
    totalPages: 1,
    total: 0,
  });
  const [copiedLink, setCopiedLink] = useState(false);
  const [busyBookingId, setBusyBookingId] = useState(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [showAddBay, setShowAddBay] = useState(false);
  const [editBay, setEditBay] = useState(null);
  const [editBayForm, setEditBayForm] = useState({
    name: '',
    dockType: 'STANDARD',
    status: 'ACTIVE',
  });
  const [showAddWh, setShowAddWh] = useState(false);
  const [showHours, setShowHours] = useState(false);
  const [hoursForm, setHoursForm] = useState({ startHour: 6, endHour: 22 });
  const [bayForm, setBayForm] = useState({
    bayCode: '',
    name: '',
    dockType: 'STANDARD',
  });
  const [whForm, setWhForm] = useState({
    name: '',
    address: '',
    bayCount: 6,
  });

  async function loadAll(targetWhId = selectedWhId) {
    setError('');
    try {
      const whRes = await api.getWarehouses();
      const whList = whRes.warehouses || [];
      setWarehouses(whList);
      const resolvedWhId = targetWhId || whList[0]?._id || '';
      if (!targetWhId && resolvedWhId) setSelectedWhId(resolvedWhId);
      const currentWh = whList.find((w) => w._id === resolvedWhId) || whList[0];
      if (currentWh?.operatingHours) setHoursForm(currentWh.operatingHours);

      const [bRes, bayRes, evRes, trkRes] = await Promise.all([
        api.getBookings({
          page: bookingsPage,
          limit: 25,
          search,
          ...(statusFilter ? { status: statusFilter } : {}),
          ...(resolvedWhId ? { warehouseId: resolvedWhId } : {}),
          ...(todayOnly ? { date: todayUtcDateStr() } : {}),
        }),
        api.getBays(resolvedWhId),
        api.getEvents({ page: eventsPage, limit: 25 }),
        api.getInboundTracking(resolvedWhId),
      ]);
      setBookings(bRes.bookings);
      if (bRes.summary) setSummary(bRes.summary);
      if (bRes.pagination) setBookingsPagination(bRes.pagination);
      setBays(bayRes.bays);
      setEvents(evRes.events);
      if (evRes.pagination) setEventsPagination(evRes.pagination);
      if (trkRes) setTrackingData(trkRes);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    loadAll(selectedWhId);
    const timer = setInterval(() => loadAll(selectedWhId), 30000);
    return () => clearInterval(timer);
  }, [bookingsPage, eventsPage, search, todayOnly, statusFilter, selectedWhId]);

  useEffect(() => {
    if (!showAddBay && !showHours && !showAddWh && !editBay) return;
    function onKey(e) {
      if (e.key === 'Escape') {
        setShowAddBay(false);
        setShowHours(false);
        setShowAddWh(false);
        setEditBay(null);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showAddBay, showHours, showAddWh, editBay]);

  function openEditBayModal(bay) {
    setEditBay(bay);
    setEditBayForm({
      name: bay.name || '',
      dockType: bay.dockType || 'STANDARD',
      status: bay.status || 'ACTIVE',
    });
  }

  async function handleSaveBayEdit(e) {
    e.preventDefault();
    if (!editBay) return;
    setError('');
    setNotice('');
    try {
      const res = await api.updateBay(editBay._id, editBayForm);
      if (res.reassignedCount > 0 || res.strandedCount > 0) {
        const parts = [];
        if (res.reassignedCount > 0) {
          parts.push(`Moved ${res.reassignedCount} truck(s) to open bays`);
        }
        if (res.strandedCount > 0) {
          parts.push(`${res.strandedCount} truck(s) could not be moved`);
        }
        setNotice(parts.join(' · '));
      } else {
        setNotice(
          `${editBay.bayCode} updated (${
            editBayForm.status === 'ACTIVE' ? 'Open' : 'Closed'
          })`
        );
      }
      setEditBay(null);
      await loadAll(selectedWhId);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCreateBay(e) {
    e.preventDefault();
    setError('');
    try {
      await api.createBay({
        ...bayForm,
        warehouseId: selectedWhId,
        maxWeightKg: 25000,
      });
      setBayForm({ bayCode: '', name: '', dockType: 'STANDARD' });
      setShowAddBay(false);
      await loadAll(selectedWhId);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCreateWarehouse(e) {
    e.preventDefault();
    setError('');
    try {
      const res = await api.createWarehouse({
        name: whForm.name,
        address: whForm.address,
        bayCount: Number(whForm.bayCount),
      });
      setWhForm({ name: '', address: '', bayCount: 6 });
      setShowAddWh(false);
      setNotice(`Added warehouse "${res.warehouse?.name || 'New Hub'}"`);
      const nextId = res.warehouse?._id || selectedWhId;
      setSelectedWhId(nextId);
      await loadAll(nextId);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleUpdateHours(e) {
    e.preventDefault();
    setError('');
    try {
      await api.updateOperatingHours({
        warehouseId: selectedWhId,
        startHour: Number(hoursForm.startHour),
        endHour: Number(hoursForm.endHour),
      });
      setShowHours(false);
      setNotice(
        `Updated shift hours to ${hoursForm.startHour}:00–${hoursForm.endHour}:00`
      );
      await loadAll(selectedWhId);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleBatchApprove() {
    setBatchApproving(true);
    setError('');
    setNotice('');
    try {
      const pendingRes = await api.getBookings({
        status: 'REQUESTED',
        limit: 50,
        ...(selectedWhId ? { warehouseId: selectedWhId } : {}),
      });
      const ids = (pendingRes.bookings || []).map((b) => b._id);
      if (ids.length === 0) {
        setNotice('No pending requests to approve');
      } else {
        const res = await api.batchApproveBookings(ids);
        setNotice(
          `Approved ${res.approvedCount} pending appointment(s) & issued 4-digit Gate Passes`
        );
      }
      await loadAll(selectedWhId);
    } catch (err) {
      setError(err.message);
    } finally {
      setBatchApproving(false);
    }
  }

  async function handleBookingAction(b, action) {
    setBusyBookingId(b._id);
    setError('');
    setNotice('');
    try {
      if (action === 'approve') {
        await api.approveBooking(b._id);
        setNotice(`Approved ${b.plateNumber} and generated 4-digit Gate Pass`);
      } else if (action === 'reject') {
        await api.rejectBooking(b._id, 'Slot declined by supervisor');
        setNotice(`Declined appointment for ${b.plateNumber}`);
      } else if (action === 'no-show') {
        await api.markNoShow(b._id, 'Marked no-show by supervisor');
        setNotice(`Marked ${b.plateNumber} as No-Show and freed the bay`);
      }
      await loadAll(selectedWhId);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyBookingId(null);
    }
  }

  function handleCopyBookingLink() {
    const wh = warehouses.find((w) => w._id === selectedWhId) || warehouses[0];
    const url = `${window.location.origin}/?warehouse=${wh?.code || 'WH-NORTH-01'}`;
    navigator.clipboard?.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  }

  function handleExportCsv() {
    const header = [
      'PIN',
      'Plate',
      'Bay',
      'Driver',
      'Supplier',
      'Date',
      'Time',
      'Status',
    ];
    const rows = bookings.map((b) => [
      b.gatePassCode || '',
      b.plateNumber,
      b.bayId?.bayCode || '',
      b.driverName,
      b.supplierId?.companyName || b.supplierId?.name || '',
      formatLocalDate(b.slotStart),
      formatLocalHourWindow(b.slotStart, b.slotEnd),
      b.status,
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dockgate-schedule-${todayUtcDateStr()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleExportEventsCsv() {
    const header = ['Time', 'Plate', 'Bay', 'From', 'To', 'Note', 'Operator'];
    const rows = filteredEvents.map((ev) => [
      formatLocalDateTime(ev.occurredAt),
      ev.bookingId?.plateNumber || '',
      ev.bayId?.bayCode || '',
      ev.fromStatus || '',
      ev.toStatus || '',
      ev.note || '',
      ev.actorId?.name
        ? `${ev.actorId.name} (${ev.actorRole || ev.actorId.role || ''})`
        : 'System (Auto)',
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dockgate-gate-log-${todayUtcDateStr()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const checkInEventsCount = events.filter((e) => e.toStatus === 'CHECKED_IN').length;
  const approvalEventsCount = events.filter((e) => e.toStatus === 'APPROVED').length;
  const missedEventsCount = events.filter((e) => e.toStatus === 'NO_SHOW').length;

  const filteredEvents = events.filter((ev) => {
    if (eventsTab === 'CHECKIN' && ev.toStatus !== 'CHECKED_IN') return false;
    if (eventsTab === 'APPROVAL' && ev.toStatus !== 'APPROVED') return false;
    if (eventsTab === 'MISSED' && ev.toStatus !== 'NO_SHOW') return false;
    const q = eventsSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      (ev.bookingId?.plateNumber || '').toLowerCase().includes(q) ||
      (ev.bayId?.bayCode || '').toLowerCase().includes(q) ||
      (ev.note || '').toLowerCase().includes(q) ||
      (ev.actorId?.name || '').toLowerCase().includes(q)
    );
  });

  const openBaysCount = bays.filter((b) => b.status === 'ACTIVE').length;
  const closedBaysCount = bays.length - openBaysCount;
  const capacityPct = bays.length
    ? Math.round((openBaysCount / bays.length) * 100)
    : 0;
  const occupiedBayMap = new Map(
    bookings
      .filter((b) => b.status === 'CHECKED_IN' && b.bayId?._id)
      .map((b) => [b.bayId._id, b])
  );
  const completedCount = bookings.filter((b) => b.status === 'COMPLETED').length;
  const activeCount = bookings.filter((b) =>
    ['APPROVED', 'CHECKED_IN'].includes(b.status)
  ).length;
  const completedWithTimes = bookings.filter(
    (b) => b.checkedInAt && b.completedAt
  );
  const avgDwellNum =
    completedWithTimes.length > 0
      ? completedWithTimes.reduce(
          (acc, b) =>
            acc +
            Math.max(
              1,
              (new Date(b.completedAt).getTime() -
                new Date(b.checkedInAt).getTime()) /
                60000
            ),
          0
        ) / completedWithTimes.length
      : 38.5;
  const avgDwellLabel = `${avgDwellNum.toFixed(1)}m`;
  const dwellDelta = (45 - avgDwellNum).toFixed(1);
  const activeWarehouse =
    warehouses.find((w) => w._id === selectedWhId) ||
    trackingData.warehouse ||
    warehouses[0];

  const warehouseSelector = (
    <div className="w-full flex items-center gap-1.5">
      <div className="flex-1 min-w-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/85 ring-1 ring-[#16161d]/[0.08]">
        <Building2 className="w-3.5 h-3.5 text-[#8a3f14] shrink-0" />
        <select
          aria-label="Switch warehouse"
          value={selectedWhId}
          onChange={(e) => setSelectedWhId(e.target.value)}
          className="flex-1 min-w-0 bg-transparent text-xs font-semibold text-[#16161d] focus:outline-none truncate"
        >
          {warehouses.map((w) => (
            <option key={w._id} value={w._id}>
              {w.name}
            </option>
          ))}
        </select>
      </div>
      <button
        type="button"
        onClick={() => setShowAddWh(true)}
        title="Add a new warehouse to your fleet"
        aria-label="Add warehouse"
        className="btn-press shrink-0 p-1.5 rounded-full bg-white/85 ring-1 ring-[#16161d]/[0.08] hover:bg-white text-xs font-semibold text-[#8a3f14] inline-flex items-center justify-center"
      >
        <Plus className="w-3.5 h-3.5" />
      </button>
    </div>
  );

  return (
    <AppShellLayout
      navItems={[
        { id: 'docks', label: 'Schedule Board', icon: LayoutDashboard },
        { id: 'history', label: 'Gate Log', icon: History },
      ]}
      activeNav={activeNav}
      onSelectNav={setActiveNav}
      warehouseSelector={warehouseSelector}
      pageTitle={
        activeNav === 'docks'
          ? activeWarehouse?.name || 'Warehouse Schedule Board'
          : 'Permanent Gate Activity Log'
      }
      pageSubtitle={
        activeNav === 'docks'
          ? `${activeWarehouse?.address || 'Northgate Hub'} · ${hoursForm.startHour}:00–${hoursForm.endHour}:00 IST`
          : 'Append-only audit trail of all bookings, check-ins, and bay updates'
      }
      searchValue={activeNav === 'docks' ? search : eventsSearch}
      onSearchChange={
        activeNav === 'docks'
          ? (v) => {
              setSearch(v);
              setBookingsPage(1);
            }
          : (v) => setEventsSearch(v)
      }
      searchPlaceholder={
        activeNav === 'docks'
          ? 'Search plate, Gate Pass, or supplier...'
          : 'Search activity, truck, bay, or note...'
      }
      hideSearchBar={false}
      headerActions={
        activeNav === 'docks' ? (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyBookingLink}
              className="btn-press min-h-10 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/85 ring-1 ring-white/95 hover:bg-white text-xs font-semibold text-[#8a3f14] shadow-2xs"
            >
              {copiedLink ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <Link2 className="w-3.5 h-3.5" />
              )}
              {copiedLink ? 'Link Copied' : 'Share Booking Link'}
            </button>
            <button
              type="button"
              onClick={() => setShowHours(true)}
              className="btn-press min-h-10 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/85 ring-1 ring-white/95 hover:bg-white text-xs font-mono font-semibold text-[#16161d] shadow-2xs"
            >
              <Clock className="w-3.5 h-3.5 text-[#4f4f5c]" />
              {hoursForm.startHour}:00–{hoursForm.endHour}:00
            </button>
            <button
              type="button"
              onClick={() => setShowAddBay(true)}
              className="btn-press min-h-10 inline-flex items-center gap-1 px-4 py-2 rounded-full bg-[#16161d] hover:bg-black text-white text-xs font-medium shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Bay
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleExportEventsCsv}
            className="btn-press min-h-10 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/85 ring-1 ring-white/95 hover:bg-white text-xs font-semibold text-[#16161d] shadow-2xs"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        )
      }
    >
      {notice && (
        <div
          role="status"
          className="animate-banner-enter rounded-[8px] bg-[#E6F0FF] border border-[#B3D4FF] px-4 py-3 text-xs font-semibold text-[#0052CC] flex items-center justify-between gap-2"
        >
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="animate-banner-enter rounded-[8px] bg-[#FEF2F2] border border-[#FECACA] px-4 py-3 text-xs font-medium text-[#991B1B] flex items-center justify-between gap-2"
        >
          <span>{error}</span>
          <button type="button" onClick={() => setError('')}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {activeNav === 'docks' && (
        <>
          {/* Rich 4-Card KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {/* KPI 1: Bays Operational */}
            <div className="bg-white/85 backdrop-blur-md ring-1 ring-white/95 rounded-[24px] p-4 sm:p-5 shadow-[0_20px_40px_-30px_rgba(40,28,16,0.3)] flex flex-col justify-between gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#6e6e7a]">
                  Bays Operational
                  <span className="w-1.5 h-1.5 rounded-full bg-[#16a34a]" />
                </span>
              </div>
              <p className="flex items-baseline gap-1.5">
                <span className="font-mono text-2xl font-bold text-[#16a34a] tabular-nums">
                  {openBaysCount}
                </span>
                <span className="text-xs text-[#6e6e7a]">
                  of {bays.length} operational
                </span>
              </p>
              <div className="flex gap-1">
                {(bays.length > 0 ? bays : Array.from({ length: 8 })).map(
                  (bay, idx) => (
                    <span
                      key={bay?._id || idx}
                      className={`h-1.5 flex-1 rounded-full ${
                        bay?.status === 'ACTIVE'
                          ? 'bg-[#16a34a]'
                          : 'bg-[#e5e1d8]'
                      }`}
                    />
                  )
                )}
              </div>
              <div className="flex items-center justify-between text-[11px] text-[#6e6e7a]">
                <span>
                  {closedBaysCount > 0
                    ? `${closedBaysCount} closed`
                    : 'All bays open'}
                </span>
                <span className="font-mono font-semibold text-[#16161d]">
                  {capacityPct}% capacity
                </span>
              </div>
            </div>

            {/* KPI 2: Trucks at Dock */}
            <div className="bg-white/85 backdrop-blur-md ring-1 ring-white/95 rounded-[24px] p-4 sm:p-5 shadow-[0_20px_40px_-30px_rgba(40,28,16,0.3)] flex flex-col justify-between gap-2.5">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#6e6e7a]">
                Trucks at Dock
                <span className="w-1.5 h-1.5 rounded-full bg-[#e8862a]" />
              </span>
              <p className="font-mono text-2xl font-bold text-[#8a3f14] tabular-nums">
                {summary.atDockCount}
              </p>
              <div className="rounded-full bg-[#f5f2ec] px-3 py-1.5 flex items-center justify-between text-[11px] text-[#4f4f5c]">
                <span className="truncate">
                  {summary.atDockCount > 0
                    ? `${summary.atDockCount} active at bay`
                    : 'No trucks docked'}
                </span>
                <span className="w-2 h-2 rounded-full bg-[#16a34a] shrink-0" />
              </div>
            </div>

            {/* KPI 3: Total Scheduled */}
            <div className="bg-white/85 backdrop-blur-md ring-1 ring-white/95 rounded-[24px] p-4 sm:p-5 shadow-[0_20px_40px_-30px_rgba(40,28,16,0.3)] flex flex-col justify-between gap-2.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6e6e7a]">
                Total Scheduled
              </span>
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-mono text-2xl font-bold text-[#16161d] tabular-nums">
                  {bookingsPagination.total || bookings.length}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[#f5f2ec] text-[10px] font-semibold text-[#4f4f5c]">
                  {summary.pendingCount} pending
                </span>
              </div>
              <div className="flex gap-1">
                <span className="h-1.5 flex-1 rounded-full bg-[#16a34a]" />
                <span className="h-1.5 flex-1 rounded-full bg-[#e8862a]" />
                <span className="h-1.5 flex-1 rounded-full bg-[#e5e1d8]" />
              </div>
              <div className="text-[11px] text-[#6e6e7a] truncate">
                {completedCount} completed · {activeCount} active ·{' '}
                {summary.pendingCount} pending
              </div>
            </div>

            {/* KPI 4: Avg. Dwell Time */}
            <div className="bg-white/85 backdrop-blur-md ring-1 ring-white/95 rounded-[24px] p-4 sm:p-5 shadow-[0_20px_40px_-30px_rgba(40,28,16,0.3)] flex flex-col justify-between gap-2.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6e6e7a]">
                Avg. Dwell Time
              </span>
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-mono text-2xl font-bold text-[#16161d] tabular-nums">
                  {avgDwellLabel}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[10px] font-semibold text-[#065F46]">
                  Target: &lt;45m
                </span>
              </div>
              <div className="relative h-1.5 w-full rounded-full bg-[#e5e1d8] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#16a34a]"
                  style={{
                    width: `${Math.min(100, Math.round((avgDwellNum / 60) * 100))}%`,
                  }}
                />
              </div>
              <div className="text-[11px] text-[#6e6e7a]">
                {Number(dwellDelta) >= 0
                  ? `${dwellDelta}m under target`
                  : `${Math.abs(Number(dwellDelta)).toFixed(1)}m over target`}
              </div>
            </div>
          </div>

          {/* Zero-Touch Pending Approval Banner (Only visible when requests exist) */}
          {summary.pendingCount > 0 && (
            <div className="animate-banner-enter rounded-[24px] bg-[#fdf4ec]/95 backdrop-blur-md ring-1 ring-[#f0d2bd] px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-[0_18px_36px_-28px_rgba(138,63,20,0.4)]">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#8a3f14]">
                  {summary.pendingCount} appointment
                  {summary.pendingCount > 1 ? 's' : ''} awaiting approval
                </p>
                <p className="text-xs text-[#6e523f]">
                  Approve all in one click to issue 4-digit Gate Passes immediately.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter('REQUESTED');
                    setTodayOnly(false);
                    setBookingsPage(1);
                  }}
                  className="btn-press px-3.5 py-2 rounded-full bg-white/90 border border-[#f0d2bd] text-xs font-semibold text-[#8a3f14] hover:bg-white"
                >
                  Review
                </button>
                <button
                  type="button"
                  disabled={batchApproving}
                  onClick={handleBatchApprove}
                  className="btn-press px-4 py-2 rounded-full bg-[#16161d] hover:bg-black text-white text-xs font-semibold shadow-xs disabled:opacity-50"
                >
                  {batchApproving
                    ? 'Approving...'
                    : `Approve All (${summary.pendingCount})`}
                </button>
              </div>
            </div>
          )}

          {/* Main 2-Column Split: Left (Loading Bays + Appointments) | Right (Tall Live Yard Map) */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            <div className="xl:col-span-8 min-w-0 space-y-5">
              {/* 8-Bay Status Board */}
              <section className="bg-white/85 backdrop-blur-md ring-1 ring-white/95 rounded-[28px] p-4 sm:p-6 space-y-4 shadow-[0_24px_50px_-34px_rgba(40,28,16,0.35)]">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-display text-base font-bold text-[#16161d]">
                      Loading Bays
                    </h3>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      Click any bay to edit its status (Open / Closed) or truck type.
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="Refresh board"
                    onClick={() => loadAll(selectedWhId)}
                    className="btn-press shrink-0 p-2 rounded-full border border-[#16161d]/10 bg-white/80 hover:bg-white text-[#475569]"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                  {bays.map((bay) => {
                    const isOpen = bay.status === 'ACTIVE';
                    const docked = occupiedBayMap.get(bay._id);
                    return (
                      <button
                        key={bay._id}
                        type="button"
                        onClick={() => openEditBayModal(bay)}
                        className={`card-interactive btn-press rounded-[18px] border p-3.5 text-left min-w-0 flex flex-col justify-between gap-2.5 ${
                          editBay?._id === bay._id
                            ? 'bg-white border-[#16161d] ring-2 ring-[#16161d]/15 shadow-sm'
                            : !isOpen
                            ? 'bg-[#fff7ed] border-[#fed7aa] hover:border-[#e8862a]'
                            : docked
                            ? 'bg-white border-[#16161d]/20 shadow-xs'
                            : 'bg-[#f5f2ec]/75 border-[#16161d]/[0.08] hover:bg-white hover:border-[#8a3f14]/40'
                        }`}
                      >
                        <div>
                          <div className="font-mono font-bold text-sm text-[#16161d] tabular-nums">
                            {bay.bayCode}
                          </div>
                          <div className="text-xs text-[#64748B] mt-0.5 truncate">
                            {formatDockType(bay.dockType)}
                          </div>
                          {docked && (
                            <div className="font-mono text-[11px] font-semibold text-[#16161d] mt-1 truncate">
                              {docked.plateNumber}
                            </div>
                          )}
                        </div>
                        <div>
                          {!isOpen ? (
                            <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#c2410c] text-white text-[10px] font-semibold">
                              Closed
                            </span>
                          ) : docked ? (
                            <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#16161d] text-white text-[10px] font-semibold">
                              Occupied · At Dock
                            </span>
                          ) : (
                            <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#16a34a] text-white text-[10px] font-semibold">
                              Open
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Inline Edit Bay Panel (opens right in place, no dark overlay) */}
                {editBay && (
                  <form
                    onSubmit={handleSaveBayEdit}
                    className="animate-banner-enter rounded-[20px] bg-[#f5f2ec] border border-[#16161d]/12 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-sm font-bold text-[#16161d]">
                          Edit {editBay.bayCode}
                        </span>
                        <span className="text-xs text-[#6e6e7a]">
                          · Changes apply immediately
                        </span>
                      </div>
                      <button
                        type="button"
                        aria-label="Close bay editor"
                        onClick={() => setEditBay(null)}
                        className="p-1 rounded-full text-[#6e6e7a] hover:text-[#16161d] hover:bg-white"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                      <div>
                        <span className="block text-[11px] font-semibold text-[#4f4f5c] mb-1">
                          Status
                        </span>
                        <div className="grid grid-cols-2 gap-1.5">
                          {[
                            { id: 'ACTIVE', label: 'Open' },
                            { id: 'MAINTENANCE', label: 'Closed' },
                          ].map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() =>
                                setEditBayForm({ ...editBayForm, status: opt.id })
                              }
                              className={`btn-press h-9 rounded-full text-xs font-semibold border transition-colors ${
                                editBayForm.status === opt.id
                                  ? 'bg-[#16161d] border-[#16161d] text-white'
                                  : 'bg-white border-[#16161d]/10 text-[#2a2a33]'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-[#4f4f5c] mb-1">
                          Bay Name
                        </label>
                        <input
                          required
                          value={editBayForm.name}
                          onChange={(e) =>
                            setEditBayForm({ ...editBayForm, name: e.target.value })
                          }
                          className="w-full h-9 rounded-[10px] border border-[#16161d]/12 bg-white px-3 text-xs text-[#16161d]"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-[#4f4f5c] mb-1">
                          Truck Type
                        </label>
                        <select
                          value={editBayForm.dockType}
                          onChange={(e) =>
                            setEditBayForm({
                              ...editBayForm,
                              dockType: e.target.value,
                            })
                          }
                          className="w-full h-9 rounded-[10px] border border-[#16161d]/12 bg-white px-3 text-xs text-[#16161d]"
                        >
                          <option value="STANDARD">Standard Truck</option>
                          <option value="REFRIGERATED">Cold / Reefer</option>
                          <option value="FLATBED">Flatbed / Trailer</option>
                          <option value="HAZMAT">Hazmat Tanker</option>
                        </select>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <span className="text-[11px] text-[#8a3f14]">
                        {editBayForm.status === 'MAINTENANCE'
                          ? 'Upcoming trucks on this bay will auto-move to open bays.'
                          : ''}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setEditBay(null)}
                          className="px-3.5 py-1.5 rounded-full border border-[#16161d]/10 bg-white text-xs font-semibold text-[#4f4f5c]"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="btn-press px-4 py-1.5 rounded-full bg-[#16161d] hover:bg-black text-white text-xs font-medium"
                        >
                          Save Changes
                        </button>
                      </div>
                    </div>
                  </form>
                )}
              </section>

              {/* Scheduled & Active Appointments Table */}
              <section className="bg-white/85 backdrop-blur-md ring-1 ring-white/95 rounded-[28px] overflow-hidden shadow-[0_24px_50px_-34px_rgba(40,28,16,0.35)]">
            <div className="px-4 sm:px-6 py-4 border-b border-[#16161d]/[0.07] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-bold text-[#0F172A]">
                  Appointments
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Missed slots auto-release after 30 minutes
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex flex-wrap rounded-[14px] sm:rounded-full border border-[#16161d]/[0.08] bg-[#f5f2ec] p-1 gap-0.5">
                  {[
                    { id: 'ALL', label: 'All' },
                    {
                      id: 'REQUESTED',
                      label: `Pending (${summary.pendingCount})`,
                    },
                    {
                      id: 'CHECKED_IN',
                      label: `At Dock (${summary.atDockCount})`,
                    },
                    { id: 'TODAY', label: 'Today' },
                  ].map((tab) => {
                    const isActive =
                      (tab.id === 'ALL' && !statusFilter && !todayOnly) ||
                      (tab.id === 'TODAY' && todayOnly && !statusFilter) ||
                      statusFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          if (tab.id === 'ALL') {
                            setStatusFilter('');
                            setTodayOnly(false);
                          } else if (tab.id === 'TODAY') {
                            setStatusFilter('');
                            setTodayOnly(true);
                          } else {
                            setStatusFilter(tab.id);
                            setTodayOnly(false);
                          }
                          setBookingsPage(1);
                        }}
                        className={`btn-press px-3 py-1 rounded-full text-xs font-semibold ${
                          isActive
                            ? 'bg-white text-[#16161d] shadow-xs'
                            : 'text-[#4f4f5c] hover:text-[#16161d]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="btn-press px-3.5 py-1.5 rounded-full border border-[#16161d]/10 bg-white hover:bg-[#f5f2ec] text-xs font-semibold text-[#16161d] inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export CSV
                </button>
              </div>
            </div>

            {bookings.length === 0 ? (
              <div className="p-10 text-center text-sm text-[#64748B]">
                No appointments found.
              </div>
            ) : (
              <>
                {/* Mobile responsive card list */}
                <div className="md:hidden p-4 space-y-3">
                  {bookings.map((b) => (
                    <div
                      key={b._id}
                      className="rounded-[20px] bg-[#f5f2ec]/75 ring-1 ring-[#16161d]/[0.06] p-4 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          {b.gatePassCode && (
                            <span className="px-2.5 py-0.5 rounded-full bg-[#fdf4ec] border border-[#f0d2bd] text-[#8a3f14] font-mono text-xs font-bold tabular-nums">
                              PIN {b.gatePassCode}
                            </span>
                          )}
                          <StatusBadge status={b.status} />
                          {b.status === 'CHECKED_IN' &&
                            b.slotEnd &&
                            new Date(b.slotEnd).getTime() < Date.now() && (
                              <span className="px-2 py-0.5 rounded-full bg-[#FEF2F2] text-[#991B1B] text-[10px] font-bold">
                                Overstay
                              </span>
                            )}
                        </div>
                        <span className="font-mono text-xs font-bold text-[#16161d]">
                          {b.bayId?.bayCode || '—'}
                        </span>
                      </div>
                      <p className="font-mono text-sm font-bold text-[#16161d] truncate">
                        {b.plateNumber}
                      </p>
                      <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-[#16161d]/[0.06]">
                        <div className="min-w-0">
                          <span className="block text-[10px] uppercase tracking-wider text-[#6e6e7a]">
                            Driver &amp; Supplier
                          </span>
                          <p className="font-medium text-[#16161d] truncate">
                            {b.driverName}
                          </p>
                          <p className="text-[11px] text-[#4f4f5c] truncate">
                            {b.supplierId?.companyName ||
                              b.supplierId?.name ||
                              '—'}
                          </p>
                        </div>
                        <div className="min-w-0">
                          <span className="block text-[10px] uppercase tracking-wider text-[#6e6e7a]">
                            Window
                          </span>
                          <p className="font-medium text-[#16161d] tabular-nums">
                            {formatLocalDate(b.slotStart)}
                          </p>
                          <p className="text-[11px] text-[#4f4f5c] tabular-nums">
                            {formatLocalHourWindow(b.slotStart, b.slotEnd)}
                          </p>
                        </div>
                      </div>
                      {(b.status === 'REQUESTED' || b.status === 'APPROVED') && (
                        <div className="flex flex-wrap gap-2 pt-2 border-t border-[#16161d]/[0.06]">
                          {b.status === 'REQUESTED' && (
                            <>
                              <button
                                type="button"
                                disabled={busyBookingId === b._id}
                                onClick={() => handleBookingAction(b, 'approve')}
                                className="btn-press px-3 py-1.5 rounded-full bg-[#16161d] text-white text-xs font-semibold disabled:opacity-50"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                disabled={busyBookingId === b._id}
                                onClick={() => handleBookingAction(b, 'reject')}
                                className="btn-press px-3 py-1.5 rounded-full border border-[#FECACA] bg-[#FEF2F2] text-xs font-semibold text-[#991B1B] disabled:opacity-50"
                              >
                                Decline
                              </button>
                            </>
                          )}
                          {b.status === 'APPROVED' && (
                            <button
                              type="button"
                              disabled={busyBookingId === b._id}
                              onClick={() => handleBookingAction(b, 'no-show')}
                              className="btn-press px-3 py-1.5 rounded-full border border-[#16161d]/10 bg-white text-xs font-semibold text-[#4f4f5c] hover:text-[#991B1B] disabled:opacity-50"
                            >
                              Mark No-Show
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="bg-[#F4F7FA] border-b border-[#DCE3EC]">
                        <th className="px-4 py-3 text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">
                          Gate Pass
                        </th>
                        <th className="px-3 py-3 text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">
                          Driver &amp; Supplier
                        </th>
                        <th className="px-3 py-3 text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">
                          Truck &amp; Bay
                        </th>
                        <th className="px-3 py-3 text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">
                          Window
                        </th>
                        <th className="px-3 py-3 text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">
                          Status
                        </th>
                        <th className="px-4 py-3 text-[11px] font-semibold text-[#64748B] uppercase tracking-wider text-right">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1F5F9]">
                      {bookings.map((b) => (
                        <tr
                          key={b._id}
                          className="hover:bg-[#F8FAFC] transition-colors"
                        >
                          <td className="px-4 py-3.5 whitespace-nowrap">
                            {b.gatePassCode ? (
                              <span className="px-2.5 py-0.5 rounded-full bg-[#fdf4ec] border border-[#f0d2bd] text-[#8a3f14] font-mono text-xs font-bold tabular-nums">
                                {b.gatePassCode}
                              </span>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td className="px-3 py-3.5">
                            <div className="text-sm font-medium text-[#0F172A]">
                              {b.driverName}
                            </div>
                            <div className="text-xs text-[#64748B]">
                              {b.supplierId?.companyName ||
                                b.supplierId?.name ||
                                '—'}
                            </div>
                          </td>
                          <td className="px-3 py-3.5 font-mono text-sm font-semibold text-[#0F172A] whitespace-nowrap">
                            {b.plateNumber}{' '}
                            <span className="text-[#94A3B8] font-normal">·</span>{' '}
                            {b.bayId?.bayCode || '—'}
                          </td>
                          <td className="px-3 py-3.5 text-xs text-[#64748B] tabular-nums whitespace-nowrap">
                            <div className="font-medium text-[#0F172A]">
                              {formatLocalDate(b.slotStart)}
                            </div>
                            <div>
                              {formatLocalHourWindow(b.slotStart, b.slotEnd)}
                            </div>
                          </td>
                          <td className="px-3 py-3.5 whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <StatusBadge status={b.status} />
                              {b.status === 'CHECKED_IN' &&
                                b.slotEnd &&
                                new Date(b.slotEnd).getTime() < Date.now() && (
                                  <span className="px-2 py-0.5 rounded-full bg-[#FEF2F2] text-[#991B1B] text-[10px] font-bold">
                                    Overstay
                                  </span>
                                )}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-right whitespace-nowrap space-x-1.5">
                            {b.status === 'REQUESTED' && (
                              <>
                                <button
                                  type="button"
                                  disabled={busyBookingId === b._id}
                                  onClick={() => handleBookingAction(b, 'approve')}
                                  className="btn-press px-2.5 py-1 rounded-full bg-[#16161d] hover:bg-black text-white text-xs font-semibold disabled:opacity-50"
                                >
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  disabled={busyBookingId === b._id}
                                  onClick={() => handleBookingAction(b, 'reject')}
                                  className="btn-press px-2.5 py-1 rounded-full border border-[#FECACA] bg-[#FEF2F2] text-xs font-semibold text-[#991B1B] disabled:opacity-50"
                                >
                                  Decline
                                </button>
                              </>
                            )}
                            {b.status === 'APPROVED' && (
                              <button
                                type="button"
                                disabled={busyBookingId === b._id}
                                onClick={() => handleBookingAction(b, 'no-show')}
                                className="btn-press px-2.5 py-1 rounded-full border border-[#DCE3EC] bg-white hover:bg-[#FEF2F2] hover:text-[#991B1B] text-xs font-semibold text-[#475569] disabled:opacity-50"
                              >
                                No-Show
                              </button>
                            )}
                            {b.status !== 'REQUESTED' &&
                              b.status !== 'APPROVED' && (
                                <span className="text-xs text-[#94A3B8]">—</span>
                              )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {bookingsPagination.totalPages > 1 && (
                  <div className="px-5 py-3.5 border-t border-[#DCE3EC] flex items-center justify-between text-xs text-[#64748B]">
                    <span>
                      Page {bookingsPagination.page} of{' '}
                      {bookingsPagination.totalPages}
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={bookingsPage <= 1}
                        onClick={() => setBookingsPage((p) => p - 1)}
                        className="btn-press px-3 py-1.5 rounded-[6px] border border-[#DCE3EC] bg-white font-semibold disabled:opacity-40"
                      >
                        Previous
                      </button>
                      <button
                        type="button"
                        disabled={
                          bookingsPage >= bookingsPagination.totalPages
                        }
                        onClick={() => setBookingsPage((p) => p + 1)}
                        className="btn-press px-3 py-1.5 rounded-[6px] border border-[#DCE3EC] bg-white font-semibold disabled:opacity-40"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
              </section>
            </div>

            {/* Right 4 Cols: Tall Live Yard & Inbound Approach Map */}
            <div className="xl:col-span-4 min-w-0">
              <WarehouseMap
                warehouse={activeWarehouse}
                trucks={trackingData.trucks}
                title="Live Yard & Inbound Approach"
                heightClass="h-[380px] sm:h-[440px] xl:h-[580px]"
                compact
              />
            </div>
          </div>
        </>
      )}

      {/* VIEW 2: GATE LOG */}
      {activeNav === 'history' && (
        <div className="space-y-5">
          {/* 4-Card Audit KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="bg-white/85 backdrop-blur-md ring-1 ring-white/95 rounded-[24px] p-4 sm:p-5 shadow-[0_20px_40px_-30px_rgba(40,28,16,0.3)]">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6e6e7a]">
                  Total Events
                </span>
                <span className="text-xs text-[#8b8b97]" aria-hidden="true">→</span>
              </div>
              <p className="font-mono text-2xl font-bold text-[#16161d] mt-1 tabular-nums">
                {eventsPagination.total || events.length}
              </p>
              <p className="text-[11px] text-[#6e6e7a] mt-1">
                Append-only audit trail
              </p>
            </div>
            <div className="bg-white/85 backdrop-blur-md ring-1 ring-white/95 rounded-[24px] p-4 sm:p-5 shadow-[0_20px_40px_-30px_rgba(40,28,16,0.3)]">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6e6e7a]">
                  Check-Ins Today
                </span>
                <span className="text-xs text-[#8b8b97]" aria-hidden="true">→</span>
              </div>
              <p className="font-mono text-2xl font-bold text-[#16161d] mt-1 tabular-nums">
                {checkInEventsCount}
              </p>
              <p className="text-[11px] text-[#6e6e7a] mt-1">
                {summary.pendingCount} pending approval
              </p>
            </div>
            <div className="bg-white/85 backdrop-blur-md ring-1 ring-white/95 rounded-[24px] p-4 sm:p-5 shadow-[0_20px_40px_-30px_rgba(40,28,16,0.3)]">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6e6e7a]">
                  Approvals
                </span>
                <span className="text-xs text-[#8b8b97]" aria-hidden="true">→</span>
              </div>
              <p className="font-mono text-2xl font-bold text-[#16161d] mt-1 tabular-nums">
                {approvalEventsCount}
              </p>
              <p className="text-[11px] text-[#6e6e7a] mt-1">
                Instant &amp; supervisor approved
              </p>
            </div>
            <div className="bg-white/85 backdrop-blur-md ring-1 ring-white/95 rounded-[24px] p-4 sm:p-5 shadow-[0_20px_40px_-30px_rgba(40,28,16,0.3)]">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6e6e7a]">
                  Missed Slots
                </span>
                <span className="text-xs text-[#8b8b97]" aria-hidden="true">→</span>
              </div>
              <p className="font-mono text-2xl font-bold text-[#16161d] mt-1 tabular-nums">
                {missedEventsCount}
              </p>
              <p className="text-[11px] text-[#6e6e7a] mt-1">
                Auto-released after 30m
              </p>
            </div>
          </div>

          <section className="bg-white/85 backdrop-blur-md ring-1 ring-white/95 rounded-[28px] overflow-hidden shadow-[0_24px_50px_-34px_rgba(40,28,16,0.35)]">
            {/* Underline Activity Filter Tabs */}
            <div className="px-4 sm:px-6 pt-3 border-b border-[#16161d]/[0.07] flex items-center gap-5 overflow-x-auto">
              {[
                { id: 'ALL', label: `All Activity (${events.length})` },
                { id: 'CHECKIN', label: `Check-ins (${checkInEventsCount})` },
                { id: 'APPROVAL', label: `Approvals (${approvalEventsCount})` },
                { id: 'MISSED', label: `Missed Slots (${missedEventsCount})` },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setEventsTab(t.id)}
                  className={`pb-3 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors ${
                    eventsTab === t.id
                      ? 'border-[#16161d] text-[#16161d]'
                      : 'border-transparent text-[#6e6e7a] hover:text-[#16161d]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {filteredEvents.length === 0 ? (
              <div className="p-10 text-center text-sm text-[#6e6e7a]">
                No matching activity records.
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="bg-[#f5f2ec]/70 border-b border-[#16161d]/[0.1]">
                        <th className="px-4 py-3 text-[11px] font-semibold text-[#5c5c66] uppercase tracking-wider border-r border-[#16161d]/[0.07]">
                          Time
                        </th>
                        <th className="px-4 py-3 text-[11px] font-semibold text-[#5c5c66] uppercase tracking-wider border-r border-[#16161d]/[0.07]">
                          Truck
                        </th>
                        <th className="px-4 py-3 text-[11px] font-semibold text-[#5c5c66] uppercase tracking-wider border-r border-[#16161d]/[0.07]">
                          Bay
                        </th>
                        <th className="px-4 py-3 text-[11px] font-semibold text-[#5c5c66] uppercase tracking-wider border-r border-[#16161d]/[0.07]">
                          Previous Status
                        </th>
                        <th className="px-4 py-3 text-[11px] font-semibold text-[#5c5c66] uppercase tracking-wider border-r border-[#16161d]/[0.07]">
                          New Status
                        </th>
                        <th className="px-4 py-3 text-[11px] font-semibold text-[#5c5c66] uppercase tracking-wider border-r border-[#16161d]/[0.07]">
                          Note
                        </th>
                        <th className="px-4 py-3 text-[11px] font-semibold text-[#5c5c66] uppercase tracking-wider">
                          User / Operator
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#16161d]/[0.08]">
                      {filteredEvents.map((ev) => {
                        const fmtStatus = (s) => {
                          const map = {
                            AVAILABLE: ['Open', 'text-[#15803d]'],
                            REQUESTED: ['Pending Approval', 'text-[#b45309]'],
                            APPROVED: ['Approved', 'text-[#15803d]'],
                            CHECKED_IN: ['At Dock', 'text-[#1d4ed8]'],
                            COMPLETED: ['Completed', 'text-[#475569]'],
                            NO_SHOW: ['Missed Slot', 'text-[#b91c1c]'],
                            REJECTED: ['Declined', 'text-[#b91c1c]'],
                            CANCELLED: ['Cancelled', 'text-[#64748b]'],
                          };
                          return map[s] || [s || '—', 'text-[#4f4f5c]'];
                        };
                        const [fromLabel, fromColor] = fmtStatus(ev.fromStatus);
                        const [toLabel, toColor] = fmtStatus(ev.toStatus);
                        return (
                          <tr
                            key={ev._id}
                            className="even:bg-[#f5f2ec]/25 hover:bg-[#f5f2ec]/55 transition-colors"
                          >
                            <td className="px-4 py-3 text-xs text-[#2a2a33] tabular-nums whitespace-nowrap border-r border-[#16161d]/[0.07]">
                              {formatLocalDateTime(ev.occurredAt)}
                            </td>
                            <td className="px-4 py-3 font-mono text-xs font-bold text-[#16161d] whitespace-nowrap border-r border-[#16161d]/[0.07]">
                              {ev.bookingId?.plateNumber || '—'}
                            </td>
                            <td className="px-4 py-3 font-mono text-xs text-[#2a2a33] whitespace-nowrap border-r border-[#16161d]/[0.07]">
                              {ev.bayId?.bayCode || '—'}
                            </td>
                            <td
                              className={`px-4 py-3 text-xs font-medium whitespace-nowrap border-r border-[#16161d]/[0.07] ${fromColor}`}
                            >
                              {fromLabel}
                            </td>
                            <td
                              className={`px-4 py-3 text-xs font-medium whitespace-nowrap border-r border-[#16161d]/[0.07] ${toColor}`}
                            >
                              {toLabel}
                            </td>
                            <td className="px-4 py-3 text-xs text-[#2a2a33] border-r border-[#16161d]/[0.07]">
                              {ev.note || '—'}
                            </td>
                            <td className="px-4 py-3 text-xs text-[#4f4f5c] whitespace-nowrap">
                              {ev.actorId?.name
                                ? `${ev.actorId.name} (${ev.actorRole || ev.actorId.role || 'staff'})`
                                : 'System (Auto)'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {eventsPagination.totalPages > 1 && (
              <div className="px-5 py-3.5 border-t border-[#16161d]/[0.07] flex items-center justify-between text-xs text-[#6e6e7a]">
                <span>
                  Page {eventsPagination.page} of {eventsPagination.totalPages}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={eventsPage <= 1}
                    onClick={() => setEventsPage((p) => p - 1)}
                    className="btn-press px-3 py-1.5 rounded-full border border-[#16161d]/10 bg-white font-semibold disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={eventsPage >= eventsPagination.totalPages}
                    onClick={() => setEventsPage((p) => p + 1)}
                    className="btn-press px-3 py-1.5 rounded-full border border-[#16161d]/10 bg-white font-semibold disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {/* Add Warehouse Modal (Multi-Warehouse SaaS) */}
      {showAddWh && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#0F172A]/50 backdrop-blur-[2px] flex items-center justify-center p-4 animate-fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAddWh(false);
          }}
        >
          <div className="bg-white rounded-[12px] border border-[#DCE3EC] max-w-md w-full p-6 shadow-xl animate-modal-enter">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-base font-bold text-[#0F172A]">
                Add Warehouse to Your Fleet
              </h3>
              <button type="button" onClick={() => setShowAddWh(false)}>
                <X className="w-5 h-5 text-[#64748B]" />
              </button>
            </div>
            <form onSubmit={handleCreateWarehouse} className="space-y-3">
              <input
                required
                placeholder="Warehouse Name (e.g. Pune Cold Hub)"
                value={whForm.name}
                onChange={(e) => setWhForm({ ...whForm, name: e.target.value })}
                className="w-full min-h-11 rounded-[8px] border border-[#CBD5E1] px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="City / Logistics Park Address"
                value={whForm.address}
                onChange={(e) =>
                  setWhForm({ ...whForm, address: e.target.value })
                }
                className="w-full min-h-11 rounded-[8px] border border-[#CBD5E1] px-3 py-2 text-sm"
              />
              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1">
                  Number of Loading Bays
                </label>
                <input
                  type="number"
                  min={1}
                  max={32}
                  value={whForm.bayCount}
                  onChange={(e) =>
                    setWhForm({ ...whForm, bayCount: e.target.value })
                  }
                  className="w-full min-h-11 rounded-[8px] border border-[#CBD5E1] px-3 py-2 font-mono text-sm"
                />
              </div>
              <button
                type="submit"
                className="btn-press w-full min-h-11 py-2.5 rounded-full bg-[#16161d] hover:bg-black text-white text-xs font-medium shadow-xs"
              >
                Create Warehouse
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Shift Hours Modal */}
      {showHours && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#0F172A]/50 backdrop-blur-[2px] flex items-center justify-center p-4 animate-fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowHours(false);
          }}
        >
          <div className="bg-white rounded-[12px] border border-[#DCE3EC] max-w-sm w-full p-6 shadow-xl animate-modal-enter">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-base font-bold text-[#0F172A]">
                Shift Hours
              </h3>
              <button type="button" onClick={() => setShowHours(false)}>
                <X className="w-5 h-5 text-[#64748B]" />
              </button>
            </div>
            <form onSubmit={handleUpdateHours} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1">
                    Open Hour
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={23}
                    value={hoursForm.startHour}
                    onChange={(e) =>
                      setHoursForm({ ...hoursForm, startHour: e.target.value })
                    }
                    className="w-full min-h-11 rounded-[8px] border border-[#CBD5E1] px-3 py-2 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1">
                    Close Hour
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={24}
                    value={hoursForm.endHour}
                    onChange={(e) =>
                      setHoursForm({ ...hoursForm, endHour: e.target.value })
                    }
                    className="w-full min-h-11 rounded-[8px] border border-[#CBD5E1] px-3 py-2 font-mono text-sm"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="btn-press w-full min-h-11 py-2.5 rounded-full bg-[#16161d] hover:bg-black text-white text-xs font-medium"
              >
                Save Shift Hours
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Add Bay Modal */}
      {showAddBay && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#0F172A]/50 backdrop-blur-[2px] flex items-center justify-center p-4 animate-fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAddBay(false);
          }}
        >
          <div className="bg-white rounded-[12px] border border-[#DCE3EC] max-w-sm w-full p-6 shadow-xl animate-modal-enter">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-base font-bold text-[#0F172A]">
                Add Loading Bay
              </h3>
              <button type="button" onClick={() => setShowAddBay(false)}>
                <X className="w-5 h-5 text-[#64748B]" />
              </button>
            </div>
            <form onSubmit={handleCreateBay} className="space-y-3">
              <input
                required
                placeholder="Bay Code (e.g. BAY-09)"
                value={bayForm.bayCode}
                onChange={(e) =>
                  setBayForm({
                    ...bayForm,
                    bayCode: e.target.value.toUpperCase(),
                  })
                }
                className="w-full min-h-11 rounded-[8px] border border-[#CBD5E1] px-3 py-2.5 font-mono text-sm uppercase"
              />
              <input
                required
                placeholder="Bay Name"
                value={bayForm.name}
                onChange={(e) =>
                  setBayForm({ ...bayForm, name: e.target.value })
                }
                className="w-full min-h-11 rounded-[8px] border border-[#CBD5E1] px-3 py-2.5 text-sm"
              />
              <select
                value={bayForm.dockType}
                onChange={(e) =>
                  setBayForm({ ...bayForm, dockType: e.target.value })
                }
                className="w-full min-h-11 rounded-[8px] border border-[#CBD5E1] bg-white px-3 py-2.5 text-sm"
              >
                <option value="STANDARD">Standard Truck</option>
                <option value="REFRIGERATED">Cold / Reefer</option>
                <option value="FLATBED">Flatbed / Trailer</option>
                <option value="HAZMAT">Hazmat Tanker</option>
              </select>
              <button
                type="submit"
                className="btn-press w-full min-h-11 py-2.5 rounded-full bg-[#16161d] hover:bg-black text-white text-xs font-medium shadow-xs"
              >
                Save Bay
              </button>
            </form>
          </div>
        </div>
      )}
    </AppShellLayout>
  );
}
