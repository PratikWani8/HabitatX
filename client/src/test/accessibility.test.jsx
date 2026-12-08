import React, { useState } from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AppShell } from '../layouts/AppShell';
import { ErrorBoundary } from '../components/common/ErrorBoundary';
import { useAuthStore } from '../store/authStore';

function CrashableWidget({ shouldCrash }) {
  if (shouldCrash) {
    throw new Error('Simulated WebGL crash');
  }
  return <div>Healthy 3D Widget</div>;
}

function ErrorBoundaryHarness() {
  const [crash, setCrash] = useState(true);
  return (
    <ErrorBoundary fallbackTitle="3D Renderer Error" onReset={() => setCrash(false)}>
      <CrashableWidget shouldCrash={crash} />
    </ErrorBoundary>
  );
}

describe('Accessibility & Resilience Controls', () => {
  beforeEach(() => {
    useAuthStore.setState({
      user: { name: 'Commander Test', organization: 'HabitatX Labs' },
      isAuthenticated: true,
    });
  });

  it('provides skip-to-content link, navigation landmarks, and Escape dismissal on alerts dialog', () => {
    render(
      <MemoryRouter>
        <AppShell workspaceTitle="Accessibility Check" alerts={[]}>
          <div>Main Content Area</div>
        </AppShell>
      </MemoryRouter>
    );

    const skipLink = screen.getByRole('link', { name: /skip to main content/i });
    expect(skipLink).toHaveAttribute('href', '#main-content');

    const main = screen.getByRole('main');
    expect(main).toHaveAttribute('id', 'main-content');

    const notifBtn = screen.getByRole('button', { name: /notifications/i });
    expect(notifBtn).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(notifBtn);
    expect(notifBtn).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('dialog', { name: /engineering alerts/i })).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: /engineering alerts/i })).not.toBeInTheDocument();
  });

  it('catches rendering failures in ErrorBoundary and recovers cleanly on retry', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      render(<ErrorBoundaryHarness />);
      expect(screen.getByRole('alert')).toHaveTextContent('3D Renderer Error');
      expect(screen.getByRole('alert')).toHaveTextContent('Simulated WebGL crash');

      fireEvent.click(screen.getByRole('button', { name: /retry module/i }));
      expect(screen.getByText('Healthy 3D Widget')).toBeInTheDocument();
    } finally {
      spy.mockRestore();
    }
  });
});
