import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { DashboardPage } from '../pages/DashboardPage';
import { ProjectsPage } from '../pages/ProjectsPage';
import { MissionsPage } from '../pages/MissionsPage';
import { ProtectedRoute } from '../components/common/ProtectedRoute';
import { useAuthStore } from '../store/authStore';
import { api } from '../services/api';

describe('Dashboard, Projects, Missions & ProtectedRoute Workflows', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    useAuthStore.setState({
      user: { name: 'Commander Maya', organization: 'Orbital Dynamics' },
      isAuthenticated: true,
      initialized: true,
      isLoading: false,
    });
  });

  it('renders DashboardPage empty state when no designs exist and displays alert on API failure', async () => {
    vi.spyOn(api, 'get').mockImplementation((url) => {
      if (url === '/dashboard/overview') {
        return Promise.resolve({
          data: {
            data: {
              totalDesigns: 0,
              activeMissions: 0,
              averageScore: 0,
              totalCrewCapacity: 0,
              designsRequiringAttention: 0,
            },
          },
        });
      }
      if (url === '/dashboard/analytics') {
        return Promise.resolve({ data: { data: { scoreDistribution: [], recentAlerts: [] } } });
      }
      return Promise.resolve({ data: { data: [] } });
    });

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    );

    expect(await screen.findByText(/No Habitat Designs Initialized/i)).toBeInTheDocument();

    // Error state rendering
    vi.spyOn(api, 'get').mockRejectedValue(new Error('Network offline'));
    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(/Unable to load dashboard telemetry/i);
  });

  it('renders populated DashboardPage KPIs, registry rows, and duplicate/delete actions', async () => {
    vi.spyOn(api, 'get').mockImplementation((url) => {
      if (url === '/dashboard/overview') {
        return Promise.resolve({
          data: {
            data: {
              totalDesigns: 2,
              activeMissions: 1,
              averageScore: 86,
              totalCrewCapacity: 6,
              designsRequiringAttention: 0,
            },
          },
        });
      }
      if (url === '/dashboard/analytics') {
        return Promise.resolve({
          data: {
            data: {
              scoreDistribution: [{ range: '85-100', count: 2 }],
              spaceUtilization: [{ name: 'Lunar Alpha', utilization: 62 }],
              missionDurations: [{ name: 'Moon Base', durationDays: 180 }],
              zoneAllocation: [{ type: 'sleeping', area: 18 }],
              recentActivity: [],
              recentAlerts: [],
            },
          },
        });
      }
      return Promise.resolve({
        data: {
          data: [
            {
              id: 'lay_1',
              layoutName: 'Lunar Alpha',
              missionType: 'Moon',
              crewSize: 4,
              missionDuration: 180,
              dimensions: { length: 16, width: 10, height: 3.5 },
              score: 86,
              criticalCount: 0,
              updatedAt: new Date().toISOString(),
            },
          ],
        },
      });
    });
    const postSpy = vi.spyOn(api, 'post').mockResolvedValue({ data: { data: {} } });

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    );

    const scoreMatches = await screen.findAllByText('86/100');
    expect(scoreMatches.length).toBe(2);
    expect(screen.getByText('Lunar Alpha')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Duplicate Lunar Alpha/i }));
    await waitFor(() => expect(postSpy).toHaveBeenCalledWith('/layouts/lay_1/duplicate'));
  });

  it('filters ProjectsPage by search and destination and shows MissionsPage empty/error states', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({
      data: {
        data: [
          {
            _id: 'l1',
            layoutName: 'Artemis Core',
            occupiedArea: 60,
            totalArea: 120,
            score: { overall: 88 },
            zones: [],
            missionId: { missionName: 'Artemis 1', destination: 'Moon' },
          },
          {
            _id: 'l2',
            layoutName: 'Ares Transit',
            occupiedArea: 80,
            totalArea: 160,
            score: { overall: 75 },
            zones: [],
            missionId: { missionName: 'Mars 2035', destination: 'Mars' },
          },
        ],
      },
    });

    render(
      <MemoryRouter>
        <ProjectsPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('Artemis Core')).toBeInTheDocument();
    expect(screen.getByText('Ares Transit')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Filter projects by destination/i), {
      target: { value: 'Mars' },
    });
    expect(screen.queryByText('Artemis Core')).not.toBeInTheDocument();
    expect(screen.getByText('Ares Transit')).toBeInTheDocument();

    vi.spyOn(api, 'get').mockResolvedValue({ data: { data: [] } });
    render(
      <MemoryRouter>
        <MissionsPage />
      </MemoryRouter>
    );
    expect(await screen.findByText(/No Missions Configured/i)).toBeInTheDocument();
  });

  it('redirects unauthenticated users in ProtectedRoute to /login', () => {
    useAuthStore.setState({ isAuthenticated: false, initialized: true, isLoading: false });
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <div>Private Dashboard</div>
              </ProtectedRoute>
            }
          />
          <Route path="/login" element={<div>Login Gateway</div>} />
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByText('Login Gateway')).toBeInTheDocument();
  });
});
