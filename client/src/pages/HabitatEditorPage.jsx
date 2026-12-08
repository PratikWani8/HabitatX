import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Save,
  Undo2,
  Redo2,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Grid,
  Magnet,
  Box,
  ShieldCheck,
  Sparkles,
  Download,
  AlertTriangle,
  CheckCircle2,
  Info,
  Route,
  PanelLeft,
  PanelRight,
  PanelBottom,
  Plus,
  SlidersHorizontal,
} from 'lucide-react';
import { AppShell } from '../layouts/AppShell';
import { ZoneLibraryPanel } from '../components/editor/ZoneLibraryPanel';
import { HabitatCanvas2D } from '../components/editor/HabitatCanvas2D';
import { ZonePropertiesPanel } from '../components/editor/ZonePropertiesPanel';
import { StatusBadge } from '../components/common/StatusBadge';
import { useResponsiveWorkspace } from '../hooks/useResponsiveWorkspace';
import { useEditorStore } from '../store/editorStore';
import { useAuthStore } from '../store/authStore';
import { api } from '../services/api';
import { getHabitatBounds } from '../utils/habitatGeometry';

export function HabitatEditorPage() {
  const { layoutId: routeLayoutId } = useParams();
  const navigate = useNavigate();
  const stageRef = useRef(null);
  const [recentLayouts, setRecentLayouts] = useState([]);
  const [issueFilter, setIssueFilter] = useState('all');
  const [fitNonce, setFitNonce] = useState(0);
  const [leftPanelOpen, setLeftPanelOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [rightPanelOpen, setRightPanelOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [bottomPanelOpen, setBottomPanelOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 640 : true
  );

  const isDesktop = useResponsiveWorkspace({
    onNarrowInit: (width) => {
      setLeftPanelOpen(false);
      setRightPanelOpen(false);
      if (width < 640) setBottomPanelOpen(false);
    },
  });

  const user = useAuthStore((s) => s.user);
  const layoutId = useEditorStore((s) => s.layoutId);
  const layoutName = useEditorStore((s) => s.layoutName);
  const mission = useEditorStore((s) => s.mission);
  const zones = useEditorStore((s) => s.zones);
  const layoutSettings = useEditorStore((s) => s.layoutSettings);
  const selectedZoneIds = useEditorStore((s) => s.selectedZoneIds);
  const score = useEditorStore((s) => s.score);
  const validationResult = useEditorStore((s) => s.validationResult);
  const evacuationResult = useEditorStore((s) => s.evacuationResult);
  const showEvacuationOverlay = useEditorStore((s) => s.showEvacuationOverlay);
  const hasPast = useEditorStore((s) => s.past.length > 0);
  const hasFuture = useEditorStore((s) => s.future.length > 0);
  const zoom = useEditorStore((s) => s.zoom);
  const isLoading = useEditorStore((s) => s.isLoading);
  const isSaving = useEditorStore((s) => s.isSaving);
  const isValidating = useEditorStore((s) => s.isValidating);
  const isDirty = useEditorStore((s) => s.isDirty);
  const lastSavedAt = useEditorStore((s) => s.lastSavedAt);
  const error = useEditorStore((s) => s.error);
  const setLayoutName = useEditorStore((s) => s.setLayoutName);
  const setZoom = useEditorStore((s) => s.setZoom);
  const updateLayoutSettings = useEditorStore((s) => s.updateLayoutSettings);
  const loadLayout = useEditorStore((s) => s.loadLayout);
  const saveLayout = useEditorStore((s) => s.saveLayout);
  const runValidation = useEditorStore((s) => s.runValidation);
  const setShowEvacuationOverlay = useEditorStore((s) => s.setShowEvacuationOverlay);
  const undo = useEditorStore((s) => s.undo);
  const redo = useEditorStore((s) => s.redo);
  const copySelected = useEditorStore((s) => s.copySelected);
  const pasteClipboard = useEditorStore((s) => s.pasteClipboard);
  const deleteSelected = useEditorStore((s) => s.deleteSelected);
  const rotateSelected = useEditorStore((s) => s.rotateSelected);

  // Load specified layout + persisted validation, or redirect to latest
  useEffect(() => {
    let active = true;
    if (routeLayoutId) {
      loadLayout(routeLayoutId).then((loaded) => {
        if (!loaded || !active) return;
        api
          .get(`/validation/${routeLayoutId}/latest`)
          .then((vRes) => {
            if (!active) return;
            if (vRes.data.data) {
              useEditorStore.setState({
                validationResult: vRes.data.data,
                evacuationResult: vRes.data.data.evacuationAnalysis || null,
              });
            }
          })
          .catch(() => {});
      });
    } else {
      api
        .get('/layouts?limit=10')
        .then((res) => {
          if (!active) return;
          const list = res.data.data || [];
          setRecentLayouts(list);
          if (list.length > 0) {
            navigate(`/editor/${list[0]._id}`, { replace: true });
          }
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [routeLayoutId, loadLayout, navigate]);

  // Debounced autosave (1.5s)
  useEffect(() => {
    if (!isDirty || !layoutId) return;
    if (user?.preferences?.autosaveEnabled === false) return;
    const timer = setTimeout(() => {
      saveLayout();
    }, 1500);
    return () => clearTimeout(timer);
  }, [isDirty, layoutId, zones, layoutName, layoutSettings, saveLayout, user]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        copySelected();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        pasteClipboard();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        saveLayout();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        deleteSelected();
      } else if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        rotateSelected(90);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [undo, redo, copySelected, pasteClipboard, saveLayout, deleteSelected, rotateSelected]);

  // Close mobile drawers on Escape
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !isDesktop) {
        setLeftPanelOpen(false);
        setRightPanelOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isDesktop]);

  const toggleLeftPanel = () => {
    setLeftPanelOpen((prev) => {
      const next = !prev;
      if (next && !isDesktop) setRightPanelOpen(false);
      return next;
    });
  };

  const toggleRightPanel = () => {
    setRightPanelOpen((prev) => {
      const next = !prev;
      if (next && !isDesktop) setLeftPanelOpen(false);
      return next;
    });
  };

  const handleFitToScreen = () => {
    setFitNonce((n) => n + 1);
  };

  const handleExportJSON = () => {
    const data = {
      layoutName,
      mission: mission?.missionName,
      dimensions: mission?.dimensions,
      zones,
      score,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${layoutName.replace(/\s+/g, '_').toLowerCase() || 'habitat'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!routeLayoutId && recentLayouts.length === 0 && !isLoading) {
    return (
      <AppShell workspaceTitle="Habitat Layout Editor">
        <div className="mx-auto max-w-xl p-10 text-center">
          <div className="rounded border border-[#242424] bg-[#101010] p-8">
            <h2 className="font-display text-lg font-bold text-[#F5F5F5]">
              No Habitat Workspace Found
            </h2>
            <p className="mt-2 text-xs text-[#929292]">
              Configure a mission first to generate the habitat boundary and start placing zones.
            </p>
            <Link
              to="/missions/new"
              className="mt-4 inline-block rounded border border-[#00D9FF] bg-[#00D9FF] px-4 py-2 text-xs font-semibold text-[#050505]"
            >
              Configure Mission
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  const bounds = useMemo(() => getHabitatBounds(mission), [mission]);
  const totalArea = mission?.calculatedMetrics?.floorArea || bounds.width * bounds.height;
  const occupiedArea = useMemo(
    () => zones.reduce((sum, z) => sum + z.width * z.height, 0),
    [zones]
  );
  const unusedArea = Math.max(0, totalArea - occupiedArea);
  const utilization = totalArea > 0 ? Math.min(100, (occupiedArea / totalArea) * 100) : 0;

  const filteredIssues = useMemo(() => {
    const allIssues = [
      ...(validationResult?.issues || []),
      ...(validationResult?.passedChecks || []),
    ];
    return allIssues.filter((i) =>
      issueFilter === 'all' ? true : i.severity === issueFilter
    );
  }, [validationResult, issueFilter]);

  const selectedSingleZone =
    selectedZoneIds.length === 1
      ? zones.find((z) => z.zoneId === selectedZoneIds[0]) || null
      : null;

  return (
    <AppShell workspaceTitle={layoutName || '2D Habitat Layout Editor'}>
      <div className="flex h-[calc(100dvh-3.5rem)] min-h-[420px] flex-col overflow-hidden bg-[#050505]">
        {/* Top Editor Toolbar */}
        <div className="flex flex-col gap-1.5 border-b border-[#242424] bg-[#0A0A0A] px-2.5 py-2 sm:px-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
            <div className="flex min-w-0 flex-1 items-center gap-2 sm:flex-initial">
              <input
                aria-label="Habitat Layout Name"
                type="text"
                value={layoutName}
                onChange={(e) => setLayoutName(e.target.value)}
                className="min-w-[120px] flex-1 rounded border border-[#242424] bg-[#101010] px-2.5 py-1 text-xs font-semibold text-[#F5F5F5] focus:border-[#00D9FF] focus:outline-none sm:w-56 sm:flex-initial"
              />
              <span role="status" aria-live="polite" className="shrink-0 font-mono text-[10px] text-[#929292]">
                {isSaving
                  ? 'SAVING...'
                  : isDirty
                    ? 'UNSAVED'
                    : lastSavedAt
                      ? 'SAVED'
                      : ''}
              </span>
            </div>

            {/* Mobile/tablet drawer toggles */}
            <div className="flex items-center gap-1 lg:hidden">
              <button
                type="button"
                onClick={toggleLeftPanel}
                aria-label="Toggle Zone Library"
                aria-expanded={leftPanelOpen}
                className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] ${
                  leftPanelOpen
                    ? 'border-[#00D9FF]/50 bg-[#00D9FF]/15 text-[#00D9FF]'
                    : 'border-[#242424] bg-[#101010] text-[#929292]'
                }`}
                title="Toggle Zone Library"
              >
                <PanelLeft className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Zones</span>
              </button>
              <button
                type="button"
                onClick={toggleRightPanel}
                aria-label="Toggle Zone Inspector"
                aria-expanded={rightPanelOpen}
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
                onClick={() => setBottomPanelOpen((v) => !v)}
                aria-label="Toggle Telemetry and Checks"
                aria-expanded={bottomPanelOpen}
                className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] ${
                  bottomPanelOpen
                    ? 'border-[#00D9FF]/50 bg-[#00D9FF]/15 text-[#00D9FF]'
                    : 'border-[#242424] bg-[#101010] text-[#929292]'
                }`}
                title="Toggle Telemetry & Checks"
              >
                <PanelBottom className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Checks</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
            <button
              type="button"
              onClick={saveLayout}
              disabled={isSaving}
              className="inline-flex items-center gap-1 rounded border border-[#00D9FF]/50 bg-[#00D9FF]/10 px-2 py-1 text-xs font-medium text-[#00D9FF] hover:bg-[#00D9FF]/20 sm:px-2.5"
              title="Save Layout (Ctrl+S)"
            >
              <Save className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Save</span>
            </button>

            <button
              type="button"
              onClick={undo}
              disabled={!hasPast}
              aria-label="Undo"
              className="rounded border border-[#242424] bg-[#101010] p-1.5 text-[#929292] hover:text-[#F5F5F5] disabled:opacity-40"
              title="Undo (Ctrl+Z)"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={redo}
              disabled={!hasFuture}
              aria-label="Redo"
              className="rounded border border-[#242424] bg-[#101010] p-1.5 text-[#929292] hover:text-[#F5F5F5] disabled:opacity-40"
              title="Redo (Ctrl+Y)"
            >
              <Redo2 className="h-3.5 w-3.5" />
            </button>

            <div className="mx-0.5 hidden h-4 w-px bg-[#242424] sm:block" />

            <button
              type="button"
              onClick={() => setZoom(zoom + 0.15)}
              aria-label="Zoom In"
              className="rounded border border-[#242424] bg-[#101010] p-1.5 text-[#929292] hover:text-[#F5F5F5]"
              title="Zoom In"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(zoom - 0.15)}
              aria-label="Zoom Out"
              className="rounded border border-[#242424] bg-[#101010] p-1.5 text-[#929292] hover:text-[#F5F5F5]"
              title="Zoom Out"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleFitToScreen}
              aria-label="Fit to Screen"
              className="rounded border border-[#242424] bg-[#101010] p-1.5 text-[#929292] hover:text-[#F5F5F5]"
              title="Fit to Screen"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => updateLayoutSettings({ showGrid: !layoutSettings.showGrid })}
              aria-pressed={Boolean(layoutSettings.showGrid)}
              aria-label="Toggle Grid"
              className={`rounded border p-1.5 ${
                layoutSettings.showGrid
                  ? 'border-[#00D9FF]/50 bg-[#00D9FF]/10 text-[#00D9FF]'
                  : 'border-[#242424] bg-[#101010] text-[#929292]'
              }`}
              title="Toggle Grid"
            >
              <Grid className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => updateLayoutSettings({ snapToGrid: !layoutSettings.snapToGrid })}
              aria-pressed={Boolean(layoutSettings.snapToGrid)}
              aria-label="Toggle Snap to Grid"
              className={`rounded border p-1.5 ${
                layoutSettings.snapToGrid
                  ? 'border-[#00D9FF]/50 bg-[#00D9FF]/10 text-[#00D9FF]'
                  : 'border-[#242424] bg-[#101010] text-[#929292]'
              }`}
              title="Snap to Grid"
            >
              <Magnet className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setShowEvacuationOverlay(!showEvacuationOverlay)}
              aria-pressed={Boolean(showEvacuationOverlay)}
              aria-label="Toggle Evacuation Paths"
              className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-xs ${
                showEvacuationOverlay
                  ? 'border-[#20C997]/50 bg-[#20C997]/10 text-[#20C997]'
                  : 'border-[#242424] bg-[#101010] text-[#929292]'
              }`}
              title="Toggle Evacuation Paths"
            >
              <Route className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Egress</span>
            </button>

            <div className="mx-0.5 hidden h-4 w-px bg-[#242424] sm:block" />

            <button
              type="button"
              onClick={() => navigate(`/viewer-3d?layoutId=${layoutId}`)}
              className="inline-flex items-center gap-1 rounded border border-[#242424] bg-[#101010] px-2 py-1 text-xs text-[#F5F5F5] hover:border-[#00D9FF] sm:px-2.5"
              title="Open 3D Digital Twin"
            >
              <Box className="h-3.5 w-3.5 text-[#00D9FF]" />
              <span className="hidden sm:inline">3D View</span>
            </button>

            <button
              type="button"
              onClick={runValidation}
              disabled={isValidating}
              className="inline-flex items-center gap-1 rounded border border-[#20C997]/50 bg-[#20C997]/15 px-2 py-1 text-xs font-medium text-[#20C997] hover:bg-[#20C997]/25 sm:px-2.5"
              title="Run Validation Checks"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">
                {isValidating ? 'Validating...' : 'Validate'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigate(`/assistant?layoutId=${layoutId}`)}
              className="inline-flex items-center gap-1 rounded border border-[#4D9DFF]/40 bg-[#4D9DFF]/10 px-2 py-1 text-xs font-medium text-[#4D9DFF] hover:bg-[#4D9DFF]/20 sm:px-2.5"
              title="Optimize / AI Assistant"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Optimize / AI</span>
            </button>

            <button
              type="button"
              onClick={handleExportJSON}
              className="inline-flex items-center gap-1 rounded border border-[#242424] bg-[#101010] px-2 py-1 text-xs text-[#929292] hover:text-[#F5F5F5] sm:px-2.5"
              title="Export Layout JSON"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Export</span>
            </button>

            {/* Desktop Panel Toggles */}
            <div className="hidden lg:flex items-center gap-1">
              <button
                type="button"
                onClick={toggleLeftPanel}
                aria-label="Toggle Zone Library"
                aria-expanded={leftPanelOpen}
                className={`rounded border p-1.5 ${
                  leftPanelOpen
                    ? 'border-[#00D9FF]/40 text-[#00D9FF]'
                    : 'border-[#242424] text-[#929292]'
                }`}
                title="Toggle Zone Library"
              >
                <PanelLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={toggleRightPanel}
                aria-label="Toggle Zone Inspector"
                aria-expanded={rightPanelOpen}
                className={`rounded border p-1.5 ${
                  rightPanelOpen
                    ? 'border-[#00D9FF]/40 text-[#00D9FF]'
                    : 'border-[#242424] text-[#929292]'
                }`}
                title="Toggle Zone Inspector"
              >
                <PanelRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setBottomPanelOpen((v) => !v)}
                aria-label="Toggle Validation Panel"
                aria-expanded={bottomPanelOpen}
                className={`rounded border p-1.5 ${
                  bottomPanelOpen
                    ? 'border-[#00D9FF]/40 text-[#00D9FF]'
                    : 'border-[#242424] text-[#929292]'
                }`}
                title="Toggle Validation Panel"
              >
                <PanelBottom className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {error && (
          <div role="alert" className="border-b border-[#FF4D4D]/40 bg-[#FF4D4D]/10 px-4 py-1.5 text-xs text-[#FF4D4D]">
            {error}
          </div>
        )}

        {/* Main Workspace (Desktop 3-Column / Mobile-Tablet Slide-Over Drawers) */}
        <div className="relative flex min-h-0 flex-1 overflow-hidden">
          {!isDesktop && (leftPanelOpen || rightPanelOpen) && (
            <div
              className="absolute inset-0 z-20 bg-black/65 backdrop-blur-[1px] lg:hidden"
              onClick={() => {
                setLeftPanelOpen(false);
                setRightPanelOpen(false);
              }}
            />
          )}

          {leftPanelOpen && (
            <ZoneLibraryPanel
              onClose={() => setLeftPanelOpen(false)}
              className={!isDesktop ? 'absolute inset-y-0 left-0 z-30 shadow-2xl' : ''}
            />
          )}

          <div className="relative flex min-w-0 flex-1 overflow-hidden">
            <HabitatCanvas2D stageRef={stageRef} fitNonce={fitNonce} />

            {/* Mobile/Tablet Floating Quick-Action Chips */}
            {!isDesktop && !leftPanelOpen && (
              <button
                type="button"
                onClick={toggleLeftPanel}
                className="absolute bottom-3 left-3 z-10 inline-flex items-center gap-1.5 rounded border border-[#00D9FF]/50 bg-[#0A0A0A]/90 px-3 py-1.5 text-xs font-medium text-[#00D9FF] shadow-lg"
              >
                <Plus className="h-3.5 w-3.5" /> Add Zone
              </button>
            )}
            {!isDesktop && selectedZoneIds.length > 0 && !rightPanelOpen && (
              <button
                type="button"
                onClick={toggleRightPanel}
                className="absolute bottom-3 right-3 z-10 inline-flex items-center gap-1.5 rounded border border-[#00D9FF]/60 bg-[#0A0A0A]/90 px-3 py-1.5 text-xs font-medium text-[#00D9FF] shadow-lg"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span className="max-w-[150px] truncate">
                  {selectedSingleZone
                    ? `Edit: ${selectedSingleZone.name}`
                    : `Edit ${selectedZoneIds.length} Zones`}
                </span>
              </button>
            )}
          </div>

          {rightPanelOpen && (
            <ZonePropertiesPanel
              onClose={() => setRightPanelOpen(false)}
              className={!isDesktop ? 'absolute inset-y-0 right-0 z-30 shadow-2xl' : ''}
            />
          )}
        </div>

        {/* Bottom Engineering Telemetry & Validation Panel */}
        {bottomPanelOpen && (
          <div className="flex h-auto max-h-[38dvh] lg:h-36 shrink-0 flex-col border-t border-[#242424] bg-[#0A0A0A]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#242424] px-3 py-1.5 text-xs">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px]">
              <span>
                SCORE:{' '}
                <strong className="text-[#00D9FF]">{score?.overall || 0}/100</strong>
              </span>
              <span className="text-[#929292]">
                OCCUPIED: <strong className="text-[#F5F5F5]">{occupiedArea.toFixed(1)}m²</strong> /{' '}
                {totalArea.toFixed(1)}m² ({utilization.toFixed(0)}%)
              </span>
              <span className="text-[#929292]">
                UNUSED: <strong className="text-[#F5F5F5]">{unusedArea.toFixed(1)}m²</strong>
              </span>
              <span className="text-[#929292]">
                ZONES: <strong className="text-[#F5F5F5]">{zones.length}</strong>
              </span>
              {evacuationResult && (
                <span className="text-[#929292]">
                  EXITS:{' '}
                  <strong className="text-[#20C997]">
                    {evacuationResult.accessibleExits}/{evacuationResult.totalExits}
                  </strong>
                </span>
              )}
            </div>

            <div className="flex items-center gap-1 font-mono text-[10px]">
              {['all', 'critical', 'warning', 'passed'].map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setIssueFilter(f)}
                  aria-pressed={issueFilter === f}
                  className={`rounded border px-2 py-0.5 uppercase ${
                    issueFilter === f
                      ? 'border-[#00D9FF] bg-[#00D9FF]/15 text-[#00D9FF]'
                      : 'border-[#242424] bg-[#101010] text-[#929292]'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-3 py-2">
            {!validationResult ? (
              <div className="flex h-full items-center justify-between text-xs text-[#858585]">
                <span>
                  Click <strong className="text-[#20C997]">Validate</strong> in the toolbar to run
                  overlap, boundary, acoustic, evacuation pathfinding, and mission requirement
                  checks.
                </span>
              </div>
            ) : filteredIssues.length === 0 ? (
              <div className="text-xs text-[#858585]">No checks matching current filter.</div>
            ) : (
              <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
                {filteredIssues.map((item) => (
                  <div
                    key={item.issueId}
                    className="flex items-start justify-between gap-2 rounded border border-[#242424] bg-[#101010] px-2.5 py-1.5 text-[11px]"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        {item.severity === 'critical' ? (
                          <AlertTriangle className="h-3 w-3 shrink-0 text-[#FF4D4D]" />
                        ) : item.severity === 'warning' ? (
                          <AlertTriangle className="h-3 w-3 shrink-0 text-[#F5B942]" />
                        ) : item.severity === 'passed' ? (
                          <CheckCircle2 className="h-3 w-3 shrink-0 text-[#20C997]" />
                        ) : (
                          <Info className="h-3 w-3 shrink-0 text-[#4D9DFF]" />
                        )}
                        <span className="truncate font-medium text-[#F5F5F5]">
                          {item.category}
                        </span>
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-[#929292]">{item.description}</p>
                    </div>
                    <StatusBadge variant={item.severity}>{item.severity}</StatusBadge>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        )}
      </div>
    </AppShell>
  );
}
