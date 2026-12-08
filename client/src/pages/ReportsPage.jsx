import React, { useEffect, useState } from 'react';
import { FileText, Download, Plus, CheckCircle2, AlertTriangle } from 'lucide-react';
import { AppShell } from '../layouts/AppShell';
import { StatusBadge } from '../components/common/StatusBadge';
import { api } from '../services/api';

export function ReportsPage() {
  const [layouts, setLayouts] = useState([]);
  const [reports, setReports] = useState([]);
  const [selectedLayoutId, setSelectedLayoutId] = useState('');
  const [reportType, setReportType] = useState('full');
  const [activeReport, setActiveReport] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const loadData = async () => {
    setError('');
    try {
      const [lRes, rRes] = await Promise.all([
        api.get('/layouts?limit=50'),
        api.get('/reports?limit=30'),
      ]);
      const list = lRes.data.data || [];
      const repList = rRes.data.data || [];
      setLayouts(list);
      setReports(repList);
      if (!selectedLayoutId && list.length > 0) setSelectedLayoutId(list[0]._id);
      if (!activeReport && repList.length > 0) setActiveReport(repList[0]);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load mission reports.');
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleGenerate = async () => {
    if (!selectedLayoutId) return;
    setGenerating(true);
    setNotice('');
    setError('');
    try {
      const res = await api.post('/reports/generate', {
        layoutId: selectedLayoutId,
        reportType,
      });
      setActiveReport(res.data.data);
      setNotice('Engineering report generated and stored in MongoDB.');
      const rRes = await api.get('/reports?limit=30');
      setReports(rRes.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to generate mission report.');
    } finally {
      setGenerating(false);
    }
  };

  const handleDownload = async (reportId, format) => {
    setError('');
    try {
      const res = await api.get(`/reports/${reportId}/download?format=${format}`, {
        responseType: 'blob',
      });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `habitatx_report_${reportId}.${format}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.response?.data?.message || `Failed to download ${format.toUpperCase()} report.`);
    }
  };

  const snap = activeReport?.reportMetadata?.snapshot;

  return (
    <AppShell workspaceTitle="Mission Engineering Reports">
      <div className="mx-auto max-w-7xl space-y-5 p-4 sm:p-6">
        <div className="flex flex-col justify-between gap-3 border-b border-[#242424] pb-4 sm:flex-row sm:items-center">
          <div>
            <div className="font-mono text-[10px] tracking-widest text-[#00D9FF] uppercase">
              DOCUMENTATION &amp; EXPORT PIPELINE
            </div>
            <h1 className="mt-1 font-display text-xl font-bold text-[#F5F5F5]">
              Mission Reports (PDF / CSV / JSON)
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Select Habitat Layout for Report"
              value={selectedLayoutId}
              onChange={(e) => setSelectedLayoutId(e.target.value)}
              className="rounded border border-[#242424] bg-[#101010] px-3 py-2 text-xs text-[#F5F5F5]"
            >
              {layouts.map((l) => (
                <option key={l._id} value={l._id}>
                  {l.layoutName}
                </option>
              ))}
            </select>

            <select
              aria-label="Select Report Type"
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
              className="rounded border border-[#242424] bg-[#101010] px-3 py-2 text-xs text-[#F5F5F5]"
            >
              <option value="full">Full Mission Report</option>
              <option value="validation">Validation Summary</option>
              <option value="evacuation">Evacuation Report</option>
              <option value="resources">Resource Plan</option>
            </select>

            <button
              type="button"
              onClick={handleGenerate}
              disabled={!selectedLayoutId || generating}
              className="inline-flex items-center gap-1.5 rounded border border-[#00D9FF] bg-[#00D9FF] px-3.5 py-2 text-xs font-semibold text-[#050505] disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{generating ? 'Generating...' : 'Generate Report'}</span>
            </button>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded border border-[#FF4D4D]/40 bg-[#FF4D4D]/10 px-4 py-2 text-xs text-[#FF4D4D]"
          >
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {notice && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center gap-2 rounded border border-[#20C997]/40 bg-[#20C997]/10 px-4 py-2 text-xs text-[#20C997]"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>{notice}</span>
          </div>
        )}

        <div className="grid gap-5 lg:grid-cols-12">
          {/* Left 4 cols: Generated Reports History */}
          <div className="rounded border border-[#242424] bg-[#101010] p-4 lg:col-span-4">
            <div className="mb-3 font-mono text-xs font-semibold uppercase text-[#F5F5F5]">
              Saved Reports ({reports.length})
            </div>
            {reports.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#858585]">
                No reports generated yet. Select a layout and click Generate Report.
              </p>
            ) : (
              <div className="space-y-2">
                {reports.map((r) => (
                  <button
                    key={r._id}
                    type="button"
                    onClick={() => setActiveReport(r)}
                    className={`w-full rounded border p-3 text-left text-xs transition-colors ${
                      activeReport?._id === r._id
                        ? 'border-[#00D9FF] bg-[#00D9FF]/10'
                        : 'border-[#242424] bg-[#151515] hover:border-[#3A3A3A]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <StatusBadge variant="accent">{r.reportType}</StatusBadge>
                      <span className="font-mono text-[10px] text-[#20C997]">
                        Score: {r.reportMetadata?.overallScore ?? 0}
                      </span>
                    </div>
                    <div className="mt-2 font-medium text-[#F5F5F5] line-clamp-1">
                      {r.reportMetadata?.title}
                    </div>
                    <div className="mt-1 font-mono text-[10px] text-[#858585]">
                      {new Date(r.createdAt).toLocaleString()}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right 8 cols: Report Preview & Export */}
          <div className="rounded border border-[#242424] bg-[#101010] p-5 lg:col-span-8">
            {!snap ? (
              <div className="py-16 text-center text-xs text-[#858585]">
                <FileText className="mx-auto h-7 w-7 text-[#00D9FF]" />
                <p className="mt-2">Select or generate a mission report to preview and export.</p>
              </div>
            ) : (
              <div className="space-y-5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#242424] pb-3">
                  <div>
                    <h2 className="font-display text-base font-bold text-[#F5F5F5]">
                      {snap.title}
                    </h2>
                    <p className="font-mono text-[10px] text-[#929292]">
                      Generated by {snap.generatedBy} · {new Date(snap.generatedAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {['pdf', 'csv', 'json'].map((fmt) => (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => handleDownload(activeReport._id, fmt)}
                        className="inline-flex items-center gap-1 rounded border border-[#242424] bg-[#151515] px-2.5 py-1.5 font-mono text-[11px] uppercase text-[#00D9FF] hover:border-[#00D9FF]"
                      >
                        <Download className="h-3 w-3" /> {fmt}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-4 font-mono">
                  <div className="rounded border border-[#242424] bg-[#0A0A0A] p-3">
                    <div className="text-[9px] text-[#858585]">SCORE</div>
                    <div className="mt-1 text-lg font-bold text-[#00D9FF]">
                      {snap.score.overallScore}/100
                    </div>
                  </div>
                  <div className="rounded border border-[#242424] bg-[#0A0A0A] p-3">
                    <div className="text-[9px] text-[#858585]">DESTINATION</div>
                    <div className="mt-1 text-sm font-semibold text-[#F5F5F5]">
                      {snap.mission.destination}
                    </div>
                  </div>
                  <div className="rounded border border-[#242424] bg-[#0A0A0A] p-3">
                    <div className="text-[9px] text-[#858585]">UTILIZATION</div>
                    <div className="mt-1 text-lg font-bold text-[#20C997]">
                      {snap.project.utilizationPercent}%
                    </div>
                  </div>
                  <div className="rounded border border-[#242424] bg-[#0A0A0A] p-3">
                    <div className="text-[9px] text-[#858585]">EXITS</div>
                    <div className="mt-1 text-lg font-bold text-[#F5F5F5]">
                      {snap.validation.evacuationAnalysis.accessibleExits}/
                      {snap.validation.evacuationAnalysis.totalExits}
                    </div>
                  </div>
                </div>

                {/* SVG 2D Schematic Preview */}
                <div className="rounded border border-[#242424] bg-[#050505] p-3">
                  <div className="mb-2 font-mono text-[10px] uppercase text-[#929292]">
                    2D Habitat Floor Schematic ({snap.mission.bounds.width}m ×{' '}
                    {snap.mission.bounds.height}m)
                  </div>
                  <svg
                    viewBox={`0 0 ${snap.mission.bounds.width} ${snap.mission.bounds.height}`}
                    className="max-h-56 w-full rounded border border-[#242424] bg-[#0A0A0A]"
                  >
                    {(snap.zones || []).map((z) => (
                      <g key={z.zoneId}>
                        <rect
                          x={z.x}
                          y={z.y}
                          width={z.width}
                          height={z.height}
                          fill={`${z.color || '#00D9FF'}33`}
                          stroke={z.color || '#00D9FF'}
                          strokeWidth="0.08"
                        />
                        <text
                          x={z.x + 0.15}
                          y={z.y + 0.45}
                          fill="#F5F5F5"
                          fontSize="0.4"
                          fontFamily="monospace"
                        >
                          {z.name}
                        </text>
                      </g>
                    ))}
                  </svg>
                </div>

                {/* Improvement Suggestions */}
                <div>
                  <div className="mb-2 font-mono text-[10px] uppercase text-[#929292]">
                    Improvement Suggestions &amp; Validation Notes
                  </div>
                  {snap.improvementSuggestions.length === 0 ? (
                    <div className="rounded border border-[#20C997]/30 bg-[#20C997]/10 p-3 text-[#20C997]">
                      All configured engineering checks passed with zero corrections required.
                    </div>
                  ) : (
                    <ul className="space-y-1.5">
                      {snap.improvementSuggestions.map((s, i) => (
                        <li
                          key={i}
                          className="rounded border border-[#242424] bg-[#151515] px-3 py-2 text-[#929292]"
                        >
                          {s}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
