import React, { useState } from 'react';
import { 
  CloudRain, 
  Waves, 
  Gauge, 
  RotateCcw, 
  Play, 
  Sliders, 
  Sparkles, 
  AlertTriangle,
  Info 
} from 'lucide-react';

export default function SimulationControls({
  scenarios,
  currentScenario,
  onSelectScenario,
  onApplyCustomSliders,
  isCloudburstPainterActive,
  setIsCloudburstPainterActive
}) {
  const [rainRate, setRainRate] = useState(25);
  const [tideLevel, setTideLevel] = useState(2.2);
  const [pumpCapacity, setPumpCapacity] = useState(100);

  const handleApplySliders = () => {
    onApplyCustomSliders({
      uniform_rain_mm_hr: rainRate,
      tide_m: tideLevel,
      pump_pct: pumpCapacity / 100.0,
    });
  };

  return (
    <div className="max-w-[1920px] mx-auto p-4 sm:p-6 space-y-6">
      
      {/* Title */}
      <div className="glass-card p-5 border-slate-700">
        <div className="flex items-center gap-2 mb-1">
          <Sliders className="w-6 h-6 text-cyan-400" />
          <h2 className="text-xl font-black text-white font-heading">
            Meteorological &amp; Hydrologic Simulation Studio
          </h2>
        </div>
        <p className="text-xs text-slate-300">
          Simulate historical flood events (e.g. Cyclone Amphan), cloudburst downpours, or interactively adjust Hooghly River tidal surge and pump station efficiencies.
        </p>
      </div>

      {/* Preset Weather Scenarios */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-white font-heading flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-cyan-400" /> Preset Disaster &amp; Weather Scenarios
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {scenarios?.map((s) => {
            const isSelected = currentScenario === s.scenario_id;
            return (
              <div
                key={s.scenario_id}
                onClick={() => onSelectScenario(s.scenario_id)}
                className={`glass-card p-4 cursor-pointer transition-all border ${
                  isSelected
                    ? 'border-cyan-400 bg-slate-800/90 shadow-lg shadow-cyan-500/20 ring-1 ring-cyan-400'
                    : 'border-slate-800 hover:border-slate-700 bg-slate-900/60'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-2xl">{s.icon}</span>
                  {isSelected && (
                    <span className="badge badge-cyan text-[10px]">Active Scenario</span>
                  )}
                </div>
                <h4 className="font-bold text-white text-sm mb-1">{s.name}</h4>
                <p className="text-slate-400 text-xs leading-relaxed mb-3">{s.description}</p>
                <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-300 space-y-1">
                  <div>Hooghly Tide: <strong className="text-cyan-400">{s.hooghly_tide_m} m</strong></div>
                  <div>Pumps: <strong className="text-cyan-400">{Math.round(s.pump_operational_pct * 100)}% Operational</strong></div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Custom Interactive Parameters */}
      <div className="glass-card p-5 border-slate-700 space-y-6">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <h3 className="text-sm font-bold text-white font-heading flex items-center gap-2">
            <Sliders className="w-4 h-4 text-cyan-400" /> Real-Time Parameter Sliders
          </h3>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setRainRate(20);
                setTideLevel(2.2);
                setPumpCapacity(100);
                onSelectScenario('BASELINE_NORMAL');
              }}
              className="btn btn-secondary text-xs py-1 px-3"
            >
              <RotateCcw className="w-3 h-3" /> Reset to Baseline
            </button>
            <button
              onClick={handleApplySliders}
              className="btn btn-primary text-xs py-1 px-4"
            >
              <Play className="w-3 h-3" /> Apply Sliders
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Rainfall Slider */}
          <div className="bg-slate-950/70 p-4 rounded-xl border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-white text-xs flex items-center gap-1.5">
                <CloudRain className="w-4 h-4 text-cyan-400" /> Uniform Rainfall Rate
              </span>
              <span className={`font-mono font-bold text-sm ${
                rainRate >= 64.5 ? 'text-red-400' : 'text-cyan-400'
              }`}>
                {rainRate} mm/hr
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="150"
              step="5"
              value={rainRate}
              onChange={(e) => setRainRate(Number(e.target.value))}
              className="w-full accent-cyan-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-400 font-mono">
              <span>0 (Dry)</span>
              <span className="text-red-400 font-semibold">64.5 (IMD Heavy)</span>
              <span>150 mm/h</span>
            </div>
            {rainRate >= 64.5 && (
              <p className="text-[10px] text-red-300 bg-red-950/40 p-1.5 rounded border border-red-800">
                ⚡ Triggers instant Tier-1 early warning across all gauges.
              </p>
            )}
          </div>

          {/* Hooghly Tide Slider */}
          <div className="bg-slate-950/70 p-4 rounded-xl border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-white text-xs flex items-center gap-1.5">
                <Waves className="w-4 h-4 text-blue-400" /> Hooghly River Tidal Level
              </span>
              <span className={`font-mono font-bold text-sm ${
                tideLevel > 3.2 ? 'text-red-400' : 'text-blue-400'
              }`}>
                {tideLevel} m
              </span>
            </div>
            <input
              type="range"
              min="1.0"
              max="5.5"
              step="0.1"
              value={tideLevel}
              onChange={(e) => setTideLevel(Number(e.target.value))}
              className="w-full accent-blue-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-400 font-mono">
              <span>1.0m (Low Tide)</span>
              <span className="text-red-400 font-semibold">3.2m (Sluice Locked)</span>
              <span>5.5m (Bore Tide)</span>
            </div>
            {tideLevel > 3.2 ? (
              <p className="text-[10px] text-red-300 bg-red-950/40 p-1.5 rounded border border-red-800">
                🔴 Sluice lock-gates forced closed! Sump gravity discharge stopped.
              </p>
            ) : (
              <p className="text-[10px] text-emerald-300 bg-emerald-950/40 p-1.5 rounded border border-emerald-800">
                🟢 Normal gravity discharge into Hooghly river active.
              </p>
            )}
          </div>

          {/* Pump Station Efficiency */}
          <div className="bg-slate-950/70 p-4 rounded-xl border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-white text-xs flex items-center gap-1.5">
                <Gauge className="w-4 h-4 text-purple-400" /> Drainage Pump Efficiency
              </span>
              <span className="font-mono font-bold text-purple-400 text-sm">
                {pumpCapacity}%
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              step="10"
              value={pumpCapacity}
              onChange={(e) => setPumpCapacity(Number(e.target.value))}
              className="w-full accent-purple-500 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-400 font-mono">
              <span>0% (Power Outage)</span>
              <span>50%</span>
              <span>100% (All Stations Active)</span>
            </div>
            <p className="text-[10px] text-slate-400">
              Palmer's Bridge, Ballygunge, Topsia, Mominpore pumping stations.
            </p>
          </div>

        </div>

        {/* Spatial Cloudburst Painter Toggle */}
        <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-4 bg-cyan-950/20 p-3 rounded-lg border border-cyan-900/40">
          <div>
            <h4 className="font-bold text-white text-xs flex items-center gap-1.5">
              <CloudRain className="w-4 h-4 text-cyan-400" /> Interactive Spatial Cloudburst Painter
            </h4>
            <p className="text-[11px] text-slate-400">
              Toggle this tool, then switch back to the GIS Command Map and click any ward (e.g. Thanthania or Behala) to inject a 90 mm/hr cloudburst!
            </p>
          </div>

          <button
            onClick={() => setIsCloudburstPainterActive(!isCloudburstPainterActive)}
            className={`btn text-xs font-bold py-1.5 px-4 ${
              isCloudburstPainterActive ? 'btn-danger animate-pulse' : 'btn-primary'
            }`}
          >
            {isCloudburstPainterActive ? 'Stop Painter Tool' : 'Activate Cloudburst Painter'}
          </button>
        </div>

      </div>

    </div>
  );
}
