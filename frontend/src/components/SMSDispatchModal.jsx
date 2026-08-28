import React, { useState } from 'react';
import { 
  X, 
  Radio, 
  Send, 
  CheckCircle2, 
  Users, 
  Languages, 
  Phone, 
  ShieldAlert,
  Clock,
  Sparkles
} from 'lucide-react';

export default function SMSDispatchModal({
  alert,
  onClose,
  onDispatchSuccess
}) {
  const [recipientType, setRecipientType] = useState('ALL');
  const [language, setLanguage] = useState('en');
  const [customNote, setCustomNote] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [dispatchResult, setDispatchResult] = useState(null);

  if (!alert) return null;

  const handleSendDispatch = async () => {
    setIsSending(true);
    try {
      const res = await fetch('/api/alerts/dispatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          alert_id: alert.alert_id || 'ALERT-MANUAL',
          recipient_type: recipientType,
          language: language,
          custom_note: customNote || null,
        }),
      });
      const data = await res.json();
      setDispatchResult(data);
      if (onDispatchSuccess) onDispatchSuccess(data);
    } catch (err) {
      console.error('Dispatch failed', err);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[1100] flex items-center justify-center p-4">
      <div className="glass-card w-full max-w-lg bg-slate-900 border-slate-700 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        
        {/* Modal Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/80">
          <div className="flex items-center gap-2">
            <Radio className="w-5 h-5 text-cyan-400 animate-pulse" />
            <div>
              <h3 className="font-bold text-white text-sm font-heading">
                Emergency Dispatch &amp; Alert Broadcast
              </h3>
              <p className="text-[11px] text-slate-400">
                Twilio SMS / Fast2SMS Multi-Lingual Municipal Stub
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
        <div className="p-5 space-y-4 text-xs">
          
          {dispatchResult ? (
            /* Success State */
            <div className="space-y-4 py-2">
              <div className="bg-emerald-950/40 border border-emerald-500/40 p-4 rounded-xl text-center space-y-2">
                <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
                <h4 className="font-bold text-white text-sm">
                  Broadcast Dispatched Successfully!
                </h4>
                <p className="text-emerald-300 text-xs">
                  {dispatchResult.recipients_count} stakeholders notified via SMS &amp; WhatsApp gateway.
                </p>
                <div className="text-[10px] text-slate-400 font-mono">
                  Dispatch ID: {dispatchResult.dispatch_id} • Status: {dispatchResult.status}
                </div>
              </div>

              {/* Message Preview */}
              <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
                <span className="text-[10px] text-slate-400 block mb-1 font-semibold uppercase">
                  Transmitted Message Content:
                </span>
                <pre className="text-slate-200 text-xs font-mono whitespace-pre-wrap leading-relaxed">
                  {dispatchResult.message_preview}
                </pre>
              </div>

              {/* Recipient Roster Sample */}
              <div>
                <span className="text-[10px] text-slate-400 block mb-1.5 font-semibold uppercase">
                  Verified Delivery Sample:
                </span>
                <div className="space-y-1">
                  {dispatchResult.recipients_sample?.map((r, i) => (
                    <div key={i} className="flex justify-between items-center bg-slate-950/60 px-2.5 py-1.5 rounded text-[11px] border border-slate-800">
                      <span className="text-white font-medium">{r.name} ({r.role})</span>
                      <span className="font-mono text-cyan-400">{r.phone}</span>
                    </div>
                  ))}
                </div>
              </div>

              <button
                onClick={onClose}
                className="btn btn-secondary w-full text-xs font-bold py-2"
              >
                Close Window
              </button>
            </div>
          ) : (
            /* Form State */
            <>
              {/* Alert Context Chip */}
              <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="badge badge-critical">{alert.severity || 'ALERT'}</span>
                  <span className="text-[10px] text-slate-400 font-mono">{alert.alert_id}</span>
                </div>
                <div className="font-bold text-white text-xs">{alert.title}</div>
                <p className="text-slate-400 text-[11px]">{alert.action_directive}</p>
              </div>

              {/* Target Stakeholder Directory */}
              <div>
                <label className="block text-slate-300 font-semibold mb-1.5 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-cyan-400" /> Target Stakeholder Group
                </label>
                <select
                  value={recipientType}
                  onChange={(e) => setRecipientType(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg p-2 text-xs font-medium outline-none focus:border-cyan-400"
                >
                  <option value="ALL">📢 All KMC Stakeholders &amp; Emergency Units (Citywide)</option>
                  <option value="WARD_COUNCILORS">🏛️ Ward Councilors &amp; Borough Chairpersons</option>
                  <option value="TRAFFIC_POLICE">🚔 Kolkata Police Traffic HQ &amp; Traffic Guards</option>
                  <option value="HOSPITAL_SUPERINTENDENTS">🏥 Hospital Superintendents (SSKM, MedCol, NRS)</option>
                  <option value="DRAINAGE_DEP">⚙️ KMC Drainage &amp; Pumping Operations Team</option>
                </select>
              </div>

              {/* Language Selector */}
              <div>
                <label className="block text-slate-300 font-semibold mb-1.5 flex items-center gap-1.5">
                  <Languages className="w-3.5 h-3.5 text-cyan-400" /> Broadcast Language
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setLanguage('en')}
                    className={`py-1.5 rounded-lg text-xs font-bold border transition ${
                      language === 'en'
                        ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow'
                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => setLanguage('bn')}
                    className={`py-1.5 rounded-lg text-xs font-bold border transition ${
                      language === 'bn'
                        ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow'
                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    বাংলা (Bengali)
                  </button>
                  <button
                    type="button"
                    onClick={() => setLanguage('hi')}
                    className={`py-1.5 rounded-lg text-xs font-bold border transition ${
                      language === 'hi'
                        ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow'
                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    हिंदी (Hindi)
                  </button>
                </div>
              </div>

              {/* Custom Note */}
              <div>
                <label className="block text-slate-300 font-semibold mb-1.5">
                  Custom Operational Note (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Deploy 2x mobile suction pumps near Central Avenue..."
                  value={customNote}
                  onChange={(e) => setCustomNote(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg p-2 text-xs outline-none focus:border-cyan-400"
                />
              </div>

              {/* Submit Button */}
              <div className="pt-2">
                <button
                  onClick={handleSendDispatch}
                  disabled={isSending}
                  className="btn btn-primary w-full text-xs font-bold py-2.5 shadow-lg"
                >
                  {isSending ? (
                    <span>Broadcasting Telemetry...</span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <Send className="w-4 h-4" /> Transmit Emergency Broadcast
                    </span>
                  )}
                </button>
              </div>
            </>
          )}

        </div>

      </div>
    </div>
  );
}
