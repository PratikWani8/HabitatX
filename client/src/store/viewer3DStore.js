import { create } from 'zustand';

export const DEFAULT_LAYERS = {
  zoneBoundaries: true,
  labels: true,
  furniture: true,
  structure: true,
  crewMovement: false,
  evacuation: true,
  airCirculation: false,
  temperature: false,
  radiationShielding: false,
  resourceNetworks: false,
  engineeringWarnings: true,
};

export const useViewer3DStore = create((set, get) => ({
  // Camera & View Modes
  cameraMode: 'isometric', // 'orbit' | 'top' | 'isometric' | 'first_person'
  cameraResetNonce: 0,
  focusZoneNonce: 0,

  // Cutaway, Exploded & X-Ray Inspection Controls
  hideRoof: true,
  hiddenWalls: { north: false, south: false, east: false, west: false },
  hiddenModuleIds: [],
  isolatedModuleId: null,
  sectionPlaneY: null, // null = disabled, number = height in metres
  xRayMode: false,
  transparentExterior: false,
  explodedFactor: 0, // 0 to 1

  // Visualization Layers
  layers: { ...DEFAULT_LAYERS },

  // Tools & UI Panels
  activeTool: 'select', // 'select' | 'measure'
  measurementPoints: [], // [{ x, y, z }]
  measurementResults: [], // [{ id, a, b, distance }]
  leftPanelOpen: true,
  rightPanelOpen: true,
  bottomPanelOpen: true,
  inspectorTab: 'overview', // 'overview' | 'dimensions' | 'equipment' | 'connections' | 'checks' | 'simulation'
  qualityMode: 'high', // 'high' | 'low'

  // Astronaut Human-Scale Configuration (configurable, not hardcoded)
  astronautConfig: {
    eyeHeightMeters: 1.65,
    shoulderWidthMeters: 0.55,
    walkSpeedMetersPerSec: 2.2,
    minDoorClearanceMeters: 0.85,
  },

  // Simulation Playback State
  activeSimulation: 'evacuation', // 'crew_movement' | 'evacuation' | 'airflow' | 'temperature' | 'resource_failure'
  isPlaying: false,
  simSpeed: 1,
  simProgress: 0, // 0..1
  failedResourceZoneId: null,
  crewSimData: null,
  envSimData: null,
  simLog: [],
  fpsVirtualMove: { forward: false, backward: false, left: false, right: false },

  // Actions
  setCameraMode: (cameraMode) => set({ cameraMode }),
  triggerCameraReset: () => set((s) => ({ cameraResetNonce: s.cameraResetNonce + 1 })),
  triggerFocusZone: () => set((s) => ({ focusZoneNonce: s.focusZoneNonce + 1 })),

  setHideRoof: (hideRoof) => set({ hideRoof }),
  toggleWall: (wall) =>
    set((s) => ({
      hiddenWalls: { ...s.hiddenWalls, [wall]: !s.hiddenWalls[wall] },
    })),
  toggleModuleVisibility: (modId) =>
    set((s) => ({
      hiddenModuleIds: s.hiddenModuleIds.includes(modId)
        ? s.hiddenModuleIds.filter((id) => id !== modId)
        : [...s.hiddenModuleIds, modId],
    })),
  setIsolatedModuleId: (isolatedModuleId) => set({ isolatedModuleId }),
  setSectionPlaneY: (sectionPlaneY) => set({ sectionPlaneY }),
  setXRayMode: (xRayMode) => set({ xRayMode }),
  setTransparentExterior: (transparentExterior) => set({ transparentExterior }),
  setExplodedFactor: (explodedFactor) =>
    set({ explodedFactor: Math.max(0, Math.min(1, explodedFactor)) }),

  resetVisibility: () =>
    set({
      hideRoof: true,
      hiddenWalls: { north: false, south: false, east: false, west: false },
      hiddenModuleIds: [],
      isolatedModuleId: null,
      sectionPlaneY: null,
      xRayMode: false,
      transparentExterior: false,
      explodedFactor: 0,
      layers: { ...DEFAULT_LAYERS },
    }),

  toggleLayer: (key) =>
    set((s) => ({
      layers: { ...s.layers, [key]: !s.layers[key] },
    })),
  setLayer: (key, value) =>
    set((s) => ({
      layers: { ...s.layers, [key]: value },
    })),

  setActiveTool: (activeTool) => set({ activeTool }),
  addMeasurementPoint: (pt) =>
    set((s) => {
      if (s.measurementPoints.length === 0) {
        return { measurementPoints: [pt] };
      }
      const prev = s.measurementPoints[0];
      const dist = Math.hypot(pt.x - prev.x, pt.y - prev.y, pt.z - prev.z);
      return {
        measurementPoints: [],
        measurementResults: [
          ...s.measurementResults.slice(-9),
          {
            id: `m_${Date.now().toString(36)}`,
            a: prev,
            b: pt,
            distance: Number(dist.toFixed(2)),
          },
        ],
      };
    }),
  clearMeasurements: () => set({ measurementPoints: [], measurementResults: [] }),

  setPanelOpen: (panel, value) => set({ [panel]: value }),
  setInspectorTab: (inspectorTab) => set({ inspectorTab }),
  setQualityMode: (qualityMode) => set({ qualityMode }),
  updateAstronautConfig: (partial) =>
    set((s) => ({ astronautConfig: { ...s.astronautConfig, ...partial } })),

  setActiveSimulation: (activeSimulation) => set({ activeSimulation, simProgress: 0 }),
  setIsPlaying: (isPlaying) => set({ isPlaying }),
  setSimSpeed: (simSpeed) => set({ simSpeed }),
  setSimProgress: (simProgress) =>
    set({ simProgress: Math.max(0, Math.min(1, simProgress)) }),
  advanceSimProgress: (delta) => {
    const state = get();
    if (!state.isPlaying) return;
    const next = state.simProgress + delta * 0.14 * state.simSpeed;
    set({ simProgress: next >= 1 ? 0 : next });
  },
  setFailedResourceZoneId: (failedResourceZoneId) => set({ failedResourceZoneId }),
  setCrewSimData: (crewSimData) => set({ crewSimData }),
  setEnvSimData: (envSimData) => set({ envSimData }),
  appendSimLog: (entry) =>
    set((s) => ({
      simLog: [{ id: Date.now(), time: new Date().toLocaleTimeString(), text: entry }, ...s.simLog].slice(0, 25),
    })),
  setFpsVirtualKey: (dir, active) =>
    set((s) => ({
      fpsVirtualMove: { ...s.fpsVirtualMove, [dir]: active },
    })),
  resetFpsVirtualMove: () =>
    set({ fpsVirtualMove: { forward: false, backward: false, left: false, right: false } }),
}));
