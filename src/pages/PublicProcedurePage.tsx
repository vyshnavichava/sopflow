import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  ListChecks,
  RotateCcw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { api } from '../api';
import { Logo } from '../components/Logo';
import type { ProcedureRun } from '../types';

interface PublicSop {
  id: string;
  title: string;
  description: string;
  category: string;
  estimated_minutes: number;
  creation_source: string;
  completed_runs_count: number;
  updated_at: string;
  steps: { id: string; step_order: number; title: string; instructions: string }[];
}

export function PublicProcedurePage() {
  const { shareToken } = useParams<{ shareToken: string }>();
  const [sop, setSop] = useState<PublicSop | null>(null);
  const [run, setRun] = useState<ProcedureRun | null>(null);
  const [completions, setCompletions] = useState<Record<string, boolean>>({});
  const [runnerName, setRunnerName] = useState('Team Member');
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [busy, setBusy] = useState(false);

  const storageKey = `sopflow_run_${shareToken}`;

  useEffect(() => {
    if (!shareToken) return;
    let cancelled = false;

    async function load() {
      setLoading(true);
      setNotFound(false);
      try {
        const { sop: publicSop } = await api.getPublicSop(shareToken!);
        if (cancelled) return;
        setSop(publicSop);

        const savedRunId = localStorage.getItem(storageKey) || undefined;
        const runRes = await api.startOrResumeRun(shareToken!, 'Team Member', savedRunId);
        if (cancelled) return;
        setRun(runRes.run);
        setRunnerName(runRes.run.runner_name || 'Team Member');
        setCompletions(runRes.completions);
        localStorage.setItem(storageKey, runRes.run.id);
      } catch {
        if (!cancelled) setNotFound(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [shareToken, storageKey]);

  const handleToggleStep = async (stepId: string) => {
    if (!shareToken || !run || run.status === 'completed') return;
    const nextVal = !completions[stepId];
    setCompletions((prev) => ({ ...prev, [stepId]: nextVal }));
    try {
      const res = await api.toggleStepCompletion(shareToken, run.id, stepId, nextVal);
      setRun(res.run);
      setCompletions(res.completions);
    } catch {
      setCompletions((prev) => ({ ...prev, [stepId]: !nextVal }));
    }
  };

  const handleCompleteProcedure = async () => {
    if (!shareToken || !run) return;
    setBusy(true);
    try {
      const res = await api.completeRun(shareToken, run.id, runnerName);
      setRun(res.run);
      setCompletions(res.completions);
      const { sop: refreshed } = await api.getPublicSop(shareToken);
      setSop(refreshed);
    } finally {
      setBusy(false);
    }
  };

  const handleStartNewRun = async () => {
    if (!shareToken) return;
    setBusy(true);
    try {
      const res = await api.startOrResumeRun(shareToken, runnerName);
      setRun(res.run);
      setCompletions(res.completions);
      localStorage.setItem(storageKey, res.run.id);
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="text-sm text-slate-500">Loading published procedure...</div>
      </div>
    );
  }

  if (notFound || !sop) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-6 text-center">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 max-w-md w-full shadow-sm space-y-4">
          <div className="h-12 w-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold text-[#0F172A]">Procedure Not Available</h1>
          <p className="text-sm text-slate-600">
            This SOP link is invalid or the procedure has not been published yet.
          </p>
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-lg bg-[#4F46E5] px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Go to SOPFlow
          </Link>
        </div>
      </div>
    );
  }

  const totalSteps = sop.steps.length;
  const completedCount = sop.steps.filter((s) => completions[s.id]).length;
  const progressPct = totalSteps > 0 ? Math.round((completedCount / totalSteps) * 100) : 0;
  const isRunCompleted = run?.status === 'completed';

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-16">
      {/* Top Bar */}
      <header className="bg-white border-b border-slate-200 px-4 sm:px-8 py-4">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-4">
          <Link to="/">
            <Logo size="sm" />
          </Link>
          <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
            Read-Only Execution View
          </span>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 pt-8 space-y-6">
        {/* Header Card */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-2xs space-y-4">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center rounded-full bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 text-xs font-semibold text-[#4F46E5]">
              {sop.category}
            </span>
            {sop.creation_source === 'claude_mcp' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-purple-50 border border-purple-200 px-2.5 py-0.5 text-xs font-semibold text-purple-700">
                <Sparkles className="h-3 w-3" />
                Drafted with Claude
              </span>
            )}
            <span className="inline-flex items-center gap-1 text-xs text-slate-500">
              <Clock className="h-3.5 w-3.5" />
              Est. {sop.estimated_minutes} min
            </span>
            <span className="inline-flex items-center gap-1 text-xs text-slate-500">
              <ListChecks className="h-3.5 w-3.5" />
              {totalSteps} steps
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
            {sop.title}
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">{sop.description}</p>

          {/* Progress Bar */}
          <div className="pt-2 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-slate-700">
                Checklist Progress: {completedCount} of {totalSteps} steps
              </span>
              <span className="text-[#4F46E5]">{progressPct}%</span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#4F46E5] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Runner Name */}
          <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-100">
            <div className="flex items-center gap-2">
              <label htmlFor="runner" className="text-xs font-medium text-slate-500">
                Executed by:
              </label>
              <input
                id="runner"
                type="text"
                disabled={isRunCompleted}
                value={runnerName}
                onChange={(e) => setRunnerName(e.target.value)}
                className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#4F46E5] disabled:bg-slate-50"
              />
            </div>
            <span className="text-xs text-slate-500">
              Total completions: <strong>{sop.completed_runs_count}</strong>
            </span>
          </div>
        </div>

        {/* Completed Confirmation Banner */}
        {isRunCompleted && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="h-6 w-6 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-base font-bold text-emerald-900">Procedure Completed</h2>
                <p className="text-sm text-emerald-800 mt-0.5">
                  Recorded for <strong>{run.runner_name}</strong> on{' '}
                  {run.completed_at ? new Date(run.completed_at).toLocaleString() : 'just now'}.
                  Dashboard completion statistics have been updated.
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleStartNewRun()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-emerald-300 px-3.5 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Start New Run
            </button>
          </div>
        )}

        {/* Interactive Checklist */}
        <div className="space-y-3">
          {sop.steps.map((step) => {
            const checked = Boolean(completions[step.id]);
            return (
              <label
                key={step.id}
                className={`block rounded-xl border p-5 transition-all cursor-pointer ${
                  checked
                    ? 'bg-indigo-50/40 border-indigo-200'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                } ${isRunCompleted ? 'cursor-default' : ''}`}
              >
                <div className="flex items-start gap-3.5">
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={isRunCompleted}
                    onChange={() => void handleToggleStep(step.id)}
                    className="mt-1 h-5 w-5 rounded border-slate-300 text-[#4F46E5] focus:ring-[#4F46E5] cursor-pointer"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[#4F46E5]">
                        STEP {step.step_order}
                      </span>
                    </div>
                    <div
                      className={`text-base font-semibold mt-0.5 ${
                        checked ? 'line-through text-slate-500' : 'text-[#0F172A]'
                      }`}
                    >
                      {step.title}
                    </div>
                    <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                      {step.instructions}
                    </p>
                  </div>
                </div>
              </label>
            );
          })}
        </div>

        {/* Mark as Completed Footer */}
        {!isRunCompleted && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
            <div>
              <h3 className="text-sm font-semibold text-[#0F172A]">
                Ready to finish this procedure?
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {completedCount === totalSteps
                  ? 'All checklist steps are checked off.'
                  : `${totalSteps - completedCount} step(s) remaining — you can still record completion when ready.`}
              </p>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleCompleteProcedure()}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#4F46E5] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60 cursor-pointer shrink-0"
            >
              <CheckCircle2 className="h-4 w-4" />
              {busy ? 'Saving...' : 'Mark as Completed'}
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
