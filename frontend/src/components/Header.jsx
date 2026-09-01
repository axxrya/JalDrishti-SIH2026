import React, { useState, useEffect } from 'react';
import { 
  ShieldAlert, 
  Activity, 
  CloudRain, 
  Sparkles, 
  HelpCircle, 
  Radio, 
  CheckCircle2,
  Volume2,
  VolumeX,
  Play
} from 'lucide-react';

export default function Header({ 
  tier1Alerts, 
  currentScenario, 
  scenarios, 
  onSelectScenario, 
  onOpenHelp,
  onOpenDispatchModal,
  isAudioMuted = false,
  isAudioEnabled = true,
  onToggleMuteAudio,
  onTestAudio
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
    <header className="sticky top-0 z-30 flex flex-col bg-[#0b1120]/95 backdrop-blur-md border-b border-white/10">
      
      {/* Tier-1 Instant Rainfall Alert Banner */}
      {hasTier1 && (
        <div className="bg-gradient-to-r from-red-950 via-red-600 to-red-950 text-white px-4 py-1.5 flex items-center justify-between text-xs font-semibold animate-alert-glow border-b border-red-500/50 shadow-lg shadow-red-900/40 flex-wrap gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-2.5 w-2.5 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-white"></span>
            </span>
            <span className="tracking-wider uppercase font-black flex items-center gap-1.5 font-heading">
              <ShieldAlert className="w-4 h-4 text-white" /> TIER-1 INSTANT EARLY WARNING (&gt;64.5 mm/hr)
            </span>
            <span className="hidden md:inline font-normal text-red-100">
              | {tier1Alerts[0]?.title} — <strong className="font-mono text-white">{tier1Alerts[0]?.trigger_value}</strong>
            </span>
          </div>

          <div className="flex items-center gap-2">
            {/* Siren Silence/Unmute Button */}
            {onToggleMuteAudio && (
              <button
                onClick={onToggleMuteAudio}
                className={`px-2.5 py-0.5 rounded font-bold text-[11px] uppercase tracking-wider transition flex items-center gap-1.5 border shadow-sm ${
                  isAudioMuted 
                    ? 'bg-slate-900/80 text-red-200 border-red-400/40 hover:bg-slate-800' 
                    : 'bg-white text-red-700 hover:bg-red-50 border-white animate-pulse'
                }`}
                title={isAudioMuted ? "Unmute Alarm Siren" : "Silence Siren"}
              >
                {isAudioMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                <span>{isAudioMuted ? 'Unmute Siren' : 'Silence Siren'}</span>
              </button>
            )}

            <button 
              onClick={() => onOpenDispatchModal(tier1Alerts[0])}
              className="bg-white text-red-700 hover:bg-red-50 px-2.5 py-0.5 rounded font-bold text-[11px] uppercase tracking-wider transition shadow-sm"
            >
              Broadcast Emergency SMS
            </button>
          </div>
        </div>
      )}

      {/* Main Header Bar */}
      <div className="h-14 px-4 sm:px-6 flex items-center justify-between gap-4">
        
        {/* Left: Telemetry & EOC Badge */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-slate-900/80 px-2.5 py-1 rounded-full border border-white/10 text-xs">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="text-slate-300 font-semibold text-[11px]">Telemetry Online</span>
            <span className="text-slate-600 text-[10px]">•</span>
            <span className="text-cyan-400 font-mono text-[10px]">KMC Live Feeds</span>
          </div>
        </div>

        {/* Right: Weather Scenario Selector, Audio Control, Help Button & Clock */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          
          {/* Scenario Selector */}
          <div className="flex items-center gap-2 bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-700">
            <span className="text-[11px] text-slate-400 font-medium hidden sm:inline flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-cyan-400" /> Scenario:
            </span>
            <select
              value={currentScenario}
              onChange={(e) => onSelectScenario(e.target.value)}
              className="bg-slate-800 text-white text-xs font-semibold rounded px-2 py-0.5 outline-none border border-slate-700 cursor-pointer hover:border-cyan-500 transition"
            >
              {scenarios?.map((s) => (
                <option key={s.scenario_id} value={s.scenario_id}>
                  {s.icon} {s.name}
                </option>
              ))}
            </select>
          </div>

          {/* Audio Alarm Control */}
          <div className="flex items-center gap-1 bg-slate-900 px-1.5 py-0.5 rounded-lg border border-slate-700">
            <button
              onClick={onToggleMuteAudio}
              className={`p-1 rounded transition flex items-center gap-1 text-xs ${
                isAudioMuted || !isAudioEnabled
                  ? 'text-slate-400 hover:text-white'
                  : hasTier1
                    ? 'text-red-400 animate-pulse'
                    : 'text-cyan-400 hover:text-cyan-300'
              }`}
              title={isAudioMuted ? "Audio Siren Muted (Click to Unmute)" : "Audio Siren Enabled (Click to Mute)"}
            >
              {isAudioMuted || !isAudioEnabled ? (
                <VolumeX className="w-4 h-4 text-slate-400" />
              ) : (
                <Volume2 className={`w-4 h-4 ${hasTier1 ? 'text-red-400 animate-bounce' : 'text-cyan-400'}`} />
              )}
              <span className="hidden lg:inline text-[10px] font-semibold uppercase">
                {isAudioMuted ? 'Muted' : 'Siren'}
              </span>
            </button>

            <button
              onClick={onTestAudio}
              className="p-1 rounded text-slate-400 hover:text-cyan-300 transition text-xs flex items-center"
              title="Test Emergency Audio Siren"
            >
              <Play className="w-3 h-3" />
            </button>
          </div>

          {/* Help Button */}
          <button
            onClick={onOpenHelp}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white bg-slate-900 border border-slate-700 hover:border-cyan-500 transition flex items-center gap-1 text-xs"
            title="User Guide & System Architecture"
          >
            <HelpCircle className="w-4 h-4 text-cyan-400" />
            <span className="hidden md:inline text-[11px] font-semibold">Help</span>
          </button>

          {/* Live Clock */}
          <div className="hidden sm:flex flex-col items-end text-right pl-2 border-l border-white/10">
            <span className="font-mono font-bold text-xs text-cyan-400">{currentTime}</span>
            <span className="text-[9px] text-slate-400 uppercase tracking-wider">IST (UTC+5:30)</span>
          </div>

        </div>

      </div>

    </header>
  );
}
