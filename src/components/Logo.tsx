import { Sparkles, User, Layers } from 'lucide-react';
import type { CreationSource, SopStatus } from '../types';

export function Logo({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const iconDim = size === 'sm' ? 'h-7 w-7' : size === 'lg' ? 'h-10 w-10' : 'h-8 w-8';
  const textClass =
    size === 'sm' ? 'text-base' : size === 'lg' ? 'text-xl' : 'text-lg';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${iconDim} rounded-lg bg-[#4F46E5] text-white flex items-center justify-center shadow-sm shadow-indigo-500/20`}
      >
        <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none" stroke="currentColor" strokeWidth="2.4">
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 7h14M5 12h9m-9 5h5" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M15.5 16.5l2 2 3.5-3.5" />
        </svg>
      </div>
      <span className={`${textClass} font-bold tracking-tight text-[#0F172A]`}>
        SOP<span className="text-[#4F46E5]">Flow</span>
      </span>
    </div>
  );
}

export function SourceBadge({ source }: { source: CreationSource }) {
  if (source === 'claude_mcp') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
        <Sparkles className="h-3 w-3" />
        Created by Claude
      </span>
    );
  }
  if (source === 'sample') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-xs font-medium text-slate-600">
        <Layers className="h-3 w-3" />
        Sample Demo
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 border border-sky-200 px-2.5 py-0.5 text-xs font-medium text-sky-700">
      <User className="h-3 w-3" />
      Manual
    </span>
  );
}

export function StatusBadge({ status }: { status: SopStatus }) {
  if (status === 'published') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        Published
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
      <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
      Draft
    </span>
  );
}
