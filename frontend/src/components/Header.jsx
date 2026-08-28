import React, { useState, useEffect } from 'react';
import { 
  ShieldAlert, 
  Activity, 
  CloudRain, 
  Building2, 
  Waves, 
  Zap, 
  AlertTriangle,
  Play,
  RotateCcw,
  Volume2,
  Radio
} from 'lucide-react';

export default function Header({ 
  stats, 
  tier1Alerts, 
  currentScenario, 
  scenarios, 
  onSelectScenario, 
  activeTab, 
  setActiveTab,
  onOpenDispatchModal
}) {
  const [currentTime, setCurrentTime] = useState(new Date().toLocaleTimeString());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const hasTier1 = tier1Alerts && tier1Alerts.length > 0;

  return (
    <header className="border-b border-subtle bg-[#080d1a]/95 sticky top-0 z-50 backdrop-blur-md">
      {/* Top Banner for Tier-1 Instant Alert */}
      {hasTier1 && (
        <div className="bg-gradient-to-r from-red-900/90 via-red-600/90 to-red-900/90 text-white px-4 py-1.5 flex items-center justify-between text-xs font-semibold animate-alert border-b border-red-500/50">
          <div className="flex items-center gap-2">
            <span className="flex h-2.5 w-2.5 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-white"></span>
            </span>
            <span className="tracking-wider uppercase font-black flex items-center gap-1">
              <ShieldAlert className="w-4 h-4" /> TIER-1 INSTANT RAINFALL WARNING (&gt;64.5 mm/hr)
            </span>
            <span className="hidden md:inline font-normal text-red-100">
              | {tier1Alerts[0].title} — {tier1Alerts[0].trigger_value}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={() => onOpenDispatchModal(tier1Alerts[0])}
              className="bg-white text-red-700 hover:bg-red-50 px-2.5 py-0.5 rounded font-bold text-[11px] uppercase tracking-wider transition shadow"
            >
              Broadcast Emergency SMS
            </button>
          </div>
        </div>
      )}

      {/* Main Command Center Header Bar */}
      <div className="max-w-[1920px] mx-auto px-4 py-2.5 flex flex-wrap items-center justify-between gap-4">
        
        {/* Brand & Reference Agency */}
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20 ring-1 ring-white/20">
            <Waves className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black tracking-tight text-white flex items-center gap-1.5 font-heading">
                JalDrishti
                <span className="text-[10px] font-mono font-bold bg-cyan-500/20 text-cyan-400 px-1.5 py-0.5 rounded border border-cyan-500/30">
                  SIH26071
                </span>
              </h1>
              <span className="text-[11px] text-slate-400 font-medium hidden sm:inline">
                | KMC Hyperlocal Inundation EOC
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Kolkata Municipal Corporation Disaster Early-Warning System
            </p>
          </div>
        </div>

        {/* Live KPI Tickers */}
        <div className="hidden lg:flex items-center gap-4 bg-slate-900/80 px-3 py-1.5 rounded-lg border border-slate-800 text-xs">
          <div className="flex items-center gap-2">
            <CloudRain className="w-4 h-4 text-cyan-400" />
            <div>
              <span className="text-slate-400 text-[10px] block leading-none">Max Rain Rate</span>
              <span className="font-mono font-bold text-white text-xs">
                {stats?.max_rainfall_rate_mm_hr || 0} mm/hr
              </span>
            </div>
          </div>

          <div className="h-6 w-px bg-slate-800" />

          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-orange-400" />
            <div>
              <span className="text-slate-400 text-[10px] block leading-none">Inundated Cells</span>
              <span className="font-mono font-bold text-orange-400 text-xs">
                {stats?.inundation_cells_count || 0} / {stats?.total_grid_cells || 100}
              </span>
            </div>
          </div>

          <div className="h-6 w-px bg-slate-800" />

          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-red-400" />
            <div>
              <span className="text-slate-400 text-[10px] block leading-none">Hospitals At Risk</span>
              <span className="font-mono font-bold text-red-400 text-xs">
                {stats?.high_risk_hospitals_count || 0} (SSKM, MedCol)
              </span>
            </div>
          </div>

          <div className="h-6 w-px bg-slate-800" />

          <div className="flex items-center gap-2">
            <Waves className="w-4 h-4 text-blue-400" />
            <div>
              <span className="text-slate-400 text-[10px] block leading-none">Hooghly Tide</span>
              <span className="font-mono font-bold text-blue-400 text-xs">
                {stats?.hooghly_tide_m || 2.2} m {stats?.hooghly_tide_m > 3.2 ? '🔴 Lock Closed' : '🟢 Open'}
              </span>
            </div>
          </div>
        </div>

        {/* Scenario Quick Selector & Time */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-700/80 rounded-lg p-1">
            <span className="text-[11px] text-slate-400 font-medium px-2 hidden sm:inline">Scenario:</span>
            <select
              value={currentScenario}
              onChange={(e) => onSelectScenario(e.target.value)}
              className="bg-slate-800 text-white text-xs font-semibold rounded px-2.5 py-1 outline-none border border-slate-700 cursor-pointer hover:border-cyan-500 transition"
            >
              {scenarios?.map((s) => (
                <option key={s.scenario_id} value={s.scenario_id}>
                  {s.icon} {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="hidden md:flex flex-col items-end text-right">
            <span className="font-mono font-bold text-xs text-cyan-400">{currentTime}</span>
            <span className="text-[10px] text-slate-400">KMC EOC Live Feeds</span>
          </div>
        </div>

      </div>

      {/* Navigation Tabs */}
      <div className="max-w-[1920px] mx-auto px-4 flex items-center justify-between border-t border-slate-800/80 text-xs font-semibold">
        <nav className="flex items-center gap-1 -mb-px">
          <button
            onClick={() => setActiveTab('map')}
            className={`px-4 py-2 border-b-2 transition flex items-center gap-2 ${
              activeTab === 'map'
                ? 'border-cyan-400 text-cyan-400 bg-cyan-500/10'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            250m GIS Command Map
          </button>

          <button
            onClick={() => setActiveTab('matrix')}
            className={`px-4 py-2 border-b-2 transition flex items-center gap-2 ${
              activeTab === 'matrix'
                ? 'border-cyan-400 text-cyan-400 bg-cyan-500/10'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            Infrastructure Priority Matrix
          </button>

          <button
            onClick={() => setActiveTab('simulation')}
            className={`px-4 py-2 border-b-2 transition flex items-center gap-2 ${
              activeTab === 'simulation'
                ? 'border-cyan-400 text-cyan-400 bg-cyan-500/10'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <CloudRain className="w-3.5 h-3.5" />
            Weather & Tide Studio
          </button>

          <button
            onClick={() => setActiveTab('dispatch')}
            className={`px-4 py-2 border-b-2 transition flex items-center gap-2 ${
              activeTab === 'dispatch'
                ? 'border-cyan-400 text-cyan-400 bg-cyan-500/10'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            SMS / IVR Broadcast Logs
          </button>
        </nav>

        <div className="hidden sm:flex items-center gap-2 py-1 text-[11px] text-slate-400">
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
            Telemetry Online
          </span>
          <span>•</span>
          <span className="text-cyan-400 font-mono">250m Resolution</span>
        </div>
      </div>
    </header>
  );
}
