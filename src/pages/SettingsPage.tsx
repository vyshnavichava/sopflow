import { Building2, KeyRound, TrendingUp } from 'lucide-react';
import { DEMO_EMAIL, DEMO_PASSWORD, useAuth } from '../components/AuthContext';
import { DashboardLayout } from '../components/DashboardLayout';

export function SettingsPage() {
  const { workspace } = useAuth();

  return (
    <DashboardLayout
      title="Workspace Settings"
      subtitle="Evaluation workspace details, security model, and illustrative unit economics."
    >
      <div className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-2xs space-y-4">
          <div className="flex items-center gap-2.5">
            <Building2 className="h-5 w-5 text-[#4F46E5]" />
            <h2 className="text-base font-semibold text-[#0F172A]">Workspace Profile</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            <div className="rounded-lg bg-[#F8FAFC] border border-slate-200 p-4">
              <div className="text-xs font-medium text-slate-500">Workspace Name</div>
              <div className="font-semibold text-[#0F172A] mt-1">{workspace?.name}</div>
            </div>
            <div className="rounded-lg bg-[#F8FAFC] border border-slate-200 p-4">
              <div className="text-xs font-medium text-slate-500">Workspace ID</div>
              <div className="font-mono text-xs font-semibold text-[#0F172A] mt-1.5">
                {workspace?.id}
              </div>
            </div>
            <div className="rounded-lg bg-[#F8FAFC] border border-slate-200 p-4">
              <div className="text-xs font-medium text-slate-500">Account Email</div>
              <div className="font-semibold text-[#0F172A] mt-1">{workspace?.email}</div>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-2xs space-y-3">
          <div className="flex items-center gap-2.5">
            <KeyRound className="h-5 w-5 text-[#4F46E5]" />
            <h2 className="text-base font-semibold text-[#0F172A]">
              Security &amp; Zero-AI-Key Architecture
            </h2>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            SOPFlow contains zero AI inference APIs or LLM API keys. Claude performs all content
            generation natively in the user&rsquo;s Claude account and sends structured procedures to
            SOPFlow through the authenticated OAuth 2.1 MCP server at <code>/mcp</code>.
          </p>
          <div className="rounded-lg bg-slate-50 border border-slate-200 p-3.5 text-xs text-slate-600">
            <strong>Evaluator Credentials:</strong> Email <code>{DEMO_EMAIL}</code> &middot; Password{' '}
            <code>{DEMO_PASSWORD}</code>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2.5">
              <TrendingUp className="h-5 w-5 text-[#4F46E5]" />
              <h2 className="text-base font-semibold text-[#0F172A]">
                Business Model &amp; Illustrative Unit Economics
              </h2>
            </div>
            <span className="text-xs font-medium bg-amber-50 border border-amber-200 text-amber-800 px-2.5 py-0.5 rounded-full">
              Proposed Assumptions (Non-Historical)
            </span>
          </div>

          <p className="text-sm text-slate-600">
            Target customers: Startups, HR managers, operations teams, and small businesses.
            Full business breakdown is available in <code>BUSINESS.md</code>.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
            <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-4">
              <div className="text-xs text-slate-500">Pro Plan Revenue</div>
              <div className="text-xl font-bold text-[#0F172A] mt-1">₹999/mo</div>
              <div className="text-xs text-slate-500 mt-0.5">Per customer assumption</div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-4">
              <div className="text-xs text-slate-500">Infra Allocation</div>
              <div className="text-xl font-bold text-[#0F172A] mt-1">₹75/mo</div>
              <div className="text-xs text-slate-500 mt-0.5">Estimated hosting/DB share</div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-4">
              <div className="text-xs text-slate-500">AI Inference Cost</div>
              <div className="text-xl font-bold text-emerald-600 mt-1">₹0</div>
              <div className="text-xs text-slate-500 mt-0.5">BYO Claude via MCP</div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-4">
              <div className="text-xs text-slate-500">Infra Contribution</div>
              <div className="text-xl font-bold text-[#4F46E5] mt-1">₹924/mo</div>
              <div className="text-xs text-slate-500 mt-0.5">Excludes other OpEx</div>
            </div>
          </div>

          <div className="text-xs text-slate-500">
            Proposed growth targets (not existing achievements): 100 initial customers via LinkedIn,
            startup/HR communities, free SOP templates, and referrals &rarr; 300 paying customers
            (Year 1) &rarr; 3,000 paying customers (Year 3).
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
