import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import {
  Box,
  Eye,
  Grid,
  Save,
  Undo2,
  Redo2,
  RotateCcw,
  Maximize,
  Minimize,
  Camera,
  Download,
  PanelLeft,
  PanelRight,
  PanelBottom,
  ShieldCheck,
  AlertTriangle,
  Cpu,
  CheckCircle2,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  SlidersHorizontal,
} from 'lucide-react';
import { AppShell } from '../layouts/AppShell';
import { ErrorBoundary } from '../components/common/ErrorBoundary';
import { HabitatScene3D } from '../components/visualization/HabitatScene3D';
import { SectionController } from '../components/visualization/SectionController';
import { ZoneInspector } from '../components/visualization/ZoneInspector';
import { SimulationTimelineBar } from '../components/visualization/SimulationTimelineBar';
import { useResponsiveWorkspace } from '../hooks/useResponsiveWorkspace';
import { useEditorStore } from '../store/editorStore';
import { useViewer3DStore } from '../store/viewer3DStore';
import { mapLayoutTo3DScene } from '../utils/scene3DMapper';
import { computeHumanScaleClearances } from '../utils/collision3D';
import { exportCanvasPNG, exportObjectToGLTF } from '../utils/export3D';
import { api } from '../services/api';

const CAMERA_MODES = [
  ['isometric', 'Isometric', 'Iso'],
  ['orbit', 'Orbit', 'Orbit'],
  ['top', 'Top-Down', 'Top'],
  ['first_person', 'First-Person', 'FPS'],
];

export function Viewer3DPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryId = searchParams.get('layoutId') || '';

  const viewportWrapRef = useRef(null);
  const sceneBridgeRef = useRef(null);

  const [layouts, setLayouts] = useState([]);
  const [selectedLayoutId, setSelectedLayoutId] = useState(queryId);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fpsCollisionActive, setFpsCollisionActive] = useState(false);
  const [exportNotice, setExportNotice] = useState('');
  const [exportError, setExportError] = useState('');

  const storeLayoutId = useEditorStore((s) => s.layoutId);
  const layoutName = useEditorStore((s) => s.layoutName);
  const mission = useEditorStore((s) => s.mission);
  const zones = useEditorStore((s) => s.zones);
  const connections = useEditorStore((s) => s.connections);
  const validationResult = useEditorStore((s) => s.validationResult);
  const evacuationResult = useEditorStore((s) => s.evacuationResult);
  const selectedZoneIds = useEditorStore((s) => s.selectedZoneIds);
  const hasPast = useEditorStore((s) => s.past.length > 0);
  const hasFuture = useEditorStore((s) => s.future.length > 0);
  const isLoading = useEditorStore((s) => s.isLoading);
  const isSaving = useEditorStore((s) => s.isSaving);
  const isValidating = useEditorStore((s) => s.isValidating);
  const isDirty = useEditorStore((s) => s.isDirty);
  const storeError = useEditorStore((s) => s.error);
  const loadLayout = useEditorStore((s) => s.loadLayout);
  const saveLayout = useEditorStore((s) => s.saveLayout);
  const runValidation = useEditorStore((s) => s.runValidation);
  const selectZone = useEditorStore((s) => s.selectZone);
  const clearSelection = useEditorStore((s) => s.clearSelection);
  const undo = useEditorStore((s) => s.undo);
  const redo = useEditorStore((s) => s.redo);

  const cameraMode = useViewer3DStore((s) => s.cameraMode);
  const setCameraMode = useViewer3DStore((s) => s.setCameraMode);
  const triggerCameraReset = useViewer3DStore((s) => s.triggerCameraReset);
  const leftPanelOpen = useViewer3DStore((s) => s.leftPanelOpen);
  const rightPanelOpen = useViewer3DStore((s) => s.rightPanelOpen);
  const bottomPanelOpen = useViewer3DStore((s) => s.bottomPanelOpen);
  const setPanelOpen = useViewer3DStore((s) => s.setPanelOpen);
  const qualityMode = useViewer3DStore((s) => s.qualityMode);
  const setQualityMode = useViewer3DStore((s) => s.setQualityMode);
  const astronautConfig = useViewer3DStore((s) => s.astronautConfig);
  const crewSimData = useViewer3DStore((s) => s.crewSimData);
  const envSimData = useViewer3DStore((s) => s.envSimData);
  const setCrewSimData = useViewer3DStore((s) => s.setCrewSimData);
  const setEnvSimData = useViewer3DStore((s) => s.setEnvSimData);
  const appendSimLog = useViewer3DStore((s) => s.appendSimLog);
  const setIsPlaying = useViewer3DStore((s) => s.setIsPlaying);
  const setFpsVirtualKey = useViewer3DStore((s) => s.setFpsVirtualKey);

  const handleSceneReady = useCallback((bridge) => {
    sceneBridgeRef.current = bridge;
  }, []);

  const isDesktop = useResponsiveWorkspace({
    onNarrowInit: (width) => {
      setPanelOpen('leftPanelOpen', false);
      setPanelOpen('rightPanelOpen', false);
      if (width < 640) {
        setPanelOpen('bottomPanelOpen', false);
      }
    },
  });

  // Track fullscreen exit & Escape dismissal for mobile/tablet drawers
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !isDesktop) {
        setPanelOpen('leftPanelOpen', false);
        setPanelOpen('rightPanelOpen', false);
      }
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isDesktop, setPanelOpen]);

  const toggleLeftPanel = () => {
    const next = !leftPanelOpen;
    setPanelOpen('leftPanelOpen', next);
    if (next && !isDesktop) setPanelOpen('rightPanelOpen', false);
  };

  const toggleRightPanel = () => {
    const next = !rightPanelOpen;
    setPanelOpen('rightPanelOpen', next);
    if (next && !isDesktop) setPanelOpen('leftPanelOpen', false);
  };

  // Fetch available layouts list
  useEffect(() => {
    api
      .get('/layouts?limit=50')
      .then((res) => {
        const list = res.data.data || [];
        setLayouts(list);
        if (!selectedLayoutId) {
          if (storeLayoutId) setSelectedLayoutId(storeLayoutId);
          else if (list.length > 0) setSelectedLayoutId(list[0]._id);
        }
      })
      .catch(() => {});
  }, [selectedLayoutId, storeLayoutId]);

  // Load layout into unified editorStore if not already loaded (or when user switches layouts)
  useEffect(() => {
    if (!selectedLayoutId) return;
    if (storeLayoutId !== selectedLayoutId) {
      loadLayout(selectedLayoutId).then((loaded) => {
        if (loaded) {
          // Fetch latest persisted validation & evacuation data automatically
          api
            .get(`/validation/${selectedLayoutId}/latest`)
            .then((vRes) => {
              if (vRes.data.data) {
                useEditorStore.setState({
                  validationResult: vRes.data.data,
                  evacuationResult: vRes.data.data.evacuationAnalysis || null,
                });
              }
            })
            .catch(() => {});
        }
      });
    }
  }, [selectedLayoutId, storeLayoutId, loadLayout]);

  // Synchronized 3D scene derived directly from single-source-of-truth useEditorStore
  const sceneData = useMemo(() => {
    if (!storeLayoutId && zones.length === 0 && !mission) return null;
    return mapLayoutTo3DScene({
      layoutId: storeLayoutId,
      layoutName,
      mission,
      zones,
      connections,
      validationResult,
      evacuationResult,
    });
  }, [storeLayoutId, layoutName, mission, zones, connections, validationResult, evacuationResult]);

  const clearanceWarnings = useMemo(() => {
    if (!sceneData) return [];
    const minCorridor = mission?.engineeringRequirements?.minCorridorWidth ?? 1.2;
    return computeHumanScaleClearances(sceneData.zones, astronautConfig, minCorridor);
  }, [sceneData, mission, astronautConfig]);

  const handleRunCrewSim = useCallback(async () => {
    const id = storeLayoutId || selectedLayoutId;
    if (!id) return;
    try {
      if (isDirty) await saveLayout();
      const res = await api.post(`/simulations/${id}/crew-movement`);
      setCrewSimData(res.data.data);
      appendSimLog(`Crew movement simulated (${res.data.data.paths.length} paths).`);
    } catch (err) {
      setExportError(err.response?.data?.message || 'Crew movement simulation failed.');
    }
  }, [storeLayoutId, selectedLayoutId, isDirty, saveLayout, setCrewSimData, appendSimLog]);

  const handleRunEnvSim = useCallback(
    async (failedZoneId = null) => {
      const id = storeLayoutId || selectedLayoutId;
      if (!id) return;
      try {
        if (isDirty) await saveLayout();
        const res = await api.post(`/simulations/${id}/environment`, {
          failedZoneIds: failedZoneId ? [failedZoneId] : [],
        });
        setEnvSimData(res.data.data);
        appendSimLog(
          failedZoneId
            ? `Resource failure propagated from ${failedZoneId}.`
            : `Environmental topology updated (${res.data.data.networkLinks.length} links).`
        );
      } catch (err) {
        setExportError(err.response?.data?.message || 'Environment simulation failed.');
      }
    },
    [storeLayoutId, selectedLayoutId, isDirty, saveLayout, setEnvSimData, appendSimLog]
  );

  const handleRunSimulation = async (simType, failedId = null) => {
    if (simType === 'crew_movement') {
      await handleRunCrewSim();
      setIsPlaying(true);
    } else if (simType === 'evacuation') {
      await runValidation();
      appendSimLog('Evacuation graph refreshed from latest layout.');
      setIsPlaying(true);
    } else {
      await handleRunEnvSim(failedId);
      setIsPlaying(true);
    }
  };

  const handleExportPNG = () => {
    setExportError('');
    setExportNotice('');
    try {
      const canvas = sceneBridgeRef.current?.gl?.domElement;
      exportCanvasPNG(
        canvas,
        `${(layoutName || 'habitatx').replace(/\s+/g, '_').toLowerCase()}_3d.png`
      );
      setExportNotice('Exported 3D viewport PNG snapshot.');
    } catch (err) {
      setExportError(err.message);
    }
  };

  const handleExportGLB = async (selectedOnly = false) => {
    setExportError('');
    setExportNotice('');
    try {
      const root = sceneBridgeRef.current?.rootGroup;
      let targetObj = root;
      let suffix = 'habitat';
      if (selectedOnly && selectedZoneIds.length === 1 && root) {
        const zoneNode = root.getObjectByName(`Zone-${selectedZoneIds[0]}`);
        if (!zoneNode) {
          throw new Error('Selected zone 3D object not found.');
        }
        targetObj = zoneNode;
        suffix = selectedZoneIds[0];
      }
      const res = await exportObjectToGLTF(targetObj, {
        binary: true,
        filename: `${(layoutName || 'habitatx').replace(/\s+/g, '_').toLowerCase()}_${suffix}.glb`,
      });
      setExportNotice(`Exported GLB model (${(res.size / 1024).toFixed(1)} KB).`);
    } catch (err) {
      setExportError(err.message || 'GLB export failed.');
    }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement && viewportWrapRef.current) {
      viewportWrapRef.current.requestFullscreen?.().then(() => setIsFullscreen(true)).catch(() => {});
    } else if (document.fullscreenElement) {
      document.exitFullscreen?.().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  const selectedSingleZone = useMemo(
    () =>
      selectedZoneIds.length === 1
        ? sceneData?.zones?.find((z) => z.zoneId === selectedZoneIds[0]) || null
        : null,
    [sceneData, selectedZoneIds]
  );

  return (
    <AppShell workspaceTitle={layoutName ? `${layoutName} — 3D Digital Twin` : '3D Habitat Twin Viewer'}>
      <div
        ref={viewportWrapRef}
        className={`flex flex-col overflow-hidden bg-[#050505] ${
          isFullscreen ? 'h-[100dvh]' : 'h-[calc(100dvh-3.5rem)] min-h-[420px]'
        }`}
      >
        {/* TOP VIEWER TOOLBAR */}
        <div className="flex flex-col gap-1.5 border-b border-[#242424] bg-[#0A0A0A] px-2.5 py-2 sm:px-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
            <div className="flex min-w-0 flex-1 items-center gap-2 sm:flex-initial">
              <Box className="h-4 w-4 shrink-0 text-[#00D9FF]" />
              <select
                aria-label="Select Habitat Layout"
                value={selectedLayoutId}
                onChange={(e) => setSelectedLayoutId(e.target.value)}
                className="min-w-[120px] flex-1 rounded border border-[#242424] bg-[#101010] px-2 py-1 text-xs text-[#F5F5F5] sm:w-44 sm:flex-initial"
              >
                {layouts.map((l) => (
                  <option key={l._id} value={l._id}>
                    {l.layoutName}
                  </option>
                ))}
              </select>

              {sceneData && (
                <span className="hidden 2xl:inline font-mono text-[10px] text-[#929292]">
                  {sceneData.missionName} · {sceneData.hull.shape} ({sceneData.hull.width}×
                  {sceneData.hull.depth}×{sceneData.hull.height}m)
                </span>
              )}

              <span role="status" aria-live="polite" className="shrink-0 font-mono text-[10px] text-[#929292]">
                {isSaving ? 'SAVING...' : isDirty ? 'UNSAVED' : storeLayoutId ? 'SYNCED' : ''}
              </span>
            </div>

            {/* Mobile-only quick drawer buttons on top row */}
            <div className="flex items-center gap-1 lg:hidden">
              <button
                type="button"
                onClick={toggleLeftPanel}
                aria-expanded={leftPanelOpen}
                aria-label="Toggle Controls Panel"
                className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] ${
                  leftPanelOpen
                    ? 'border-[#00D9FF]/50 bg-[#00D9FF]/15 text-[#00D9FF]'
                    : 'border-[#242424] bg-[#101010] text-[#929292]'
                }`}
                title="Toggle Controls & Layers"
              >
                <PanelLeft className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Controls</span>
              </button>
              <button
                type="button"
                onClick={toggleRightPanel}
                aria-expanded={rightPanelOpen}
                aria-label="Toggle Inspector Panel"
                className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] ${
                  rightPanelOpen
                    ? 'border-[#00D9FF]/50 bg-[#00D9FF]/15 text-[#00D9FF]'
                    : 'border-[#242424] bg-[#101010] text-[#929292]'
                }`}
                title="Toggle Zone Inspector"
              >
                <PanelRight className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Inspector</span>
              </button>
              <button
                type="button"
                onClick={() => setPanelOpen('bottomPanelOpen', !bottomPanelOpen)}
                aria-expanded={bottomPanelOpen}
                aria-label="Toggle Simulation Timeline"
                className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] ${
                  bottomPanelOpen
                    ? 'border-[#00D9FF]/50 bg-[#00D9FF]/15 text-[#00D9FF]'
                    : 'border-[#242424] bg-[#101010] text-[#929292]'
                }`}
                title="Toggle Simulation Timeline"
              >
                <PanelBottom className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sim</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
            {/* Save, Undo, Redo */}
            <button
              type="button"
              onClick={saveLayout}
              disabled={isSaving || !storeLayoutId}
              className="inline-flex items-center gap-1 rounded border border-[#00D9FF]/40 bg-[#00D9FF]/10 px-2 py-1 text-xs text-[#00D9FF] disabled:opacity-40"
              title="Save synchronized changes"
            >
              <Save className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Save</span>
            </button>
            <button
              type="button"
              onClick={undo}
              disabled={!hasPast}
              aria-label="Undo"
              className="rounded border border-[#242424] bg-[#101010] p-1 text-[#929292] hover:text-[#F5F5F5] disabled:opacity-40"
              title="Undo"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={redo}
              disabled={!hasFuture}
              aria-label="Redo"
              className="rounded border border-[#242424] bg-[#101010] p-1 text-[#929292] hover:text-[#F5F5F5] disabled:opacity-40"
              title="Redo"
            >
              <Redo2 className="h-3.5 w-3.5" />
            </button>

            <div className="mx-0.5 hidden h-4 w-px bg-[#242424] sm:block" />

            {/* Camera Modes */}
            {CAMERA_MODES.map(([key, label, shortLabel]) => (
              <button
                key={key}
                type="button"
                onClick={() => setCameraMode(key)}
                aria-pressed={cameraMode === key}
                className={`inline-flex items-center gap-1 rounded border px-1.5 py-1 text-[11px] sm:px-2 ${
                  cameraMode === key
                    ? 'border-[#00D9FF] bg-[#00D9FF]/15 text-[#00D9FF]'
                    : 'border-[#242424] bg-[#101010] text-[#929292] hover:text-[#F5F5F5]'
                }`}
              >
                <Eye className="hidden h-3 w-3 sm:inline" />
                <span className="sm:hidden">{shortLabel}</span>
                <span className="hidden sm:inline">{label}</span>
              </button>
            ))}

            <button
              type="button"
              onClick={triggerCameraReset}
              aria-label="Reset Camera"
              className="rounded border border-[#242424] bg-[#101010] p-1 text-[#929292] hover:text-[#F5F5F5]"
              title="Reset Camera"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={runValidation}
              disabled={isValidating || !storeLayoutId}
              className="inline-flex items-center gap-1 rounded border border-[#20C997]/40 bg-[#20C997]/15 px-2 py-1 text-[11px] text-[#20C997] disabled:opacity-40"
              title="Run Engineering Validation"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Validate</span>
            </button>

            {/* Quality & Export */}
            <button
              type="button"
              onClick={() => setQualityMode(qualityMode === 'high' ? 'low' : 'high')}
              className="inline-flex items-center gap-1 rounded border border-[#242424] bg-[#101010] px-1.5 py-1 font-mono text-[10px] text-[#929292] hover:text-[#F5F5F5] sm:px-2"
              title="Toggle rendering quality for low-power hardware"
            >
              <Cpu className="h-3 w-3" /> {qualityMode.toUpperCase()}
            </button>

            <button
              type="button"
              onClick={handleExportPNG}
              className="inline-flex items-center gap-1 rounded border border-[#242424] bg-[#101010] px-1.5 py-1 text-[11px] text-[#F5F5F5] hover:border-[#00D9FF] sm:px-2"
              title="Export 3D View as PNG"
            >
              <Camera className="h-3.5 w-3.5 text-[#00D9FF]" />
              <span className="hidden sm:inline">PNG</span>
            </button>

            <button
              type="button"
              onClick={() => handleExportGLB(false)}
              className="inline-flex items-center gap-1 rounded border border-[#242424] bg-[#101010] px-1.5 py-1 text-[11px] text-[#F5F5F5] hover:border-[#00D9FF] sm:px-2"
              title="Export Habitat 3D Model (.glb)"
            >
              <Download className="h-3.5 w-3.5 text-[#00D9FF]" />
              <span className="hidden sm:inline">GLB</span>
            </button>

            {selectedZoneIds.length === 1 && (
              <button
                type="button"
                onClick={() => handleExportGLB(true)}
                className="inline-flex items-center gap-1 rounded border border-[#242424] bg-[#101010] px-2 py-1 text-[11px] text-[#F5B942]"
                title="Export Selected Module GLB"
              >
                Zone GLB
              </button>
            )}

            {/* Desktop Collapsible Panel Toggles */}
            <div className="hidden lg:flex items-center gap-1">
              <button
                type="button"
                onClick={toggleLeftPanel}
                aria-label="Toggle Controls Panel"
                aria-expanded={leftPanelOpen}
                className={`rounded border p-1 ${leftPanelOpen ? 'border-[#00D9FF]/40 text-[#00D9FF]' : 'border-[#242424] text-[#929292]'}`}
                title="Toggle Controls Panel"
              >
                <PanelLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={toggleRightPanel}
                aria-label="Toggle Inspector Panel"
                aria-expanded={rightPanelOpen}
                className={`rounded border p-1 ${rightPanelOpen ? 'border-[#00D9FF]/40 text-[#00D9FF]' : 'border-[#242424] text-[#929292]'}`}
                title="Toggle Inspector Panel"
              >
                <PanelRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setPanelOpen('bottomPanelOpen', !bottomPanelOpen)}
                aria-label="Toggle Simulation Timeline"
                aria-expanded={bottomPanelOpen}
                className={`rounded border p-1 ${bottomPanelOpen ? 'border-[#00D9FF]/40 text-[#00D9FF]' : 'border-[#242424] text-[#929292]'}`}
                title="Toggle Simulation Timeline"
              >
                <PanelBottom className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
              className="rounded border border-[#242424] bg-[#101010] p-1 text-[#929292] hover:text-[#F5F5F5]"
              title="Fullscreen"
            >
              {isFullscreen ? <Minimize className="h-3.5 w-3.5" /> : <Maximize className="h-3.5 w-3.5" />}
            </button>

            {selectedLayoutId && (
              <button
                type="button"
                onClick={() => navigate(`/editor/${selectedLayoutId}`)}
                className="inline-flex items-center gap-1 rounded border border-[#242424] bg-[#151515] px-2 py-1 text-[11px] text-[#F5F5F5] hover:border-[#00D9FF]"
                title="Open 2D CAD Editor"
              >
                <Grid className="h-3.5 w-3.5 text-[#00D9FF]" />
                <span className="hidden sm:inline">2D Editor</span>
              </button>
            )}
          </div>
        </div>

        {/* Status Banners */}
        {(storeError || exportError) && (
          <div role="alert" className="flex items-center gap-2 border-b border-[#FF4D4D]/40 bg-[#FF4D4D]/10 px-4 py-1.5 text-xs text-[#FF4D4D]">
            <AlertTriangle className="h-3.5 w-3.5" />
            <span>{storeError || exportError}</span>
          </div>
        )}
        {exportNotice && (
          <div role="status" aria-live="polite" className="flex items-center gap-2 border-b border-[#20C997]/40 bg-[#20C997]/10 px-4 py-1.5 text-xs text-[#20C997]">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>{exportNotice}</span>
          </div>
        )}

        {/* MAIN WORKSPACE (Desktop 3-Column / Mobile-Tablet Slide-Over Drawers) */}
        <div className="relative flex min-h-0 flex-1 overflow-hidden">
          {!isDesktop && (leftPanelOpen || rightPanelOpen) && (
            <div
              className="absolute inset-0 z-20 bg-black/65 backdrop-blur-[1px] lg:hidden"
              onClick={() => {
                setPanelOpen('leftPanelOpen', false);
                setPanelOpen('rightPanelOpen', false);
              }}
            />
          )}

          {leftPanelOpen && (
            <SectionController
              hull={sceneData?.hull}
              clearanceWarnings={clearanceWarnings}
              crewSimData={crewSimData}
              envSimData={envSimData}
              onRunCrewSim={handleRunCrewSim}
              onRunEnvSim={() => handleRunEnvSim(null)}
              onClose={() => setPanelOpen('leftPanelOpen', false)}
              className={!isDesktop ? 'absolute inset-y-0 left-0 z-30 shadow-2xl' : ''}
            />
          )}

          {/* 3D Viewport */}
          <div className="relative z-0 min-w-0 flex-1 overflow-hidden isolate">
            {isLoading ? (
              <div className="flex h-full items-center justify-center font-mono text-xs text-[#929292]">
                SYNCHRONIZING 3D DIGITAL TWIN...
              </div>
            ) : !sceneData ? (
              <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center text-xs text-[#929292]">
                <p>No saved habitat layout found to render in 3D.</p>
                <Link
                  to="/missions/new"
                  className="rounded border border-[#00D9FF] bg-[#00D9FF] px-4 py-2 text-xs font-semibold text-[#050505]"
                >
                  Configure Mission &amp; Habitat
                </Link>
              </div>
            ) : (
              <ErrorBoundary fallbackTitle="3D Digital Twin Renderer Error">
                <HabitatScene3D
                  sceneData={sceneData}
                  selectedZoneIds={selectedZoneIds}
                  onSelectZone={selectZone}
                  onClearSelection={clearSelection}
                  onCollisionWarning={setFpsCollisionActive}
                  onSceneReady={handleSceneReady}
                />
              </ErrorBoundary>
            )}

            {/* First-Person HUD & Exit-to-Orbit Control */}
            {cameraMode === 'first_person' && (
              <>
                <div className="absolute left-3 top-3 z-10 flex max-w-[calc(100%-1.5rem)] flex-wrap items-center gap-2 rounded border border-[#00D9FF]/50 bg-[#050505]/90 px-2.5 py-1.5 text-xs">
                  <span className="font-mono text-[10px] sm:text-[11px] text-[#00D9FF]">
                    FPS: <span className="hidden sm:inline">WASD / Arrows · Drag to Look</span>
                    <span className="sm:hidden">Drag to Look · D-Pad to Walk</span> · Eye{' '}
                    {astronautConfig.eyeHeightMeters}m
                  </span>
                  {fpsCollisionActive && (
                    <span className="font-mono text-[10px] text-[#F5B942]">WALL COLLISION</span>
                  )}
                  <button
                    type="button"
                    onClick={() => setCameraMode('orbit')}
                    className="rounded border border-[#242424] bg-[#151515] px-2 py-0.5 text-[11px] text-[#F5F5F5] hover:border-[#00D9FF]"
                  >
                    Exit to Orbit
                  </button>
                </div>

                {/* Touch-friendly Virtual Walk D-Pad on mobile/tablet */}
                <div className="absolute bottom-3 left-3 z-10 grid grid-cols-3 gap-1 rounded border border-[#242424] bg-[#050505]/85 p-1.5 lg:hidden select-none touch-none">
                  <div />
                  <button
                    type="button"
                    onPointerDown={() => setFpsVirtualKey('forward', true)}
                    onPointerUp={() => setFpsVirtualKey('forward', false)}
                    onPointerLeave={() => setFpsVirtualKey('forward', false)}
                    onPointerCancel={() => setFpsVirtualKey('forward', false)}
                    className="flex h-8 w-8 items-center justify-center rounded border border-[#242424] bg-[#101010] text-[#00D9FF] active:bg-[#00D9FF]/20"
                    aria-label="Walk forward"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <div />
                  <button
                    type="button"
                    onPointerDown={() => setFpsVirtualKey('left', true)}
                    onPointerUp={() => setFpsVirtualKey('left', false)}
                    onPointerLeave={() => setFpsVirtualKey('left', false)}
                    onPointerCancel={() => setFpsVirtualKey('left', false)}
                    className="flex h-8 w-8 items-center justify-center rounded border border-[#242424] bg-[#101010] text-[#00D9FF] active:bg-[#00D9FF]/20"
                    aria-label="Strafe left"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onPointerDown={() => setFpsVirtualKey('backward', true)}
                    onPointerUp={() => setFpsVirtualKey('backward', false)}
                    onPointerLeave={() => setFpsVirtualKey('backward', false)}
                    onPointerCancel={() => setFpsVirtualKey('backward', false)}
                    className="flex h-8 w-8 items-center justify-center rounded border border-[#242424] bg-[#101010] text-[#00D9FF] active:bg-[#00D9FF]/20"
                    aria-label="Walk backward"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onPointerDown={() => setFpsVirtualKey('right', true)}
                    onPointerUp={() => setFpsVirtualKey('right', false)}
                    onPointerLeave={() => setFpsVirtualKey('right', false)}
                    onPointerCancel={() => setFpsVirtualKey('right', false)}
                    className="flex h-8 w-8 items-center justify-center rounded border border-[#242424] bg-[#101010] text-[#00D9FF] active:bg-[#00D9FF]/20"
                    aria-label="Strafe right"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </>
            )}

            {/* Quick Inspect Floating Chip on Mobile/Tablet when a zone is selected */}
            {!isDesktop && selectedSingleZone && !rightPanelOpen && (
              <button
                type="button"
                onClick={toggleRightPanel}
                className="absolute bottom-3 right-3 z-10 inline-flex items-center gap-1.5 rounded border border-[#00D9FF]/60 bg-[#050505]/90 px-3 py-1.5 text-xs font-medium text-[#00D9FF] shadow-lg"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span className="max-w-[160px] truncate">Inspect: {selectedSingleZone.name}</span>
              </button>
            )}
          </div>

          {rightPanelOpen && (
            <ZoneInspector
              sceneData={sceneData}
              crewSimData={crewSimData}
              envSimData={envSimData}
              onClose={() => setPanelOpen('rightPanelOpen', false)}
              className={!isDesktop ? 'absolute inset-y-0 right-0 z-30 shadow-2xl' : ''}
            />
          )}
        </div>

        {/* BOTTOM SIMULATION TIMELINE */}
        {bottomPanelOpen && (
          <SimulationTimelineBar
            zones={sceneData?.zones || []}
            crewSimData={crewSimData}
            envSimData={envSimData}
            evacuationAnalysis={sceneData?.evacuationAnalysis}
            clearanceWarnings={clearanceWarnings}
            onRunSimulation={handleRunSimulation}
          />
        )}
      </div>
    </AppShell>
  );
}
