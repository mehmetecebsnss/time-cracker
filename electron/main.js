'use strict';

const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const { openDatabase } = require('./database');
const { SyncService } = require('./syncService');

let mainWindow;
let db; // DbWrapper from database.js
let syncService; // SyncService instance

// ─── Input Validators ─────────────────────────────────────────────────────────

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidUUID(v) {
  return typeof v === 'string' && UUID_RE.test(v);
}

function isValidISO(v) {
  if (typeof v !== 'string') return false;
  const d = new Date(v);
  return !isNaN(d.getTime());
}

function isValidFocusRating(v) {
  return v === null || v === undefined || (Number.isInteger(v) && v >= 1 && v <= 5);
}

function isValidString(v, maxLen = 200) {
  return typeof v === 'string' && v.trim().length > 0 && v.length <= maxLen;
}

function isValidMinutes(v) {
  return typeof v === 'number' && Number.isInteger(v) && v > 0 && v <= 100000;
}

// ─── Settings Helpers ─────────────────────────────────────────────────────────

function getSettingsPath() {
  return path.join(app.getPath('userData'), 'settings.json');
}

function getSettings() {
  const settingsPath = getSettingsPath();
  
  const defaults = {
    piBaseUrl: '',
    apiSecret: '',
    syncIntervalSeconds: 30,
    syncEnabled: false
  };

  try {
    if (fs.existsSync(settingsPath)) {
      const data = fs.readFileSync(settingsPath, 'utf8');
      return { ...defaults, ...JSON.parse(data) };
    }
  } catch (err) {
    console.error('❌ Failed to read settings:', err.message);
  }

  return defaults;
}

function saveSettings(settings) {
  const settingsPath = getSettingsPath();
  try {
    fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2), 'utf8');
    return true;
  } catch (err) {
    console.error('❌ Failed to save settings:', err.message);
    return false;
  }
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function now() {
  return new Date().toISOString();
}

function getMonday(date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(d.setDate(diff));
  monday.setHours(0, 0, 0, 0);
  return monday;
}

function getSunday(date) {
  const monday = getMonday(date);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  sunday.setHours(23, 59, 59, 999);
  return sunday;
}

function ensureCurrentWeek() {
  const monday   = getMonday(new Date());
  const sunday   = getSunday(new Date());
  const startISO = monday.toISOString();

  const existing = db.get('SELECT id FROM weeks WHERE start_date = ?', [startISO]);
  if (!existing) {
    const t = now();
    db.run(
      'INSERT INTO weeks (id,start_date,end_date,total_productive_minutes,created_at,updated_at) VALUES (?,?,?,0,?,?)',
      [uuidv4(), startISO, sunday.toISOString(), t, t]
    );
  }
}

// ─── Window ───────────────────────────────────────────────────────────────────

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    backgroundColor: '#0a0a0a',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
  });

  if (process.env.NODE_ENV === 'development' || !app.isPackaged) {
    mainWindow.loadURL('http://localhost:5173');
    // Only open DevTools in development
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
    // Disable DevTools in production
    mainWindow.webContents.on('devtools-opened', () => {
      mainWindow.webContents.closeDevTools();
    });
  }
}

// ─── App lifecycle ────────────────────────────────────────────────────────────

app.whenReady().then(async () => {
  const userData = app.getPath('userData');
  const dbPath   = path.join(userData, 'time-cracker.db');
  const legacyDbPath = path.join(userData, 'personalos.db'); // eski isim
  const jsonPath = path.join(userData, 'time-os-data.json'); // legacy

  // Eski personalos.db varsa time-cracker.db olarak taşı (veri kaybı olmadan)
  if (!require('fs').existsSync(dbPath) && require('fs').existsSync(legacyDbPath)) {
    require('fs').copyFileSync(legacyDbPath, dbPath);
    console.log('📦 Eski veritabanı time-cracker.db olarak taşındı');
  }

  // Eski JSON verilerini bul (time-operating-system veya PersonalOS klasöründen)
  let legacyJsonPath = jsonPath;
  if (!require('fs').existsSync(legacyJsonPath)) {
    const oldFolders = ['time-operating-system', 'PersonalOS'];
    for (const folder of oldFolders) {
      const candidate = path.join(path.dirname(userData), folder, 'time-os-data.json');
      if (require('fs').existsSync(candidate)) {
        legacyJsonPath = candidate;
        console.log(`📦 Eski JSON verisi bulundu: ${candidate}`);
        break;
      }
    }
  }

  db = await openDatabase(dbPath, legacyJsonPath);
  ensureCurrentWeek();
  
  // Initialize SyncService
  syncService = new SyncService(db, getSettings);
  syncService.start();
  
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    if (db) db.close();
    app.quit();
  }
});

app.on('before-quit', () => {
  if (db) db.save();
});

// ════════════════════════════════════════════════════════════════════════════
// IPC — Tasks
// ════════════════════════════════════════════════════════════════════════════

ipcMain.handle('tasks:getAll', () => {
  return db.all('SELECT * FROM tasks WHERE is_active = 1').map(rowToTask);
});

ipcMain.handle('tasks:create', (_e, task) => {
  const id = uuidv4();
  const t  = now();
  db.run(
    `INSERT INTO tasks
       (id,name,category,weekly_target_minutes,min_required_minutes,
        stretch_target_minutes,color,pomodoro_length_minutes,
        is_active,created_at,updated_at)
     VALUES (?,?,?,?,?,?,?,?,1,?,?)`,
    [
      id, task.name, task.category,
      task.weekly_target_minutes, task.min_required_minutes,
      task.stretch_target_minutes ?? null,
      task.color, task.pomodoro_length_minutes ?? null,
      t, t,
    ]
  );
  return rowToTask(db.get('SELECT * FROM tasks WHERE id = ?', [id]));
});

ipcMain.handle('tasks:update', (_e, id, updates) => {
  const allowed = [
    'name','category','weekly_target_minutes','min_required_minutes',
    'stretch_target_minutes','color','pomodoro_length_minutes',
  ];
  const fields = Object.keys(updates).filter(k => allowed.includes(k));
  if (!fields.length) return;

  const setClause = fields.map(f => `${f} = ?`).join(', ');
  const values    = fields.map(f => updates[f]);
  db.run(`UPDATE tasks SET ${setClause}, updated_at = ? WHERE id = ?`, [...values, now(), id]);
});

ipcMain.handle('tasks:delete', (_e, id) => {
  db.run('UPDATE tasks SET is_active = 0, updated_at = ? WHERE id = ?', [now(), id]);
});

// ════════════════════════════════════════════════════════════════════════════
// IPC — Weeks
// ════════════════════════════════════════════════════════════════════════════

ipcMain.handle('weeks:getCurrent', () => {
  ensureCurrentWeek();
  const startISO = getMonday(new Date()).toISOString();
  const row = db.get('SELECT * FROM weeks WHERE start_date = ?', [startISO]);
  return row ? rowToWeek(row) : null;
});

ipcMain.handle('weeks:close', (_e, weekId) => {
  db.run('UPDATE weeks SET updated_at = ? WHERE id = ?', [now(), weekId]);
  return { success: true };
});

ipcMain.handle('weeks:getAll', () => {
  return db.all('SELECT * FROM weeks ORDER BY start_date DESC').map(rowToWeek);
});

// ════════════════════════════════════════════════════════════════════════════
// IPC — Sessions
// ════════════════════════════════════════════════════════════════════════════

ipcMain.handle('sessions:start', (_e, taskId, weekId) => {
  const id = uuidv4();
  const t  = now();
  db.run(
    `INSERT INTO sessions
       (id,task_id,week_id,start_time,end_time,duration_minutes,
        focus_rating,notes,created_at,updated_at,source)
     VALUES (?,?,?,?,NULL,NULL,NULL,NULL,?,?,'electron')`,
    [id, taskId, weekId, t, t, t]
  );
  return rowToSession(db.get('SELECT * FROM sessions WHERE id = ?', [id]));
});

ipcMain.handle('sessions:stop', (_e, sessionId, focusRating, notes, endTimeOverride) => {
  if (!isValidUUID(sessionId)) throw new Error('Invalid sessionId');
  if (!isValidFocusRating(focusRating)) throw new Error('focusRating must be 1–5 or null');
  if (endTimeOverride && !isValidISO(endTimeOverride)) throw new Error('Invalid endTimeOverride');

  const session = db.get('SELECT * FROM sessions WHERE id = ?', [sessionId]);
  if (!session) return null;

  const endTime = endTimeOverride ? new Date(endTimeOverride) : new Date();
  const durationMinutes = Math.max(1, Math.floor((endTime - new Date(session.start_time)) / 60000));
  const endISO          = endTime.toISOString();
  const t               = now();

  // Atomic transaction
  db.run('BEGIN');
  try {
    db.run(
      'UPDATE sessions SET end_time=?,duration_minutes=?,focus_rating=?,notes=?,updated_at=? WHERE id=?',
      [endISO, durationMinutes, focusRating ?? null, notes ?? null, t, sessionId]
    );
    db.run(
      'UPDATE weeks SET total_productive_minutes = total_productive_minutes + ?, updated_at = ? WHERE id = ?',
      [durationMinutes, t, session.week_id]
    );
    db.run('COMMIT');
  } catch (err) {
    db.run('ROLLBACK');
    throw err;
  }

  return { sessionId, durationMinutes, endTime: endISO };
});

ipcMain.handle('sessions:getByWeek', (_e, weekId) => {
  return db.all(
    `SELECT s.*, t.name AS task_name, t.category
     FROM sessions s LEFT JOIN tasks t ON t.id = s.task_id
     WHERE s.week_id = ? AND s.duration_minutes IS NOT NULL
     ORDER BY s.start_time DESC`,
    [weekId]
  ).map(rowToSession);
});

ipcMain.handle('sessions:getByTask', (_e, taskId, weekId) => {
  const row = db.get(
    `SELECT COALESCE(SUM(duration_minutes),0) AS total
     FROM sessions WHERE task_id=? AND week_id=? AND duration_minutes IS NOT NULL AND is_deleted=0`,
    [taskId, weekId]
  );
  return row ? (row.total || 0) : 0;
});

ipcMain.handle('sessions:createManual', (_e, taskId, weekId, startTime, endTime, focusRating, notes) => {
  if (!isValidUUID(taskId)) throw new Error('Invalid taskId');
  if (!isValidUUID(weekId)) throw new Error('Invalid weekId');
  if (!isValidISO(startTime)) throw new Error('Invalid startTime');
  if (!isValidISO(endTime)) throw new Error('Invalid endTime');
  if (!isValidFocusRating(focusRating)) throw new Error('focusRating must be 1–5 or null');

  const id = uuidv4();
  const t  = now();
  
  const startDate = new Date(startTime);
  const endDate = new Date(endTime);
  const durationMinutes = Math.floor((endDate - startDate) / 60000);
  
  if (durationMinutes <= 0) throw new Error('End time must be after start time');
  if (durationMinutes > 1440) throw new Error('Session cannot be longer than 24 hours');

  // Verify task and week exist
  const task = db.get('SELECT id FROM tasks WHERE id = ? AND is_active = 1', [taskId]);
  if (!task) throw new Error('Task not found');
  const week = db.get('SELECT id FROM weeks WHERE id = ?', [weekId]);
  if (!week) throw new Error('Week not found');

  db.run('BEGIN');
  try {
    db.run(
      `INSERT INTO sessions
         (id,task_id,week_id,start_time,end_time,duration_minutes,
          focus_rating,notes,created_at,updated_at,source)
       VALUES (?,?,?,?,?,?,?,?,?,?,'electron')`,
      [id, taskId, weekId, startTime, endTime, durationMinutes, 
       focusRating ?? null, notes ?? null, t, t]
    );
    db.run(
      'UPDATE weeks SET total_productive_minutes = total_productive_minutes + ?, updated_at = ? WHERE id = ?',
      [durationMinutes, t, weekId]
    );
    db.run('COMMIT');
  } catch (err) {
    db.run('ROLLBACK');
    throw err;
  }
  
  return rowToSession(db.get('SELECT * FROM sessions WHERE id = ?', [id]));
});

ipcMain.handle('sessions:getLastByTask', (_e, taskId, weekId) => {
  const row = db.get(
    `SELECT * FROM sessions
     WHERE task_id = ? AND week_id = ? AND duration_minutes IS NOT NULL AND is_deleted = 0
     ORDER BY end_time DESC LIMIT 1`,
    [taskId, weekId]
  );
  return row ? rowToSession(row) : null;
});

// Soft-delete the most recent completed session for a task this week.
ipcMain.handle('sessions:deleteLastByTask', (_e, taskId, weekId) => {
  if (!isValidUUID(taskId)) throw new Error('Invalid taskId');
  if (!isValidUUID(weekId)) throw new Error('Invalid weekId');

  const session = db.get(
    `SELECT * FROM sessions
     WHERE task_id=? AND week_id=? AND duration_minutes IS NOT NULL AND is_deleted=0
     ORDER BY end_time DESC LIMIT 1`,
    [taskId, weekId]
  );
  if (!session) return { deleted: null, hasMore: false, hasDeleted: false };

  const t = now();
  db.run('BEGIN');
  try {
    db.run('UPDATE sessions SET is_deleted=1, updated_at=? WHERE id=?', [t, session.id]);
    db.run(
      'UPDATE weeks SET total_productive_minutes = total_productive_minutes - ?, updated_at=? WHERE id=?',
      [session.duration_minutes, t, session.week_id]
    );
    db.run('COMMIT');
  } catch (err) {
    db.run('ROLLBACK');
    throw err;
  }

  const remaining = db.get(
    `SELECT COUNT(*) AS cnt FROM sessions
     WHERE task_id=? AND week_id=? AND duration_minutes IS NOT NULL AND is_deleted=0`,
    [taskId, weekId]
  );
  const moreDeleted = db.get(
    `SELECT COUNT(*) AS cnt FROM sessions
     WHERE task_id=? AND week_id=? AND duration_minutes IS NOT NULL AND is_deleted=1`,
    [taskId, weekId]
  );

  return {
    deleted: rowToSession(session),
    hasMore: (remaining?.cnt ?? 0) > 0,
    hasDeleted: (moreDeleted?.cnt ?? 0) > 0,
  };
});

// Restore the most recently soft-deleted session for a task this week.
ipcMain.handle('sessions:restoreLastDeleted', (_e, taskId, weekId) => {
  if (!isValidUUID(taskId)) throw new Error('Invalid taskId');
  if (!isValidUUID(weekId)) throw new Error('Invalid weekId');

  const session = db.get(
    `SELECT * FROM sessions
     WHERE task_id=? AND week_id=? AND duration_minutes IS NOT NULL AND is_deleted=1
     ORDER BY updated_at DESC LIMIT 1`,
    [taskId, weekId]
  );
  if (!session) return { restored: null };

  const t = now();
  db.run('BEGIN');
  try {
    db.run('UPDATE sessions SET is_deleted=0, updated_at=? WHERE id=?', [t, session.id]);
    db.run(
      'UPDATE weeks SET total_productive_minutes = total_productive_minutes + ?, updated_at=? WHERE id=?',
      [session.duration_minutes, t, session.week_id]
    );
    db.run('COMMIT');
  } catch (err) {
    db.run('ROLLBACK');
    throw err;
  }

  return { restored: rowToSession(session) };
});

ipcMain.handle('sessions:update', (_e, sessionId, updates) => {
  if (!isValidUUID(sessionId)) throw new Error('Invalid sessionId');

  const session = db.get('SELECT * FROM sessions WHERE id = ?', [sessionId]);
  if (!session) throw new Error('Session not found');

  const newStartTime = updates.start_time ?? session.start_time;
  const newEndTime   = updates.end_time   ?? session.end_time;

  if (!newEndTime) throw new Error('end_time required');
  if (!isValidISO(newStartTime)) throw new Error('Invalid start_time');
  if (!isValidISO(newEndTime)) throw new Error('Invalid end_time');

  const oldDuration = session.duration_minutes ?? 0;
  const newDuration = Math.max(1, Math.floor(
    (new Date(newEndTime) - new Date(newStartTime)) / 60000
  ));
  if (newDuration > 1440) throw new Error('Session cannot be longer than 24 hours');
  const diff = newDuration - oldDuration;
  const t = now();

  db.run('BEGIN');
  try {
    db.run(
      `UPDATE sessions SET start_time=?, end_time=?, duration_minutes=?, updated_at=? WHERE id=?`,
      [newStartTime, newEndTime, newDuration, t, sessionId]
    );
    if (diff !== 0) {
      db.run(
        'UPDATE weeks SET total_productive_minutes = total_productive_minutes + ?, updated_at = ? WHERE id = ?',
        [diff, t, session.week_id]
      );
    }
    db.run('COMMIT');
  } catch (err) {
    db.run('ROLLBACK');
    throw err;
  }

  return rowToSession(db.get('SELECT * FROM sessions WHERE id = ?', [sessionId]));
});

// ════════════════════════════════════════════════════════════════════════════
// IPC — Analytics
// ════════════════════════════════════════════════════════════════════════════

ipcMain.handle('analytics:lifetime', () => {
  const byTask = db.all(
    `SELECT t.id, t.name, t.category, t.color,
            t.weekly_target_minutes,
            COALESCE(SUM(s.duration_minutes),0) AS total_minutes,
            COUNT(DISTINCT s.week_id) AS weeks_active,
            AVG(CASE WHEN s.focus_rating IS NOT NULL THEN CAST(s.focus_rating AS REAL) END) AS avg_focus
     FROM tasks t
     LEFT JOIN sessions s ON s.task_id=t.id AND s.duration_minutes IS NOT NULL AND s.is_deleted=0
     GROUP BY t.id
     ORDER BY total_minutes DESC`
  );

  const byCategory = db.all(
    `SELECT t.category,
            COALESCE(SUM(s.duration_minutes),0) AS total_minutes,
            AVG(CASE WHEN s.focus_rating IS NOT NULL THEN CAST(s.focus_rating AS REAL) END) AS avg_focus
     FROM sessions s LEFT JOIN tasks t ON t.id=s.task_id
     WHERE s.duration_minutes IS NOT NULL AND s.is_deleted=0 GROUP BY t.category
     ORDER BY total_minutes DESC`
  );

  // Total weeks tracked
  const weekCount = db.get(`SELECT COUNT(*) AS cnt FROM weeks`) || { cnt: 0 };

  return { byTask, byCategory, totalWeeks: weekCount.cnt || 0 };
});

ipcMain.handle('analytics:weekly', (_e, weekId) => {
  return db.all(
    `SELECT t.id, t.name, t.category, t.color, t.weekly_target_minutes,
            COALESCE(SUM(s.duration_minutes),0) AS actual_minutes,
            AVG(CASE WHEN s.focus_rating IS NOT NULL THEN CAST(s.focus_rating AS REAL) END) AS avg_focus
     FROM tasks t
     LEFT JOIN sessions s ON s.task_id=t.id AND s.week_id=? AND s.duration_minutes IS NOT NULL AND s.is_deleted=0
     WHERE t.is_active=1 GROUP BY t.id`,
    [weekId]
  );
});

// ════════════════════════════════════════════════════════════════════════════
// Row mappers
// ════════════════════════════════════════════════════════════════════════════

function rowToTask(r) {
  if (!r) return null;
  return {
    id:                      r.id,
    name:                    r.name,
    category:                r.category,
    weekly_target_minutes:   r.weekly_target_minutes,
    min_required_minutes:    r.min_required_minutes,
    stretch_target_minutes:  r.stretch_target_minutes ?? null,
    color:                   r.color,
    pomodoro_length_minutes: r.pomodoro_length_minutes,
    is_active:               r.is_active === 1 || r.is_active === true,
    created_at:              r.created_at,
    updated_at:              r.updated_at,
  };
}

function rowToWeek(r) {
  if (!r) return null;
  return {
    id:                       r.id,
    start_date:               r.start_date,
    end_date:                 r.end_date,
    total_productive_minutes: r.total_productive_minutes,
    created_at:               r.created_at,
    updated_at:               r.updated_at,
  };
}

function rowToSession(r) {
  if (!r) return null;
  return {
    id:               r.id,
    task_id:          r.task_id,
    week_id:          r.week_id,
    start_time:       r.start_time,
    end_time:         r.end_time   ?? null,
    duration_minutes: r.duration_minutes ?? null,
    focus_rating:     r.focus_rating     ?? null,
    notes:            r.notes            ?? null,
    is_deleted:       r.is_deleted === 1 || r.is_deleted === true,
    created_at:       r.created_at,
    updated_at:       r.updated_at,
    source:           r.source || 'electron',
    task_name:        r.task_name ?? undefined,
    category:         r.category  ?? undefined,
  };
}

console.log('🚀 Time Cracker started (SQLite/sql.js mode)');
