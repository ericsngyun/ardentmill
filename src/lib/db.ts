/**
 * Ardentmill Database Connection
 *
 * Uses Better-SQLite3 for synchronous, high-performance SQLite access.
 * This module is SERVER-ONLY - do not import from client components.
 */

import Database from 'better-sqlite3';
import { readFileSync, existsSync, mkdirSync } from 'fs';
import { dirname, resolve } from 'path';

// Database path from environment or default
const DB_PATH = process.env.DATABASE_PATH || './database/ardentmill.db';
const SCHEMA_PATH = resolve(process.cwd(), 'database/schema.sql');

let db: Database.Database | null = null;

/**
 * Get or create the database connection
 */
export function getDatabase(): Database.Database {
  if (db) return db;

  // Ensure directory exists
  const dbDir = dirname(resolve(process.cwd(), DB_PATH));
  if (!existsSync(dbDir)) {
    mkdirSync(dbDir, { recursive: true });
  }

  // Create connection
  db = new Database(resolve(process.cwd(), DB_PATH));

  // Enable foreign keys and WAL mode for better concurrency
  db.pragma('foreign_keys = ON');
  db.pragma('journal_mode = WAL');

  // Initialize schema if needed
  initializeSchema(db);

  return db;
}

/**
 * Initialize database schema
 */
function initializeSchema(database: Database.Database): void {
  // Check if tables exist
  const tablesExist = database
    .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='agents'")
    .get();

  if (!tablesExist) {
    console.log('[DB] Initializing database schema...');

    if (existsSync(SCHEMA_PATH)) {
      const schema = readFileSync(SCHEMA_PATH, 'utf-8');
      database.exec(schema);
      console.log('[DB] Schema initialized successfully');
    } else {
      console.warn('[DB] Schema file not found at', SCHEMA_PATH);
    }
  }
}

/**
 * Close the database connection
 */
export function closeDatabase(): void {
  if (db) {
    db.close();
    db = null;
  }
}

// ─────────────────────────────────────────────────────────────────
// AGENT QUERIES
// ─────────────────────────────────────────────────────────────────

export interface DbAgent {
  id: string;
  profession: 'smith' | 'alchemist' | 'scribe';
  mastery: number;
  xp: number;
  xp_to_next_level: number;
  jobs_completed: number;
  jobs_failed: number;
  total_lines_changed: number;
  created_at: number;
  last_active_at: number;
}

/**
 * Save or update an agent
 */
export function saveAgent(agent: DbAgent): void {
  const db = getDatabase();

  const stmt = db.prepare(`
    INSERT INTO agents (
      id, profession, mastery, xp, xp_to_next_level,
      jobs_completed, jobs_failed, total_lines_changed,
      created_at, last_active_at
    ) VALUES (
      @id, @profession, @mastery, @xp, @xp_to_next_level,
      @jobs_completed, @jobs_failed, @total_lines_changed,
      @created_at, @last_active_at
    )
    ON CONFLICT(id) DO UPDATE SET
      mastery = @mastery,
      xp = @xp,
      xp_to_next_level = @xp_to_next_level,
      jobs_completed = @jobs_completed,
      jobs_failed = @jobs_failed,
      total_lines_changed = @total_lines_changed,
      last_active_at = @last_active_at
  `);

  stmt.run(agent);
}

/**
 * Get an agent by ID
 */
export function getAgent(id: string): DbAgent | undefined {
  const db = getDatabase();
  return db.prepare('SELECT * FROM agents WHERE id = ?').get(id) as DbAgent | undefined;
}

/**
 * Get all agents
 */
export function getAllAgents(): DbAgent[] {
  const db = getDatabase();
  return db.prepare('SELECT * FROM agents ORDER BY mastery DESC').all() as DbAgent[];
}

// ─────────────────────────────────────────────────────────────────
// JOB QUERIES
// ─────────────────────────────────────────────────────────────────

export interface DbJob {
  id: string;
  agent_id: string;
  target_file: string;
  action: string;
  status: 'queued' | 'running' | 'completed' | 'failed';
  progress: number;
  current_step: string | null;
  result_success: number | null;
  result_changes: number | null;
  result_error: string | null;
  created_at: number;
  started_at: number | null;
  completed_at: number | null;
}

/**
 * Create a new job
 */
export function createJob(job: Omit<DbJob, 'created_at'>): void {
  const db = getDatabase();

  const stmt = db.prepare(`
    INSERT INTO jobs (
      id, agent_id, target_file, action, status,
      progress, current_step, started_at
    ) VALUES (
      @id, @agent_id, @target_file, @action, @status,
      @progress, @current_step, @started_at
    )
  `);

  stmt.run(job);
}

/**
 * Update job status and progress
 */
export function updateJob(
  id: string,
  updates: Partial<Pick<DbJob, 'status' | 'progress' | 'current_step' | 'result_success' | 'result_changes' | 'result_error' | 'completed_at'>>
): void {
  const db = getDatabase();

  const fields = Object.keys(updates)
    .map((key) => `${key} = @${key}`)
    .join(', ');

  const stmt = db.prepare(`UPDATE jobs SET ${fields} WHERE id = @id`);
  stmt.run({ id, ...updates });
}

/**
 * Get recent jobs
 */
export function getRecentJobs(limit = 50): DbJob[] {
  const db = getDatabase();
  return db
    .prepare('SELECT * FROM jobs ORDER BY created_at DESC LIMIT ?')
    .all(limit) as DbJob[];
}

/**
 * Get jobs by agent
 */
export function getJobsByAgent(agentId: string): DbJob[] {
  const db = getDatabase();
  return db
    .prepare('SELECT * FROM jobs WHERE agent_id = ? ORDER BY created_at DESC')
    .all(agentId) as DbJob[];
}

// ─────────────────────────────────────────────────────────────────
// SETTINGS QUERIES
// ─────────────────────────────────────────────────────────────────

/**
 * Get a setting value
 */
export function getSetting(key: string): string | undefined {
  const db = getDatabase();
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key) as
    | { value: string }
    | undefined;
  return row?.value;
}

/**
 * Set a setting value
 */
export function setSetting(key: string, value: string): void {
  const db = getDatabase();

  const stmt = db.prepare(`
    INSERT INTO settings (key, value, updated_at)
    VALUES (?, ?, unixepoch())
    ON CONFLICT(key) DO UPDATE SET
      value = excluded.value,
      updated_at = excluded.updated_at
  `);

  stmt.run(key, value);
}

/**
 * Get all settings
 */
export function getAllSettings(): Record<string, string> {
  const db = getDatabase();
  const rows = db.prepare('SELECT key, value FROM settings').all() as {
    key: string;
    value: string;
  }[];

  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}
