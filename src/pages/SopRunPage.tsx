import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Edit3, RefreshCw, ShieldAlert } from 'lucide-react';
import { api } from '../api';
import { useAuth } from '../components/AuthContext';
import { DashboardLayout } from '../components/DashboardLayout';
import { ProcedureRunner } from '../components/ProcedureRunner';
import type { ProcedureRun, ProcedureRunHistoryItem, Sop } from '../types';

export function SopRunPage() {
  const { id } = useParams<{ id: string }>();
  const { workspace } = useAuth();
  const [sop, setSop] = useState<Sop | null>(null);
  const [run, setRun] = useState<ProcedureRun | null>(null);
  const [completions, setCompletions] = useState<Record<string, boolean>>({});
  const [recentRuns, setRecentRuns] = useState<ProcedureRunHistoryItem[]>([]);
  const [runnerName, setRunnerName] = useState(workspace?.email || 'Team Member');
  const [loading, setLoading] = useState(true);
  const [reloadTick, setReloadTick] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const storageKey = `sopflow_ws_run_${id}`;

  useEffect(() => {
    if (!id) return;
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const [{ sop: fetchedSop }, { runs }] = await Promise.all([
          api.getSop(id!),
          api.getSopRuns(id!),
        ]);
        if (cancelled) return;
        setSop(fetchedSop);
        setRecentRuns(runs);

        const savedRunId = localStorage.getItem(storageKey) || undefined;
        const runRes = await api.startOrResumeWorkspaceRun(
          id!,
          workspace?.email || 'Team Member',
          savedRunId
        );
        if (cancelled) return;
        setRun(runRes.run);
        setRunnerName(runRes.run.runner_name || workspace?.email || 'Team Member');
        setCompletions(runRes.completions);
        localStorage.setItem(storageKey, runRes.run.id);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load procedure');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [id, storageKey, workspace?.email, reloadTick]);

  const handleToggleStep = async (stepId: string) => {
    if (!id || !run || run.status === 'completed') return;
    setActionError(null);
    const nextVal = !completions[stepId];
    setCompletions((prev) => ({ ...prev, [stepId]: nextVal }));
    try {
      const res = await api.toggleWorkspaceStepCompletion(id, run.id, stepId, nextVal);
      setRun(res.run);
      setCompletions(res.completions);
    } catch (err) {
      setCompletions((prev) => ({ ...prev, [stepId]: !nextVal }));
      setActionError(err instanceof Error ? err.message : 'Failed to update checklist step');
    }
  };

  const handleCompleteRun = async () => {
    if (!id || !run) return;
    setBusy(true);
    setActionError(null);
    try {
      const res = await api.completeWorkspaceRun(id, run.id, runnerName);
      setRun(res.run);
      setCompletions(res.completions);
      const [{ sop: refreshed }, { runs }] = await Promise.all([
        api.getSop(id),
        api.getSopRuns(id),
      ]);
      setSop(refreshed);
      setRecentRuns(runs);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to complete run');
    } finally {
      setBusy(false);
    }
  };

  const handleStartNewRun = async () => {
    if (!id) return;
    setBusy(true);
    setActionError(null);
    try {
      const res = await api.startOrResumeWorkspaceRun(id, runnerName);
      setRun(res.run);
      setCompletions(res.completions);
      localStorage.setItem(storageKey, res.run.id);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to start new run');
    } finally {
      setBusy(false);
    }
  };

  return (
    <DashboardLayout
      title={sop ? `Run: ${sop.title}` : 'Run Procedure'}
      subtitle="Step-by-step workspace checklist execution and run history."
      actions={
        <div className="flex items-center gap-2">
          <Link
            to="/dashboard/sops"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            All SOPs
          </Link>
          {sop && (
            <Link
              to={`/dashboard/sops/${sop.id}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Edit3 className="h-4 w-4" />
              Edit SOP
            </Link>
          )}
        </div>
      }
    >
      {loading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
          Loading checklist runner...
        </div>
      ) : error || !sop ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center max-w-md mx-auto space-y-3">
          <div className="h-11 w-11 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <h2 className="text-lg font-bold text-[#0F172A]">Unable to Load Procedure</h2>
          <p className="text-sm text-slate-600">{error || 'Unable to load this SOP.'}</p>
          <div className="flex items-center justify-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={() => setReloadTick((t) => t + 1)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#4F46E5] px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" />
              Retry
            </button>
            <Link
              to="/dashboard/sops"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Back to All SOPs
            </Link>
          </div>
        </div>
      ) : (
        <ProcedureRunner
          sop={sop}
          run={run}
          completions={completions}
          runnerName={runnerName}
          onRunnerNameChange={setRunnerName}
          onToggleStep={(stepId) => void handleToggleStep(stepId)}
          onCompleteRun={() => void handleCompleteRun()}
          onStartNewRun={() => void handleStartNewRun()}
          recentRuns={recentRuns}
          busy={busy}
          error={actionError}
        />
      )}
    </DashboardLayout>
  );
}
