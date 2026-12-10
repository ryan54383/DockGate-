import { useEffect, useMemo, useState } from 'react';
import {
  LogIn,
  LogOut as ExitIcon,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import AppShellLayout from '../components/AppShellLayout.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import WarehouseMap from '../components/WarehouseMap.jsx';
import { api } from '../lib/api.js';
import {
  formatLocalDateTime,
  formatLocalHourWindow,
  normalizePlate,
} from '../lib/format.js';

export default function GuardDashboard() {
  const [vehicles, setVehicles] = useState([]);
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
      const [res, trkRes] = await Promise.all([
        api.getGuardQueue(''),
        api.getInboundTracking(),
      ]);
      setVehicles(res.vehicles);
      if (trkRes) setTrackingData(trkRes);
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

  const arrivingCount = vehicles.filter((v) => v.status === 'APPROVED').length;
  const atDockCount = vehicles.filter((v) => v.status === 'CHECKED_IN').length;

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
      navItems={[{ id: 'checkin', label: 'Gate Check-In', icon: QrCode }]}
      activeNav="checkin"
      onSelectNav={() => {}}
      pageTitle="Main Gate Check-In"
      pageSubtitle="Verify 4-digit Gate Pass or truck plate · Today's approved vehicles only"
      hideSearchBar
      headerActions={
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowWalkIn(true)}
            className="btn-press min-h-10 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#16161d] hover:bg-black text-white text-xs font-medium shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Walk-In Truck
          </button>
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

      {/* 2-Column Split: Left Stacked PIN + Scheduled Cards | Right Vertical Map */}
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
