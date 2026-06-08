const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');
const logger = require('../utils/logger');

let db = null;

/**
 * Initialize the database connection and schema
 * @param {string} dbPath - Path to the SQLite database file
 * @returns {Database} - The database instance
 */
function initDatabase(dbPath) {
  try {
    // Ensure the data directory exists
    const dataDir = path.dirname(dbPath);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
      logger.info(`Created data directory: ${dataDir}`);
    }

    // Open database connection
    db = new Database(dbPath);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    
    logger.info(`Database connection established: ${dbPath}`);

    // Apply schema migration
    const migrationPath = path.join(__dirname, 'migrations', '001_initial.sql');
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8');
    
    db.exec(migrationSQL);
    logger.info('Database schema initialized successfully');

    return db;
  } catch (error) {
    logger.error(`Failed to initialize database: ${error.message}`);
    process.exit(1);
  }
}

/**
 * Get the database instance
 * @returns {Database} - The database instance
 */
function getDatabase() {
  if (!db) {
    throw new Error('Database not initialized. Call initDatabase() first.');
  }
  return db;
}

/**
 * Close the database connection
 */
function closeDatabase() {
  if (db) {
    db.close();
    db = null;
    logger.info('Database connection closed');
  }
}

module.exports = {
  initDatabase,
  getDatabase,
  closeDatabase
};
