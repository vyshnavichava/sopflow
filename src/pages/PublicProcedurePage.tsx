import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { RefreshCw, ShieldAlert } from 'lucide-react';
import { api } from '../api';
import { Logo } from '../components/Logo';
import { ProcedureRunner, type RunnableSop } from '../components/ProcedureRunner';
import type { ProcedureRun, ProcedureRunHistoryItem } from '../types';

export function PublicProcedurePage() {
  const { shareToken } = useParams<{ shareToken: string }>();
  const [sop, setSop] = useState<RunnableSop | null>(null);
  const [run, setRun] = useState<ProcedureRun | null>(null);
  const [completions, setCompletions] = useState<Record<string, boolean>>({});
  const [recentRuns, setRecentRuns] = useState<ProcedureRunHistoryItem[]>([]);
  const [runnerName, setRunnerName] = useState('Team Member');
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const storageKey = `sopflow_run_${shareToken}`;

  const loadPublic = useCallback(async (isCancelled: () => boolean) => {
    if (!shareToken) return;
    setLoading(true);
    setNotFound(false);
    setLoadError(null);
    setActionError(null);
    try {
      const { sop: publicSop, recent_runs } = await api.getPublicSop(shareToken);
      if (isCancelled()) return;
      setSop(publicSop);
      setRecentRuns(recent_runs || []);

      const savedRunId = localStorage.getItem(storageKey) || undefined;
      const runRes = await api.startOrResumeRun(shareToken, 'Team Member', savedRunId);
      if (isCancelled()) return;
      setRun(runRes.run);
      setRunnerName(runRes.run.runner_name || 'Team Member');
      setCompletions(runRes.completions);
      localStorage.setItem(storageKey, runRes.run.id);
    } catch (err) {
      if (isCancelled()) return;
      const msg = err instanceof Error ? err.message : 'Failed to load procedure';
      if (msg.toLowerCase().includes('not found')) {
        setNotFound(true);
      } else {
        setLoadError(msg);
      }
    } finally {
      if (!isCancelled()) setLoading(false);
    }
  }, [shareToken, storageKey]);

  useEffect(() => {
    let cancelled = false;
    void loadPublic(() => cancelled);
    return () => {
      cancelled = true;
    };
  }, [loadPublic]);

  const handleToggleStep = async (stepId: string) => {
    if (!shareToken || !run || run.status === 'completed') return;
    setActionError(null);
    const nextVal = !completions[stepId];
    setCompletions((prev) => ({ ...prev, [stepId]: nextVal }));
    try {
      const res = await api.toggleStepCompletion(shareToken, run.id, stepId, nextVal);
      setRun(res.run);
      setCompletions(res.completions);
    } catch (err) {
      setCompletions((prev) => ({ ...prev, [stepId]: !nextVal }));
      setActionError(err instanceof Error ? err.message : 'Could not save step progress');
    }
  };

  const handleCompleteProcedure = async () => {
    if (!shareToken || !run) return;
    setBusy(true);
    setActionError(null);
    try {
      const res = await api.completeRun(shareToken, run.id, runnerName);
      setRun(res.run);
      setCompletions(res.completions);
      const { sop: refreshed, recent_runs } = await api.getPublicSop(shareToken);
      setSop(refreshed);
      setRecentRuns(recent_runs || []);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to complete run');
    } finally {
      setBusy(false);
    }
  };

  const handleStartNewRun = async () => {
    if (!shareToken) return;
    setBusy(true);
    setActionError(null);
    try {
      const res = await api.startOrResumeRun(shareToken, runnerName);
      setRun(res.run);
      setCompletions(res.completions);
      localStorage.setItem(storageKey, res.run.id);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to start new run');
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

  if (loadError) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-6 text-center">
        <div className="bg-white border border-rose-200 rounded-2xl p-8 max-w-md w-full shadow-sm space-y-4">
          <div className="h-12 w-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold text-[#0F172A]">Unable to Load Procedure</h1>
          <p className="text-sm text-slate-600">{loadError}</p>
          <button
            type="button"
            onClick={() => void loadPublic(() => false)}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#4F46E5] px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer"
          >
            <RefreshCw className="h-4 w-4" />
            Retry
          </button>
        </div>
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

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-16">
      <header className="print:hidden bg-white border-b border-slate-200 px-4 sm:px-8 py-4">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-4">
          <Link to="/">
            <Logo size="sm" />
          </Link>
          <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
            Read-Only Execution View
          </span>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 pt-8">
        <ProcedureRunner
          sop={sop}
          run={run}
          completions={completions}
          runnerName={runnerName}
          onRunnerNameChange={setRunnerName}
          onToggleStep={(stepId) => void handleToggleStep(stepId)}
          onCompleteRun={() => void handleCompleteProcedure()}
          onStartNewRun={() => void handleStartNewRun()}
          recentRuns={recentRuns}
          busy={busy}
          error={actionError}
        />
      </main>
    </div>
  );
}
