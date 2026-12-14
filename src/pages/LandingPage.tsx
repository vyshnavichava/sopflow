import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Check,
  CheckCircle2,
  ChevronDown,
  Edit3,
  Globe,
  Layers,
  Lock,
  MessageSquare,
  PlugZap,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../components/AuthContext';
import { Logo } from '../components/Logo';

const FAQS = [
  {
    q: 'How does Claude connect to SOPFlow?',
    a: 'SOPFlow exposes a genuine remote Model Context Protocol (MCP) server at /mcp using Streamable HTTP transport and OAuth 2.1. You add the URL in Claude under Settings → Connectors, sign in once, and Claude can immediately create, list, inspect, and update SOPs.',
  },
  {
    q: 'Does SOPFlow use any AI API keys or charge for LLM tokens?',
    a: 'No. SOPFlow contains zero AI inference APIs and zero AI API keys. Claude handles all drafting inside your existing Claude conversation and writes structured procedures directly into SOPFlow via MCP.',
  },
  {
    q: 'Can public checklist links be edited by external visitors?',
    a: 'No. Published SOPs use unguessable share tokens (/p/:shareToken) that render a read-only interactive checklist. Visitors can check off steps and mark a procedure run as completed, while draft SOPs and editing controls remain protected behind workspace authentication.',
  },
  {
    q: 'Are the pricing tiers active for billing?',
    a: 'The pricing plans shown on this page are illustrative product tiers designed for startups, HR teams, and small businesses. Payment processing is intentionally omitted in this MVP.',
  },
];

export function LandingPage() {
  const { workspace, loginDemo } = useAuth();
  const navigate = useNavigate();
  const [demoLoading, setDemoLoading] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handleExploreDemo = async () => {
    if (workspace) {
      navigate('/dashboard');
      return;
    }
    setDemoLoading(true);
    try {
      await loginDemo();
      navigate('/dashboard');
    } catch {
      navigate('/login');
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      {/* Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/">
            <Logo />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#how-it-works" className="hover:text-[#0F172A] transition-colors">
              How It Works
            </a>
            <a href="#features" className="hover:text-[#0F172A] transition-colors">
              Features
            </a>
            <a href="#pricing" className="hover:text-[#0F172A] transition-colors">
              Pricing
            </a>
            <a href="#faq" className="hover:text-[#0F172A] transition-colors">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link
              to={workspace ? '/dashboard' : '/login'}
              className="rounded-lg px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
            >
              {workspace ? 'Dashboard' : 'Sign In'}
            </Link>
            <button
              type="button"
              onClick={() => void handleExploreDemo()}
              disabled={demoLoading}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#4F46E5] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors cursor-pointer"
            >
              Get Started
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="pt-16 pb-20 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <div className="max-w-3xl mx-auto text-center space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 border border-indigo-200 px-3.5 py-1.5 text-xs font-semibold text-[#4F46E5]">
              <Sparkles className="h-3.5 w-3.5" />
              Create with Claude. Execute with SOPFlow.
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-[#0F172A] leading-[1.1]">
              Turn conversations into operational workflows.
            </h1>

            <p className="text-lg sm:text-xl text-slate-600 leading-relaxed max-w-2xl mx-auto">
              Create business procedures with Claude, manage them in SOPFlow, and help your team
              execute with confidence.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => void handleExploreDemo()}
                disabled={demoLoading}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#4F46E5] px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 hover:bg-indigo-700 transition-all cursor-pointer"
              >
                Get Started
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => void handleExploreDemo()}
                disabled={demoLoading}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-[#0F172A] shadow-2xs hover:bg-slate-50 transition-all cursor-pointer"
              >
                <PlugZap className="h-4 w-4 text-[#4F46E5]" />
                {demoLoading ? 'Opening Demo...' : 'Explore Demo'}
              </button>
            </div>
          </div>

          {/* Product Dashboard Preview */}
          <div className="mt-14 rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-900/5 overflow-hidden">
            <div className="border-b border-slate-200 bg-slate-50 px-5 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                <span className="ml-2 text-xs font-medium text-slate-500">
                  SOPFlow Workspace &mdash; Live Preview
                </span>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 text-[11px] font-semibold text-[#4F46E5]">
                <PlugZap className="h-3 w-3" />
                MCP Connected
              </span>
            </div>

            <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 bg-[#F8FAFC]/60">
              <div className="lg:col-span-7 space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  <div className="bg-white border border-slate-200 rounded-xl p-4">
                    <div className="text-xs text-slate-500">Published SOPs</div>
                    <div className="text-2xl font-bold text-[#0F172A] mt-1">12</div>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-4">
                    <div className="text-xs text-slate-500">Claude MCP Drafts</div>
                    <div className="text-2xl font-bold text-[#4F46E5] mt-1">5</div>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-4">
                    <div className="text-xs text-slate-500">Completed Runs</div>
                    <div className="text-2xl font-bold text-emerald-600 mt-1">38</div>
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                        Published
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 text-xs font-semibold text-[#4F46E5]">
                        <Sparkles className="h-3 w-3" />
                        Created by Claude
                      </span>
                    </div>
                    <span className="text-xs text-slate-400 font-mono">HR &middot; 25 min</span>
                  </div>
                  <h3 className="text-base font-bold text-[#0F172A]">
                    Startup Employee Onboarding Checklist
                  </h3>
                  <div className="space-y-2 pt-1">
                    {[
                      { label: 'Verify identity, offer letter, and tax documents', done: true },
                      { label: 'Provision Google Workspace, Slack, and 2FA', done: true },
                      { label: 'Complete security training & assign Day-1 buddy', done: false },
                    ].map((item) => (
                      <div
                        key={item.label}
                        className="flex items-center gap-2.5 rounded-lg border border-slate-100 bg-[#F8FAFC] px-3 py-2 text-xs"
                      >
                        <CheckCircle2
                          className={`h-4 w-4 shrink-0 ${
                            item.done ? 'text-[#4F46E5]' : 'text-slate-300'
                          }`}
                        />
                        <span className={item.done ? 'line-through text-slate-400' : 'text-slate-700'}>
                          {item.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#4F46E5]">
                    <MessageSquare className="h-4 w-4" />
                    Claude &rarr; SOPFlow MCP Workflow
                  </div>
                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs text-slate-700 leading-relaxed">
                    &ldquo;Create an employee onboarding SOP for a software startup with seven
                    checklist steps and save it to SOPFlow as a draft.&rdquo;
                  </div>
                  <div className="rounded-lg bg-indigo-50/70 border border-indigo-200 p-3 text-xs font-mono text-indigo-900">
                    MCP Tool: create_sop
                    <br />
                    Status: saved as draft (claude_mcp)
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleExploreDemo()}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0F172A] px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Open Live Demo Workspace
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20 bg-white border-y border-slate-200 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-bold uppercase tracking-wider text-[#4F46E5]">
              How It Works
            </span>
            <h2 className="text-3xl font-bold tracking-tight text-[#0F172A] mt-2">
              From conversation to consistent team execution
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                step: '01',
                icon: MessageSquare,
                title: 'Ask Claude to create a procedure.',
                desc: 'Connect Claude to SOPFlow via MCP and describe the workflow in plain English. Claude structures the title, timing, and checklist steps directly into your workspace.',
              },
              {
                step: '02',
                icon: Edit3,
                title: 'Review and edit it in SOPFlow.',
                desc: 'Open the draft in the SOPFlow editor to refine instructions, reorder steps, adjust durations, and verify compliance before sharing.',
              },
              {
                step: '03',
                icon: Globe,
                title: 'Publish and track execution.',
                desc: 'Generate an unguessable public link for your team. Every checked box and completed run persists in your database and updates workspace analytics.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-7 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <div className="h-10 w-10 rounded-xl bg-[#4F46E5] text-white flex items-center justify-center">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="text-sm font-bold text-slate-400 font-mono">{item.step}</span>
                  </div>
                  <h3 className="text-lg font-bold text-[#0F172A]">{item.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-bold uppercase tracking-wider text-[#4F46E5]">
              Capabilities
            </span>
            <h2 className="text-3xl font-bold tracking-tight text-[#0F172A] mt-2">
              Built for startups, HR, and operations teams
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                icon: PlugZap,
                title: 'Genuine Remote MCP Server',
                desc: 'Standards-compliant Streamable HTTP endpoint at /mcp with OAuth 2.1, PKCE, and Dynamic Client Registration.',
              },
              {
                icon: Layers,
                title: 'Structured Checklist Editor',
                desc: 'Edit titles, descriptions, categories, estimated durations, and reorder step-by-step instructions effortlessly.',
              },
              {
                icon: Globe,
                title: 'Shareable Execution Pages',
                desc: 'Publish any SOP to a clean /p/:shareToken URL with interactive checkboxes and a live completion progress bar.',
              },
              {
                icon: BarChart3,
                title: 'Real-Time Completion Tracking',
                desc: 'Every run and step completion is stored persistently and reflected immediately in dashboard statistics.',
              },
              {
                icon: ShieldCheck,
                title: 'Zero Embedded AI Keys',
                desc: 'SOPFlow stores and executes procedures without running AI inference APIs—your Claude subscription powers creation.',
              },
              {
                icon: Lock,
                title: 'Protected Workspace Controls',
                desc: 'Draft procedures and editing tools require workspace authentication; public links never expose master edit access.',
              },
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xs space-y-3"
                >
                  <div className="h-10 w-10 rounded-xl bg-indigo-50 text-[#4F46E5] flex items-center justify-center">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-bold text-[#0F172A]">{feat.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{feat.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Pricing (Illustrative) */}
      <section id="pricing" className="py-20 bg-white border-y border-slate-200 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-bold uppercase tracking-wider text-[#4F46E5]">
              Illustrative Pricing
            </span>
            <h2 className="text-3xl font-bold tracking-tight text-[#0F172A] mt-2">
              Simple, transparent plans
            </h2>
            <p className="text-sm text-slate-500 mt-2">
              Proposed pricing tiers for evaluation purposes (no payment processing is active).
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                name: 'Free',
                price: '₹0',
                desc: 'For individuals and early-stage founders testing Claude MCP workflows.',
                features: [
                  'Up to 10 SOPs',
                  'Claude MCP connector',
                  'Shareable execution links',
                  'Basic completion tracking',
                ],
                featured: false,
              },
              {
                name: 'Pro',
                price: '₹999',
                desc: 'For growing startups, HR managers, and operations teams.',
                features: [
                  'Unlimited SOPs & steps',
                  'Claude MCP full tool suite',
                  'Persistent run history & stats',
                  'Category & source filtering',
                ],
                featured: true,
              },
              {
                name: 'Business',
                price: '₹2,499',
                desc: 'For multi-team organizations standardizing cross-department playbooks.',
                features: [
                  'Multiple department workspaces',
                  'Priority support & onboarding',
                  'Audit-ready completion logs',
                  'Custom OAuth configuration',
                ],
                featured: false,
              },
            ].map((plan) => (
              <div
                key={plan.name}
                className={`rounded-2xl p-7 flex flex-col justify-between ${
                  plan.featured
                    ? 'bg-white border-2 border-[#4F46E5] shadow-lg shadow-indigo-500/10'
                    : 'bg-[#F8FAFC] border border-slate-200'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-[#0F172A]">{plan.name}</h3>
                    {plan.featured && (
                      <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-[#4F46E5]">
                        Recommended
                      </span>
                    )}
                  </div>
                  <div className="mt-4 flex items-baseline gap-1">
                    <span className="text-4xl font-extrabold text-[#0F172A]">{plan.price}</span>
                    <span className="text-sm text-slate-500">/month</span>
                  </div>
                  <p className="text-sm text-slate-600 mt-3">{plan.desc}</p>

                  <ul className="mt-6 space-y-2.5">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-center gap-2 text-sm text-slate-700">
                        <Check className="h-4 w-4 text-[#4F46E5] shrink-0" />
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => void handleExploreDemo()}
                  className={`mt-8 w-full rounded-xl py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                    plan.featured
                      ? 'bg-[#4F46E5] text-white hover:bg-indigo-700'
                      : 'bg-white border border-slate-300 text-[#0F172A] hover:bg-slate-50'
                  }`}
                >
                  Try in Demo Workspace
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-20 px-4 sm:px-6">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-[#4F46E5]">FAQ</span>
            <h2 className="text-3xl font-bold tracking-tight text-[#0F172A] mt-2">
              Frequently asked questions
            </h2>
          </div>

          <div className="space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 font-semibold text-sm text-[#0F172A] hover:bg-slate-50 cursor-pointer"
                  >
                    {item.q}
                    <ChevronDown
                      className={`h-4 w-4 text-slate-500 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-10 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <Logo size="sm" />
            <span className="text-sm text-slate-500">
              Create with Claude. Execute with SOPFlow.
            </span>
          </div>
          <div className="flex items-center gap-6 text-sm text-slate-600">
            <Link to="/login" className="hover:text-[#4F46E5]">
              Sign In
            </Link>
            <button
              type="button"
              onClick={() => void handleExploreDemo()}
              className="hover:text-[#4F46E5] cursor-pointer"
            >
              Demo Dashboard
            </button>
            <Link to="/dashboard/connect" className="hover:text-[#4F46E5]">
              Connect Claude
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
