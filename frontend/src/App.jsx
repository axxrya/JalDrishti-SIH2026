import React, { useState, useEffect, useCallback } from 'react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import KPICards from './components/KPICards';
import MapDashboard from './components/MapDashboard';
import CellInspector from './components/CellInspector';
import AlertFeedPanel from './components/AlertFeedPanel';
import InfrastructureMatrix from './components/InfrastructureMatrix';
import SimulationControls from './components/SimulationControls';
import DispatchLogViewer from './components/DispatchLogViewer';
import SettingsPanel from './components/SettingsPanel';
import HelpModal from './components/HelpModal';
import AIChatAssistant from './components/AIChatAssistant';
import SMSDispatchModal from './components/SMSDispatchModal';
import { audioAlert } from './utils/audioAlert';

export default function App() {
  const [activeTab, setActiveTab] = useState('map'); // 'map', 'matrix', 'simulation', 'dispatch', 'settings'
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  
  // Data states
  const [stats, setStats] = useState(null);
  const [gridGeojson, setGridGeojson] = useState(null);
  const [cells, setCells] = useState([]);
  const [facilities, setFacilities] = useState([]);
  const [rankedZones, setRankedZones] = useState([]);
  const [stations, setStations] = useState([]);
  const [activeAlerts, setActiveAlerts] = useState([]);
  const [tier1Alerts, setTier1Alerts] = useState([]);
  const [scenarios, setScenarios] = useState([]);
  const [currentScenario, setCurrentScenario] = useState('BASELINE_NORMAL');
  const [dispatchLogs, setDispatchLogs] = useState([]);

  // Selected cell & explainability
  const [selectedCellId, setSelectedCellId] = useState(null);
  const [selectedCell, setSelectedCell] = useState(null);
  const [shapData, setShapData] = useState(null);
  const [cellNearbyFacilities, setCellNearbyFacilities] = useState([]);

  // Audio state
  const [isAudioMuted, setIsAudioMuted] = useState(audioAlert.isMuted);
  const [isAudioEnabled, setIsAudioEnabled] = useState(audioAlert.isEnabled);

  // Modals & Tools
  const [dispatchModalAlert, setDispatchModalAlert] = useState(null);
  const [isHelpModalOpen, setIsHelpModalOpen] = useState(false);
  const [isCloudburstPainterActive, setIsCloudburstPainterActive] = useState(false);
  const [loading, setLoading] = useState(true);

  // Unlock AudioContext on first user interaction anywhere
  useEffect(() => {
    const unlockAudio = () => {
      audioAlert.init();
      window.removeEventListener('click', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
    };
    window.addEventListener('click', unlockAudio);
    window.addEventListener('keydown', unlockAudio);

    return () => {
      window.removeEventListener('click', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
    };
  }, []);

  // Fetch all core system data
  const fetchData = useCallback(async () => {
    try {
      const [
        statsRes,
        gridRes,
        cellsRes,
        facRes,
        rankedRes,
        stnRes,
        alertsRes,
        t1Res,
        scenRes,
        logsRes,
      ] = await Promise.all([
        fetch('/api/dashboard/stats').then((r) => r.json()),
        fetch('/api/grid/geojson').then((r) => r.json()),
        fetch('/api/grid/cells').then((r) => r.json()),
        fetch('/api/infrastructure/facilities').then((r) => r.json()),
        fetch('/api/infrastructure/ranked-impact').then((r) => r.json()),
        fetch('/api/rainfall/stations').then((r) => r.json()),
        fetch('/api/alerts/active').then((r) => r.json()),
        fetch('/api/alerts/tier1').then((r) => r.json()),
        fetch('/api/simulation/scenarios').then((r) => r.json()),
        fetch('/api/alerts/dispatch-history').then((r) => r.json()),
      ]);

      setStats(statsRes);
      setGridGeojson(gridRes);
      setCells(cellsRes);
      setFacilities(facRes);
      setRankedZones(rankedRes);
      setStations(stnRes);
      setActiveAlerts(alertsRes);
      setTier1Alerts(t1Res);
      setScenarios(scenRes);
      setDispatchLogs(logsRes);
    } catch (err) {
      console.error('Error loading JalDrishti data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 10000);
    return () => clearInterval(interval);
  }, [fetchData]);

  // Audio siren trigger on Tier-1 Alerts
  useEffect(() => {
    if (tier1Alerts && tier1Alerts.length > 0) {
      audioAlert.startEmergencyAlarmLoop();
    } else {
      audioAlert.stopEmergencyAlarmLoop();
    }
    return () => {
      audioAlert.stopEmergencyAlarmLoop();
    };
  }, [tier1Alerts]);

  // Handle selecting a cell on map
  const handleSelectCell = async (cellId) => {
    setSelectedCellId(cellId);
    try {
      const [cellData, shapRes] = await Promise.all([
        fetch(`/api/grid/cell/${cellId}`).then((r) => r.json()),
        fetch(`/api/grid/explain/${cellId}`).then((r) => r.json()),
      ]);

      setSelectedCell(cellData);
      setShapData(shapRes);

      const matchingRanked = rankedZones.find((z) => z.cell_id === cellId);
      if (matchingRanked && matchingRanked.nearby_facilities) {
        setCellNearbyFacilities(matchingRanked.nearby_facilities);
      } else {
        setCellNearbyFacilities([]);
      }
    } catch (err) {
      console.error('Error fetching cell details:', err);
    }
  };

  // Handle scenario switch
  const handleSelectScenario = async (scenarioId) => {
    setCurrentScenario(scenarioId);
    setLoading(true);
    try {
      await fetch(`/api/simulation/select/${scenarioId}`, { method: 'POST' });
      await fetchData();
      if (selectedCellId) {
        handleSelectCell(selectedCellId);
      }
    } catch (err) {
      console.error('Failed to change scenario:', err);
    } finally {
      setLoading(false);
    }
  };

  // Handle interactive sliders
  const handleApplyCustomSliders = async ({ uniform_rain_mm_hr, tide_m, pump_pct }) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (uniform_rain_mm_hr !== undefined) params.append('uniform_rain_mm_hr', uniform_rain_mm_hr);
      if (tide_m !== undefined) params.append('tide_m', tide_m);
      if (pump_pct !== undefined) params.append('pump_pct', pump_pct);

      await fetch(`/api/simulation/custom?${params.toString()}`, { method: 'POST' });
      await fetchData();
      if (selectedCellId) {
        handleSelectCell(selectedCellId);
      }
    } catch (err) {
      console.error('Failed to apply custom parameters:', err);
    } finally {
      setLoading(false);
    }
  };

  // Handle map click with cloudburst painter
  const handleMapClickCloudburst = async (lat, lon) => {
    if (!isCloudburstPainterActive) return;

    setLoading(true);
    try {
      const params = new URLSearchParams({
        cloudburst_lat: lat,
        cloudburst_lon: lon,
        cloudburst_intensity_mm: 90.0,
      });

      await fetch(`/api/simulation/custom?${params.toString()}`, { method: 'POST' });
      await fetchData();
    } catch (err) {
      console.error('Failed to paint cloudburst:', err);
    } finally {
      setLoading(false);
      setIsCloudburstPainterActive(false);
    }
  };

  const handleDispatchSuccess = (result) => {
    setDispatchLogs((prev) => [result, ...prev]);
    fetchData();
  };

  // Audio control callbacks
  const handleToggleMuteAudio = () => {
    audioAlert.init();
    const muted = audioAlert.toggleMute();
    setIsAudioMuted(muted);
    if (!muted) {
      if (tier1Alerts && tier1Alerts.length > 0) {
        audioAlert.startEmergencyAlarmLoop();
      } else {
        audioAlert.playTestChime();
      }
    }
  };

  const handleTestAudio = () => {
    audioAlert.init();
    audioAlert.playSirenPulse();
  };

  const handleSetAudioEnabled = (val) => {
    audioAlert.setEnabled(val);
    setIsAudioEnabled(val);
    if (!val) {
      setIsAudioMuted(true);
    }
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#070b14] text-slate-100 font-main">
      
      {/* Left Collapsible Sidebar */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isCollapsed={isSidebarCollapsed}
        setIsCollapsed={setIsSidebarCollapsed}
        tier1AlertCount={tier1Alerts?.length || 0}
        onOpenHelp={() => setIsHelpModalOpen(true)}
      />

      {/* Main Content Layout */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        
        {/* Top Header */}
        <Header
          tier1Alerts={tier1Alerts}
          currentScenario={currentScenario}
          scenarios={scenarios}
          onSelectScenario={handleSelectScenario}
          onOpenHelp={() => setIsHelpModalOpen(true)}
          onOpenDispatchModal={(alert) => setDispatchModalAlert(alert)}
          isAudioMuted={isAudioMuted}
          isAudioEnabled={isAudioEnabled}
          onToggleMuteAudio={handleToggleMuteAudio}
          onTestAudio={handleTestAudio}
        />

        {/* Dynamic View Panel */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden p-4 space-y-4">
          
          {/* TAB 1: GIS Map View */}
          {activeTab === 'map' && (
            <div className="space-y-4 h-full flex flex-col">
              
              {/* KPI Cards Grid */}
              <KPICards 
                stats={stats} 
                isHeavyRain={tier1Alerts && tier1Alerts.length > 0} 
              />

              {/* Map + Live Feed Split */}
              <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[550px]">
                
                {/* Centerpiece Map (8 Cols on large) */}
                <div className="lg:col-span-8 xl:col-span-9 h-full min-h-[500px]">
                  <MapDashboard
                    gridGeojson={gridGeojson}
                    facilities={facilities}
                    stations={stations}
                    selectedCellId={selectedCellId}
                    onSelectCell={handleSelectCell}
                    onMapClickCloudburst={handleMapClickCloudburst}
                    isCloudburstPainterActive={isCloudburstPainterActive}
                  />
                </div>

                {/* Right: Live Alerts Feed Panel (4 Cols on large) */}
                <div className="lg:col-span-4 xl:col-span-3 h-full min-h-[400px]">
                  <AlertFeedPanel
                    alerts={activeAlerts}
                    onOpenDispatchModal={(alert) => setDispatchModalAlert(alert)}
                  />
                </div>

              </div>

              {/* Slide-out Cell Inspector */}
              {selectedCell && (
                <CellInspector
                  cell={selectedCell}
                  shapData={shapData}
                  nearbyFacilities={cellNearbyFacilities}
                  onClose={() => {
                    setSelectedCell(null);
                    setSelectedCellId(null);
                  }}
                  onOpenDispatchModal={(alert) => setDispatchModalAlert(alert)}
                />
              )}

            </div>
          )}

          {/* TAB 2: Infrastructure Priority Matrix */}
          {activeTab === 'matrix' && (
            <InfrastructureMatrix
              rankedZones={rankedZones}
              onSelectCell={(cellId) => {
                handleSelectCell(cellId);
                setActiveTab('map');
              }}
              onOpenDispatchModal={(alert) => setDispatchModalAlert(alert)}
            />
          )}

          {/* TAB 3: Simulation Studio */}
          {activeTab === 'simulation' && (
            <SimulationControls
              scenarios={scenarios}
              currentScenario={currentScenario}
              onSelectScenario={handleSelectScenario}
              onApplyCustomSliders={handleApplyCustomSliders}
              isCloudburstPainterActive={isCloudburstPainterActive}
              setIsCloudburstPainterActive={(val) => {
                setIsCloudburstPainterActive(val);
                if (val) setActiveTab('map');
              }}
            />
          )}

          {/* TAB 4: SMS / IVR Broadcast Logs */}
          {activeTab === 'dispatch' && (
            <DispatchLogViewer logs={dispatchLogs} />
          )}

          {/* TAB 5: Settings */}
          {activeTab === 'settings' && (
            <SettingsPanel 
              isAudioEnabled={isAudioEnabled}
              setIsAudioEnabled={handleSetAudioEnabled}
              onTestAudio={handleTestAudio}
            />
          )}

        </div>

      </div>

      {/* Floating AI Chat Assistant */}
      <AIChatAssistant 
        stats={stats} 
        rankedZones={rankedZones} 
        tier1Alerts={tier1Alerts} 
      />

      {/* Help / Onboarding Modal */}
      {isHelpModalOpen && (
        <HelpModal onClose={() => setIsHelpModalOpen(false)} />
      )}

      {/* SMS Dispatch Modal */}
      {dispatchModalAlert && (
        <SMSDispatchModal
          alert={dispatchModalAlert}
          onClose={() => setDispatchModalAlert(null)}
          onDispatchSuccess={handleDispatchSuccess}
        />
      )}

    </div>
  );
}
