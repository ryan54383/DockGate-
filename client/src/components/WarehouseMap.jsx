import { useEffect, useMemo, useRef, useState } from 'react';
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

const TRUCK_SVG = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 17h4V5H2v12h3"/><path d="M20 17h2v-3.34a4 4 0 0 0-1.17-2.83L19 9h-5"/><circle cx="7.5" cy="17.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/></svg>`;
const GATE_SVG = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M9 21v-6h6v6"/></svg>`;

function createPinIcon(color, label, isWarehouse = false) {
  return L.divIcon({
    className: 'dockgate-map-pin',
    html: `<div style="display:inline-flex;align-items:center;gap:5px;background:${color};color:#FFFFFF;font-family:'JetBrains Mono',monospace;font-size:11px;font-weight:700;padding:5px 9px;border-radius:9999px;box-shadow:0 6px 16px rgba(22,22,29,0.28);border:2px solid #FFFFFF;white-space:nowrap;transform:translate(-50%,-50%);">${isWarehouse ? GATE_SVG : TRUCK_SVG}<span>${label}</span></div>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

function escapeHtml(val = '') {
  return String(val)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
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
  const markersRef = useRef(new Map());
  const routeCacheRef = useRef(new Map());
  const fittedRef = useRef(false);
  const [stepTick, setStepTick] = useState(0);
  const [routeVersion, setRouteVersion] = useState(0);

  const center = warehouse?.location || { lat: 19.2813, lng: 73.0483 };

  // Fetch real driving road routes from OSRM (cached per truck origin -> warehouse)
  useEffect(() => {
    let cancelled = false;
    const approaching = trucks.filter(
      (t) =>
        t.status !== 'CHECKED_IN' &&
        t.tracking?.lat != null &&
        t.tracking?.lng != null
    );

    approaching.forEach((t) => {
      const key = `${t._id}:${t.tracking.lat.toFixed(4)},${t.tracking.lng.toFixed(4)}->${center.lat.toFixed(4)},${center.lng.toFixed(4)}`;
      if (routeCacheRef.current.has(key)) return;
      routeCacheRef.current.set(key, { status: 'loading', coords: null });

      const url = `https://router.project-osrm.org/route/v1/driving/${t.tracking.lng},${t.tracking.lat};${center.lng},${center.lat}?overview=full&geometries=geojson`;
      fetch(url)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (cancelled) return;
          const route = data?.routes?.[0];
          const rawCoords = route?.geometry?.coordinates;
          if (Array.isArray(rawCoords) && rawCoords.length >= 2) {
            const latLngs = rawCoords.map(([lng, lat]) => [lat, lng]);
            routeCacheRef.current.set(key, {
              status: 'ready',
              coords: latLngs,
              distanceKm: route.distance / 1000,
              durationMin: Math.max(1, Math.round(route.duration / 60)),
            });
            setRouteVersion((v) => v + 1);
          } else {
            routeCacheRef.current.set(key, { status: 'fallback', coords: null });
          }
        })
        .catch(() => {
          routeCacheRef.current.set(key, { status: 'fallback', coords: null });
        });
    });

    return () => {
      cancelled = true;
    };
  }, [trucks, center.lat, center.lng]);

  // Gently advance estimated approaching trucks along their actual road every 4 seconds
  useEffect(() => {
    const id = window.setInterval(() => {
      setStepTick((t) => (t + 1) % 24);
    }, 4000);
    return () => window.clearInterval(id);
  }, []);

  const trackedTrucks = useMemo(() => {
    const progress = stepTick * 0.025; // moves up to 57.5% along the road then loops smoothly
    return trucks
      .filter((t) => t.tracking?.lat != null && t.tracking?.lng != null)
      .map((t) => {
        const atDock = t.status === 'CHECKED_IN';
        const isLiveGps = Boolean(t.tracking?.isSharing);
        const key = `${t._id}:${t.tracking.lat.toFixed(4)},${t.tracking.lng.toFixed(4)}->${center.lat.toFixed(4)},${center.lng.toFixed(4)}`;
        const cached = routeCacheRef.current.get(key);
        const roadCoords = cached?.status === 'ready' ? cached.coords : null;

        let lat = t.tracking.lat;
        let lng = t.tracking.lng;
        let remainingRoute = null;
        let distKm;
        let etaMin;

        if (!atDock && roadCoords && roadCoords.length >= 2) {
          const idx = isLiveGps
            ? 0
            : Math.min(
                roadCoords.length - 2,
                Math.floor(progress * (roadCoords.length - 1))
              );
          [lat, lng] = roadCoords[idx];
          remainingRoute = roadCoords.slice(idx);
          const remainingFrac = 1 - idx / Math.max(1, roadCoords.length - 1);
          distKm = Math.max(0.2, (cached.distanceKm || 1) * remainingFrac);
          etaMin = Math.max(1, Math.round((cached.durationMin || 2) * remainingFrac));
        } else {
          if (!atDock && !isLiveGps) {
            lat = lat + (center.lat - lat) * progress;
            lng = lng + (center.lng - lng) * progress;
          }
          distKm = haversineKm(center.lat, center.lng, lat, lng);
          etaMin = Math.max(1, Math.round((distKm / 35) * 60));
        }

        return {
          ...t,
          displayLat: lat,
          displayLng: lng,
          remainingRoute,
          distKm,
          etaMin,
        };
      })
      .sort((a, b) => a.distKm - b.distKm);
  }, [trucks, center.lat, center.lng, stepTick, routeVersion]);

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
      fittedRef.current = false;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    markersRef.current.clear();

    const boundsPoints = [[center.lat, center.lng]];

    // Warehouse Gate Pin
    L.marker([center.lat, center.lng], {
      icon: createPinIcon('#16161d', warehouse?.code || 'GATE', true),
      zIndexOffset: 500,
    })
      .bindPopup(
        `<div style="font-family:Inter,sans-serif;font-size:12px;"><strong>${escapeHtml(
          warehouse?.name || 'Keystone Cargo Hub'
        )}</strong><br/><span style="color:#6e6e7a;">${escapeHtml(
          warehouse?.code || 'WH-KEYSTONE-01'
        )}</span></div>`
      )
      .addTo(layer);

    // Live Truck Markers + Approach Route Lines
    for (const t of trackedTrucks) {
      const atDock = t.status === 'CHECKED_IN';
      const pos = [t.displayLat, t.displayLng];
      boundsPoints.push(pos);

      if (!atDock) {
        if (t.remainingRoute && t.remainingRoute.length >= 2) {
          // Real driving road route (white casing + solid burnt-sienna road line)
          L.polyline(t.remainingRoute, {
            color: '#ffffff',
            weight: 6.5,
            opacity: 0.9,
            lineCap: 'round',
            lineJoin: 'round',
          }).addTo(layer);
          L.polyline(t.remainingRoute, {
            color: '#8a3f14',
            weight: 3.5,
            opacity: 0.95,
            lineCap: 'round',
            lineJoin: 'round',
          }).addTo(layer);
        } else {
          L.polyline([pos, [center.lat, center.lng]], {
            color: '#8a3f14',
            weight: 2.5,
            opacity: 0.65,
            dashArray: '6, 8',
          }).addTo(layer);
        }
      }

      const marker = L.marker(pos, {
        icon: createPinIcon(
          atDock ? '#16a34a' : '#8a3f14',
          `${t.plateNumber} · ${atDock ? t.bayCode || 'Dock' : `~${t.etaMin}m`}`,
          false
        ),
        zIndexOffset: atDock ? 400 : 300,
      })
        .bindPopup(
          `<div style="font-family:Inter,sans-serif;font-size:12px;line-height:1.45;">
            <div style="font-family:'JetBrains Mono',monospace;font-weight:700;color:#16161d;">${escapeHtml(
              t.plateNumber
            )}</div>
            <div style="color:#4f4f5c;">Driver: ${escapeHtml(t.driverName || 'Assigned Driver')}</div>
            <div style="color:#4f4f5c;">Bay: <strong>${escapeHtml(
              t.bayCode || 'Assigned'
            )}</strong>${t.gatePassCode ? ` · PIN <strong>${escapeHtml(t.gatePassCode)}</strong>` : ''}</div>
            <div style="margin-top:2px;font-weight:600;color:${atDock ? '#16a34a' : '#8a3f14'};">${
              atDock ? 'At Dock' : `Approaching · ${t.distKm.toFixed(1)} km (~${t.etaMin}m)`
            }</div>
          </div>`
        )
        .addTo(layer);

      markersRef.current.set(t._id, marker);
    }

    // Auto-fit once when trucks are present so both hub & trucks are visible
    if (boundsPoints.length > 1 && !fittedRef.current) {
      map.fitBounds(boundsPoints, { padding: [36, 36], maxZoom: 14 });
      fittedRef.current = true;
    } else if (boundsPoints.length === 1) {
      map.setView([center.lat, center.lng], 13, { animate: false });
      fittedRef.current = false;
    }
  }, [center.lat, center.lng, warehouse?.code, warehouse?.name, trackedTrucks]);

  function focusTruck(t) {
    const map = mapRef.current;
    const marker = markersRef.current.get(t._id);
    if (map) {
      map.flyTo([t.displayLat, t.displayLng], 14, { duration: 0.6 });
    }
    if (marker) {
      marker.openPopup();
    }
  }

  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${center.lat},${center.lng}`;

  return (
    <section className="bg-white/80 backdrop-blur-md ring-1 ring-white/95 rounded-[28px] overflow-hidden shadow-[0_24px_50px_-34px_rgba(40,28,16,0.35)]">
      <div className="px-5 py-3.5 border-b border-[#16161d]/[0.07] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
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
                {trackedTrucks.slice(0, 6).map((t) => {
                  const atDock = t.status === 'CHECKED_IN';
                  return (
                    <button
                      key={t._id}
                      type="button"
                      onClick={() => focusTruck(t)}
                      className="w-full text-left flex items-center justify-between gap-2 p-2.5 rounded-[12px] bg-[#f5f2ec]/75 hover:bg-[#f5f2ec] border border-[#16161d]/[0.08] transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="font-mono text-xs font-bold text-[#16161d] truncate">
                          {t.plateNumber}
                        </p>
                        <p className="text-[11px] text-[#6e6e7a] truncate">
                          {t.bayCode} · {t.driverName}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full font-mono text-[10px] font-semibold shrink-0 ${
                          atDock
                            ? 'bg-[#ECFDF5] text-[#065F46]'
                            : 'bg-[#fdf4ec] text-[#8a3f14]'
                        }`}
                      >
                        {atDock
                          ? 'At Dock'
                          : `${t.distKm.toFixed(1)} km · ~${t.etaMin}m`}
                      </span>
                    </button>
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
