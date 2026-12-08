import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { MissionConfigPage } from '../pages/MissionConfigPage';
import { useEditorStore } from '../store/editorStore';

describe('Phase 2 — Mission Config & 2D Editor Store', () => {
  beforeEach(() => {
    useEditorStore.setState({
      mission: {
        habitatShape: 'Rectangular',
        dimensions: { length: 16, width: 10, height: 3.5 },
        calculatedMetrics: { floorArea: 160, internalVolume: 560 },
      },
      zones: [],
      connections: [],
      selectedZoneIds: [],
      clipboard: [],
      past: [],
      future: [],
      layoutSettings: {
        scalePxPerMeter: 50,
        gridSizeMeters: 0.5,
        snapToGrid: true,
        showGrid: true,
        showConnections: true,
        showMeasurements: true,
      },
    });
  });

  it('renders MissionConfigPage and updates calculated volume dynamically', () => {
    render(
      <MemoryRouter>
        <MissionConfigPage />
      </MemoryRouter>
    );

    expect(screen.getByText(/560 m³/i)).toBeInTheDocument();
    const lengthInput = screen.getByLabelText(/length \(m\)/i);
    fireEvent.change(lengthInput, { target: { value: '20' } });
    expect(screen.getByText(/700 m³/i)).toBeInTheDocument();
  });

  it('creates, moves, resizes, clamps to habitat bounds, and supports undo/redo in editorStore', () => {
    const store = useEditorStore.getState();
    const zone = store.addZone('sleeping', { x: 4, y: 4 });
    expect(useEditorStore.getState().zones).toHaveLength(1);

    // Attempt to move outside boundary (x = 999) -> should clamp inside 16m habitat
    useEditorStore.getState().updateZone(zone.zoneId, { x: 999, width: 4 });
    const updated = useEditorStore.getState().zones[0];
    expect(updated.width).toBe(4);
    expect(updated.x).toBeLessThanOrEqual(12);

    // Undo restores previous state
    useEditorStore.getState().undo();
    expect(useEditorStore.getState().zones[0].width).toBe(3);

    // Redo re-applies resize
    useEditorStore.getState().redo();
    expect(useEditorStore.getState().zones[0].width).toBe(4);
  });
});
