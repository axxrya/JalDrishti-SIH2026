import React, { useState } from 'react';
import { 
  Settings, 
  ShieldCheck, 
  Sliders, 
  Volume2, 
  VolumeX, 
  Radio, 
  Database, 
  Save, 
  Play,
  CheckCircle2 
} from 'lucide-react';

export default function SettingsPanel({
  isAudioEnabled = true,
  setIsAudioEnabled,
  onTestAudio
}) {
  const [soundEnabled, setSoundEnabled] = useState(isAudioEnabled);
  const [heavyThreshold, setHeavyThreshold] = useState(64.5);
  const [bufferRadius, setBufferRadius] = useState(500);
  const [saved, setSaved] = useState(false);

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    if (setIsAudioEnabled) {
      setIsAudioEnabled(next);
    }
  };

  const handleSave = () => {
    if (setIsAudioEnabled) {
      setIsAudioEnabled(soundEnabled);
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6">
      
      {/* Title */}
      <div className="glass-panel p-5 border-white/10">
        <div className="flex items-center gap-2 mb-1">
          <Settings className="w-5 h-5 text-cyan-400" />
          <h2 className="text-xl font-black text-white font-heading">
            System &amp; Disaster Operations Settings
          </h2>
        </div>
        <p className="text-xs text-slate-400">
          Configure IMD meteorological early warning thresholds, spatial buffer distances, alert audio triggers, and telemetry feeds.
        </p>
      </div>

      {/* Threshold Config */}
      <div className="glass-panel p-5 border-white/10 space-y-4">
        <h3 className="text-sm font-bold text-white font-heading flex items-center gap-2">
          <Sliders className="w-4 h-4 text-cyan-400" /> Alert Thresholds &amp; Spatial Parameters
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          
          <div className="bg-slate-950/70 p-4 rounded-xl border border-white/10 space-y-2">
            <label className="text-slate-300 font-semibold block">
              Tier-1 Heavy Rain Threshold (mm/hr)
            </label>
            <input 
              type="number"
              value={heavyThreshold}
              onChange={(e) => setHeavyThreshold(Number(e.target.value))}
              className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg p-2 font-mono"
            />
            <p className="text-[10px] text-slate-400">
              Default: 64.5 mm/hr based on IMD heavy precipitation classification.
            </p>
          </div>

          <div className="bg-slate-950/70 p-4 rounded-xl border border-white/10 space-y-2">
            <label className="text-slate-300 font-semibold block">
              Hospital Impact Buffer Radius (Meters)
            </label>
            <input 
              type="number"
              value={bufferRadius}
              onChange={(e) => setBufferRadius(Number(e.target.value))}
              className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg p-2 font-mono"
            />
            <p className="text-[10px] text-slate-400">
              Default: 500m proximity for critical health and evacuation centers.
            </p>
          </div>

        </div>
      </div>

      {/* Audio & Gateway Integrations */}
      <div className="glass-panel p-5 border-white/10 space-y-4">
        <h3 className="text-sm font-bold text-white font-heading flex items-center gap-2">
          <Radio className="w-4 h-4 text-cyan-400" /> Dispatch Gateway &amp; Audio Alarms
        </h3>

        <div className="space-y-3 text-xs">
          
          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-950/70 border border-white/10">
            <div>
              <span className="font-semibold text-white block">Audible Siren on Tier-1 Alarm</span>
              <span className="text-[10px] text-slate-400">Synthesize dual-tone emergency siren pulse when zone exceeds 64.5 mm/hr</span>
            </div>
            <div className="flex items-center gap-2">
              {onTestAudio && (
                <button
                  onClick={onTestAudio}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-400 hover:text-cyan-300 font-bold flex items-center gap-1 transition text-xs border border-slate-700"
                  title="Play sample emergency siren"
                >
                  <Play className="w-3.5 h-3.5" /> Test Siren
                </button>
              )}
              <button
                onClick={handleToggleSound}
                className={`p-2 rounded-lg font-bold flex items-center gap-1.5 transition ${
                  soundEnabled ? 'bg-cyan-500 text-slate-950' : 'bg-slate-800 text-slate-400'
                }`}
              >
                {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                <span>{soundEnabled ? 'Enabled' : 'Muted'}</span>
              </button>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-950/70 border border-white/10 flex items-center justify-between">
            <div>
              <span className="font-semibold text-white block">Twilio / Fast2SMS Gateway Status</span>
              <span className="text-[10px] text-slate-400">Mock mode active (Automatic delivery simulation enabled)</span>
            </div>
            <span className="badge badge-low">Connected (Mock)</span>
          </div>

        </div>
      </div>

      {/* Save Button */}
      <div className="flex items-center justify-end gap-3">
        {saved && (
          <span className="text-xs text-emerald-400 flex items-center gap-1 font-semibold">
            <CheckCircle2 className="w-4 h-4" /> Settings updated successfully!
          </span>
        )}
        <button
          onClick={handleSave}
          className="btn btn-primary text-xs font-bold py-2 px-5"
        >
          <Save className="w-4 h-4" /> Save Configuration
        </button>
      </div>

    </div>
  );
}
