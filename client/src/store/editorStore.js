import { create } from 'zustand';
import { api } from '../services/api';
import { ZONE_DEFINITIONS } from '../constants/theme';
import { clampZoneToHabitat, getHabitatBounds, snapValue } from '../utils/habitatGeometry';

function makeZoneId() {
  return `zone_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

function cloneZones(zones = []) {
  return zones.map((z) => ({
    ...z,
    customProperties: z.customProperties
      ? {
          ...z.customProperties,
          equipment: Array.isArray(z.customProperties.equipment)
            ? [...z.customProperties.equipment]
            : [],
        }
      : {},
  }));
}

function cloneConnections(connections = []) {
  return connections.map((c) => ({ ...c }));
}

function cloneSnapshot(zones, connections) {
  return {
    zones: cloneZones(zones),
    connections: cloneConnections(connections),
  };
}

export const useEditorStore = create((set, get) => ({
  layoutId: null,
  layoutName: '',
  mission: null,
  zones: [],
  connections: [],
  layoutSettings: {
    scalePxPerMeter: 50,
    gridSizeMeters: 0.5,
    snapToGrid: true,
    showGrid: true,
    showConnections: true,
    showMeasurements: true,
  },
  score: {
    overall: 0,
    spaceEfficiency: 0,
    safety: 0,
    zoneSeparation: 0,
    accessibility: 0,
    crewComfort: 0,
    missionRequirements: 0,
  },
  validationResult: null,
  evacuationResult: null,
  showEvacuationOverlay: false,
  viewMode: '2d', // '2d' | '3d'

  selectedZoneIds: [],
  clipboard: [],
  past: [],
  future: [],

  zoom: 1,
  stagePos: { x: 48, y: 48 },

  isLoading: false,
  isSaving: false,
  isValidating: false,
  isDirty: false,
  lastSavedAt: null,
  error: null,

  setViewMode: (mode) => set({ viewMode: mode }),
  setShowEvacuationOverlay: (val) => set({ showEvacuationOverlay: val }),
  setZoom: (zoom) => set({ zoom: Math.max(0.35, Math.min(2.8, zoom)) }),
  setStagePos: (pos) => set({ stagePos: pos }),

  updateLayoutSettings: (partial) =>
    set((s) => ({
      layoutSettings: { ...s.layoutSettings, ...partial },
      isDirty: true,
    })),

  setLayoutName: (layoutName) => set({ layoutName, isDirty: true }),

  selectZone: (zoneId, additive = false) =>
    set((s) => {
      if (!zoneId) return { selectedZoneIds: [] };
      if (!additive) return { selectedZoneIds: [zoneId] };
      const exists = s.selectedZoneIds.includes(zoneId);
      return {
        selectedZoneIds: exists
          ? s.selectedZoneIds.filter((id) => id !== zoneId)
          : [...s.selectedZoneIds, zoneId],
      };
    }),

  clearSelection: () => set({ selectedZoneIds: [] }),

  pushHistory: () => {
    const { zones, connections, past } = get();
    const snap = cloneSnapshot(zones, connections);
    set({
      past: [...past.slice(-29), snap],
      future: [],
    });
  },

  undo: () => {
    const { past, future, zones, connections } = get();
    if (past.length === 0) return;
    const prev = past[past.length - 1];
    const currentSnap = cloneSnapshot(zones, connections);
    set({
      zones: prev.zones,
      connections: prev.connections,
      past: past.slice(0, -1),
      future: [currentSnap, ...future.slice(0, 29)],
      selectedZoneIds: [],
      isDirty: true,
    });
  },

  redo: () => {
    const { past, future, zones, connections } = get();
    if (future.length === 0) return;
    const next = future[0];
    const currentSnap = cloneSnapshot(zones, connections);
    set({
      zones: next.zones,
      connections: next.connections,
      past: [...past.slice(-29), currentSnap],
      future: future.slice(1),
      selectedZoneIds: [],
      isDirty: true,
    });
  },

  addZone: (type, position = null) => {
    const { mission, zones, layoutSettings, pushHistory } = get();
    const def = ZONE_DEFINITIONS[type] || ZONE_DEFINITIONS.work;
    const bounds = getHabitatBounds(mission);
    const grid = layoutSettings.gridSizeMeters || 0.5;
    const snap = layoutSettings.snapToGrid;

    const rawX = position ? position.x - def.defaultWidth / 2 : bounds.width / 2 - def.defaultWidth / 2;
    const rawY = position ? position.y - def.defaultHeight / 2 : bounds.height / 2 - def.defaultHeight / 2;

    const sameCount = zones.filter((z) => z.type === type).length + 1;
    const newZone = clampZoneToHabitat(
      {
        zoneId: makeZoneId(),
        type: def.type,
        name: `${def.label} ${sameCount}`,
        x: snapValue(rawX, grid, snap),
        y: snapValue(rawY, grid, snap),
        width: def.defaultWidth,
        height: def.defaultHeight,
        rotation: 0,
        floor: 1,
        area: Number((def.defaultWidth * def.defaultHeight).toFixed(2)),
        volume: Number((def.defaultWidth * def.defaultHeight * bounds.ceilingHeight).toFixed(2)),
        capacity: def.defaultCapacity,
        noiseLevel: def.defaultNoise,
        priority: def.priority,
        color: def.color,
        customProperties: {
          notes: '',
          equipment: [],
          acousticIsolation: type === 'sleeping' ? 6 : 0,
          isOccupied: def.isOccupied,
          doorPosition: 'auto',
        },
      },
      mission
    );

    pushHistory();
    set({
      zones: [...zones, newZone],
      selectedZoneIds: [newZone.zoneId],
      isDirty: true,
    });
    return newZone;
  },

  updateZone: (zoneId, updates, recordHistory = true) => {
    const { zones, mission, layoutSettings, pushHistory } = get();
    const bounds = getHabitatBounds(mission);
    const grid = layoutSettings.gridSizeMeters || 0.5;
    const snap = layoutSettings.snapToGrid;

    if (recordHistory) pushHistory();

    const nextZones = zones.map((z) => {
      if (z.zoneId !== zoneId) return z;
      const merged = {
        ...z,
        ...updates,
        customProperties: {
          ...z.customProperties,
          ...(updates.customProperties || {}),
        },
      };
      if (updates.x !== undefined) merged.x = snapValue(merged.x, grid, snap);
      if (updates.y !== undefined) merged.y = snapValue(merged.y, grid, snap);
      if (updates.width !== undefined) merged.width = Math.max(0.5, Number(merged.width));
      if (updates.height !== undefined) merged.height = Math.max(0.5, Number(merged.height));

      const clamped = clampZoneToHabitat(merged, mission);
      clamped.area = Number((clamped.width * clamped.height).toFixed(2));
      clamped.volume = Number((clamped.area * bounds.ceilingHeight).toFixed(2));
      return clamped;
    });

    set({ zones: nextZones, isDirty: true });
  },

  rotateSelected: (deltaDegrees = 90) => {
    const { selectedZoneIds, zones, pushHistory, updateZone } = get();
    if (selectedZoneIds.length === 0) return;
    pushHistory();
    selectedZoneIds.forEach((id) => {
      const z = zones.find((item) => item.zoneId === id);
      if (z) {
        updateZone(id, { rotation: ((z.rotation || 0) + deltaDegrees) % 360 }, false);
      }
    });
  },

  deleteSelected: () => {
    const { selectedZoneIds, zones, connections, pushHistory } = get();
    if (selectedZoneIds.length === 0) return;
    pushHistory();
    set({
      zones: zones.filter((z) => !selectedZoneIds.includes(z.zoneId)),
      connections: connections.filter(
        (c) => !selectedZoneIds.includes(c.fromZoneId) && !selectedZoneIds.includes(c.toZoneId)
      ),
      selectedZoneIds: [],
      isDirty: true,
    });
  },

  copySelected: () => {
    const { selectedZoneIds, zones } = get();
    const copied = zones.filter((z) => selectedZoneIds.includes(z.zoneId));
    if (copied.length > 0) {
      set({ clipboard: cloneZones(copied) });
    }
  },

  pasteClipboard: () => {
    const { clipboard, zones, mission, pushHistory } = get();
    if (clipboard.length === 0) return;
    pushHistory();
    const newIds = [];
    const pasted = clipboard.map((item) => {
      const id = makeZoneId();
      newIds.push(id);
      return clampZoneToHabitat(
        {
          ...item,
          zoneId: id,
          name: `${item.name} (Copy)`,
          x: item.x + 0.5,
          y: item.y + 0.5,
        },
        mission
      );
    });
    set({
      zones: [...zones, ...pasted],
      selectedZoneIds: newIds,
      isDirty: true,
    });
  },

  addConnection: (fromZoneId, toZoneId, type = 'functional', label = '') => {
    if (!fromZoneId || !toZoneId || fromZoneId === toZoneId) return;
    const { connections, pushHistory } = get();
    const exists = connections.some(
      (c) =>
        (c.fromZoneId === fromZoneId && c.toZoneId === toZoneId) ||
        (c.fromZoneId === toZoneId && c.toZoneId === fromZoneId)
    );
    if (exists) return;
    pushHistory();
    set({
      connections: [
        ...connections,
        { id: `conn_${Date.now().toString(36)}`, fromZoneId, toZoneId, type, label },
      ],
      isDirty: true,
    });
  },

  removeConnection: (connId) => {
    const { connections, pushHistory } = get();
    pushHistory();
    set({
      connections: connections.filter((c) => c.id !== connId),
      isDirty: true,
    });
  },

  applyServerZones: (nextZones, nextConnections = null) => {
    const { pushHistory, connections } = get();
    pushHistory();
    set({
      zones: nextZones,
      connections: nextConnections !== null ? nextConnections : connections,
      isDirty: true,
    });
  },

  loadLayout: async (layoutId) => {
    set({ isLoading: true, error: null });
    try {
      const res = await api.get(`/layouts/${layoutId}`);
      const layout = res.data.data;
      set({
        layoutId: layout._id,
        layoutName: layout.layoutName,
        mission: layout.missionId,
        zones: layout.zones || [],
        connections: layout.connections || [],
        layoutSettings: {
          scalePxPerMeter: layout.layoutSettings?.scalePxPerMeter || 50,
          gridSizeMeters: layout.layoutSettings?.gridSizeMeters || 0.5,
          snapToGrid: layout.layoutSettings?.snapToGrid ?? true,
          showGrid: layout.layoutSettings?.showGrid ?? true,
          showConnections: layout.layoutSettings?.showConnections ?? true,
          showMeasurements: layout.layoutSettings?.showMeasurements ?? true,
        },
        score: layout.score || { overall: 0 },
        selectedZoneIds: [],
        past: [],
        future: [],
        isDirty: false,
        isLoading: false,
        lastSavedAt: layout.updatedAt,
      });
      return layout;
    } catch (err) {
      set({
        isLoading: false,
        error: err.response?.data?.message || 'Failed to load habitat layout.',
      });
      return null;
    }
  },

  saveLayout: async () => {
    const { layoutId, layoutName, zones, connections, layoutSettings } = get();
    if (!layoutId) return false;
    set({ isSaving: true, error: null });
    try {
      const res = await api.put(`/layouts/${layoutId}`, {
        layoutName,
        zones,
        connections,
        layoutSettings,
      });
      const saved = res.data.data;
      set({
        zones: saved.zones || zones,
        isSaving: false,
        isDirty: false,
        lastSavedAt: saved.updatedAt || new Date().toISOString(),
      });
      return true;
    } catch (err) {
      set({
        isSaving: false,
        error: err.response?.data?.message || 'Failed to save habitat layout.',
      });
      return false;
    }
  },

  runValidation: async () => {
    const { layoutId, isDirty, saveLayout } = get();
    if (!layoutId) return null;
    set({ isValidating: true, error: null });
    try {
      if (isDirty) {
        await saveLayout();
      }
      const res = await api.post(`/validation/${layoutId}/run`);
      const data = res.data.data;
      set({
        validationResult: data,
        evacuationResult: data.evacuationAnalysis || null,
        score: {
          overall: data.overallScore,
          ...(data.categoryScores || {}),
        },
        isValidating: false,
      });
      return data;
    } catch (err) {
      set({
        isValidating: false,
        error: err.response?.data?.message || 'Validation failed.',
      });
      return null;
    }
  },
}));
