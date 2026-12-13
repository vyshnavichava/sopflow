import type { NextFunction, Request, Response } from 'express';
import { Router } from 'express';
import { getDb } from './db.js';
import { signToken, verifyPassword, verifyToken } from './crypto-utils.js';
import type { Workspace } from './types.js';

export interface AuthenticatedRequest extends Request {
  workspaceId?: string;
  userEmail?: string;
}

export function getPublicOrigin(req: Request): string {
  const configured = process.env.PUBLIC_URL?.trim();
  if (configured && !configured.includes('localhost:3000')) {
    return configured.replace(/\/+$/, '');
  }
  const forwardedProto = req.headers['x-forwarded-proto'];
  const proto = Array.isArray(forwardedProto)
    ? forwardedProto[0]
    : forwardedProto?.split(',')[0]?.trim() || req.protocol || 'http';
  const host = req.get('host') || `localhost:${process.env.PORT || 3000}`;
  return `${proto}://${host}`;
}

export function extractToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }
  const cookieToken = req.cookies?.sopflow_session as string | undefined;
  if (cookieToken) return cookieToken;
  return null;
}

export function requireApiAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const token = extractToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const payload = verifyToken(token);
  if (!payload || (payload.typ !== 'session' && payload.typ !== 'mcp_access')) {
    res.status(401).json({ error: 'Invalid or expired session' });
    return;
  }
  req.workspaceId = payload.sub;
  req.userEmail = payload.email;
  next();
}

export function requireMcpAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const origin = getPublicOrigin(req);
  const authHeader = req.headers.authorization;
  const token =
    authHeader && authHeader.toLowerCase().startsWith('bearer ')
      ? authHeader.slice(7).trim()
      : null;

  if (!token) {
    res.setHeader(
      'WWW-Authenticate',
      `Bearer resource_metadata="${origin}/.well-known/oauth-protected-resource", scope="mcp:tools"`
    );
    res.status(401).json({
      error: 'unauthorized',
      error_description: 'Bearer access token required for SOPFlow MCP server',
    });
    return;
  }

  const payload = verifyToken(token);
  if (!payload || (payload.typ !== 'mcp_access' && payload.typ !== 'session')) {
    res.setHeader(
      'WWW-Authenticate',
      `Bearer error="invalid_token", resource_metadata="${origin}/.well-known/oauth-protected-resource", scope="mcp:tools"`
    );
    res.status(401).json({
      error: 'invalid_token',
      error_description: 'Access token is invalid or expired',
    });
    return;
  }

  req.workspaceId = payload.sub;
  req.userEmail = payload.email;
  next();
}

export function createAuthRouter(): Router {
  const router = Router();

  router.post('/login', async (req: Request, res: Response) => {
    try {
      const email = String(req.body?.email ?? '').trim().toLowerCase();
      const password = String(req.body?.password ?? '');
      if (!email || !password) {
        res.status(400).json({ error: 'Email and password are required' });
        return;
      }

      const db = getDb();
      const ws = await db.queryOne<Workspace>(
        'SELECT * FROM workspaces WHERE LOWER(email) = $1',
        [email]
      );

      if (!ws || !verifyPassword(password, ws.password_hash)) {
        res.status(401).json({ error: 'Invalid email or password' });
        return;
      }

      const token = signToken(
        { sub: ws.id, email: ws.email, scope: 'workspace:admin mcp:tools', typ: 'session' },
        7 * 24 * 3600
      );

      const isHttps = getPublicOrigin(req).startsWith('https://');
      res.cookie('sopflow_session', token, {
        httpOnly: true,
        sameSite: 'lax',
        secure: isHttps,
        maxAge: 7 * 24 * 3600 * 1000,
        path: '/',
      });

      res.json({
        workspace: { id: ws.id, name: ws.name, email: ws.email },
        token,
      });
    } catch (err) {
      console.error('[Auth] Login error:', err);
      res.status(500).json({ error: 'Login failed' });
    }
  });

  router.post('/logout', (_req: Request, res: Response) => {
    res.clearCookie('sopflow_session', { path: '/' });
    res.json({ ok: true });
  });

  router.get('/me', requireApiAuth, async (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const ws = await db.queryOne<Workspace>('SELECT id, name, email, created_at FROM workspaces WHERE id = $1', [
      req.workspaceId!,
    ]);
    if (!ws) {
      res.status(401).json({ error: 'Workspace not found' });
      return;
    }
    res.json({ workspace: ws });
  });

  router.post('/mcp-token', requireApiAuth, async (req: AuthenticatedRequest, res: Response) => {
    const token = signToken(
      {
        sub: req.workspaceId!,
        email: req.userEmail || 'demo@sopflow.app',
        scope: 'mcp:tools',
        typ: 'mcp_access',
      },
      30 * 24 * 3600
    );
    res.json({
      access_token: token,
      token_type: 'Bearer',
      expires_in: 30 * 24 * 3600,
    });
  });

  return router;
}
