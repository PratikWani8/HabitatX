import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  Bot,
  Send,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  ExternalLink,
  AlertTriangle,
} from 'lucide-react';
import { AppShell } from '../layouts/AppShell';
import { StatusBadge } from '../components/common/StatusBadge';
import { api } from '../services/api';

const QUICK_PROMPTS = [
  'How can I improve my habitat score?',
  'Move the exercise area away from the sleeping zone.',
  'Is my emergency exit accessible?',
  'Do I have enough storage for this mission duration?',
  'Explain why my layout has a low safety score.',
];

export function AssistantPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const initialId = searchParams.get('layoutId') || '';

  const [layouts, setLayouts] = useState([]);
  const [selectedId, setSelectedId] = useState(initialId);
  const [language, setLanguage] = useState('en');
  const [status, setStatus] = useState(null);

  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([]);
  const [sending, setSending] = useState(false);

  const [optResult, setOptResult] = useState(null);
  const [optLoading, setOptLoading] = useState(false);
  const [applying, setApplying] = useState(false);
  const [banner, setBanner] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([api.get('/layouts?limit=50'), api.get('/assistant/status')])
      .then(([lRes, sRes]) => {
        if (!active) return;
        const list = lRes.data.data || [];
        setLayouts(list);
        if (!selectedId && list.length > 0) setSelectedId(list[0]._id);
        setStatus(sRes.data.data);
      })
      .catch((err) => {
        if (active) {
          setError(err.response?.data?.message || 'Unable to load assistant workspace.');
        }
      });
    return () => {
      active = false;
    };
  }, [selectedId]);

  const sendMessage = async (text) => {
    const prompt = (text ?? input).trim();
    if (!prompt || !selectedId) return;

    setMessages((prev) => [...prev, { role: 'user', content: prompt }]);
    if (!text) setInput('');
    setSending(true);
    setBanner('');

    try {
      const res = await api.post('/assistant/chat', {
        layoutId: selectedId,
        message: prompt,
        language,
      });
      const d = res.data.data;
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: d.reply,
          provider: d.provider,
          proposedActions: d.proposedActions || [],
          preview: d.preview,
          applied: false,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: err.response?.data?.message || 'Unable to process AI request.',
          error: true,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleConfirmActions = async (msgIndex, actions) => {
    if (!selectedId || !actions.length) return;
    setApplying(true);
    setBanner('');
    try {
      const res = await api.post('/assistant/execute', {
        layoutId: selectedId,
        actions,
        confirmed: true,
      });
      const newScore = res.data.data.score?.overallScore;
      setMessages((prev) =>
        prev.map((m, i) => (i === msgIndex ? { ...m, applied: true } : m))
      );
      setBanner(`Confirmed & applied ${res.data.data.applied.length} action(s). New score: ${newScore}/100.`);
    } catch (err) {
      setBanner(err.response?.data?.message || 'Failed to apply AI action.');
    } finally {
      setApplying(false);
    }
  };

  const handleGenerateOptimization = async () => {
    if (!selectedId) return;
    setOptLoading(true);
    setBanner('');
    setError('');
    try {
      const res = await api.post(`/optimization/${selectedId}/suggestions`);
      setOptResult(res.data.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Optimization analysis failed.');
    } finally {
      setOptLoading(false);
    }
  };

  const handleApplyOptimization = async () => {
    if (!selectedId || !optResult) return;
    setApplying(true);
    setError('');
    try {
      const res = await api.post(`/optimization/${selectedId}/apply`, {
        proposedZones: optResult.proposedZones,
      });
      setBanner(
        `Optimization applied (version backup saved). Updated score: ${res.data.data.score.overallScore}/100.`
      );
      setOptResult(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to apply optimization.');
    } finally {
      setApplying(false);
    }
  };

  return (
    <AppShell workspaceTitle="AI Design Assistant & Layout Optimizer">
      <div className="mx-auto max-w-7xl space-y-5 p-4 sm:p-6">
        <div className="flex flex-col justify-between gap-3 border-b border-[#242424] pb-4 sm:flex-row sm:items-center">
          <div>
            <div className="font-mono text-[10px] tracking-widest text-[#00D9FF] uppercase">
              STRUCTURED AI COPILOT &amp; CONSTRAINT OPTIMIZER
            </div>
            <h1 className="mt-1 font-display text-xl font-bold text-[#F5F5F5]">
              AI Assistant &amp; Optimization Studio
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Select Habitat Layout"
              value={selectedId}
              onChange={(e) => {
                setSelectedId(e.target.value);
                setOptResult(null);
              }}
              className="rounded border border-[#242424] bg-[#101010] px-3 py-1.5 text-xs text-[#F5F5F5]"
            >
              {layouts.map((l) => (
                <option key={l._id} value={l._id}>
                  {l.layoutName}
                </option>
              ))}
            </select>

            <select
              aria-label="Assistant Response Language"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="rounded border border-[#242424] bg-[#101010] px-2.5 py-1.5 font-mono text-xs text-[#F5F5F5]"
            >
              <option value="en">EN</option>
              <option value="hi">HI (हिंदी)</option>
              <option value="mr">MR (मराठी)</option>
            </select>

            {selectedId && (
              <button
                type="button"
                onClick={() => navigate(`/editor/${selectedId}`)}
                className="inline-flex items-center gap-1 rounded border border-[#242424] bg-[#101010] px-3 py-1.5 text-xs text-[#F5F5F5]"
              >
                <ExternalLink className="h-3.5 w-3.5" /> Open Editor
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

        {banner && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center gap-2 rounded border border-[#20C997]/40 bg-[#20C997]/10 px-4 py-2.5 text-xs text-[#20C997]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{banner}</span>
          </div>
        )}

        <div className="grid gap-5 lg:grid-cols-12">
          {/* Left 7 cols: AI Chat */}
          <div className="flex h-[560px] flex-col rounded border border-[#242424] bg-[#101010] lg:col-span-7">
            <div className="flex items-center justify-between border-b border-[#242424] px-4 py-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#F5F5F5]">
                <Bot className="h-4 w-4 text-[#00D9FF]" />
                <span>Engineering Assistant</span>
              </div>
              {status && (
                <StatusBadge variant={status.configured ? 'passed' : 'neutral'}>
                  {status.provider}
                </StatusBadge>
              )}
            </div>

            {/* Quick Prompts */}
            <div className="flex flex-wrap gap-1.5 border-b border-[#242424] bg-[#0A0A0A] px-3 py-2">
              {QUICK_PROMPTS.map((qp) => (
                <button
                  key={qp}
                  type="button"
                  onClick={() => sendMessage(qp)}
                  className="rounded border border-[#242424] bg-[#151515] px-2 py-1 text-[11px] text-[#929292] hover:border-[#00D9FF]/40 hover:text-[#F5F5F5]"
                >
                  {qp}
                </button>
              ))}
            </div>

            {/* Messages */}
            <div className="flex-1 space-y-3 overflow-y-auto p-4 text-xs">
              {messages.length === 0 && (
                <div className="py-12 text-center text-[#858585]">
                  Ask about validation issues, evacuation routes, storage sufficiency, or issue a
                  natural-language layout command.
                </div>
              )}
              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`rounded border p-3 ${
                    m.role === 'user'
                      ? 'ml-10 border-[#00D9FF]/30 bg-[#00D9FF]/10 text-[#F5F5F5]'
                      : 'mr-6 border-[#242424] bg-[#151515] text-[#F5F5F5]'
                  }`}
                >
                  <div className="mb-1 font-mono text-[10px] uppercase text-[#929292]">
                    {m.role === 'user' ? 'Engineer' : `Assistant (${m.provider || 'engine'})`}
                  </div>
                  <div className="whitespace-pre-line leading-relaxed">{m.content}</div>

                  {m.proposedActions && m.proposedActions.length > 0 && (
                    <div className="mt-3 rounded border border-[#242424] bg-[#0A0A0A] p-2.5">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[10px] uppercase text-[#00D9FF]">
                          PROPOSED ACTION ({m.proposedActions.length})
                        </span>
                        {m.preview && (
                          <span className="font-mono text-[10px] text-[#20C997]">
                            SCORE: {m.preview.beforeScore} → {m.preview.afterScore}
                          </span>
                        )}
                      </div>
                      <pre className="mt-1.5 overflow-x-auto font-mono text-[10px] text-[#929292]">
                        {JSON.stringify(m.proposedActions, null, 2)}
                      </pre>
                      <div className="mt-2 flex justify-end">
                        {m.applied ? (
                          <StatusBadge variant="passed">Applied</StatusBadge>
                        ) : (
                          <button
                            type="button"
                            disabled={applying}
                            onClick={() => handleConfirmActions(idx, m.proposedActions)}
                            className="inline-flex items-center gap-1 rounded border border-[#20C997] bg-[#20C997] px-3 py-1 text-[11px] font-semibold text-[#050505]"
                          >
                            Confirm &amp; Apply
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="flex gap-2 border-t border-[#242424] p-3"
            >
              <input
                type="text"
                aria-label="Engineering assistant prompt"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask or command (e.g., Move exercise away from sleeping)..."
                className="flex-1 rounded border border-[#242424] bg-[#0A0A0A] px-3 py-2 text-xs text-[#F5F5F5] focus:border-[#00D9FF] focus:outline-none"
              />
              <button
                type="submit"
                disabled={sending || !selectedId}
                className="inline-flex items-center gap-1.5 rounded border border-[#00D9FF] bg-[#00D9FF] px-3.5 py-2 text-xs font-semibold text-[#050505] disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{sending ? '...' : 'Send'}</span>
              </button>
            </form>
          </div>

          {/* Right 5 cols: Deterministic Layout Optimizer */}
          <div className="flex flex-col justify-between rounded border border-[#242424] bg-[#101010] p-5 lg:col-span-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="font-mono text-xs font-semibold uppercase text-[#00D9FF]">
                  Automatic Constraint Optimizer
                </div>
                <Sparkles className="h-4 w-4 text-[#00D9FF]" />
              </div>
              <p className="text-xs leading-relaxed text-[#929292]">
                Evaluates candidate zone positions inside habitat boundaries to eliminate overlaps,
                improve acoustic separation, and raise evacuation connectivity. Runs in Suggestion
                Mode until you confirm.
              </p>

              <button
                type="button"
                onClick={handleGenerateOptimization}
                disabled={!selectedId || optLoading}
                className="flex w-full items-center justify-center gap-2 rounded border border-[#00D9FF] bg-[#00D9FF]/15 py-2 text-xs font-semibold text-[#00D9FF] hover:bg-[#00D9FF]/25 disabled:opacity-50"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>
                  {optLoading ? 'Searching Candidate Layouts...' : 'Analyze & Suggest Optimization'}
                </span>
              </button>

              {optResult && (
                <div className="space-y-3 border-t border-[#242424] pt-4">
                  <div className="grid grid-cols-3 gap-2 rounded border border-[#242424] bg-[#0A0A0A] p-3 text-center font-mono">
                    <div>
                      <div className="text-[9px] text-[#858585]">BEFORE</div>
                      <div className="text-lg font-bold text-[#929292]">
                        {optResult.originalScore}
                      </div>
                    </div>
                    <div className="flex items-center justify-center">
                      <ArrowRight className="h-4 w-4 text-[#00D9FF]" />
                    </div>
                    <div>
                      <div className="text-[9px] text-[#858585]">PROPOSED</div>
                      <div className="text-lg font-bold text-[#20C997]">
                        {optResult.optimizedScore}
                      </div>
                    </div>
                  </div>

                  <div className="max-h-52 space-y-2 overflow-y-auto">
                    {optResult.changes.length === 0 ? (
                      <div className="rounded border border-[#242424] bg-[#151515] p-3 text-xs text-[#929292]">
                        No beneficial single-zone relocations found beyond current placement.
                      </div>
                    ) : (
                      optResult.changes.map((c) => (
                        <div
                          key={c.zoneId}
                          className="rounded border border-[#242424] bg-[#151515] p-2.5 text-xs"
                        >
                          <div className="font-medium text-[#F5F5F5]">
                            {c.zoneName}{' '}
                            <span className="font-mono text-[10px] text-[#00D9FF]">
                              ({c.from.x},{c.from.y}) → ({c.to.x},{c.to.y})
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] text-[#929292]">{c.reason}</p>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="flex items-start gap-2 rounded border border-[#F5B942]/30 bg-[#F5B942]/10 p-2.5 text-[11px] text-[#F5B942]">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                    <span>{optResult.disclaimer}</span>
                  </div>

                  {optResult.changes.length > 0 && (
                    <button
                      type="button"
                      onClick={handleApplyOptimization}
                      disabled={applying}
                      className="w-full rounded border border-[#20C997] bg-[#20C997] py-2 text-xs font-semibold text-[#050505] hover:bg-[#19a97d]"
                    >
                      {applying ? 'Applying...' : 'Confirm & Apply Optimization (Backup Saved)'}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
