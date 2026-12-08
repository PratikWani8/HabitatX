import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { mapLayoutTo3DScene } from '../utils/scene3DMapper';
import {
  buildWallColliders,
  resolveFirstPersonPosition,
  computeHumanScaleClearances,
} from '../utils/collision3D';
import { useEditorStore } from '../store/editorStore';
import { useViewer3DStore } from '../store/viewer3DStore';
import { ZoneInspector } from '../components/visualization/ZoneInspector';

describe('HabitatX 3D Digital Twin — Sync, Collision & Inspector', () => {
  beforeEach(() => {
    useEditorStore.setState({
      layoutId: 'lay_sync',
      layoutName: 'Sync Hab',
      mission: {
        missionName: 'Lunar Sync',
        destination: 'Moon',
        crewSize: 4,
        habitatShape: 'Rectangular',
        dimensions: { length: 16, width: 10, height: 3.5 },
        engineeringRequirements: { minCorridorWidth: 1.2 },
      },
      zones: [],
      connections: [],
      selectedZoneIds: [],
      past: [],
      future: [],
      validationResult: null,
      evacuationResult: null,
      layoutSettings: {
        scalePxPerMeter: 50,
        gridSizeMeters: 0.5,
        snapToGrid: true,
        showGrid: true,
        showConnections: true,
        showMeasurements: true,
      },
    });
    useViewer3DStore.getState().resetVisibility();
  });

  it('maps 2D layout coordinates, dimensions, rotations, and bounds accurately to 3D metres', () => {
    const scene = mapLayoutTo3DScene({
      layoutId: 'lay_1',
      layoutName: 'Artemis Hab',
      mission: {
        missionName: 'Artemis Base',
        destination: 'Moon',
        crewSize: 4,
        habitatShape: 'Cylindrical',
        dimensions: { diameter: 12, height: 3.5 },
        engineeringRequirements: { minCorridorWidth: 1.2 },
      },
      zones: [
        {
          zoneId: 'z1',
          type: 'sleeping',
          name: 'Crew Sleep',
          x: 2,
          y: 3,
          width: 3,
          height: 2.5,
          rotation: 90,
          noiseLevel: 25,
          capacity: 2,
        },
        {
          zoneId: 'z2',
          type: 'corridor',
          name: 'Main Spine',
          x: 2,
          y: 5.6,
          width: 6,
          height: 1.4,
          rotation: 0,
        },
      ],
      connections: [{ id: 'c1', fromZoneId: 'z1', toZoneId: 'z2', type: 'functional' }],
    });

    expect(scene.hull.shape).toBe('Cylindrical');
    expect(scene.hull.radius).toBe(6);
    expect(scene.zones).toHaveLength(2);
    expect(scene.zones[0].center.x).toBe(3.5);
    expect(scene.zones[0].center.z).toBe(4.25);
    expect(scene.zones[0].rotationY).toBeCloseTo(-Math.PI / 2, 4);
    expect(scene.zones[0].doorSide).toBe('south');
    expect(scene.zones[1].corridorClearanceOk).toBe(true);
  });

  it('enforces First-Person hull & partition wall collision while allowing open doorways and flags tight clearances', () => {
    const scene = mapLayoutTo3DScene({
      layoutId: 'lay_2',
      layoutName: 'FPS Test Hab',
      mission: {
        habitatShape: 'Rectangular',
        dimensions: { length: 12, width: 8, height: 3.5 },
        engineeringRequirements: { minCorridorWidth: 1.2 },
      },
      zones: [
        { zoneId: 'z_room', type: 'sleeping', name: 'Quarters', x: 2, y: 1, width: 3, height: 3 },
        { zoneId: 'z_corr', type: 'corridor', name: 'Narrow Hall', x: 2, y: 4.1, width: 6, height: 0.8 },
      ],
    });

    const colliders = buildWallColliders(scene.hull, scene.zones);

    const outerHit = resolveFirstPersonPosition({ x: 1, z: 2 }, { x: -1, z: 2 }, scene.hull, colliders, 0.28);
    expect(outerHit.x).toBeGreaterThanOrEqual(0.39);

    const wallHit = resolveFirstPersonPosition({ x: 3.5, z: 0.6 }, { x: 3.5, z: 1.0 }, scene.hull, colliders, 0.28);
    expect(wallHit.collided).toBe(true);

    const doorPass = resolveFirstPersonPosition({ x: 3.5, z: 4.3 }, { x: 3.5, z: 3.9 }, scene.hull, colliders, 0.28);
    expect(doorPass.collided).toBe(false);

    const warnings = computeHumanScaleClearances(scene.zones, { shoulderWidthMeters: 0.55, minDoorClearanceMeters: 0.85 }, 1.2);
    expect(warnings.some((w) => w.zoneId === 'z_corr')).toBe(true);
  });

  it('synchronizes 2D store edits with 3D scene and ZoneInspector tabs', () => {
    const added = useEditorStore.getState().addZone('work', { x: 5, y: 4 });
    useEditorStore.getState().updateZone(added.zoneId, { width: 4.5, height: 3.0 });

    const state = useEditorStore.getState();
    const sceneData = mapLayoutTo3DScene({
      layoutId: state.layoutId,
      layoutName: state.layoutName,
      mission: state.mission,
      zones: state.zones,
      connections: state.connections,
    });

    expect(sceneData.zones).toHaveLength(1);
    expect(sceneData.zones[0].width).toBe(4.5);
    expect(sceneData.zones[0].depth).toBe(3.0);

    render(
      <MemoryRouter>
        <ZoneInspector sceneData={sceneData} />
      </MemoryRouter>
    );

    expect(screen.getByText(added.name)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: /equipment/i }));
    expect(screen.getByText(/Command & Science Console/i)).toBeInTheDocument();

    // Deleting in editor store removes zone from 3D scene immediately
    act(() => {
      useEditorStore.getState().deleteSelected();
    });
    const afterDelete = mapLayoutTo3DScene({
      layoutId: state.layoutId,
      layoutName: state.layoutName,
      mission: state.mission,
      zones: useEditorStore.getState().zones,
      connections: [],
    });
    expect(afterDelete.zones).toHaveLength(0);
  });
});
