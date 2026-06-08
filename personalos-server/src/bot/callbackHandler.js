/**
 * Inline keyboard callback handler
 * Handles button clicks from /start command
 */

const { v4: uuidv4 } = require('uuid');
const { getDatabase } = require('../db/database');
const { getCurrentTimestamp } = require('../utils/timeHelpers');
const logger = require('../utils/logger');

/**
 * Handle callback query (inline keyboard button press)
 * @param {TelegramBot} bot - Bot instance
 * @param {object} query - Callback query object
 */
async function handle(bot, query) {
  try {
    const data = query.data;
    
    // Parse callback data: "start_task:task_id"
    if (data.startsWith('start_task:')) {
      const taskId = data.split(':')[1];
      await handleStartTask(bot, query, taskId);
    } else {
      await bot.answerCallbackQuery(query.id, { text: '❌ Bilinmeyen komut' });
    }
  } catch (error) {
    logger.error(`Failed to handle callback: ${error.message}`);
    throw error;
  }
}

/**
 * Handle task start callback
 * @param {TelegramBot} bot - Bot instance
 * @param {object} query - Callback query object
 * @param {string} taskId - Task ID to start
 */
async function handleStartTask(bot, query, taskId) {
  const db = getDatabase();
  
  try {
    // Check for active session
    const activeSession = db.prepare(`
      SELECT s.*, t.name as task_name 
      FROM sessions s 
      JOIN tasks t ON s.task_id = t.id 
      WHERE s.end_time IS NULL
    `).get();
    
    if (activeSession) {
      await bot.answerCallbackQuery(query.id, { text: '⚠️ Zaten aktif oturum var' });
      await bot.sendMessage(
        query.message.chat.id,
        `⚠️ *Zaten aktif bir oturum var*\n\nGörev: ${activeSession.task_name}\nBaşlangıç: ${new Date(activeSession.start_time).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}\n\nÖnce mevcut oturumu durdurun: /stop`,
        { parse_mode: 'Markdown' }
      );
      return;
    }
    
    // Get task details
    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId);
    
    if (!task) {
      await bot.answerCallbackQuery(query.id, { text: '❌ Görev bulunamadı' });
      return;
    }
    
    // Get or create current week
    const { getWeekBounds } = require('../utils/timeHelpers');
    const now = new Date();
    const { startDate, endDate } = getWeekBounds(now);
    
    let week = db.prepare(`
      SELECT * FROM weeks 
      WHERE start_date = ? AND end_date = ?
    `).get(startDate, endDate);
    
    if (!week) {
      const weekId = uuidv4();
      const timestamp = getCurrentTimestamp();
      
      db.prepare(`
        INSERT INTO weeks (
          id, start_date, end_date, total_productive_minutes,
          created_at, updated_at
        ) VALUES (?, ?, ?, 0, ?, ?)
      `).run(weekId, startDate, endDate, timestamp, timestamp);
      
      week = db.prepare('SELECT * FROM weeks WHERE id = ?').get(weekId);
    }
    
    // Create new session
    const sessionId = uuidv4();
    const timestamp = getCurrentTimestamp();
    
    db.prepare(`
      INSERT INTO sessions (
        id, task_id, week_id, start_time, end_time, duration_minutes,
        focus_rating, notes, created_at, updated_at, source
      ) VALUES (?, ?, ?, ?, NULL, NULL, NULL, NULL, ?, ?, 'telegram')
    `).run(sessionId, taskId, week.id, timestamp, timestamp, timestamp);
    
    const startTime = new Date(timestamp).toLocaleTimeString('tr-TR', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
    
    await bot.answerCallbackQuery(query.id, { text: '✅ Oturum başladı' });
    await bot.sendMessage(
      query.message.chat.id,
      `✅ *Oturum başladı*\n\n🎯 Görev: ${task.name}\n⏰ Başlangıç: ${startTime}\n\nDurdurmak için: /stop`,
      { parse_mode: 'Markdown' }
    );
    
    logger.info(`Started session ${sessionId} for task ${taskId} via Telegram`);
  } catch (error) {
    logger.error(`Failed to start task session: ${error.message}`);
    await bot.answerCallbackQuery(query.id, { text: '❌ Hata oluştu' });
    throw error;
  }
}

module.exports = { handle };
