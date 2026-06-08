/**
 * /status command handler
 * Shows current active session status
 */

const { getDatabase } = require('../../db/database');
const { calcDurationMinutes, formatDuration, getCurrentTimestamp } = require('../../utils/timeHelpers');
const logger = require('../../utils/logger');

/**
 * Handle /status command
 * @param {TelegramBot} bot - Bot instance
 * @param {object} msg - Message object
 */
async function handle(bot, msg) {
  try {
    const db = getDatabase();
    
    // Find active session
    const activeSession = db.prepare(`
      SELECT s.*, t.name as task_name, t.color 
      FROM sessions s 
      JOIN tasks t ON s.task_id = t.id 
      WHERE s.end_time IS NULL
    `).get();
    
    if (!activeSession) {
      await bot.sendMessage(
        msg.chat.id,
        'ℹ️ *Şu anda aktif oturum yok*\n\nBaşlatmak için: /start',
        { parse_mode: 'Markdown' }
      );
      return;
    }
    
    // Calculate elapsed time
    const now = getCurrentTimestamp();
    const elapsedMinutes = calcDurationMinutes(activeSession.start_time, now);
    
    const startTime = new Date(activeSession.start_time).toLocaleTimeString('tr-TR', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
    
    await bot.sendMessage(
      msg.chat.id,
      `🎯 *Aktif Oturum*\n\nGörev: ${activeSession.task_name}\n⏰ Başlangıç: ${startTime}\n⏱️ Geçen süre: *${formatDuration(elapsedMinutes)}* (${elapsedMinutes} dakika)\n\nDurdurmak için: /stop`,
      { parse_mode: 'Markdown' }
    );
    
    logger.info(`Status check for user ${msg.from.id}: active session ${activeSession.id}`);
  } catch (error) {
    logger.error(`Failed to handle /status: ${error.message}`);
    throw error;
  }
}

module.exports = { handle };
