import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Plus, Copy, Trash2, Box, Grid } from 'lucide-react';
import { AppShell } from '../layouts/AppShell';
import { StatusBadge } from '../components/common/StatusBadge';
import { DESTINATION_OPTIONS } from '../constants/theme';
import { api } from '../services/api';

export function ProjectsPage() {
  const [layouts, setLayouts] = useState([]);
  const [search, setSearch] = useState('');
  const [destFilter, setDestFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const loadLayouts = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/layouts?limit=50');
      setLayouts(res.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load saved habitat projects.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLayouts();
  }, []);

  const handleDuplicate = async (id) => {
    setError('');
    try {
      await api.post(`/layouts/${id}/duplicate`);
      loadLayouts();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to duplicate layout.');
    }
  };

  const handleDelete = async (id) => {
    setError('');
    try {
      await api.delete(`/layouts/${id}`);
      loadLayouts();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete layout.');
    }
  };

  const filtered = layouts.filter((l) => {
    const matchesSearch =
      !search.trim() ||
      l.layoutName.toLowerCase().includes(search.toLowerCase()) ||
      (l.missionId?.missionName || '').toLowerCase().includes(search.toLowerCase());
    const matchesDest =
      destFilter === 'ALL' || l.missionId?.destination === destFilter;
    return matchesSearch && matchesDest;
  });

  return (
    <AppShell workspaceTitle="Saved Habitat Projects">
      <div className="mx-auto max-w-7xl space-y-5 p-4 sm:p-6">
        <div className="flex flex-col justify-between gap-3 border-b border-[#242424] pb-4 sm:flex-row sm:items-center">
          <div>
            <div className="font-mono text-[10px] tracking-widest text-[#00D9FF] uppercase">
              PROJECT REPOSITORY
            </div>
            <h1 className="mt-1 font-display text-xl font-bold text-[#F5F5F5]">
              Saved Habitat Designs
            </h1>
          </div>
          <Link
            to="/missions/new"
            className="inline-flex items-center gap-1.5 rounded border border-[#00D9FF] bg-[#00D9FF] px-3.5 py-2 text-xs font-semibold text-[#050505]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Mission &amp; Layout</span>
          </Link>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded border border-[#FF4D4D]/40 bg-[#FF4D4D]/10 px-4 py-2 text-xs text-[#FF4D4D]"
          >
            {error}
          </div>
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[#858585]" />
            <input
              type="text"
              aria-label="Search saved habitat layouts or missions"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search layout or mission name..."
              className="w-full rounded border border-[#242424] bg-[#101010] py-2 pl-9 pr-3 text-xs text-[#F5F5F5] placeholder-[#858585] focus:border-[#00D9FF] focus:outline-none"
            />
          </div>
          <select
            aria-label="Filter projects by destination"
            value={destFilter}
            onChange={(e) => setDestFilter(e.target.value)}
            className="rounded border border-[#242424] bg-[#101010] px-3 py-2 text-xs text-[#F5F5F5]"
          >
            <option value="ALL">All Destinations</option>
            {DESTINATION_OPTIONS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((l) => (
            <div
              key={l._id}
              className="flex flex-col justify-between rounded border border-[#242424] bg-[#101010] p-4"
            >
              <div>
                <div className="flex items-center justify-between">
                  <StatusBadge variant="accent">
                    {l.missionId?.destination || 'Custom'}
                  </StatusBadge>
                  <StatusBadge
                    variant={
                      (l.score?.overall || 0) >= 80
                        ? 'passed'
                        : (l.score?.overall || 0) > 0
                          ? 'warning'
                          : 'neutral'
                    }
                  >
                    Score: {l.score?.overall || 0}
                  </StatusBadge>
                </div>
                <h3 className="mt-3 font-display text-base font-semibold text-[#F5F5F5]">
                  {l.layoutName}
                </h3>
                <p className="mt-0.5 text-xs text-[#929292]">
                  {l.missionId?.missionName || 'Mission'} · v{l.version || 1}
                </p>

                <div className="mt-3 grid grid-cols-3 gap-2 border-t border-[#242424] pt-3 font-mono text-[11px] text-[#929292]">
                  <div>
                    <div className="text-[9px] text-[#858585]">ZONES</div>
                    <div className="text-[#F5F5F5]">{(l.zones || []).length}</div>
                  </div>
                  <div>
                    <div className="text-[9px] text-[#858585]">OCCUPIED</div>
                    <div className="text-[#F5F5F5]">{l.occupiedArea || 0}m²</div>
                  </div>
                  <div>
                    <div className="text-[9px] text-[#858585]">TOTAL</div>
                    <div className="text-[#00D9FF]">{l.totalArea || 0}m²</div>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-1.5 border-t border-[#242424] pt-3">
                <button
                  type="button"
                  onClick={() => navigate(`/editor/${l._id}`)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded border border-[#00D9FF]/40 bg-[#00D9FF]/10 px-2.5 py-1.5 text-xs font-medium text-[#00D9FF] hover:bg-[#00D9FF]/20"
                >
                  <Grid className="h-3.5 w-3.5" /> 2D Editor
                </button>
                <button
                  type="button"
                  onClick={() => navigate(`/viewer-3d?layoutId=${l._id}`)}
                  className="inline-flex items-center justify-center gap-1 rounded border border-[#242424] bg-[#151515] px-2.5 py-1.5 text-xs text-[#F5F5F5] hover:border-[#3A3A3A]"
                >
                  <Box className="h-3.5 w-3.5" /> 3D
                </button>
                <button
                  type="button"
                  onClick={() => handleDuplicate(l._id)}
                  aria-label={`Duplicate ${l.layoutName}`}
                  className="rounded border border-[#242424] bg-[#151515] p-1.5 text-[#929292] hover:text-[#F5F5F5]"
                  title="Duplicate"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(l._id)}
                  aria-label={`Delete ${l.layoutName}`}
                  className="rounded border border-[#242424] bg-[#151515] p-1.5 text-[#929292] hover:text-[#FF4D4D]"
                  title="Delete"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
          {!loading && filtered.length === 0 && (
            <div className="col-span-full rounded border border-[#242424] bg-[#101010] p-8 text-center text-xs text-[#858585]">
              No matching habitat designs found.
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
