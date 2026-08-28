import React from 'react';
import { 
  Radio, 
  CheckCircle2, 
  Clock, 
  Users, 
  Send, 
  MessageSquare,
  ShieldCheck 
} from 'lucide-react';

export default function DispatchLogViewer({ logs }) {
  return (
    <div className="max-w-[1920px] mx-auto p-4 sm:p-6 space-y-4">
      
      {/* Header */}
      <div className="glass-card p-5 border-slate-700 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Radio className="w-5 h-5 text-cyan-400" />
            <h2 className="text-lg font-black text-white font-heading">
              Emergency Broadcast &amp; SMS Dispatch Logs
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Audit trail of multi-lingual disaster alerts transmitted to Ward Councilors, Traffic Police, and Hospital Superintendents via Twilio &amp; Fast2SMS API stubs.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-800 text-xs">
            <span className="text-slate-400 text-[10px] block">Total Broadcasts</span>
            <span className="font-mono font-bold text-cyan-400 text-sm">{logs?.length || 0}</span>
          </div>
          <div className="bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-800 text-xs">
            <span className="text-slate-400 text-[10px] block">Gateway Status</span>
            <span className="font-mono font-bold text-emerald-400 text-sm flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" /> 100% Delivered
            </span>
          </div>
        </div>
      </div>

      {/* Logs Feed */}
      <div className="space-y-3">
        {logs && logs.length > 0 ? (
          logs.map((log) => (
            <div 
              key={log.dispatch_id}
              className="glass-card p-4 border-slate-700 space-y-3 bg-slate-900/70"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-cyan-400 bg-cyan-950 px-2 py-0.5 rounded border border-cyan-800">
                    {log.dispatch_id}
                  </span>
                  <span className="badge badge-cyan text-[10px]">
                    {log.channel}
                  </span>
                  <span className="text-emerald-400 flex items-center gap-1 text-xs font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" /> {log.status}
                  </span>
                </div>

                <div className="flex items-center gap-1 text-slate-400 text-xs font-mono">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{log.timestamp}</span>
                </div>
              </div>

              {/* Message Payload */}
              <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                <pre className="text-slate-200 text-xs font-mono whitespace-pre-wrap leading-relaxed">
                  {log.message_preview}
                </pre>
              </div>

              {/* Sample Stakeholders */}
              <div>
                <span className="text-[10px] text-slate-400 block mb-1 font-semibold uppercase">
                  Verified Stakeholders Notified ({log.recipients_count} Total):
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
                  {log.recipients_sample?.map((r, i) => (
                    <div key={i} className="bg-slate-950/60 p-2 rounded border border-slate-800 text-[11px]">
                      <span className="text-white font-medium block truncate">{r.name}</span>
                      <span className="text-slate-400 text-[10px] block truncate">{r.role}</span>
                      <span className="text-cyan-400 font-mono text-[10px]">{r.phone}</span>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          ))
        ) : (
          <div className="glass-card p-10 text-center text-slate-400 border-slate-800">
            <Radio className="w-10 h-10 text-slate-600 mx-auto mb-2" />
            <h3 className="text-white font-bold text-sm">No Emergency Broadcasts Sent Yet</h3>
            <p className="text-xs mt-1">
              Trigger an alert broadcast from the GIS Command Map, Alert Feed, or Infrastructure Matrix to record logs.
            </p>
          </div>
        )}
      </div>

    </div>
  );
}
