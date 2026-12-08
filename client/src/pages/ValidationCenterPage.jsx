import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Info,
  Play,
  ExternalLink,
  Sparkles,
  Route,
  Package,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  LineChart,
  Line,
} from 'recharts';
import { AppShell } from '../layouts/AppShell';
import { StatusBadge } from '../components/common/StatusBadge';
import { api } from '../services/api';

export function ValidationCenterPage() {
  const { layoutId: paramLayoutId } = useParams();
  const navigate = useNavigate();
  const [layouts, setLayouts] = useState([]);
  const [selectedId, setSelectedId] = useState(paramLayoutId || '');
  const [activeTab, setActiveTab] = useState('validation'); // 'validation' | 'evacuation' | 'resources'

  const [validation, setValidation] = useState(null);
  const [history, setHistory] = useState([]);
  const [filter, setFilter] = useState('all');
  const [running, setRunning] = useState(false);
  const [error, setError] = useState('');

  // Evacuation simulation state
  const [evacSim, setEvacSim] = useState(null);
  const [disabledExitIds, setDisabledExitIds] = useState([]);

  // Resource planner state
  const [resourceInput, setResourceInput] = useState({
    crewSize: 4,
    missionDuration: 180,
    reservePercent: 20,
    waterRecyclingEfficiency: 85,
    oxygenRecyclingEfficiency: 75,
    foodKgPerCrewDay: 1.8,
    waterLPerCrewDay: 4.5,
    oxygenKgPerCrewDay: 0.84,
    medicalKgPerCrewDay: 0.15,
    sparePartsKgPerDay: 1.2,
    wasteKgPerCrewDay: 1.4,
  });
  const [resourceResult, setResourceResult] = useState(null);

  const loadValidation = useCallback(async (id) => {
    if (!id) return;
    setError('');
    try {
      const [valRes, histRes, evacRes] = await Promise.all([
        api.get(`/validation/${id}`),
        api.get(`/validation/${id}/history`),
        api.get(`/evacuation/${id}`),
      ]);
      setValidation(valRes.data.data);
      setHistory(histRes.data.data || []);
      setEvacSim(evacRes.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load validation telemetry.');
    }
  }, []);

  useEffect(() => {
    let active = true;
    api
      .get('/layouts?limit=50')
      .then((res) => {
        if (!active) return;
        const list = res.data.data || [];
        setLayouts(list);
        if (!selectedId && list.length > 0) {
          setSelectedId(list[0]._id);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.response?.data?.message || 'Unable to load habitat layouts.');
        }
      });
    return () => {
      active = false;
    };
  }, [selectedId]);

  useEffect(() => {
    if (!selectedId) return;
    loadValidation(selectedId);
    const currentLayout = layouts.find((l) => l._id === selectedId);
    if (currentLayout?.missionId) {
      const m = currentLayout.missionId;
      setResourceInput((prev) => ({
        ...prev,
        crewSize: m.crewSize || prev.crewSize,
        missionDuration: m.missionDuration || prev.missionDuration,
        ...(m.resourceAssumptions || {}),
      }));
    }
  }, [selectedId, layouts, loadValidation]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      const sanitizedInput = {
        ...resourceInput,
        crewSize: Math.max(1, Number(resourceInput.crewSize) || 1),
        missionDuration: Math.max(1, Number(resourceInput.missionDuration) || 1),
      };
      api
        .post('/resources/calculate', sanitizedInput)
        .then((res) => {
          if (active) setResourceResult(res.data.data);
        })
        .catch(() => {});
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [resourceInput]);

  const handleRunValidation = async () => {
    if (!selectedId) return;
    setRunning(true);
    setError('');
    try {
      const res = await api.post(`/validation/${selectedId}/run`);
      setValidation(res.data.data);
      const [histRes, evacRes] = await Promise.all([
        api.get(`/validation/${selectedId}/history`),
        api.post(`/evacuation/${selectedId}/simulate`, { disabledExitIds }),
      ]);
      setHistory(histRes.data.data || []);
      setEvacSim(evacRes.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Validation run failed.');
    } finally {
      setRunning(false);
    }
  };

  const handleSimulateContingency = async (nextDisabled) => {
    setDisabledExitIds(nextDisabled);
    if (!selectedId) return;
    setError('');
    try {
      const res = await api.post(`/evacuation/${selectedId}/simulate`, {
        disabledExitIds: nextDisabled,
      });
      setEvacSim(res.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Evacuation contingency simulation failed.');
    }
  };

  const currentLayout = layouts.find((l) => l._id === selectedId);
  const exitZones = (currentLayout?.zones || []).filter((z) => z.type === 'emergency_exit');

  const categoryData = validation?.categoryScores
    ? [
        { name: 'Space (20%)', score: validation.categoryScores.spaceEfficiency },
        { name: 'Safety (25%)', score: validation.categoryScores.safety },
        { name: 'Separation (20%)', score: validation.categoryScores.zoneSeparation },
        { name: 'Access (15%)', score: validation.categoryScores.accessibility },
        { name: 'Comfort (10%)', score: validation.categoryScores.crewComfort },
        { name: 'Mission (10%)', score: validation.categoryScores.missionRequirements },
      ]
    : [];

  const historyData = [...history].reverse().map((h, idx) => ({
    run: `#${idx + 1}`,
    score: h.overallScore,
  }));

  const allChecks = [...(validation?.issues || []), ...(validation?.passedChecks || [])];
  const filteredChecks = allChecks.filter((c) => (filter === 'all' ? true : c.severity === filter));
  const criticalCount = (validation?.issues || []).filter((i) => i.severity === 'critical').length;
  const warningCount = (validation?.issues || []).filter((i) => i.severity === 'warning').length;

  return (
    <AppShell workspaceTitle="Validation, Evacuation & Resource Engineering">
      <div className="mx-auto max-w-7xl space-y-5 p-4 sm:p-6">
        <div className="flex flex-col justify-between gap-3 border-b border-[#242424] pb-4 sm:flex-row sm:items-center">
          <div>
            <div className="font-mono text-[10px] tracking-widest text-[#00D9FF] uppercase">
              DETERMINISTIC ENGINEERING ANALYSIS
            </div>
            <h1 className="mt-1 font-display text-xl font-bold text-[#F5F5F5]">
              Validation, Egress &amp; Resource Center
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Select Habitat Layout"
              value={selectedId}
              onChange={(e) => {
                setSelectedId(e.target.value);
                setDisabledExitIds([]);
              }}
              className="rounded border border-[#242424] bg-[#101010] px-3 py-2 text-xs text-[#F5F5F5]"
            >
              {layouts.map((l) => (
                <option key={l._id} value={l._id}>
                  {l.layoutName}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleRunValidation}
              disabled={!selectedId || running}
              className="inline-flex items-center gap-1.5 rounded border border-[#20C997] bg-[#20C997] px-3.5 py-2 text-xs font-semibold text-[#050505] hover:bg-[#19a97d] disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5" />
              <span>{running ? 'Analyzing...' : 'Run Validation'}</span>
            </button>

            {selectedId && (
              <button
                type="button"
                onClick={() => navigate(`/editor/${selectedId}`)}
                className="inline-flex items-center gap-1 rounded border border-[#242424] bg-[#101010] px-3 py-2 text-xs text-[#F5F5F5]"
              >
                <ExternalLink className="h-3.5 w-3.5" /> Editor
              </button>
            )}
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded border border-[#FF4D4D]/40 bg-[#FF4D4D]/10 px-4 py-2.5 text-xs text-[#FF4D4D]"
          >
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Sub-navigation Tabs */}
        <div role="tablist" aria-label="Validation workspace views" className="flex flex-wrap gap-2 border-b border-[#242424] pb-3">
          {[
            ['validation', 'Validation & Scoring', ShieldCheck],
            ['evacuation', 'Evacuation Simulator', Route],
            ['resources', 'Mission Resource Planner', Package],
          ].map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={activeTab === key}
              onClick={() => setActiveTab(key)}
              className={`inline-flex items-center gap-1.5 rounded border px-3 py-1.5 text-xs font-medium ${
                activeTab === key
                  ? 'border-[#00D9FF] bg-[#00D9FF]/15 text-[#00D9FF]'
                  : 'border-[#242424] bg-[#101010] text-[#929292] hover:text-[#F5F5F5]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {activeTab === 'validation' && (
          <>
            {criticalCount > 0 && (
              <div className="flex items-center justify-between gap-3 rounded border border-[#FF4D4D]/50 bg-[#FF4D4D]/10 px-4 py-3 text-xs text-[#FF4D4D]">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>
                    <strong>CRITICAL SAFETY VIOLATION:</strong> {criticalCount} critical issue(s)
                    detected. Habitat is not flight-cleared regardless of numerical score.
                  </span>
                </div>
                {selectedId && (
                  <button
                    type="button"
                    onClick={() => navigate(`/assistant?layoutId=${selectedId}`)}
                    className="inline-flex items-center gap-1 rounded border border-[#FF4D4D]/40 bg-[#050505] px-2.5 py-1 text-[11px] text-[#F5F5F5]"
                  >
                    <Sparkles className="h-3 w-3 text-[#00D9FF]" /> Optimize
                  </button>
                )}
              </div>
            )}

            {!validation ? (
              <div className="rounded border border-[#242424] bg-[#101010] p-10 text-center text-xs text-[#929292]">
                <ShieldCheck className="mx-auto h-7 w-7 text-[#00D9FF]" />
                <p className="mt-3">
                  Select a layout and click <strong>Run Validation</strong> to inspect overlaps,
                  noise separation, evacuation connectivity, and weighted scoring.
                </p>
              </div>
            ) : (
              <>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                  <div className="rounded border border-[#242424] bg-[#101010] p-4">
                    <div className="font-mono text-[10px] uppercase text-[#929292]">Overall Score</div>
                    <div className="mt-1 font-display text-3xl font-bold text-[#00D9FF]">
                      {validation.overallScore}/100
                    </div>
                  </div>
                  <div className="rounded border border-[#242424] bg-[#101010] p-4">
                    <div className="font-mono text-[10px] uppercase text-[#929292]">Critical Issues</div>
                    <div className="mt-1 font-display text-3xl font-bold text-[#FF4D4D]">
                      {criticalCount}
                    </div>
                  </div>
                  <div className="rounded border border-[#242424] bg-[#101010] p-4">
                    <div className="font-mono text-[10px] uppercase text-[#929292]">Warnings</div>
                    <div className="mt-1 font-display text-3xl font-bold text-[#F5B942]">
                      {warningCount}
                    </div>
                  </div>
                  <div className="rounded border border-[#242424] bg-[#101010] p-4">
                    <div className="font-mono text-[10px] uppercase text-[#929292]">Utilization</div>
                    <div className="mt-1 font-display text-3xl font-bold text-[#20C997]">
                      {validation.metrics?.spaceUtilizationPercent ?? 0}%
                    </div>
                  </div>
                  <div className="rounded border border-[#242424] bg-[#101010] p-4">
                    <div className="font-mono text-[10px] uppercase text-[#929292]">Accessible Exits</div>
                    <div className="mt-1 font-display text-3xl font-bold text-[#F5F5F5]">
                      {validation.evacuationAnalysis?.accessibleExits ?? 0}/
                      {validation.evacuationAnalysis?.totalExits ?? 0}
                    </div>
                  </div>
                </div>

                <div className="grid gap-4 lg:grid-cols-2">
                  <div className="rounded border border-[#242424] bg-[#101010] p-4">
                    <div className="mb-3 font-mono text-xs font-semibold uppercase text-[#F5F5F5]">
                      Weighted Category Breakdown
                    </div>
                    <div className="h-56">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={categoryData}>
                          <CartesianGrid stroke="#242424" strokeDasharray="3 3" vertical={false} />
                          <XAxis dataKey="name" stroke="#929292" fontSize={10} />
                          <YAxis stroke="#929292" fontSize={11} domain={[0, 100]} />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: '#151515',
                              borderColor: '#242424',
                              color: '#F5F5F5',
                              fontSize: '12px',
                            }}
                          />
                          <Bar dataKey="score" fill="#00D9FF" radius={[2, 2, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="rounded border border-[#242424] bg-[#101010] p-4">
                    <div className="mb-3 font-mono text-xs font-semibold uppercase text-[#F5F5F5]">
                      Score History Progression
                    </div>
                    <div className="h-56">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={historyData}>
                          <CartesianGrid stroke="#242424" strokeDasharray="3 3" />
                          <XAxis dataKey="run" stroke="#929292" fontSize={11} />
                          <YAxis stroke="#929292" fontSize={11} domain={[0, 100]} />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: '#151515',
                              borderColor: '#242424',
                              color: '#F5F5F5',
                              fontSize: '12px',
                            }}
                          />
                          <Line type="monotone" dataKey="score" stroke="#20C997" strokeWidth={2} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>

                <div className="rounded border border-[#242424] bg-[#101010]">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#242424] px-4 py-3">
                    <span className="font-mono text-xs font-semibold uppercase text-[#F5F5F5]">
                      Engineering Checks ({filteredChecks.length})
                    </span>
                    <div className="flex gap-1.5 font-mono text-[10px]">
                      {['all', 'critical', 'warning', 'info', 'passed'].map((f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => setFilter(f)}
                          aria-pressed={filter === f}
                          className={`rounded border px-2.5 py-1 uppercase ${
                            filter === f
                              ? 'border-[#00D9FF] bg-[#00D9FF]/15 text-[#00D9FF]'
                              : 'border-[#242424] bg-[#151515] text-[#929292]'
                          }`}
                        >
                          {f}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="divide-y divide-[#242424]">
                    {filteredChecks.map((item) => (
                      <div key={item.issueId} className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-start">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            {item.severity === 'critical' ? (
                              <AlertTriangle className="h-4 w-4 text-[#FF4D4D]" />
                            ) : item.severity === 'warning' ? (
                              <AlertTriangle className="h-4 w-4 text-[#F5B942]" />
                            ) : item.severity === 'passed' ? (
                              <CheckCircle2 className="h-4 w-4 text-[#20C997]" />
                            ) : (
                              <Info className="h-4 w-4 text-[#4D9DFF]" />
                            )}
                            <span className="text-xs font-semibold text-[#F5F5F5]">{item.category}</span>
                            <span className="font-mono text-[10px] text-[#858585]">
                              {item.ruleReference}
                            </span>
                          </div>
                          <p className="text-xs text-[#929292]">{item.description}</p>
                          {item.suggestedCorrection && (
                            <p className="text-[11px] text-[#00D9FF]">
                              Correction: {item.suggestedCorrection}
                            </p>
                          )}
                        </div>
                        <StatusBadge variant={item.severity}>{item.severity}</StatusBadge>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </>
        )}

        {activeTab === 'evacuation' && (
          <div className="space-y-4">
            <div className="rounded border border-[#242424] bg-[#101010] p-4">
              <div className="font-mono text-xs font-semibold uppercase text-[#00D9FF]">
                Contingency Scenario Simulator (Disable Exit Hatches)
              </div>
              <p className="mt-1 text-xs text-[#929292]">
                Toggle exits below to simulate a fire or depressurization blockage and inspect
                remaining graph evacuation paths.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {exitZones.length === 0 ? (
                  <span className="text-xs text-[#858585]">No emergency exits placed in this layout.</span>
                ) : (
                  exitZones.map((ex) => {
                    const isSimBlocked = disabledExitIds.includes(ex.zoneId);
                    return (
                      <button
                        key={ex.zoneId}
                        type="button"
                        aria-pressed={isSimBlocked}
                        onClick={() => {
                          const next = isSimBlocked
                            ? disabledExitIds.filter((id) => id !== ex.zoneId)
                            : [...disabledExitIds, ex.zoneId];
                          handleSimulateContingency(next);
                        }}
                        className={`rounded border px-3 py-1.5 text-xs ${
                          isSimBlocked
                            ? 'border-[#FF4D4D] bg-[#FF4D4D]/15 text-[#FF4D4D]'
                            : 'border-[#20C997]/40 bg-[#20C997]/10 text-[#20C997]'
                        }`}
                      >
                        {ex.name}: {isSimBlocked ? 'SIMULATED BLOCKED' : 'ACTIVE'}
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {evacSim && (
              <>
                <div className="grid gap-3 sm:grid-cols-4">
                  <div className="rounded border border-[#242424] bg-[#101010] p-4">
                    <div className="font-mono text-[10px] text-[#929292] uppercase">Total Exits</div>
                    <div className="mt-1 font-display text-2xl font-bold text-[#F5F5F5]">
                      {evacSim.totalExits}
                    </div>
                  </div>
                  <div className="rounded border border-[#242424] bg-[#101010] p-4">
                    <div className="font-mono text-[10px] text-[#929292] uppercase">Accessible</div>
                    <div className="mt-1 font-display text-2xl font-bold text-[#20C997]">
                      {evacSim.accessibleExits}
                    </div>
                  </div>
                  <div className="rounded border border-[#242424] bg-[#101010] p-4">
                    <div className="font-mono text-[10px] text-[#929292] uppercase">Blocked</div>
                    <div className="mt-1 font-display text-2xl font-bold text-[#FF4D4D]">
                      {evacSim.blockedExits}
                    </div>
                  </div>
                  <div className="rounded border border-[#242424] bg-[#101010] p-4">
                    <div className="font-mono text-[10px] text-[#929292] uppercase">Unreachable Zones</div>
                    <div className="mt-1 font-display text-2xl font-bold text-[#F5B942]">
                      {evacSim.unreachableZones?.length || 0}
                    </div>
                  </div>
                </div>

                {evacSim.bottlenecks?.length > 0 && (
                  <div className="rounded border border-[#F5B942]/40 bg-[#F5B942]/10 p-3 text-xs text-[#F5B942]">
                    <strong>Critical Bottlenecks:</strong> {evacSim.bottlenecks.join(' | ')}
                  </div>
                )}

                <div className="overflow-x-auto rounded border border-[#242424] bg-[#101010]">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#242424] bg-[#0A0A0A] font-mono text-[10px] uppercase text-[#929292]">
                      <tr>
                        <th className="px-4 py-2.5">Occupied Zone</th>
                        <th className="px-4 py-2.5">Nearest Exit</th>
                        <th className="px-4 py-2.5">Path Distance</th>
                        <th className="px-4 py-2.5">Alt. Exits</th>
                        <th className="px-4 py-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#242424]">
                      {(evacSim.routes || []).map((r) => (
                        <tr key={r.fromZoneId}>
                          <td className="px-4 py-2.5 font-medium text-[#F5F5F5]">{r.fromZoneName}</td>
                          <td className="px-4 py-2.5 text-[#929292]">{r.toExitName}</td>
                          <td className="px-4 py-2.5 font-mono text-[#00D9FF]">
                            {r.distanceMeters !== null ? `${r.distanceMeters} m` : '—'}
                          </td>
                          <td className="px-4 py-2.5 font-mono text-[#929292]">{r.alternativeExits}</td>
                          <td className="px-4 py-2.5">
                            <StatusBadge variant={r.reachable ? 'passed' : 'critical'}>
                              {r.reachable ? 'REACHABLE' : 'UNREACHABLE'}
                            </StatusBadge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="text-[11px] text-[#858585]">{evacSim.note}</p>
              </>
            )}
          </div>
        )}

        {activeTab === 'resources' && (
          <div className="space-y-4">
            <div className="rounded border border-[#242424] bg-[#101010] p-4">
              <div className="mb-3 font-mono text-xs font-semibold uppercase text-[#00D9FF]">
                Editable Mission Resource Assumptions (Gross vs. Net Resupply)
              </div>
              <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {[
                  ['Crew Size', 'crewSize', 1],
                  ['Duration (Days)', 'missionDuration', 1],
                  ['Reserve (%)', 'reservePercent', 5],
                  ['H2O Recycle (%)', 'waterRecyclingEfficiency', 1],
                  ['O2 Recycle (%)', 'oxygenRecyclingEfficiency', 1],
                  ['Food (kg/crew/d)', 'foodKgPerCrewDay', 0.1],
                  ['Water (L/crew/d)', 'waterLPerCrewDay', 0.5],
                  ['O2 (kg/crew/d)', 'oxygenKgPerCrewDay', 0.05],
                  ['Medical (kg/c/d)', 'medicalKgPerCrewDay', 0.05],
                  ['Spares (kg/day)', 'sparePartsKgPerDay', 0.1],
                  ['Waste (kg/c/d)', 'wasteKgPerCrewDay', 0.1],
                ].map(([label, field, step]) => (
                  <div key={field}>
                    <label
                      htmlFor={`resource-${field}`}
                      className="block font-mono text-[10px] uppercase text-[#929292]"
                    >
                      {label}
                    </label>
                    <input
                      id={`resource-${field}`}
                      type="number"
                      step={step}
                      value={resourceInput[field]}
                      onChange={(e) =>
                        setResourceInput((prev) => ({
                          ...prev,
                          [field]: Number(e.target.value),
                        }))
                      }
                      className="mt-1 w-full rounded border border-[#242424] bg-[#0A0A0A] px-2 py-1 font-mono text-xs text-[#F5F5F5]"
                    />
                  </div>
                ))}
              </div>
            </div>

            {resourceResult && (
              <>
                <div className="overflow-x-auto rounded border border-[#242424] bg-[#101010]">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-[#242424] bg-[#0A0A0A] font-mono text-[10px] uppercase text-[#929292]">
                      <tr>
                        <th className="px-4 py-2.5">Consumable</th>
                        <th className="px-4 py-2.5">Daily Gross</th>
                        <th className="px-4 py-2.5">Recycling</th>
                        <th className="px-4 py-2.5">Daily Net Resupply</th>
                        <th className="px-4 py-2.5">Total Gross</th>
                        <th className="px-4 py-2.5">Total Net</th>
                        <th className="px-4 py-2.5">Reserve</th>
                        <th className="px-4 py-2.5">Total w/ Reserve</th>
                        <th className="px-4 py-2.5">Est. Storage</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#242424] font-mono">
                      {resourceResult.items.map((item) => (
                        <tr key={item.key}>
                          <td className="px-4 py-2.5 font-sans font-medium text-[#F5F5F5]">
                            {item.label}
                          </td>
                          <td className="px-4 py-2.5 text-[#929292]">
                            {item.dailyGross} {item.unit}
                          </td>
                          <td className="px-4 py-2.5 text-[#20C997]">
                            {item.recyclingEfficiencyPercent}%
                          </td>
                          <td className="px-4 py-2.5 text-[#F5F5F5]">
                            {item.dailyNetResupply} {item.unit}
                          </td>
                          <td className="px-4 py-2.5 text-[#929292]">
                            {item.totalGross} {item.unit}
                          </td>
                          <td className="px-4 py-2.5 text-[#F5F5F5]">
                            {item.totalNetResupply} {item.unit}
                          </td>
                          <td className="px-4 py-2.5 text-[#F5B942]">
                            {item.reserveRequirement} {item.unit}
                          </td>
                          <td className="px-4 py-2.5 font-semibold text-[#00D9FF]">
                            {item.totalRequiredWithReserve} {item.unit}
                          </td>
                          <td className="px-4 py-2.5 text-[#929292]">
                            {item.estimatedStorageVolumeM3} m³
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#242424] bg-[#101010] px-4 py-3 text-xs">
                  <span className="text-[#929292]">{resourceResult.disclaimer}</span>
                  <span className="font-mono font-semibold text-[#00D9FF]">
                    TOTAL EST. MASS: {resourceResult.summary.totalNetMassKg} kg | STORAGE:{' '}
                    {resourceResult.summary.totalStorageVolumeM3} m³
                  </span>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
