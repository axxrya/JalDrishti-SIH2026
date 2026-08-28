import React from 'react';
import { 
  Building2, 
  ShieldAlert, 
  MapPin, 
  Activity, 
  Radio, 
  TrendingUp, 
  Truck, 
  AlertTriangle 
} from 'lucide-react';

export default function InfrastructureMatrix({
  rankedZones,
  onSelectCell,
  onOpenDispatchModal
}) {
  return (
    <div className="max-w-[1920px] mx-auto p-4 sm:p-6 space-y-4">
      
      {/* Top Banner */}
      <div className="glass-card p-4 border-slate-700 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-cyan-400" />
            <h2 className="text-lg font-black text-white font-heading">
              Critical Infrastructure Inundation Priority Ranking
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Ranked municipal response zones computed via <strong>Impact Score = Flood Probability × Criticality Weight × Proximity Decay (500m Buffer)</strong>
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <div className="bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-800">
            <span className="text-slate-400 text-[10px] block">Ranked Sectors</span>
            <span className="font-mono font-bold text-white text-sm">{rankedZones?.length || 0}</span>
          </div>
          <div className="bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-800">
            <span className="text-slate-400 text-[10px] block">Tier 1 Target Facilities</span>
            <span className="font-mono font-bold text-red-400 text-sm">Hospitals (W=1.0) &amp; Arterial Roads</span>
          </div>
        </div>
      </div>

      {/* Priority Matrix Table */}
      <div className="glass-card overflow-hidden border-slate-700">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/80 text-slate-400 font-semibold border-b border-slate-800 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3 px-4">Priority Rank</th>
                <th className="py-3 px-4">Sector / Ward</th>
                <th className="py-3 px-4">Flood Prob %</th>
                <th className="py-3 px-4">Impact Score</th>
                <th className="py-3 px-4">Threatened Critical Facilities (500m)</th>
                <th className="py-3 px-4">Mandated Municipal Action</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {rankedZones && rankedZones.length > 0 ? (
                rankedZones.map((zone, idx) => {
                  const probPct = Math.round(zone.flood_probability * 100);
                  const isTopCritical = idx < 3 && zone.impact_score >= 0.50;

                  return (
                    <tr 
                      key={zone.cell_id}
                      className={`hover:bg-slate-800/50 transition ${
                        isTopCritical ? 'bg-red-950/20' : ''
                      }`}
                    >
                      {/* Priority Rank */}
                      <td className="py-3.5 px-4">
                        <span className={`inline-flex items-center justify-center w-7 h-7 rounded-full font-mono font-bold text-xs ${
                          idx === 0 ? 'bg-red-500 text-white shadow-lg shadow-red-500/40' :
                          idx === 1 ? 'bg-orange-500 text-white' :
                          idx === 2 ? 'bg-amber-500 text-slate-950' :
                          'bg-slate-800 text-slate-300'
                        }`}>
                          #{idx + 1}
                        </span>
                      </td>

                      {/* Ward & Locality */}
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-white text-xs">{zone.ward_name}</div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          Ward {zone.ward_no} • {zone.cell_id}
                        </div>
                      </td>

                      {/* Flood Probability */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <span className={`font-mono font-bold text-sm ${
                            zone.risk_level === 'SEVERE' ? 'text-red-400' :
                            zone.risk_level === 'HIGH' ? 'text-orange-400' :
                            zone.risk_level === 'MODERATE' ? 'text-amber-400' : 'text-emerald-400'
                          }`}>
                            {probPct}%
                          </span>
                          <span className={`badge ${
                            zone.risk_level === 'SEVERE' ? 'badge-critical' :
                            zone.risk_level === 'HIGH' ? 'badge-high' :
                            zone.risk_level === 'MODERATE' ? 'badge-moderate' : 'badge-low'
                          }`}>
                            {zone.risk_level}
                          </span>
                        </div>
                      </td>

                      {/* Impact Score */}
                      <td className="py-3.5 px-4">
                        <span className="font-mono font-black text-cyan-400 text-sm">
                          {zone.impact_score.toFixed(2)}
                        </span>
                      </td>

                      {/* Nearby Facilities */}
                      <td className="py-3.5 px-4">
                        {zone.nearby_facilities && zone.nearby_facilities.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5 max-w-md">
                            {zone.nearby_facilities.map((fac) => (
                              <span 
                                key={fac.facility_id}
                                className="inline-flex items-center gap-1 bg-slate-900 border border-slate-700/80 px-2 py-0.5 rounded text-[10px] text-slate-200"
                              >
                                <span>{fac.facility_type === 'hospital' ? '🏥' : fac.facility_type === 'major_road' ? '🛣️' : '🚇'}</span>
                                <span className="font-semibold">{fac.name}</span>
                                <span className="text-cyan-400 font-mono">({Math.round(fac.distance_m)}m)</span>
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-slate-500 italic text-[11px]">No critical POIs in 500m buffer</span>
                        )}
                      </td>

                      {/* Mandated Action Directive */}
                      <td className="py-3.5 px-4 max-w-sm">
                        {zone.advisories && zone.advisories.length > 0 ? (
                          <div className="text-[11px] leading-tight space-y-1">
                            <p className="text-amber-300 font-medium">{zone.advisories[0].directive}</p>
                            <span className="text-[10px] text-slate-400 block font-mono">
                              Required: {zone.advisories[0].resource_needed}
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-500 text-[11px]">Standard monitoring</span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => onSelectCell(zone.cell_id)}
                            className="btn btn-secondary text-[10px] py-1 px-2"
                            title="Inspect on Map"
                          >
                            <MapPin className="w-3 h-3 text-cyan-400" /> Map
                          </button>

                          <button
                            onClick={() => onOpenDispatchModal({
                              alert_id: `RANK-${zone.cell_id}`,
                              title: `Priority Response for ${zone.ward_name}`,
                              severity: zone.risk_level,
                              affected_wards: [zone.ward_name],
                              trigger_metric: 'Impact Score',
                              trigger_value: `${zone.impact_score.toFixed(2)}`,
                              action_directive: zone.advisories?.[0]?.directive || 'Deploy mobile drainage pumps.',
                              text_en: `[KMC EOC] High impact score (${zone.impact_score.toFixed(2)}) at ${zone.ward_name}. Municipal response teams deployed.`
                            })}
                            className="btn btn-primary text-[10px] py-1 px-2.5"
                            title="Send Broadcast"
                          >
                            <Radio className="w-3 h-3" /> Alert
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    No critical impact zones detected in current scenario.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
