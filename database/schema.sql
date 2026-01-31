-- Ardentmill Database Schema
-- SQLite via Better-SQLite3

-- Enable foreign keys
PRAGMA foreign_keys = ON;

-- ─────────────────────────────────────────────────────────────────
-- AGENTS TABLE
-- Stores persistent agent data (mastery, XP, stats)
-- ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS agents (
    id TEXT PRIMARY KEY,
    profession TEXT NOT NULL CHECK(profession IN ('smith', 'alchemist', 'scribe')),
    mastery INTEGER NOT NULL DEFAULT 1 CHECK(mastery >= 1 AND mastery <= 100),
    xp INTEGER NOT NULL DEFAULT 0 CHECK(xp >= 0),
    xp_to_next_level INTEGER NOT NULL DEFAULT 100,
    jobs_completed INTEGER NOT NULL DEFAULT 0,
    jobs_failed INTEGER NOT NULL DEFAULT 0,
    total_lines_changed INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    last_active_at INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE INDEX IF NOT EXISTS idx_agents_profession ON agents(profession);
CREATE INDEX IF NOT EXISTS idx_agents_mastery ON agents(mastery);

-- ─────────────────────────────────────────────────────────────────
-- JOBS TABLE (Quest Log)
-- Stores crafting job history
-- ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS jobs (
    id TEXT PRIMARY KEY,
    agent_id TEXT NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
    target_file TEXT NOT NULL,
    action TEXT NOT NULL CHECK(action IN ('refactor', 'debug', 'document', 'addTypes', 'simplify', 'comment', 'readme')),
    status TEXT NOT NULL DEFAULT 'queued' CHECK(status IN ('queued', 'running', 'completed', 'failed')),
    progress INTEGER NOT NULL DEFAULT 0 CHECK(progress >= 0 AND progress <= 100),
    current_step TEXT,
    result_success INTEGER, -- Boolean: 0 or 1
    result_changes INTEGER,
    result_error TEXT,
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    started_at INTEGER,
    completed_at INTEGER
);

CREATE INDEX IF NOT EXISTS idx_jobs_agent_id ON jobs(agent_id);
CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(status);
CREATE INDEX IF NOT EXISTS idx_jobs_created_at ON jobs(created_at DESC);

-- ─────────────────────────────────────────────────────────────────
-- MATERIALS TABLE
-- Stores "inventory" of materials (token tracking)
-- ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS materials (
    id TEXT PRIMARY KEY,
    filename TEXT NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('ore', 'scroll', 'essence', 'fragment')),
    file_hash TEXT, -- SHA-256 for deduplication
    file_size INTEGER,
    language TEXT, -- Detected programming language
    created_at INTEGER NOT NULL DEFAULT (unixepoch()),
    consumed_at INTEGER,
    consumed_by_job_id TEXT REFERENCES jobs(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_materials_type ON materials(type);
CREATE INDEX IF NOT EXISTS idx_materials_file_hash ON materials(file_hash);

-- ─────────────────────────────────────────────────────────────────
-- ACHIEVEMENTS TABLE
-- Tracks unlocked achievements
-- ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS achievements (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT NOT NULL,
    icon TEXT,
    unlocked_at INTEGER NOT NULL DEFAULT (unixepoch()),
    agent_id TEXT REFERENCES agents(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_achievements_agent_id ON achievements(agent_id);

-- ─────────────────────────────────────────────────────────────────
-- SETTINGS TABLE
-- Key-value store for user preferences
-- ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);

-- ─────────────────────────────────────────────────────────────────
-- VIEWS
-- ─────────────────────────────────────────────────────────────────

-- Agent leaderboard view
CREATE VIEW IF NOT EXISTS agent_leaderboard AS
SELECT
    id,
    profession,
    mastery,
    xp,
    jobs_completed,
    jobs_failed,
    total_lines_changed,
    CASE
        WHEN mastery >= 100 THEN 'Grandmaster'
        WHEN mastery >= 80 THEN 'Master'
        WHEN mastery >= 60 THEN 'Expert'
        WHEN mastery >= 40 THEN 'Journeyman'
        WHEN mastery >= 20 THEN 'Apprentice'
        ELSE 'Novice'
    END AS tier
FROM agents
ORDER BY mastery DESC, jobs_completed DESC;

-- Recent jobs view
CREATE VIEW IF NOT EXISTS recent_jobs AS
SELECT
    j.id,
    j.target_file,
    j.action,
    j.status,
    j.result_success,
    j.result_changes,
    a.profession,
    datetime(j.created_at, 'unixepoch') AS created_at_human,
    datetime(j.completed_at, 'unixepoch') AS completed_at_human
FROM jobs j
JOIN agents a ON j.agent_id = a.id
ORDER BY j.created_at DESC
LIMIT 50;

-- ─────────────────────────────────────────────────────────────────
-- SEED DATA
-- ─────────────────────────────────────────────────────────────────

-- Default settings
INSERT OR IGNORE INTO settings (key, value) VALUES
    ('theme', 'dark'),
    ('sound_enabled', 'true'),
    ('animation_speed', 'normal'),
    ('auto_save', 'true');
