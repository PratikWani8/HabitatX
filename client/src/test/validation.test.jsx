import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ValidationCenterPage } from '../pages/ValidationCenterPage';
import { api } from '../services/api';

describe('Phase 3 — Validation Center Display', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders validation scores, category breakdown, and critical safety alerts', async () => {
    vi.spyOn(api, 'post').mockResolvedValue({ data: { data: { items: [], summary: {} } } });
    vi.spyOn(api, 'get').mockImplementation((url) => {
      if (url.startsWith('/layouts')) {
        return Promise.resolve({
          data: { data: [{ _id: 'lay1', layoutName: 'Artemis Alpha' }] },
        });
      }
      if (url === '/validation/lay1') {
        return Promise.resolve({
          data: {
            data: {
              overallScore: 62,
              categoryScores: {
                spaceEfficiency: 80,
                safety: 40,
                zoneSeparation: 70,
                accessibility: 65,
                crewComfort: 75,
                missionRequirements: 60,
              },
              metrics: { spaceUtilizationPercent: 64 },
              evacuationAnalysis: { accessibleExits: 0, totalExits: 1 },
              issues: [
                {
                  issueId: 'EVAC_1',
                  severity: 'critical',
                  category: 'Blocked Emergency Exit',
                  description: 'Exit "Hatch A" is physically obstructed.',
                  suggestedCorrection: 'Clear obstructions.',
                  ruleReference: 'ENG-EVAC-03',
                },
              ],
              passedChecks: [],
            },
          },
        });
      }
      if (url === '/validation/lay1/history') {
        return Promise.resolve({ data: { data: [{ overallScore: 62 }] } });
      }
      return Promise.resolve({ data: { data: [] } });
    });

    render(
      <MemoryRouter>
        <ValidationCenterPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('62/100')).toBeInTheDocument();
    expect(screen.getByText(/CRITICAL SAFETY VIOLATION/i)).toBeInTheDocument();
    expect(screen.getByText(/Blocked Emergency Exit/i)).toBeInTheDocument();
    await waitFor(() => expect(api.get).toHaveBeenCalled());
  });
});
