export type SopStatus = 'draft' | 'published';
export type CreationSource = 'manual' | 'claude_mcp' | 'sample';

export interface WorkspaceInfo {
  id: string;
  name: string;
  email: string;
}

export interface SopStep {
  id: string;
  sop_id?: string;
  step_order: number;
  title: string;
  instructions: string;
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
  steps: SopStep[];
  step_count: number;
  completed_runs_count: number;
}

export interface DashboardStats {
  total_sops: number;
  draft_sops: number;
  published_sops: number;
  completed_procedures: number;
  mcp_created_sops: number;
}

export interface ProcedureRun {
  id: string;
  sop_id: string;
  runner_name: string;
  status: 'in_progress' | 'completed';
  started_at: string;
  completed_at: string | null;
}

export interface ProcedureRunHistoryItem extends ProcedureRun {
  completed_steps: number;
  total_steps: number;
}
