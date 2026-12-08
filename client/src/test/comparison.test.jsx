import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ComparisonPage } from '../pages/ComparisonPage';
import { api } from '../services/api';

describe('Phase 5 — Layout Comparison Workspace', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('displays side-by-side layout comparison and best performer', async () => {
    vi.spyOn(api, 'get').mockImplementation((url) => {
      if (url.startsWith('/layouts')) {
        return Promise.resolve({
          data: {
            data: [
              {
                _id: 'l1',
                layoutName: 'Alpha Config',
                totalArea: 160,
                occupiedArea: 90,
                totalVolume: 560,
                score: { overall: 88, safety: 95, spaceEfficiency: 85, zoneSeparation: 80, accessibility: 90, crewComfort: 85, missionRequirements: 85 },
                validationSummary: { criticalCount: 0, warningCount: 1 },
                zones: [{ type: 'emergency_exit' }, { type: 'emergency_exit' }],
                missionId: { crewSize: 4, missionDuration: 180 },
              },
              {
                _id: 'l2',
                layoutName: 'Beta Config',
                totalArea: 160,
                occupiedArea: 70,
                totalVolume: 560,
                score: { overall: 74, safety: 70, spaceEfficiency: 75, zoneSeparation: 72, accessibility: 75, crewComfort: 78, missionRequirements: 75 },
                validationSummary: { criticalCount: 1, warningCount: 2 },
                zones: [{ type: 'emergency_exit' }],
                missionId: { crewSize: 4, missionDuration: 180 },
              },
            ],
          },
        });
      }
      return Promise.resolve({ data: { data: [] } });
    });

    render(
      <MemoryRouter>
        <ComparisonPage />
      </MemoryRouter>
    );

    expect(await screen.findByText(/Highest Overall Score:/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Alpha Config/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Beta Config/i).length).toBeGreaterThan(0);
  });
});
