const express = require('express');
const { getDatabase } = require('../db/database');
const { getCurrentTimestamp } = require('../utils/timeHelpers');
const logger = require('../utils/logger');
const requireAuth = require('../middleware/auth');

const router = express.Router();

// Apply auth to all sync routes
router.use(requireAuth);

/**
 * POST /sync/push
 * Accept delta changes from Electron and apply with last-write-wins
 */
router.post('/push', (req, res) => {
  try {
    const { tasks = [], weeks = [], sessions = [], pushedAt } = req.body;

    if (!pushedAt) {
      return res.status(400).json({ error: 'Missing pushedAt timestamp' });
    }

    const db = getDatabase();
    const conflicts = [];
    let accepted = 0;

    // Use transaction for atomicity
    const transaction = db.transaction(() => {
      // Process tasks
      for (const task of tasks) {
        const existing = db.prepare('SELECT updated_at FROM tasks WHERE id = ?').get(task.id);
        
        if (existing && existing.updated_at > task.updated_at) {
          conflicts.push({ id: task.id, table: 'tasks', winner: 'local' });
          continue;
        }

        const stmt = db.prepare(`
          INSERT OR REPLACE INTO tasks (
            id, name, category, weekly_target_minutes, min_required_minutes,
            stretch_target_minutes, color, pomodoro_length_minutes, is_active,
            created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        stmt.run(
          task.id,
          task.name,
          task.category,
          task.weekly_target_minutes,
          task.min_required_minutes,
          task.stretch_target_minutes,
          task.color,
          task.pomodoro_length_minutes,
          task.is_active,
          task.created_at,
          task.updated_at
        );
        accepted++;
      }

      // Process weeks
      for (const week of weeks) {
        const existing = db.prepare('SELECT updated_at FROM weeks WHERE id = ?').get(week.id);
        
        if (existing && existing.updated_at > week.updated_at) {
          conflicts.push({ id: week.id, table: 'weeks', winner: 'local' });
          continue;
        }

        const stmt = db.prepare(`
          INSERT OR REPLACE INTO weeks (
            id, start_date, end_date, total_productive_minutes,
            created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?)
        `);

        stmt.run(
          week.id,
          week.start_date,
          week.end_date,
          week.total_productive_minutes,
          week.created_at,
          week.updated_at
        );
        accepted++;
      }

      // Process sessions
      for (const session of sessions) {
        const existing = db.prepare('SELECT updated_at FROM sessions WHERE id = ?').get(session.id);
        
        if (existing && existing.updated_at > session.updated_at) {
          conflicts.push({ id: session.id, table: 'sessions', winner: 'local' });
          continue;
        }

        const stmt = db.prepare(`
          INSERT OR REPLACE INTO sessions (
            id, task_id, week_id, start_time, end_time, duration_minutes,
            focus_rating, notes, created_at, updated_at, source
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        stmt.run(
          session.id,
          session.task_id,
          session.week_id,
          session.start_time,
          session.end_time,
          session.duration_minutes,
          session.focus_rating,
          session.notes,
          session.created_at,
          session.updated_at,
          session.source || 'electron'
        );
        accepted++;
      }
    });

    transaction();

    logger.info(`Push sync completed: ${accepted} records accepted, ${conflicts.length} conflicts`);
    res.json({ accepted, conflicts });
  } catch (error) {
    logger.error(`Sync push failed: ${error.message}`);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /sync/pull
 * Return delta changes since specified timestamp
 */
router.get('/pull', (req, res) => {
  try {
    const { since } = req.query;

    if (!since) {
      return res.status(400).json({ error: 'Missing since query parameter' });
    }

    const db = getDatabase();

    // Query records updated after 'since' timestamp
    const tasks = db.prepare(`
      SELECT * FROM tasks WHERE updated_at > ?
    `).all(since);

    const weeks = db.prepare(`
      SELECT * FROM weeks WHERE updated_at > ?
    `).all(since);

    const sessions = db.prepare(`
      SELECT * FROM sessions WHERE updated_at > ?
    `).all(since);

    const pulledAt = getCurrentTimestamp();

    logger.info(`Pull sync: ${tasks.length} tasks, ${weeks.length} weeks, ${sessions.length} sessions (since ${since})`);
    
    res.json({
      tasks,
      weeks,
      sessions,
      pulledAt
    });
  } catch (error) {
    logger.error(`Sync pull failed: ${error.message}`);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
