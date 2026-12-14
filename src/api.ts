import type {
  DashboardStats,
  ProcedureRun,
  ProcedureRunHistoryItem,
  Sop,
  WorkspaceInfo,
} from './types';

const TOKEN_KEY = 'sopflow_token';

export function getStoredToken(): string | null {
  return sessionStorage.getItem(TOKEN_KEY) || localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(path, {
    ...init,
    headers,
    credentials: 'include',
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      (data as { error?: string; details?: string[] }).details?.join(', ') ||
      (data as { error?: string }).error ||
      `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data as T;
}

export const api = {
  login(email: string, password: string) {
    return request<{ workspace: WorkspaceInfo; token: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },
  logout() {
    return request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
  },
  me() {
    return request<{ workspace: WorkspaceInfo }>('/api/auth/me');
  },
  generateMcpToken() {
    return request<{ access_token: string; token_type: string; expires_in: number }>(
      '/api/auth/mcp-token',
      { method: 'POST' }
    );
  },
  getStats() {
    return request<{ stats: DashboardStats }>('/api/stats');
  },
  listSops(params?: { status?: string; category?: string; search?: string }) {
    const qs = new URLSearchParams();
    if (params?.status && params.status !== 'all') qs.set('status', params.status);
    if (params?.category && params.category !== 'all') qs.set('category', params.category);
    if (params?.search) qs.set('search', params.search);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<{ sops: Sop[] }>(`/api/sops${suffix}`);
  },
  getSop(id: string) {
    return request<{ sop: Sop }>(`/api/sops/${encodeURIComponent(id)}`);
  },
  createSop(payload: {
    title: string;
    description: string;
    category: string;
    estimated_minutes: number;
    steps: { title: string; instructions: string }[];
  }) {
    return request<{ sop: Sop }>('/api/sops', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  updateSop(
    id: string,
    payload: {
      title?: string;
      description?: string;
      category?: string;
      estimated_minutes?: number;
      status?: 'draft' | 'published';
      steps?: { title: string; instructions: string }[];
    }
  ) {
    return request<{ sop: Sop }>(`/api/sops/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },
  publishSop(id: string) {
    return request<{ sop: Sop }>(`/api/sops/${encodeURIComponent(id)}/publish`, {
      method: 'POST',
    });
  },
  unpublishSop(id: string) {
    return request<{ sop: Sop }>(`/api/sops/${encodeURIComponent(id)}/unpublish`, {
      method: 'POST',
    });
  },
  deleteSop(id: string) {
    return request<{ ok: boolean }>(`/api/sops/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },
  // Workspace Run Mode endpoints
  getSopRuns(id: string) {
    return request<{ runs: ProcedureRunHistoryItem[] }>(
      `/api/sops/${encodeURIComponent(id)}/runs`
    );
  },
  startOrResumeWorkspaceRun(id: string, runnerName: string, runId?: string) {
    return request<{ run: ProcedureRun; completions: Record<string, boolean> }>(
      `/api/sops/${encodeURIComponent(id)}/runs`,
      {
        method: 'POST',
        body: JSON.stringify({ runner_name: runnerName, run_id: runId }),
      }
    );
  },
  toggleWorkspaceStepCompletion(id: string, runId: string, stepId: string, completed: boolean) {
    return request<{ run: ProcedureRun; completions: Record<string, boolean> }>(
      `/api/sops/${encodeURIComponent(id)}/runs/${encodeURIComponent(runId)}/steps/${encodeURIComponent(stepId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ completed }),
      }
    );
  },
  completeWorkspaceRun(id: string, runId: string, runnerName?: string) {
    return request<{ run: ProcedureRun; completions: Record<string, boolean> }>(
      `/api/sops/${encodeURIComponent(id)}/runs/${encodeURIComponent(runId)}/complete`,
      {
        method: 'POST',
        body: JSON.stringify({ runner_name: runnerName }),
      }
    );
  },
  // Public procedure endpoints
  getPublicSop(shareToken: string) {
    return request<{
      sop: {
        id: string;
        title: string;
        description: string;
        category: string;
        estimated_minutes: number;
        creation_source: string;
        completed_runs_count: number;
        updated_at: string;
        steps: { id: string; step_order: number; title: string; instructions: string }[];
      };
      recent_runs: ProcedureRunHistoryItem[];
    }>(`/api/public/p/${encodeURIComponent(shareToken)}`);
  },
  startOrResumeRun(shareToken: string, runnerName: string, runId?: string) {
    return request<{ run: ProcedureRun; completions: Record<string, boolean> }>(
      `/api/public/p/${encodeURIComponent(shareToken)}/runs`,
      {
        method: 'POST',
        body: JSON.stringify({ runner_name: runnerName, run_id: runId }),
      }
    );
  },
  toggleStepCompletion(shareToken: string, runId: string, stepId: string, completed: boolean) {
    return request<{ run: ProcedureRun; completions: Record<string, boolean> }>(
      `/api/public/p/${encodeURIComponent(shareToken)}/runs/${encodeURIComponent(runId)}/steps/${encodeURIComponent(stepId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ completed }),
      }
    );
  },
  completeRun(shareToken: string, runId: string, runnerName?: string) {
    return request<{ run: ProcedureRun; completions: Record<string, boolean> }>(
      `/api/public/p/${encodeURIComponent(shareToken)}/runs/${encodeURIComponent(runId)}/complete`,
      {
        method: 'POST',
        body: JSON.stringify({ runner_name: runnerName }),
      }
    );
  },
};
