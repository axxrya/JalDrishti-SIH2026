import React, { useState, useEffect, useCallback } from 'react';
import Header from './components/Header';
import MapDashboard from './components/MapDashboard';
import CellInspector from './components/CellInspector';
import AlertFeedPanel from './components/AlertFeedPanel';
import InfrastructureMatrix from './components/InfrastructureMatrix';
import SimulationControls from './components/SimulationControls';
import SMSDispatchModal from './components/SMSDispatchModal';
import DispatchLogViewer from './components/DispatchLogViewer';

export default function App() {
  const [activeTab, setActiveTab] = useState('map'); // 'map', 'matrix', 'simulation', 'dispatch'
  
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

  // Modals & Tools
  const [dispatchModalAlert, setDispatchModalAlert] = useState(null);
  const [isCloudburstPainterActive, setIsCloudburstPainterActive] = useState(false);
  const [loading, setLoading] = useState(true);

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
    // 10-second polling for live updates
    const interval = setInterval(fetchData, 10000);
    return () => clearInterval(interval);
  }, [fetchData]);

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

      // Find nearby facilities from ranked zones or filter facilities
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

  // Handle SMS modal dispatch success
  const handleDispatchSuccess = (result) => {
    setDispatchLogs((prev) => [result, ...prev]);
    fetchData();
  };

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 flex flex-col font-main selection:bg-cyan-500 selection:text-slate-950">
      
      {/* Top Bar Header */}
      <Header
        stats={stats}
        tier1Alerts={tier1Alerts}
        currentScenario={currentScenario}
        scenarios={scenarios}
        onSelectScenario={handleSelectScenario}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenDispatchModal={(alert) => setDispatchModalAlert(alert)}
      />

      {/* Main Content Area */}
      <main className="flex-1 relative overflow-hidden">
        
        {/* Tab 1: GIS Command Map & Live Alerts */}
        {activeTab === 'map' && (
          <div className="w-full h-full flex flex-col lg:flex-row">
            
            {/* Left/Center: Interactive Map */}
            <div className="flex-1 relative h-[60vh] lg:h-[calc(100vh-105px)]">
              <MapDashboard
                gridGeojson={gridGeojson}
                cells={cells}
                facilities={facilities}
                stations={stations}
                selectedCellId={selectedCellId}
                onSelectCell={handleSelectCell}
                onMapClickCloudburst={handleMapClickCloudburst}
                isCloudburstPainterActive={isCloudburstPainterActive}
              />
            </div>

            {/* Right Side: Live Alert Feed Panel */}
            <div className="w-full lg:w-[380px] xl:w-[420px] h-[40vh] lg:h-[calc(100vh-105px)] p-3 bg-slate-950/80 border-t lg:border-t-0 lg:border-l border-slate-800 flex flex-col">
              <AlertFeedPanel
                alerts={activeAlerts}
                onOpenDispatchModal={(alert) => setDispatchModalAlert(alert)}
              />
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

        {/* Tab 2: Infrastructure Priority Matrix */}
        {activeTab === 'matrix' && (
          <div className="h-[calc(100vh-105px)] overflow-y-auto">
            <InfrastructureMatrix
              rankedZones={rankedZones}
              onSelectCell={(cellId) => {
                handleSelectCell(cellId);
                setActiveTab('map');
              }}
              onOpenDispatchModal={(alert) => setDispatchModalAlert(alert)}
            />
          </div>
        )}

        {/* Tab 3: Simulation & Weather Studio */}
        {activeTab === 'simulation' && (
          <div className="h-[calc(100vh-105px)] overflow-y-auto">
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
          </div>
        )}

        {/* Tab 4: SMS / IVR Broadcast Logs */}
        {activeTab === 'dispatch' && (
          <div className="h-[calc(100vh-105px)] overflow-y-auto">
            <DispatchLogViewer logs={dispatchLogs} />
          </div>
        )}

      </main>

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
