import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import { createAuthRouter, requireMcpAuth } from './auth.js';
import { initDb } from './db.js';
import { handleMcpRequest } from './mcp.js';
import { createOAuthRouter } from './oauth.js';
import { createApiRouter } from './routes.js';

async function main() {
  await initDb();

  const app = express();
  app.set('trust proxy', 1);

  app.use(
    cors({
      origin: true,
      credentials: true,
      exposedHeaders: ['WWW-Authenticate', 'Mcp-Session-Id'],
    })
  );
  app.use(cookieParser());
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));

  // OAuth 2.1 Discovery & Authorization Endpoints (RFC 9728, RFC 8414, RFC 7591)
  app.use(createOAuthRouter());

  // Authentication Endpoints
  app.use('/api/auth', createAuthRouter());

  // REST API Endpoints
  app.use('/api', createApiRouter());

  // Genuine Remote MCP Streamable HTTP Endpoint (Protected by Bearer OAuth 2.1 token)
  app.all('/mcp', requireMcpAuth, (req, res) => {
    void handleMcpRequest(req, res);
  });

  // Serve built React frontend in production (or whenever dist/client exists)
  const clientDistDir = path.resolve(process.cwd(), 'dist', 'client');
  if (fs.existsSync(clientDistDir)) {
    app.use(express.static(clientDistDir));
    app.get('*', (req, res, next) => {
      if (
        req.path.startsWith('/api') ||
        req.path.startsWith('/mcp') ||
        req.path.startsWith('/oauth') ||
        req.path.startsWith('/.well-known')
      ) {
        next();
        return;
      }
      res.sendFile(path.join(clientDistDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, () => {
    console.log(`[SOPFlow] Server listening on http://localhost:${port}`);
    console.log(`[SOPFlow] MCP endpoint: http://localhost:${port}/mcp`);
  });
}

main().catch((err) => {
  console.error('[SOPFlow] Fatal startup error:', err);
  process.exit(1);
});
