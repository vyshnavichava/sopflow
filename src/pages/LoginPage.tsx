import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, KeyRound, Lock, Sparkles } from 'lucide-react';
import { Logo } from '../components/Logo';
import { DEMO_EMAIL, DEMO_PASSWORD, useAuth } from '../components/AuthContext';

export function LoginPage() {
  const { workspace, login, loginDemo } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState(DEMO_EMAIL);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (workspace) {
      navigate('/dashboard', { replace: true });
    }
  }, [workspace, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await loginDemo();
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo sign in failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center px-4 py-12">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center mb-6">
          <Link to="/">
            <Logo size="lg" />
          </Link>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-8">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-[#0F172A]">Sign in to SOPFlow</h1>
            <p className="text-sm text-slate-500 mt-1">
              Access your workspace to manage SOPs, connect Claude, and track checklists.
            </p>
          </div>

          {error && (
            <div className="mb-4 rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-sm text-rose-700">
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={submitting}
            onClick={handleDemoLogin}
            className="w-full mb-5 flex items-center justify-center gap-2 rounded-lg bg-[#4F46E5] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60 transition-colors cursor-pointer"
          >
            <Sparkles className="h-4 w-4" />
            1-Click Demo Workspace Login
            <ArrowRight className="h-4 w-4" />
          </button>

          <div className="relative mb-5">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white px-2.5 text-slate-400 font-medium">Or sign in manually</span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5" htmlFor="email">
                Workspace Email
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5]"
                placeholder="demo@sopflow.app"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5" htmlFor="password">
                Password
              </label>
              <input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:border-[#4F46E5]"
                placeholder="Enter password"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-[#0F172A] hover:bg-slate-50 disabled:opacity-60 transition-colors cursor-pointer"
            >
              <Lock className="h-4 w-4 text-slate-500" />
              {submitting ? 'Signing in...' : 'Sign in with Credentials'}
            </button>
          </form>

          <div className="mt-6 rounded-xl bg-slate-50 border border-slate-200 p-4 text-xs text-slate-600 space-y-1">
            <div className="flex items-center gap-1.5 font-semibold text-[#0F172A]">
              <KeyRound className="h-3.5 w-3.5 text-[#4F46E5]" />
              Evaluation Workspace Credentials
            </div>
            <p>
              Email: <code className="bg-white px-1.5 py-0.5 rounded border border-slate-200">{DEMO_EMAIL}</code>
            </p>
            <p>
              Password: <code className="bg-white px-1.5 py-0.5 rounded border border-slate-200">{DEMO_PASSWORD}</code>
            </p>
          </div>
        </div>

        <p className="text-center text-xs text-slate-500 mt-5">
          <Link to="/" className="hover:text-[#4F46E5] transition-colors">
            &larr; Back to SOPFlow homepage
          </Link>
        </p>
      </div>
    </div>
  );
}
