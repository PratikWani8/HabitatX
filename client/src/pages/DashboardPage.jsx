import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Plus,
  Rocket,
  Copy,
  Trash2,
  ExternalLink,
  AlertTriangle,
  Activity,
  Users,
  Layers,
  ShieldAlert,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { AppShell } from '../layouts/AppShell';
import { StatusBadge } from '../components/common/StatusBadge';
import { api } from '../services/api';

const ZONE_PIE_COLORS = ['#00D9FF', '#3B82F6', '#20C997', '#F5B942', '#F97316', '#FF4D4D', '#94A3B8'];

export function DashboardPage() {
  const [overview, setOverview] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [ovRes, anRes, prRes] = await Promise.all([
        api.get('/dashboard/overview'),
        api.get('/dashboard/analytics'),
        api.get('/dashboard/recent-projects?limit=10'),
      ]);
      setOverview(ovRes.data.data);
      setAnalytics(anRes.data.data);
      setProjects(prRes.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load dashboard telemetry.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const handleDuplicate = async (layoutId) => {
    try {
      await api.post(`/layouts/${layoutId}/duplicate`);
      fetchDashboard();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to duplicate layout.');
    }
  };

  const handleDelete = async (layoutId) => {
    try {
      await api.delete(`/layouts/${layoutId}`);
      fetchDashboard();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete layout.');
    }
  };

  const stats = [
    {
      label: 'Total Habitat Designs',
      value: overview?.totalDesigns ?? 0,
      icon: Layers,
      accent: 'text-[#00D9FF]',
    },
    {
      label: 'Active Missions',
      value: overview?.activeMissions ?? 0,
      icon: Rocket,
      accent: 'text-[#F5F5F5]',
    },
    {
      label: 'Average Habitat Score',
      value: overview ? `${overview.averageScore}/100` : '0/100',
      icon: Activity,
      accent: 'text-[#20C997]',
    },
    {
      label: 'Total Crew Capacity',
      value: overview?.totalCrewCapacity ?? 0,
      icon: Users,
      accent: 'text-[#4D9DFF]',
    },
    {
      label: 'Designs Requiring Attention',
      value: overview?.designsRequiringAttention ?? 0,
      icon: ShieldAlert,
      accent: (overview?.designsRequiringAttention ?? 0) > 0 ? 'text-[#FF4D4D]' : 'text-[#20C997]',
    },
  ];

  return (
    <AppShell
      workspaceTitle="Mission Control Overview"
      alerts={analytics?.recentAlerts || []}
    >
      <div className="mx-auto max-w-7xl space-y-5 p-4 sm:p-6">
        {/* Header Bar */}
        <div className="flex flex-col justify-between gap-3 border-b border-[#242424] pb-4 sm:flex-row sm:items-center">
          <div>
            <div className="font-mono text-[10px] tracking-widest text-[#00D9FF] uppercase">
              MISSION TELEMETRY &amp; DESIGN REGISTRY
            </div>
            <h1 className="mt-1 font-display text-xl font-bold text-[#F5F5F5]">
              Engineering Command Dashboard
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/missions/new"
              className="inline-flex items-center gap-1.5 rounded border border-[#00D9FF] bg-[#00D9FF] px-3.5 py-2 text-xs font-semibold text-[#050505] hover:bg-[#00A6C7] transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Create New Habitat</span>
            </Link>
            <Link
              to="/projects"
              className="inline-flex items-center gap-1.5 rounded border border-[#242424] bg-[#101010] px-3.5 py-2 text-xs font-medium text-[#F5F5F5] hover:border-[#3A3A3A]"
            >
              <span>All Projects</span>
            </Link>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded border border-[#FF4D4D]/40 bg-[#FF4D4D]/10 px-4 py-3 text-xs text-[#FF4D4D]"
          >
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* KPI Strip */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {stats.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="rounded border border-[#242424] bg-[#101010] p-4"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#929292]">
                    {item.label}
                  </span>
                  <Icon className={`h-4 w-4 ${item.accent}`} />
                </div>
                <div className={`mt-2 font-display text-2xl font-bold ${item.accent}`}>
                  {loading ? '—' : item.value}
                </div>
              </div>
            );
          })}
        </div>

        {/* Empty State for New Accounts */}
        {!loading && projects.length === 0 ? (
          <div className="rounded border border-[#242424] bg-[#101010] p-10 text-center aerospace-grid-fine">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded border border-[#00D9FF]/40 bg-[#00D9FF]/10 text-[#00D9FF]">
              <Rocket className="h-5 w-5" />
            </div>
            <h2 className="mt-4 font-display text-lg font-semibold text-[#F5F5F5]">
              No Habitat Designs Initialized
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[#929292]">
              Your engineering workspace is connected to MongoDB and ready. Configure your first
              mission envelope (Moon, Mars, or Orbital) to launch the interactive 2D/3D habitat
              designer.
            </p>
            <Link
              to="/missions/new"
              className="mt-5 inline-flex items-center gap-2 rounded border border-[#00D9FF] bg-[#00D9FF] px-4 py-2 text-xs font-semibold text-[#050505] hover:bg-[#00A6C7]"
            >
              <Plus className="h-4 w-4" />
              <span>Configure First Mission</span>
            </Link>
          </div>
        ) : (
          <>
            {/* Charts Row 1 */}
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="rounded border border-[#242424] bg-[#101010] p-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold uppercase text-[#F5F5F5]">
                    Habitat Score Distribution
                  </span>
                  <span className="font-mono text-[10px] text-[#858585]">0–100 RUBRIC</span>
                </div>
                <div className="h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics?.scoreDistribution || []}>
                      <CartesianGrid stroke="#242424" strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="range" stroke="#929292" fontSize={11} />
                      <YAxis stroke="#929292" fontSize={11} allowDecimals={false} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#151515',
                          borderColor: '#242424',
                          color: '#F5F5F5',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="count" fill="#00D9FF" radius={[2, 2, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded border border-[#242424] bg-[#101010] p-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold uppercase text-[#F5F5F5]">
                    Space Utilization (%)
                  </span>
                  <span className="font-mono text-[10px] text-[#858585]">OCCUPIED / TOTAL</span>
                </div>
                <div className="h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics?.spaceUtilization || []}>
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
                      <Bar dataKey="utilization" fill="#20C997" radius={[2, 2, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Charts Row 2 */}
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="rounded border border-[#242424] bg-[#101010] p-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold uppercase text-[#F5F5F5]">
                    Mission Duration Comparison (Days)
                  </span>
                  <span className="font-mono text-[10px] text-[#858585]">BY MISSION</span>
                </div>
                <div className="h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics?.missionDurations || []}>
                      <CartesianGrid stroke="#242424" strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="name" stroke="#929292" fontSize={11} />
                      <YAxis stroke="#929292" fontSize={11} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#151515',
                          borderColor: '#242424',
                          color: '#F5F5F5',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="durationDays" fill="#4D9DFF" radius={[2, 2, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded border border-[#242424] bg-[#101010] p-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold uppercase text-[#F5F5F5]">
                    Zone Allocation (m²)
                  </span>
                  <span className="font-mono text-[10px] text-[#858585]">ALL LAYOUTS</span>
                </div>
                <div className="h-52">
                  {(analytics?.zoneAllocation || []).length === 0 ? (
                    <div className="flex h-full items-center justify-center text-xs text-[#858585]">
                      Place zones in the 2D editor to view area distribution.
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={analytics.zoneAllocation}
                          dataKey="area"
                          nameKey="type"
                          cx="50%"
                          cy="50%"
                          innerRadius={45}
                          outerRadius={78}
                          paddingAngle={2}
                        >
                          {analytics.zoneAllocation.map((entry, idx) => (
                            <Cell
                              key={entry.type}
                              fill={ZONE_PIE_COLORS[idx % ZONE_PIE_COLORS.length]}
                            />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#151515',
                            borderColor: '#242424',
                            color: '#F5F5F5',
                            fontSize: '12px',
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>
            </div>

            {/* Activity & Alerts */}
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="rounded border border-[#242424] bg-[#101010] p-4">
                <div className="mb-3 font-mono text-xs font-semibold uppercase text-[#F5F5F5]">
                  Recent Design Activity
                </div>
                <div className="space-y-2">
                  {(analytics?.recentActivity || []).map((act) => (
                    <div
                      key={act.layoutId}
                      className="flex items-center justify-between rounded border border-[#242424] bg-[#151515] px-3 py-2 text-xs"
                    >
                      <div>
                        <div className="font-medium text-[#F5F5F5]">{act.layoutName}</div>
                        <div className="text-[11px] text-[#929292]">
                          {act.missionName} · v{act.version}
                        </div>
                      </div>
                      <div className="text-right">
                        <StatusBadge variant={act.score >= 80 ? 'passed' : act.score >= 60 ? 'warning' : 'neutral'}>
                          {act.score}/100
                        </StatusBadge>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded border border-[#242424] bg-[#101010] p-4">
                <div className="mb-3 font-mono text-xs font-semibold uppercase text-[#F5F5F5]">
                  Recent Validation Alerts
                </div>
                {(analytics?.recentAlerts || []).length === 0 ? (
                  <p className="py-6 text-center text-xs text-[#858585]">
                    No active validation alerts recorded.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {analytics.recentAlerts.map((alert) => (
                      <div
                        key={alert.id}
                        className="flex items-start justify-between gap-3 rounded border border-[#242424] bg-[#151515] px-3 py-2 text-xs"
                      >
                        <div>
                          <div className="font-medium text-[#F5F5F5]">{alert.layoutName}</div>
                          <div className="mt-0.5 text-[#929292]">{alert.description}</div>
                        </div>
                        <StatusBadge variant={alert.severity}>{alert.severity}</StatusBadge>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {/* Recent Projects Table */}
        <div className="rounded border border-[#242424] bg-[#101010]">
          <div className="flex items-center justify-between border-b border-[#242424] px-4 py-3">
            <span className="font-mono text-xs font-semibold uppercase text-[#F5F5F5]">
              Habitat Designs Registry
            </span>
            <span className="font-mono text-[10px] text-[#858585]">
              {projects.length} RECORD(S)
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#242424] bg-[#0A0A0A] font-mono text-[10px] uppercase text-[#929292]">
                <tr>
                  <th className="px-4 py-2.5">Project Name</th>
                  <th className="px-4 py-2.5">Mission Type</th>
                  <th className="px-4 py-2.5">Crew</th>
                  <th className="px-4 py-2.5">Duration</th>
                  <th className="px-4 py-2.5">Dimensions</th>
                  <th className="px-4 py-2.5">Score</th>
                  <th className="px-4 py-2.5">Last Modified</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#242424]">
                {projects.map((p) => (
                  <tr key={p.id} className="hover:bg-[#151515]/70">
                    <td className="px-4 py-3 font-medium text-[#F5F5F5]">{p.layoutName}</td>
                    <td className="px-4 py-3 text-[#929292]">{p.missionType}</td>
                    <td className="px-4 py-3 font-mono text-[#F5F5F5]">{p.crewSize}</td>
                    <td className="px-4 py-3 font-mono text-[#929292]">{p.missionDuration}d</td>
                    <td className="px-4 py-3 font-mono text-[#929292]">
                      {p.dimensions
                        ? `${p.dimensions.length || p.dimensions.diameter}m × ${
                            p.dimensions.width || p.dimensions.diameter
                          }m × ${p.dimensions.height}m`
                        : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        variant={
                          p.criticalCount > 0
                            ? 'critical'
                            : p.score >= 80
                              ? 'passed'
                              : p.score > 0
                                ? 'warning'
                                : 'neutral'
                        }
                      >
                        {p.score}/100
                      </StatusBadge>
                    </td>
                    <td className="px-4 py-3 text-[#929292]">
                      {new Date(p.updatedAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => navigate(`/editor/${p.id}`)}
                          aria-label={`Open ${p.layoutName} in Editor`}
                          className="rounded border border-[#242424] bg-[#151515] p-1.5 text-[#00D9FF] hover:border-[#00D9FF]"
                          title="Open in Editor"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDuplicate(p.id)}
                          aria-label={`Duplicate ${p.layoutName}`}
                          className="rounded border border-[#242424] bg-[#151515] p-1.5 text-[#929292] hover:text-[#F5F5F5]"
                          title="Duplicate Design"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(p.id)}
                          aria-label={`Delete ${p.layoutName}`}
                          className="rounded border border-[#242424] bg-[#151515] p-1.5 text-[#929292] hover:text-[#FF4D4D]"
                          title="Delete Design"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!loading && projects.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-6 text-center text-xs text-[#858585]">
                      No saved habitat layouts yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
