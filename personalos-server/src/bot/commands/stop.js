/**
 * /stop command handler
 * Stops the active session
 */

const { getDatabase } = require('../../db/database');
const { calcDurationMinutes, formatDuration, getCurrentTimestamp } = require('../../utils/timeHelpers');
const logger = require('../../utils/logger');

/**
 * Handle /stop command
 * @param {TelegramBot} bot - Bot instance
 * @param {object} msg - Message object
 */
async function handle(bot, msg) {
  try {
    const db = getDatabase();
    
    // Find active session
    const activeSession = db.prepare(`
      SELECT s.*, t.name as task_name 
      FROM sessions s 
      JOIN tasks t ON s.task_id = t.id 
      WHERE s.end_time IS NULL
    `).get();
    
    if (!activeSession) {
      await bot.sendMessage(
        msg.chat.id,
        'ℹ️ Şu anda aktif bir oturum bulunmuyor.\n\nBaşlatmak için: /start'
      );
      return;
    }
    
    // Stop the session
    const endTime = getCurrentTimestamp();
    const durationMinutes = calcDurationMinutes(activeSession.start_time, endTime);
    
    db.prepare(`
      UPDATE sessions 
      SET end_time = ?, duration_minutes = ?, updated_at = ?
      WHERE id = ?
    `).run(endTime, durationMinutes, endTime, activeSession.id);
    
    const startTime = new Date(activeSession.start_time).toLocaleTimeString('tr-TR', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
    
    const endTimeFormatted = new Date(endTime).toLocaleTimeString('tr-TR', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
    
    await bot.sendMessage(
      msg.chat.id,
      `✅ *Oturum durduruldu*\n\n🎯 Görev: ${activeSession.task_name}\n⏰ Başlangıç: ${startTime}\n⏱️ Bitiş: ${endTimeFormatted}\n📊 Süre: *${formatDuration(durationMinutes)}* (${durationMinutes} dakika)`,
      { parse_mode: 'Markdown' }
    );
    
    logger.info(`Stopped session ${activeSession.id}: ${durationMinutes} minutes`);
  } catch (error) {
    logger.error(`Failed to handle /stop: ${error.message}`);
    throw error;
  }
}

module.exports = { handle };
