import { useEffect, useMemo, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { ExternalLink, Navigation } from 'lucide-react';

function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function createPinIcon(color, label) {
  return L.divIcon({
    className: 'dockgate-map-pin',
    html: `<div style="display:inline-flex;align-items:center;gap:5px;background:${color};color:#FFFFFF;font-family:'JetBrains Mono',monospace;font-size:11px;font-weight:700;padding:4px 8px;border-radius:8px;box-shadow:0 4px 12px rgba(15,23,42,0.25);border:2px solid #FFFFFF;white-space:nowrap;transform:translate(-50%,-50%);">${label}</div>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

export default function WarehouseMap({
  warehouse,
  trucks = [],
  title = 'Live Facility & Approach Map',
  heightClass = 'h-64',
  showTruckList = true,
  compact = false,
}) {
  const mapElRef = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);

  const center = warehouse?.location || { lat: 19.2813, lng: 73.0483 };

  const trackedTrucks = useMemo(
    () =>
      trucks
        .filter((t) => t.tracking?.lat != null && t.tracking?.lng != null)
        .map((t) => {
          const distKm = haversineKm(
            center.lat,
            center.lng,
            t.tracking.lat,
            t.tracking.lng
          );
          const etaMin = Math.max(1, Math.round((distKm / 35) * 60));
          return { ...t, distKm, etaMin };
        })
        .sort((a, b) => a.distKm - b.distKm),
    [trucks, center.lat, center.lng]
  );

  useEffect(() => {
    if (!mapElRef.current || mapRef.current) return;

    const map = L.map(mapElRef.current, {
      center: [center.lat, center.lng],
      zoom: 13,
      zoomControl: true,
      attributionControl: false,
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
    }).addTo(map);

    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    const ro = new ResizeObserver(() => {
      map.invalidateSize();
    });
    ro.observe(mapElRef.current);

    return () => {
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    map.setView([center.lat, center.lng], 13, { animate: true });

    // Warehouse Gate Pin
    L.marker([center.lat, center.lng], {
      icon: createPinIcon('#16161d', warehouse?.code || 'GATE'),
    }).addTo(layer);

    // Live Truck Markers
    for (const t of trackedTrucks) {
      const atDock = t.status === 'CHECKED_IN';
      L.marker([t.tracking.lat, t.tracking.lng], {
        icon: createPinIcon(
          atDock ? '#16a34a' : '#8a3f14',
          `${t.plateNumber} · ${atDock ? t.bayCode : `~${t.etaMin}m`}`
        ),
      }).addTo(layer);
    }
  }, [center.lat, center.lng, warehouse?.code, trackedTrucks]);

  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${center.lat},${center.lng}`;

  return (
    <section className="bg-white/80 backdrop-blur-md ring-1 ring-white/95 rounded-[28px] overflow-hidden shadow-[0_24px_50px_-34px_rgba(40,28,16,0.35)]">
      <div className="px-5 py-3.5 border-b border-[#16161d]/[0.07] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="w-2 h-2 rounded-full bg-[#16a34a] animate-pulse-subtle shrink-0"
            aria-hidden="true"
          />
          <h3 className="font-display text-sm font-semibold text-[#16161d] truncate">
            {title}
          </h3>
          <span className="text-[11px] font-medium text-[#4f4f5c] whitespace-nowrap">
            · {trackedTrucks.length} live
          </span>
        </div>
        <a
          href={directionsUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#8a3f14] hover:underline whitespace-nowrap"
        >
          <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
          Google Maps
          <ExternalLink className="w-3 h-3" aria-hidden="true" />
        </a>
      </div>

      <div
        className={
          showTruckList && !compact
            ? 'grid grid-cols-1 lg:grid-cols-12'
            : 'block'
        }
      >
        {/* Real Interactive Leaflet Map */}
        <div className={showTruckList && !compact ? 'lg:col-span-8' : ''}>
          <div
            ref={mapElRef}
            className={`w-full ${heightClass} z-0 bg-[#E6EEF8]`}
          />
        </div>

        {/* Approaching Trucks List */}
        {showTruckList && (
          <div
            className={`${
              compact
                ? 'border-t border-[#DCE3EC]'
                : 'lg:col-span-4 border-t lg:border-t-0 lg:border-l border-[#DCE3EC]'
            } bg-white p-3.5`}
          >
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] mb-2.5">
              Approaching &amp; At Dock
            </p>
            {trackedTrucks.length === 0 ? (
              <p className="text-xs text-[#64748B] py-3">
                No trucks sharing live GPS right now. Drivers can tap their pass
                link to share location.
              </p>
            ) : (
              <div className="space-y-2">
                {trackedTrucks.slice(0, 4).map((t) => {
                  const atDock = t.status === 'CHECKED_IN';
                  return (
                    <div
                      key={t._id}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-[8px] bg-[#F4F7FA] border border-[#DCE3EC]"
                    >
                      <div className="min-w-0">
                        <p className="font-mono text-xs font-bold text-[#0F172A] truncate">
                          {t.plateNumber}
                        </p>
                        <p className="text-[11px] text-[#64748B] truncate">
                          {t.bayCode} · {t.driverName}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full font-mono text-[10px] font-semibold shrink-0 ${
                          atDock
                            ? 'bg-[#ECFDF5] text-[#065F46]'
                            : 'bg-[#E6F0FF] text-[#0052CC]'
                        }`}
                      >
                        {atDock
                          ? 'At Dock'
                          : `${t.distKm.toFixed(1)} km · ~${t.etaMin}m`}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
