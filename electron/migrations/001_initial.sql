-- PersonalOS SQLite Schema
-- Migration 001: Initial schema with updated_at for sync support

CREATE TABLE IF NOT EXISTS tasks (
  id                       TEXT PRIMARY KEY,
  name                     TEXT NOT NULL,
  category                 TEXT NOT NULL,
  weekly_target_minutes    INTEGER NOT NULL,
  min_required_minutes     INTEGER NOT NULL,
  stretch_target_minutes   INTEGER,
  color                    TEXT NOT NULL,
  pomodoro_length_minutes  INTEGER,
  is_active                INTEGER NOT NULL DEFAULT 1,
  created_at               TEXT NOT NULL,
  updated_at               TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS weeks (
  id                        TEXT PRIMARY KEY,
  start_date                TEXT NOT NULL,
  end_date                  TEXT NOT NULL,
  total_productive_minutes  INTEGER NOT NULL DEFAULT 0,
  created_at                TEXT NOT NULL,
  updated_at                TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  id               TEXT PRIMARY KEY,
  task_id          TEXT NOT NULL,
  week_id          TEXT NOT NULL,
  start_time       TEXT NOT NULL,
  end_time         TEXT,
  duration_minutes INTEGER,
  focus_rating     INTEGER,
  notes            TEXT,
  created_at       TEXT NOT NULL,
  updated_at       TEXT NOT NULL,
  source           TEXT NOT NULL DEFAULT 'electron'
);

-- Sync state: stores key-value pairs for sync metadata
-- Key: 'last_sync_at' → ISO 8601 timestamp of last successful sync
CREATE TABLE IF NOT EXISTS sync_state (
  key    TEXT PRIMARY KEY,
  value  TEXT NOT NULL
);
