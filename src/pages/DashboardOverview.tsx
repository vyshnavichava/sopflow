import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  Copy,
  Edit3,
  ExternalLink,
  FileCheck2,
  FileText,
  Globe,
  Layers,
  Play,
  PlugZap,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { api } from '../api';
import { DashboardLayout } from '../components/DashboardLayout';
import { SourceBadge, StatusBadge } from '../components/Logo';
import type { DashboardStats, Sop } from '../types';

export function DashboardOverview({
  mode = 'overview',
}: {
  mode?: 'overview' | 'all' | 'published';
}) {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [sops, setSops] = useState<Sop[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'claude_mcp' | 'manual' | 'sample'>('all');
  const [toast, setToast] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setLoadError(null);
    try {
      const [statsRes, sopsRes] = await Promise.all([
        api.getStats(),
        api.listSops(mode === 'published' ? { status: 'published' } : undefined),
      ]);
      setStats(statsRes.stats);
      setSops(sopsRes.sops);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load SOPs';
      setLoadError(message);
      showToast(message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [mode]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const sop of sops) set.add(sop.category);
    return ['all', ...Array.from(set).sort()];
  }, [sops]);

  const filteredSops = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sops.filter((sop) => {
      if (categoryFilter !== 'all' && sop.category !== categoryFilter) return false;
      if (sourceFilter !== 'all' && sop.creation_source !== sourceFilter) return false;
      if (
        q &&
        !sop.title.toLowerCase().includes(q) &&
        !sop.description.toLowerCase().includes(q) &&
        !sop.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [sops, search, categoryFilter, sourceFilter]);

  const handlePublishToggle = async (sop: Sop) => {
    setBusyId(sop.id);
    try {
      if (sop.status === 'published') {
        await api.unpublishSop(sop.id);
        showToast(`"${sop.title}" moved back to Draft`);
      } else {
        await api.publishSop(sop.id);
        showToast(`"${sop.title}" published! Share link ready.`);
      }
      await loadData(true);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (sop: Sop) => {
    if (!window.confirm(`Delete "${sop.title}"? This action cannot be undone.`)) return;
    setBusyId(sop.id);
    try {
      await api.deleteSop(sop.id);
      showToast(`Deleted "${sop.title}"`);
      await loadData(true);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleCopyShareLink = async (sop: Sop) => {
    if (!sop.share_token) return;
    const url = `${window.location.origin}/p/${sop.share_token}`;
    await navigator.clipboard.writeText(url);
    showToast('Share link copied to clipboard');
  };

  const pageMeta = {
    overview: {
      title: 'Workspace Overview',
      subtitle: 'Monitor your procedures, Claude MCP creations, and team checklist completions.',
    },
    all: {
      title: 'All Standard Operating Procedures',
      subtitle: 'Search, edit, publish, and manage every SOP in your workspace.',
    },
    published: {
      title: 'Published Procedures',
      subtitle: 'Live shareable checklists ready for your team to execute.',
    },
  }[mode];

  return (
    <DashboardLayout
      title={pageMeta.title}
      subtitle={pageMeta.subtitle}
      actions={
        <>
          <button
            type="button"
            onClick={() => void loadData(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <Link
            to="/dashboard/connect"
            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-sm font-semibold text-[#4F46E5] hover:bg-indigo-100 transition-colors"
          >
            <PlugZap className="h-4 w-4" />
            Connect Claude
          </Link>
          <Link
            to="/dashboard/sops/new"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#4F46E5] px-3.5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Create SOP
          </Link>
        </>
      }
    >
      {toast && (
        <div className="fixed bottom-5 right-5 left-5 sm:left-auto z-50 rounded-xl bg-[#0F172A] text-white px-4 py-3 text-sm font-medium shadow-lg flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span className="truncate">{toast}</span>
        </div>
      )}

      {/* Real DB Stats Cards */}
      {mode === 'overview' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-500">Total SOPs</span>
              <div className="h-8 w-8 rounded-lg bg-indigo-50 text-[#4F46E5] flex items-center justify-center">
                <Layers className="h-4 w-4" />
              </div>
            </div>
            <p className="text-3xl font-bold text-[#0F172A] mt-2">
              {stats ? stats.total_sops : '—'}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {stats?.mcp_created_sops ?? 0} created via Claude MCP
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-500">Draft SOPs</span>
              <div className="h-8 w-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                <FileText className="h-4 w-4" />
              </div>
            </div>
            <p className="text-3xl font-bold text-[#0F172A] mt-2">
              {stats ? stats.draft_sops : '—'}
            </p>
            <p className="text-xs text-slate-500 mt-1">Ready for review &amp; editing</p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-500">Published SOPs</span>
              <div className="h-8 w-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <Globe className="h-4 w-4" />
              </div>
            </div>
            <p className="text-3xl font-bold text-[#0F172A] mt-2">
              {stats ? stats.published_sops : '—'}
            </p>
            <p className="text-xs text-slate-500 mt-1">Live shareable execution links</p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-500">Completed Procedures</span>
              <div className="h-8 w-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center">
                <FileCheck2 className="h-4 w-4" />
              </div>
            </div>
            <p className="text-3xl font-bold text-[#0F172A] mt-2">
              {stats ? stats.completed_procedures : '—'}
            </p>
            <p className="text-xs text-slate-500 mt-1">Verified public checklist runs</p>
          </div>
        </div>
      )}

      {/* Search & Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 mb-5 shadow-2xs space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search procedures by title, description, or category..."
              className="w-full rounded-lg border border-slate-200 pl-10 pr-4 py-2 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5]"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <select
              aria-label="Filter by source"
              value={sourceFilter}
              onChange={(e) =>
                setSourceFilter(e.target.value as 'all' | 'claude_mcp' | 'manual' | 'sample')
              }
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
            >
              <option value="all">All Sources</option>
              <option value="claude_mcp">Created by Claude</option>
              <option value="manual">Created Manually</option>
              <option value="sample">Sample Demo</option>
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-medium text-slate-500 mr-1">Categories:</span>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-[#4F46E5] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat === 'all' ? 'All Categories' : cat}
            </button>
          ))}
        </div>
      </div>

      {/* SOP List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
            {mode === 'overview' ? 'Recent Procedures' : `Procedures (${filteredSops.length})`}
          </h2>
          {stats && stats.mcp_created_sops > 0 && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4F46E5]">
              <Sparkles className="h-3.5 w-3.5" />
              {stats.mcp_created_sops} procedure{stats.mcp_created_sops === 1 ? '' : 's'} synced from Claude MCP
            </span>
          )}
        </div>

        {loading ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
            Loading procedures from database...
          </div>
        ) : loadError ? (
          <div className="bg-white border border-rose-200 rounded-xl p-8 text-center space-y-3">
            <p className="text-base font-semibold text-rose-800">Unable to load procedures</p>
            <p className="text-sm text-rose-600">{loadError}</p>
            <button
              type="button"
              onClick={() => void loadData()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#4F46E5] px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" />
              Retry
            </button>
          </div>
        ) : filteredSops.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
            <p className="text-base font-semibold text-[#0F172A]">No procedures match your filters</p>
            <p className="text-sm text-slate-500 mt-1 mb-4">
              Create an SOP manually or connect Claude via MCP to generate one from a conversation.
            </p>
            <div className="flex items-center justify-center gap-3">
              <Link
                to="/dashboard/sops/new"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#4F46E5] px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                <Plus className="h-4 w-4" />
                Create SOP
              </Link>
              <Link
                to="/dashboard/connect"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <PlugZap className="h-4 w-4 text-[#4F46E5]" />
                Connect Claude
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {filteredSops.map((sop) => {
              const isBusy = busyId === sop.id;
              return (
                <div
                  key={sop.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs hover:border-slate-300 transition-all"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap mb-1.5">
                        <StatusBadge status={sop.status} />
                        <SourceBadge source={sop.creation_source} />
                        <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                          {sop.category}
                        </span>
                        <span className="text-xs text-slate-400 font-mono">{sop.id}</span>
                      </div>

                      <Link
                        to={`/dashboard/sops/${sop.id}`}
                        className="text-lg font-semibold text-[#0F172A] hover:text-[#4F46E5] transition-colors block truncate"
                      >
                        {sop.title}
                      </Link>
                      <p className="text-sm text-slate-600 mt-1 line-clamp-2">{sop.description}</p>

                      <div className="flex items-center gap-4 mt-3 text-xs text-slate-500 flex-wrap">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {sop.estimated_minutes} min
                        </span>
                        <span>{sop.step_count} steps</span>
                        <span>{sop.completed_runs_count} completed runs</span>
                        <span>Updated {new Date(sop.updated_at).toLocaleDateString()}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap shrink-0">
                      <button
                        type="button"
                        onClick={() => navigate(`/dashboard/sops/${sop.id}/run`)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-[#4F46E5] hover:bg-indigo-100 transition-colors cursor-pointer"
                      >
                        <Play className="h-3.5 w-3.5" />
                        Run
                      </button>

                      <button
                        type="button"
                        onClick={() => navigate(`/dashboard/sops/${sop.id}`)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Edit
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handlePublishToggle(sop)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                          sop.status === 'published'
                            ? 'border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                            : 'bg-[#4F46E5] text-white hover:bg-indigo-700'
                        }`}
                      >
                        <Globe className="h-3.5 w-3.5" />
                        {sop.status === 'published' ? 'Unpublish' : 'Publish'}
                      </button>

                      {sop.status === 'published' && sop.share_token && (
                        <>
                          <button
                            type="button"
                            onClick={() => void handleCopyShareLink(sop)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 transition-colors cursor-pointer"
                          >
                            <Copy className="h-3.5 w-3.5" />
                            Copy Share Link
                          </button>
                          <a
                            href={`/p/${sop.share_token}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
                            title="Open public procedure checklist"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            Open
                          </a>
                        </>
                      )}

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleDelete(sop)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 hover:border-rose-200 transition-colors cursor-pointer disabled:opacity-50"
                        title="Delete SOP"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
