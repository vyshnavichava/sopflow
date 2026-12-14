import crypto from 'node:crypto';
import type { Request, Response } from 'express';
import { Router } from 'express';
import { getPublicOrigin } from './auth.js';
import { signToken, verifyPassword, verifyPkceS256, verifyToken } from './crypto-utils.js';
import { getDb } from './db.js';
import type { OAuthClient, OAuthCode, Workspace } from './types.js';

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderAuthorizePage(params: {
  clientName: string;
  clientId: string;
  redirectUri: string;
  state: string;
  codeChallenge: string;
  codeChallengeMethod: string;
  resource: string;
  scope: string;
  demoEmail: string;
  error?: string;
}): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Authorize Claude Connector — SOPFlow</title>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    * { box-sizing: border-box; font-family: 'Inter', system-ui, sans-serif; }
    body { margin: 0; background: #F8FAFC; color: #0F172A; min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 20px; }
    .card { width: 100%; max-width: 440px; background: #fff; border: 1px solid #E2E8F0; border-radius: 16px; padding: 28px; box-shadow: 0 10px 30px rgba(15, 23, 42, 0.06); }
    .brand { display: flex; align-items: center; gap: 10px; font-weight: 700; font-size: 18px; margin-bottom: 18px; }
    .logo { width: 32px; height: 32px; border-radius: 8px; background: #4F46E5; color: #fff; display: flex; align-items: center; justify-content: center; font-weight: 800; }
    h1 { font-size: 20px; margin: 0 0 8px; }
    p { font-size: 14px; color: #475569; margin: 0 0 18px; line-height: 1.5; }
    .badge { display: inline-block; background: #EEF2FF; color: #4338CA; font-size: 12px; font-weight: 600; padding: 4px 10px; border-radius: 999px; margin-bottom: 16px; }
    .scopes { background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; padding: 12px 14px; margin-bottom: 18px; font-size: 13px; color: #334155; }
    .scopes strong { display: block; margin-bottom: 4px; color: #0F172A; }
    label { display: block; font-size: 13px; font-weight: 600; margin-bottom: 6px; color: #334155; }
    input[type="email"], input[type="password"] { width: 100%; padding: 10px 12px; border: 1px solid #CBD5E1; border-radius: 8px; font-size: 14px; margin-bottom: 14px; }
    input:focus { outline: 2px solid #4F46E5; border-color: #4F46E5; }
    .btn { width: 100%; background: #4F46E5; color: #fff; border: none; border-radius: 8px; padding: 11px 16px; font-size: 14px; font-weight: 600; cursor: pointer; }
    .btn:hover { background: #4338CA; }
    .demo-box { margin-top: 14px; background: #F1F5F9; border-radius: 8px; padding: 10px 12px; font-size: 12px; color: #475569; }
    .err { background: #FEF2F2; border: 1px solid #FECACA; color: #B91C1C; padding: 10px 12px; border-radius: 8px; font-size: 13px; margin-bottom: 14px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="brand"><div class="logo">S</div>SOPFlow</div>
    <span class="badge">MCP OAuth 2.1 Authorization</span>
    <h1>Connect ${escapeHtml(params.clientName)}</h1>
    <p>Authorize this MCP client to create, read, list, and update draft SOPs in your SOPFlow workspace.</p>
    <div class="scopes">
      <strong>Requested Permissions</strong>
      • Create draft SOPs via <code>create_sop</code><br/>
      • List, read, and update workspace SOPs
    </div>
    ${params.error ? `<div class="err">${escapeHtml(params.error)}</div>` : ''}
    <form method="POST" action="/oauth/authorize">
      <input type="hidden" name="client_id" value="${escapeHtml(params.clientId)}" />
      <input type="hidden" name="redirect_uri" value="${escapeHtml(params.redirectUri)}" />
      <input type="hidden" name="state" value="${escapeHtml(params.state)}" />
      <input type="hidden" name="code_challenge" value="${escapeHtml(params.codeChallenge)}" />
      <input type="hidden" name="code_challenge_method" value="${escapeHtml(params.codeChallengeMethod)}" />
      <input type="hidden" name="resource" value="${escapeHtml(params.resource)}" />
      <input type="hidden" name="scope" value="${escapeHtml(params.scope)}" />
      <label for="email">Workspace Email</label>
      <input id="email" type="email" name="email" required value="${escapeHtml(params.demoEmail)}" />
      <label for="password">Workspace Password</label>
      <input id="password" type="password" name="password" required placeholder="Enter workspace password" />
      <button class="btn" type="submit">Authorize &amp; Connect</button>
    </form>
    <div class="demo-box">
      <strong>Demo Evaluator Account:</strong><br/>
      Email: <code>${escapeHtml(params.demoEmail)}</code> &middot; Password: <code>sopflow-demo-2026</code>
    </div>
  </div>
</body>
</html>`;
}

export function createOAuthRouter(): Router {
  const router = Router();

  // RFC 9728 OAuth Protected Resource Metadata
  const handleProtectedResource = (req: Request, res: Response) => {
    const origin = getPublicOrigin(req);
    res.json({
      resource: `${origin}/mcp`,
      authorization_servers: [origin],
      bearer_methods_supported: ['header'],
      scopes_supported: ['mcp:tools'],
    });
  };
  router.get('/.well-known/oauth-protected-resource', handleProtectedResource);
  router.get('/.well-known/oauth-protected-resource/mcp', handleProtectedResource);

  // RFC 8414 OAuth Authorization Server Metadata
  router.get('/.well-known/oauth-authorization-server', (req: Request, res: Response) => {
    const origin = getPublicOrigin(req);
    res.json({
      issuer: origin,
      authorization_endpoint: `${origin}/oauth/authorize`,
      token_endpoint: `${origin}/oauth/token`,
      registration_endpoint: `${origin}/oauth/register`,
      response_types_supported: ['code'],
      grant_types_supported: ['authorization_code', 'refresh_token'],
      code_challenge_methods_supported: ['S256'],
      token_endpoint_auth_methods_supported: ['none', 'client_secret_post', 'client_secret_basic'],
      scopes_supported: ['mcp:tools'],
      client_id_metadata_document_supported: true,
    });
  });

  // RFC 7591 Dynamic Client Registration
  router.post('/oauth/register', async (req: Request, res: Response) => {
    try {
      const clientName = String(req.body?.client_name || 'Claude MCP Client').slice(0, 120);
      const redirectUris = Array.isArray(req.body?.redirect_uris)
        ? req.body.redirect_uris.map((u: unknown) => String(u))
        : [];
      if (redirectUris.length === 0) {
        res.status(400).json({ error: 'invalid_client_metadata', error_description: 'redirect_uris required' });
        return;
      }

      const authMethod = String(req.body?.token_endpoint_auth_method || 'none');
      const clientId = `cli_${crypto.randomBytes(12).toString('hex')}`;
      const clientSecret =
        authMethod === 'none' ? null : `sec_${crypto.randomBytes(24).toString('hex')}`;
      const now = new Date().toISOString();

      const db = getDb();
      await db.execute(
        `INSERT INTO oauth_clients (client_id, client_secret, client_name, redirect_uris_json, created_at)
         VALUES ($1, $2, $3, $4, $5)`,
        [clientId, clientSecret, clientName, JSON.stringify(redirectUris), now]
      );

      res.status(201).json({
        client_id: clientId,
        ...(clientSecret ? { client_secret: clientSecret } : {}),
        client_name: clientName,
        redirect_uris: redirectUris,
        grant_types: ['authorization_code', 'refresh_token'],
        response_types: ['code'],
        token_endpoint_auth_method: authMethod,
      });
    } catch (err) {
      console.error('[OAuth] Register error:', err);
      res.status(500).json({ error: 'server_error' });
    }
  });

  // Authorization endpoint (GET renders login/consent UI)
  router.get('/oauth/authorize', async (req: Request, res: Response) => {
    const clientId = String(req.query.client_id || '');
    const redirectUri = String(req.query.redirect_uri || '');
    const state = String(req.query.state || '');
    const codeChallenge = String(req.query.code_challenge || '');
    const codeChallengeMethod = String(req.query.code_challenge_method || 'S256');
    const resource = String(req.query.resource || '');
    const scope = String(req.query.scope || 'mcp:tools');

    if (!clientId || !redirectUri || !codeChallenge || codeChallengeMethod !== 'S256') {
      res
        .status(400)
        .send('Invalid OAuth authorization request: client_id, redirect_uri, and S256 code_challenge are required.');
      return;
    }

    const db = getDb();
    let clientName = 'Claude Connector';
    const client = await db.queryOne<OAuthClient>(
      'SELECT * FROM oauth_clients WHERE client_id = $1',
      [clientId]
    );

    if (client) {
      clientName = client.client_name;
      const allowedUris = JSON.parse(client.redirect_uris_json) as string[];
      if (!allowedUris.includes(redirectUri)) {
        res.status(400).send('Invalid redirect_uri for registered client.');
        return;
      }
    } else if (!clientId.startsWith('https://')) {
      res.status(400).send('Unknown client_id. Please register via /oauth/register first.');
      return;
    } else {
      try {
        clientName = new URL(clientId).hostname;
      } catch {
        res.status(400).send('Invalid client_id URL.');
        return;
      }
    }

    try {
      const parsedRedirect = new URL(redirectUri);
      if (parsedRedirect.protocol !== 'http:' && parsedRedirect.protocol !== 'https:') {
        res.status(400).send('Invalid redirect_uri protocol.');
        return;
      }
    } catch {
      res.status(400).send('Invalid redirect_uri.');
      return;
    }

    const demoEmail = process.env.DEMO_EMAIL || 'demo@sopflow.app';
    res.type('html').send(
      renderAuthorizePage({
        clientName,
        clientId,
        redirectUri,
        state,
        codeChallenge,
        codeChallengeMethod,
        resource,
        scope,
        demoEmail,
      })
    );
  });

  // Authorization submission (POST validates demo credentials and issues PKCE code)
  router.post('/oauth/authorize', async (req: Request, res: Response) => {
    const clientId = String(req.body?.client_id || '');
    const redirectUri = String(req.body?.redirect_uri || '');
    const state = String(req.body?.state || '');
    const codeChallenge = String(req.body?.code_challenge || '');
    const codeChallengeMethod = String(req.body?.code_challenge_method || 'S256');
    const resource = String(req.body?.resource || '');
    const scope = String(req.body?.scope || 'mcp:tools');
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    const db = getDb();
    const ws = await db.queryOne<Workspace>(
      'SELECT * FROM workspaces WHERE LOWER(email) = $1',
      [email]
    );

    if (!ws || !verifyPassword(password, ws.password_hash)) {
      res.status(401).type('html').send(
        renderAuthorizePage({
          clientName: 'MCP Client',
          clientId,
          redirectUri,
          state,
          codeChallenge,
          codeChallengeMethod,
          resource,
          scope,
          demoEmail: email || process.env.DEMO_EMAIL || 'demo@sopflow.app',
          error: 'Invalid workspace email or password.',
        })
      );
      return;
    }

    const code = crypto.randomBytes(24).toString('base64url');
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

    await db.execute(
      `INSERT INTO oauth_codes (code, client_id, workspace_id, redirect_uri, code_challenge, code_challenge_method, resource, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [code, clientId, ws.id, redirectUri, codeChallenge, codeChallengeMethod, resource || null, expiresAt]
    );

    let target: URL;
    try {
      target = new URL(redirectUri);
      if (target.protocol !== 'http:' && target.protocol !== 'https:') {
        res.status(400).send('Invalid redirect_uri protocol.');
        return;
      }
    } catch {
      res.status(400).send('Invalid redirect_uri.');
      return;
    }
    target.searchParams.set('code', code);
    if (state) target.searchParams.set('state', state);
    res.redirect(302, target.toString());
  });

  // Token endpoint
  router.post('/oauth/token', async (req: Request, res: Response) => {
    try {
      const grantType = String(req.body?.grant_type || '');
      const db = getDb();

      if (grantType === 'authorization_code') {
        const code = String(req.body?.code || '');
        const redirectUri = String(req.body?.redirect_uri || '');
        const codeVerifier = String(req.body?.code_verifier || '');
        let clientId = String(req.body?.client_id || '');

        // Support client_secret_basic header if sent
        const authHeader = req.headers.authorization;
        if (!clientId && authHeader?.startsWith('Basic ')) {
          const decoded = Buffer.from(authHeader.slice(6), 'base64').toString('utf8');
          const [cid] = decoded.split(':');
          clientId = cid || '';
        }

        const codeRow = await db.queryOne<OAuthCode>(
          'SELECT * FROM oauth_codes WHERE code = $1',
          [code]
        );
        if (!codeRow) {
          res.status(400).json({ error: 'invalid_grant', error_description: 'Invalid authorization code' });
          return;
        }

        await db.execute('DELETE FROM oauth_codes WHERE code = $1', [code]);

        if (new Date(codeRow.expires_at).getTime() < Date.now()) {
          res.status(400).json({ error: 'invalid_grant', error_description: 'Authorization code expired' });
          return;
        }
        if (codeRow.redirect_uri !== redirectUri) {
          res.status(400).json({ error: 'invalid_grant', error_description: 'redirect_uri mismatch' });
          return;
        }
        if (clientId && codeRow.client_id !== clientId) {
          res.status(400).json({ error: 'invalid_grant', error_description: 'client_id mismatch' });
          return;
        }
        if (!codeVerifier || !verifyPkceS256(codeVerifier, codeRow.code_challenge)) {
          res.status(400).json({ error: 'invalid_grant', error_description: 'PKCE verification failed' });
          return;
        }

        const ws = await db.queryOne<Workspace>('SELECT * FROM workspaces WHERE id = $1', [
          codeRow.workspace_id,
        ]);
        if (!ws) {
          res.status(400).json({ error: 'invalid_grant' });
          return;
        }

        const accessToken = signToken(
          { sub: ws.id, email: ws.email, scope: 'mcp:tools', typ: 'mcp_access' },
          24 * 3600
        );
        const refreshToken = signToken(
          { sub: ws.id, email: ws.email, scope: 'mcp:tools', typ: 'mcp_refresh' },
          30 * 24 * 3600
        );

        res.json({
          access_token: accessToken,
          token_type: 'Bearer',
          expires_in: 24 * 3600,
          refresh_token: refreshToken,
          scope: 'mcp:tools',
        });
        return;
      }

      if (grantType === 'refresh_token') {
        const refreshToken = String(req.body?.refresh_token || '');
        const payload = verifyToken(refreshToken);
        if (!payload || payload.typ !== 'mcp_refresh') {
          res.status(400).json({ error: 'invalid_grant', error_description: 'Invalid refresh token' });
          return;
        }

        const accessToken = signToken(
          { sub: payload.sub, email: payload.email, scope: 'mcp:tools', typ: 'mcp_access' },
          24 * 3600
        );
        const nextRefresh = signToken(
          { sub: payload.sub, email: payload.email, scope: 'mcp:tools', typ: 'mcp_refresh' },
          30 * 24 * 3600
        );

        res.json({
          access_token: accessToken,
          token_type: 'Bearer',
          expires_in: 24 * 3600,
          refresh_token: nextRefresh,
          scope: 'mcp:tools',
        });
        return;
      }

      res.status(400).json({ error: 'unsupported_grant_type' });
    } catch (err) {
      console.error('[OAuth] Token error:', err);
      res.status(500).json({ error: 'server_error' });
    }
  });

  return router;
}
