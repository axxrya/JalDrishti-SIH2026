import React, { useState } from 'react';
import { 
  MapContainer, 
  TileLayer, 
  GeoJSON, 
  Marker, 
  Popup, 
  Circle,
  useMapEvents 
} from 'react-leaflet';
import L from 'leaflet';
import { 
  Layers, 
  MapPin, 
  CloudRain, 
  Building2, 
  Waves,
  Eye,
  Sliders,
  CheckSquare,
  Square
} from 'lucide-react';

// Fix standard Leaflet default icon URL
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

// Custom POI HTML Icons with SVGs
const createPoiIcon = (type, emoji, bgColor) => {
  return L.divIcon({
    className: 'custom-poi-marker',
    html: `
      <div style="
        background: ${bgColor};
        width: 32px;
        height: 32px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        border: 2px solid #ffffff;
        box-shadow: 0 4px 12px rgba(0,0,0,0.6);
        font-size: 15px;
        cursor: pointer;
      ">
        ${emoji}
      </div>
    `,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -18]
  });
};

const hospitalIcon = createPoiIcon('hospital', '🏥', '#ef4444');
const roadIcon = createPoiIcon('major_road', '🛣️', '#f59e0b');
const metroIcon = createPoiIcon('metro', '🚇', '#3b82f6');
const pumpIcon = createPoiIcon('pumping_station', '⚙️', '#8b5cf6');
const schoolIcon = createPoiIcon('school', '🏫', '#10b981');
const powerIcon = createPoiIcon('power_substation', '⚡', '#eab308');

const createAwsGaugeIcon = (station) => {
  const isHeavy = station.rainfall_rate_mm_hr >= 64.5;
  return L.divIcon({
    className: 'custom-aws-gauge',
    html: `
      <div style="
        background: ${isHeavy ? 'rgba(220, 38, 38, 0.95)' : 'rgba(15, 23, 42, 0.92)'};
        color: white;
        border: 2px solid ${isHeavy ? '#ef4444' : '#06b6d4'};
        padding: 3px 7px;
        border-radius: 6px;
        font-size: 11px;
        font-weight: 700;
        font-family: 'JetBrains Mono', monospace;
        box-shadow: 0 4px 10px rgba(0,0,0,0.7);
        white-space: nowrap;
        display: flex;
        align-items: center;
        gap: 4px;
        cursor: pointer;
      ">
        <span>🌧️</span>
        <span>${station.rainfall_rate_mm_hr.toFixed(1)} mm/h</span>
      </div>
    `,
    iconSize: [85, 26],
    iconAnchor: [42, 13],
    popupAnchor: [0, -15]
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
  facilities,
  stations,
  selectedCellId,
  onSelectCell,
  onMapClickCloudburst,
  isCloudburstPainterActive
}) {
  // Layer toggles
  const [showGrid, setShowGrid] = useState(true);
  const [showBuffers, setShowBuffers] = useState(true);
  const [showFacilities, setShowFacilities] = useState(true);
  const [showStations, setShowStations] = useState(true);
  const [colorMode, setColorMode] = useState('flood_prob'); // 'flood_prob' or 'impact_score'
  const [basemap, setBasemap] = useState('dark'); // 'dark', 'satellite', 'osm'

  // Dynamic Color calculation for 250m cells
  const getCellFillColor = (props) => {
    if (colorMode === 'impact_score') {
      const score = props.impact_score || 0;
      if (score >= 0.80) return '#ef4444'; // Red
      if (score >= 0.50) return '#f97316'; // Orange
      if (score >= 0.25) return '#f59e0b'; // Amber
      if (score > 0.05) return '#10b981'; // Green
      return '#334155'; // Neutral Slate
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
    if (isSelected) return 0.88;
    const prob = props.flood_probability || 0;
    if (prob >= 0.80) return 0.78;
    if (prob >= 0.60) return 0.65;
    if (prob >= 0.30) return 0.50;
    return 0.28;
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
          weight: 2.5,
          color: '#38bdf8',
          fillOpacity: Math.min(1.0, (props.flood_probability || 0.3) + 0.35),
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
    return 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';
  };

  return (
    <div className="relative w-full h-full min-h-[550px] bg-slate-950 rounded-xl overflow-hidden border border-white/10 shadow-2xl">
      
      {/* Cloudburst Painter Active Banner */}
      {isCloudburstPainterActive && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[1000] bg-cyan-500 text-slate-950 font-bold px-4 py-1.5 rounded-full shadow-lg shadow-cyan-500/50 flex items-center gap-2 text-xs animate-bounce border-2 border-white">
          <CloudRain className="w-4 h-4" />
          Click anywhere on the map to paint a 90 mm/hr Cloudburst!
        </div>
      )}

      {/* Floating Layer Controls & Legend Drawer */}
      <div className="absolute top-4 right-4 z-[900] flex flex-col gap-2.5 max-w-[260px] pointer-events-auto">
        
        {/* Layer Controls Card */}
        <div className="glass-panel p-3 text-xs bg-[#0b1120]/90 backdrop-blur-md border border-white/15 shadow-xl">
          <div className="flex items-center justify-between font-bold text-white mb-2 pb-1.5 border-b border-white/10">
            <span className="flex items-center gap-1.5 font-heading">
              <Layers className="w-4 h-4 text-cyan-400" /> Map GIS Layers
            </span>
          </div>

          <div className="space-y-1.5 text-slate-300">
            <label className="flex items-center justify-between cursor-pointer hover:text-white select-none">
              <span>250m Spatial Grid</span>
              <input 
                type="checkbox" 
                checked={showGrid} 
                onChange={(e) => setShowGrid(e.target.checked)} 
                className="rounded accent-cyan-500 cursor-pointer h-4 w-4"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer hover:text-white select-none">
              <span>Critical Facilities (POIs)</span>
              <input 
                type="checkbox" 
                checked={showFacilities} 
                onChange={(e) => setShowFacilities(e.target.checked)} 
                className="rounded accent-cyan-500 cursor-pointer h-4 w-4"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer hover:text-white select-none">
              <span>500m Impact Buffers</span>
              <input 
                type="checkbox" 
                checked={showBuffers} 
                onChange={(e) => setShowBuffers(e.target.checked)} 
                className="rounded accent-cyan-500 cursor-pointer h-4 w-4"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer hover:text-white select-none">
              <span>IMD Weather Gauges</span>
              <input 
                type="checkbox" 
                checked={showStations} 
                onChange={(e) => setShowStations(e.target.checked)} 
                className="rounded accent-cyan-500 cursor-pointer h-4 w-4"
              />
            </label>
          </div>

          {/* Choropleth Mode */}
          <div className="mt-3 pt-2 border-t border-white/10">
            <span className="text-[10px] text-slate-400 block mb-1 font-semibold uppercase tracking-wider">
              Choropleth Coloring:
            </span>
            <div className="grid grid-cols-2 gap-1 bg-slate-950 p-1 rounded border border-white/10">
              <button
                onClick={() => setColorMode('flood_prob')}
                className={`py-1 text-[10px] font-bold rounded transition ${
                  colorMode === 'flood_prob' 
                    ? 'bg-cyan-500 text-slate-950 shadow' 
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Flood Prob %
              </button>
              <button
                onClick={() => setColorMode('impact_score')}
                className={`py-1 text-[10px] font-bold rounded transition ${
                  colorMode === 'impact_score' 
                    ? 'bg-cyan-500 text-slate-950 shadow' 
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Impact Score
              </button>
            </div>
          </div>

          {/* Basemap Tiles */}
          <div className="mt-2.5 pt-2 border-t border-white/10">
            <span className="text-[10px] text-slate-400 block mb-1 font-semibold uppercase tracking-wider">
              Basemap Tiles:
            </span>
            <div className="grid grid-cols-3 gap-1 text-[10px] font-medium text-center">
              <button
                onClick={() => setBasemap('dark')}
                className={`py-1 rounded border transition ${
                  basemap === 'dark' 
                    ? 'border-cyan-400 text-cyan-400 bg-cyan-950/50 font-bold' 
                    : 'border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                Dark
              </button>
              <button
                onClick={() => setBasemap('satellite')}
                className={`py-1 rounded border transition ${
                  basemap === 'satellite' 
                    ? 'border-cyan-400 text-cyan-400 bg-cyan-950/50 font-bold' 
                    : 'border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                Satellite
              </button>
              <button
                onClick={() => setBasemap('osm')}
                className={`py-1 rounded border transition ${
                  basemap === 'osm' 
                    ? 'border-cyan-400 text-cyan-400 bg-cyan-950/50 font-bold' 
                    : 'border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                OSM
              </button>
            </div>
          </div>

        </div>

        {/* Legend Card */}
        <div className="glass-panel p-3 text-xs bg-[#0b1120]/90 backdrop-blur-md border border-white/15 shadow-xl">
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
          attribution='&copy; CARTO | KMC GIS'
          url={getTileLayerUrl()}
        />

        <MapClickObserver onMapClick={onMapClickCloudburst} />

        {/* 250m x 250m Grid Polygons */}
        {showGrid && gridGeojson && (
          <GeoJSON
            key={`grid-${colorMode}-${selectedCellId}-${basemap}-${showGrid}`}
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
              weight: 1.5,
              dashArray: '5, 5',
              fillColor: fac.facility_type === 'hospital' ? '#ef4444' : '#3b82f6',
              fillOpacity: 0.08,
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
                <div className="p-1 max-w-xs text-xs space-y-1.5">
                  <div className="font-bold text-sm text-cyan-400">
                    {fac.name}
                  </div>
                  <div className="text-slate-300">
                    <span className="text-slate-400">Facility Type: </span>
                    <span className="font-semibold uppercase text-white">{fac.facility_type.replace('_', ' ')}</span>
                  </div>
                  <div className="text-slate-300">
                    <span className="text-slate-400">KMC Ward: </span>
                    <span className="font-semibold text-white">Ward {fac.ward_no} ({fac.ward_name})</span>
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
              <div className="p-1 max-w-xs text-xs space-y-1.5">
                <div className="font-bold text-sm text-cyan-400 flex items-center gap-1">
                  <CloudRain className="w-4 h-4" />
                  <span>{station.station_name}</span>
                </div>
                <div className="text-slate-300">
                  <span className="text-slate-400">Precipitation Rate: </span>
                  <span className="font-mono font-bold text-white text-sm">{station.rainfall_rate_mm_hr.toFixed(1)} mm/hr</span>
                </div>
                <div className="text-slate-300">
                  <span className="text-slate-400">1h Accumulation: </span>
                  <span className="font-mono text-white">{station.rainfall_1h_mm.toFixed(1)} mm</span>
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
