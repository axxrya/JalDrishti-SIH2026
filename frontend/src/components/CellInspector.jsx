import React from 'react';
import { 
  X, 
  ShieldAlert, 
  Activity, 
  MapPin, 
  TrendingUp, 
  Building2, 
  Compass, 
  Send, 
  Info, 
  CheckCircle2, 
  AlertCircle,
  Droplets,
  Radio
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  Cell, 
  ReferenceLine 
} from 'recharts';

export default function CellInspector({
  cell,
  shapData,
  nearbyFacilities,
  onClose,
  onOpenDispatchModal
}) {
  if (!cell) return null;

  const floodProbPct = Math.round((cell.flood_probability || 0) * 100);
  const impactScore = (cell.impact_score || 0).toFixed(2);

  // Prepare SHAP chart data
  const chartData = shapData?.contributions?.map((c) => ({
    name: c.display_name,
    shap: c.shap_value,
    absShap: Math.abs(c.shap_value),
    direction: c.direction,
    valueStr: `${c.feature_value} ${c.unit}`,
    explanation: c.explanation,
  })) || [];

  return (
    <aside className="fixed top-[105px] right-0 bottom-0 w-full sm:w-[480px] lg:w-[520px] bg-slate-900/95 backdrop-blur-xl border-l border-slate-700/80 shadow-2xl z-[950] flex flex-col overflow-hidden animate-in slide-in-from-right duration-200">
      
      {/* Drawer Header */}
      <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/70">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-bold bg-cyan-500/20 text-cyan-400 px-2 py-0.5 rounded border border-cyan-500/30">
              {cell.cell_id}
            </span>
            <span className="text-xs text-slate-400 font-medium">
              Ward {cell.ward_no}
            </span>
          </div>
          <h2 className="text-base font-black text-white font-heading mt-0.5">
            {cell.ward_name}
          </h2>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Drawer Scrollable Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
        
        {/* Risk & Impact Meter Cards */}
        <div className="grid grid-cols-2 gap-3">
          
          {/* Flood Probability Meter */}
          <div className="glass-card p-3 border-slate-700">
            <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider block mb-1">
              Tier-2 Waterlogging Prob
            </span>
            <div className="flex items-baseline gap-2">
              <span className={`text-3xl font-black font-heading ${
                cell.risk_level === 'SEVERE' ? 'text-red-400' :
                cell.risk_level === 'HIGH' ? 'text-orange-400' :
                cell.risk_level === 'MODERATE' ? 'text-amber-400' : 'text-emerald-400'
              }`}>
                {floodProbPct}%
              </span>
              <span className={`badge ${
                cell.risk_level === 'SEVERE' ? 'badge-critical' :
                cell.risk_level === 'HIGH' ? 'badge-high' :
                cell.risk_level === 'MODERATE' ? 'badge-moderate' : 'badge-low'
              }`}>
                {cell.risk_level}
              </span>
            </div>
            {/* Progress bar */}
            <div className="w-full bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
              <div 
                className={`h-full rounded-full transition-all duration-500 ${
                  cell.risk_level === 'SEVERE' ? 'bg-red-500' :
                  cell.risk_level === 'HIGH' ? 'bg-orange-500' :
                  cell.risk_level === 'MODERATE' ? 'bg-amber-500' : 'bg-emerald-500'
                }`}
                style={{ width: `${floodProbPct}%` }}
              />
            </div>
          </div>

          {/* Infrastructure Impact Score */}
          <div className="glass-card p-3 border-slate-700">
            <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider block mb-1">
              Infrastructure Impact Score
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-black text-cyan-400 font-heading">
                {impactScore}
              </span>
              <span className="text-[11px] text-slate-400 font-medium">
                {cell.impact_rank ? `Rank #${cell.impact_rank}` : 'Proximity Tier'}
              </span>
            </div>
            <p className="text-[10px] text-slate-400 mt-1">
              500m Buffer: <strong className="text-slate-200">{cell.nearby_facilities_count || 0} critical POIs</strong>
            </p>
          </div>

        </div>

        {/* Topographic & Hydrologic Attribute Badges */}
        <div className="glass-card p-3 border-slate-700">
          <h3 className="font-bold text-white mb-2 flex items-center gap-1.5 font-heading">
            <Compass className="w-3.5 h-3.5 text-cyan-400" /> Terrain & Hydrological Telemetry
          </h3>
          <div className="grid grid-cols-3 gap-2 text-[11px]">
            <div className="bg-slate-950/60 p-2 rounded border border-slate-800">
              <span className="text-slate-400 block text-[10px]">Elevation</span>
              <span className="font-mono font-bold text-white">{cell.elevation_m.toFixed(1)} m ASL</span>
            </div>
            <div className="bg-slate-950/60 p-2 rounded border border-slate-800">
              <span className="text-slate-400 block text-[10px]">Slope Gradient</span>
              <span className="font-mono font-bold text-white">{cell.slope_pct.toFixed(1)}%</span>
            </div>
            <div className="bg-slate-950/60 p-2 rounded border border-slate-800">
              <span className="text-slate-400 block text-[10px]">Outfall Canal Dist</span>
              <span className="font-mono font-bold text-white">{Math.round(cell.dist_to_drain_m)} m</span>
            </div>
            <div className="bg-slate-950/60 p-2 rounded border border-slate-800">
              <span className="text-slate-400 block text-[10px]">Built-up Density</span>
              <span className="font-mono font-bold text-white">{Math.round(cell.built_up_density * 100)}% Concrete</span>
            </div>
            <div className="bg-slate-950/60 p-2 rounded border border-slate-800">
              <span className="text-slate-400 block text-[10px]">1h Rainfall</span>
              <span className="font-mono font-bold text-cyan-400">{cell.rainfall_1h_mm.toFixed(1)} mm</span>
            </div>
            <div className="bg-slate-950/60 p-2 rounded border border-slate-800">
              <span className="text-slate-400 block text-[10px]">Hooghly Tide</span>
              <span className={`font-mono font-bold ${cell.tide_level_m > 3.2 ? 'text-red-400' : 'text-emerald-400'}`}>
                {cell.tide_level_m.toFixed(1)} m {cell.tide_level_m > 3.2 ? '(Locked)' : ''}
              </span>
            </div>
          </div>
        </div>

        {/* SHAP Feature Contribution Explainability Section */}
        <div className="glass-card p-3.5 border-slate-700">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-bold text-white flex items-center gap-1.5 font-heading">
              <TrendingUp className="w-3.5 h-3.5 text-cyan-400" />
              SHAP Explainability (Why is this cell at risk?)
            </h3>
            <span className="text-[10px] text-cyan-400 font-mono">TreeSHAP</span>
          </div>

          <p className="text-slate-300 text-[11px] leading-relaxed mb-3 bg-slate-950/50 p-2.5 rounded border border-slate-800">
            {shapData?.summary || 'Computing feature attribution contributions for this sector...'}
          </p>

          {/* Recharts Horizontal Waterfall Bar Chart */}
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                layout="vertical"
                margin={{ top: 5, right: 20, left: 70, bottom: 5 }}
              >
                <XAxis 
                  type="number" 
                  tick={{ fill: '#94a3b8', fontSize: 10 }}
                  domain={[-0.25, 0.45]}
                />
                <YAxis 
                  type="category" 
                  dataKey="name" 
                  tick={{ fill: '#e2e8f0', fontSize: 10 }}
                  width={90}
                />
                <Tooltip 
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-slate-900 border border-slate-700 p-2 rounded shadow-lg text-xs space-y-1 max-w-xs">
                          <p className="font-bold text-white">{data.name}</p>
                          <p className="text-cyan-400">Observed: {data.valueStr}</p>
                          <p className={`font-semibold ${data.shap >= 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                            SHAP Contribution: {data.shap > 0 ? `+${data.shap.toFixed(3)}` : data.shap.toFixed(3)}
                          </p>
                          <p className="text-slate-400 text-[10px]">{data.explanation}</p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <ReferenceLine x={0} stroke="#475569" strokeDasharray="3 3" />
                <Bar dataKey="shap" radius={[0, 4, 4, 0]}>
                  {chartData.map((entry, index) => (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={entry.shap >= 0 ? '#ef4444' : '#10b981'} 
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex items-center justify-between text-[10px] text-slate-400 mt-1 px-1">
            <span className="flex items-center gap-1 text-emerald-400 font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block"></span> Mitigating Factors (-SHAP)
            </span>
            <span className="flex items-center gap-1 text-red-400 font-medium">
              <span className="w-2 h-2 rounded-full bg-red-500 inline-block"></span> Flood Risk Drivers (+SHAP)
            </span>
          </div>
        </div>

        {/* Nearby Critical Facilities (within 500m) */}
        <div className="glass-card p-3 border-slate-700">
          <h3 className="font-bold text-white mb-2 flex items-center gap-1.5 font-heading">
            <Building2 className="w-3.5 h-3.5 text-cyan-400" />
            Threatened Critical Facilities (within 500m)
          </h3>

          {nearbyFacilities && nearbyFacilities.length > 0 ? (
            <div className="space-y-1.5">
              {nearbyFacilities.map((fac) => (
                <div 
                  key={fac.facility_id}
                  className="flex items-center justify-between p-2 rounded bg-slate-950/60 border border-slate-800 hover:border-slate-700 transition"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-base">
                      {fac.facility_type === 'hospital' ? '🏥' :
                       fac.facility_type === 'major_road' ? '🛣️' :
                       fac.facility_type === 'metro' ? '🚇' :
                       fac.facility_type === 'pumping_station' ? '⚙️' : '🏫'}
                    </span>
                    <div>
                      <span className="font-semibold text-white block leading-tight">{fac.name}</span>
                      <span className="text-[10px] text-slate-400 uppercase font-medium">
                        {fac.facility_type.replace('_', ' ')} • Weight: {(fac.criticality_weight*100).toFixed(0)}%
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="font-mono font-bold text-cyan-400 text-xs">{Math.round(fac.distance_m)}m</span>
                    <span className="text-[10px] text-slate-400 block">Proximity</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-slate-400 text-center py-2 bg-slate-950/40 rounded border border-slate-800">
              No designated critical infrastructure within 500m buffer of this cell.
            </p>
          )}
        </div>

      </div>

      {/* Drawer Action Footer */}
      <div className="p-3 bg-slate-950 border-t border-slate-800 flex items-center justify-between gap-2">
        <button
          onClick={() => onOpenDispatchModal({
            alert_id: `CELL-${cell.cell_id}`,
            title: `Waterlogging Advisory for ${cell.ward_name}`,
            severity: cell.risk_level,
            affected_wards: [cell.ward_name],
            trigger_metric: 'Flood Probability',
            trigger_value: `${floodProbPct}%`,
            action_directive: `Proactive pump and traffic deployment in Ward ${cell.ward_no}.`,
            text_en: `[KMC ADVISORY] Flood risk at ${floodProbPct}% for ${cell.ward_name}. Municipal response teams deployed.`
          })}
          className="btn btn-primary w-full text-xs font-bold py-2.5"
        >
          <Radio className="w-4 h-4" /> Broadcast SMS Alert for Ward {cell.ward_no}
        </button>
      </div>

    </aside>
  );
}
