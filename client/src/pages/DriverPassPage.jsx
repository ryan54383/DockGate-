import { useEffect, useRef, useState } from 'react';
import { MapPin, Navigation, Printer, Radio, Truck } from 'lucide-react';
import StatusBadge from '../components/StatusBadge.jsx';
import WarehouseMap from '../components/WarehouseMap.jsx';
import { api } from '../lib/api.js';
import { formatLocalDate, formatLocalHourWindow } from '../lib/format.js';

export default function DriverPassPage({ token }) {
  const [pass, setPass] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sharing, setSharing] = useState(false);
  const [error, setError] = useState('');
  const watchIdRef = useRef(null);

  async function loadPass() {
    setError('');
    try {
      const res = await api.getDriverPass(token);
      setPass(res.pass);
      setSharing(Boolean(res.pass?.tracking?.isSharing));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPass();
    return () => {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, [token]);

  async function sendCoords(lat, lng) {
    try {
      const res = await api.sendDriverLocation(token, {
        lat,
        lng,
        isSharing: true,
      });
      setPass((prev) => (prev ? { ...prev, tracking: res.tracking } : prev));
      setSharing(true);
    } catch (err) {
      setError(err.message);
    }
  }

  function toggleGpsSharing() {
    if (sharing) {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      setSharing(false);
      return;
    }

    if (!navigator.geolocation) {
      simulateApproach();
      return;
    }

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        sendCoords(pos.coords.latitude, pos.coords.longitude);
      },
      () => {
        simulateApproach();
      },
      { enableHighAccuracy: true, maximumAge: 10000 }
    );
  }

  function simulateApproach() {
    if (!pass?.warehouseLocation) return;
    const base = pass.warehouseLocation;
    const curLat = pass.tracking?.lat ?? base.lat - 0.025;
    const curLng = pass.tracking?.lng ?? base.lng - 0.022;
    const nextLat = curLat + (base.lat - curLat) * 0.45;
    const nextLng = curLng + (base.lng - curLng) * 0.45;
    sendCoords(nextLat, nextLng);
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F4F5F6] flex items-center justify-center text-sm text-[#46464E]">
        Loading Driver Pass...
      </div>
    );
  }

  if (error || !pass) {
    return (
      <div className="min-h-screen bg-[#F4F5F6] flex items-center justify-center p-4">
        <div className="bg-white rounded-[12px] border border-[#E3E5E8] p-6 max-w-sm w-full text-center space-y-2">
          <div className="font-display text-base font-bold text-[#0B0B0C]">
            Pass Not Found
          </div>
          <p className="text-xs text-[#46464E]">
            {error || 'This pass link is invalid or expired.'}
          </p>
        </div>
      </div>
    );
  }

  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${pass.warehouseLocation.lat},${pass.warehouseLocation.lng}`;

  return (
    <div className="min-h-screen bg-[#f5f2ec] py-6 px-4">
      <div className="max-w-md mx-auto space-y-4">
        {/* Brand Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-[8px] bg-[#16161d] text-[#f5f2ec] flex items-center justify-center">
              <span
                className="material-symbols-outlined text-[18px]"
                aria-hidden="true"
              >
                warehouse
              </span>
            </div>
            <span className="font-display font-bold text-[#16161d] text-sm">
              DockGate Driver Pass
            </span>
          </div>
          <StatusBadge status={pass.status} />
        </div>

        {/* Big Warm Ink + Gold Pass Card */}
        <div className="bg-[#16161d] text-white rounded-[28px] p-6 text-center space-y-2 shadow-[0_24px_50px_-24px_rgba(22,22,29,0.55)]">
          <div className="text-[11px] font-semibold uppercase tracking-widest text-[#f7dcb8]">
            Show this 4-digit pass at the gate
          </div>
          <div className="font-mono text-4xl sm:text-5xl font-bold tracking-widest tabular-nums text-white">
            {pass.gatePassCode || '—'}
          </div>
          <div className="font-mono text-sm font-semibold text-[#e4e4e7] pt-1">
            {pass.plateNumber} · {pass.bayCode}
          </div>
          <div className="text-xs text-[#b9b9c6]">
            {formatLocalDate(pass.slotStart)} ·{' '}
            {formatLocalHourWindow(pass.slotStart, pass.slotEnd)}
          </div>
        </div>

        {/* Warehouse & Directions */}
        <div className="bg-white/85 backdrop-blur-md ring-1 ring-white/95 rounded-[28px] p-5 space-y-3 shadow-[0_20px_40px_-30px_rgba(40,28,16,0.35)]">
          <div className="flex items-start gap-3">
            <MapPin
              className="w-5 h-5 text-[#0B0B0C] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div>
              <div className="font-display font-bold text-sm text-[#0B0B0C]">
                {pass.warehouseName}
              </div>
              <div className="text-xs text-[#46464E] mt-0.5">
                {pass.warehouseAddress}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <a
              href={directionsUrl}
              target="_blank"
              rel="noreferrer"
              className="btn-press min-h-11 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-full bg-[#16161d] hover:bg-black text-white text-xs font-medium shadow-xs"
            >
              <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
              Directions
            </a>
            <button
              type="button"
              aria-pressed={sharing}
              onClick={toggleGpsSharing}
              className={`btn-press min-h-11 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-full text-xs font-semibold border ${
                sharing
                  ? 'bg-[#DCFCE7] border-[#006D30]/30 text-[#003916]'
                  : 'bg-[#f5f2ec] border-[#16161d]/10 text-[#16161d]'
              }`}
            >
              <Radio
                aria-hidden="true"
                className={`w-3.5 h-3.5 ${
                  sharing ? 'text-[#006D30] animate-pulse-subtle' : ''
                }`}
              />
              {sharing ? 'Sharing Live' : 'Share Location'}
            </button>
          </div>

          <div className="flex flex-wrap gap-2 print:hidden">
            <button
              type="button"
              onClick={simulateApproach}
              className="btn-press min-h-10 flex-1 py-2 px-3 rounded-full border border-dashed border-[#76767F]/40 text-[11px] font-semibold text-[#46464E] hover:text-[#0B0B0C] inline-flex items-center justify-center gap-1.5"
            >
              <Truck className="w-3.5 h-3.5" aria-hidden="true" />
              Move Closer (Demo)
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="btn-press min-h-10 px-4 py-2 rounded-full border border-[#16161d]/10 bg-white hover:bg-[#f5f2ec] text-[11px] font-semibold text-[#16161d] inline-flex items-center justify-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              Print Gate Slip
            </button>
          </div>
        </div>

        <WarehouseMap
          warehouse={{
            code: 'GATE',
            name: pass.warehouseName,
            location: pass.warehouseLocation,
          }}
          trucks={[
            {
              _id: 'self',
              plateNumber: pass.plateNumber,
              driverName: pass.driverName,
              bayCode: pass.bayCode,
              status: pass.status,
              tracking: pass.tracking,
            },
          ]}
          title="Route to Gate"
          heightClass="h-48"
          showTruckList={false}
        />
      </div>
    </div>
  );
}
