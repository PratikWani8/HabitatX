import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ZoneLibraryPanel } from '../components/editor/ZoneLibraryPanel';
import { ZonePropertiesPanel } from '../components/editor/ZonePropertiesPanel';
import { ValidationCenterPage } from '../pages/ValidationCenterPage';
import { useEditorStore } from '../store/editorStore';
import { api } from '../services/api';

describe('Editor Panels & Validation Center Multi-Tab Workflows', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    useEditorStore.setState({
      mission: {
        habitatShape: 'Rectangular',
        dimensions: { length: 16, width: 10, height: 3.5 },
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

  it('adds zones from ZoneLibraryPanel and edits properties/connections in ZonePropertiesPanel', () => {
    render(
      <div>
        <ZoneLibraryPanel />
        <ZonePropertiesPanel />
      </div>
    );

    fireEvent.click(screen.getByRole('button', { name: /Add Sleeping Zone/i }));
    fireEvent.click(screen.getByRole('button', { name: /Add Work & Lab Zone/i }));
    expect(useEditorStore.getState().zones).toHaveLength(2);

    const workId = useEditorStore.getState().selectedZoneIds[0];
    const sleepId = useEditorStore.getState().zones[0].zoneId;

    fireEvent.change(screen.getByLabelText(/Zone Name/i), { target: { value: 'Primary Lab' } });
    expect(useEditorStore.getState().zones.find((z) => z.zoneId === workId).name).toBe('Primary Lab');

    fireEvent.change(screen.getByLabelText(/Select target zone to connect/i), {
      target: { value: sleepId },
    });
    fireEvent.click(screen.getByRole('button', { name: /Add Connection/i }));
    expect(useEditorStore.getState().connections).toHaveLength(1);

    fireEvent.click(screen.getByRole('button', { name: /Remove connection to/i }));
    expect(useEditorStore.getState().connections).toHaveLength(0);
  });

  it('switches tabs in ValidationCenterPage for Evacuation Simulator and debounced Resource Planner', async () => {
    const postSpy = vi.spyOn(api, 'post').mockImplementation((url) => {
      if (url.includes('/evacuation/')) {
        return Promise.resolve({
          data: {
            data: {
              totalExits: 1,
              accessibleExits: 0,
              blockedExits: 1,
              unreachableZones: ['Crew Sleep'],
              bottlenecks: ['Single egress blocked'],
              routes: [
                {
                  fromZoneId: 'z_sl',
                  fromZoneName: 'Crew Sleep',
                  toExitName: 'NONE',
                  reachable: false,
                  distanceMeters: null,
                  alternativeExits: 0,
                },
              ],
              note: 'Graph connectivity only.',
            },
          },
        });
      }
      return Promise.resolve({
        data: {
          data: {
            items: [
              {
                key: 'water',
                label: 'Potable Water',
                unit: 'L',
                dailyGross: 18,
                recyclingEfficiencyPercent: 85,
                dailyNetResupply: 2.7,
                totalGross: 3240,
                totalNetResupply: 486,
                reserveRequirement: 97.2,
                totalRequiredWithReserve: 583.2,
                estimatedStorageVolumeM3: 0.58,
              },
            ],
            summary: { totalNetMassKg: 583.2, totalStorageVolumeM3: 0.58 },
            disclaimer: 'Planning estimate.',
          },
        },
      });
    });

    vi.spyOn(api, 'get').mockImplementation((url) => {
      if (url.startsWith('/layouts')) {
        return Promise.resolve({
          data: {
            data: [
              {
                _id: 'lay_v',
                layoutName: 'Lunar Hab',
                zones: [{ zoneId: 'ex1', type: 'emergency_exit', name: 'North Hatch' }],
              },
            ],
          },
        });
      }
      if (url === '/evacuation/lay_v') {
        return Promise.resolve({
          data: {
            data: {
              totalExits: 1,
              accessibleExits: 1,
              blockedExits: 0,
              unreachableZones: [],
              bottlenecks: [],
              routes: [],
              note: 'Graph connectivity only.',
            },
          },
        });
      }
      return Promise.resolve({ data: { data: null } });
    });

    render(
      <MemoryRouter>
        <ValidationCenterPage />
      </MemoryRouter>
    );

    const evacTab = await screen.findByRole('tab', { name: /Evacuation Simulator/i });
    fireEvent.click(evacTab);

    const exitBtn = await screen.findByRole('button', { name: /North Hatch: ACTIVE/i });
    fireEvent.click(exitBtn);

    expect(await screen.findByText(/UNREACHABLE/i)).toBeInTheDocument();
    expect(screen.getByText(/Single egress blocked/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Mission Resource Planner/i }));
    fireEvent.change(screen.getByLabelText(/Crew Size/i), { target: { value: '6' } });

    await waitFor(
      () =>
        expect(postSpy).toHaveBeenCalledWith(
          '/resources/calculate',
          expect.objectContaining({ crewSize: 6 })
        ),
      { timeout: 1500 }
    );
    expect(await screen.findByText(/Potable Water/i)).toBeInTheDocument();
  });
});
