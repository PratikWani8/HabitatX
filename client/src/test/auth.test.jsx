import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { LoginPage } from '../pages/LoginPage';
import { RegisterPage } from '../pages/RegisterPage';
import { useAuthStore } from '../store/authStore';

describe('Phase 1 — Authentication Forms', () => {
  beforeEach(() => {
    useAuthStore.setState({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,
      login: vi.fn().mockResolvedValue({ success: true }),
      register: vi.fn().mockResolvedValue({ success: true }),
    });
  });

  it('validates required fields on LoginPage', async () => {
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /authenticate/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      /email and password are required/i
    );
  });

  it('validates password strength and confirmation on RegisterPage', async () => {
    render(
      <MemoryRouter>
        <RegisterPage />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/full name/i), { target: { value: 'Aarav' } });
    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: 'aarav@habitatx.space' },
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'short' } });
    fireEvent.change(screen.getByLabelText(/confirm password/i), { target: { value: 'short' } });

    fireEvent.click(screen.getByRole('button', { name: /create workspace/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      /password must be at least 8 characters/i
    );
  });
});
