import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GitCompare, ExternalLink, Save, Trophy, Trash2 } from 'lucide-react';
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { AppShell } from '../layouts/AppShell';
import { api } from '../services/api';

const COMPARE_COLORS = ['#00D9FF', '#20C997', '#F5B942', '#4D9DFF'];

export function ComparisonPage() {
  const [layouts, setLayouts] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [comparisonName, setComparisonName] = useState('Habitat Architecture Trade Study');
  const [savedComparisons, setSavedComparisons] = useState([]);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const loadAll = async () => {
    try {
      const [lRes, cRes] = await Promise.all([
        api.get('/layouts?limit=50'),
        api.get('/comparisons'),
      ]);
      const list = lRes.data.data || [];
      setLayouts(list);
      setSavedComparisons(cRes.data.data || []);
      if (selectedIds.length === 0 && list.length >= 2) {
        setSelectedIds(list.slice(0, 2).map((l) => l._id));
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load comparison data.');
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const toggleSelect = (id) => {
    setError('');
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 4) {
        setError('Maximum of 4 layouts can be compared simultaneously.');
        return prev;
      }
      return [...prev, id];
    });
  };

  const selectedLayouts = layouts.filter((l) => selectedIds.includes(l._id));

  const radarData = [
    { metric: 'Space', ...Object.fromEntries(selectedLayouts.map((l) => [l.layoutName, l.score?.spaceEfficiency || 0])) },
    { metric: 'Safety', ...Object.fromEntries(selectedLayouts.map((l) => [l.layoutName, l.score?.safety || 0])) },
    { metric: 'Separation', ...Object.fromEntries(selectedLayouts.map((l) => [l.layoutName, l.score?.zoneSeparation || 0])) },
    { metric: 'Access', ...Object.fromEntries(selectedLayouts.map((l) => [l.layoutName, l.score?.accessibility || 0])) },
    { metric: 'Comfort', ...Object.fromEntries(selectedLayouts.map((l) => [l.layoutName, l.score?.crewComfort || 0])) },
    { metric: 'Mission', ...Object.fromEntries(selectedLayouts.map((l) => [l.layoutName, l.score?.missionRequirements || 0])) },
  ];

  const barData = selectedLayouts.map((l) => ({
    name: l.layoutName.length > 14 ? `${l.layoutName.slice(0, 12)}..` : l.layoutName,
    score: l.score?.overall || 0,
    utilization: l.totalArea ? Math.min(100, Math.round(((l.occupiedArea || 0) / l.totalArea) * 100)) : 0,
  }));

  const bestOverall = [...selectedLayouts].sort((a, b) => (b.score?.overall || 0) - (a.score?.overall || 0))[0];

  const handleSaveComparison = async () => {
    if (selectedIds.length < 2) {
      setError('Select at least 2 layouts to save a comparison.');
      return;
    }
    try {
      await api.post('/comparisons', {
        comparisonName: comparisonName.trim() || 'Trade Study',
        layoutIds: selectedIds,
      });
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save comparison.');
    }
  };

  const handleDeleteComparison = async (id) => {
    setError('');
    try {
      await api.delete(`/comparisons/${id}`);
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete comparison.');
    }
  };

  return (
    <AppShell workspaceTitle="Multi-Layout Trade Comparison">
      <div className="mx-auto max-w-7xl space-y-5 p-4 sm:p-6">
        <div className="flex flex-col justify-between gap-3 border-b border-[#242424] pb-4 sm:flex-row sm:items-center">
          <div>
            <div className="font-mono text-[10px] tracking-widest text-[#00D9FF] uppercase">
              TRADE-STUDY MATRIX (UP TO 4 LAYOUTS)
            </div>
            <h1 className="mt-1 font-display text-xl font-bold text-[#F5F5F5]">
              Habitat Layout Comparison
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              aria-label="Comparison trade study name"
              value={comparisonName}
              onChange={(e) => setComparisonName(e.target.value)}
              className="rounded border border-[#242424] bg-[#101010] px-3 py-1.5 text-xs text-[#F5F5F5]"
            />
            <button
              type="button"
              onClick={handleSaveComparison}
              className="inline-flex items-center gap-1.5 rounded border border-[#00D9FF] bg-[#00D9FF] px-3 py-1.5 text-xs font-semibold text-[#050505]"
            >
              <Save className="h-3.5 w-3.5" /> Save Comparison
            </button>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded border border-[#FF4D4D]/40 bg-[#FF4D4D]/10 px-4 py-2 text-xs text-[#FF4D4D]"
          >
            {error}
          </div>
        )}

        {/* Layout Selector Chips */}
        <div className="rounded border border-[#242424] bg-[#101010] p-4">
          <div className="mb-2 font-mono text-[10px] uppercase text-[#929292]">
            Select 2–4 Layouts to Compare ({selectedIds.length}/4 Selected)
          </div>
          <div className="flex flex-wrap gap-2">
            {layouts.map((l) => {
              const active = selectedIds.includes(l._id);
              return (
                <button
                  key={l._id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleSelect(l._id)}
                  className={`rounded border px-3 py-1.5 text-xs transition-colors ${
                    active
                      ? 'border-[#00D9FF] bg-[#00D9FF]/15 text-[#00D9FF]'
                      : 'border-[#242424] bg-[#151515] text-[#929292] hover:text-[#F5F5F5]'
                  }`}
                >
                  {l.layoutName} ({l.score?.overall || 0}/100)
                </button>
              );
            })}
          </div>
        </div>

        {selectedLayouts.length >= 2 ? (
          <>
            {bestOverall && (
              <div className="flex items-center justify-between rounded border border-[#20C997]/40 bg-[#20C997]/10 px-4 py-2.5 text-xs">
                <div className="flex items-center gap-2 text-[#20C997]">
                  <Trophy className="h-4 w-4" />
                  <span>
                    Highest Overall Score: <strong>{bestOverall.layoutName}</strong> (
                    {bestOverall.score?.overall || 0}/100)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(`/editor/${bestOverall._id}`)}
                  className="inline-flex items-center gap-1 text-[#F5F5F5] hover:underline"
                >
                  Open Winner <ExternalLink className="h-3 w-3" />
                </button>
              </div>
            )}

            {/* Radar + Bar Charts */}
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="rounded border border-[#242424] bg-[#101010] p-4">
                <div className="mb-2 font-mono text-xs font-semibold uppercase text-[#F5F5F5]">
                  Multi-Category Radar Telemetry
                </div>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={radarData}>
                      <PolarGrid stroke="#242424" />
                      <PolarAngleAxis dataKey="metric" stroke="#929292" fontSize={11} />
                      <PolarRadiusAxis angle={30} domain={[0, 100]} stroke="#858585" fontSize={9} />
                      {selectedLayouts.map((l, idx) => (
                        <Radar
                          key={l._id}
                          name={l.layoutName}
                          dataKey={l.layoutName}
                          stroke={COMPARE_COLORS[idx % COMPARE_COLORS.length]}
                          fill={COMPARE_COLORS[idx % COMPARE_COLORS.length]}
                          fillOpacity={0.18}
                        />
                      ))}
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded border border-[#242424] bg-[#101010] p-4">
                <div className="mb-2 font-mono text-xs font-semibold uppercase text-[#F5F5F5]">
                  Score vs. Space Utilization (%)
                </div>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={barData}>
                      <CartesianGrid stroke="#242424" strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="name" stroke="#929292" fontSize={11} />
                      <YAxis stroke="#929292" fontSize={11} domain={[0, 100]} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#151515',
                          borderColor: '#242424',
                          color: '#F5F5F5',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="score" name="Overall Score" fill="#00D9FF" radius={[2, 2, 0, 0]} />
                      <Bar dataKey="utilization" name="Utilization %" fill="#20C997" radius={[2, 2, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Side-by-Side Matrix */}
            <div className="overflow-x-auto rounded border border-[#242424] bg-[#101010]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#242424] bg-[#0A0A0A] font-mono text-[10px] uppercase text-[#929292]">
                  <tr>
                    <th className="px-4 py-2.5">Metric</th>
                    {selectedLayouts.map((l) => (
                      <th key={l._id} className="px-4 py-2.5 text-[#F5F5F5]">
                        {l.layoutName}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#242424] font-mono">
                  {[
                    ['Crew Size', (l) => l.missionId?.crewSize ?? '—'],
                    ['Duration (Days)', (l) => `${l.missionId?.missionDuration ?? 0}d`],
                    ['Total Volume', (l) => `${l.totalVolume || 0} m³`],
                    ['Occupied Area', (l) => `${l.occupiedArea || 0} m²`],
                    [
                      'Space Utilization',
                      (l) =>
                        `${l.totalArea ? Math.min(100, Math.round(((l.occupiedArea || 0) / l.totalArea) * 100)) : 0}%`,
                    ],
                    ['Overall Score', (l) => `${l.score?.overall || 0}/100`],
                    ['Safety Score', (l) => `${l.score?.safety || 0}/100`],
                    ['Zone Separation', (l) => `${l.score?.zoneSeparation || 0}/100`],
                    ['Accessibility', (l) => `${l.score?.accessibility || 0}/100`],
                    ['Critical Issues', (l) => l.validationSummary?.criticalCount || 0],
                    ['Warnings', (l) => l.validationSummary?.warningCount || 0],
                    ['Emergency Exits', (l) => (l.zones || []).filter((z) => z.type === 'emergency_exit').length],
                  ].map(([label, getter]) => (
                    <tr key={label}>
                      <td className="px-4 py-2.5 text-[#929292]">{label}</td>
                      {selectedLayouts.map((l) => (
                        <td key={l._id} className="px-4 py-2.5 text-[#F5F5F5]">
                          {getter(l)}
                        </td>
                      ))}
                    </tr>
                  ))}
                  <tr>
                    <td className="px-4 py-2.5 text-[#929292]">Action</td>
                    {selectedLayouts.map((l) => (
                      <td key={l._id} className="px-4 py-2.5">
                        <button
                          type="button"
                          onClick={() => navigate(`/editor/${l._id}`)}
                          className="inline-flex items-center gap-1 rounded border border-[#00D9FF]/40 bg-[#00D9FF]/10 px-2.5 py-1 text-[11px] text-[#00D9FF]"
                        >
                          Open Editor <ExternalLink className="h-3 w-3" />
                        </button>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <div className="rounded border border-[#242424] bg-[#101010] p-10 text-center text-xs text-[#929292]">
            <GitCompare className="mx-auto h-6 w-6 text-[#00D9FF]" />
            <p className="mt-2">Select at least two saved habitat layouts above to compare them.</p>
          </div>
        )}

        {/* Saved Comparisons */}
        {savedComparisons.length > 0 && (
          <div className="rounded border border-[#242424] bg-[#101010] p-4">
            <div className="mb-3 font-mono text-xs font-semibold uppercase text-[#F5F5F5]">
              Saved Trade Studies
            </div>
            <div className="space-y-2">
              {savedComparisons.map((c) => (
                <div
                  key={c._id}
                  className="flex items-center justify-between rounded border border-[#242424] bg-[#151515] px-3 py-2 text-xs"
                >
                  <div>
                    <span className="font-medium text-[#F5F5F5]">{c.comparisonName}</span>
                    <span className="ml-2 text-[#929292]">
                      ({(c.layoutIds || []).length} layouts)
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedIds((c.layoutIds || []).map((l) => l._id || l))}
                      className="text-[#00D9FF] hover:underline"
                    >
                      Load
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteComparison(c._id)}
                      aria-label={`Delete comparison ${c.comparisonName}`}
                      className="text-[#929292] hover:text-[#FF4D4D]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
