import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AssistantPage } from '../pages/AssistantPage';
import { SettingsPage } from '../pages/SettingsPage';
import { useAuthStore } from '../store/authStore';
import { api } from '../services/api';

describe('AI Assistant, Constraint Optimizer & Settings Workflows', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    useAuthStore.setState({
      user: {
        name: 'Dr. Aarav',
        email: 'aarav@habitatx.space',
        organization: 'Lunar Lab',
        preferences: { defaultScalePxPerMeter: 50, aiLanguage: 'en', autosaveEnabled: true },
      },
      isAuthenticated: true,
      initialized: true,
      isLoading: false,
      error: null,
    });
  });

  it('displays AI status badge, previews proposed actions, requires confirmation, and runs optimizer', async () => {
    vi.spyOn(api, 'get').mockImplementation((url) => {
      if (url.startsWith('/layouts')) {
        return Promise.resolve({ data: { data: [{ _id: 'lay_ai', layoutName: 'Mars Hab' }] } });
      }
      if (url === '/assistant/status') {
        return Promise.resolve({
          data: { data: { configured: false, provider: 'deterministic-local', model: 'v1' } },
        });
      }
      return Promise.resolve({ data: { data: {} } });
    });

    vi.spyOn(api, 'post').mockImplementation((url) => {
      if (url === '/assistant/chat') {
        return Promise.resolve({
          data: {
            data: {
              reply: 'Proposed relocating Exercise Bay.',
              provider: 'deterministic-local',
              proposedActions: [{ action: 'MOVE_ZONE', zoneId: 'z_ex', position: { x: 11, y: 6 } }],
              preview: { beforeScore: 70, afterScore: 91 },
            },
          },
        });
      }
      if (url === '/assistant/execute') {
        return Promise.resolve({
          data: {
            data: { applied: [{ action: 'MOVE_ZONE' }], score: { overallScore: 91 } },
          },
        });
      }
      if (url.endsWith('/suggestions')) {
        return Promise.resolve({
          data: {
            data: {
              originalScore: 70,
              optimizedScore: 93,
              proposedZones: [],
              changes: [
                {
                  zoneId: 'z_ex',
                  zoneName: 'Exercise',
                  from: { x: 1, y: 1 },
                  to: { x: 12, y: 6 },
                  reason: 'Increased acoustic separation.',
                },
              ],
              disclaimer: 'Suggestion mode only.',
            },
          },
        });
      }
      return Promise.resolve({ data: { data: { score: { overallScore: 93 } } } });
    });

    render(
      <MemoryRouter>
        <AssistantPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('deterministic-local')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Engineering assistant prompt/i), {
      target: { value: 'Move exercise away from sleeping' },
    });
    fireEvent.click(screen.getByRole('button', { name: /send/i }));

    expect(await screen.findByText(/SCORE: 70 → 91/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Confirm & Apply/i }));
    expect(await screen.findByRole('status')).toHaveTextContent(/New score: 91\/100/i);

    fireEvent.click(screen.getByRole('button', { name: /Analyze & Suggest Optimization/i }));
    expect(await screen.findByText('93')).toBeInTheDocument();
    expect(screen.getByText(/Increased acoustic separation/i)).toBeInTheDocument();
  });

  it('validates and updates engineer preferences on SettingsPage', async () => {
    const updateMock = vi.fn().mockResolvedValue({ success: true });
    useAuthStore.setState({ updateProfile: updateMock });

    render(
      <MemoryRouter>
        <SettingsPage />
      </MemoryRouter>
    );

    const nameInput = screen.getByLabelText(/Engineer Name/i);
    fireEvent.change(nameInput, { target: { value: 'A' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Preferences/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/at least 2 characters/i);

    fireEvent.change(nameInput, { target: { value: 'Dr. Aarav Kulkarni' } });
    fireEvent.change(screen.getByLabelText(/Default Canvas Scale/i), { target: { value: '60' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Preferences/i }));

    await waitFor(() =>
      expect(updateMock).toHaveBeenCalledWith({
        name: 'Dr. Aarav Kulkarni',
        organization: 'Lunar Lab',
        preferences: {
          defaultScalePxPerMeter: 60,
          aiLanguage: 'en',
          autosaveEnabled: true,
        },
      })
    );
    expect(await screen.findByRole('status')).toHaveTextContent(/preferences updated/i);
  });
});
