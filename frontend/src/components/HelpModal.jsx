import React from 'react';
import { 
  X, 
  ShieldAlert, 
  Activity, 
  Building2, 
  CloudRain, 
  TrendingUp, 
  HelpCircle,
  CheckCircle2,
  BookOpen
} from 'lucide-react';

export default function HelpModal({ onClose }) {
  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[1200] flex items-center justify-center p-4">
      <div className="glass-panel w-full max-w-2xl bg-[#0f172a] border-white/20 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150 flex flex-col max-h-[85vh]">
        
        {/* Modal Header */}
        <div className="p-4 border-b border-white/10 flex items-center justify-between bg-[#070b14]/80">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-5 h-5 text-cyan-400" />
            <div>
              <h3 className="font-bold text-white text-base font-heading">
                JalDrishti System User Guide &amp; Architecture
              </h3>
              <p className="text-[11px] text-slate-400">
                Smart India Hackathon 2026 • Problem Statement SIH26071
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 space-y-5 text-xs overflow-y-auto flex-1 text-slate-300 leading-relaxed">
          
          {/* Section 1: The Three Layers */}
          <div className="space-y-2.5">
            <h4 className="font-bold text-white text-sm flex items-center gap-1.5 font-heading">
              <ShieldAlert className="w-4 h-4 text-cyan-400" /> The 3-Layer Disaster Forecasting Engine
            </h4>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              <div className="bg-slate-950 p-3 rounded-lg border border-red-500/30">
                <span className="badge badge-severe text-[9px] mb-1">Layer 1</span>
                <h5 className="font-bold text-white text-xs">Tier-1 Instant Alert</h5>
                <p className="text-[11px] text-slate-400 mt-1">
                  Decoupled sub-millisecond trigger when rain exceeds IMD threshold (<strong>&gt; 64.5 mm/hr</strong>). Fires immediately without waiting for ML.
                </p>
              </div>

              <div className="bg-slate-950 p-3 rounded-lg border border-cyan-500/30">
                <span className="badge badge-high text-[9px] mb-1">Layer 2</span>
                <h5 className="font-bold text-white text-xs">250m Spatial ML</h5>
                <p className="text-[11px] text-slate-400 mt-1">
                  XGBoost/Random Forest model predicting localized waterlogging using elevation, slope, drain distance, impervious index, and Hooghly tidal locks.
                </p>
              </div>

              <div className="bg-slate-950 p-3 rounded-lg border border-emerald-500/30">
                <span className="badge badge-low text-[9px] mb-1">Layer 3</span>
                <h5 className="font-bold text-white text-xs">Infrastructure Engine</h5>
                <p className="text-[11px] text-slate-400 mt-1">
                  Ranks flood risk by <strong>500m proximity</strong> to hospitals, schools, flyovers, and metros to prioritize municipal mobile suction pumps.
                </p>
              </div>
            </div>
          </div>

          {/* Section 2: How to read the Map & SHAP Explainability */}
          <div className="space-y-2">
            <h4 className="font-bold text-white text-sm flex items-center gap-1.5 font-heading">
              <TrendingUp className="w-4 h-4 text-cyan-400" /> How to Read the 250m GIS Map &amp; SHAP Charts
            </h4>
            <ul className="list-disc list-inside space-y-1.5 text-slate-300 text-[11px]">
              <li><strong className="text-red-400">Severe Risk (≥80%):</strong> Red cells require immediate municipal mobile pump deployment and traffic diversion.</li>
              <li><strong className="text-orange-400">High Risk (60-79%):</strong> High water accumulation likely within 30 minutes.</li>
              <li><strong className="text-amber-400">Moderate Risk (30-59%):</strong> Gully pits monitoring and lock-gates standby.</li>
              <li><strong className="text-white">Click any 250m cell:</strong> Opens the Inspector Drawer to see the <strong>TreeSHAP Bar Chart</strong> explaining whether flood risk is driven by heavy rainfall, low elevation, or river tidal lock.</li>
            </ul>
          </div>

          {/* Section 3: Weather Simulation Studio */}
          <div className="space-y-2">
            <h4 className="font-bold text-white text-sm flex items-center gap-1.5 font-heading">
              <CloudRain className="w-4 h-4 text-cyan-400" /> Operating Weather Simulations
            </h4>
            <p className="text-[11px] text-slate-300">
              Use the top dropdown or the <strong>Weather &amp; Tide Studio</strong> tab to switch scenarios (e.g. <em>Central Kolkata Cloudburst</em> or <em>Cyclone Amphan Extreme Event</em>). You can also use the <strong>Cloudburst Painter</strong> to click on any ward and inject 90 mm/hr rainfall.
            </p>
          </div>

        </div>

        {/* Modal Footer */}
        <div className="p-3.5 border-t border-white/10 bg-[#070b14]/80 flex justify-end">
          <button
            onClick={onClose}
            className="btn btn-primary text-xs font-bold py-1.5 px-5"
          >
            Got It, Return to Dashboard
          </button>
        </div>

      </div>
    </div>
  );
}
