import React, { useState, useEffect } from 'react';
import { 
  MapContainer, 
  TileLayer, 
  GeoJSON, 
  Marker, 
  Popup, 
  Circle,
  useMap,
  useMapEvents 
} from 'react-leaflet';
import L from 'leaflet';
import { 
  Building2, 
  Layers, 
  Eye, 
  EyeOff, 
  MapPin, 
  CloudRain,
  Radio,
  Sliders,
  Maximize2
} from 'lucide-react';

// Fix standard Leaflet default icon path
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

// Custom HTML Icons for Infrastructure POIs
const createCustomPoiIcon = (type, emoji, color) => {
  return L.divIcon({
    className: 'custom-poi-marker-container',
    html: `
      <div style="
        background: ${color};
        width: 30px;
        height: 30px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        border: 2px solid white;
        box-shadow: 0 4px 10px rgba(0,0,0,0.5);
        font-size: 14px;
      ">
        ${emoji}
      </div>
    `,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -18]
  });
};

const hospitalIcon = createCustomPoiIcon('hospital', '🏥', '#ef4444');
const roadIcon = createCustomPoiIcon('major_road', '🛣️', '#f59e0b');
const metroIcon = createCustomPoiIcon('metro', '🚇', '#3b82f6');
const pumpIcon = createCustomPoiIcon('pumping_station', '⚙️', '#8b5cf6');
const schoolIcon = createCustomPoiIcon('school', '🏫', '#10b981');
const powerIcon = createCustomPoiIcon('power_substation', '⚡', '#eab308');

const createAwsGaugeIcon = (station) => {
  const isHeavy = station.rainfall_rate_mm_hr >= 64.5;
  const isBurst = station.rainfall_rate_mm_hr >= 80.0;
  return L.divIcon({
    className: 'custom-aws-gauge-container',
    html: `
      <div style="
        background: ${isHeavy ? 'rgba(220, 38, 38, 0.95)' : 'rgba(15, 23, 42, 0.95)'};
        color: white;
        border: 2px solid ${isHeavy ? '#ef4444' : '#06b6d4'};
        padding: 3px 6px;
        border-radius: 6px;
        font-size: 11px;
        font-weight: 700;
        font-family: 'JetBrains Mono', monospace;
        box-shadow: 0 3px 8px rgba(0,0,0,0.6);
        white-space: nowrap;
        display: flex;
        align-items: center;
        gap: 4px;
        ${isHeavy ? 'animation: alert-pulse 1.5s infinite;' : ''}
      ">
        <span>🌧️</span>
        <span>${station.rainfall_rate_mm_hr.toFixed(1)} mm/h</span>
      </div>
    `,
    iconSize: [80, 26],
    iconAnchor: [40, 13],
    popupAnchor: [0, -14]
  });
};

// Map click listener for localized cloudburst painting
function MapClickObserver({ onMapClick }) {
  useMapEvents({
    click(e) {
      if (onMapClick) {
        onMapClick(e.latlng.lat, e.latlng.lng);
      }
    },
  });
  return null;
}

export default function MapDashboard({
  gridGeojson,
  cells,
  facilities,
  stations,
  selectedCellId,
  onSelectCell,
  onMapClickCloudburst,
  isCloudburstPainterActive
}) {
  const [showGrid, setShowGrid] = useState(true);
  const [showBuffers, setShowBuffers] = useState(true);
  const [showFacilities, setShowFacilities] = useState(true);
  const [showStations, setShowStations] = useState(true);
  const [colorMode, setColorMode] = useState('flood_prob'); // 'flood_prob' or 'impact_score'
  const [basemap, setBasemap] = useState('dark'); // 'dark' or 'osm' or 'satellite'

  // Color generator for 250m grid polygons
  const getCellFillColor = (props) => {
    if (colorMode === 'impact_score') {
      const score = props.impact_score || 0;
      if (score >= 0.80) return '#dc2626'; // Red
      if (score >= 0.50) return '#ea580c'; // Orange
      if (score >= 0.25) return '#d97706'; // Amber
      if (score > 0.05) return '#22c55e'; // Green
      return '#334155'; // Neutral
    } else {
      // Flood Probability mode
      const prob = props.flood_probability || 0;
      if (prob >= 0.80) return '#ef4444'; // Severe Red
      if (prob >= 0.60) return '#f97316'; // High Orange
      if (prob >= 0.30) return '#f59e0b'; // Moderate Yellow
      return '#10b981'; // Low Green
    }
  };

  const getCellOpacity = (props) => {
    const isSelected = props.cell_id === selectedCellId;
    if (isSelected) return 0.85;
    const prob = props.flood_probability || 0;
    if (prob >= 0.80) return 0.75;
    if (prob >= 0.60) return 0.60;
    if (prob >= 0.30) return 0.45;
    return 0.25;
  };

  const styleGridFeature = (feature) => {
    const props = feature.properties || {};
    const isSelected = props.cell_id === selectedCellId;
    return {
      fillColor: getCellFillColor(props),
      weight: isSelected ? 3 : 1,
      opacity: isSelected ? 1.0 : 0.6,
      color: isSelected ? '#38bdf8' : '#1e293b',
      fillOpacity: getCellOpacity(props),
    };
  };

  const onEachCellFeature = (feature, layer) => {
    const props = feature.properties || {};
    layer.on({
      click: () => {
        onSelectCell(props.cell_id);
      },
      mouseover: (e) => {
        const l = e.target;
        l.setStyle({
          weight: 2,
          color: '#38bdf8',
          fillOpacity: Math.min(1.0, (props.flood_probability || 0.3) + 0.3),
        });
      },
      mouseout: (e) => {
        const l = e.target;
        l.setStyle(styleGridFeature(feature));
      },
    });
  };

  const getTileLayerUrl = () => {
    if (basemap === 'satellite') {
      return 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
    }
    if (basemap === 'osm') {
      return 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
    }
    // Dark Canvas
    return 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';
  };

  return (
    <div className="relative w-full h-[calc(100vh-105px)] bg-slate-950 overflow-hidden">
      
      {/* Cloudburst Painter Active Notification */}
      {isCloudburstPainterActive && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[1000] bg-cyan-500 text-slate-950 font-bold px-4 py-1.5 rounded-full shadow-lg shadow-cyan-500/50 flex items-center gap-2 text-xs animate-bounce border-2 border-white">
          <CloudRain className="w-4 h-4" />
          Click anywhere on the map to paint a 90 mm/hr Cloudburst!
        </div>
      )}

      {/* Floating Map Legend & Layer Controls */}
      <div className="absolute top-4 right-4 z-[900] flex flex-col gap-2 pointer-events-auto">
        
        {/* Layer Toggles Card */}
        <div className="glass-card p-3 text-xs w-60 border-slate-700/80">
          <div className="flex items-center justify-between font-bold text-white mb-2 pb-1.5 border-b border-slate-700">
            <span className="flex items-center gap-1.5 font-heading">
              <Layers className="w-3.5 h-3.5 text-cyan-400" /> GIS Layers & Overlay
            </span>
          </div>

          <div className="space-y-1.5 text-slate-300">
            <label className="flex items-center justify-between cursor-pointer hover:text-white">
              <span>250m Spatial Grid</span>
              <input 
                type="checkbox" 
                checked={showGrid} 
                onChange={(e) => setShowGrid(e.target.checked)} 
                className="rounded accent-cyan-500 cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer hover:text-white">
              <span>Critical Facilities (500m)</span>
              <input 
                type="checkbox" 
                checked={showFacilities} 
                onChange={(e) => setShowFacilities(e.target.checked)} 
                className="rounded accent-cyan-500 cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer hover:text-white">
              <span>Infrastructure 500m Buffers</span>
              <input 
                type="checkbox" 
                checked={showBuffers} 
                onChange={(e) => setShowBuffers(e.target.checked)} 
                className="rounded accent-cyan-500 cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer hover:text-white">
              <span>IMD Weather Gauges</span>
              <input 
                type="checkbox" 
                checked={showStations} 
                onChange={(e) => setShowStations(e.target.checked)} 
                className="rounded accent-cyan-500 cursor-pointer"
              />
            </label>
          </div>

          {/* Color Mode Switcher */}
          <div className="mt-3 pt-2 border-t border-slate-800">
            <span className="text-[10px] text-slate-400 block mb-1 font-semibold uppercase tracking-wider">Choropleth Mode:</span>
            <div className="grid grid-cols-2 gap-1 bg-slate-900 p-1 rounded border border-slate-800">
              <button
                onClick={() => setColorMode('flood_prob')}
                className={`py-1 text-[10px] font-bold rounded transition ${
                  colorMode === 'flood_prob' ? 'bg-cyan-500 text-slate-950 shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                Flood Prob %
              </button>
              <button
                onClick={() => setColorMode('impact_score')}
                className={`py-1 text-[10px] font-bold rounded transition ${
                  colorMode === 'impact_score' ? 'bg-cyan-500 text-slate-950 shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                Impact Score
              </button>
            </div>
          </div>

          {/* Basemap Switcher */}
          <div className="mt-2 pt-2 border-t border-slate-800">
            <span className="text-[10px] text-slate-400 block mb-1 font-semibold uppercase tracking-wider">Basemap:</span>
            <div className="grid grid-cols-3 gap-1 text-[10px] font-medium text-center">
              <button
                onClick={() => setBasemap('dark')}
                className={`py-0.5 rounded border ${basemap === 'dark' ? 'border-cyan-400 text-cyan-400 bg-cyan-950/40' : 'border-slate-800 text-slate-400'}`}
              >
                Dark
              </button>
              <button
                onClick={() => setBasemap('satellite')}
                className={`py-0.5 rounded border ${basemap === 'satellite' ? 'border-cyan-400 text-cyan-400 bg-cyan-950/40' : 'border-slate-800 text-slate-400'}`}
              >
                Satellite
              </button>
              <button
                onClick={() => setBasemap('osm')}
                className={`py-0.5 rounded border ${basemap === 'osm' ? 'border-cyan-400 text-cyan-400 bg-cyan-950/40' : 'border-slate-800 text-slate-400'}`}
              >
                OSM
              </button>
            </div>
          </div>

        </div>

        {/* Risk Color Legend */}
        <div className="glass-card p-2.5 text-xs w-60 border-slate-700/80">
          <span className="text-[10px] text-slate-400 block mb-1.5 font-bold uppercase tracking-wider">
            {colorMode === 'flood_prob' ? 'Waterlogging Risk Level' : 'Infrastructure Impact Score'}
          </span>
          <div className="space-y-1 text-[11px]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded bg-red-500 ring-1 ring-red-300 inline-block" />
                <span className="text-slate-200 font-semibold">{colorMode === 'flood_prob' ? 'Severe Risk' : 'Critical Impact'}</span>
              </div>
              <span className="font-mono text-red-400 font-bold">{colorMode === 'flood_prob' ? '≥ 80%' : '≥ 0.80'}</span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded bg-orange-500 ring-1 ring-orange-300 inline-block" />
                <span className="text-slate-200 font-semibold">{colorMode === 'flood_prob' ? 'High Risk' : 'High Impact'}</span>
              </div>
              <span className="font-mono text-orange-400 font-bold">{colorMode === 'flood_prob' ? '60% - 79%' : '0.50 - 0.79'}</span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded bg-amber-500 ring-1 ring-amber-300 inline-block" />
                <span className="text-slate-200 font-semibold">{colorMode === 'flood_prob' ? 'Moderate Risk' : 'Moderate Impact'}</span>
              </div>
              <span className="font-mono text-amber-400 font-bold">{colorMode === 'flood_prob' ? '30% - 59%' : '0.25 - 0.49'}</span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded bg-emerald-500 ring-1 ring-emerald-300 inline-block" />
                <span className="text-slate-200 font-semibold">{colorMode === 'flood_prob' ? 'Low Risk' : 'Low Impact'}</span>
              </div>
              <span className="font-mono text-emerald-400 font-bold">{colorMode === 'flood_prob' ? '< 30%' : '< 0.25'}</span>
            </div>
          </div>
        </div>

      </div>

      {/* Leaflet Map Canvas */}
      <MapContainer
        center={[22.565, 88.365]} // Kolkata Center
        zoom={13}
        maxZoom={18}
        minZoom={11}
        scrollWheelZoom={true}
        className="w-full h-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://carto.com/">CARTO</a> | Kolkata Municipal Corp'
          url={getTileLayerUrl()}
        />

        <MapClickObserver onMapClick={onMapClickCloudburst} />

        {/* 250m x 250m Grid Polygons */}
        {showGrid && gridGeojson && (
          <GeoJSON
            key={`grid-${colorMode}-${selectedCellId}-${basemap}`}
            data={gridGeojson}
            style={styleGridFeature}
            onEachFeature={onEachCellFeature}
          />
        )}

        {/* 500m Infrastructure Buffer Circles */}
        {showBuffers && showFacilities && facilities?.map((fac) => (
          <Circle
            key={`buffer-${fac.id}`}
            center={[fac.lat, fac.lon]}
            radius={fac.facility_type === 'major_road' ? 350 : 500}
            pathOptions={{
              color: fac.facility_type === 'hospital' ? '#ef4444' : fac.facility_type === 'major_road' ? '#f59e0b' : '#3b82f6',
              weight: 1,
              dashArray: '4, 6',
              fillColor: fac.facility_type === 'hospital' ? '#ef4444' : '#3b82f6',
              fillOpacity: 0.06,
            }}
          />
        ))}

        {/* Critical Infrastructure POI Markers */}
        {showFacilities && facilities?.map((fac) => {
          let icon = hospitalIcon;
          if (fac.facility_type === 'major_road') icon = roadIcon;
          else if (fac.facility_type === 'metro') icon = metroIcon;
          else if (fac.facility_type === 'pumping_station') icon = pumpIcon;
          else if (fac.facility_type === 'school') icon = schoolIcon;
          else if (fac.facility_type === 'power_substation') icon = powerIcon;

          return (
            <Marker
              key={fac.id}
              position={[fac.lat, fac.lon]}
              icon={icon}
            >
              <Popup>
                <div className="p-1 max-w-xs text-xs space-y-1">
                  <div className="font-bold text-sm text-cyan-400 flex items-center gap-1">
                    <span>{fac.name}</span>
                  </div>
                  <div className="text-slate-300">
                    <span className="text-slate-400">Type: </span>
                    <span className="font-semibold uppercase text-white">{fac.facility_type.replace('_', ' ')}</span>
                  </div>
                  <div className="text-slate-300">
                    <span className="text-slate-400">Ward: </span>
                    <span className="font-semibold text-white">{fac.ward_no} ({fac.ward_name})</span>
                  </div>
                  <div className="text-slate-300">
                    <span className="text-slate-400">Criticality Weight: </span>
                    <span className="font-mono font-bold text-amber-400">{(fac.criticality_weight * 100).toFixed(0)}%</span>
                  </div>
                  {fac.contact_person && (
                    <div className="text-slate-400 text-[11px] pt-1 border-t border-slate-700">
                      Emergency: <span className="text-slate-200 font-semibold">{fac.contact_person} ({fac.contact_phone})</span>
                    </div>
                  )}
                </div>
              </Popup>
            </Marker>
          );
        })}

        {/* IMD AWS Telemetry Markers */}
        {showStations && stations?.map((station) => (
          <Marker
            key={station.station_id}
            position={[station.lat, station.lon]}
            icon={createAwsGaugeIcon(station)}
          >
            <Popup>
              <div className="p-1 max-w-xs text-xs space-y-1">
                <div className="font-bold text-sm text-cyan-400 flex items-center gap-1">
                  <CloudRain className="w-4 h-4" />
                  <span>{station.station_name}</span>
                </div>
                <div className="text-slate-300">
                  <span className="text-slate-400">Current Rate: </span>
                  <span className="font-mono font-bold text-white text-sm">{station.rainfall_rate_mm_hr.toFixed(1)} mm/hr</span>
                </div>
                <div className="text-slate-300">
                  <span className="text-slate-400">1h Accumulation: </span>
                  <span className="font-mono text-white">{station.rainfall_1h_mm.toFixed(1)} mm</span>
                </div>
                <div className="text-slate-300">
                  <span className="text-slate-400">3h Accumulation: </span>
                  <span className="font-mono text-white">{station.rainfall_3h_mm.toFixed(1)} mm</span>
                </div>
                {station.is_heavy && (
                  <div className="bg-red-500/20 text-red-300 border border-red-500/40 px-2 py-1 rounded font-bold text-[11px] uppercase mt-1">
                    ⚡ IMD Heavy Rainfall Threshold Exceeded (&gt;64.5 mm/hr)
                  </div>
                )}
              </div>
            </Popup>
          </Marker>
        ))}

      </MapContainer>

    </div>
  );
}
