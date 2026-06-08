const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { getDatabase } = require('../db/database');
const { calcDurationMinutes, getCurrentTimestamp } = require('../utils/timeHelpers');
const logger = require('../utils/logger');
const requireAuth = require('../middleware/auth');

const router = express.Router();

// Apply auth to all session routes
router.use(requireAuth);

/**
 * GET /sessions
 * List sessions, optionally filtered by week_id
 */
router.get('/', (req, res) => {
  try {
    const { week_id } = req.query;
    const db = getDatabase();

    let sessions;
    if (week_id) {
      sessions = db.prepare(`
        SELECT * FROM sessions 
        WHERE week_id = ? 
        ORDER BY start_time DESC
      `).all(week_id);
    } else {
      sessions = db.prepare('SELECT * FROM sessions ORDER BY start_time DESC').all();
    }

    res.json(sessions);
  } catch (error) {
    logger.error(`Failed to fetch sessions: ${error.message}`);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /sessions/start
 * Start a new session
 */
router.post('/start', (req, res) => {
  try {
    const { task_id, week_id, source = 'electron' } = req.body;

    // Validate required fields
    if (!task_id || !week_id) {
      return res.status(400).json({ 
        error: 'Missing required fields: task_id, week_id' 
      });
    }

    const db = getDatabase();

    // Check for active session
    const activeSession = db.prepare(`
      SELECT * FROM sessions WHERE end_time IS NULL
    `).get();

    if (activeSession) {
      return res.status(409).json({ 
        error: 'Active session exists',
        sessionId: activeSession.id,
        taskId: activeSession.task_id
      });
    }

    // Verify task and week exist
    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(task_id);
    const week = db.prepare('SELECT * FROM weeks WHERE id = ?').get(week_id);

    if (!task) {
      return res.status(400).json({ error: 'Task not found' });
    }
    if (!week) {
      return res.status(400).json({ error: 'Week not found' });
    }

    // Create new session
    const id = uuidv4();
    const timestamp = getCurrentTimestamp();

    const stmt = db.prepare(`
      INSERT INTO sessions (
        id, task_id, week_id, start_time, end_time, duration_minutes,
        focus_rating, notes, created_at, updated_at, source
      ) VALUES (?, ?, ?, ?, NULL, NULL, NULL, NULL, ?, ?, ?)
    `);

    stmt.run(id, task_id, week_id, timestamp, timestamp, timestamp, source);

    const session = db.prepare('SELECT * FROM sessions WHERE id = ?').get(id);
    logger.info(`Started session: ${id} for task ${task_id} (source: ${source})`);
    res.status(201).json(session);
  } catch (error) {
    logger.error(`Failed to start session: ${error.message}`);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /sessions/stop
 * Stop the active session
 */
router.post('/stop', (req, res) => {
  try {
    const db = getDatabase();

    // Find active session
    const activeSession = db.prepare(`
      SELECT * FROM sessions WHERE end_time IS NULL
    `).get();

    if (!activeSession) {
      return res.status(404).json({ error: 'No active session found' });
    }

    const endTime = getCurrentTimestamp();
    const durationMinutes = calcDurationMinutes(activeSession.start_time, endTime);

    // Update session
    const stmt = db.prepare(`
      UPDATE sessions 
      SET end_time = ?, duration_minutes = ?, updated_at = ?
      WHERE id = ?
    `);

    stmt.run(endTime, durationMinutes, endTime, activeSession.id);

    const session = db.prepare('SELECT * FROM sessions WHERE id = ?').get(activeSession.id);
    logger.info(`Stopped session: ${activeSession.id} (duration: ${durationMinutes} minutes)`);
    res.json(session);
  } catch (error) {
    logger.error(`Failed to stop session: ${error.message}`);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
