import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, AlertCircle } from 'lucide-react';
import { BrandLogo } from '../components/common/BrandLogo';
import { useAuthStore } from '../store/authStore';

export function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [organization, setOrganization] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [localError, setLocalError] = useState('');
  const { register, isLoading, error, clearError } = useAuthStore();
  const navigate = useNavigate();

  const validatePassword = (pw) => {
    if (pw.length < 8) return 'Password must be at least 8 characters.';
    if (!/[A-Za-z]/.test(pw)) return 'Password must contain at least one letter.';
    if (!/[0-9]/.test(pw)) return 'Password must contain at least one number.';
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError('');
    clearError();

    if (name.trim().length < 2) {
      setLocalError('Name must be at least 2 characters.');
      return;
    }
    if (!email.trim()) {
      setLocalError('Valid email is required.');
      return;
    }
    const pwErr = validatePassword(password);
    if (pwErr) {
      setLocalError(pwErr);
      return;
    }
    if (password !== confirmPassword) {
      setLocalError('Passwords do not match.');
      return;
    }

    const res = await register({
      name: name.trim(),
      email: email.trim(),
      password,
      organization: organization.trim() || undefined,
    });

    if (res.success) {
      navigate('/dashboard', { replace: true });
    }
  };

  const displayError = localError || error;

  return (
    <main className="flex min-h-screen flex-col justify-center bg-[#050505] px-4 py-12 aerospace-grid">
      <div className="mx-auto w-full max-w-md rounded border border-[#242424] bg-[#101010] p-7">
        <div className="mb-6 flex items-center justify-between">
          <Link to="/">
            <BrandLogo />
          </Link>
          <span className="font-mono text-[10px] tracking-widest text-[#858585] uppercase">
            ENROLLMENT
          </span>
        </div>

        <h1 className="font-display text-xl font-bold text-[#F5F5F5]">
          Register Engineering Account
        </h1>
        <p className="mt-1 text-xs text-[#929292]">
          Initialize a private HabitatX workspace for mission layout design.
        </p>

        {displayError && (
          <div
            role="alert"
            className="mt-4 flex items-center gap-2 rounded border border-[#FF4D4D]/40 bg-[#FF4D4D]/10 px-3 py-2 text-xs text-[#FF4D4D]"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{displayError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          <div>
            <label htmlFor="name" className="block font-mono text-[11px] uppercase text-[#929292]">
              Full Name
            </label>
            <input
              id="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              aria-invalid={Boolean(displayError)}
              placeholder="Dr. Aarav Kulkarni"
              className="mt-1 w-full rounded border border-[#242424] bg-[#0A0A0A] px-3 py-2 text-sm text-[#F5F5F5] placeholder-[#858585] focus:border-[#00D9FF] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="email" className="block font-mono text-[11px] uppercase text-[#929292]">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={Boolean(displayError)}
              placeholder="engineer@habitatx.space"
              className="mt-1 w-full rounded border border-[#242424] bg-[#0A0A0A] px-3 py-2 text-sm text-[#F5F5F5] placeholder-[#858585] focus:border-[#00D9FF] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="org" className="block font-mono text-[11px] uppercase text-[#929292]">
              Organization / Agency (Optional)
            </label>
            <input
              id="org"
              type="text"
              value={organization}
              onChange={(e) => setOrganization(e.target.value)}
              placeholder="Lunar Architecture Lab"
              className="mt-1 w-full rounded border border-[#242424] bg-[#0A0A0A] px-3 py-2 text-sm text-[#F5F5F5] placeholder-[#858585] focus:border-[#00D9FF] focus:outline-none"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="password"
                className="block font-mono text-[11px] uppercase text-[#929292]"
              >
                Password
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min 8 chars, 1 num"
                className="mt-1 w-full rounded border border-[#242424] bg-[#0A0A0A] px-3 py-2 text-sm text-[#F5F5F5] placeholder-[#858585] focus:border-[#00D9FF] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="confirmPassword"
                className="block font-mono text-[11px] uppercase text-[#929292]"
              >
                Confirm Password
              </label>
              <input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat password"
                className="mt-1 w-full rounded border border-[#242424] bg-[#0A0A0A] px-3 py-2 text-sm text-[#F5F5F5] placeholder-[#858585] focus:border-[#00D9FF] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded border border-[#00D9FF] bg-[#00D9FF] px-4 py-2.5 text-xs font-semibold tracking-wide text-[#050505] uppercase hover:bg-[#00A6C7] disabled:opacity-50 transition-colors"
          >
            <span>{isLoading ? 'Initializing Workspace...' : 'Create Workspace'}</span>
            {!isLoading && <ArrowRight className="h-4 w-4" />}
          </button>
        </form>

        <div className="mt-6 border-t border-[#242424] pt-4 text-center text-xs text-[#929292]">
          Already registered?{' '}
          <Link to="/login" className="font-medium text-[#00D9FF] hover:underline">
            Sign in
          </Link>
        </div>
      </div>
    </main>
  );
}
