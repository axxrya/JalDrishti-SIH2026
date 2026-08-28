import React from 'react';
import { 
  CloudRain, 
  AlertTriangle, 
  Building2, 
  Waves, 
  Gauge, 
  Activity 
} from 'lucide-react';

export default function KPICards({ stats, isHeavyRain }) {
  const maxRain = stats?.max_rainfall_rate_mm_hr || 0;
  const inundated = stats?.inundation_cells_count || 0;
  const totalCells = stats?.total_grid_cells || 2668;
  const hospitalsAtRisk = stats?.high_risk_hospitals_count || 0;
  const tideLevel = stats?.hooghly_tide_m || 2.2;
  const isLockClosed = tideLevel > 3.2;
  const activePumps = stats?.pumps_active_count || 18;

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      
      {/* 1. Max Rain Rate */}
      <div className="glass-panel p-3.5 glass-panel-hover flex items-center gap-3">
        <div className={`p-2.5 rounded-lg shrink-0 ${
          isHeavyRain || maxRain >= 64.5 
            ? 'bg-red-500/20 text-red-400 border border-red-500/30' 
            : 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
        }`}>
          <CloudRain className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <span className="text-[11px] text-slate-400 font-medium block truncate">
            Max Rainfall Rate
          </span>
          <div className="flex items-baseline gap-1.5 mt-0.5">
            <span className="font-mono font-black text-lg text-white">
              {maxRain.toFixed(1)}
            </span>
            <span className="text-[10px] text-slate-400 font-mono">mm/hr</span>
          </div>
          <span className={`text-[10px] font-semibold block truncate ${
            maxRain >= 64.5 ? 'text-red-400' : 'text-emerald-400'
          }`}>
            {maxRain >= 64.5 ? '⚡ IMD Heavy Threshold' : 'Normal / Scattered'}
          </span>
        </div>
      </div>

      {/* 2. Inundated Cells */}
      <div className="glass-panel p-3.5 glass-panel-hover flex items-center gap-3">
        <div className={`p-2.5 rounded-lg shrink-0 ${
          inundated > 0 
            ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30' 
            : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
        }`}>
          <AlertTriangle className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <span className="text-[11px] text-slate-400 font-medium block truncate">
            Inundated 250m Cells
          </span>
          <div className="flex items-baseline gap-1.5 mt-0.5">
            <span className="font-mono font-black text-lg text-orange-400">
              {inundated}
            </span>
            <span className="text-[10px] text-slate-400 font-mono">/ {totalCells}</span>
          </div>
          <span className="text-[10px] text-slate-400 block truncate">
            {stats?.total_area_sqkm ? `${stats.total_area_sqkm} km² KMC Coverage` : '250m Grid Map'}
          </span>
        </div>
      </div>

      {/* 3. Hospitals at Risk */}
      <div className="glass-panel p-3.5 glass-panel-hover flex items-center gap-3">
        <div className={`p-2.5 rounded-lg shrink-0 ${
          hospitalsAtRisk > 0 
            ? 'bg-red-500/20 text-red-400 border border-red-500/30' 
            : 'bg-slate-800 text-slate-400 border border-white/10'
        }`}>
          <Building2 className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <span className="text-[11px] text-slate-400 font-medium block truncate">
            Hospitals at Risk (500m)
          </span>
          <div className="flex items-baseline gap-1.5 mt-0.5">
            <span className="font-mono font-black text-lg text-white">
              {hospitalsAtRisk}
            </span>
            <span className="text-[10px] text-slate-400">Facilities</span>
          </div>
          <span className="text-[10px] text-red-400 font-semibold block truncate">
            {hospitalsAtRisk > 0 ? 'SSKM / MedCol Corridor' : 'Access Routes Clear'}
          </span>
        </div>
      </div>

      {/* 4. Hooghly Tide & Sluice Gates */}
      <div className="glass-panel p-3.5 glass-panel-hover flex items-center gap-3">
        <div className={`p-2.5 rounded-lg shrink-0 ${
          isLockClosed 
            ? 'bg-red-500/20 text-red-400 border border-red-500/30' 
            : 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
        }`}>
          <Waves className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <span className="text-[11px] text-slate-400 font-medium block truncate">
            Hooghly River Tide
          </span>
          <div className="flex items-baseline gap-1.5 mt-0.5">
            <span className="font-mono font-black text-lg text-blue-400">
              {tideLevel.toFixed(1)}
            </span>
            <span className="text-[10px] text-slate-400 font-mono">meters</span>
          </div>
          <span className={`text-[10px] font-semibold block truncate ${
            isLockClosed ? 'text-red-400' : 'text-emerald-400'
          }`}>
            {isLockClosed ? '🔴 Sluice Gates Locked' : '🟢 Gravity Outflow Open'}
          </span>
        </div>
      </div>

    </div>
  );
}
