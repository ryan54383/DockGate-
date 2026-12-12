import { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Calendar,
  CalendarClock,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileText,
  History,
  MapPin,
  MessageCircle,
  Plus,
  RefreshCw,
  Trash2,
  Truck,
  Users,
  X,
} from 'lucide-react';
import AppShellLayout from '../components/AppShellLayout.jsx';
import SearchableSelect from '../components/SearchableSelect.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import WarehouseMap from '../components/WarehouseMap.jsx';
import GlareHover from '../components/reactbits/GlareHover/GlareHover.jsx';
import Magnet from '../components/reactbits/Magnet/Magnet.jsx';
import SpotlightCard from '../components/reactbits/SpotlightCard/SpotlightCard.jsx';
import { api } from '../lib/api.js';
import {
  formatLocalDate,
  formatLocalHourWindow,
  todayUtcDateStr,
} from '../lib/format.js';

function addDaysUtc(dateStr, days) {
  const d = new Date(`${dateStr}T00:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const TRUCK_TYPES = [
  { dockType: 'STANDARD', vehicleType: '20ft Container', label: 'Standard' },
  { dockType: 'REFRIGERATED', vehicleType: 'Cold / Reefer Truck', label: 'Cold / Reefer' },
  { dockType: 'FLATBED', vehicleType: 'Flatbed / Trailer', label: 'Flatbed' },
  { dockType: 'HAZMAT', vehicleType: 'Hazmat Tanker', label: 'Hazmat' },
];

const DISPATCH_FLEET = [
  {
    id: 'fleet-1',
    dockType: 'STANDARD',
    vehicleType: '20ft Container',
    label: 'Standard 20ft',
    plateNumber: 'KA-01-HG-4421',
    image: '/img/dockgate/standard.jpg',
    accent: 'from-amber-500/20 to-orange-500/10',
    drivers: [
      { name: 'Rajesh Kumar', phone: '+91-9876543210' },
      { name: 'Suresh Patil', phone: '+91-9823011402' },
    ],
  },
  {
    id: 'fleet-2',
    dockType: 'REFRIGERATED',
    vehicleType: 'Cold / Reefer Truck',
    label: 'Cold / Reefer',
    plateNumber: 'MH-12-TR-9088',
    image: '/img/dockgate/reefer.jpg',
    accent: 'from-sky-500/20 to-cyan-500/10',
    drivers: [
      { name: 'Vikram Singh', phone: '+91-9811122233' },
      { name: 'Ramesh Yadav', phone: '+91-9811450291' },
    ],
  },
  {
    id: 'fleet-3',
    dockType: 'FLATBED',
    vehicleType: 'Flatbed / Trailer',
    label: 'Flatbed Trailer',
    plateNumber: 'TN-09-FL-3310',
    image: '/img/dockgate/flatbed.jpg',
    accent: 'from-emerald-500/20 to-teal-500/10',
    drivers: [
      { name: 'Arjun Patel', phone: '+91-9822011223' },
      { name: 'Manoj Tiwari', phone: '+91-9871223344' },
    ],
  },
  {
    id: 'fleet-4',
    dockType: 'HAZMAT',
    vehicleType: 'Hazmat Tanker',
    label: 'Hazmat Tanker',
    plateNumber: 'GJ-03-HZ-7740',
    image: '/img/dockgate/hazmat.jpg',
    accent: 'from-rose-500/20 to-amber-500/10',
    drivers: [
      { name: 'Deepak Verma', phone: '+91-9845099812' },
      { name: 'Kiran Deshmukh', phone: '+91-9867123490' },
    ],
  },
];

export default function SupplierDashboard() {
  const [activeNav, setActiveNav] = useState('book');
  const [search, setSearch] = useState('');
  const [warehouses, setWarehouses] = useState([]);
  const [warehouseId, setWarehouseId] = useState('');
  const [date, setDate] = useState(todayUtcDateStr());
  const [slotGrid, setSlotGrid] = useState(null);
  const [selectedHourIso, setSelectedHourIso] = useState('');
  const [selectedDockType, setSelectedDockType] = useState('STANDARD');
  const [selectedBayId, setSelectedBayId] = useState('');
  const [selectedFleetId, setSelectedFleetId] = useState('fleet-1');
  const [bookings, setBookings] = useState([]);
  const [savedTrucks, setSavedTrucks] = useState([]);
  const [openChallans, setOpenChallans] = useState([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [copiedId, setCopiedId] = useState(null);
  const [trackingData, setTrackingData] = useState({ warehouse: null, trucks: [] });
  const [lastCreated, setLastCreated] = useState(null);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    plateNumber: '',
    driverName: '',
    driverPhone: '',
    vehicleType: '20ft Container',
    poNumber: '',
  });

  const [newTruck, setNewTruck] = useState({
    plateNumber: '',
    driverName: '',
    driverPhone: '',
    vehicleType: '20ft Container',
  });
  const [savingTruck, setSavingTruck] = useState(false);
  const [showAddTruckModal, setShowAddTruckModal] = useState(false);
  const [fleetSearch, setFleetSearch] = useState('');
  const [removedFleetIds, setRemovedFleetIds] = useState([]);

  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState({
    plateNumber: '',
    driverName: '',
    driverPhone: '',
    vehicleType: '20ft Container',
  });
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [rescheduleDate, setRescheduleDate] = useState(todayUtcDateStr());
  const [rescheduleGrid, setRescheduleGrid] = useState(null);
  const [rescheduleSlotIso, setRescheduleSlotIso] = useState('');
  const [loadingReschedule, setLoadingReschedule] = useState(false);

  const todayStr = todayUtcDateStr();
  const tomorrowStr = addDaysUtc(todayStr, 1);

  useEffect(() => {
    api
      .getWarehouses()
      .then((res) => {
        setWarehouses(res.warehouses);
        if (res.warehouses.length > 0) {
          setWarehouseId(res.warehouses[0]._id);
        }
      })
      .catch((err) => setError(err.message));
    loadTrucksAndChallans();
  }, []);

  useEffect(() => {
    if (warehouseId && date) {
      loadSlots();
      const timer = setInterval(loadSlots, 30000);
      return () => clearInterval(timer);
    }
  }, [warehouseId, date]);

  useEffect(() => {
    loadBookings(page, search);
    const timer = setInterval(() => loadBookings(page, search), 30000);
    return () => clearInterval(timer);
  }, [page, search]);

  useEffect(() => {
    if (!editTarget && !rescheduleTarget && !showAddTruckModal) return;
    function onKey(e) {
      if (e.key === 'Escape') {
        setEditTarget(null);
        setRescheduleTarget(null);
        setShowAddTruckModal(false);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [editTarget, rescheduleTarget, showAddTruckModal]);

  async function loadSlots() {
    setLoadingSlots(true);
    setError('');
    try {
      const res = await api.getSlots(warehouseId, date);
      setSlotGrid(res);
      const firstBay = res.bays?.[0];
      if (firstBay?.slots?.length > 0) {
        const now = Date.now();
        const upcoming = firstBay.slots.filter(
          (s) => new Date(s.slotStart).getTime() >= now - 3600000
        );
        const list = upcoming.length > 0 ? upcoming : firstBay.slots;
        setSelectedHourIso(list[0].slotStart);
      } else {
        setSelectedHourIso('');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingSlots(false);
    }
  }

  async function loadTrucksAndChallans() {
    try {
      const [tRes, cRes] = await Promise.all([
        api.getTrucks(),
        api.getOpenChallans(),
      ]);
      setSavedTrucks(tRes.trucks || []);
      setOpenChallans(cRes.challans || []);
    } catch (err) {
      setError(err.message);
    }
  }

  async function loadBookings(targetPage = page, targetSearch = search) {
    try {
      const [res, trkRes] = await Promise.all([
        api.getBookings({
          page: targetPage,
          limit: 15,
          search: targetSearch,
        }),
        api.getInboundTracking(),
      ]);
      setBookings(res.bookings);
      if (res.pagination) setPagination(res.pagination);
      if (trkRes) setTrackingData(trkRes);
    } catch (err) {
      setError(err.message);
    }
  }

  function buildPassText(b) {
    const passUrl = b.driverToken
      ? `${window.location.origin}/pass/${b.driverToken}`
      : '';
    return `DockGate Pass | PIN: ${b.gatePassCode || '—'} | Bay: ${
      b.bayId?.bayCode || '—'
    } | Time: ${formatLocalDate(b.slotStart)} ${formatLocalHourWindow(
      b.slotStart,
      b.slotEnd
    )} | Plate: ${b.plateNumber}${passUrl ? ` | Driver Link: ${passUrl}` : ''}`;
  }

  function getWhatsAppUrl(b) {
    return `https://wa.me/?text=${encodeURIComponent(buildPassText(b))}`;
  }

  function handleCopyPass(b) {
    navigator.clipboard?.writeText(buildPassText(b));
    setCopiedId(b._id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  // Open counts per hour filtered by selectedDockType
  const timeSlots = useMemo(() => {
    if (!slotGrid?.bays?.length) return [];
    const now = Date.now();
    const matchingBays = slotGrid.bays.filter(
      ({ bay }) => bay.dockType === selectedDockType && bay.status === 'ACTIVE'
    );
    const activeFallback = slotGrid.bays.filter(
      ({ bay }) => bay.status === 'ACTIVE'
    );
    const sourceBays = matchingBays.length > 0 ? matchingBays : activeFallback;

    let list = slotGrid.bays[0].slots.map((s) => {
      const openCount = sourceBays.filter(({ slots }) => {
        const match = slots.find((x) => x.slotStart === s.slotStart);
        return match?.status === 'AVAILABLE';
      }).length;
      const startLabel = new Date(s.slotStart).toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit',
      });
      return {
        slotStart: s.slotStart,
        slotEnd: s.slotEnd,
        openCount,
        startLabel,
        fullWindow: formatLocalHourWindow(s.slotStart, s.slotEnd),
      };
    });
    if (date === todayStr) {
      const upcoming = list.filter(
        (h) => new Date(h.slotStart).getTime() >= now - 3600000
      );
      if (upcoming.length > 0) list = upcoming;
    }
    return list;
  }, [slotGrid, selectedDockType, date, todayStr]);

  const dockOptions = useMemo(() => {
    if (!slotGrid?.bays?.length || !selectedHourIso) {
      return TRUCK_TYPES.map((c) => ({ ...c, openCount: null }));
    }
    return TRUCK_TYPES.map((card) => {
      const openCount = slotGrid.bays.filter(({ bay, slots }) => {
        if (bay.dockType !== card.dockType || bay.status !== 'ACTIVE') return false;
        const match = slots.find((s) => s.slotStart === selectedHourIso);
        return match?.status === 'AVAILABLE';
      }).length;
      return { ...card, openCount };
    });
  }, [slotGrid, selectedHourIso]);

  const truckDropdownOptions = useMemo(
    () =>
      savedTrucks.map((t) => ({
        key: t._id,
        label: t.plateNumber,
        sublabel: t.driverName,
        searchText: `${t.plateNumber} ${t.driverName}`,
        truck: t,
      })),
    [savedTrucks]
  );

  const challanDropdownOptions = useMemo(
    () =>
      openChallans.map((c) => ({
        key: c.poNumber,
        label: c.poNumber,
        sublabel: c.label.split('·')[1]?.trim() || 'Open',
        searchText: c.label,
        poNumber: c.poNumber,
      })),
    [openChallans]
  );

  // Active trips per driver (locked until driver returns / checks out)
  const activeDriverNames = useMemo(() => {
    const set = new Set();
    for (const b of bookings) {
      if (['REQUESTED', 'APPROVED', 'CHECKED_IN'].includes(b.status)) {
        if (b.driverName) set.add(b.driverName.trim().toLowerCase());
      }
    }
    return set;
  }, [bookings]);

  const fleetCards = useMemo(
    () =>
      DISPATCH_FLEET.map((truck) => {
        const driversWithStatus = truck.drivers.map((d, idx) => ({
          ...d,
          slotNum: idx + 1,
          onTrip: activeDriverNames.has(d.name.trim().toLowerCase()),
        }));
        const nextDriver = driversWithStatus.find((d) => !d.onTrip) || null;
        const availableCount = driversWithStatus.filter((d) => !d.onTrip).length;
        return {
          ...truck,
          driversWithStatus,
          nextDriver,
          availableCount,
        };
      }),
    [activeDriverNames]
  );

  const selectedFleet =
    fleetCards.find((f) => f.id === selectedFleetId) || fleetCards[0];

  async function handleCreateBooking(e) {
    e.preventDefault();
    if (!selectedHourIso || !selectedFleet?.nextDriver) return;
    setSubmitting(true);
    setError('');
    setLastCreated(null);
    try {
      const driver = selectedFleet.nextDriver;
      const res = await api.createBooking({
        warehouseId,
        ...(selectedBayId ? { bayId: selectedBayId } : { dockType: selectedFleet.dockType }),
        slotStart: selectedHourIso,
        plateNumber: selectedFleet.plateNumber,
        driverName: driver.name,
        driverPhone: driver.phone,
        vehicleType: selectedFleet.vehicleType,
        poNumber: form.poNumber || '',
      });
      setLastCreated(res.booking || null);
      setSelectedBayId('');
      setForm({
        plateNumber: '',
        driverName: '',
        driverPhone: '',
        vehicleType: '20ft Container',
        poNumber: '',
      });
      setPage(1);
      await Promise.all([
        loadSlots(),
        loadBookings(1, search),
        loadTrucksAndChallans(),
      ]);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  function openEditModal(b) {
    setEditTarget(b);
    setEditForm({
      plateNumber: b.plateNumber || '',
      driverName: b.driverName || '',
      driverPhone: b.driverPhone || '',
      vehicleType: b.vehicleType || '20ft Container',
    });
  }

  async function handleUpdateVehicle(e) {
    e.preventDefault();
    if (!editTarget) return;
    setSubmitting(true);
    setError('');
    try {
      await api.updateBookingVehicle(editTarget._id, editForm);
      setEditTarget(null);
      await loadBookings(page, search);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function loadRescheduleSlots(whId, targetDate, dockType) {
    setLoadingReschedule(true);
    try {
      const res = await api.getSlots(whId, targetDate);
      setRescheduleGrid(res);
      const matching = res.bays?.filter(({ bay }) => bay.dockType === dockType);
      const source = matching?.length > 0 ? matching : res.bays || [];
      const firstOpen = res.bays?.[0]?.slots?.find((s) =>
        source.some(({ slots }) =>
          slots.some((x) => x.slotStart === s.slotStart && x.status === 'AVAILABLE')
        )
      );
      setRescheduleSlotIso(firstOpen?.slotStart || '');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingReschedule(false);
    }
  }

  function openRescheduleModal(b) {
    const whId = b.warehouseId?._id || warehouseId || warehouses[0]?._id;
    const dockType = b.bayId?.dockType || 'STANDARD';
    setRescheduleTarget(b);
    setRescheduleDate(todayStr);
    loadRescheduleSlots(whId, todayStr, dockType);
  }

  async function handleRescheduleSubmit(e) {
    e.preventDefault();
    if (!rescheduleTarget || !rescheduleSlotIso) return;
    setSubmitting(true);
    setError('');
    try {
      await api.rescheduleBooking(rescheduleTarget._id, rescheduleSlotIso);
      setRescheduleTarget(null);
      await Promise.all([loadSlots(), loadBookings(page, search)]);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  const rescheduleOptions = useMemo(() => {
    if (!rescheduleGrid?.bays?.length || !rescheduleTarget) return [];
    const dockType = rescheduleTarget.bayId?.dockType || 'STANDARD';
    const matching = rescheduleGrid.bays.filter(
      ({ bay }) => bay.dockType === dockType
    );
    const source = matching.length > 0 ? matching : rescheduleGrid.bays;
    return rescheduleGrid.bays[0].slots.map((s) => {
      const openCount = source.filter(({ slots }) =>
        slots.some((x) => x.slotStart === s.slotStart && x.status === 'AVAILABLE')
      ).length;
      const startLabel = new Date(s.slotStart).toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit',
      });
      return { slotStart: s.slotStart, startLabel, openCount };
    });
  }, [rescheduleGrid, rescheduleTarget]);

  async function handleCancelBooking(id) {
    setBusyId(id);
    setError('');
    try {
      await api.cancelBooking(id);
      await Promise.all([
        loadSlots(),
        loadBookings(page, search),
        loadTrucksAndChallans(),
      ]);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleAddTruck(e) {
    e.preventDefault();
    setSavingTruck(true);
    setError('');
    try {
      await api.saveTruck(newTruck);
      setNewTruck({
        plateNumber: '',
        driverName: '',
        driverPhone: '',
        vehicleType: '20ft Container',
      });
      setShowAddTruckModal(false);
      await loadTrucksAndChallans();
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingTruck(false);
    }
  }

  async function handleDeleteTruck(id) {
    setBusyId(id);
    setError('');
    try {
      await api.deleteTruck(id);
      await loadTrucksAndChallans();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  const activeDeliveries = bookings.filter((b) =>
    ['APPROVED', 'CHECKED_IN'].includes(b.status)
  );
  const pastDeliveries = bookings.filter((b) =>
    ['COMPLETED', 'CANCELLED', 'REJECTED', 'NO_SHOW'].includes(b.status)
  );

  function handleExportHistoryCsv() {
    const header = ['Date', 'Window', 'Plate', 'Driver', 'Bay', 'PO #', 'Status'];
    const rows = pastDeliveries.map((b) => [
      formatLocalDate(b.slotStart),
      formatLocalHourWindow(b.slotStart, b.slotEnd),
      b.plateNumber,
      b.driverName,
      b.bayId?.bayCode || '',
      b.poNumber || '',
      b.status,
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dockgate-deliveries-${todayUtcDateStr()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const activeDeliveriesCount = activeDeliveries.length;

  const navItems = [
    { id: 'book', label: 'Book Appointment', icon: Calendar },
    {
      id: 'deliveries',
      label: 'My Appointments',
      icon: Truck,
      badge: activeDeliveriesCount,
    },
    { id: 'tracking', label: 'Live Tracking', icon: MapPin },
    { id: 'fleet', label: 'Saved Fleet', icon: Users },
    { id: 'history', label: 'Delivery History', icon: History },
    { id: 'warehouses', label: 'Warehouses', icon: Building2 },
  ];

  const currentWarehouse =
    warehouses.find((w) => w._id === warehouseId) ||
    trackingData.warehouse ||
    warehouses[0];

  const warehouseSelector =
    warehouses.length > 0 ? (
      <div className="w-full flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/85 ring-1 ring-[#16161d]/[0.08]">
        <Building2 className="w-3.5 h-3.5 text-[#8a3f14] shrink-0" />
        <select
          aria-label="Select destination warehouse"
          value={warehouseId}
          onChange={(e) => setWarehouseId(e.target.value)}
          className="flex-1 min-w-0 bg-transparent text-xs font-semibold text-[#16161d] focus:outline-none pr-1 truncate"
        >
          {warehouses.map((w) => (
            <option key={w._id} value={w._id}>
              {w.name}
            </option>
          ))}
        </select>
      </div>
    ) : null;

  return (
    <AppShellLayout
      navItems={navItems}
      activeNav={activeNav}
      onSelectNav={setActiveNav}
      pageTitle={
        activeNav === 'book'
          ? 'Schedule a Dock Appointment'
          : activeNav === 'deliveries'
          ? 'My Appointments'
          : activeNav === 'tracking'
          ? 'Live Fleet Tracking'
          : activeNav === 'history'
          ? 'Delivery History'
          : activeNav === 'warehouses'
          ? 'Connected Warehouses'
          : 'Saved Fleet'
      }
      pageSubtitle={
        currentWarehouse
          ? `${currentWarehouse.name} · ${currentWarehouse.address}`
          : 'Select a warehouse and open 1-hour slot'
      }
      searchValue={search}
      onSearchChange={
        activeNav === 'deliveries'
          ? (v) => {
              setSearch(v);
              setPage(1);
            }
          : null
      }
      searchPlaceholder="Search plate, Gate PIN, or Order #..."
      hideSearchBar={activeNav !== 'deliveries'}
      headerActions={
        activeNav === 'fleet' ? (
          <button
            type="button"
            onClick={() => setShowAddTruckModal(true)}
            className="btn-press min-h-10 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#16161d] hover:bg-black text-white text-xs font-medium shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Truck
          </button>
        ) : null
      }
    >
      {error && (
        <div
          role="alert"
          className="animate-banner-enter rounded-[8px] bg-[#FEF2F2] border border-[#FECACA] px-4 py-3 text-xs font-medium text-[#991B1B] flex items-center justify-between gap-2"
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

      {/* VIEW 1: 3-STEP STRAIGHTFORWARD DISPATCH (TRUCK | MAP -> FULL-WIDTH TIME & BAY -> CONFIRM) */}
      {activeNav === 'book' && (
        <form onSubmit={handleCreateBooking} className="space-y-5">
          {/* Top Row: Left 7 cols (Trucks) | Right 5 cols (Pass + Live Map) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
            {/* Left 7 cols: 1. Select Truck (4 Bright Cards) */}
            <section className="lg:col-span-7 min-w-0 bg-white/85 backdrop-blur-md ring-1 ring-white/95 rounded-[28px] p-4 sm:p-6 shadow-[0_24px_50px_-34px_rgba(40,28,16,0.35)]">
              {/* Step 1: 4 Bright Truck Cards (2 Drivers each, auto-selected) */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                    1. Select Truck (Auto-Assigns Driver 1 or 2)
                  </span>
                  <button
                    type="button"
                    onClick={loadSlots}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#8a3f14] hover:underline"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${loadingSlots ? 'animate-spin' : ''}`}
                    />
                    Refresh
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {fleetCards.map((truck) => {
                    const selected = selectedFleetId === truck.id;
                    const busyAll = truck.availableCount === 0;
                    return (
                      <button
                        key={truck.id}
                        type="button"
                        disabled={busyAll}
                        onClick={() => {
                          setSelectedFleetId(truck.id);
                          setSelectedDockType(truck.dockType);
                          setSelectedBayId('');
                        }}
                        className={`card-interactive btn-press h-full flex flex-col justify-between rounded-[20px] overflow-hidden border text-left transition-all disabled:opacity-55 disabled:cursor-not-allowed ${
                          selected
                            ? 'border-[#16161d] ring-2 ring-[#16161d]/20 bg-white shadow-md'
                            : 'border-[#16161d]/[0.08] bg-[#f5f2ec]/70 hover:bg-white'
                        }`}
                      >
                        <GlareHover
                          width="100%"
                          height="148px"
                          borderRadius="0px"
                          glareColor="#ffffff"
                          glareOpacity={0.28}
                          glareAngle={-35}
                          glareSize={36}
                          transitionDuration={600}
                          className="relative w-full h-[148px] overflow-hidden bg-[#eae6de] border-0 shrink-0"
                        >
                          <img
                            src={truck.image}
                            alt={truck.label}
                            className="w-full h-[148px] object-cover object-center block"
                          />
                        </GlareHover>
                        <div className="p-3.5 space-y-2.5 flex-1 flex flex-col justify-between">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-[#16161d] truncate">
                                {truck.label}
                              </div>
                              <div className="font-mono text-[11px] font-semibold text-[#6e6e7a] truncate">
                                {truck.plateNumber}
                              </div>
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                                busyAll
                                  ? 'bg-[#FEF2F2] text-[#991B1B]'
                                  : 'bg-[#ECFDF5] text-[#15803d]'
                              }`}
                            >
                              {truck.availableCount}/2 ready
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-[#6e6e7a] font-medium">
                              {busyAll ? 'Status' : 'Next Driver'}
                            </span>
                            <span className="font-semibold text-[#16161d] truncate">
                              {truck.nextDriver
                                ? `Driver ${truck.nextDriver.slotNum}: ${truck.nextDriver.name}`
                                : 'Both Drivers On Trip'}
                            </span>
                          </div>
                          <div className="flex gap-1.5">
                            {truck.driversWithStatus.map((d) => (
                              <span
                                key={d.name}
                                className={`flex-1 text-center py-0.5 rounded-full text-[10px] font-semibold ${
                                  d.onTrip
                                    ? 'bg-[#FEF2F2] text-[#991B1B]'
                                    : truck.nextDriver?.name === d.name
                                    ? 'bg-[#16161d] text-white'
                                    : 'bg-[#f5f2ec] text-[#4f4f5c]'
                                }`}
                              >
                                {d.onTrip ? `D${d.slotNum} On Trip` : `D${d.slotNum} Ready`}
                              </span>
                            ))}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Right 5 cols: Instant Pass Card (when booked) + Real Leaflet Map */}
            <div className="lg:col-span-5 min-w-0 space-y-5">
              {lastCreated && (
                <div className="animate-banner-enter rounded-[28px] bg-[#16161d] text-white p-5 sm:p-6 space-y-4 shadow-[0_30px_60px_-28px_rgba(22,22,29,0.6)]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#A7F3D0]">
                      <CheckCircle2 className="w-4 h-4" />
                      Appointment Confirmed
                    </span>
                    <span className="font-mono text-xs font-bold bg-white/15 px-2.5 py-0.5 rounded-full">
                      {lastCreated.bayId?.bayCode || 'Assigned Bay'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-baseline justify-between gap-3">
                    <div>
                      <span className="block text-[10px] font-mono uppercase text-[#BFDBFE]">
                        4-Digit Gate Pass
                      </span>
                      <span className="font-mono text-3xl sm:text-4xl font-bold tracking-widest">
                        {lastCreated.gatePassCode}
                      </span>
                    </div>
                    <div className="sm:text-right text-xs text-[#E2E8F0] min-w-0">
                      <p className="font-mono font-bold truncate">
                        {lastCreated.plateNumber}
                      </p>
                      <p className="truncate">{lastCreated.driverName}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-white/15">
                    <button
                      type="button"
                      onClick={() => handleCopyPass(lastCreated)}
                      className="btn-press flex-1 min-w-[100px] py-2 px-3 rounded-full bg-white text-[#16161d] text-xs font-bold inline-flex items-center justify-center gap-1.5"
                    >
                      {copiedId === lastCreated._id ? (
                        <Check className="w-3.5 h-3.5 text-[#16a34a]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      {copiedId === lastCreated._id ? 'Copied!' : 'Copy Pass'}
                    </button>
                    <a
                      href={getWhatsAppUrl(lastCreated)}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-press flex-1 min-w-[110px] py-2 px-3 rounded-full bg-[#16a34a] hover:bg-[#15803d] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      WhatsApp
                    </a>
                    {lastCreated.driverToken && (
                      <a
                        href={`/pass/${lastCreated.driverToken}`}
                        target="_blank"
                        rel="noreferrer"
                        className="btn-press flex-1 min-w-[100px] py-2 px-3 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Driver Link
                      </a>
                    )}
                  </div>
                </div>
              )}

              <WarehouseMap
                warehouse={currentWarehouse}
                trucks={trackingData.trucks}
                title={currentWarehouse?.name || 'Facility Map'}
                heightClass="h-60 sm:h-72 lg:h-[340px]"
                compact
              />
            </div>
          </div>

          {/* Bottom Full-Width Horizontal Card: Step 2 (Select Time + Live Bay Status) & Step 3 (Confirm) */}
          <section className="w-full min-w-0 bg-white/85 backdrop-blur-md ring-1 ring-white/95 rounded-[28px] p-4 sm:p-6 space-y-5 shadow-[0_24px_50px_-34px_rgba(40,28,16,0.35)]">
            {/* Step 2: Pick Date & Time */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                  2. Select Time (Bay Auto-Assigned)
                </span>
                <div className="inline-flex p-1 rounded-full bg-[#16161d]/[0.05]">
                  <button
                    type="button"
                    onClick={() => setDate(todayStr)}
                    className={`btn-press px-3.5 py-1 rounded-full text-xs font-semibold ${
                      date === todayStr
                        ? 'bg-white text-[#16161d] shadow-xs'
                        : 'text-[#4f4f5c]'
                    }`}
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    onClick={() => setDate(tomorrowStr)}
                    className={`btn-press px-3.5 py-1 rounded-full text-xs font-semibold ${
                      date === tomorrowStr
                        ? 'bg-white text-[#16161d] shadow-xs'
                        : 'text-[#4f4f5c]'
                    }`}
                  >
                    Tomorrow
                  </button>
                </div>
              </div>

              {timeSlots.length === 0 ? (
                <p className="text-xs text-[#64748B] py-4">
                  No open slots for this date.
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 xl:grid-cols-7 gap-2.5">
                  {timeSlots.map((slot) => {
                    const active = selectedHourIso === slot.slotStart;
                    const full = slot.openCount === 0;
                    return (
                      <button
                        key={slot.slotStart}
                        type="button"
                        disabled={full}
                        onClick={() => setSelectedHourIso(slot.slotStart)}
                        className={`btn-press p-2.5 rounded-[14px] border text-left transition-all disabled:opacity-40 disabled:cursor-not-allowed ${
                          active
                            ? 'bg-[#16161d] border-[#16161d] text-white shadow-sm'
                            : full
                            ? 'bg-[#f5f2ec]/60 border-[#16161d]/[0.06] text-[#8b8b97]'
                            : 'bg-white/90 border-[#16161d]/[0.08] text-[#16161d] hover:border-[#8a3f14]/50 hover:bg-white'
                        }`}
                      >
                        <div className="font-mono text-xs font-bold tabular-nums">
                          {slot.startLabel}
                        </div>
                        <div
                          className={`text-[10px] font-semibold mt-0.5 ${
                            active
                              ? 'text-[#f7dcb8]'
                              : full
                              ? 'text-[#8b8b97]'
                              : 'text-[#16a34a]'
                          }`}
                        >
                          {full ? 'Full' : `${slot.openCount} open`}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Live Bay Status for Selected Slot */}
              {slotGrid?.bays?.length > 0 && selectedHourIso && (
                <div className="pt-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6e6e7a]">
                      Live Bay Status (Selected Slot)
                    </span>
                    {selectedBayId && (
                      <button
                        type="button"
                        onClick={() => setSelectedBayId('')}
                        className="text-[11px] font-semibold text-[#8a3f14] hover:underline"
                      >
                        Reset to Auto-assign
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
                    {slotGrid.bays.map(({ bay, slots }) => {
                      const match = slots.find(
                        (s) => s.slotStart === selectedHourIso
                      );
                      const isClosed =
                        bay.status !== 'ACTIVE' || match?.status === 'CLOSED';
                      const isOccupied =
                        !isClosed && match?.status !== 'AVAILABLE';
                      const isOpen = !isClosed && !isOccupied;
                      const pinned = selectedBayId === bay._id;
                      return (
                        <button
                          key={bay._id}
                          type="button"
                          disabled={!isOpen}
                          onClick={() =>
                            setSelectedBayId(pinned ? '' : bay._id)
                          }
                          className={`rounded-[14px] border p-2.5 text-left transition-all disabled:cursor-not-allowed ${
                            pinned
                              ? 'bg-[#16161d] border-[#16161d] text-white'
                              : isClosed
                              ? 'bg-[#fff7ed] border-[#fed7aa] text-[#9a3412]'
                              : isOccupied
                              ? 'bg-[#f5f2ec]/70 border-[#16161d]/10 text-[#6e6e7a]'
                              : 'bg-white border-[#16161d]/10 text-[#16161d] hover:border-[#16a34a]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-mono text-xs font-bold">
                              {bay.bayCode}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[9px] font-semibold ${
                                pinned
                                  ? 'bg-white/20 text-white'
                                  : isClosed
                                  ? 'bg-[#c2410c] text-white'
                                  : isOccupied
                                  ? 'bg-[#16161d] text-white'
                                  : 'bg-[#16a34a] text-white'
                              }`}
                            >
                              {isClosed
                                ? 'Closed'
                                : isOccupied
                                ? 'Occupied'
                                : 'Open'}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Step 3: Confirm & Auto-Send PIN to Driver */}
            <div className="pt-4 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-[#4f4f5c]">
                {selectedFleet?.nextDriver ? (
                  <>
                    Dispatching{' '}
                    <span className="font-semibold text-[#16161d]">
                      {selectedFleet.nextDriver.name}
                    </span>{' '}
                    ({selectedFleet.plateNumber}) · PIN sent automatically
                  </>
                ) : (
                  <span className="text-[#dc2626] font-semibold">
                    Both drivers for this truck are currently on trip
                  </span>
                )}
              </div>
              <Magnet padding={45} magnetStrength={5} disabled={submitting || !selectedHourIso || !selectedFleet?.nextDriver}>
                <button
                  type="submit"
                  disabled={
                    submitting || !selectedHourIso || !selectedFleet?.nextDriver
                  }
                  className="btn-press w-full sm:w-auto min-h-11 px-6 py-2.5 rounded-full bg-[#16161d] hover:bg-black text-white text-sm font-medium shadow-[0_12px_24px_-12px_rgba(22,22,29,0.5)] disabled:opacity-50"
                >
                  {submitting
                    ? 'Dispatching...'
                    : '3. Confirm & Send PIN to Driver'}
                </button>
              </Magnet>
            </div>
          </section>
        </form>
      )}

      {/* VIEW 2: MY APPOINTMENTS */}
      {activeNav === 'deliveries' && (
        <section className="bg-white/80 backdrop-blur-md ring-1 ring-white/95 rounded-[28px] overflow-hidden shadow-[0_24px_50px_-34px_rgba(40,28,16,0.35)]">
          <div className="px-4 sm:px-6 py-4 border-b border-[#16161d]/[0.07] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-semibold text-[#16161d]">
                Scheduled Appointments
              </h3>
              <p className="text-xs text-[#4f4f5c] mt-0.5">
                Share the 4-digit Gate Pass or Driver Link with your driver
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveNav('book')}
              className="btn-press min-h-10 px-4 py-2 rounded-full bg-[#16161d] hover:bg-black text-white text-xs font-medium inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              New Appointment
            </button>
          </div>

          {bookings.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#64748B]">
              No appointments booked yet.
            </div>
          ) : (
            <>
              {/* Mobile responsive card list */}
              <div className="md:hidden p-4 space-y-3">
                {bookings.map((b) => (
                  <div
                    key={b._id}
                    className="rounded-[20px] bg-[#f5f2ec]/75 ring-1 ring-[#16161d]/[0.06] p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {b.gatePassCode && (
                            <span className="px-2.5 py-0.5 rounded-full bg-[#fdf4ec] border border-[#f0d2bd] text-[#8a3f14] font-mono text-xs font-bold tabular-nums">
                              PIN {b.gatePassCode}
                            </span>
                          )}
                          <StatusBadge status={b.status} />
                        </div>
                        <p className="font-mono text-sm font-bold text-[#16161d] truncate">
                          {b.plateNumber}{' '}
                          <span className="text-[#8b8b97] font-normal">·</span>{' '}
                          {b.bayId?.bayCode || '—'}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-[#16161d]/[0.06]">
                      <div className="min-w-0">
                        <span className="block text-[10px] uppercase tracking-wider text-[#6e6e7a]">
                          Driver &amp; PO
                        </span>
                        <p className="font-medium text-[#16161d] truncate">
                          {b.driverName}
                        </p>
                        <p className="font-mono text-[11px] text-[#4f4f5c] truncate">
                          {b.poNumber || '—'}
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

                    <div className="flex flex-wrap gap-2 pt-2 border-t border-[#16161d]/[0.06]">
                      {b.gatePassCode && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleCopyPass(b)}
                            className="btn-press inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#16161d]/10 bg-white text-xs font-semibold text-[#16161d]"
                          >
                            {copiedId === b._id ? (
                              <Check className="w-3.5 h-3.5 text-[#059669]" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                            {copiedId === b._id ? 'Copied' : 'Copy'}
                          </button>
                          <a
                            href={getWhatsAppUrl(b)}
                            target="_blank"
                            rel="noreferrer"
                            className="btn-press inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#DCFCE7] border border-[#16a34a]/25 text-xs font-semibold text-[#15803d]"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            WhatsApp
                          </a>
                        </>
                      )}
                      {b.driverToken && (
                        <a
                          href={`/pass/${b.driverToken}`}
                          target="_blank"
                          rel="noreferrer"
                          className="btn-press inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#B3D4FF] bg-[#E6F0FF] text-xs font-semibold text-[#0052CC]"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          Pass
                        </a>
                      )}
                      {(b.status === 'REQUESTED' || b.status === 'APPROVED') && (
                        <>
                          <button
                            type="button"
                            onClick={() => openRescheduleModal(b)}
                            className="btn-press inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#f0d2bd] bg-[#fdf4ec] text-xs font-semibold text-[#8a3f14]"
                          >
                            <CalendarClock className="w-3.5 h-3.5" />
                            Reschedule
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(b)}
                            className="btn-press px-3 py-1.5 rounded-full border border-[#16161d]/10 bg-white text-xs font-semibold text-[#16161d]"
                          >
                            Swap
                          </button>
                          <button
                            type="button"
                            disabled={busyId === b._id}
                            onClick={() => handleCancelBooking(b._id)}
                            className="btn-press px-3 py-1.5 rounded-full border border-[#FECACA] bg-[#FEF2F2] text-xs font-semibold text-[#991B1B] disabled:opacity-50"
                          >
                            Cancel
                          </button>
                        </>
                      )}
                    </div>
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
                        Truck &amp; Bay
                      </th>
                      <th className="px-3 py-3 text-[11px] font-semibold text-[#64748B] uppercase tracking-wider">
                        Driver &amp; PO #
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
                            <span className="px-2.5 py-1 rounded-full bg-[#fdf4ec] border border-[#f0d2bd] text-[#8a3f14] font-mono text-xs font-bold tabular-nums">
                              {b.gatePassCode}
                            </span>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="px-3 py-3.5 font-mono text-sm font-semibold text-[#0F172A] whitespace-nowrap">
                          {b.plateNumber}{' '}
                          <span className="text-[#94A3B8] font-normal">·</span>{' '}
                          {b.bayId?.bayCode || '—'}
                        </td>
                        <td className="px-3 py-3.5">
                          <div className="text-sm font-medium text-[#0F172A]">
                            {b.driverName}
                          </div>
                          <div className="font-mono text-xs text-[#64748B]">
                            {b.poNumber}
                          </div>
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
                          <StatusBadge status={b.status} />
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap space-x-1.5">
                          {b.gatePassCode && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleCopyPass(b)}
                                className="btn-press inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-[#DCE3EC] bg-white hover:bg-[#F4F7FA] text-xs font-semibold text-[#0F172A]"
                              >
                                {copiedId === b._id ? (
                                  <Check className="w-3.5 h-3.5 text-[#059669]" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                                {copiedId === b._id ? 'Copied' : 'Copy'}
                              </button>
                              <a
                                href={getWhatsAppUrl(b)}
                                target="_blank"
                                rel="noreferrer"
                                title="Share Gate Pass on WhatsApp"
                                className="btn-press inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#DCFCE7] border border-[#16a34a]/25 text-xs font-semibold text-[#15803d]"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                WA
                              </a>
                            </>
                          )}
                          {b.driverToken && (
                            <a
                              href={`/pass/${b.driverToken}`}
                              target="_blank"
                              rel="noreferrer"
                              className="btn-press inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-[#B3D4FF] bg-[#E6F0FF] text-xs font-semibold text-[#0052CC]"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              Pass
                            </a>
                          )}
                          {(b.status === 'REQUESTED' ||
                            b.status === 'APPROVED') && (
                            <>
                              <button
                                type="button"
                                onClick={() => openRescheduleModal(b)}
                                className="btn-press inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-[#f0d2bd] bg-[#fdf4ec] text-xs font-semibold text-[#8a3f14]"
                              >
                                <CalendarClock className="w-3.5 h-3.5" />
                                Shift
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditModal(b)}
                                className="btn-press px-2.5 py-1.5 rounded-full border border-[#DCE3EC] bg-white hover:bg-[#F4F7FA] text-xs font-semibold text-[#0F172A]"
                              >
                                Swap
                              </button>
                              <button
                                type="button"
                                disabled={busyId === b._id}
                                onClick={() => handleCancelBooking(b._id)}
                                className="btn-press px-2.5 py-1.5 rounded-full border border-[#FECACA] bg-[#FEF2F2] text-xs font-semibold text-[#991B1B] disabled:opacity-50"
                              >
                                Cancel
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {pagination.totalPages > 1 && (
                <div className="px-5 py-3.5 border-t border-[#DCE3EC] flex items-center justify-between text-xs text-[#64748B]">
                  <span>
                    Page {pagination.page} of {pagination.totalPages}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => p - 1)}
                      className="btn-press px-3 py-1.5 rounded-[6px] border border-[#DCE3EC] bg-white font-semibold disabled:opacity-40"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={page >= pagination.totalPages}
                      onClick={() => setPage((p) => p + 1)}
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
      )}

      {/* VIEW 3: LIVE TRACKING */}
      {activeNav === 'tracking' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 min-w-0">
            <WarehouseMap
              warehouse={currentWarehouse}
              trucks={trackingData.trucks}
              title={currentWarehouse?.name || 'Live Inbound Approach'}
              heightClass="h-[360px] sm:h-[440px]"
              compact
            />
          </div>
          <section className="lg:col-span-5 min-w-0 bg-white/85 backdrop-blur-md ring-1 ring-white/95 rounded-[28px] p-5 space-y-4 shadow-[0_24px_50px_-34px_rgba(40,28,16,0.35)]">
            <div>
              <h3 className="font-display text-base font-semibold text-[#16161d]">
                Active Passes ({activeDeliveries.length})
              </h3>
              <p className="text-xs text-[#6e6e7a] mt-0.5">
                Share live Driver Pass links so your drivers can enable GPS approach
              </p>
            </div>
            {activeDeliveries.length === 0 ? (
              <p className="text-xs text-[#6e6e7a] py-6 text-center">
                No active trucks en route or at dock right now.
              </p>
            ) : (
              <div className="space-y-3">
                {activeDeliveries.map((b) => (
                  <div
                    key={b._id}
                    className="rounded-[20px] bg-[#f5f2ec]/80 border border-[#16161d]/[0.07] p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-sm font-bold text-[#16161d]">
                        {b.plateNumber} · {b.bayId?.bayCode || '—'}
                      </span>
                      <StatusBadge status={b.status} />
                    </div>
                    <p className="text-xs text-[#4f4f5c]">
                      {b.driverName} · PIN{' '}
                      <span className="font-mono font-bold text-[#8a3f14]">
                        {b.gatePassCode || '—'}
                      </span>
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <a
                        href={getWhatsAppUrl(b)}
                        target="_blank"
                        rel="noreferrer"
                        className="btn-press inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#DCFCE7] text-[#15803d] text-xs font-semibold"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        WhatsApp Driver
                      </a>
                      {b.driverToken && (
                        <a
                          href={`/pass/${b.driverToken}`}
                          target="_blank"
                          rel="noreferrer"
                          className="btn-press inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white border border-[#16161d]/10 text-[#16161d] text-xs font-semibold"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          Open Pass
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* VIEW 7: CONNECTED WAREHOUSES & FACILITY DIRECTORY */}
      {activeNav === 'warehouses' && (() => {
        const activeHub = currentWarehouse || warehouses[0];
        const hubBays = slotGrid?.bays?.map((x) => x.bay) || [];
        const openHubBays = hubBays.filter((b) => b.status === 'ACTIVE').length;
        const closedHubBays = hubBays.length - openHubBays;
        const hubLat = activeHub?.location?.lat ?? 19.2813;
        const hubLng = activeHub?.location?.lng ?? 73.0483;
        const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${hubLat},${hubLng}`;

        return (
          <div className="space-y-5">
            {/* Multi-hub switcher (shown automatically if more than 1 warehouse exists) */}
            {warehouses.length > 1 && (
              <div className="flex flex-wrap gap-2">
                {warehouses.map((w) => {
                  const selected = w._id === activeHub?._id;
                  return (
                    <button
                      key={w._id}
                      type="button"
                      onClick={() => setWarehouseId(w._id)}
                      className={`btn-press px-4 py-2 rounded-full text-xs font-semibold transition-all ${
                        selected
                          ? 'bg-[#16161d] text-white shadow-sm'
                          : 'bg-white/85 text-[#4f4f5c] ring-1 ring-white/95 hover:bg-white'
                      }`}
                    >
                      {w.name} ({w.code})
                    </button>
                  );
                })}
              </div>
            )}

            {/* Full-Width Facility Hero Card */}
            {activeHub && (
              <section className="bg-white/85 backdrop-blur-md ring-1 ring-white/95 rounded-[28px] overflow-hidden shadow-[0_24px_50px_-34px_rgba(40,28,16,0.35)] grid grid-cols-1 lg:grid-cols-12">
                <div className="lg:col-span-5 bg-[#eae6de] h-56 sm:h-64 lg:h-auto min-h-[240px]">
                  <img
                    src="/img/dockgate/bays.jpg"
                    alt={activeHub.name}
                    className="w-full h-full object-cover object-center block"
                  />
                </div>
                <div className="lg:col-span-7 p-5 sm:p-7 flex flex-col justify-between gap-5">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-[#8a3f14] tracking-wide">
                        {activeHub.code}
                      </span>
                      <span className="px-3 py-1 rounded-full bg-[#ECFDF5] text-[#15803d] text-[11px] font-semibold">
                        Active Facility
                      </span>
                    </div>
                    <div>
                      <h2 className="font-display text-2xl font-bold text-[#16161d] tracking-tight">
                        {activeHub.name}
                      </h2>
                      <p className="text-sm text-[#4f4f5c] mt-1">
                        {activeHub.address || '4500 Logistics Parkway, Bhiwandi Hub'}
                      </p>
                    </div>

                    {/* Key Facility Metrics Strip */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
                      <div className="rounded-[16px] bg-[#f5f2ec]/80 border border-[#16161d]/[0.07] p-3">
                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#6e6e7a]">
                          Operating Hours
                        </span>
                        <span className="font-mono text-xs font-bold text-[#16161d] mt-1 block">
                          {activeHub.operatingHours?.startHour ?? 6}:00–
                          {activeHub.operatingHours?.endHour ?? 22}:00 IST
                        </span>
                      </div>
                      <div className="rounded-[16px] bg-[#f5f2ec]/80 border border-[#16161d]/[0.07] p-3">
                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#6e6e7a]">
                          Open Bays
                        </span>
                        <span className="font-mono text-base font-bold text-[#16a34a] mt-0.5 block tabular-nums">
                          {openHubBays} / {hubBays.length || 8}
                        </span>
                      </div>
                      <div className="rounded-[16px] bg-[#f5f2ec]/80 border border-[#16161d]/[0.07] p-3">
                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#6e6e7a]">
                          Closed Bays
                        </span>
                        <span className="font-mono text-base font-bold text-[#16161d] mt-0.5 block tabular-nums">
                          {closedHubBays}
                        </span>
                      </div>
                      <div className="rounded-[16px] bg-[#f5f2ec]/80 border border-[#16161d]/[0.07] p-3">
                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#6e6e7a]">
                          Coordinates
                        </span>
                        <span className="font-mono text-[11px] font-semibold text-[#16161d] mt-1 block truncate">
                          {Number(hubLat).toFixed(4)}, {Number(hubLng).toFixed(4)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-4 border-t border-[#16161d]/[0.07]">
                    <button
                      type="button"
                      onClick={() => {
                        setWarehouseId(activeHub._id);
                        setActiveNav('book');
                      }}
                      className="btn-press min-h-10 px-5 py-2 rounded-full bg-[#16161d] hover:bg-black text-white text-xs font-medium shadow-xs"
                    >
                      Book at this Hub
                    </button>
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-press min-h-10 px-4 py-2 rounded-full bg-[#f5f2ec] hover:bg-[#ebe6dc] border border-[#16161d]/10 text-xs font-semibold text-[#16161d] inline-flex items-center gap-1.5"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Open in Google Maps
                    </a>
                  </div>
                </div>
              </section>
            )}

            {/* Live Bay & Truck Capabilities Grid */}
            <section className="bg-white/85 backdrop-blur-md ring-1 ring-white/95 rounded-[28px] p-5 sm:p-6 space-y-4 shadow-[0_24px_50px_-34px_rgba(40,28,16,0.35)]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-base font-bold text-[#16161d]">
                    Loading Bays &amp; Vehicle Capabilities
                  </h3>
                  <p className="text-xs text-[#6e6e7a] mt-0.5">
                    Live bay status, supported vehicle types, and maximum axle weight limits.
                  </p>
                </div>
                <span className="text-xs font-mono font-semibold text-[#4f4f5c]">
                  {hubBays.length} bays configured
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {hubBays.map((bay) => {
                  const isOpen = bay.status === 'ACTIVE';
                  const bStart =
                    bay.operatingHours?.startHour ??
                    activeHub?.operatingHours?.startHour ??
                    6;
                  const bEnd =
                    bay.operatingHours?.endHour ??
                    activeHub?.operatingHours?.endHour ??
                    22;
                  return (
                    <div
                      key={bay._id}
                      className={`rounded-[20px] border p-4 space-y-2.5 ${
                        isOpen
                          ? 'bg-[#f5f2ec]/70 border-[#16161d]/[0.07]'
                          : 'bg-[#fff7ed] border-[#fed7aa]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-sm font-bold text-[#16161d]">
                          {bay.bayCode}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                            isOpen
                              ? 'bg-[#16a34a] text-white'
                              : 'bg-[#c2410c] text-white'
                          }`}
                        >
                          {isOpen ? 'Open' : 'Closed'}
                        </span>
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-[#16161d] truncate">
                          {formatDockType(bay.dockType)}
                        </p>
                        <p className="text-[11px] text-[#6e6e7a] truncate">
                          {bay.name}
                        </p>
                      </div>
                      <div className="pt-2 border-t border-[#16161d]/[0.06] flex items-center justify-between text-[11px] font-mono text-[#4f4f5c]">
                        <span>{Math.round((bay.maxWeightKg || 25000) / 1000)}t max</span>
                        <span>
                          {bStart}:00–{bEnd}:00
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Gate Entry & Arrival Guidelines */}
            <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white/85 backdrop-blur-md ring-1 ring-white/95 rounded-[24px] p-5 space-y-1.5 shadow-[0_20px_40px_-30px_rgba(40,28,16,0.28)]">
                <span className="font-mono text-[11px] font-bold text-[#8a3f14]">
                  01 · GATE CHECK-IN
                </span>
                <h4 className="font-display text-sm font-bold text-[#16161d]">
                  4-Digit Gate PIN Required
                </h4>
                <p className="text-xs text-[#4f4f5c] leading-relaxed">
                  Drivers present their 4-digit Gate PIN or truck plate at the Main Gatehouse for instant bay entry.
                </p>
              </div>
              <div className="bg-white/85 backdrop-blur-md ring-1 ring-white/95 rounded-[24px] p-5 space-y-1.5 shadow-[0_20px_40px_-30px_rgba(40,28,16,0.28)]">
                <span className="font-mono text-[11px] font-bold text-[#8a3f14]">
                  02 · SLOT POLICY
                </span>
                <h4 className="font-display text-sm font-bold text-[#16161d]">
                  1-Hour Window &amp; Grace Period
                </h4>
                <p className="text-xs text-[#4f4f5c] leading-relaxed">
                  Arrive within your booked hour. Slots automatically release after 30 minutes if a truck does not check in.
                </p>
              </div>
              <div className="bg-white/85 backdrop-blur-md ring-1 ring-white/95 rounded-[24px] p-5 space-y-1.5 shadow-[0_20px_40px_-30px_rgba(40,28,16,0.28)]">
                <span className="font-mono text-[11px] font-bold text-[#8a3f14]">
                  03 · DRIVER PASS
                </span>
                <h4 className="font-display text-sm font-bold text-[#16161d]">
                  No Driver App Needed
                </h4>
                <p className="text-xs text-[#4f4f5c] leading-relaxed">
                  Share the Driver Pass link via WhatsApp so drivers get turn-by-turn Maps directions and their bay code.
                </p>
              </div>
            </section>
          </div>
        );
      })()}

      {/* VIEW 6: DELIVERY HISTORY */}
      {activeNav === 'history' && (
        <section className="bg-white/85 backdrop-blur-md ring-1 ring-white/95 rounded-[28px] overflow-hidden shadow-[0_24px_50px_-34px_rgba(40,28,16,0.35)]">
          <div className="px-4 sm:px-6 py-4 border-b border-[#16161d]/[0.07] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-semibold text-[#16161d]">
                Past Deliveries &amp; Challans ({pastDeliveries.length})
              </h3>
              <p className="text-xs text-[#6e6e7a] mt-0.5">
                Completed, missed, and cancelled dock appointments
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportHistoryCsv}
              className="btn-press min-h-9 px-3.5 py-1.5 rounded-full border border-[#16161d]/10 bg-white hover:bg-[#f5f2ec] text-xs font-semibold text-[#16161d] inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </div>
          {pastDeliveries.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#6e6e7a]">
              No completed or past deliveries yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="bg-[#f5f2ec]/70 border-b border-[#16161d]/[0.08]">
                    <th className="px-4 py-3 text-[11px] font-semibold text-[#5c5c66] uppercase tracking-wider border-r border-[#16161d]/[0.06]">
                      Date &amp; Window
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold text-[#5c5c66] uppercase tracking-wider border-r border-[#16161d]/[0.06]">
                      Truck &amp; Bay
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold text-[#5c5c66] uppercase tracking-wider border-r border-[#16161d]/[0.06]">
                      Driver
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold text-[#5c5c66] uppercase tracking-wider border-r border-[#16161d]/[0.06]">
                      PO / Challan #
                    </th>
                    <th className="px-4 py-3 text-[11px] font-semibold text-[#5c5c66] uppercase tracking-wider">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#16161d]/[0.07]">
                  {pastDeliveries.map((b) => (
                    <tr
                      key={b._id}
                      className="even:bg-[#f5f2ec]/25 hover:bg-[#f5f2ec]/55"
                    >
                      <td className="px-4 py-3 text-xs text-[#2a2a33] tabular-nums whitespace-nowrap border-r border-[#16161d]/[0.06]">
                        {formatLocalDate(b.slotStart)} ·{' '}
                        {formatLocalHourWindow(b.slotStart, b.slotEnd)}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs font-bold text-[#16161d] whitespace-nowrap border-r border-[#16161d]/[0.06]">
                        {b.plateNumber} · {b.bayId?.bayCode || '—'}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#2a2a33] border-r border-[#16161d]/[0.06]">
                        {b.driverName}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-[#4f4f5c] border-r border-[#16161d]/[0.06]">
                        {b.poNumber || '—'}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <StatusBadge status={b.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* VIEW 4: SAVED FLEET (3-Column Card Grid) */}
      {activeNav === 'fleet' && (() => {
        const customTruckCards = savedTrucks
          .filter(
            (t) =>
              !DISPATCH_FLEET.some((df) => df.plateNumber === t.plateNumber)
          )
          .map((t) => ({
            id: t._id,
            isCustom: true,
            plateNumber: t.plateNumber,
            label: t.vehicleType || 'Standard 20ft',
            driversWithStatus: [
              {
                slotNum: 1,
                name: t.driverName,
                phone: t.driverPhone || '—',
                onTrip: activeDriverNames.has(
                  (t.driverName || '').trim().toLowerCase()
                ),
              },
            ],
          }));

        const allFleetCards = [
          ...fleetCards
            .filter((f) => !removedFleetIds.includes(f.id))
            .map((f) => ({ ...f, isCustom: false })),
          ...customTruckCards,
        ];

        const q = fleetSearch.trim().toLowerCase();
        const visibleFleet = q
          ? allFleetCards.filter(
              (c) =>
                c.plateNumber.toLowerCase().includes(q) ||
                c.label.toLowerCase().includes(q) ||
                c.driversWithStatus.some((d) =>
                  d.name.toLowerCase().includes(q)
                )
            )
          : allFleetCards;

        const totalDriversCount = allFleetCards.reduce(
          (sum, c) => sum + c.driversWithStatus.length,
          0
        );

        return (
          <div className="space-y-5">
            {/* Sub-header Toolbar: Count Pill + Search Input */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center px-3.5 py-1.5 rounded-full bg-white/85 ring-1 ring-[#16161d]/[0.07] text-xs font-semibold text-[#16161d] shadow-2xs">
                {allFleetCards.length} Trucks · {totalDriversCount} Drivers
              </span>
              <div className="relative w-full sm:w-72">
                <input
                  type="text"
                  value={fleetSearch}
                  onChange={(e) => setFleetSearch(e.target.value)}
                  placeholder="Search truck plate, driver, or type..."
                  className="w-full h-10 pl-4 pr-9 rounded-full bg-white/85 border border-[#16161d]/10 text-xs text-[#16161d] placeholder:text-[#8b8b97] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#8a3f14]/20"
                />
                {fleetSearch && (
                  <button
                    type="button"
                    aria-label="Clear fleet search"
                    onClick={() => setFleetSearch('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6e6e7a] hover:text-[#16161d]"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* 3-Column Truck Cards Grid */}
            {visibleFleet.length === 0 ? (
              <div className="bg-white/85 backdrop-blur-md ring-1 ring-white/95 rounded-[28px] p-10 text-center text-sm text-[#6e6e7a]">
                No matching trucks found.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {visibleFleet.map((truck) => {
                  const assignedToday = truck.driversWithStatus.some(
                    (d) => d.onTrip
                  );
                  return (
                    <SpotlightCard
                      key={truck.id}
                      theme="light"
                      spotlightColor="#8a3f14"
                      intensity={0.09}
                      spotlightSize={220}
                      borderGlow={0.35}
                      style={{
                        '--spotlight-card-surface': 'rgba(255, 255, 255, 0.88)',
                        '--spotlight-card-shadow': '0 20px 40px -30px rgba(40, 28, 16, 0.28)',
                      }}
                      className="h-full backdrop-blur-md ring-1 ring-white/95 !rounded-[24px] !p-5 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-4">
                        {/* Top Row: Plate + Type Badge + Delete */}
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 space-y-1">
                            <h3 className="font-mono text-base font-bold text-[#16161d] tracking-tight truncate">
                              {truck.plateNumber}
                            </h3>
                            <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#f5f2ec] text-[11px] font-medium text-[#4f4f5c]">
                              {truck.label}
                            </span>
                          </div>
                          <button
                            type="button"
                            aria-label={`Remove ${truck.plateNumber}`}
                            disabled={busyId === truck.id}
                            onClick={() => {
                              if (truck.isCustom) {
                                handleDeleteTruck(truck.id);
                              } else {
                                setRemovedFleetIds((prev) => [
                                  ...prev,
                                  truck.id,
                                ]);
                              }
                            }}
                            className="btn-press p-1.5 rounded-lg text-[#8b8b97] hover:text-[#dc2626] hover:bg-[#FEF2F2] transition-colors disabled:opacity-40"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        {/* Driver Rows */}
                        <div className="pt-3 border-t border-[#16161d]/[0.07] space-y-3">
                          {truck.driversWithStatus.map((d) => (
                            <div
                              key={`${truck.id}-${d.slotNum}-${d.name}`}
                              className="flex items-center justify-between gap-3"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className="w-8 h-8 rounded-[10px] bg-[#f5f2ec] text-[#4f4f5c] flex items-center justify-center shrink-0">
                                  <Users className="w-4 h-4" aria-hidden="true" />
                                </span>
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold text-[#16161d] truncate">
                                    {d.name}
                                  </p>
                                  <p className="text-[11px] font-mono text-[#6e6e7a] truncate">
                                    {d.phone}
                                  </p>
                                </div>
                              </div>
                              <span
                                className={`text-[11px] font-medium whitespace-nowrap ${
                                  d.onTrip
                                    ? 'text-[#8a3f14] font-semibold'
                                    : 'text-[#6e6e7a]'
                                }`}
                              >
                                {d.onTrip
                                  ? `On Trip / D${d.slotNum}`
                                  : d.slotNum === 1
                                  ? 'Primary / D1'
                                  : 'Secondary / D2'}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Card Footer Status */}
                      <div className="pt-3 border-t border-[#16161d]/[0.06] text-[11px] text-[#6e6e7a]">
                        Status:{' '}
                        <span className="font-medium text-[#16161d]">
                          Active{assignedToday ? ' · Assigned today' : ''}
                        </span>
                      </div>
                    </SpotlightCard>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}

      {/* Add Truck Modal */}
      {showAddTruckModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#16161d]/50 backdrop-blur-[2px] flex items-center justify-center p-4 animate-fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAddTruckModal(false);
          }}
        >
          <div className="bg-white/95 backdrop-blur-xl rounded-[28px] ring-1 ring-white max-w-md w-full p-6 shadow-2xl animate-modal-enter space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-bold text-[#16161d]">
                  Add Truck to Fleet
                </h3>
                <p className="text-xs text-[#6e6e7a]">
                  Register a new truck and its assigned driver
                </p>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setShowAddTruckModal(false)}
              >
                <X className="w-5 h-5 text-[#64748B]" />
              </button>
            </div>
            <form onSubmit={handleAddTruck} className="space-y-3">
              <input
                required
                value={newTruck.plateNumber}
                onChange={(e) =>
                  setNewTruck({
                    ...newTruck,
                    plateNumber: e.target.value.toUpperCase(),
                  })
                }
                placeholder="Truck Plate (e.g. MH-12-TR-9088)"
                className="w-full min-h-11 rounded-[12px] border border-[#16161d]/12 bg-white px-3.5 py-2 font-mono text-sm uppercase"
              />
              <input
                required
                value={newTruck.driverName}
                onChange={(e) =>
                  setNewTruck({ ...newTruck, driverName: e.target.value })
                }
                placeholder="Primary Driver Name"
                className="w-full min-h-11 rounded-[12px] border border-[#16161d]/12 bg-white px-3.5 py-2 text-sm"
              />
              <input
                value={newTruck.driverPhone}
                onChange={(e) =>
                  setNewTruck({ ...newTruck, driverPhone: e.target.value })
                }
                placeholder="Driver Phone (e.g. +91-9876543210)"
                className="w-full min-h-11 rounded-[12px] border border-[#16161d]/12 bg-white px-3.5 py-2 text-sm"
              />
              <select
                value={newTruck.vehicleType}
                onChange={(e) =>
                  setNewTruck({ ...newTruck, vehicleType: e.target.value })
                }
                className="w-full min-h-11 rounded-[12px] border border-[#16161d]/12 bg-white px-3.5 py-2 text-sm"
              >
                {TRUCK_TYPES.map((c) => (
                  <option key={c.dockType} value={c.vehicleType}>
                    {c.label}
                  </option>
                ))}
              </select>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddTruckModal(false)}
                  className="px-4 py-2 rounded-full border border-[#16161d]/10 text-xs font-semibold text-[#4f4f5c]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingTruck}
                  className="btn-press px-5 py-2 rounded-full bg-[#16161d] hover:bg-black text-white text-xs font-medium disabled:opacity-50"
                >
                  {savingTruck ? 'Saving...' : 'Save Truck'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reschedule Slot Modal */}
      {rescheduleTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#16161d]/50 backdrop-blur-[2px] flex items-center justify-center p-4 animate-fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget) setRescheduleTarget(null);
          }}
        >
          <div className="bg-white/95 backdrop-blur-xl rounded-[28px] ring-1 ring-white max-w-md w-full p-6 shadow-2xl animate-modal-enter space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-bold text-[#16161d]">
                  Reschedule Slot
                </h3>
                <p className="text-xs text-[#4f4f5c]">
                  {rescheduleTarget.plateNumber} · {rescheduleTarget.driverName}
                </p>
              </div>
              <button type="button" onClick={() => setRescheduleTarget(null)}>
                <X className="w-5 h-5 text-[#64748B]" />
              </button>
            </div>

            <form onSubmit={handleRescheduleSubmit} className="space-y-4">
              <div className="flex items-center gap-2">
                {[
                  { label: 'Today', val: todayStr },
                  { label: 'Tomorrow', val: tomorrowStr },
                ].map((d) => (
                  <button
                    key={d.val}
                    type="button"
                    onClick={() => {
                      setRescheduleDate(d.val);
                      const whId =
                        rescheduleTarget.warehouseId?._id ||
                        warehouseId ||
                        warehouses[0]?._id;
                      loadRescheduleSlots(
                        whId,
                        d.val,
                        rescheduleTarget.bayId?.dockType || 'STANDARD'
                      );
                    }}
                    className={`btn-press px-3.5 py-1.5 rounded-full text-xs font-semibold ${
                      rescheduleDate === d.val
                        ? 'bg-[#16161d] text-white'
                        : 'bg-[#f5f2ec] text-[#4f4f5c]'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>

              {loadingReschedule ? (
                <p className="text-xs text-[#4f4f5c] py-4 text-center">
                  Loading open slots...
                </p>
              ) : (
                <div className="grid grid-cols-3 gap-2 max-h-56 overflow-y-auto pr-1">
                  {rescheduleOptions.map((slot) => {
                    const active = rescheduleSlotIso === slot.slotStart;
                    const full = slot.openCount === 0;
                    return (
                      <button
                        key={slot.slotStart}
                        type="button"
                        disabled={full}
                        onClick={() => setRescheduleSlotIso(slot.slotStart)}
                        className={`btn-press p-2 rounded-[14px] border text-left disabled:opacity-40 ${
                          active
                            ? 'bg-[#16161d] border-[#16161d] text-white'
                            : 'bg-[#f5f2ec]/80 border-[#16161d]/[0.08] text-[#16161d] hover:bg-white'
                        }`}
                      >
                        <div className="font-mono text-xs font-bold tabular-nums">
                          {slot.startLabel}
                        </div>
                        <div
                          className={`text-[10px] font-semibold ${
                            active
                              ? 'text-[#f7dcb8]'
                              : full
                              ? 'text-[#8b8b97]'
                              : 'text-[#16a34a]'
                          }`}
                        >
                          {full ? 'Full' : `${slot.openCount} open`}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRescheduleTarget(null)}
                  className="px-4 py-2 rounded-full border border-[#16161d]/10 text-xs font-semibold text-[#4f4f5c]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || !rescheduleSlotIso}
                  className="btn-press px-5 py-2 rounded-full bg-[#16161d] hover:bg-black text-white text-xs font-medium disabled:opacity-50"
                >
                  {submitting ? 'Moving...' : 'Move Appointment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Swap Truck Modal */}
      {editTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#0F172A]/50 backdrop-blur-[2px] flex items-center justify-center p-4 animate-fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditTarget(null);
          }}
        >
          <div className="bg-white rounded-[12px] border border-[#DCE3EC] max-w-md w-full p-6 shadow-xl animate-modal-enter">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-display text-base font-bold text-[#0F172A]">
                  Swap Truck
                </h3>
                <p className="text-xs text-[#64748B]">
                  {editTarget.bayId?.bayCode} ·{' '}
                  {formatLocalHourWindow(
                    editTarget.slotStart,
                    editTarget.slotEnd
                  )}
                </p>
              </div>
              <button type="button" onClick={() => setEditTarget(null)}>
                <X className="w-5 h-5 text-[#64748B]" />
              </button>
            </div>

            <form onSubmit={handleUpdateVehicle} className="space-y-3">
              <SearchableSelect
                required
                uppercase
                mono
                options={truckDropdownOptions}
                value={editForm.plateNumber}
                placeholder="Truck Plate *"
                onInputChange={(val) =>
                  setEditForm((prev) => ({ ...prev, plateNumber: val }))
                }
                onClear={() =>
                  setEditForm((prev) => ({
                    ...prev,
                    plateNumber: '',
                    driverName: '',
                  }))
                }
                onSelect={(opt) =>
                  setEditForm((prev) => ({
                    ...prev,
                    plateNumber: opt.truck.plateNumber,
                    driverName: opt.truck.driverName,
                    driverPhone: opt.truck.driverPhone || '',
                    vehicleType: opt.truck.vehicleType || prev.vehicleType,
                  }))
                }
              />
              <input
                required
                value={editForm.driverName}
                onChange={(e) =>
                  setEditForm({ ...editForm, driverName: e.target.value })
                }
                placeholder="Driver Name *"
                className="w-full rounded-[8px] border border-[#CBD5E1] px-3 py-2.5 text-sm"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditTarget(null)}
                  className="px-4 py-2 rounded-[8px] border border-[#DCE3EC] text-xs font-semibold text-[#475569]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-press px-5 py-2 rounded-full bg-[#16161d] hover:bg-black text-white text-xs font-medium"
                >
                  {submitting ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShellLayout>
  );
}
