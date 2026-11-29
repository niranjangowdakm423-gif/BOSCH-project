import React, { useEffect, useMemo } from 'react';
import {
  MapContainer,
  TileLayer,
  Polyline,
  Marker,
  Popup,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import L from 'leaflet';
import {
  Compass,
  Mountain,
  Navigation,
  Zap,
  Globe,
  MousePointerClick,
} from 'lucide-react';

/**
 * Maps elevation (in meters) dynamically between the route's minElev and maxElev
 * to a high-contrast semantic telemetry color gradient:
 * - Low: Cyan (#06B6D4)
 * - Mid-Low: Emerald (#10B981)
 * - Mid-Climb: Amber (#F59E0B)
 * - Steep Summit: Crimson (#F43F5E)
 */
function getElevationColor(elevationM, minElev = 0, maxElev = 1500) {
  const ratio = Math.max(
    0,
    Math.min(1, (elevationM - minElev) / Math.max(1, maxElev - minElev))
  );
  if (ratio < 0.28) {
    return '#06B6D4'; // Cyan
  }
  if (ratio < 0.48) {
    return '#10B981'; // Emerald
  }
  if (ratio < 0.72) {
    return '#F59E0B'; // Amber
  }
  return '#F43F5E'; // Crimson Alpine Summit
}

function MapViewportSync({ waypoints, routeId }) {
  const map = useMap();

  useEffect(() => {
    if (!waypoints || waypoints.length === 0) return;
    const latLngs = waypoints.map((wp) => [wp.lat, wp.lon]);
    const bounds = L.latLngBounds(latLngs);
    map.fitBounds(bounds, { padding: [38, 38], maxZoom: 13 });
  }, [routeId, map]);

  return null;
}

function MapClickCapture({ pickMode, onMapClick }) {
  useMapEvents({
    click(e) {
      if (pickMode && onMapClick) {
        onMapClick(e.latlng.lat, e.latlng.lng);
      }
    },
  });
  return null;
}

function createPinIcon(label, color) {
  const html = `
    <div style="display:flex;flex-direction:column;align-items:center;">
      <div style="background:${color};color:#06090F;font-family:'JetBrains Mono',monospace;font-weight:800;font-size:11px;padding:2px 7px;border-radius:6px;border:2px solid #F8FAFC;box-shadow:0 4px 12px rgba(0,0,0,0.8);">
        ${label}
      </div>
      <div style="width:3px;height:10px;background:${color};"></div>
    </div>
  `;
  return L.divIcon({
    html,
    className: 'custom-pin-marker',
    iconSize: [44, 34],
    iconAnchor: [22, 32],
  });
}

function createEvVehicleIcon(soc, speedKmh, isCritical) {
  const ringColor = isCritical ? '#F43F5E' : '#06B6D4';
  const html = `
    <div style="position:relative;width:44px;height:44px;display:flex;align-items:center;justify-content:center;">
      <div class="ev-pulse-ring" style="position:absolute;width:36px;height:36px;border-radius:9999px;background:${ringColor}44;border:1.5px solid ${ringColor};"></div>
      <div style="position:relative;z-index:10;width:22px;height:22px;border-radius:9999px;background:#06090F;border:2.5px solid ${ringColor};box-shadow:0 0 14px ${ringColor};display:flex;align-items:center;justify-content:center;">
        <div style="width:8px;height:8px;border-radius:9999px;background:${ringColor};"></div>
      </div>
      <div style="position:absolute;top:-22px;left:50%;transform:translateX(-50%);background:#0B101B;border:1px solid ${ringColor};color:#F8FAFC;font-family:'JetBrains Mono',monospace;font-size:10px;font-weight:700;padding:1px 6px;border-radius:4px;white-space:nowrap;box-shadow:0 4px 10px rgba(0,0,0,0.7);">
        ${soc.toFixed(1)}% · ${speedKmh.toFixed(0)}km/h
      </div>
    </div>
  `;
  return L.divIcon({
    html,
    className: 'custom-ev-marker',
    iconSize: [44, 44],
    iconAnchor: [22, 22],
  });
}

function createChargerIcon(charger, isRecommended) {
  const isFault = charger.status === 'FAULT' || charger.status === 'OFFLINE';
  let borderColor = '#10B981';
  let bgBadge = '#064E3B';
  let labelText = `${charger.max_power_kw}kW`;

  if (isFault) {
    borderColor = '#F43F5E';
    bgBadge = '#881337';
    labelText = 'FAULT';
  } else if (isRecommended) {
    borderColor = '#38BDF8';
    bgBadge = '#0369A1';
    labelText = `★ ${charger.max_power_kw}kW`;
  }

  const html = `
    <div style="position:relative;display:flex;flex-direction:column;align-items:center;">
      <div style="background:${bgBadge};border:1.5px solid ${borderColor};color:#F8FAFC;font-family:'JetBrains Mono',monospace;font-size:9px;font-weight:700;padding:1px 5px;border-radius:4px;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,0.8);">
        ${labelText}
      </div>
      <div style="width:12px;height:12px;margin-top:2px;border-radius:3px;background:#0B101B;border:2px solid ${borderColor};transform:rotate(45deg);"></div>
    </div>
  `;
  return L.divIcon({
    html,
    className: 'custom-charger-marker',
    iconSize: [64, 34],
    iconAnchor: [32, 28],
  });
}

export default function RouteElevationMap({
  route,
  telemetry,
  chargers,
  module1,
  module2,
  pickMode,
  setPickMode,
  pickedPoints,
  onMapClick,
}) {
  const [mapTheme, setMapTheme] = React.useState('dark_osm');
  const waypoints = route?.waypoints || [];
  const currentStep = telemetry?.step_index || 0;
  const recommendedCharger = module2?.recommended_charger;
  const rerouteActive = module2?.reroute_active;

  const { minElev, maxElev, coloredSegments } = useMemo(() => {
    if (!waypoints.length) {
      return { minElev: 0, maxElev: 1500, coloredSegments: [] };
    }
    const elevs = waypoints.map((w) => w.elevation_m);
    const minE = Math.min(...elevs);
    const maxE = Math.max(...elevs, minE + 60);

    const segs = [];
    for (let i = 0; i < waypoints.length - 1; i += 1) {
      const w0 = waypoints[i];
      const w1 = waypoints[i + 1];
      const avgElev = (w0.elevation_m + w1.elevation_m) / 2;
      const isTraveled = i < currentStep;
      segs.push({
        key: `${i}-${w0.lat}-${w0.lon}`,
        positions: [
          [w0.lat, w0.lon],
          [w1.lat, w1.lon],
        ],
        color: getElevationColor(avgElev, minE, maxE),
        isTraveled,
      });
    }
    return { minElev: minE, maxElev: maxE, coloredSegments: segs };
  }, [waypoints, currentStep]);

  const evIcon = useMemo(
    () =>
      createEvVehicleIcon(
        telemetry?.soc ?? 50,
        telemetry?.speed_kmh ?? 60,
        module1?.impossible_single_charge || (telemetry?.soc ?? 50) < 20
      ),
    [telemetry?.soc, telemetry?.speed_kmh, module1?.impossible_single_charge]
  );

  // Build SVG elevation profile path
  const svgProfile = useMemo(() => {
    if (!waypoints.length) return null;
    const width = 760;
    const height = 92;
    const padX = 12;
    const padY = 12;
    const usableW = width - padX * 2;
    const usableH = height - padY * 2;
    const totalDist = Math.max(1, route?.total_distance_km || 61.8);

    const coords = waypoints.map((wp) => {
      const x = padX + (wp.distance_km / totalDist) * usableW;
      const normY = (wp.elevation_m - minElev) / Math.max(20, maxElev - minElev);
      const y = padY + usableH - normY * usableH;
      return { x, y, wp };
    });

    const linePath = coords
      .map(
        (pt, i) => `${i === 0 ? 'M' : 'L'}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`
      )
      .join(' ');
    const areaPath = `${linePath} L${coords[coords.length - 1].x.toFixed(
      1
    )},${height - 4} L${coords[0].x.toFixed(1)},${height - 4} Z`;

    const currentPt =
      coords[Math.min(currentStep, coords.length - 1)] || coords[0];

    const chargerMarkers = (chargers || []).map((chg) => {
      const cx = padX + (chg.distance_along_route_km / totalDist) * usableW;
      return {
        ...chg,
        cx: Math.max(padX, Math.min(width - padX, cx)),
      };
    });

    return {
      width,
      height,
      linePath,
      areaPath,
      currentPt,
      chargerMarkers,
    };
  }, [
    waypoints,
    route?.total_distance_km,
    minElev,
    maxElev,
    currentStep,
    chargers,
  ]);

  const evLat = telemetry?.lat ?? 12.9756;
  const evLon = telemetry?.lon ?? 77.5995;

  return (
    <div className="bg-platform-navy border border-slate-800/90 rounded-2xl overflow-hidden flex flex-col shadow-premium">
      {/* Map Header Bar */}
      <div className="px-4 py-3 bg-[#0F1829] border-b border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-400 animate-pulse" />
            <span className="font-display font-bold text-xs tracking-wider uppercase text-white">
              Corridor Topography &amp; Elevation Map
            </span>
          </div>
          <span className="text-[11px] font-mono text-sky-300 bg-sky-950/70 border border-sky-500/30 px-2.5 py-0.5 rounded-md flex items-center gap-1.5 font-medium">
            <Globe className="w-3.5 h-3.5 text-sky-400" />
            {route?.name} <span className="opacity-60">({route?.country || 'Global'})</span>
          </span>
        </div>

        {/* Map-Click Route Picker Toggle + Map Style Switcher + Elevation Color Scale Legend */}
        <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400 flex-wrap">
          <div className="flex items-center bg-[#070D18] p-0.5 rounded-lg border border-slate-800 text-[10px]">
            <button
              type="button"
              onClick={() => setMapTheme('dark_osm')}
              className={`px-2.5 py-1 rounded-md transition-all ${
                mapTheme === 'dark_osm'
                  ? 'bg-sky-500 text-slate-950 font-bold shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Cockpit
            </button>
            <button
              type="button"
              onClick={() => setMapTheme('street_osm')}
              className={`px-2.5 py-1 rounded-md transition-all ${
                mapTheme === 'street_osm'
                  ? 'bg-sky-500 text-slate-950 font-bold shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Street
            </button>
            <button
              type="button"
              onClick={() => setMapTheme('satellite')}
              className={`px-2.5 py-1 rounded-md transition-all ${
                mapTheme === 'satellite'
                  ? 'bg-sky-500 text-slate-950 font-bold shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Satellite
            </button>
          </div>

          <button
            type="button"
            onClick={() => setPickMode(!pickMode)}
            className={`px-3 py-1 rounded-lg border flex items-center gap-1.5 text-[11px] font-bold transition-all shadow-sm ${
              pickMode
                ? 'bg-emerald-500 text-slate-950 border-emerald-400 animate-pulse'
                : 'bg-[#121D33] hover:bg-[#1A2947] border-slate-700 text-slate-200'
            }`}
          >
            <MousePointerClick className="w-3.5 h-3.5 text-emerald-400" />
            {pickMode
              ? pickedPoints?.origin
                ? 'Click Dest (B)...'
                : 'Click Origin (A)...'
              : 'Interactive Map Route'}
          </button>

          <div className="hidden lg:flex items-center gap-2 pl-1 text-[10px]">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#06B6D4]" />
              {minElev.toFixed(0)}m
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#F59E0B]" />
              Climb
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#F43F5E]" />
              {maxElev.toFixed(0)}m
            </span>
          </div>
        </div>
      </div>

      {/* Main Leaflet Canvas */}
      <div className="relative h-[340px] w-full">
        <MapContainer
          center={[evLat, evLon]}
          zoom={11}
          scrollWheelZoom={true}
          className={`h-full w-full z-0 ${pickMode ? 'cursor-crosshair' : ''}`}
        >
          {mapTheme === 'satellite' ? (
            <TileLayer
              key="satellite"
              attribution="Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics"
              url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
            />
          ) : (
            <TileLayer
              key={mapTheme}
              className={mapTheme === 'dark_osm' ? 'osm-dark-tiles' : ''}
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
          )}

          <MapViewportSync waypoints={waypoints} routeId={route?.id} />
          <MapClickCapture pickMode={pickMode} onMapClick={onMapClick} />

          {/* User-picked Origin / Destination Markers when clicking on Map */}
          {pickedPoints?.origin && (
            <Marker
              position={[pickedPoints.origin.lat, pickedPoints.origin.lon]}
              icon={createPinIcon('ORIGIN A', '#10B981')}
            />
          )}
          {pickedPoints?.destination && (
            <Marker
              position={[
                pickedPoints.destination.lat,
                pickedPoints.destination.lon,
              ]}
              icon={createPinIcon('DEST B', '#38BDF8')}
            />
          )}

          {/* Elevation-Colored Route Polyline Segments */}
          {coloredSegments.map((seg) => (
            <Polyline
              key={seg.key}
              positions={seg.positions}
              pathOptions={{
                color: seg.color,
                weight: seg.isTraveled ? 3 : 5,
                opacity: seg.isTraveled ? 0.38 : 0.95,
                lineCap: 'round',
              }}
            />
          ))}

          {/* Smart Charger Reroute Dashed Vector Line when Module 2 activates */}
          {rerouteActive && recommendedCharger && (
            <Polyline
              positions={[
                [evLat, evLon],
                [recommendedCharger.lat, recommendedCharger.lon],
              ]}
              pathOptions={{
                color: '#38BDF8',
                weight: 3,
                dashArray: '8, 8',
                opacity: 0.95,
              }}
            />
          )}

          {/* Fast-Charging Hub Markers */}
          {(chargers || []).map((chg) => {
            const isRec =
              recommendedCharger &&
              recommendedCharger.charger_id === chg.charger_id;
            return (
              <Marker
                key={chg.charger_id}
                position={[chg.lat, chg.lon]}
                icon={createChargerIcon(chg, isRec)}
              >
                <Popup>
                  <div className="font-mono text-xs space-y-1 min-w-[205px]">
                    <div className="flex items-center justify-between border-b border-slate-700 pb-1">
                      <span className="font-bold text-cyan-300">{chg.name}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          chg.status === 'ONLINE'
                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/40'
                            : 'bg-rose-950 text-rose-300 border border-rose-500/40'
                        }`}
                      >
                        {chg.status}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-1 text-[11px] text-slate-300 pt-1">
                      <div>
                        Power: <b className="text-white">{chg.max_power_kw} kW</b>
                      </div>
                      <div>
                        Stalls:{' '}
                        <b className="text-white">
                          {chg.available_stalls}/{chg.total_stalls}
                        </b>
                      </div>
                      <div>
                        Wait:{' '}
                        <b className="text-white">{chg.estimated_wait_min} min</b>
                      </div>
                      <div>
                        Dist:{' '}
                        <b className="text-white">
                          {chg.distance_to_charger_km} km
                        </b>
                      </div>
                      <div className="col-span-2">
                        Arrival SoC:{' '}
                        <b
                          className={
                            chg.projected_arrival_soc_pct >= 15
                              ? 'text-emerald-400'
                              : 'text-amber-400'
                          }
                        >
                          {chg.projected_arrival_soc_pct}%
                        </b>
                      </div>
                    </div>
                  </div>
                </Popup>
              </Marker>
            );
          })}

          {/* Live EV Position Marker */}
          <Marker position={[evLat, evLon]} icon={evIcon}>
            <Popup>
              <div className="font-mono text-xs space-y-1">
                <div className="font-bold text-cyan-400 border-b border-slate-700 pb-1">
                  {telemetry?.vehicle_id} · {telemetry?.segment_name}
                </div>
                <div>
                  Coords: {evLat.toFixed(4)}, {evLon.toFixed(4)}
                </div>
                <div>
                  Elevation: {telemetry?.elevation_m} m ({telemetry?.grade_pct}% grade)
                </div>
                <div>Curvature: {telemetry?.curvature_deg}°</div>
                <div>
                  Speed: {telemetry?.speed_kmh} km/h · AC: {telemetry?.ac_kw} kW
                </div>
              </div>
            </Popup>
          </Marker>
        </MapContainer>

        {/* Map-Click Instruction Banner */}
        {pickMode && (
          <div className="absolute top-3 left-14 z-[400] bg-emerald-950/95 border border-emerald-400 rounded-lg px-3 py-1.5 font-mono text-xs text-emerald-200 shadow-xl">
            {pickedPoints?.origin
              ? `Origin (A) set at ${pickedPoints.origin.lat.toFixed(3)}, ${pickedPoints.origin.lon.toFixed(3)} — Now click Destination (B) anywhere on the globe!`
              : 'Zoom out & click ANY location on the World Map to set Route Origin (A)'}
          </div>
        )}

        {/* Floating HUD Telemetry Overlay inside Map */}
        <div className="absolute bottom-3 left-3 z-[400] bg-[#0B1220]/95 backdrop-blur-md border border-slate-700/80 rounded-xl px-4 py-2.5 flex items-center gap-4 text-xs font-mono shadow-2xl">
          <div>
            <div className="text-[10px] text-slate-400 uppercase font-semibold">
              Current Segment
            </div>
            <div className="text-white font-bold truncate max-w-[175px]">
              {telemetry?.segment_name || 'Initializing...'}
            </div>
          </div>
          <div className="h-7 w-px bg-slate-700" />
          <div>
            <div className="text-[10px] text-slate-400 uppercase font-semibold">
              Elevation / Grade
            </div>
            <div className="text-sky-300 font-bold">
              {telemetry?.elevation_m?.toFixed(0)}m{' '}
              <span
                className={
                  (telemetry?.grade_pct || 0) > 4
                    ? 'text-rose-400'
                    : (telemetry?.grade_pct || 0) < -1
                    ? 'text-emerald-400'
                    : 'text-slate-400'
                }
              >
                ({(telemetry?.grade_pct || 0) >= 0 ? '+' : ''}
                {telemetry?.grade_pct?.toFixed(1)}%)
              </span>
            </div>
          </div>
          <div className="h-7 w-px bg-slate-700" />
          <div>
            <div className="text-[10px] text-slate-400 uppercase font-semibold">Curvature</div>
            <div
              className={`font-bold ${
                (telemetry?.curvature_deg || 0) > 35
                  ? 'text-amber-400'
                  : 'text-slate-200'
              }`}
            >
              {telemetry?.curvature_deg?.toFixed(1)}°
            </div>
          </div>
          <div className="h-7 w-px bg-slate-700" />
          <div>
            <div className="text-[10px] text-slate-400 uppercase font-semibold">Remaining</div>
            <div className="text-white font-bold">
              {telemetry?.remaining_distance_km?.toFixed(1)} km
            </div>
          </div>
        </div>

        {/* Active Smart Reroute HUD Banner on Map */}
        {rerouteActive && recommendedCharger && (
          <div className="absolute top-3 right-3 z-[400] bg-sky-950/95 backdrop-blur-md border border-sky-400/80 rounded-xl px-3.5 py-2 flex items-center gap-2 text-xs font-mono text-sky-200 shadow-xl">
            <Zap className="w-4 h-4 text-sky-400 shrink-0 animate-bounce" />
            <span>
              REROUTE LOCKED: <b className="text-white">{recommendedCharger.name}</b> (
              {recommendedCharger.distance_to_charger_km} km · ETA{' '}
              {recommendedCharger.eta_minutes}m)
            </span>
          </div>
        )}
      </div>

      {/* Synchronized Elevation Cross-Section Telemetry Strip */}
      {svgProfile && (
        <div className="px-4 py-3 bg-[#090F1C] border-t border-slate-800">
          <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 mb-1.5 flex-wrap gap-1">
            <span className="flex items-center gap-1.5 text-slate-200 font-semibold">
              <Mountain className="w-3.5 h-3.5 text-sky-400" />
              SRTM DEM ELEVATION PROFILE ({minElev.toFixed(0)}m →{' '}
              {maxElev.toFixed(0)}m)
            </span>
            <span>
              Traveled:{' '}
              <b className="text-slate-200">
                {telemetry?.distance_traveled_km?.toFixed(1)} km
              </b>{' '}
              / {route?.total_distance_km} km
              {' · '}
              Climb Ahead:{' '}
              <b className="text-amber-400">
                +{module1?.remaining_elevation_gain_m?.toFixed(0)}m
              </b>
              {' · '}
              Descent Ahead:{' '}
              <b className="text-emerald-400">
                -{module1?.remaining_elevation_drop_m?.toFixed(0)}m
              </b>
            </span>
          </div>

          <svg
            viewBox={`0 0 ${svgProfile.width} ${svgProfile.height}`}
            className="w-full h-[76px] overflow-visible"
          >
            <defs>
              <linearGradient id="elevAreaGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#06B6D4" stopOpacity="0.28" />
                <stop offset="55%" stopColor="#10B981" stopOpacity="0.28" />
                <stop offset="80%" stopColor="#F59E0B" stopOpacity="0.34" />
                <stop offset="100%" stopColor="#F43F5E" stopOpacity="0.42" />
              </linearGradient>
              <linearGradient id="elevStrokeGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#06B6D4" />
                <stop offset="55%" stopColor="#10B981" />
                <stop offset="80%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#F43F5E" />
              </linearGradient>
            </defs>

            <path d={svgProfile.areaPath} fill="url(#elevAreaGrad)" />
            <path
              d={svgProfile.linePath}
              fill="none"
              stroke="url(#elevStrokeGrad)"
              strokeWidth="2.4"
            />

            {svgProfile.chargerMarkers.map((chg) => {
              const isFault = chg.status === 'FAULT';
              return (
                <g key={chg.charger_id}>
                  <line
                    x1={chg.cx}
                    y1={10}
                    x2={chg.cx}
                    y2={svgProfile.height - 4}
                    stroke={isFault ? '#F43F5E' : '#10B981'}
                    strokeWidth="1"
                    strokeDasharray="2,2"
                    opacity="0.7"
                  />
                  <circle
                    cx={chg.cx}
                    cy={svgProfile.height - 6}
                    r="3.2"
                    fill={isFault ? '#F43F5E' : '#10B981'}
                  />
                </g>
              );
            })}

            <line
              x1={svgProfile.currentPt.x}
              y1={4}
              x2={svgProfile.currentPt.x}
              y2={svgProfile.height - 4}
              stroke="#38BDF8"
              strokeWidth="1.5"
            />
            <circle
              cx={svgProfile.currentPt.x}
              cy={svgProfile.currentPt.y}
              r="5.5"
              fill="#06090F"
              stroke="#38BDF8"
              strokeWidth="2.5"
            />
          </svg>
        </div>
      )}
    </div>
  );
}
