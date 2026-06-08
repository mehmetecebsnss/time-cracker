/**
 * PersonalOS Server - Main entry point
 * Raspberry Pi backend with Express REST API and Telegram Bot
 */

require('dotenv').config();
const express = require('express');
const { initDatabase } = require('./db/database');
const logger = require('./utils/logger');

// Route imports
const healthRouter = require('./routes/health');
const tasksRouter = require('./routes/tasks');
const weeksRouter = require('./routes/weeks');
const sessionsRouter = require('./routes/sessions');
const syncRouter = require('./routes/sync');

// Validate required environment variables
const requiredEnvVars = ['TELEGRAM_BOT_TOKEN', 'API_SECRET'];
const missingVars = requiredEnvVars.filter(varName => !process.env[varName]);

if (missingVars.length > 0) {
  logger.error(`Missing required environment variables: ${missingVars.join(', ')}`);
  logger.error('Please configure your .env file with all required variables');
  process.exit(1);
}

// Configuration
const PORT = process.env.PORT || 3001;
const DB_PATH = process.env.DB_PATH || './data/personalos.db';

// Initialize Express app
const app = express();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// CORS for Tailscale internal network
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  
  next();
});

// Request logging
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path} from ${req.ip}`);
  next();
});

// Mount routes
app.use('/health', healthRouter);
app.use('/tasks', tasksRouter);
app.use('/weeks', weeksRouter);
app.use('/sessions', sessionsRouter);
app.use('/sync', syncRouter);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Error handler
app.use((err, req, res, next) => {
  logger.error(`Unhandled error: ${err.message}`);
  res.status(500).json({ error: 'Internal server error' });
});

// Initialize database and start server
(async () => {
  try {
    // Initialize database
    logger.info('Initializing database...');
    initDatabase(DB_PATH);
    logger.info('Database initialized successfully');

    // Initialize Telegram Bot
    logger.info('Initializing Telegram bot...');
    const { startBot } = require('./bot/botHandler');
    startBot();
    logger.info('Telegram bot started successfully');

    // Start Express server
    app.listen(PORT, () => {
      logger.info(`PersonalOS Server listening on port ${PORT}`);
      logger.info(`Health check available at: http://localhost:${PORT}/health`);
    });
  } catch (error) {
    logger.error(`Failed to start server: ${error.message}`);
    process.exit(1);
  }
})();

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully...');
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully...');
  process.exit(0);
});
