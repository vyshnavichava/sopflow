import { z } from 'zod';
import { getDb } from './db.js';
import { generateId, generateShareToken } from './seed.js';
import type {
  CreationSource,
  DashboardStats,
  ProcedureRun,
  Sop,
  SopStatus,
  SopStep,
  SopWithSteps,
} from './types.js';

export const StepInputSchema = z.object({
  title: z.string().trim().min(1, 'Step title is required').max(200),
  instructions: z.string().trim().min(1, 'Step instructions are required').max(3000),
});

export const CreateSopInputSchema = z.object({
  title: z.string().trim().min(2, 'Title must be at least 2 characters').max(200),
  description: z.string().trim().min(2, 'Description is required').max(4000),
  category: z.string().trim().min(1, 'Category is required').max(80),
  estimated_minutes: z.coerce.number().int().min(1).max(1440),
  steps: z.array(StepInputSchema).min(1, 'At least one checklist step is required').max(50),
});

export const UpdateSopInputSchema = z.object({
  title: z.string().trim().min(2).max(200).optional(),
  description: z.string().trim().min(2).max(4000).optional(),
  category: z.string().trim().min(1).max(80).optional(),
  estimated_minutes: z.coerce.number().int().min(1).max(1440).optional(),
  status: z.enum(['draft', 'published']).optional(),
  steps: z.array(StepInputSchema).min(1).max(50).optional(),
});

export async function getDashboardStats(workspaceId: string): Promise<DashboardStats> {
  const db = getDb();
  const sops = await db.query<{ status: SopStatus; creation_source: CreationSource }>(
    'SELECT status, creation_source FROM sops WHERE workspace_id = $1',
    [workspaceId]
  );

  const completedRows = await db.query<{ cnt: number | string }>(
    `SELECT COUNT(*) AS cnt
     FROM procedure_runs pr
     INNER JOIN sops s ON s.id = pr.sop_id
     WHERE s.workspace_id = $1 AND pr.status = 'completed'`,
    [workspaceId]
  );

  return {
    total_sops: sops.length,
    draft_sops: sops.filter((s) => s.status === 'draft').length,
    published_sops: sops.filter((s) => s.status === 'published').length,
    completed_procedures: Number(completedRows[0]?.cnt ?? 0),
    mcp_created_sops: sops.filter((s) => s.creation_source === 'claude_mcp').length,
  };
}

export async function listSops(
  workspaceId: string,
  filters?: { status?: string; category?: string; search?: string }
): Promise<SopWithSteps[]> {
  const db = getDb();
  const params: unknown[] = [workspaceId];
  const clauses: string[] = ['s.workspace_id = $1'];

  if (filters?.status && filters.status !== 'all') {
    params.push(filters.status);
    clauses.push(`s.status = $${params.length}`);
  }
  if (filters?.category && filters.category !== 'all') {
    params.push(filters.category);
    clauses.push(`s.category = $${params.length}`);
  }

  const sops = await db.query<Sop>(
    `SELECT s.* FROM sops s WHERE ${clauses.join(' AND ')} ORDER BY s.updated_at DESC`,
    params
  );

  const search = filters?.search?.trim().toLowerCase();
  const filteredSops = search
    ? sops.filter(
        (s) =>
          s.title.toLowerCase().includes(search) ||
          s.description.toLowerCase().includes(search) ||
          s.category.toLowerCase().includes(search)
      )
    : sops;

  if (filteredSops.length === 0) return [];

  const allSteps = await db.query<SopStep>(
    `SELECT st.* FROM sop_steps st
     INNER JOIN sops s ON s.id = st.sop_id
     WHERE s.workspace_id = $1
     ORDER BY st.step_order ASC`,
    [workspaceId]
  );

  const completedCounts = await db.query<{ sop_id: string; cnt: number | string }>(
    `SELECT pr.sop_id, COUNT(*) AS cnt
     FROM procedure_runs pr
     INNER JOIN sops s ON s.id = pr.sop_id
     WHERE s.workspace_id = $1 AND pr.status = 'completed'
     GROUP BY pr.sop_id`,
    [workspaceId]
  );

  const stepsBySop = new Map<string, SopStep[]>();
  for (const step of allSteps) {
    const list = stepsBySop.get(step.sop_id) ?? [];
    list.push(step);
    stepsBySop.set(step.sop_id, list);
  }

  const countBySop = new Map<string, number>();
  for (const row of completedCounts) {
    countBySop.set(row.sop_id, Number(row.cnt));
  }

  return filteredSops.map((sop) => {
    const steps = stepsBySop.get(sop.id) ?? [];
    return {
      ...sop,
      estimated_minutes: Number(sop.estimated_minutes),
      steps,
      step_count: steps.length,
      completed_runs_count: countBySop.get(sop.id) ?? 0,
    };
  });
}

export async function getSopById(
  workspaceId: string,
  sopId: string
): Promise<SopWithSteps | null> {
  const db = getDb();
  const sop = await db.queryOne<Sop>(
    'SELECT * FROM sops WHERE id = $1 AND workspace_id = $2',
    [sopId, workspaceId]
  );
  if (!sop) return null;

  const steps = await db.query<SopStep>(
    'SELECT * FROM sop_steps WHERE sop_id = $1 ORDER BY step_order ASC',
    [sop.id]
  );

  const completedRow = await db.queryOne<{ cnt: number | string }>(
    `SELECT COUNT(*) AS cnt FROM procedure_runs WHERE sop_id = $1 AND status = 'completed'`,
    [sop.id]
  );

  return {
    ...sop,
    estimated_minutes: Number(sop.estimated_minutes),
    steps,
    step_count: steps.length,
    completed_runs_count: Number(completedRow?.cnt ?? 0),
  };
}

export async function createSop(
  workspaceId: string,
  rawInput: unknown,
  creationSource: CreationSource
): Promise<SopWithSteps> {
  const input = CreateSopInputSchema.parse(rawInput);
  const db = getDb();
  const now = new Date().toISOString();
  const sopId = generateId('sop');

  await db.execute(
    `INSERT INTO sops (id, workspace_id, title, description, category, estimated_minutes, status, creation_source, share_token, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
    [
      sopId,
      workspaceId,
      input.title,
      input.description,
      input.category,
      input.estimated_minutes,
      'draft',
      creationSource,
      null,
      now,
      now,
    ]
  );

  for (let i = 0; i < input.steps.length; i++) {
    const step = input.steps[i];
    await db.execute(
      `INSERT INTO sop_steps (id, sop_id, step_order, title, instructions, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [generateId('step'), sopId, i + 1, step.title, step.instructions, now, now]
    );
  }

  const created = await getSopById(workspaceId, sopId);
  if (!created) throw new Error('Failed to retrieve created SOP');
  return created;
}

export async function updateSop(
  workspaceId: string,
  sopId: string,
  rawInput: unknown
): Promise<SopWithSteps | null> {
  const input = UpdateSopInputSchema.parse(rawInput);
  const db = getDb();
  const existing = await getSopById(workspaceId, sopId);
  if (!existing) return null;

  const now = new Date().toISOString();
  const nextStatus = input.status ?? existing.status;
  let nextShareToken = existing.share_token;
  if (nextStatus === 'published' && !nextShareToken) {
    nextShareToken = generateShareToken();
  }

  await db.execute(
    `UPDATE sops
     SET title = $1, description = $2, category = $3, estimated_minutes = $4, status = $5, share_token = $6, updated_at = $7
     WHERE id = $8 AND workspace_id = $9`,
    [
      input.title ?? existing.title,
      input.description ?? existing.description,
      input.category ?? existing.category,
      input.estimated_minutes ?? existing.estimated_minutes,
      nextStatus,
      nextShareToken,
      now,
      sopId,
      workspaceId,
    ]
  );

  if (input.steps) {
    await db.execute(
      'DELETE FROM sop_steps WHERE sop_id IN (SELECT id FROM sops WHERE id = $1 AND workspace_id = $2)',
      [sopId, workspaceId]
    );
    for (let i = 0; i < input.steps.length; i++) {
      const step = input.steps[i];
      await db.execute(
        `INSERT INTO sop_steps (id, sop_id, step_order, title, instructions, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [generateId('step'), sopId, i + 1, step.title, step.instructions, now, now]
      );
    }
  }

  return getSopById(workspaceId, sopId);
}

export async function setSopPublishStatus(
  workspaceId: string,
  sopId: string,
  status: SopStatus
): Promise<SopWithSteps | null> {
  return updateSop(workspaceId, sopId, { status });
}

export async function deleteSop(workspaceId: string, sopId: string): Promise<boolean> {
  const db = getDb();
  const existing = await db.queryOne<{ id: string }>(
    'SELECT id FROM sops WHERE id = $1 AND workspace_id = $2',
    [sopId, workspaceId]
  );
  if (!existing) return false;
  await db.execute('DELETE FROM sops WHERE id = $1 AND workspace_id = $2', [sopId, workspaceId]);
  return true;
}

// Public execution functions (strictly published SOPs only)
export async function getPublishedSopByShareToken(shareToken: string): Promise<SopWithSteps | null> {
  const db = getDb();
  const sop = await db.queryOne<Sop>(
    `SELECT * FROM sops WHERE share_token = $1 AND status = 'published'`,
    [shareToken]
  );
  if (!sop) return null;

  const steps = await db.query<SopStep>(
    'SELECT * FROM sop_steps WHERE sop_id = $1 ORDER BY step_order ASC',
    [sop.id]
  );

  const completedRow = await db.queryOne<{ cnt: number | string }>(
    `SELECT COUNT(*) AS cnt FROM procedure_runs WHERE sop_id = $1 AND status = 'completed'`,
    [sop.id]
  );

  return {
    ...sop,
    estimated_minutes: Number(sop.estimated_minutes),
    steps,
    step_count: steps.length,
    completed_runs_count: Number(completedRow?.cnt ?? 0),
  };
}

export interface ProcedureRunWithCounts extends ProcedureRun {
  completed_steps: number;
  total_steps: number;
}

export async function listRunsForSop(
  sopId: string,
  limit = 20,
  workspaceId?: string
): Promise<ProcedureRunWithCounts[]> {
  const db = getDb();
  // Keep empty runs resumable, but exclude them before applying the history limit.
  const runs = await db.query<ProcedureRun>(
    `SELECT pr.* FROM procedure_runs pr
     INNER JOIN sops s ON s.id = pr.sop_id
     WHERE pr.sop_id = $1
       ${workspaceId !== undefined ? "AND s.workspace_id = $2" : ""}
       AND (pr.status = 'completed' OR EXISTS (
         SELECT 1 FROM step_completions sc WHERE sc.run_id = pr.id AND sc.completed = 1
       ))
     ORDER BY pr.started_at DESC
     LIMIT ${workspaceId !== undefined ? '$3' : '$2'}`,
    workspaceId !== undefined ? [sopId, workspaceId, limit] : [sopId, limit]
  );
  if (runs.length === 0) return [];

  const totalRow = await db.queryOne<{ cnt: number | string }>(
    'SELECT COUNT(*) AS cnt FROM sop_steps WHERE sop_id = $1',
    [sopId]
  );
  const totalSteps = Number(totalRow?.cnt ?? 0);

  const completionRows = await db.query<{ run_id: string; cnt: number | string }>(
    `SELECT sc.run_id, COUNT(*) AS cnt
     FROM step_completions sc
     INNER JOIN procedure_runs pr ON pr.id = sc.run_id
     WHERE pr.sop_id = $1 AND sc.completed = 1
     GROUP BY sc.run_id`,
    [sopId]
  );

  const countMap = new Map<string, number>();
  for (const r of completionRows) countMap.set(r.run_id, Number(r.cnt));

  return runs.map((r) => ({
    ...r,
    completed_steps: countMap.get(r.id) ?? 0,
    total_steps: totalSteps,
  }));
}

async function createOrGetRunForSop(
  sop: SopWithSteps,
  runnerName: string,
  existingRunId?: string
): Promise<{ run: ProcedureRun; completions: Record<string, boolean> }> {
  const db = getDb();

  if (existingRunId) {
    const existing = await db.queryOne<ProcedureRun>(
      'SELECT * FROM procedure_runs WHERE id = $1 AND sop_id = $2',
      [existingRunId, sop.id]
    );
    if (existing) {
      const rows = await db.query<{ step_id: string; completed: number | boolean }>(
        'SELECT step_id, completed FROM step_completions WHERE run_id = $1',
        [existing.id]
      );
      const completions: Record<string, boolean> = {};
      for (const r of rows) {
        completions[r.step_id] = Boolean(r.completed);
      }
      return { run: existing, completions };
    }
  }

  const runId = generateId('run');
  const now = new Date().toISOString();
  const safeRunner = runnerName.trim().slice(0, 100) || 'Team Member';

  await db.execute(
    `INSERT INTO procedure_runs (id, sop_id, runner_name, status, started_at, completed_at)
     VALUES ($1, $2, $3, 'in_progress', $4, NULL)`,
    [runId, sop.id, safeRunner, now]
  );

  for (const step of sop.steps) {
    await db.execute(
      `INSERT INTO step_completions (id, run_id, step_id, completed, completed_at)
       VALUES ($1, $2, $3, 0, NULL)`,
      [generateId('cmp'), runId, step.id]
    );
  }

  const run = await db.queryOne<ProcedureRun>('SELECT * FROM procedure_runs WHERE id = $1', [runId]);
  if (!run) throw new Error('Failed to create procedure run');
  const completions: Record<string, boolean> = {};
  for (const step of sop.steps) completions[step.id] = false;
  return { run, completions };
}

async function toggleStepForSop(
  sop: SopWithSteps,
  runId: string,
  stepId: string,
  completed: boolean
): Promise<{ run: ProcedureRun; completions: Record<string, boolean> } | null> {
  const db = getDb();
  const run = await db.queryOne<ProcedureRun>(
    'SELECT * FROM procedure_runs WHERE id = $1 AND sop_id = $2',
    [runId, sop.id]
  );
  if (!run) return null;

  const stepExists = sop.steps.some((s) => s.id === stepId);
  if (!stepExists) return null;

  const now = completed ? new Date().toISOString() : null;
  const existing = await db.queryOne<{ id: string }>(
    'SELECT id FROM step_completions WHERE run_id = $1 AND step_id = $2',
    [runId, stepId]
  );

  if (existing) {
    await db.execute(
      'UPDATE step_completions SET completed = $1, completed_at = $2 WHERE id = $3',
      [completed ? 1 : 0, now, existing.id]
    );
  } else {
    await db.execute(
      'INSERT INTO step_completions (id, run_id, step_id, completed, completed_at) VALUES ($1, $2, $3, $4, $5)',
      [generateId('cmp'), runId, stepId, completed ? 1 : 0, now]
    );
  }

  return createOrGetRunForSop(sop, run.runner_name, runId);
}

async function completeRunForSop(
  sop: SopWithSteps,
  runId: string,
  runnerName?: string
): Promise<{ run: ProcedureRun; completions: Record<string, boolean> } | null> {
  const db = getDb();
  const run = await db.queryOne<ProcedureRun>(
    'SELECT * FROM procedure_runs WHERE id = $1 AND sop_id = $2',
    [runId, sop.id]
  );
  if (!run) return null;

  const now = new Date().toISOString();
  const nextRunner = runnerName?.trim().slice(0, 100) || run.runner_name;

  await db.execute(
    `UPDATE procedure_runs SET status = 'completed', runner_name = $1, completed_at = $2 WHERE id = $3`,
    [nextRunner, now, runId]
  );

  return createOrGetRunForSop(sop, nextRunner, runId);
}

// Workspace run mode functions (draft or published)
export async function getWorkspaceSopRuns(
  workspaceId: string,
  sopId: string
): Promise<ProcedureRunWithCounts[] | null> {
  const sop = await getSopById(workspaceId, sopId);
  if (!sop) return null;
  return listRunsForSop(sop.id, 20, workspaceId);
}

export async function createOrGetWorkspaceRun(
  workspaceId: string,
  sopId: string,
  runnerName: string,
  existingRunId?: string
): Promise<{ run: ProcedureRun; completions: Record<string, boolean> } | null> {
  const sop = await getSopById(workspaceId, sopId);
  if (!sop) return null;
  return createOrGetRunForSop(sop, runnerName, existingRunId);
}

export async function toggleWorkspaceStepCompletion(
  workspaceId: string,
  sopId: string,
  runId: string,
  stepId: string,
  completed: boolean
): Promise<{ run: ProcedureRun; completions: Record<string, boolean> } | null> {
  const sop = await getSopById(workspaceId, sopId);
  if (!sop) return null;
  return toggleStepForSop(sop, runId, stepId, completed);
}

export async function completeWorkspaceProcedureRun(
  workspaceId: string,
  sopId: string,
  runId: string,
  runnerName?: string
): Promise<{ run: ProcedureRun; completions: Record<string, boolean> } | null> {
  const sop = await getSopById(workspaceId, sopId);
  if (!sop) return null;
  return completeRunForSop(sop, runId, runnerName);
}

export async function createOrGetRun(
  shareToken: string,
  runnerName: string,
  existingRunId?: string
): Promise<{
  run: ProcedureRun;
  completions: Record<string, boolean>;
} | null> {
  const sop = await getPublishedSopByShareToken(shareToken);
  if (!sop) return null;
  return createOrGetRunForSop(sop, runnerName, existingRunId);
}

export async function toggleStepCompletion(
  shareToken: string,
  runId: string,
  stepId: string,
  completed: boolean
): Promise<{ run: ProcedureRun; completions: Record<string, boolean> } | null> {
  const sop = await getPublishedSopByShareToken(shareToken);
  if (!sop) return null;
  return toggleStepForSop(sop, runId, stepId, completed);
}

export async function completeProcedureRun(
  shareToken: string,
  runId: string,
  runnerName?: string
): Promise<{ run: ProcedureRun; completions: Record<string, boolean> } | null> {
  const sop = await getPublishedSopByShareToken(shareToken);
  if (!sop) return null;
  return completeRunForSop(sop, runId, runnerName);
}
