import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CheckCircle2,
  Copy,
  ExternalLink,
  Globe,
  History,
  Play,
  Plus,
  Save,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { api } from '../api';
import { DashboardLayout } from '../components/DashboardLayout';
import { SourceBadge, StatusBadge } from '../components/Logo';
import type { ProcedureRunHistoryItem, Sop } from '../types';

const PRESET_CATEGORIES = [
  'HR',
  'Operations',
  'Finance',
  'IT & Security',
  'Customer Support',
  'Engineering',
  'General',
];

interface DraftStep {
  title: string;
  instructions: string;
}

export function SopEditorPage() {
  const { id } = useParams<{ id: string }>();
  const isNew = !id || id === 'new';
  const navigate = useNavigate();

  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [sop, setSop] = useState<Sop | null>(null);
  const [runs, setRuns] = useState<ProcedureRunHistoryItem[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Operations');
  const [estimatedMinutes, setEstimatedMinutes] = useState(15);
  const [steps, setSteps] = useState<DraftStep[]>([
    { title: '', instructions: '' },
  ]);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  useEffect(() => {
    if (isNew) {
      setLoading(false);
      setSop(null);
      setTitle('');
      setDescription('');
      setCategory('Operations');
      setEstimatedMinutes(15);
      setSteps([{ title: '', instructions: '' }]);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    Promise.all([api.getSop(id), api.getSopRuns(id)])
      .then(([{ sop: fetched }, { runs: fetchedRuns }]) => {
        if (cancelled) return;
        setSop(fetched);
        setRuns(fetchedRuns);
        setTitle(fetched.title);
        setDescription(fetched.description);
        setCategory(fetched.category);
        setEstimatedMinutes(fetched.estimated_minutes);
        setSteps(
          fetched.steps.length > 0
            ? fetched.steps.map((s) => ({ title: s.title, instructions: s.instructions }))
            : [{ title: '', instructions: '' }]
        );
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load SOP');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id, isNew]);

  const addStep = () => {
    setSteps((prev) => [...prev, { title: '', instructions: '' }]);
  };

  const removeStep = (idx: number) => {
    if (steps.length <= 1) return;
    setSteps((prev) => prev.filter((_, i) => i !== idx));
  };

  const moveStep = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= steps.length) return;
    setSteps((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const updateStepField = (idx: number, field: keyof DraftStep, value: string) => {
    setSteps((prev) => prev.map((s, i) => (i === idx ? { ...s, [field]: value } : s)));
  };

  const handleSave = async (e?: React.FormEvent, publishAfterSave?: boolean) => {
    e?.preventDefault();
    setError(null);
    const cleanSteps = steps.map((s) => ({
      title: s.title.trim(),
      instructions: s.instructions.trim(),
    }));
    if (cleanSteps.some((s) => !s.title || !s.instructions)) {
      setError('Every checklist step needs both a title and instructions.');
      return;
    }

    setSaving(true);
    try {
      if (isNew) {
        const { sop: created } = await api.createSop({
          title: title.trim(),
          description: description.trim(),
          category: category.trim(),
          estimated_minutes: Number(estimatedMinutes),
          steps: cleanSteps,
        });
        if (publishAfterSave) {
          const { sop: published } = await api.publishSop(created.id);
          setSop(published);
          showToast('SOP created and published!');
          navigate(`/dashboard/sops/${published.id}`, { replace: true });
        } else {
          showToast('SOP created!');
          navigate(`/dashboard/sops/${created.id}`, { replace: true });
        }
      } else if (sop) {
        const { sop: updated } = await api.updateSop(sop.id, {
          title: title.trim(),
          description: description.trim(),
          category: category.trim(),
          estimated_minutes: Number(estimatedMinutes),
          status: publishAfterSave ? 'published' : sop.status,
          steps: cleanSteps,
        });
        setSop(updated);
        showToast(publishAfterSave ? 'Saved and published!' : 'Changes saved');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async () => {
    if (!sop) return;
    setSaving(true);
    try {
      const { sop: updated } =
        sop.status === 'published' ? await api.unpublishSop(sop.id) : await api.publishSop(sop.id);
      setSop(updated);
      showToast(updated.status === 'published' ? 'SOP published!' : 'Moved to draft');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Status update failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!sop) return;
    if (!window.confirm(`Delete "${sop.title}" permanently?`)) return;
    setSaving(true);
    try {
      await api.deleteSop(sop.id);
      navigate('/dashboard/sops');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
      setSaving(false);
    }
  };

  const copyShareUrl = async () => {
    if (!sop?.share_token) return;
    const url = `${window.location.origin}/p/${sop.share_token}`;
    await navigator.clipboard.writeText(url);
    showToast('Share link copied to clipboard');
  };

  return (
    <DashboardLayout
      title={isNew ? 'Create New SOP' : sop?.title || 'Edit Procedure'}
      subtitle={
        isNew
          ? 'Build a structured procedure with ordered checklist steps.'
          : 'Refine steps, update metadata, and publish for execution.'
      }
      actions={
        <div className="flex items-center gap-2 flex-wrap">
          <Link
            to="/dashboard/sops"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            All SOPs
          </Link>
          {!isNew && sop && (
            <>
              <Link
                to={`/dashboard/sops/${sop.id}/run`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-sm font-semibold text-[#4F46E5] hover:bg-indigo-100"
              >
                <Play className="h-4 w-4" />
                Run SOP
              </Link>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleTogglePublish()}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold cursor-pointer ${
                  sop.status === 'published'
                    ? 'border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                    : 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                }`}
              >
                <Globe className="h-4 w-4" />
                {sop.status === 'published' ? 'Unpublish' : 'Publish SOP'}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleDelete()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-2 text-sm font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </button>
            </>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#4F46E5] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      }
    >
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-[#0F172A] text-white px-4 py-3 text-sm font-medium shadow-lg flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          {toast}
        </div>
      )}

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
          Loading SOP...
        </div>
      ) : !isNew && !sop ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center max-w-md mx-auto space-y-3">
          <div className="h-11 w-11 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <h2 className="text-lg font-bold text-[#0F172A]">SOP Not Found</h2>
          <p className="text-sm text-slate-600">{error || 'The requested SOP could not be loaded.'}</p>
          <Link
            to="/dashboard/sops"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#4F46E5] px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Back to All SOPs
          </Link>
        </div>
      ) : (
        <form onSubmit={(e) => void handleSave(e)} className="space-y-6">
          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          {/* Metadata Banner for Existing SOP */}
          {!isNew && sop && (
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-2.5 flex-wrap text-xs text-slate-500">
                <StatusBadge status={sop.status} />
                <SourceBadge source={sop.creation_source} />
                <span className="font-mono bg-slate-100 px-2 py-0.5 rounded text-slate-700">
                  ID: {sop.id}
                </span>
                <span>Created {new Date(sop.created_at).toLocaleString()}</span>
                <span>&middot;</span>
                <span>Updated {new Date(sop.updated_at).toLocaleString()}</span>
              </div>

              {sop.status === 'published' && sop.share_token && (
                <div className="flex items-center gap-2">
                  <code className="text-xs bg-emerald-50 border border-emerald-200 text-emerald-800 px-2.5 py-1.5 rounded-lg truncate max-w-[260px]">
                    {`${window.location.origin}/p/${sop.share_token}`}
                  </code>
                  <button
                    type="button"
                    onClick={() => void copyShareUrl()}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copy
                  </button>
                  <a
                    href={`/p/${sop.share_token}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    View Live
                  </a>
                </div>
              )}
            </div>
          )}

          {/* Core Details Card */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-2xs space-y-4">
            <h2 className="text-base font-semibold text-[#0F172A]">Procedure Details</h2>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5" htmlFor="sop-title">
                Title
              </label>
              <input
                id="sop-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Employee Onboarding"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5" htmlFor="sop-desc">
                Description
              </label>
              <textarea
                id="sop-desc"
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Explain the purpose, scope, and who executes this SOP..."
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5" htmlFor="sop-cat">
                  Category
                </label>
                <div className="flex gap-2">
                  <select
                    id="sop-cat"
                    value={PRESET_CATEGORIES.includes(category) ? category : '__custom__'}
                    onChange={(e) => {
                      if (e.target.value !== '__custom__') setCategory(e.target.value);
                    }}
                    className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
                  >
                    {PRESET_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                    {!PRESET_CATEGORIES.includes(category) && (
                      <option value="__custom__">{category}</option>
                    )}
                  </select>
                  <input
                    type="text"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="Custom category"
                    className="w-40 rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5" htmlFor="sop-mins">
                  Estimated Completion Time (minutes)
                </label>
                <input
                  id="sop-mins"
                  type="number"
                  min={1}
                  max={1440}
                  required
                  value={estimatedMinutes}
                  onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
                />
              </div>
            </div>
          </div>

          {/* Checklist Steps Editor */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-[#0F172A]">
                  Ordered Checklist Steps ({steps.length})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Add, edit, remove, or reorder the steps team members will check off.
                </p>
              </div>
              <button
                type="button"
                onClick={addStep}
                className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-[#4F46E5] hover:bg-indigo-100 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Step
              </button>
            </div>

            <div className="space-y-3">
              {steps.map((step, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                      <span className="h-6 w-6 rounded-full bg-[#4F46E5] text-white flex items-center justify-center text-xs font-bold">
                        {idx + 1}
                      </span>
                      Step {idx + 1}
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveStep(idx, -1)}
                        className="p-1.5 rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                        title="Move up"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === steps.length - 1}
                        onClick={() => moveStep(idx, 1)}
                        className="p-1.5 rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                        title="Move down"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={steps.length <= 1}
                        onClick={() => removeStep(idx)}
                        className="p-1.5 rounded-md border border-slate-200 bg-white text-rose-600 hover:bg-rose-50 disabled:opacity-40 cursor-pointer"
                        title="Remove step"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <input
                    type="text"
                    required
                    value={step.title}
                    onChange={(e) => updateStepField(idx, 'title', e.target.value)}
                    placeholder={`Step ${idx + 1} title (e.g., Verify tax and identity documents)`}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
                  />

                  <textarea
                    rows={2}
                    required
                    value={step.instructions}
                    onChange={(e) => updateStepField(idx, 'instructions', e.target.value)}
                    placeholder="Detailed execution instructions for this step..."
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
                  />
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={addStep}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Add Another Step
              </button>

              <div className="flex items-center gap-2.5">
                {(!sop || sop.status === 'draft') && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleSave(undefined, true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                  >
                    <Globe className="h-4 w-4" />
                    Save &amp; Publish
                  </button>
                )}
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#4F46E5] px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
                >
                  <Save className="h-4 w-4" />
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </div>
          </div>

          {/* Stored Run History */}
          {!isNew && sop && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-2xs space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <History className="h-4 w-4 text-[#4F46E5]" />
                  <h2 className="text-base font-semibold text-[#0F172A]">
                    Execution Run History ({sop.completed_runs_count} completed)
                  </h2>
                </div>
                <Link
                  to={`/dashboard/sops/${sop.id}/run`}
                  className="text-xs font-semibold text-[#4F46E5] hover:underline"
                >
                  Open Run Mode &rarr;
                </Link>
              </div>
              {runs.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No runs recorded for this SOP yet. Click Run SOP or share the public link to start tracking completions.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {runs.map((r) => (
                    <div
                      key={r.id}
                      className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`h-2 w-2 rounded-full ${
                            r.status === 'completed' ? 'bg-emerald-500' : 'bg-amber-400'
                          }`}
                        />
                        <span className="font-semibold text-[#0F172A]">{r.runner_name}</span>
                        <span className="text-slate-500">
                          &middot; {r.status === 'completed' ? 'Completed' : 'In progress'} ({r.completed_steps}/
                          {r.total_steps} steps)
                        </span>
                      </div>
                      <span className="text-slate-500">
                        {r.completed_at
                          ? new Date(r.completed_at).toLocaleString()
                          : new Date(r.started_at).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </form>
      )}
    </DashboardLayout>
  );
}
