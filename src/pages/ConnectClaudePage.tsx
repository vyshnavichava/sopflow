import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  KeyRound,
  PlugZap,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Terminal,
  Wrench,
} from 'lucide-react';
import { api } from '../api';
import { DEMO_EMAIL, DEMO_PASSWORD } from '../components/AuthContext';
import { DashboardLayout } from '../components/DashboardLayout';

const EXAMPLE_PROMPT =
  'Create an employee onboarding SOP for a software startup with seven checklist steps covering document verification, account setup, security training, team introduction and first-week goals. Save it to SOPFlow as a draft.';

const MCP_TOOLS = [
  {
    name: 'create_sop',
    description:
      'Validates input, saves a new draft SOP and ordered checklist steps to the persistent database with creation_source = claude_mcp, and returns the SOP ID and editing URL.',
    params: 'title, description, category, estimated_minutes, steps[{ title, instructions }]',
  },
  {
    name: 'list_sops',
    description: 'Lists existing SOPs in your workspace with IDs, titles, categories, and statuses.',
    params: 'status? ("all" | "draft" | "published"), category?',
  },
  {
    name: 'get_sop',
    description: 'Retrieves a specific SOP and all of its ordered checklist steps by ID.',
    params: 'sop_id',
  },
  {
    name: 'update_sop',
    description: 'Updates an existing SOP’s metadata or checklist steps in the persistent database.',
    params: 'sop_id, title?, description?, category?, estimated_minutes?, steps?',
  },
  {
    name: 'publish_sop',
    description:
      'Makes an SOP publicly accessible by generating a shareable /p/<token> URL that anyone with the link can view and run without logging in (Claude confirms before calling).',
    params: 'sop_id',
  },
  {
    name: 'unpublish_sop',
    description:
      'Reverts a published SOP back to draft status, immediately disabling its public /p/<token> share link.',
    params: 'sop_id',
  },
];

export function ConnectClaudePage() {
  const mcpUrl = `${window.location.origin}/mcp`;
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [bearerToken, setBearerToken] = useState<string | null>(null);
  const [tokenError, setTokenError] = useState<string | null>(null);
  const [generatingToken, setGeneratingToken] = useState(false);
  const [endpointStatus, setEndpointStatus] = useState<'checking' | 'ready' | 'error'>('checking');
  const [endpointError, setEndpointError] = useState<string | null>(null);

  const checkEndpoint = useCallback(async () => {
    setEndpointStatus('checking');
    setEndpointError(null);
    try {
      const res = await fetch('/.well-known/oauth-protected-resource');
      if (!res.ok) throw new Error(`Metadata check returned HTTP ${res.status}`);
      setEndpointStatus('ready');
    } catch (err) {
      setEndpointStatus('error');
      setEndpointError(err instanceof Error ? err.message : 'Unable to reach MCP metadata endpoint');
    }
  }, []);

  useEffect(() => {
    void checkEndpoint();
  }, [checkEndpoint]);

  const copyText = async (key: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedField(key);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleGenerateToken = async () => {
    setGeneratingToken(true);
    setTokenError(null);
    try {
      const res = await api.generateMcpToken();
      setBearerToken(res.access_token);
    } catch (err) {
      setTokenError(err instanceof Error ? err.message : 'Failed to generate Bearer token');
    } finally {
      setGeneratingToken(false);
    }
  };

  const cliCommand = `claude mcp add --transport http sopflow ${mcpUrl}`;

  return (
    <DashboardLayout
      title="Connect Claude via Remote MCP"
      subtitle="Link Claude Web, Claude Desktop, or Claude Code directly to your SOPFlow workspace."
    >
      <div className="space-y-6">
        {/* Live MCP Endpoint Card */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-2xs">
          <div className="flex items-start justify-between gap-4 flex-wrap mb-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-indigo-50 text-[#4F46E5] flex items-center justify-center">
                <PlugZap className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-[#0F172A]">
                  Remote MCP Server Endpoint (Streamable HTTP)
                </h2>
                <p className="text-xs text-slate-500">
                  Protected with OAuth 2.1 (PKCE + Dynamic Client Registration) per official MCP specification.
                </p>
              </div>
            </div>
            {endpointStatus === 'checking' ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-600">
                <RefreshCw className="h-3 w-3 animate-spin" />
                Checking Endpoint...
              </span>
            ) : endpointStatus === 'error' ? (
              <button
                type="button"
                onClick={() => void checkEndpoint()}
                className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 border border-rose-200 px-3 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
              >
                <RefreshCw className="h-3 w-3" />
                Endpoint Unreachable &middot; Retry
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Active Endpoint
              </span>
            )}
          </div>

          {endpointError && (
            <div className="mb-3 rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-700 flex items-center justify-between gap-2">
              <span>{endpointError}</span>
              <button
                type="button"
                onClick={() => void checkEndpoint()}
                className="font-semibold underline shrink-0 cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="flex-1 rounded-lg bg-[#F8FAFC] border border-slate-200 px-3.5 sm:px-4 py-2.5 font-mono text-xs sm:text-sm text-[#0F172A] break-all">
              {mcpUrl}
            </div>
            <button
              type="button"
              onClick={() => void copyText('mcp_url', mcpUrl)}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#4F46E5] px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors shrink-0 cursor-pointer"
            >
              {copiedField === 'mcp_url' ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copiedField === 'mcp_url' ? 'Copied!' : 'Copy MCP URL'}
            </button>
          </div>
        </div>

        {/* Official Claude Custom Connector Instructions */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-2xs space-y-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[#4F46E5]" />
              <h2 className="text-base font-semibold text-[#0F172A]">
                Connect in Claude Web / Claude Desktop
              </h2>
            </div>

            <ol className="space-y-3 text-sm text-slate-700">
              <li className="flex gap-3">
                <span className="h-6 w-6 rounded-full bg-indigo-50 text-[#4F46E5] font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                  1
                </span>
                <div>
                  Open Claude and go to <strong>Settings &rarr; Connectors</strong> (or{' '}
                  <strong>Customize &rarr; Connectors</strong>).
                </div>
              </li>
              <li className="flex gap-3">
                <span className="h-6 w-6 rounded-full bg-indigo-50 text-[#4F46E5] font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                  2
                </span>
                <div>
                  Click <strong>Add custom connector</strong>, enter <code>SOPFlow</code> as the
                  name, and paste the MCP endpoint URL above.
                </div>
              </li>
              <li className="flex gap-3">
                <span className="h-6 w-6 rounded-full bg-indigo-50 text-[#4F46E5] font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                  3
                </span>
                <div>
                  Leave OAuth Client ID/Secret blank (SOPFlow supports automatic OAuth Dynamic Client
                  Registration), click <strong>Add</strong>, then click <strong>Connect</strong>.
                </div>
              </li>
              <li className="flex gap-3">
                <span className="h-6 w-6 rounded-full bg-indigo-50 text-[#4F46E5] font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                  4
                </span>
                <div>
                  When prompted on the SOPFlow OAuth screen, sign in with:
                  <div className="mt-1.5 rounded-lg bg-slate-50 border border-slate-200 p-2.5 text-xs space-y-0.5">
                    <div>
                      Email: <code>{DEMO_EMAIL}</code>
                    </div>
                    <div>
                      Password: <code>{DEMO_PASSWORD}</code>
                    </div>
                  </div>
                </div>
              </li>
            </ol>
          </div>

          {/* Example Claude Prompt */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-2xs flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-[#4F46E5]" />
                <h2 className="text-base font-semibold text-[#0F172A]">Example Claude Prompt</h2>
              </div>
              <p className="text-sm text-slate-600">
                Once connected, start a new Claude chat and paste this prompt. Claude will invoke{' '}
                <code>create_sop</code> and save a draft directly to your dashboard:
              </p>
              <blockquote className="rounded-xl bg-indigo-50/60 border border-indigo-200 p-4 text-sm text-[#0F172A] leading-relaxed">
                &ldquo;{EXAMPLE_PROMPT}&rdquo;
              </blockquote>
            </div>

            <button
              type="button"
              onClick={() => void copyText('prompt', EXAMPLE_PROMPT)}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-[#4F46E5] hover:bg-indigo-100 transition-colors cursor-pointer"
            >
              {copiedField === 'prompt' ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copiedField === 'prompt' ? 'Prompt Copied!' : 'Copy Example Prompt'}
            </button>
          </div>
        </div>

        {/* Available MCP Tools */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-2xs">
          <div className="flex items-center gap-2 mb-4">
            <Wrench className="h-5 w-5 text-[#4F46E5]" />
            <h2 className="text-base font-semibold text-[#0F172A]">Available MCP Tools</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {MCP_TOOLS.length === 0 ? (
              <p className="text-sm text-slate-500">No MCP tools configured.</p>
            ) : (
              MCP_TOOLS.map((tool) => (
                <div
                  key={tool.name}
                  className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-1.5 min-w-0"
                >
                  <div className="font-mono text-sm font-bold text-[#4F46E5]">{tool.name}</div>
                  <p className="text-xs text-slate-600 leading-relaxed">{tool.description}</p>
                  <div className="pt-1 text-[11px] font-mono text-slate-500 break-words">
                    Params: {tool.params}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* MCP Inspector & Claude Code CLI Testing */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-2xs space-y-4">
          <div className="flex items-center gap-2">
            <Terminal className="h-5 w-5 text-[#4F46E5]" />
            <h2 className="text-base font-semibold text-[#0F172A]">
              Claude Code CLI &amp; MCP Inspector Verification
            </h2>
          </div>
          <p className="text-sm text-slate-600">
            You can also connect via Claude Code CLI or verify tool discovery and execution using
            MCP Inspector (either via OAuth 2.1 or by generating a 30-day workspace Bearer token below).
          </p>

          <div className="flex flex-col sm:flex-row gap-2">
            <code className="flex-1 rounded-lg bg-slate-900 text-slate-100 px-4 py-2.5 text-xs font-mono overflow-x-auto">
              {cliCommand}
            </code>
            <button
              type="button"
              onClick={() => void copyText('cli', cliCommand)}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer shrink-0"
            >
              {copiedField === 'cli' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              Copy CLI
            </button>
          </div>

          <div className="pt-2 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-slate-600">
              Need a direct Bearer token for MCP Inspector or curl? Generate one scoped to your workspace.
            </div>
            <button
              type="button"
              disabled={generatingToken}
              onClick={() => void handleGenerateToken()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 cursor-pointer shrink-0"
            >
              <KeyRound className="h-3.5 w-3.5 text-[#4F46E5]" />
              {generatingToken ? 'Generating...' : 'Generate Bearer Token'}
            </button>
          </div>

          {tokenError && (
            <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700 flex items-center justify-between gap-2">
              <span>{tokenError}</span>
              <button
                type="button"
                onClick={() => void handleGenerateToken()}
                className="font-semibold underline shrink-0 cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          {bearerToken && (
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 flex items-center justify-between gap-3">
              <code className="text-xs font-mono text-slate-700 break-all">{bearerToken}</code>
              <button
                type="button"
                onClick={() => void copyText('token', bearerToken)}
                className="inline-flex items-center gap-1 rounded-md bg-white border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 shrink-0 cursor-pointer"
              >
                {copiedField === 'token' ? 'Copied' : 'Copy'}
              </button>
            </div>
          )}
        </div>

        {/* Troubleshooting */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-2xs space-y-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-amber-600" />
            <h2 className="text-base font-semibold text-[#0F172A]">Troubleshooting</h2>
          </div>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-600">
            <li>
              <strong>Connector requires HTTPS:</strong> Claude Web requires a publicly reachable{' '}
              <code>https://</code> URL (not <code>localhost</code>). Use the deployed production URL.
            </li>
            <li>
              <strong>401 Unauthorized on direct curl:</strong> Intentional — <code>/mcp</code> blocks
              unauthenticated requests and returns OAuth discovery metadata in{' '}
              <code>WWW-Authenticate</code>.
            </li>
            <li>
              <strong>Created SOP not visible yet:</strong> Click <strong>Refresh</strong> on Overview
              or All SOPs. Claude-created procedures appear as <strong>Draft</strong> with a{' '}
              <strong>Claude MCP</strong> badge.
            </li>
          </ul>
        </div>
      </div>
    </DashboardLayout>
  );
}
