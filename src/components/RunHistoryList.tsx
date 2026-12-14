import { Clock, History } from 'lucide-react';
import type { ProcedureRunHistoryItem } from '../types';

export function formatRunDuration(startedAt: string, completedAt: string | null): string {
  if (!completedAt) return 'In progress';
  const ms = Math.max(0, new Date(completedAt).getTime() - new Date(startedAt).getTime());
  const totalSec = Math.round(ms / 1000);
  if (totalSec < 60) return `${totalSec}s`;
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  if (mins < 60) return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return `${hrs}h ${remMins}m`;
}

export function RunHistoryList({
  runs,
  title = 'Run History',
  emptyText = 'No runs recorded yet. Complete all checklist steps to record the first run.',
}: {
  runs: ProcedureRunHistoryItem[];
  title?: string;
  emptyText?: string;
}) {
  return (
    <div className="print:hidden bg-white border border-slate-200 rounded-2xl p-6 shadow-2xs space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-[#4F46E5]" />
          <h3 className="text-sm font-semibold text-[#0F172A]">{title}</h3>
        </div>
        <span className="text-xs text-slate-500">
          {runs.length} recorded run{runs.length === 1 ? '' : 's'}
        </span>
      </div>

      {runs.length === 0 ? (
        <p className="text-xs text-slate-500">{emptyText}</p>
      ) : (
        <div className="divide-y divide-slate-100">
          {runs.map((item) => (
            <div
              key={item.id}
              className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-xs"
            >
              <div className="flex items-center gap-2 flex-wrap min-w-0">
                <span
                  className={`h-2 w-2 rounded-full shrink-0 ${
                    item.status === 'completed' ? 'bg-emerald-500' : 'bg-amber-400'
                  }`}
                />
                <span className="font-semibold text-[#0F172A] truncate">{item.runner_name}</span>
                <span className="text-slate-500">
                  ({item.completed_steps}/{item.total_steps} steps)
                </span>
              </div>
              <div className="flex items-center gap-3 text-slate-500 shrink-0 flex-wrap">
                <span className="inline-flex items-center gap-1 font-medium text-slate-600">
                  <Clock className="h-3 w-3" />
                  {formatRunDuration(item.started_at, item.completed_at)}
                </span>
                <span>
                  {item.status === 'completed' && item.completed_at
                    ? new Date(item.completed_at).toLocaleString()
                    : `Started ${new Date(item.started_at).toLocaleString()}`}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
