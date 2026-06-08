const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { getDatabase } = require('../db/database');
const { getCurrentTimestamp } = require('../utils/timeHelpers');
const logger = require('../utils/logger');
const requireAuth = require('../middleware/auth');

const router = express.Router();

// Apply auth to all task routes
router.use(requireAuth);

/**
 * GET /tasks
 * List all active tasks
 */
router.get('/', (req, res) => {
  try {
    const db = getDatabase();
    const tasks = db.prepare('SELECT * FROM tasks WHERE is_active = 1 ORDER BY created_at').all();
    res.json(tasks);
  } catch (error) {
    logger.error(`Failed to fetch tasks: ${error.message}`);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /tasks
 * Create a new task
 */
router.post('/', (req, res) => {
  try {
    const {
      name,
      category,
      weekly_target_minutes,
      min_required_minutes,
      stretch_target_minutes,
      color,
      pomodoro_length_minutes
    } = req.body;

    // Validate required fields
    if (!name || !category || weekly_target_minutes === undefined || 
        min_required_minutes === undefined || !color) {
      return res.status(400).json({ 
        error: 'Missing required fields: name, category, weekly_target_minutes, min_required_minutes, color' 
      });
    }

    const db = getDatabase();
    const id = uuidv4();
    const timestamp = getCurrentTimestamp();

    const stmt = db.prepare(`
      INSERT INTO tasks (
        id, name, category, weekly_target_minutes, min_required_minutes,
        stretch_target_minutes, color, pomodoro_length_minutes, is_active,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
    `);

    stmt.run(
      id,
      name,
      category,
      weekly_target_minutes,
      min_required_minutes,
      stretch_target_minutes || null,
      color,
      pomodoro_length_minutes || 25,
      timestamp,
      timestamp
    );

    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
    logger.info(`Created task: ${id} (${name})`);
    res.status(201).json(task);
  } catch (error) {
    logger.error(`Failed to create task: ${error.message}`);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * PUT /tasks/:id
 * Update an existing task
 */
router.put('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const {
      name,
      category,
      weekly_target_minutes,
      min_required_minutes,
      stretch_target_minutes,
      color,
      pomodoro_length_minutes,
      is_active
    } = req.body;

    const db = getDatabase();
    
    // Check if task exists
    const existing = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const timestamp = getCurrentTimestamp();

    const stmt = db.prepare(`
      UPDATE tasks
      SET name = COALESCE(?, name),
          category = COALESCE(?, category),
          weekly_target_minutes = COALESCE(?, weekly_target_minutes),
          min_required_minutes = COALESCE(?, min_required_minutes),
          stretch_target_minutes = COALESCE(?, stretch_target_minutes),
          color = COALESCE(?, color),
          pomodoro_length_minutes = COALESCE(?, pomodoro_length_minutes),
          is_active = COALESCE(?, is_active),
          updated_at = ?
      WHERE id = ?
    `);

    stmt.run(
      name || null,
      category || null,
      weekly_target_minutes !== undefined ? weekly_target_minutes : null,
      min_required_minutes !== undefined ? min_required_minutes : null,
      stretch_target_minutes !== undefined ? stretch_target_minutes : null,
      color || null,
      pomodoro_length_minutes !== undefined ? pomodoro_length_minutes : null,
      is_active !== undefined ? is_active : null,
      timestamp,
      id
    );

    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
    logger.info(`Updated task: ${id}`);
    res.json(task);
  } catch (error) {
    logger.error(`Failed to update task: ${error.message}`);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * DELETE /tasks/:id
 * Soft delete a task (set is_active = 0)
 */
router.delete('/:id', (req, res) => {
  try {
    const { id } = req.params;
    const db = getDatabase();
    
    // Check if task exists
    const existing = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const timestamp = getCurrentTimestamp();
    const stmt = db.prepare('UPDATE tasks SET is_active = 0, updated_at = ? WHERE id = ?');
    stmt.run(timestamp, id);

    logger.info(`Soft deleted task: ${id}`);
    res.json({ message: 'Task deleted successfully', id });
  } catch (error) {
    logger.error(`Failed to delete task: ${error.message}`);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
