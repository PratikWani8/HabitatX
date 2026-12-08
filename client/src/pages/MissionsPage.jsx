import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Rocket, Trash2, Edit3, Users, Clock, Box } from 'lucide-react';
import { AppShell } from '../layouts/AppShell';
import { StatusBadge } from '../components/common/StatusBadge';
import { api } from '../services/api';

export function MissionsPage() {
  const [missions, setMissions] = useState([]);
  const [layoutsByMission, setLayoutsByMission] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const loadData = async () => {
    setLoading(true);
    try {
      const [mRes, lRes] = await Promise.all([api.get('/missions'), api.get('/layouts?limit=50')]);
      setMissions(mRes.data.data || []);
      const map = {};
      for (const l of lRes.data.data || []) {
        const mid = l.missionId?._id || l.missionId;
        if (mid && !map[mid]) map[mid] = l;
      }
      setLayoutsByMission(map);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load missions.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleDelete = async (id) => {
    try {
      await api.delete(`/missions/${id}`);
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete mission.');
    }
  };

  const handleOpenOrCreateLayout = async (mission) => {
    const existing = layoutsByMission[mission._id];
    if (existing) {
      navigate(`/editor/${existing._id}`);
      return;
    }
    try {
      const res = await api.post('/layouts', {
        missionId: mission._id,
        layoutName: `${mission.missionName} — Layout 1`,
        zones: [],
      });
      navigate(`/editor/${res.data.data._id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to initialize layout.');
    }
  };

  return (
    <AppShell workspaceTitle="Missions & Habitat Envelopes">
      <div className="mx-auto max-w-7xl space-y-5 p-4 sm:p-6">
        <div className="flex flex-col justify-between gap-3 border-b border-[#242424] pb-4 sm:flex-row sm:items-center">
          <div>
            <div className="font-mono text-[10px] tracking-widest text-[#00D9FF] uppercase">
              MISSION ARCHITECTURES
            </div>
            <h1 className="mt-1 font-display text-xl font-bold text-[#F5F5F5]">
              Configured Space Missions
            </h1>
          </div>
          <Link
            to="/missions/new"
            className="inline-flex items-center gap-1.5 rounded border border-[#00D9FF] bg-[#00D9FF] px-3.5 py-2 text-xs font-semibold text-[#050505] hover:bg-[#00A6C7]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Mission Configuration</span>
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

        {!loading && missions.length === 0 ? (
          <div className="rounded border border-[#242424] bg-[#101010] p-10 text-center">
            <Rocket className="mx-auto h-6 w-6 text-[#00D9FF]" />
            <h2 className="mt-3 font-display text-base font-semibold text-[#F5F5F5]">
              No Missions Configured
            </h2>
            <p className="mt-1 text-xs text-[#929292]">
              Define destination, crew size, duration, and hull geometry to start designing.
            </p>
            <Link
              to="/missions/new"
              className="mt-4 inline-flex items-center gap-1.5 rounded border border-[#00D9FF] bg-[#00D9FF] px-4 py-2 text-xs font-semibold text-[#050505]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Create Mission</span>
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {missions.map((m) => (
              <div
                key={m._id}
                className="flex flex-col justify-between rounded border border-[#242424] bg-[#101010] p-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <StatusBadge variant="accent">{m.destination}</StatusBadge>
                    <span className="font-mono text-[10px] text-[#858585] uppercase">
                      {m.habitatShape}
                    </span>
                  </div>
                  <h3 className="mt-3 font-display text-base font-semibold text-[#F5F5F5]">
                    {m.missionName}
                  </h3>
                  {m.description && (
                    <p className="mt-1 line-clamp-2 text-xs text-[#929292]">{m.description}</p>
                  )}

                  <div className="mt-4 grid grid-cols-3 gap-2 border-t border-[#242424] pt-3 font-mono text-[11px]">
                    <div>
                      <span className="flex items-center gap-1 text-[#858585]">
                        <Users className="h-3 w-3" /> CREW
                      </span>
                      <span className="text-[#F5F5F5]">{m.crewSize}</span>
                    </div>
                    <div>
                      <span className="flex items-center gap-1 text-[#858585]">
                        <Clock className="h-3 w-3" /> DAYS
                      </span>
                      <span className="text-[#F5F5F5]">{m.missionDuration}d</span>
                    </div>
                    <div>
                      <span className="flex items-center gap-1 text-[#858585]">
                        <Box className="h-3 w-3" /> VOL
                      </span>
                      <span className="text-[#00D9FF]">
                        {m.calculatedMetrics?.internalVolume || 0}m³
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#242424] pt-3">
                  <button
                    type="button"
                    onClick={() => handleOpenOrCreateLayout(m)}
                    className="flex-1 rounded border border-[#00D9FF]/40 bg-[#00D9FF]/10 px-3 py-1.5 text-xs font-medium text-[#00D9FF] hover:bg-[#00D9FF]/20"
                  >
                    Open Habitat Editor
                  </button>
                  <Link
                    to={`/missions/${m._id}/edit`}
                    aria-label={`Edit mission ${m.missionName}`}
                    className="rounded border border-[#242424] bg-[#151515] p-1.5 text-[#929292] hover:text-[#F5F5F5]"
                    title="Edit Mission"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleDelete(m._id)}
                    aria-label={`Delete mission ${m.missionName}`}
                    className="rounded border border-[#242424] bg-[#151515] p-1.5 text-[#929292] hover:text-[#FF4D4D]"
                    title="Delete Mission"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
