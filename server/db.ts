import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { Pool } from 'pg';
import { hashPassword } from './crypto-utils.js';
import { SAMPLE_SOPS, generateId, generateShareToken } from './seed.js';

export interface DbAdapter {
  isPostgres: boolean;
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  queryOne<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T | null>;
  execute(sql: string, params?: unknown[]): Promise<void>;
}

let dbInstance: DbAdapter | null = null;

function convertPgPlaceholdersToSqlite(sql: string): string {
  return sql.replace(/\$\d+/g, '?');
}

function createSqliteAdapter(dbPath: string): DbAdapter {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  const sqlite = new DatabaseSync(dbPath);
  sqlite.exec('PRAGMA foreign_keys = ON;');
  sqlite.exec('PRAGMA journal_mode = WAL;');

  return {
    isPostgres: false,
    async query<T>(sql: string, params: unknown[] = []): Promise<T[]> {
      const stmt = sqlite.prepare(convertPgPlaceholdersToSqlite(sql));
      return stmt.all(...(params as never[])) as T[];
    },
    async queryOne<T>(sql: string, params: unknown[] = []): Promise<T | null> {
      const stmt = sqlite.prepare(convertPgPlaceholdersToSqlite(sql));
      const row = stmt.get(...(params as never[])) as T | undefined;
      return row ?? null;
    },
    async execute(sql: string, params: unknown[] = []): Promise<void> {
      const converted = convertPgPlaceholdersToSqlite(sql);
      if (params.length === 0 && converted.includes(';')) {
        sqlite.exec(converted);
        return;
      }
      const stmt = sqlite.prepare(converted);
      stmt.run(...(params as never[]));
    },
  };
}

function createPostgresAdapter(connectionString: string): DbAdapter {
  const isLocal =
    connectionString.includes('localhost') || connectionString.includes('127.0.0.1');
  const pool = new Pool({
    connectionString,
    ssl: isLocal ? false : { rejectUnauthorized: false },
  });
  pool.on('error', (err) => {
    console.error('[DB Pool] Idle PostgreSQL client error:', err);
  });

  return {
    isPostgres: true,
    async query<T>(sql: string, params: unknown[] = []): Promise<T[]> {
      const res = await pool.query(sql, params);
      return res.rows as T[];
    },
    async queryOne<T>(sql: string, params: unknown[] = []): Promise<T | null> {
      const res = await pool.query(sql, params);
      return (res.rows[0] as T | undefined) ?? null;
    },
    async execute(sql: string, params: unknown[] = []): Promise<void> {
      await pool.query(sql, params);
    },
  };
}

export function getDb(): DbAdapter {
  if (!dbInstance) {
    throw new Error('Database has not been initialized. Call initDb() first.');
  }
  return dbInstance;
}

export const DEMO_WORKSPACE_ID = 'ws_demo_volopay';

export async function initDb(): Promise<DbAdapter> {
  if (dbInstance) return dbInstance;

  const databaseUrl = process.env.DATABASE_URL?.trim();
  if (databaseUrl && databaseUrl.startsWith('postgres')) {
    dbInstance = createPostgresAdapter(databaseUrl);
    console.log('[DB] Connected to PostgreSQL');
  } else {
    const dbPath = path.resolve(process.cwd(), 'data', 'sopflow.db');
    dbInstance = createSqliteAdapter(dbPath);
    console.log(`[DB] Connected to SQLite at ${dbPath}`);
  }

  const db = dbInstance;

  // Create tables idempotently
  await db.execute(`
    CREATE TABLE IF NOT EXISTS workspaces (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    )
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS sops (
      id TEXT PRIMARY KEY,
      workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      category TEXT NOT NULL,
      estimated_minutes INTEGER NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('draft', 'published')),
      creation_source TEXT NOT NULL CHECK (creation_source IN ('manual', 'claude_mcp', 'sample')),
      share_token TEXT UNIQUE,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS sop_steps (
      id TEXT PRIMARY KEY,
      sop_id TEXT NOT NULL REFERENCES sops(id) ON DELETE CASCADE,
      step_order INTEGER NOT NULL,
      title TEXT NOT NULL,
      instructions TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS procedure_runs (
      id TEXT PRIMARY KEY,
      sop_id TEXT NOT NULL REFERENCES sops(id) ON DELETE CASCADE,
      runner_name TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('in_progress', 'completed')),
      started_at TEXT NOT NULL,
      completed_at TEXT
    )
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS step_completions (
      id TEXT PRIMARY KEY,
      run_id TEXT NOT NULL REFERENCES procedure_runs(id) ON DELETE CASCADE,
      step_id TEXT NOT NULL REFERENCES sop_steps(id) ON DELETE CASCADE,
      completed INTEGER NOT NULL DEFAULT 0,
      completed_at TEXT,
      UNIQUE (run_id, step_id)
    )
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS oauth_clients (
      client_id TEXT PRIMARY KEY,
      client_secret TEXT,
      client_name TEXT NOT NULL,
      redirect_uris_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    )
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS oauth_codes (
      code TEXT PRIMARY KEY,
      client_id TEXT NOT NULL,
      workspace_id TEXT NOT NULL,
      redirect_uri TEXT NOT NULL,
      code_challenge TEXT NOT NULL,
      code_challenge_method TEXT NOT NULL,
      resource TEXT,
      expires_at TEXT NOT NULL
    )
  `);

  await seedDemoWorkspaceAndSamples(db);
  return db;
}

async function seedDemoWorkspaceAndSamples(db: DbAdapter): Promise<void> {
  const demoEmail = process.env.DEMO_EMAIL || 'demo@sopflow.app';
  const demoPassword = process.env.DEMO_PASSWORD || 'sopflow-demo-2026';
  const now = new Date().toISOString();

  const existingWs = await db.queryOne<{ id: string }>(
    'SELECT id FROM workspaces WHERE id = $1',
    [DEMO_WORKSPACE_ID]
  );

  if (!existingWs) {
    await db.execute(
      `INSERT INTO workspaces (id, name, email, password_hash, created_at)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        DEMO_WORKSPACE_ID,
        'Volopay Demo Workspace',
        demoEmail,
        hashPassword(demoPassword),
        now,
      ]
    );
  }

  const countRows = await db.query<{ cnt: number | string }>(
    'SELECT COUNT(*) AS cnt FROM sops WHERE workspace_id = $1',
    [DEMO_WORKSPACE_ID]
  );
  const existingCount = Number(countRows[0]?.cnt ?? 0);

  if (existingCount === 0) {
    for (let i = 0; i < SAMPLE_SOPS.length; i++) {
      const sample = SAMPLE_SOPS[i];
      const sopId = generateId('sop');
      const timestamp = new Date(Date.now() - (SAMPLE_SOPS.length - i) * 3600_000).toISOString();
      const shareToken = sample.status === 'published' ? generateShareToken() : null;

      await db.execute(
        `INSERT INTO sops (id, workspace_id, title, description, category, estimated_minutes, status, creation_source, share_token, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
        [
          sopId,
          DEMO_WORKSPACE_ID,
          sample.title,
          sample.description,
          sample.category,
          sample.estimated_minutes,
          sample.status,
          sample.creation_source,
          shareToken,
          timestamp,
          timestamp,
        ]
      );

      for (let s = 0; s < sample.steps.length; s++) {
        const step = sample.steps[s];
        await db.execute(
          `INSERT INTO sop_steps (id, sop_id, step_order, title, instructions, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [generateId('step'), sopId, s + 1, step.title, step.instructions, timestamp, timestamp]
        );
      }
    }
    console.log('[DB] Seeded 4 sample SOPs for demo workspace');
  }
}
