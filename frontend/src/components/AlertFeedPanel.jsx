import React, { useState } from 'react';
import { 
  ShieldAlert, 
  AlertTriangle, 
  CloudRain, 
  Radio, 
  Send, 
  Languages, 
  Clock, 
  CheckCircle2 
} from 'lucide-react';

export default function AlertFeedPanel({
  alerts,
  onOpenDispatchModal
}) {
  const [selectedLang, setSelectedLang] = useState('en'); // 'en', 'bn', 'hi'

  return (
    <div className="glass-card p-4 h-full flex flex-col border-slate-700">
      
      {/* Panel Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-red-400 animate-pulse" />
          <div>
            <h2 className="text-sm font-bold text-white font-heading">
              Active Disaster Alerts Feed
            </h2>
            <p className="text-[11px] text-slate-400">
              Tier-1 Instant Rainfall Warnings &amp; Tier-2 ML Inundation Bulletins
            </p>
          </div>
        </div>

        {/* Language Selector */}
        <div className="flex items-center gap-1 bg-slate-900 p-1 rounded border border-slate-800 text-[11px]">
          <Languages className="w-3.5 h-3.5 text-slate-400 ml-1" />
          <button
            onClick={() => setSelectedLang('en')}
            className={`px-2 py-0.5 rounded font-semibold transition ${
              selectedLang === 'en' ? 'bg-cyan-500 text-slate-950 shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            EN
          </button>
          <button
            onClick={() => setSelectedLang('bn')}
            className={`px-2 py-0.5 rounded font-semibold transition ${
              selectedLang === 'bn' ? 'bg-cyan-500 text-slate-950 shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            বাংলা
          </button>
          <button
            onClick={() => setSelectedLang('hi')}
            className={`px-2 py-0.5 rounded font-semibold transition ${
              selectedLang === 'hi' ? 'bg-cyan-500 text-slate-950 shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            हिंदी
          </button>
        </div>
      </div>

      {/* Alert Feed Items */}
      <div className="flex-1 overflow-y-auto pt-3 space-y-3 pr-1">
        {alerts && alerts.length > 0 ? (
          alerts.map((alert) => {
            const isTier1 = alert.tier === 'TIER_1_INSTANT';
            const messageText = selectedLang === 'bn' ? alert.text_bn : selectedLang === 'hi' ? alert.text_hi : alert.text_en;

            return (
              <div
                key={alert.alert_id}
                className={`p-3.5 rounded-xl border transition-all ${
                  isTier1
                    ? 'bg-red-950/40 border-red-500/50 hover:border-red-400 shadow-lg shadow-red-950/30'
                    : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                }`}
              >
                {/* Alert Card Header */}
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className={`badge ${isTier1 ? 'badge-critical' : 'badge-high'}`}>
                      {isTier1 ? '⚡ TIER-1 INSTANT (>64.5 mm/hr)' : '🤖 TIER-2 ML INUNDATION'}
                    </span>
                    <span className="badge badge-cyan">
                      {alert.severity}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 text-[11px] text-slate-400 font-mono">
                    <Clock className="w-3 h-3" />
                    <span>{alert.timestamp}</span>
                  </div>
                </div>

                {/* Title */}
                <h3 className="text-xs font-bold text-white mb-1.5 leading-snug">
                  {alert.title}
                </h3>

                {/* Localized Message Text */}
                <p className="text-slate-300 text-xs leading-relaxed bg-slate-900/80 p-2.5 rounded-lg border border-slate-800/80 mb-2.5 font-medium">
                  {messageText}
                </p>

                {/* Trigger & Directive Details */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
                  <div className="text-slate-400">
                    Trigger: <strong className="text-cyan-400 font-mono">{alert.trigger_metric} ({alert.trigger_value})</strong>
                  </div>

                  <button
                    onClick={() => onOpenDispatchModal(alert)}
                    className="btn btn-primary text-[11px] py-1 px-3 shadow"
                  >
                    <Radio className="w-3.5 h-3.5" /> Dispatch SMS / WhatsApp
                  </button>
                </div>
              </div>
            );
          })
        ) : (
          <div className="text-center py-10 text-slate-400 bg-slate-950/30 rounded-xl border border-slate-800">
            <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2 opacity-80" />
            <p className="font-semibold text-white text-xs">All Clear: No Active Red/Orange Alerts</p>
            <p className="text-[11px] mt-0.5">Rainfall and flood probabilities are currently below municipal alarm thresholds.</p>
          </div>
        )}
      </div>

    </div>
  );
}
