const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { getDatabase } = require('../db/database');
const { getWeekBounds, getCurrentTimestamp } = require('../utils/timeHelpers');
const logger = require('../utils/logger');
const requireAuth = require('../middleware/auth');

const router = express.Router();

// Apply auth to all week routes
router.use(requireAuth);

/**
 * GET /weeks/current
 * Get or create the current week (Monday-based)
 */
router.get('/current', (req, res) => {
  try {
    const db = getDatabase();
    const now = new Date();
    const { startDate, endDate } = getWeekBounds(now);

    // Try to find existing week
    let week = db.prepare(`
      SELECT * FROM weeks 
      WHERE start_date = ? AND end_date = ?
    `).get(startDate, endDate);

    // Create if doesn't exist
    if (!week) {
      const id = uuidv4();
      const timestamp = getCurrentTimestamp();

      const stmt = db.prepare(`
        INSERT INTO weeks (
          id, start_date, end_date, total_productive_minutes,
          created_at, updated_at
        ) VALUES (?, ?, ?, 0, ?, ?)
      `);

      stmt.run(id, startDate, endDate, timestamp, timestamp);
      week = db.prepare('SELECT * FROM weeks WHERE id = ?').get(id);
      logger.info(`Created new week: ${id} (${startDate} to ${endDate})`);
    }

    res.json(week);
  } catch (error) {
    logger.error(`Failed to get/create current week: ${error.message}`);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /weeks
 * List all weeks
 */
router.get('/', (req, res) => {
  try {
    const db = getDatabase();
    const weeks = db.prepare('SELECT * FROM weeks ORDER BY start_date DESC').all();
    res.json(weeks);
  } catch (error) {
    logger.error(`Failed to fetch weeks: ${error.message}`);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /weeks/:id/close
 * Close a week
 */
router.post('/:id/close', (req, res) => {
  try {
    const { id } = req.params;
    const db = getDatabase();

    // Check if week exists
    const week = db.prepare('SELECT * FROM weeks WHERE id = ?').get(id);
    if (!week) {
      return res.status(404).json({ error: 'Week not found' });
    }

    const timestamp = getCurrentTimestamp();
    const stmt = db.prepare('UPDATE weeks SET updated_at = ? WHERE id = ?');
    stmt.run(timestamp, id);

    const updatedWeek = db.prepare('SELECT * FROM weeks WHERE id = ?').get(id);
    logger.info(`Closed week: ${id}`);
    res.json(updatedWeek);
  } catch (error) {
    logger.error(`Failed to close week: ${error.message}`);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
