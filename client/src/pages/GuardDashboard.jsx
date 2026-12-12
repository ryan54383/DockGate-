import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ClipboardList,
  LogIn,
  LogOut as ExitIcon,
  MapPin,
  Plus,
  Printer,
  QrCode,
  RefreshCw,
  Search,
  Truck,
  Warehouse,
  X,
} from 'lucide-react';
import AppShellLayout from '../components/AppShellLayout.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import WarehouseMap from '../components/WarehouseMap.jsx';
import CountUp from '../components/reactbits/CountUp/CountUp.jsx';
import { api } from '../lib/api.js';
import {
  formatLocalDateTime,
  formatLocalHourWindow,
  normalizePlate,
} from '../lib/format.js';

export default function GuardDashboard() {
  const [activeNav, setActiveNav] = useState('checkin');
  const [vehicles, setVehicles] = useState([]);
  const [completedToday, setCompletedToday] = useState([]);
  const [bays, setBays] = useState([]);
  const [trackingData, setTrackingData] = useState({
    warehouse: null,
    trucks: [],
  });
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const [showWalkIn, setShowWalkIn] = useState(false);
  const [walkInSubmitting, setWalkInSubmitting] = useState(false);
  const [walkInForm, setWalkInForm] = useState({
    plateNumber: '',
    driverName: '',
    dockType: 'STANDARD',
  });

  async function loadQueue(silent = false) {
    if (!silent) setLoading(true);
    setError('');
    try {
      const [res, trkRes, bayRes] = await Promise.all([
        api.getGuardQueue(''),
        api.getInboundTracking(),
        api.getGuardBays().catch(() => ({ bays: [] })),
      ]);
      setVehicles(res.vehicles || []);
      setCompletedToday(res.completedToday || []);
      if (trkRes) setTrackingData(trkRes);
      if (bayRes?.bays) setBays(bayRes.bays);
    } catch (err) {
      setError(err.message);
    } finally {
      if (!silent) setLoading(false);
    }
  }

  useEffect(() => {
    loadQueue(false);
    const timer = setInterval(() => loadQueue(true), 30000);
    return () => clearInterval(timer);
  }, []);

  const filteredVehicles = useMemo(() => {
    const q = search.trim().toLowerCase();
    const qNorm = normalizePlate(search);
    return vehicles.filter((v) => {
      if (filter !== 'ALL' && v.status !== filter) return false;
      if (!q) return true;
      return (
        normalizePlate(v.plateNumber).includes(qNorm) ||
        v.gatePassCode?.toLowerCase().includes(q) ||
        v.driverName?.toLowerCase().includes(q) ||
        v.bayCode?.toLowerCase().includes(q)
      );
    });
  }, [vehicles, filter, search]);

  const arrivingVehicles = vehicles.filter((v) => v.status === 'APPROVED');
  const atDockVehicles = vehicles.filter((v) => v.status === 'CHECKED_IN');
  const nowMs = Date.now();
  const alertVehicles = vehicles.filter((v) => {
    const startMs = v.slotStart ? new Date(v.slotStart).getTime() : null;
    const endMs = v.slotEnd ? new Date(v.slotEnd).getTime() : null;
    if (v.status === 'APPROVED' && startMs && nowMs > startMs + 15 * 60 * 1000) {
      return true; // 15+ min past scheduled start without check-in
    }
    if (v.status === 'CHECKED_IN' && endMs && nowMs > endMs) {
      return true; // still at dock past scheduled slot end
    }
    return false;
  });
  const shiftRoster = [...vehicles, ...completedToday];
  const completedCount = completedToday.filter(
    (v) => v.status === 'COMPLETED'
  ).length;
  const bayOccupancy = (
    bays.length > 0
      ? bays
      : ['BAY-01', 'BAY-02', 'BAY-03', 'BAY-04', 'BAY-05', 'BAY-06', 'BAY-07', 'BAY-08'].map(
          (code) => ({ _id: code, bayCode: code, status: 'ACTIVE' })
        )
  ).map((bay) => {
    const docked = atDockVehicles.find((v) => v.bayCode === bay.bayCode);
    const next = arrivingVehicles.find((v) => v.bayCode === bay.bayCode);
    return {
      code: bay.bayCode,
      status: bay.status || 'ACTIVE',
      docked,
      next,
    };
  });
  const arrivingCount = arrivingVehicles.length;
  const atDockCount = atDockVehicles.length;

  async function handleAction(v, action) {
    setBusyId(v._id);
    setError('');
    setNotice('');
    try {
      if (action === 'check-in') {
        await api.checkInVehicle(v._id);
        setNotice(`${v.plateNumber} checked in · Direct to ${v.bayCode}`);
      } else {
        await api.checkOutVehicle(v._id);
        setNotice(`${v.plateNumber} checked out · Bay ${v.bayCode} cleared`);
      }
      await loadQueue(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleWalkInSubmit(e) {
    e.preventDefault();
    setWalkInSubmitting(true);
    setError('');
    setNotice('');
    try {
      const res = await api.walkInCheckIn(walkInForm);
      const v = res.vehicle;
      setWalkInForm({ plateNumber: '', driverName: '', dockType: 'STANDARD' });
      setShowWalkIn(false);
      setNotice(
        `Walk-in ${v.plateNumber} checked in · Direct to ${v.bayCode} (PIN ${v.gatePassCode})`
      );
      await loadQueue(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setWalkInSubmitting(false);
    }
  }

  return (
    <AppShellLayout
      navItems={[
        { id: 'checkin', label: 'Gate Check-In', icon: QrCode },
        {
          id: 'atdock',
          label: 'At-Dock Monitor',
          icon: Truck,
          badge: atDockCount,
        },
        { id: 'walkin', label: 'Walk-In Entry', icon: Plus },
        { id: 'map', label: 'Yard Map', icon: MapPin },
        { id: 'baystatus', label: 'Bay Status', icon: Warehouse },
        {
          id: 'alerts',
          label: 'Late & Overstay',
          icon: AlertTriangle,
          badge: alertVehicles.length,
        },
        { id: 'shift', label: 'Shift Summary', icon: ClipboardList },
      ]}
      activeNav={activeNav}
      onSelectNav={setActiveNav}
      pageTitle={
        activeNav === 'checkin'
          ? 'Main Gate Check-In'
          : activeNav === 'atdock'
          ? 'At-Dock Vehicle Monitor'
          : activeNav === 'walkin'
          ? 'Walk-In Truck Entry'
          : activeNav === 'map'
          ? 'Live Gate & Yard Map'
          : activeNav === 'baystatus'
          ? 'Live Bay Occupancy'
          : activeNav === 'alerts'
          ? 'Late Arrivals & Overstay Alerts'
          : 'Gate Shift Summary'
      }
      pageSubtitle={
        activeNav === 'checkin'
          ? "Verify 4-digit Gate Pass or truck plate · Today's approved vehicles only"
          : activeNav === 'atdock'
          ? 'Trucks currently docked inside the yard · 1-tap check-out'
          : activeNav === 'walkin'
          ? 'Assign an open bay on the spot for unscheduled arrivals'
          : activeNav === 'map'
          ? 'Approaching and docked trucks sharing live GPS'
          : activeNav === 'baystatus'
          ? 'Read-only live view of bay occupancy to direct incoming trucks'
          : activeNav === 'alerts'
          ? 'Vehicles past their scheduled 1-hour slot window requiring gate follow-up'
          : "Today's gate throughput and shift handover overview"
      }
      hideSearchBar
      headerActions={
        <div className="flex flex-wrap items-center gap-2">
          {activeNav === 'shift' && (
            <button
              type="button"
              onClick={() => window.print()}
              className="btn-press min-h-10 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#16161d] hover:bg-black text-white text-xs font-medium shadow-sm"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              Print Shift Report
            </button>
          )}
          <button
            type="button"
            onClick={() => loadQueue(false)}
            className="btn-press min-h-10 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/85 ring-1 ring-white/95 hover:bg-white text-xs font-semibold text-[#16161d] shadow-2xs"
          >
            <RefreshCw
              aria-hidden="true"
              className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
            />
            Refresh
          </button>
        </div>
      }
    >
      {notice && (
        <div
          role="status"
          className="animate-banner-enter rounded-[10px] bg-[#ECFDF5] border border-[#A7F3D0] px-4 py-3 text-sm font-semibold text-[#065F46] flex items-center justify-between gap-2"
        >
          <span>{notice}</span>
          <button
            type="button"
            aria-label="Dismiss notice"
            onClick={() => setNotice('')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="animate-banner-enter rounded-[10px] bg-[#FEF2F2] border border-[#FECACA] px-4 py-3 text-sm font-medium text-[#991B1B] flex items-center justify-between gap-2"
        >
          <span>{error}</span>
          <button
            type="button"
            aria-label="Dismiss error"
            onClick={() => setError('')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* VIEW 1: GATE CHECK-IN */}
      {activeNav === 'checkin' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left Column: Two Stacked Cards */}
        <div className="lg:col-span-7 flex flex-col gap-5">
          {/* Card 1: Gate PIN / Plate Verifier */}
          <section className="bg-white/80 backdrop-blur-md ring-1 ring-white/95 rounded-[28px] p-5 sm:p-6 shadow-[0_24px_50px_-34px_rgba(40,28,16,0.35)] space-y-4">
            <div className="relative">
              <Search
                aria-hidden="true"
                className="w-5 h-5 text-[#8a3f14] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Enter 4-digit Gate Pass (e.g. 6194) or truck plate..."
                className="w-full min-h-14 pl-12 pr-12 py-3.5 bg-[#f5f2ec]/80 border border-[#16161d]/10 rounded-full text-base sm:text-lg font-mono font-semibold text-[#16161d] placeholder:font-sans placeholder:font-normal placeholder:text-[#6e6e7a] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#8a3f14]/25 transition"
              />
              {search && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearch('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full text-[#6e6e7a] hover:text-[#16161d] hover:bg-[#16161d]/[0.06]"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-[20px] sm:rounded-full bg-[#16161d]/[0.05] w-full sm:w-auto">
                {[
                  { id: 'ALL', label: `All Today (${vehicles.length})` },
                  { id: 'APPROVED', label: `Arriving (${arrivingCount})` },
                  { id: 'CHECKED_IN', label: `At Dock (${atDockCount})` },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={filter === tab.id}
                    onClick={() => setFilter(tab.id)}
                    className={`btn-press flex-1 sm:flex-initial px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap ${
                      filter === tab.id
                        ? 'bg-white text-[#16161d] shadow-xs'
                        : 'text-[#4f4f5c] hover:text-[#16161d]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <span className="text-xs text-[#6e6e7a]">
                PO numbers &amp; supplier details are hidden at the gate
              </span>
            </div>
          </section>

          {/* Card 2: Scheduled & Active Vehicles */}
          <section className="flex-1 bg-white/80 backdrop-blur-md ring-1 ring-white/95 rounded-[28px] p-5 sm:p-6 shadow-[0_24px_50px_-34px_rgba(40,28,16,0.35)] flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-base font-semibold text-[#16161d]">
                Scheduled Vehicles
              </h2>
              <span className="text-xs font-mono text-[#6e6e7a]">
                {filteredVehicles.length} shown
              </span>
            </div>

            {loading ? (
              <div className="flex-1 flex items-center justify-center py-12 text-sm text-[#4f4f5c]">
                Loading today&apos;s approved vehicles...
              </div>
            ) : filteredVehicles.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center py-12 text-center">
                <p className="text-sm font-medium text-[#4f4f5c]">
                  No matching vehicles scheduled right now.
                </p>
                <p className="text-xs text-[#6e6e7a] mt-1">
                  Approved trucks for today will appear here automatically.
                </p>
              </div>
            ) : (
              <div key={filter} className="animate-page-enter space-y-4">
                {filteredVehicles.map((v) => {
                  const isExactMatch =
                    search.trim().length > 0 && filteredVehicles.length === 1;
                  const isLate =
                    v.status === 'APPROVED' &&
                    v.slotEnd &&
                    new Date(v.slotEnd).getTime() < Date.now();
                  const isOverstay =
                    v.status === 'CHECKED_IN' &&
                    v.slotEnd &&
                    new Date(v.slotEnd).getTime() < Date.now();
                  return (
                    <div
                      key={v._id}
                      className={`card-interactive bg-[#f5f2ec]/75 rounded-[22px] p-4 sm:p-5 flex flex-col justify-between gap-4 border ${
                        isExactMatch
                          ? 'border-[#8a3f14]/50 ring-2 ring-[#8a3f14]/20 bg-white'
                          : 'border-[#16161d]/[0.07]'
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-mono text-xl sm:text-2xl font-bold text-[#16161d] tracking-tight tabular-nums">
                                {v.plateNumber}
                              </span>
                              {isExactMatch && (
                                <span className="px-2.5 py-0.5 rounded-full bg-[#fdf4ec] border border-[#f0d2bd] text-[#8a3f14] font-mono text-[10px] font-bold uppercase">
                                  Exact Match
                                </span>
                              )}
                              {isLate && (
                                <span className="px-2 py-0.5 rounded-full bg-[#FEF2F2] text-[#991B1B] text-[11px] font-semibold">
                                  Late Arrival
                                </span>
                              )}
                              {isOverstay && (
                                <span className="px-2 py-0.5 rounded-full bg-[#FFF7ED] border border-[#FED7AA] text-[#9A3412] text-[11px] font-semibold">
                                  Overstay
                                </span>
                              )}
                            </div>
                            <p className="text-sm font-medium text-[#4f4f5c] mt-0.5">
                              Driver: {v.driverName}
                            </p>
                          </div>
                          <StatusBadge status={v.status} />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 rounded-[16px] bg-white/90 border border-[#16161d]/[0.06] p-3">
                          <div>
                            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#6e6e7a]">
                              Gate Pass
                            </div>
                            <div className="mt-1">
                              <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#fdf4ec] border border-[#f0d2bd] text-[#8a3f14] font-mono text-base font-bold tabular-nums">
                                {v.gatePassCode || '—'}
                              </span>
                            </div>
                          </div>
                          <div>
                            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#6e6e7a]">
                              Bay
                            </div>
                            <div className="font-mono text-base font-bold text-[#16161d] mt-1 tabular-nums">
                              {v.bayCode}
                            </div>
                          </div>
                          <div>
                            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#6e6e7a]">
                              Window
                            </div>
                            <div className="text-xs font-semibold text-[#16161d] mt-1.5 tabular-nums">
                              {formatLocalHourWindow(v.slotStart, v.slotEnd)}
                            </div>
                          </div>
                        </div>

                        {v.checkedInAt && (
                          <div className="text-xs font-medium text-[#065F46] bg-[#ECFDF5] px-3 py-1.5 rounded-full">
                            Entered gate: {formatLocalDateTime(v.checkedInAt)}
                          </div>
                        )}
                      </div>

                      {v.status === 'APPROVED' ? (
                        <button
                          type="button"
                          disabled={busyId === v._id}
                          onClick={() => handleAction(v, 'check-in')}
                          className="btn-press w-full min-h-12 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-full bg-[#16161d] hover:bg-black text-white text-sm font-medium shadow-[0_12px_24px_-12px_rgba(22,22,29,0.5)] disabled:opacity-50"
                        >
                          <LogIn className="w-4 h-4" aria-hidden="true" />
                          {busyId === v._id
                            ? 'Checking in...'
                            : `Let In → Direct to ${v.bayCode}`}
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={busyId === v._id}
                          onClick={() => handleAction(v, 'check-out')}
                          className="btn-press w-full min-h-12 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-full bg-[#16a34a] hover:bg-[#15803d] text-white text-sm font-medium shadow-sm disabled:opacity-50"
                        >
                          <ExitIcon className="w-4 h-4" aria-hidden="true" />
                          {busyId === v._id ? 'Checking out...' : 'Check Out'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Vertical Rectangular Live Map */}
        <div className="lg:col-span-5">
          <WarehouseMap
            warehouse={trackingData.warehouse}
            trucks={trackingData.trucks}
            title="Approaching Trucks"
            heightClass="h-[340px] sm:h-[400px] lg:h-[500px]"
            compact
          />
        </div>
      </div>
      )}

      {/* VIEW 2: AT-DOCK MONITOR */}
      {activeNav === 'atdock' && (
        <section className="bg-white/85 backdrop-blur-md ring-1 ring-white/95 rounded-[28px] p-5 sm:p-6 space-y-4 shadow-[0_24px_50px_-34px_rgba(40,28,16,0.35)]">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-[#16161d]">
              Currently Inside Yard ({atDockCount})
            </h2>
            <span className="text-xs text-[#6e6e7a]">
              PO numbers &amp; supplier lists are hidden
            </span>
          </div>
          {atDockVehicles.length === 0 ? (
            <p className="text-sm text-[#6e6e7a] py-10 text-center">
              No trucks are currently docked at any bay.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {atDockVehicles.map((v) => {
                const isOverstay =
                  v.slotEnd && new Date(v.slotEnd).getTime() < Date.now();
                return (
                  <div
                    key={v._id}
                    className="rounded-[22px] bg-[#f5f2ec]/80 border border-[#16161d]/[0.08] p-5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xl font-bold text-[#16161d]">
                            {v.plateNumber}
                          </span>
                          {isOverstay && (
                            <span className="px-2 py-0.5 rounded-full bg-[#FFF7ED] border border-[#FED7AA] text-[#9A3412] text-[11px] font-semibold">
                              Overstay
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#4f4f5c] mt-0.5">
                          Driver: {v.driverName} · Bay{' '}
                          <span className="font-mono font-bold text-[#16161d]">
                            {v.bayCode}
                          </span>
                        </p>
                      </div>
                      <StatusBadge status={v.status} />
                    </div>
                    {v.checkedInAt && (
                      <p className="text-xs text-[#065F46] bg-[#ECFDF5] px-3 py-1.5 rounded-full">
                        Entered gate: {formatLocalDateTime(v.checkedInAt)}
                      </p>
                    )}
                    <button
                      type="button"
                      disabled={busyId === v._id}
                      onClick={() => handleAction(v, 'check-out')}
                      className="btn-press w-full min-h-11 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-full bg-[#16a34a] hover:bg-[#15803d] text-white text-sm font-medium disabled:opacity-50"
                    >
                      <ExitIcon className="w-4 h-4" />
                      {busyId === v._id ? 'Checking out...' : 'Check Out'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* VIEW 3: WALK-IN ENTRY */}
      {activeNav === 'walkin' && (
        <section className="max-w-xl bg-white/85 backdrop-blur-md ring-1 ring-white/95 rounded-[28px] p-6 space-y-5 shadow-[0_24px_50px_-34px_rgba(40,28,16,0.35)]">
          <div>
            <h2 className="font-display text-base font-semibold text-[#16161d]">
              Register Unscheduled Walk-In Truck
            </h2>
            <p className="text-xs text-[#6e6e7a] mt-0.5">
              Automatically finds an open bay for this hour, generates a 4-digit Gate Pass, and checks the truck in.
            </p>
          </div>
          <form onSubmit={handleWalkInSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-[#3b3b44] mb-1">
                Truck Plate *
              </label>
              <input
                required
                placeholder="MH-14-AB-1234"
                value={walkInForm.plateNumber}
                onChange={(e) =>
                  setWalkInForm({
                    ...walkInForm,
                    plateNumber: e.target.value.toUpperCase(),
                  })
                }
                className="w-full min-h-11 rounded-[14px] border border-[#16161d]/12 bg-white px-4 py-2 font-mono text-sm uppercase"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3b3b44] mb-1">
                Driver Name *
              </label>
              <input
                required
                placeholder="Suresh Patil"
                value={walkInForm.driverName}
                onChange={(e) =>
                  setWalkInForm({ ...walkInForm, driverName: e.target.value })
                }
                className="w-full min-h-11 rounded-[14px] border border-[#16161d]/12 bg-white px-4 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#3b3b44] mb-1">
                Truck Type
              </label>
              <select
                value={walkInForm.dockType}
                onChange={(e) =>
                  setWalkInForm({ ...walkInForm, dockType: e.target.value })
                }
                className="w-full min-h-11 rounded-[14px] border border-[#16161d]/12 bg-white px-4 py-2 text-sm"
              >
                <option value="STANDARD">Standard Truck</option>
                <option value="REFRIGERATED">Cold / Reefer</option>
                <option value="FLATBED">Flatbed / Trailer</option>
                <option value="HAZMAT">Hazmat Tanker</option>
              </select>
            </div>
            <button
              type="submit"
              disabled={walkInSubmitting}
              className="btn-press w-full min-h-11 py-2.5 rounded-full bg-[#16161d] hover:bg-black text-white text-sm font-medium shadow-sm disabled:opacity-50"
            >
              {walkInSubmitting
                ? 'Assigning Open Bay...'
                : 'Assign Open Bay & Let In'}
            </button>
          </form>
        </section>
      )}

      {/* VIEW 4: YARD MAP */}
      {activeNav === 'map' && (
        <WarehouseMap
          warehouse={trackingData.warehouse}
          trucks={trackingData.trucks}
          title="Live Gate Approach & Docked Vehicles"
          heightClass="h-[420px] sm:h-[520px]"
        />
      )}

      {/* VIEW 5: BAY OCCUPANCY (READ-ONLY) */}
      {activeNav === 'baystatus' && (
        <section className="bg-white/85 backdrop-blur-md ring-1 ring-white/95 rounded-[28px] p-5 sm:p-6 space-y-4 shadow-[0_24px_50px_-34px_rgba(40,28,16,0.35)]">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-[#16161d]">
              Docking Apron Status ({bayOccupancy.length} Bays)
            </h2>
            <span className="text-xs text-[#6e6e7a]">
              {atDockCount} occupied ·{' '}
              {bayOccupancy.filter((b) => b.status !== 'ACTIVE').length} closed ·{' '}
              {bayOccupancy.filter((b) => b.status === 'ACTIVE' && !b.docked).length} open
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3.5">
            {bayOccupancy.map((b) => {
              const isClosed = b.status !== 'ACTIVE';
              return (
                <div
                  key={b.code}
                  className={`rounded-[20px] border p-4 flex flex-col justify-between gap-3 transition-colors ${
                    isClosed
                      ? 'bg-[#fff7ed] border-[#fed7aa]'
                      : b.docked
                      ? 'bg-white border-[#16161d]/20 shadow-xs'
                      : 'bg-[#f5f2ec]/75 border-[#16161d]/[0.08]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-sm font-bold text-[#16161d]">
                      {b.code}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                        isClosed
                          ? 'bg-[#c2410c] text-white'
                          : b.docked
                          ? 'bg-[#16161d] text-white'
                          : 'bg-[#16a34a] text-white'
                      }`}
                    >
                      {isClosed ? 'Closed' : b.docked ? 'Occupied' : 'Open'}
                    </span>
                  </div>
                  {isClosed ? (
                    <p className="text-xs text-[#9a3412]">
                      Closed by supervisor
                    </p>
                  ) : b.docked ? (
                    <div>
                      <p className="font-mono text-xs font-bold text-[#16161d]">
                        {b.docked.plateNumber}
                      </p>
                      <p className="text-[11px] text-[#4f4f5c] truncate">
                        {b.docked.driverName}
                      </p>
                    </div>
                  ) : b.next ? (
                    <p className="text-xs font-medium text-[#8a3f14] truncate">
                      Next: {b.next.plateNumber}
                    </p>
                  ) : (
                    <p className="text-xs text-[#6e6e7a]">
                      Clear for incoming traffic
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* VIEW 6: LATE & OVERSTAY ALERTS */}
      {activeNav === 'alerts' && (
        <div className="space-y-5">
          <section className="bg-white/85 backdrop-blur-md ring-1 ring-white/95 rounded-[28px] p-5 sm:p-6 space-y-4 shadow-[0_24px_50px_-34px_rgba(40,28,16,0.35)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-semibold text-[#16161d]">
                  Late Arrivals &amp; Overstays ({alertVehicles.length})
                </h2>
                <p className="text-xs text-[#6e6e7a] mt-0.5">
                  Flags trucks 15+ min past scheduled start or still docked past their slot end.
                </p>
              </div>
            </div>
            {alertVehicles.length === 0 ? (
              <p className="text-sm text-[#6e6e7a] py-8 text-center">
                No trucks are currently late or overstaying.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {alertVehicles.map((v) => {
                  const isOverstay = v.status === 'CHECKED_IN';
                  const refMs = isOverstay
                    ? new Date(v.slotEnd).getTime()
                    : new Date(v.slotStart).getTime();
                  const minsPast = Math.max(1, Math.round((nowMs - refMs) / 60000));
                  return (
                    <div
                      key={v._id}
                      className="rounded-[22px] bg-[#fff7ed] border border-[#fed7aa] p-5 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="font-mono text-lg font-bold text-[#16161d]">
                            {v.plateNumber}
                          </span>
                          <p className="text-xs text-[#4f4f5c] mt-0.5">
                            {v.driverName} · {v.bayCode} ·{' '}
                            {formatLocalHourWindow(v.slotStart, v.slotEnd)}
                          </p>
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full bg-[#FEF2F2] text-[#991B1B] text-[11px] font-semibold whitespace-nowrap">
                          {isOverstay
                            ? `Overstay +${minsPast}m`
                            : `Late +${minsPast}m`}
                        </span>
                      </div>
                      {v.status === 'APPROVED' ? (
                        <button
                          type="button"
                          disabled={busyId === v._id}
                          onClick={() => handleAction(v, 'check-in')}
                          className="btn-press w-full min-h-10 rounded-full bg-[#16161d] text-white text-xs font-medium disabled:opacity-50"
                        >
                          Check In to {v.bayCode}
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={busyId === v._id}
                          onClick={() => handleAction(v, 'check-out')}
                          className="btn-press w-full min-h-10 rounded-full bg-[#16a34a] text-white text-xs font-medium disabled:opacity-50"
                        >
                          Check Out Now
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Live Schedule Watchlist for all active trucks */}
          <section className="bg-white/85 backdrop-blur-md ring-1 ring-white/95 rounded-[28px] p-5 sm:p-6 space-y-4 shadow-[0_24px_50px_-34px_rgba(40,28,16,0.35)]">
            <h3 className="font-display text-base font-semibold text-[#16161d]">
              Today&apos;s Live Timing Watchlist ({vehicles.length})
            </h3>
            {vehicles.length === 0 ? (
              <p className="text-sm text-[#6e6e7a] py-6 text-center">
                No active trucks scheduled today.
              </p>
            ) : (
              <div className="divide-y divide-[#16161d]/[0.07]">
                {vehicles.map((v) => {
                  const startMs = v.slotStart ? new Date(v.slotStart).getTime() : nowMs;
                  const endMs = v.slotEnd ? new Date(v.slotEnd).getTime() : nowMs;
                  let timingText = 'On schedule';
                  let timingCls = 'bg-[#ECFDF5] text-[#15803d]';
                  if (v.status === 'CHECKED_IN') {
                    const leftMin = Math.round((endMs - nowMs) / 60000);
                    timingText =
                      leftMin < 0
                        ? `Overstay +${Math.abs(leftMin)}m`
                        : `${leftMin}m left in slot`;
                    timingCls =
                      leftMin < 0
                        ? 'bg-[#FEF2F2] text-[#991B1B]'
                        : 'bg-[#ECFDF5] text-[#15803d]';
                  } else if (nowMs > startMs + 15 * 60 * 1000) {
                    const lateMin = Math.round((nowMs - startMs) / 60000);
                    timingText = `Late +${lateMin}m`;
                    timingCls = 'bg-[#FEF2F2] text-[#991B1B]';
                  } else if (nowMs < startMs) {
                    const inMin = Math.max(1, Math.round((startMs - nowMs) / 60000));
                    timingText = `Starts in ${inMin}m`;
                    timingCls = 'bg-[#f5f2ec] text-[#4f4f5c]';
                  } else {
                    timingText = 'Arrival window open';
                    timingCls = 'bg-[#fdf4ec] text-[#8a3f14]';
                  }
                  return (
                    <div
                      key={v._id}
                      className="py-3 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <span className="font-mono text-sm font-bold text-[#16161d]">
                          {v.plateNumber}
                        </span>
                        <p className="text-xs text-[#6e6e7a]">
                          {v.driverName} · {v.bayCode} ·{' '}
                          {formatLocalHourWindow(v.slotStart, v.slotEnd)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2.5 py-1 rounded-full font-mono text-[11px] font-semibold ${timingCls}`}
                        >
                          {timingText}
                        </span>
                        <button
                          type="button"
                          disabled={busyId === v._id}
                          onClick={() =>
                            handleAction(
                              v,
                              v.status === 'APPROVED' ? 'check-in' : 'check-out'
                            )
                          }
                          className={`btn-press px-3.5 py-1.5 rounded-full text-xs font-medium text-white disabled:opacity-50 ${
                            v.status === 'APPROVED'
                              ? 'bg-[#16161d] hover:bg-black'
                              : 'bg-[#16a34a] hover:bg-[#15803d]'
                          }`}
                        >
                          {v.status === 'APPROVED' ? 'Check In' : 'Check Out'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* VIEW 7: SHIFT SUMMARY */}
      {activeNav === 'shift' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white/85 backdrop-blur-md ring-1 ring-white/95 rounded-[24px] p-5 shadow-[0_20px_40px_-30px_rgba(40,28,16,0.3)]">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6e6e7a]">
                Total Shift Traffic
              </span>
              <p className="font-mono text-3xl font-bold text-[#16161d] mt-1 tabular-nums">
                <CountUp to={shiftRoster.length} duration={0.8} trigger="load" />
              </p>
            </div>
            <div className="bg-white/85 backdrop-blur-md ring-1 ring-white/95 rounded-[24px] p-5 shadow-[0_20px_40px_-30px_rgba(40,28,16,0.3)]">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6e6e7a]">
                Awaiting Arrival
              </span>
              <p className="font-mono text-3xl font-bold text-[#8a3f14] mt-1 tabular-nums">
                <CountUp to={arrivingCount} duration={0.8} trigger="load" />
              </p>
            </div>
            <div className="bg-white/85 backdrop-blur-md ring-1 ring-white/95 rounded-[24px] p-5 shadow-[0_20px_40px_-30px_rgba(40,28,16,0.3)]">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6e6e7a]">
                Currently at Dock
              </span>
              <p className="font-mono text-3xl font-bold text-[#16a34a] mt-1 tabular-nums">
                <CountUp to={atDockCount} duration={0.8} trigger="load" />
              </p>
            </div>
            <div className="bg-white/85 backdrop-blur-md ring-1 ring-white/95 rounded-[24px] p-5 shadow-[0_20px_40px_-30px_rgba(40,28,16,0.3)]">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6e6e7a]">
                Completed Today
              </span>
              <p className="font-mono text-3xl font-bold text-[#16161d] mt-1 tabular-nums">
                <CountUp to={completedCount} duration={0.8} trigger="load" />
              </p>
            </div>
          </div>

          <section className="bg-white/85 backdrop-blur-md ring-1 ring-white/95 rounded-[28px] overflow-hidden shadow-[0_24px_50px_-34px_rgba(40,28,16,0.35)]">
            <div className="px-5 py-4 border-b border-[#16161d]/[0.07] flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-semibold text-[#16161d]">
                Shift Handover Roster ({shiftRoster.length})
              </h3>
              <span className="text-xs text-[#6e6e7a]">
                Active + Completed trucks for today
              </span>
            </div>
            {shiftRoster.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#6e6e7a]">
                No vehicles recorded for today&apos;s shift yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="bg-[#f5f2ec]/70 border-b border-[#16161d]/[0.08]">
                      <th className="px-4 py-3 text-[11px] font-semibold text-[#5c5c66] uppercase tracking-wider border-r border-[#16161d]/[0.06]">
                        Plate
                      </th>
                      <th className="px-4 py-3 text-[11px] font-semibold text-[#5c5c66] uppercase tracking-wider border-r border-[#16161d]/[0.06]">
                        Driver
                      </th>
                      <th className="px-4 py-3 text-[11px] font-semibold text-[#5c5c66] uppercase tracking-wider border-r border-[#16161d]/[0.06]">
                        Bay
                      </th>
                      <th className="px-4 py-3 text-[11px] font-semibold text-[#5c5c66] uppercase tracking-wider border-r border-[#16161d]/[0.06]">
                        Gate Pass
                      </th>
                      <th className="px-4 py-3 text-[11px] font-semibold text-[#5c5c66] uppercase tracking-wider">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#16161d]/[0.07]">
                    {shiftRoster.map((v) => (
                      <tr key={v._id} className="even:bg-[#f5f2ec]/25">
                        <td className="px-4 py-3 font-mono text-xs font-bold text-[#16161d] border-r border-[#16161d]/[0.06]">
                          {v.plateNumber}
                        </td>
                        <td className="px-4 py-3 text-xs text-[#2a2a33] border-r border-[#16161d]/[0.06]">
                          {v.driverName}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-[#2a2a33] border-r border-[#16161d]/[0.06]">
                          {v.bayCode}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs font-bold text-[#8a3f14] border-r border-[#16161d]/[0.06]">
                          {v.gatePassCode || '—'}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={v.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
      {/* Walk-In Unscheduled Truck Modal */}
      {showWalkIn && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#16161d]/50 backdrop-blur-[2px] flex items-center justify-center p-4 animate-fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowWalkIn(false);
          }}
        >
          <div className="bg-white/95 backdrop-blur-xl rounded-[28px] ring-1 ring-white max-w-sm w-full p-6 shadow-2xl animate-modal-enter space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-bold text-[#16161d]">
                  Walk-In Truck Entry
                </h3>
                <p className="text-xs text-[#4f4f5c]">
                  Assigns an open bay for this hour &amp; checks in immediately
                </p>
              </div>
              <button type="button" onClick={() => setShowWalkIn(false)}>
                <X className="w-5 h-5 text-[#64748B]" />
              </button>
            </div>
            <form onSubmit={handleWalkInSubmit} className="space-y-3">
              <input
                required
                placeholder="Truck Plate (e.g. MH-14-AB-1234)"
                value={walkInForm.plateNumber}
                onChange={(e) =>
                  setWalkInForm({
                    ...walkInForm,
                    plateNumber: e.target.value.toUpperCase(),
                  })
                }
                className="w-full min-h-11 rounded-[14px] border border-[#16161d]/10 bg-white px-3.5 py-2 font-mono text-sm uppercase"
              />
              <input
                required
                placeholder="Driver Name"
                value={walkInForm.driverName}
                onChange={(e) =>
                  setWalkInForm({ ...walkInForm, driverName: e.target.value })
                }
                className="w-full min-h-11 rounded-[14px] border border-[#16161d]/10 bg-white px-3.5 py-2 text-sm"
              />
              <select
                value={walkInForm.dockType}
                onChange={(e) =>
                  setWalkInForm({ ...walkInForm, dockType: e.target.value })
                }
                className="w-full min-h-11 rounded-[14px] border border-[#16161d]/10 bg-white px-3.5 py-2 text-sm"
              >
                <option value="STANDARD">Standard Truck</option>
                <option value="REFRIGERATED">Cold / Reefer</option>
                <option value="FLATBED">Flatbed / Trailer</option>
                <option value="HAZMAT">Hazmat Tanker</option>
              </select>
              <button
                type="submit"
                disabled={walkInSubmitting}
                className="btn-press w-full min-h-11 py-2.5 rounded-full bg-[#16161d] hover:bg-black text-white text-xs font-medium shadow-sm disabled:opacity-50"
              >
                {walkInSubmitting
                  ? 'Assigning Bay...'
                  : 'Assign Open Bay & Let In'}
              </button>
            </form>
          </div>
        </div>
      )}
    </AppShellLayout>
  );
}
