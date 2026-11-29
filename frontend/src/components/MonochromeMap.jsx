import React, { useEffect, useMemo, useState } from 'react';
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
  Mountain,
  Globe,
  MousePointerClick,
  Zap,
} from 'lucide-react';

function getMonochromeElevationColor(elevationM, minElev = 0, maxElev = 1500) {
  const ratio = Math.max(
    0,
    Math.min(1, (elevationM - minElev) / Math.max(1, maxElev - minElev))
  );
  if (ratio < 0.3) return '#888888';
  if (ratio < 0.6) return '#DDDDDD';
  return '#FFFFFF';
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

function createPinIcon(label) {
  const html = `
    <div style="display:flex;flex-direction:column;align-items:center;">
      <div style="background:#C90024;color:#FFFFFF;font-family:'Montserrat',sans-serif;font-weight:900;font-size:10px;padding:2px 7px;border-radius:2px;box-shadow:0 4px 10px rgba(0,0,0,0.9);">
        ${label}
      </div>
      <div style="width:2px;height:8px;background:#C90024;"></div>
    </div>
  `;
  return L.divIcon({
    html,
    className: 'custom-pin-marker',
    iconSize: [44, 30],
    iconAnchor: [22, 28],
  });
}

function createEvVehicleIcon(soc, speedKmh) {
  const html = `
    <div style="position:relative;width:40px;height:40px;display:flex;align-items:center;justify-content:center;">
      <div class="ev-pulse-ring" style="position:absolute;width:34px;height:34px;border-radius:9999px;background:rgba(201,0,36,0.3);border:1.5px solid #C90024;"></div>
      <div style="position:relative;z-index:10;width:18px;height:18px;border-radius:9999px;background:#0A0A0A;border:2px solid #FFFFFF;box-shadow:0 0 12px #FFFFFF;display:flex;align-items:center;justify-content:center;">
        <div style="width:6px;height:6px;border-radius:9999px;background:#C90024;"></div>
      </div>
      <div style="position:absolute;top:-22px;left:50%;transform:translateX(-50%);background:#111111;border:1px solid #C90024;color:#FFFFFF;font-family:'JetBrains Mono',monospace;font-size:9px;font-weight:800;padding:1px 6px;border-radius:2px;white-space:nowrap;box-shadow:0 4px 10px rgba(0,0,0,0.9);">
        ${soc.toFixed(1)}% · ${speedKmh.toFixed(0)}km/h
      </div>
    </div>
  `;
  return L.divIcon({
    html,
    className: 'custom-ev-marker',
    iconSize: [40, 40],
    iconAnchor: [20, 20],
  });
}

function createChargerIcon(charger, isRecommended) {
  const isFault = charger.status === 'FAULT' || charger.status === 'OFFLINE';
  const labelText = isFault ? 'FAULT' : isRecommended ? `★ ${charger.max_power_kw}kW` : `${charger.max_power_kw}kW`;
  const bg = isFault ? '#C90024' : isRecommended ? '#FFFFFF' : '#111111';
  const text = isFault ? '#FFFFFF' : isRecommended ? '#000000' : '#DDDDDD';
  const border = isFault ? '#C90024' : isRecommended ? '#FFFFFF' : '#383838';

  const html = `
    <div style="position:relative;display:flex;flex-direction:column;align-items:center;">
      <div style="background:${bg};border:1px solid ${border};color:${text};font-family:'JetBrains Mono',monospace;font-size:9px;font-weight:900;padding:1px 5px;border-radius:2px;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,0.9);">
        ${labelText}
      </div>
      <div style="width:8px;height:8px;margin-top:2px;border-radius:1px;background:#111111;border:1.5px solid ${border};transform:rotate(45deg);"></div>
    </div>
  `;
  return L.divIcon({
    html,
    className: 'custom-charger-marker',
    iconSize: [54, 30],
    iconAnchor: [27, 24],
  });
}

export default function MonochromeMap({
  route,
  telemetry,
  chargers,
  module1,
  module2,
  pickMode,
  setPickMode,
  pickedPoints,
  onMapClick,
  heightClass = 'h-[440px]',
}) {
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
        color: getMonochromeElevationColor(avgElev, minE, maxE),
        isTraveled,
      });
    }
    return { minElev: minE, maxElev: maxE, coloredSegments: segs };
  }, [waypoints, currentStep]);

  const evIcon = useMemo(
    () =>
      createEvVehicleIcon(
        telemetry?.soc ?? 50,
        telemetry?.speed_kmh ?? 60
      ),
    [telemetry?.soc, telemetry?.speed_kmh]
  );

  const svgProfile = useMemo(() => {
    if (!waypoints.length) return null;
    const width = 800;
    const height = 90;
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
    <div className="bg-[#111111] border border-[#262626] rounded-[3px] overflow-hidden flex flex-col shadow-2xl">
      {/* Header Bar */}
      <div className="px-5 py-3.5 bg-[#0D0D0D] border-b border-[#262626] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="w-2 h-2 rounded-full bg-[#C90024] animate-pulse" />
          <span className="font-display font-black italic text-xs uppercase tracking-widest text-white">
            TACTICAL ELEVATION &amp; ROUTE MAP
          </span>
          <span className="text-[11px] font-mono text-white bg-[#1C1C1C] border border-[#383838] px-2.5 py-0.5 rounded-[2px] flex items-center gap-1.5 font-bold">
            <Globe className="w-3.5 h-3.5 text-[#C90024]" />
            {route?.name} <span className="text-[#AAAAAA]">({route?.country || 'Global'})</span>
          </span>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono text-[#AAAAAA]">
          {setPickMode && (
            <button
              type="button"
              onClick={() => setPickMode(!pickMode)}
              className={`px-3 py-1 rounded-[2px] border flex items-center gap-1.5 font-bold tracking-wider uppercase transition-all ${
                pickMode
                  ? 'bg-[#C90024] text-white border-[#C90024]'
                  : 'bg-[#1C1C1C] hover:bg-[#262626] border-[#383838] text-white'
              }`}
            >
              <MousePointerClick className="w-3.5 h-3.5" />
              {pickMode
                ? pickedPoints?.origin
                  ? 'Click Dest (B)...'
                  : 'Click Origin (A)...'
                : 'Interactive Route Picker'}
            </button>
          )}

          <div className="hidden sm:flex items-center gap-2 text-[10px]">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#888888]" />
              {minElev.toFixed(0)}m
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#DDDDDD]" />
              Climb
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#FFFFFF]" />
              {maxElev.toFixed(0)}m
            </span>
          </div>
        </div>
      </div>

      {/* Main Leaflet Canvas */}
      <div className={`relative ${heightClass} w-full bg-[#0A0A0A]`}>
        <MapContainer
          center={[evLat, evLon]}
          zoom={11}
          scrollWheelZoom={true}
          className={`h-full w-full z-0 ${pickMode ? 'cursor-crosshair' : ''}`}
        >
          <TileLayer
            key="tactical_osm"
            className="osm-monochrome-tiles"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <MapViewportSync waypoints={waypoints} routeId={route?.id} />
          {onMapClick && <MapClickCapture pickMode={pickMode} onMapClick={onMapClick} />}

          {/* User-picked Origin / Destination Markers */}
          {pickedPoints?.origin && (
            <Marker
              position={[pickedPoints.origin.lat, pickedPoints.origin.lon]}
              icon={createPinIcon('ORIGIN A')}
            />
          )}
          {pickedPoints?.destination && (
            <Marker
              position={[pickedPoints.destination.lat, pickedPoints.destination.lon]}
              icon={createPinIcon('DEST B')}
            />
          )}

          {/* Route Polyline Segments */}
          {coloredSegments.map((seg) => (
            <Polyline
              key={seg.key}
              positions={seg.positions}
              pathOptions={{
                color: seg.color,
                weight: seg.isTraveled ? 2.5 : 5,
                opacity: seg.isTraveled ? 0.35 : 0.95,
                lineCap: 'round',
              }}
            />
          ))}

          {/* Smart Charger Reroute Dashed Vector Line */}
          {rerouteActive && recommendedCharger && (
            <Polyline
              positions={[
                [evLat, evLon],
                [recommendedCharger.lat, recommendedCharger.lon],
              ]}
              pathOptions={{
                color: '#C90024',
                weight: 2.5,
                dashArray: '6, 6',
                opacity: 0.95,
              }}
            />
          )}

          {/* Charging Station Markers */}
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
                  <div className="font-mono text-xs space-y-1 min-w-[200px]">
                    <div className="flex items-center justify-between border-b border-[#333333] pb-1">
                      <span className="font-bold text-white">{chg.name}</span>
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#C90024] text-white">
                        {chg.status}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-1 text-[11px] text-[#DDDDDD] pt-1">
                      <div>Power: <b className="text-white">{chg.max_power_kw} kW</b></div>
                      <div>Stalls: <b className="text-white">{chg.available_stalls}/{chg.total_stalls}</b></div>
                      <div>Wait: <b className="text-white">{chg.estimated_wait_min} min</b></div>
                      <div>Dist: <b className="text-white">{chg.distance_to_charger_km} km</b></div>
                      <div className="col-span-2">
                        Arr SoC: <b className="text-white">{chg.projected_arrival_soc_pct}%</b>
                      </div>
                    </div>
                  </div>
                </Popup>
              </Marker>
            );
          })}

          {/* Vehicle Marker */}
          <Marker position={[evLat, evLon]} icon={evIcon}>
            <Popup>
              <div className="font-mono text-xs space-y-1 text-white">
                <div className="font-bold border-b border-[#333333] pb-1 text-[#C90024]">
                  {telemetry?.vehicle_id} · {telemetry?.segment_name}
                </div>
                <div>Coords: {evLat.toFixed(4)}, {evLon.toFixed(4)}</div>
                <div>Elevation: {telemetry?.elevation_m}m ({telemetry?.grade_pct}% grade)</div>
                <div>Speed: {telemetry?.speed_kmh} km/h · AC: {telemetry?.ac_kw} kW</div>
              </div>
            </Popup>
          </Marker>
        </MapContainer>

        {/* Floating Telemetry HUD */}
        <div className="absolute bottom-3 left-3 z-[400] bg-[#0A0A0A]/95 backdrop-blur-md border border-[#383838] rounded-[2px] px-4 py-2.5 flex items-center gap-4 text-xs font-mono shadow-2xl">
          <div>
            <div className="text-[10px] text-[#777777] uppercase font-bold">Segment</div>
            <div className="text-white font-bold truncate max-w-[150px]">
              {telemetry?.segment_name || 'In Transit'}
            </div>
          </div>
          <div className="h-6 w-px bg-[#262626]" />
          <div>
            <div className="text-[10px] text-[#777777] uppercase font-bold">Elevation</div>
            <div className="text-white font-bold">
              {telemetry?.elevation_m?.toFixed(0)}m ({telemetry?.grade_pct >= 0 ? `+${telemetry?.grade_pct?.toFixed(1)}%` : `${telemetry?.grade_pct?.toFixed(1)}%`})
            </div>
          </div>
          <div className="h-6 w-px bg-[#262626]" />
          <div>
            <div className="text-[10px] text-[#777777] uppercase font-bold">Remaining</div>
            <div className="text-white font-bold">
              {telemetry?.remaining_distance_km?.toFixed(1)} km
            </div>
          </div>
        </div>

        {/* Active Smart Reroute HUD */}
        {rerouteActive && recommendedCharger && (
          <div className="absolute top-3 right-3 z-[400] bg-[#C90024] text-white rounded-[2px] px-4 py-2 flex items-center gap-2 text-xs font-mono font-bold shadow-2xl">
            <Zap className="w-4 h-4 fill-white" />
            <span>
              REROUTE: {recommendedCharger.name} ({recommendedCharger.distance_to_charger_km}km)
            </span>
          </div>
        )}
      </div>

      {/* Synchronized Elevation Cross-Section */}
      {svgProfile && (
        <div className="px-5 py-3.5 bg-[#0D0D0D] border-t border-[#262626]">
          <div className="flex items-center justify-between text-[11px] font-mono text-[#AAAAAA] mb-2 flex-wrap gap-1">
            <span className="flex items-center gap-1.5 text-white font-bold uppercase tracking-wider">
              <Mountain className="w-4 h-4 text-[#C90024]" />
              SRTM DEM ELEVATION PROFILE ({minElev.toFixed(0)}m → {maxElev.toFixed(0)}m)
            </span>
            <span>
              Traveled: <b className="text-white">{telemetry?.distance_traveled_km?.toFixed(1)} km</b> / {route?.total_distance_km} km
              {' · '}
              Climb Ahead: <b className="text-white">+{module1?.remaining_elevation_gain_m?.toFixed(0)}m</b>
            </span>
          </div>

          <svg
            viewBox={`0 0 ${svgProfile.width} ${svgProfile.height}`}
            className="w-full h-[76px] overflow-visible"
          >
            <defs>
              <linearGradient id="monoElevGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#C90024" stopOpacity="0.4" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.05" />
              </linearGradient>
            </defs>

            <path d={svgProfile.areaPath} fill="url(#monoElevGrad)" />
            <path
              d={svgProfile.linePath}
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="2"
            />

            {svgProfile.chargerMarkers.map((chg) => (
              <g key={chg.charger_id}>
                <line
                  x1={chg.cx}
                  y1={8}
                  x2={chg.cx}
                  y2={svgProfile.height - 4}
                  stroke="#C90024"
                  strokeWidth="1.5"
                  strokeDasharray="2,2"
                />
                <circle
                  cx={chg.cx}
                  cy={svgProfile.height - 6}
                  r="3.5"
                  fill="#C90024"
                />
              </g>
            ))}

            <line
              x1={svgProfile.currentPt.x}
              y1={4}
              x2={svgProfile.currentPt.x}
              y2={svgProfile.height - 4}
              stroke="#FFFFFF"
              strokeWidth="1.5"
            />
            <circle
              cx={svgProfile.currentPt.x}
              cy={svgProfile.currentPt.y}
              r="4.5"
              fill="#C90024"
              stroke="#FFFFFF"
              strokeWidth="2"
            />
          </svg>
        </div>
      )}
    </div>
  );
}