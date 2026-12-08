import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ReportsPage } from '../pages/ReportsPage';
import { api } from '../services/api';

describe('Phase 6 — Mission Reports UI', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders generated report preview and PDF/CSV/JSON export controls', async () => {
    vi.spyOn(api, 'get').mockImplementation((url) => {
      if (url.startsWith('/layouts')) {
        return Promise.resolve({
          data: { data: [{ _id: 'lay1', layoutName: 'Gateway Alpha' }] },
        });
      }
      if (url.startsWith('/reports')) {
        return Promise.resolve({
          data: {
            data: [
              {
                _id: 'rep1',
                reportType: 'full',
                createdAt: new Date().toISOString(),
                reportMetadata: {
                  title: 'Gateway Orbital — Baseline (FULL REPORT)',
                  overallScore: 86,
                  snapshot: {
                    title: 'Gateway Orbital — Baseline (FULL REPORT)',
                    generatedBy: 'Commander',
                    generatedAt: new Date().toISOString(),
                    score: { overallScore: 86 },
                    mission: { destination: 'Low Earth Orbit', bounds: { width: 14, height: 8 } },
                    project: { utilizationPercent: 62 },
                    validation: { evacuationAnalysis: { accessibleExits: 1, totalExits: 1 } },
                    zones: [{ zoneId: 'z1', name: 'Sleep', x: 1, y: 1, width: 3, height: 2, color: '#3B82F6' }],
                    improvementSuggestions: [],
                  },
                },
              },
            ],
          },
        });
      }
      return Promise.resolve({ data: { data: [] } });
    });

    render(
      <MemoryRouter>
        <ReportsPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('86/100')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /pdf/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /csv/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /json/i })).toBeInTheDocument();
  });
});
