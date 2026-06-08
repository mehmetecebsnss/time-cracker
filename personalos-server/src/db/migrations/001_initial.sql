-- PersonalOS Initial Schema Migration
-- Creates tables for tasks, weeks, sessions, and sync state

-- Tasks table
CREATE TABLE IF NOT EXISTS tasks (
  id                       TEXT PRIMARY KEY,
  name                     TEXT NOT NULL,
  category                 TEXT NOT NULL,
  weekly_target_minutes    INTEGER NOT NULL,
  min_required_minutes     INTEGER NOT NULL,
  stretch_target_minutes   INTEGER,
  color                    TEXT NOT NULL,
  pomodoro_length_minutes  INTEGER NOT NULL DEFAULT 25,
  is_active                INTEGER NOT NULL DEFAULT 1,
  created_at               TEXT NOT NULL,
  updated_at               TEXT NOT NULL
);

-- Weeks table
CREATE TABLE IF NOT EXISTS weeks (
  id                        TEXT PRIMARY KEY,
  start_date                TEXT NOT NULL,
  end_date                  TEXT NOT NULL,
  total_productive_minutes  INTEGER NOT NULL DEFAULT 0,
  created_at                TEXT NOT NULL,
  updated_at                TEXT NOT NULL
);

-- Sessions table
CREATE TABLE IF NOT EXISTS sessions (
  id               TEXT PRIMARY KEY,
  task_id          TEXT NOT NULL REFERENCES tasks(id),
  week_id          TEXT NOT NULL REFERENCES weeks(id),
  start_time       TEXT NOT NULL,
  end_time         TEXT,
  duration_minutes INTEGER,
  focus_rating     INTEGER,
  notes            TEXT,
  created_at       TEXT NOT NULL,
  updated_at       TEXT NOT NULL,
  source           TEXT NOT NULL DEFAULT 'electron'
);

-- Sync state table
CREATE TABLE IF NOT EXISTS sync_state (
  key    TEXT PRIMARY KEY,
  value  TEXT NOT NULL
);

-- Create indexes for common queries
CREATE INDEX IF NOT EXISTS idx_tasks_is_active ON tasks(is_active);
CREATE INDEX IF NOT EXISTS idx_sessions_week_id ON sessions(week_id);
CREATE INDEX IF NOT EXISTS idx_sessions_task_id ON sessions(task_id);
CREATE INDEX IF NOT EXISTS idx_sessions_end_time ON sessions(end_time);
CREATE INDEX IF NOT EXISTS idx_tasks_updated_at ON tasks(updated_at);
CREATE INDEX IF NOT EXISTS idx_weeks_updated_at ON weeks(updated_at);
CREATE INDEX IF NOT EXISTS idx_sessions_updated_at ON sessions(updated_at);
