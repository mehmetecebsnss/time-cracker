'use strict';

/**
 * PersonalOS — SQLite via sql.js (pure JS, no native build required)
 *
 * sql.js keeps the DB in memory and we persist it to disk manually.
 * This gives us the full SQL feature set without needing Visual Studio / node-gyp.
 */

const path = require('path');
const fs   = require('fs');

// sql.js is a CommonJS package bundled as a single file
let initSqlJs;
try {
  initSqlJs = require('sql.js');
} catch (e) {
  // Fallback: try the dist bundle (some packaging setups)
  initSqlJs = require('sql.js/dist/sql-asm.js');
}

const SCHEMA_SQL = `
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
  source           TEXT NOT NULL DEFAULT 'electron',
  is_deleted       INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS sync_state (
  key    TEXT PRIMARY KEY,
  value  TEXT NOT NULL
);
`;

/**
 * Migrate data from legacy time-os-data.json into the sql.js Database.
 * Safe to call multiple times (INSERT OR IGNORE).
 */
function migrateFromJSON(db, jsonPath) {
  if (!fs.existsSync(jsonPath)) return;

  let data;
  try {
    data = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  } catch (err) {
    console.error('❌ Could not parse legacy JSON, skipping migration:', err.message);
    return;
  }

  const now = new Date().toISOString();

  try {
    db.run('BEGIN');

    for (const t of (data.tasks || [])) {
      db.run(
        `INSERT OR IGNORE INTO tasks
          (id,name,category,weekly_target_minutes,min_required_minutes,
           stretch_target_minutes,color,pomodoro_length_minutes,
           is_active,created_at,updated_at)
         VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
        [
          t.id, t.name, t.category,
          t.weekly_target_minutes, t.min_required_minutes,
          t.stretch_target_minutes ?? null,
          t.color, t.pomodoro_length_minutes ?? null,
          t.is_active === false ? 0 : 1,
          t.created_at || now,
          t.updated_at || t.created_at || now,
        ]
      );
    }

    for (const w of (data.weeks || [])) {
      db.run(
        `INSERT OR IGNORE INTO weeks
          (id,start_date,end_date,total_productive_minutes,created_at,updated_at)
         VALUES (?,?,?,?,?,?)`,
        [
          w.id, w.start_date, w.end_date,
          w.total_productive_minutes || 0,
          w.created_at || now,
          w.updated_at || w.created_at || now,
        ]
      );
    }

    for (const s of (data.sessions || [])) {
      db.run(
        `INSERT OR IGNORE INTO sessions
          (id,task_id,week_id,start_time,end_time,duration_minutes,
           focus_rating,notes,created_at,updated_at,source)
         VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
        [
          s.id, s.task_id, s.week_id, s.start_time,
          s.end_time ?? null, s.duration_minutes ?? null,
          s.focus_rating ?? null, s.notes ?? null,
          s.created_at || now,
          s.updated_at || s.created_at || now,
          s.source || 'electron',
        ]
      );
    }

    db.run('COMMIT');

    const taskCount    = (data.tasks    || []).length;
    const weekCount    = (data.weeks    || []).length;
    const sessionCount = (data.sessions || []).length;
    console.log(`✅ Migration complete: ${taskCount} tasks, ${weekCount} weeks, ${sessionCount} sessions`);

    // Rename JSON so migration won't run again
    fs.renameSync(jsonPath, jsonPath + '.backup');
    console.log('📦 Legacy JSON backed up to:', jsonPath + '.backup');
  } catch (err) {
    db.run('ROLLBACK');
    console.error('❌ Migration failed:', err.message);
  }
}

/**
 * Open (or create) the SQLite database.
 * Returns a wrapper object that exposes:
 *   .run(sql, params)    → void
 *   .get(sql, params)    → first row as plain object | undefined
 *   .all(sql, params)    → array of plain objects
 *   .exec(sql)           → void (multi-statement)
 *   .save()              → persist to disk
 *   .close()             → export + close
 *
 * @param {string} dbPath   — full path for the .db file
 * @param {string} jsonPath — path of legacy time-os-data.json (may not exist)
 * @returns {Promise<DbWrapper>}
 */
async function openDatabase(dbPath, jsonPath) {
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });

  const SQL = await initSqlJs();

  // Load existing db file or start fresh
  let sqlDb;
  if (fs.existsSync(dbPath)) {
    const fileBuffer = fs.readFileSync(dbPath);
    sqlDb = new SQL.Database(fileBuffer);
  } else {
    sqlDb = new SQL.Database();
  }

  // Apply schema
  sqlDb.run(SCHEMA_SQL);

  // ── Column migrations (safe, idempotent) ──────────────────────────────────
  // Fix: pomodoro_length_minutes was NOT NULL DEFAULT 25 in older builds.
  // SQLite can't ALTER COLUMN, so we recreate the table preserving all data.
  try {
    const colInfo = sqlDb.exec("PRAGMA table_info(tasks)");
    if (colInfo && colInfo.length > 0) {
      const cols = colInfo[0].values; // [[cid, name, type, notnull, dflt_value, pk], ...]
      const pomCol = cols.find(c => c[1] === 'pomodoro_length_minutes');
      // If column exists and is NOT NULL (notnull === 1), rebuild the table
      if (pomCol && pomCol[3] === 1) {
        console.log('🔧 Migrating pomodoro_length_minutes to allow NULL...');
        sqlDb.run(`
          CREATE TABLE tasks_new (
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
          INSERT INTO tasks_new SELECT
            id, name, category, weekly_target_minutes, min_required_minutes,
            stretch_target_minutes, color,
            pomodoro_length_minutes,
            is_active, created_at, updated_at
          FROM tasks;
          DROP TABLE tasks;
          ALTER TABLE tasks_new RENAME TO tasks;
        `);
        console.log('✅ pomodoro_length_minutes column migration complete');
      }
    }
  } catch (migErr) {
    console.error('❌ Column migration error (non-fatal):', migErr.message);
  }

  // ── sessions.is_deleted column migration ──────────────────────────────────
  try {
    const sesColInfo = sqlDb.exec("PRAGMA table_info(sessions)");
    if (sesColInfo && sesColInfo.length > 0) {
      const hasDel = sesColInfo[0].values.some(c => c[1] === 'is_deleted');
      if (!hasDel) {
        sqlDb.run('ALTER TABLE sessions ADD COLUMN is_deleted INTEGER NOT NULL DEFAULT 0');
        console.log('✅ sessions.is_deleted column added');
      }
    }
  } catch (migErr) {
    console.error('❌ sessions migration error (non-fatal):', migErr.message);
  }

  // ── Performance indexes ───────────────────────────────────────────────────
  try {
    sqlDb.run(`
      CREATE INDEX IF NOT EXISTS idx_sessions_task_week ON sessions(task_id, week_id);
      CREATE INDEX IF NOT EXISTS idx_sessions_updated_at ON sessions(updated_at);
      CREATE INDEX IF NOT EXISTS idx_tasks_updated_at ON tasks(updated_at);
      CREATE INDEX IF NOT EXISTS idx_sessions_deleted ON sessions(is_deleted);
    `);
  } catch (idxErr) {
    console.error('❌ Index creation error (non-fatal):', idxErr.message);
  }

  // Migrate legacy JSON
  if (jsonPath) migrateFromJSON(sqlDb, jsonPath);

  // Persist to disk immediately after setup
  persistDb(sqlDb, dbPath);

  const wrapper = createWrapper(sqlDb, dbPath);
  console.log('🗄️  SQLite database open:', dbPath);
  return wrapper;
}

/**
 * Write the in-memory DB to disk.
 */
function persistDb(sqlDb, dbPath) {
  try {
    const exported = sqlDb.export();
    // sql.js export() returns a Uint8Array
    const buffer = exported instanceof Uint8Array
      ? Buffer.from(exported)
      : Buffer.from(exported.buffer || exported);
    fs.writeFileSync(dbPath, buffer);
  } catch (err) {
    console.error('❌ Failed to persist database:', err.message);
  }
}

/**
 * Create a thin wrapper around sql.js that mimics a sync-style API
 * and auto-saves after writes.
 */
function createWrapper(sqlDb, dbPath) {
  // sql.js returns results as [{columns:[...], values:[[...],...]}]
  function toObjects(results) {
    if (!results || results.length === 0) return [];
    const { columns, values } = results[0];
    return values.map(row => {
      const obj = {};
      columns.forEach((col, i) => { obj[col] = row[i]; });
      return obj;
    });
  }

  const wrapper = {
    /** Execute a write statement (INSERT/UPDATE/DELETE/CREATE). */
    run(sql, params = []) {
      sqlDb.run(sql, params);
      persistDb(sqlDb, dbPath);
    },

    /** Execute multiple statements at once (no params). */
    exec(sql) {
      sqlDb.run(sql);
      persistDb(sqlDb, dbPath);
    },

    /** Return the first matching row as a plain object, or undefined. */
    get(sql, params = []) {
      const results = sqlDb.exec(sql, params);
      const rows = toObjects(results);
      return rows[0];
    },

    /** Return all matching rows as plain objects. */
    all(sql, params = []) {
      const results = sqlDb.exec(sql, params);
      return toObjects(results);
    },

    /** Manually force a save (used on quit). */
    save() {
      persistDb(sqlDb, dbPath);
    },

    /** Save and release memory. */
    close() {
      persistDb(sqlDb, dbPath);
      sqlDb.close();
    },
  };

  return wrapper;
}

module.exports = { openDatabase };
