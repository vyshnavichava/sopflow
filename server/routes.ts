import { Router, type NextFunction, type Request, type Response } from 'express';
import { ZodError } from 'zod';
import { requireApiAuth, type AuthenticatedRequest } from './auth.js';
import {
  completeProcedureRun,
  completeWorkspaceProcedureRun,
  createOrGetRun,
  createOrGetWorkspaceRun,
  createSop,
  deleteSop,
  getDashboardStats,
  getPublishedSopByShareToken,
  getSopById,
  getWorkspaceSopRuns,
  listRunsForSop,
  listSops,
  setSopPublishStatus,
  toggleStepCompletion,
  toggleWorkspaceStepCompletion,
  updateSop,
} from './sop-service.js';

function createRateLimiter(maxRequests: number, windowMs: number) {
  const buckets = new Map<string, { count: number; resetAt: number }>();

  return (req: Request, res: Response, next: NextFunction): void => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const current = buckets.get(ip);

    if (!current || current.resetAt <= now) {
      buckets.set(ip, { count: 1, resetAt: now + windowMs });
      if (buckets.size > 5000) {
        for (const [k, v] of buckets) {
          if (v.resetAt <= now) buckets.delete(k);
        }
      }
      next();
      return;
    }

    if (current.count >= maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil((current.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      res.status(429).json({
        error: 'Too many requests. Please wait a moment before submitting again.',
      });
      return;
    }

    current.count += 1;
    next();
  };
}

const publicRunWriteLimiter = createRateLimiter(20, 60 * 1000);
const publicStepToggleLimiter = createRateLimiter(120, 60 * 1000);

function handleValidationOrServerError(res: Response, err: unknown): void {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: 'Validation failed',
      details: err.errors.map((e) => `${e.path.join('.')}: ${e.message}`),
    });
    return;
  }
  console.error('[API] Error:', err);
  res.status(500).json({ error: 'Internal server error' });
}

export function createApiRouter(): Router {
  const router = Router();

  router.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'sopflow' });
  });

  // Public procedure endpoints (strictly published SOPs only, no editing allowed)
  router.get('/public/p/:shareToken', async (req, res) => {
    try {
      const sop = await getPublishedSopByShareToken(req.params.shareToken);
      if (!sop) {
        res.status(404).json({ error: 'Published procedure not found' });
        return;
      }
      const recentRuns = await listRunsForSop(sop.id, 10);
      // Return only public-safe fields
      res.json({
        sop: {
          id: sop.id,
          title: sop.title,
          description: sop.description,
          category: sop.category,
          estimated_minutes: sop.estimated_minutes,
          creation_source: sop.creation_source,
          completed_runs_count: sop.completed_runs_count,
          updated_at: sop.updated_at,
          steps: sop.steps.map((st) => ({
            id: st.id,
            step_order: st.step_order,
            title: st.title,
            instructions: st.instructions,
          })),
        },
        recent_runs: recentRuns.filter((r) => r.status === 'completed'),
      });
    } catch (err) {
      handleValidationOrServerError(res, err);
    }
  });

  router.post('/public/p/:shareToken/runs', publicRunWriteLimiter, async (req, res) => {
    try {
      const runnerName = String(req.body?.runner_name || 'Team Member');
      const existingRunId = req.body?.run_id ? String(req.body.run_id) : undefined;
      const result = await createOrGetRun(req.params.shareToken, runnerName, existingRunId);
      if (!result) {
        res.status(404).json({ error: 'Published procedure not found' });
        return;
      }
      res.json(result);
    } catch (err) {
      handleValidationOrServerError(res, err);
    }
  });

  router.patch('/public/p/:shareToken/runs/:runId/steps/:stepId', publicStepToggleLimiter, async (req, res) => {
    try {
      const completed = Boolean(req.body?.completed);
      const result = await toggleStepCompletion(
        req.params.shareToken,
        req.params.runId,
        req.params.stepId,
        completed
      );
      if (!result) {
        res.status(404).json({ error: 'Procedure run or step not found' });
        return;
      }
      res.json(result);
    } catch (err) {
      handleValidationOrServerError(res, err);
    }
  });

  router.post('/public/p/:shareToken/runs/:runId/complete', publicRunWriteLimiter, async (req, res) => {
    try {
      const runnerName = req.body?.runner_name ? String(req.body.runner_name) : undefined;
      const result = await completeProcedureRun(req.params.shareToken, req.params.runId, runnerName);
      if (!result) {
        res.status(404).json({ error: 'Procedure run not found' });
        return;
      }
      res.json(result);
    } catch (err) {
      handleValidationOrServerError(res, err);
    }
  });

  // Protected workspace endpoints
  router.get('/stats', requireApiAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const stats = await getDashboardStats(req.workspaceId!);
      res.json({ stats });
    } catch (err) {
      handleValidationOrServerError(res, err);
    }
  });

  router.get('/sops', requireApiAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const status = typeof req.query.status === 'string' ? req.query.status : undefined;
      const category = typeof req.query.category === 'string' ? req.query.category : undefined;
      const search = typeof req.query.search === 'string' ? req.query.search : undefined;
      const sops = await listSops(req.workspaceId!, { status, category, search });
      res.json({ sops });
    } catch (err) {
      handleValidationOrServerError(res, err);
    }
  });

  router.get('/sops/:id', requireApiAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const sop = await getSopById(req.workspaceId!, req.params.id);
      if (!sop) {
        res.status(404).json({ error: 'SOP not found' });
        return;
      }
      res.json({ sop });
    } catch (err) {
      handleValidationOrServerError(res, err);
    }
  });

  router.post('/sops', requireApiAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const sop = await createSop(req.workspaceId!, req.body, 'manual');
      res.status(201).json({ sop });
    } catch (err) {
      handleValidationOrServerError(res, err);
    }
  });

  router.put('/sops/:id', requireApiAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const sop = await updateSop(req.workspaceId!, req.params.id, req.body);
      if (!sop) {
        res.status(404).json({ error: 'SOP not found' });
        return;
      }
      res.json({ sop });
    } catch (err) {
      handleValidationOrServerError(res, err);
    }
  });

  router.post('/sops/:id/publish', requireApiAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const sop = await setSopPublishStatus(req.workspaceId!, req.params.id, 'published');
      if (!sop) {
        res.status(404).json({ error: 'SOP not found' });
        return;
      }
      res.json({ sop });
    } catch (err) {
      handleValidationOrServerError(res, err);
    }
  });

  router.post('/sops/:id/unpublish', requireApiAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const sop = await setSopPublishStatus(req.workspaceId!, req.params.id, 'draft');
      if (!sop) {
        res.status(404).json({ error: 'SOP not found' });
        return;
      }
      res.json({ sop });
    } catch (err) {
      handleValidationOrServerError(res, err);
    }
  });

  router.delete('/sops/:id', requireApiAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const deleted = await deleteSop(req.workspaceId!, req.params.id);
      if (!deleted) {
        res.status(404).json({ error: 'SOP not found' });
        return;
      }
      res.json({ ok: true });
    } catch (err) {
      handleValidationOrServerError(res, err);
    }
  });

  // Authenticated workspace Run Mode & Run History routes
  router.get('/sops/:id/runs', requireApiAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const runs = await getWorkspaceSopRuns(req.workspaceId!, req.params.id);
      if (!runs) {
        res.status(404).json({ error: 'SOP not found' });
        return;
      }
      res.json({ runs });
    } catch (err) {
      handleValidationOrServerError(res, err);
    }
  });

  router.post('/sops/:id/runs', requireApiAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const runnerName = String(req.body?.runner_name || req.userEmail || 'Workspace Member');
      const existingRunId = req.body?.run_id ? String(req.body.run_id) : undefined;
      const result = await createOrGetWorkspaceRun(
        req.workspaceId!,
        req.params.id,
        runnerName,
        existingRunId
      );
      if (!result) {
        res.status(404).json({ error: 'SOP not found' });
        return;
      }
      res.json(result);
    } catch (err) {
      handleValidationOrServerError(res, err);
    }
  });

  router.patch(
    '/sops/:id/runs/:runId/steps/:stepId',
    requireApiAuth,
    async (req: AuthenticatedRequest, res) => {
      try {
        const completed = Boolean(req.body?.completed);
        const result = await toggleWorkspaceStepCompletion(
          req.workspaceId!,
          req.params.id,
          req.params.runId,
          req.params.stepId,
          completed
        );
        if (!result) {
          res.status(404).json({ error: 'Procedure run or step not found' });
          return;
        }
        res.json(result);
      } catch (err) {
        handleValidationOrServerError(res, err);
      }
    }
  );

  router.post(
    '/sops/:id/runs/:runId/complete',
    requireApiAuth,
    async (req: AuthenticatedRequest, res) => {
      try {
        const runnerName = req.body?.runner_name ? String(req.body.runner_name) : undefined;
        const result = await completeWorkspaceProcedureRun(
          req.workspaceId!,
          req.params.id,
          req.params.runId,
          runnerName
        );
        if (!result) {
          res.status(404).json({ error: 'Procedure run not found' });
          return;
        }
        res.json(result);
      } catch (err) {
        handleValidationOrServerError(res, err);
      }
    }
  );

  return router;
}
