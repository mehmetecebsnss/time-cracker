'use strict';

/**
 * SyncService - Manages synchronization between Electron and Pi server
 * 
 * Features:
 * - Automatic periodic sync (default 30s)
 * - Health checking with retry logic
 * - Push/pull delta synchronization
 * - Last-write-wins conflict resolution
 * - Connection status tracking
 */

const https = require('https');
const http = require('http');

class SyncService {
  /**
   * @param {object} db - Database wrapper (from database.js)
   * @param {function} getSettings - Function that returns current settings
   */
  constructor(db, getSettings) {
    this.db = db;
    this.getSettings = getSettings;
    this.intervalId = null;
    this.isRunning = false;
    
    // Status tracking
    this.status = {
      connected: false,
      lastSync: null,
      retryCount: 0
    };
  }

  /**
   * Start the periodic sync service
   */
  start() {
    if (this.isRunning) {
      console.log('⚠️  SyncService already running');
      return;
    }

    const settings = this.getSettings();
    
    if (!settings.syncEnabled) {
      console.log('ℹ️  Sync disabled in settings');
      return;
    }

    const intervalMs = (settings.syncIntervalSeconds || 30) * 1000;
    
    this.isRunning = true;
    this.intervalId = setInterval(() => {
      this.runSync().catch(err => {
        console.error('❌ Sync error:', err.message);
      });
    }, intervalMs);

    // Run immediately on start
    this.runSync().catch(err => {
      console.error('❌ Initial sync error:', err.message);
    });

    console.log(`✅ SyncService started (interval: ${settings.syncIntervalSeconds}s)`);
  }

  /**
   * Stop the periodic sync service
   */
  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.isRunning = false;
    console.log('🛑 SyncService stopped');
  }

  /**
   * Get current sync status
   * @returns {object} - { connected, lastSync, retryCount }
   */
  getStatus() {
    return { ...this.status };
  }

  /**
   * Check if Pi server is reachable
   * @param {string} baseUrl - Pi server base URL
   * @returns {Promise<boolean>}
   */
  async checkHealth(baseUrl) {
    return new Promise((resolve) => {
      const url = new URL('/health', baseUrl);
      const protocol = url.protocol === 'https:' ? https : http;

      const req = protocol.get(url.href, { timeout: 5000 }, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          try {
            const health = JSON.parse(data);
            resolve(health.status === 'ok' && health.db === 'connected');
          } catch {
            resolve(false);
          }
        });
      });

      req.on('error', () => resolve(false));
      req.on('timeout', () => {
        req.destroy();
        resolve(false);
      });
    });
  }

  /**
   * Execute a single sync cycle
   */
  async runSync() {
    const settings = this.getSettings();
    
    if (!settings.piBaseUrl || !settings.apiSecret) {
      console.log('ℹ️  Sync skipped: Pi URL or API secret not configured');
      return;
    }

    // Check health
    const isHealthy = await this.checkHealth(settings.piBaseUrl);
    
    if (!isHealthy) {
      this.status.connected = false;
      this.status.retryCount++;
      
      // After 3 consecutive failures, switch to 5-minute interval
      if (this.status.retryCount >= 3) {
        console.log('⚠️  3+ consecutive sync failures, switching to 5-minute retry interval');
        this.stop();
        
        const settings = this.getSettings();
        const newInterval = 300 * 1000; // 5 minutes
        
        this.isRunning = true;
        this.intervalId = setInterval(() => {
          this.runSync().catch(err => {
            console.error('❌ Sync error:', err.message);
          });
        }, newInterval);
      }
      
      return;
    }

    try {
      // Get last sync timestamp
      const lastSyncRow = this.db.get(
        'SELECT value FROM sync_state WHERE key = ?',
        ['last_sync_at']
      );
      const lastSync = lastSyncRow ? lastSyncRow.value : '1970-01-01T00:00:00.000Z';

      // Push local changes
      await this.push(settings.piBaseUrl, settings.apiSecret, lastSync);

      // Pull remote changes
      await this.pull(settings.piBaseUrl, settings.apiSecret, lastSync);

      // Update sync timestamp
      const now = new Date().toISOString();
      this.db.run(
        'INSERT OR REPLACE INTO sync_state (key, value) VALUES (?, ?)',
        ['last_sync_at', now]
      );

      // Update status
      this.status.connected = true;
      this.status.lastSync = now;
      this.status.retryCount = 0;

      console.log(`✅ Sync completed successfully at ${now}`);
    } catch (error) {
      console.error('❌ Sync failed:', error.message);
      this.status.connected = false;
      this.status.retryCount++;
      throw error;
    }
  }

  /**
   * Push local changes to Pi server
   * @param {string} baseUrl - Pi server base URL
   * @param {string} token - API secret token
   * @param {string} since - ISO timestamp of last sync
   */
  async push(baseUrl, token, since) {
    // Get local changes since last sync
    const tasks = this.db.all(
      'SELECT * FROM tasks WHERE updated_at > ?',
      [since]
    );

    const weeks = this.db.all(
      'SELECT * FROM weeks WHERE updated_at > ?',
      [since]
    );

    const sessions = this.db.all(
      'SELECT * FROM sessions WHERE updated_at > ?',
      [since]
    );

    if (tasks.length === 0 && weeks.length === 0 && sessions.length === 0) {
      console.log('ℹ️  No local changes to push');
      return;
    }

    const payload = {
      tasks,
      weeks,
      sessions,
      pushedAt: new Date().toISOString()
    };

    const result = await this.makeRequest(baseUrl, '/sync/push', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(payload)
    });

    console.log(`📤 Pushed ${tasks.length} tasks, ${weeks.length} weeks, ${sessions.length} sessions`);
    
    if (result.conflicts && result.conflicts.length > 0) {
      console.log(`⚠️  ${result.conflicts.length} conflicts resolved (last-write-wins)`);
    }
  }

  /**
   * Pull remote changes from Pi server
   * @param {string} baseUrl - Pi server base URL
   * @param {string} token - API secret token
   * @param {string} since - ISO timestamp of last sync
   */
  async pull(baseUrl, token, since) {
    const url = `/sync/pull?since=${encodeURIComponent(since)}`;
    
    const delta = await this.makeRequest(baseUrl, url, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    if (!delta.tasks && !delta.weeks && !delta.sessions) {
      console.log('ℹ️  No remote changes to pull');
      return;
    }

    // Apply delta changes
    await this.applyDelta(delta);

    const taskCount = delta.tasks?.length || 0;
    const weekCount = delta.weeks?.length || 0;
    const sessionCount = delta.sessions?.length || 0;

    console.log(`📥 Pulled ${taskCount} tasks, ${weekCount} weeks, ${sessionCount} sessions`);
  }

  /**
   * Apply delta changes to local database (last-write-wins)
   * @param {object} delta - { tasks, weeks, sessions }
   */
  async applyDelta(delta) {
    const { tasks = [], weeks = [], sessions = [] } = delta;

    // Process tasks
    for (const task of tasks) {
      const existing = this.db.get('SELECT updated_at FROM tasks WHERE id = ?', [task.id]);
      
      if (existing && existing.updated_at > task.updated_at) {
        // Local is newer, skip
        continue;
      }

      // Upsert task
      this.db.run(`
        INSERT OR REPLACE INTO tasks (
          id, name, category, weekly_target_minutes, min_required_minutes,
          stretch_target_minutes, color, pomodoro_length_minutes, is_active,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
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
      ]);
    }

    // Process weeks
    for (const week of weeks) {
      const existing = this.db.get('SELECT updated_at FROM weeks WHERE id = ?', [week.id]);
      
      if (existing && existing.updated_at > week.updated_at) {
        continue;
      }

      this.db.run(`
        INSERT OR REPLACE INTO weeks (
          id, start_date, end_date, total_productive_minutes,
          created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?)
      `, [
        week.id,
        week.start_date,
        week.end_date,
        week.total_productive_minutes,
        week.created_at,
        week.updated_at
      ]);
    }

    // Process sessions
    for (const session of sessions) {
      const existing = this.db.get('SELECT updated_at FROM sessions WHERE id = ?', [session.id]);
      
      if (existing && existing.updated_at > session.updated_at) {
        continue;
      }

      this.db.run(`
        INSERT OR REPLACE INTO sessions (
          id, task_id, week_id, start_time, end_time, duration_minutes,
          focus_rating, notes, created_at, updated_at, source
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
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
      ]);
    }
  }

  /**
   * Make HTTP request to Pi server
   * @param {string} baseUrl - Base URL
   * @param {string} path - Request path
   * @param {object} options - Request options
   * @returns {Promise<object>} - Parsed JSON response
   */
  makeRequest(baseUrl, path, options = {}) {
    return new Promise((resolve, reject) => {
      const url = new URL(path, baseUrl);
      const protocol = url.protocol === 'https:' ? https : http;

      const requestOptions = {
        method: options.method || 'GET',
        headers: options.headers || {},
        timeout: 10000
      };

      const req = protocol.request(url.href, requestOptions, (res) => {
        let data = '';
        
        res.on('data', chunk => data += chunk);
        
        res.on('end', () => {
          if (res.statusCode >= 200 && res.statusCode < 300) {
            try {
              resolve(JSON.parse(data));
            } catch (err) {
              reject(new Error('Invalid JSON response'));
            }
          } else {
            reject(new Error(`HTTP ${res.statusCode}: ${data}`));
          }
        });
      });

      req.on('error', reject);
      req.on('timeout', () => {
        req.destroy();
        reject(new Error('Request timeout'));
      });

      if (options.body) {
        req.write(options.body);
      }

      req.end();
    });
  }
}

module.exports = { SyncService };
