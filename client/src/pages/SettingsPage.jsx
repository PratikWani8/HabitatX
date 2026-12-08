import React, { useState, useEffect } from 'react';
import { Save, CheckCircle2, AlertCircle } from 'lucide-react';
import { AppShell } from '../layouts/AppShell';
import { useAuthStore } from '../store/authStore';

export function SettingsPage() {
  const { user, updateProfile, isLoading, error } = useAuthStore();
  const [name, setName] = useState('');
  const [organization, setOrganization] = useState('');
  const [defaultScale, setDefaultScale] = useState(50);
  const [aiLanguage, setAiLanguage] = useState('en');
  const [autosaveEnabled, setAutosaveEnabled] = useState(true);
  const [savedNotice, setSavedNotice] = useState('');
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setOrganization(user.organization || '');
      setDefaultScale(user.preferences?.defaultScalePxPerMeter || 50);
      setAiLanguage(user.preferences?.aiLanguage || 'en');
      setAutosaveEnabled(user.preferences?.autosaveEnabled ?? true);
    }
  }, [user]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSavedNotice('');
    setLocalError('');
    if (name.trim().length < 2) {
      setLocalError('Engineer name must be at least 2 characters.');
      return;
    }
    const res = await updateProfile({
      name: name.trim(),
      organization: organization.trim(),
      preferences: {
        defaultScalePxPerMeter: Number(defaultScale),
        aiLanguage,
        autosaveEnabled,
      },
    });
    if (res.success) {
      setSavedNotice('Engineering profile and workspace preferences updated.');
    }
  };

  const displayError = localError || error;

  return (
    <AppShell workspaceTitle="User & Engineering Preferences">
      <div className="mx-auto max-w-3xl space-y-5 p-4 sm:p-6">
        <div className="border-b border-[#242424] pb-4">
          <div className="font-mono text-[10px] tracking-widest text-[#00D9FF] uppercase">
            SYSTEM CONFIGURATION
          </div>
          <h1 className="mt-1 font-display text-xl font-bold text-[#F5F5F5]">
            User Settings &amp; Editor Defaults
          </h1>
        </div>

        <form onSubmit={handleSave} className="space-y-5 rounded border border-[#242424] bg-[#101010] p-5">
          {displayError && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded border border-[#FF4D4D]/40 bg-[#FF4D4D]/10 px-3 py-2 text-xs text-[#FF4D4D]"
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{displayError}</span>
            </div>
          )}

          {savedNotice && (
            <div
              role="status"
              aria-live="polite"
              className="flex items-center gap-2 rounded border border-[#20C997]/40 bg-[#20C997]/10 px-3 py-2 text-xs text-[#20C997]"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{savedNotice}</span>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="settings-name"
                className="block font-mono text-[11px] uppercase text-[#929292]"
              >
                Engineer Name
              </label>
              <input
                id="settings-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1.5 w-full rounded border border-[#242424] bg-[#0A0A0A] px-3 py-2 text-sm text-[#F5F5F5] focus:border-[#00D9FF] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="settings-email"
                className="block font-mono text-[11px] uppercase text-[#929292]"
              >
                Email (Read-Only)
              </label>
              <input
                id="settings-email"
                type="email"
                value={user?.email || ''}
                disabled
                className="mt-1.5 w-full rounded border border-[#242424] bg-[#0A0A0A] px-3 py-2 text-sm text-[#858585]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="settings-org"
              className="block font-mono text-[11px] uppercase text-[#929292]"
            >
              Organization / Mission Team
            </label>
            <input
              id="settings-org"
              type="text"
              value={organization}
              onChange={(e) => setOrganization(e.target.value)}
              className="mt-1.5 w-full rounded border border-[#242424] bg-[#0A0A0A] px-3 py-2 text-sm text-[#F5F5F5] focus:border-[#00D9FF] focus:outline-none"
            />
          </div>

          <div className="grid gap-4 border-t border-[#242424] pt-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="settings-scale"
                className="block font-mono text-[11px] uppercase text-[#929292]"
              >
                Default Canvas Scale (px per metre)
              </label>
              <input
                id="settings-scale"
                type="number"
                min={20}
                max={120}
                value={defaultScale}
                onChange={(e) => setDefaultScale(e.target.value)}
                className="mt-1.5 w-full rounded border border-[#242424] bg-[#0A0A0A] px-3 py-2 font-mono text-sm text-[#F5F5F5] focus:border-[#00D9FF] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="settings-ai-lang"
                className="block font-mono text-[11px] uppercase text-[#929292]"
              >
                AI Assistant Language
              </label>
              <select
                id="settings-ai-lang"
                value={aiLanguage}
                onChange={(e) => setAiLanguage(e.target.value)}
                className="mt-1.5 w-full rounded border border-[#242424] bg-[#0A0A0A] px-3 py-2 text-sm text-[#F5F5F5] focus:border-[#00D9FF] focus:outline-none"
              >
                <option value="en">English (EN)</option>
                <option value="hi">Hindi (HI)</option>
                <option value="mr">Marathi (MR)</option>
              </select>
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-xs text-[#929292]">
            <input
              type="checkbox"
              checked={autosaveEnabled}
              onChange={(e) => setAutosaveEnabled(e.target.checked)}
              className="h-4 w-4 accent-[#00D9FF]"
            />
            <span>Enable debounced autosave inside the 2D habitat editor</span>
          </label>

          <div className="flex justify-end border-t border-[#242424] pt-4">
            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex items-center gap-2 rounded border border-[#00D9FF] bg-[#00D9FF] px-4 py-2 text-xs font-semibold text-[#050505] hover:bg-[#00A6C7] disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{isLoading ? 'Saving...' : 'Save Preferences'}</span>
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}
