import {
  CheckCircle2,
  Clock,
  History,
  ListChecks,
  Printer,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import type { ProcedureRun, ProcedureRunHistoryItem } from '../types';

export interface RunnableSop {
  id: string;
  title: string;
  description: string;
  category: string;
  estimated_minutes: number;
  creation_source: string;
  completed_runs_count: number;
  steps: { id: string; step_order: number; title: string; instructions: string }[];
}

export function ProcedureRunner({
  sop,
  run,
  completions,
  runnerName,
  onRunnerNameChange,
  onToggleStep,
  onCompleteRun,
  onStartNewRun,
  recentRuns,
  busy,
  error,
}: {
  sop: RunnableSop;
  run: ProcedureRun | null;
  completions: Record<string, boolean>;
  runnerName: string;
  onRunnerNameChange: (name: string) => void;
  onToggleStep: (stepId: string) => void;
  onCompleteRun: () => void;
  onStartNewRun: () => void;
  recentRuns: ProcedureRunHistoryItem[];
  busy: boolean;
  error: string | null;
}) {
  const totalSteps = sop.steps.length;
  const completedCount = sop.steps.filter((s) => completions[s.id]).length;
  const progressPct = totalSteps > 0 ? Math.round((completedCount / totalSteps) * 100) : 0;
  const isRunCompleted = run?.status === 'completed';

  return (
    <div className="space-y-6">
      {error && (
        <div className="print:hidden rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Header Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-2xs space-y-4">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center rounded-full bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 text-xs font-semibold text-[#4F46E5]">
              {sop.category}
            </span>
            {sop.creation_source === 'claude_mcp' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                <Sparkles className="h-3 w-3" />
                Created by Claude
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

          <button
            type="button"
            onClick={() => window.print()}
            className="print:hidden inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5 text-[#4F46E5]" />
            Print / Save as PDF
          </button>
        </div>

        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
          {sop.title}
        </h1>
        <p className="text-sm sm:text-base text-slate-600 leading-relaxed">{sop.description}</p>

        {/* Progress Bar */}
        <div className="pt-2 space-y-2 print:hidden">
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

        {/* Runner Name & Count */}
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
              onChange={(e) => onRunnerNameChange(e.target.value)}
              className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#4F46E5] disabled:bg-slate-50"
            />
          </div>
          <span className="text-xs text-slate-500">
            Total completed runs: <strong>{sop.completed_runs_count}</strong>
          </span>
        </div>
      </div>

      {/* Completed Confirmation Banner */}
      {isRunCompleted && run && (
        <div className="print:hidden rounded-2xl bg-emerald-50 border border-emerald-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="h-6 w-6 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-base font-bold text-emerald-900">Procedure Completed</h2>
              <p className="text-sm text-emerald-800 mt-0.5">
                Recorded for <strong>{run.runner_name}</strong> on{' '}
                {run.completed_at ? new Date(run.completed_at).toLocaleString() : 'just now'}.
                Completion count and run history have been updated.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onStartNewRun}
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
              className={`print-break-inside-avoid block rounded-xl border p-5 transition-all cursor-pointer ${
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
                  onChange={() => onToggleStep(step.id)}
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

      {/* Complete Run Footer */}
      {!isRunCompleted && (
        <div className="print:hidden bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
          <div>
            <h3 className="text-sm font-semibold text-[#0F172A]">
              Ready to finish this procedure?
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {completedCount === totalSteps
                ? 'All checklist steps are checked off.'
                : `${totalSteps - completedCount} step(s) remaining — you can still complete the run when ready.`}
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onCompleteRun}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#4F46E5] px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60 cursor-pointer shrink-0"
          >
            <CheckCircle2 className="h-4 w-4" />
            {busy ? 'Saving...' : 'Complete Run'}
          </button>
        </div>
      )}

      {/* Run History */}
      <div className="print:hidden bg-white border border-slate-200 rounded-2xl p-6 shadow-2xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-[#4F46E5]" />
            <h3 className="text-sm font-semibold text-[#0F172A]">Run History</h3>
          </div>
          <span className="text-xs text-slate-500">
            {recentRuns.length} recorded run{recentRuns.length === 1 ? '' : 's'}
          </span>
        </div>

        {recentRuns.length === 0 ? (
          <p className="text-xs text-slate-500">
            No completed runs yet. Tick off steps above and click Complete Run to record the first execution.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {recentRuns.map((item) => (
              <div
                key={item.id}
                className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs"
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      item.status === 'completed' ? 'bg-emerald-500' : 'bg-amber-400'
                    }`}
                  />
                  <span className="font-semibold text-[#0F172A]">{item.runner_name}</span>
                  <span className="text-slate-500">
                    ({item.completed_steps}/{item.total_steps} steps)
                  </span>
                </div>
                <div className="text-slate-500">
                  {item.status === 'completed' && item.completed_at
                    ? `Completed ${new Date(item.completed_at).toLocaleString()}`
                    : `Started ${new Date(item.started_at).toLocaleString()}`}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
