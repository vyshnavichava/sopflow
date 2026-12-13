export type SopStatus = 'draft' | 'published';
export type CreationSource = 'manual' | 'claude_mcp' | 'sample';
export type RunStatus = 'in_progress' | 'completed';

export interface Workspace {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  created_at: string;
}

export interface SopStep {
  id: string;
  sop_id: string;
  step_order: number;
  title: string;
  instructions: string;
  created_at: string;
  updated_at: string;
}

export interface Sop {
  id: string;
  workspace_id: string;
  title: string;
  description: string;
  category: string;
  estimated_minutes: number;
  status: SopStatus;
  creation_source: CreationSource;
  share_token: string | null;
  created_at: string;
  updated_at: string;
}

export interface SopWithSteps extends Sop {
  steps: SopStep[];
  step_count: number;
  completed_runs_count: number;
}

export interface ProcedureRun {
  id: string;
  sop_id: string;
  runner_name: string;
  status: RunStatus;
  started_at: string;
  completed_at: string | null;
}

export interface StepCompletion {
  id: string;
  run_id: string;
  step_id: string;
  completed: boolean;
  completed_at: string | null;
}

export interface DashboardStats {
  total_sops: number;
  draft_sops: number;
  published_sops: number;
  completed_procedures: number;
  mcp_created_sops: number;
}

export interface OAuthClient {
  client_id: string;
  client_secret: string | null;
  client_name: string;
  redirect_uris_json: string;
  created_at: string;
}

export interface OAuthCode {
  code: string;
  client_id: string;
  workspace_id: string;
  redirect_uri: string;
  code_challenge: string;
  code_challenge_method: string;
  resource: string | null;
  expires_at: string;
}
