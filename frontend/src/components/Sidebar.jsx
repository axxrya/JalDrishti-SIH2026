import React from 'react';
import { 
  Activity, 
  Building2, 
  CloudRain, 
  Radio, 
  Settings, 
  ChevronLeft, 
  ChevronRight,
  Waves,
  ShieldAlert,
  HelpCircle,
  BarChart3
} from 'lucide-react';

export default function Sidebar({ 
  activeTab, 
  setActiveTab, 
  isCollapsed, 
  setIsCollapsed,
  tier1AlertCount = 0,
  onOpenHelp
}) {
  const menuItems = [
    {
      id: 'map',
      label: '250m GIS Map',
      icon: Activity,
      badge: tier1AlertCount > 0 ? `${tier1AlertCount} Alert` : null,
      badgeColor: 'bg-red-500',
    },
    {
      id: 'matrix',
      label: 'Impact Priority Matrix',
      icon: Building2,
    },
    {
      id: 'simulation',
      label: 'Weather & Tide Studio',
      icon: CloudRain,
    },
    {
      id: 'dispatch',
      label: 'SMS / IVR Broadcasts',
      icon: Radio,
    },
    {
      id: 'settings',
      label: 'System Settings',
      icon: Settings,
    },
  ];

  return (
    <aside 
      className={`relative z-40 flex flex-col bg-[#0b1120] border-r border-white/10 transition-all duration-300 ${
        isCollapsed ? 'w-16' : 'w-64'
      }`}
    >
      {/* Top Brand Block */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-white/10 bg-[#070b14]/50">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="h-9 w-9 shrink-0 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20 ring-1 ring-white/20">
            <Waves className="w-5 h-5 text-white" />
          </div>
          {!isCollapsed && (
            <div className="truncate">
              <div className="flex items-center gap-1.5">
                <span className="font-heading font-black text-white text-base tracking-tight">JalDrishti</span>
                <span className="text-[9px] font-mono font-bold bg-cyan-500/20 text-cyan-400 px-1 py-0.2 rounded border border-cyan-500/30">
                  SIH26071
                </span>
              </div>
              <span className="text-[10px] text-slate-400 font-medium block -mt-0.5">
                KMC EOC Disaster Hub
              </span>
            </div>
          )}
        </div>

        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition"
          title={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
        >
          {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 py-4 px-2 space-y-1.5 overflow-y-auto">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold transition-all ${
                isActive
                  ? 'bg-gradient-to-r from-cyan-500/20 to-blue-600/10 text-cyan-400 border border-cyan-500/40 shadow-sm shadow-cyan-500/10'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 border border-transparent'
              }`}
              title={isCollapsed ? item.label : undefined}
            >
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-cyan-400' : 'text-slate-400'}`} />
              
              {!isCollapsed && (
                <div className="flex-1 flex items-center justify-between truncate text-left">
                  <span className="truncate">{item.label}</span>
                  {item.badge && (
                    <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold text-white font-mono uppercase ${item.badgeColor} animate-pulse`}>
                      {item.badge}
                    </span>
                  )}
                </div>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer Info & Help */}
      <div className="p-3 border-t border-white/10 bg-[#070b14]/50">
        <button
          onClick={onOpenHelp}
          className="w-full flex items-center gap-3 px-2 py-2 rounded-lg text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800 transition"
          title="Onboarding & Help Guide"
        >
          <HelpCircle className="w-4 h-4 text-cyan-400 shrink-0" />
          {!isCollapsed && <span>User Guide &amp; Docs</span>}
        </button>

        {!isCollapsed && (
          <div className="mt-2 pt-2 border-t border-white/5 text-[10px] text-slate-400 flex items-center justify-between">
            <span>KMC Ward Grid</span>
            <span className="font-mono text-cyan-400">250m Resolution</span>
          </div>
        )}
      </div>
    </aside>
  );
}
