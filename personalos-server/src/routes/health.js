const express = require('express');
const { getDatabase } = require('../db/database');
const logger = require('../utils/logger');

const router = express.Router();

/**
 * GET /health
 * Health check endpoint (no authentication required)
 */
router.get('/', (req, res) => {
  try {
    const db = getDatabase();
    
    // Test database connection with a simple query
    const result = db.prepare('SELECT 1 as test').get();
    
    const healthStatus = {
      status: 'ok',
      db: result && result.test === 1 ? 'connected' : 'error',
      timestamp: new Date().toISOString()
    };
    
    res.json(healthStatus);
  } catch (error) {
    logger.error(`Health check failed: ${error.message}`);
    res.status(500).json({
      status: 'error',
      db: 'disconnected',
      timestamp: new Date().toISOString()
    });
  }
});

module.exports = router;
