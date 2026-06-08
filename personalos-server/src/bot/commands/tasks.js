/**
 * /tasks command handler
 * Shows weekly progress for all active tasks
 */

const { getDatabase } = require('../../db/database');
const { getWeekBounds } = require('../../utils/timeHelpers');
const logger = require('../../utils/logger');

/**
 * Handle /tasks command
 * @param {TelegramBot} bot - Bot instance
 * @param {object} msg - Message object
 */
async function handle(bot, msg) {
  try {
    const db = getDatabase();
    
    // Get current week
    const now = new Date();
    const { startDate, endDate } = getWeekBounds(now);
    
    const week = db.prepare(`
      SELECT * FROM weeks 
      WHERE start_date = ? AND end_date = ?
    `).get(startDate, endDate);
    
    if (!week) {
      await bot.sendMessage(
        msg.chat.id,
        'ℹ️ Bu hafta için henüz veri bulunmuyor.'
      );
      return;
    }
    
    // Get all active tasks
    const tasks = db.prepare(`
      SELECT * FROM tasks 
      WHERE is_active = 1 
      ORDER BY name
    `).all();
    
    if (tasks.length === 0) {
      await bot.sendMessage(
        msg.chat.id,
        'ℹ️ Henüz aktif görev bulunmuyor.'
      );
      return;
    }
    
    // Calculate progress for each task
    const taskProgress = tasks.map(task => {
      // Get total minutes for this task in current week
      const result = db.prepare(`
        SELECT COALESCE(SUM(duration_minutes), 0) as total_minutes
        FROM sessions
        WHERE task_id = ? AND week_id = ? AND end_time IS NOT NULL
      `).get(task.id, week.id);
      
      const actualMinutes = result.total_minutes;
      const targetMinutes = task.weekly_target_minutes;
      const progressPercent = targetMinutes > 0 
        ? Math.round((actualMinutes / targetMinutes) * 100) 
        : 0;
      
      // Create progress bar
      const barLength = 10;
      const filledBars = Math.min(Math.round((progressPercent / 100) * barLength), barLength);
      const emptyBars = barLength - filledBars;
      const progressBar = '█'.repeat(filledBars) + '░'.repeat(emptyBars);
      
      return {
        name: task.name,
        actualMinutes,
        targetMinutes,
        progressPercent,
        progressBar
      };
    });
    
    // Build message
    const weekStart = new Date(startDate).toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit' });
    const weekEnd = new Date(endDate).toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit' });
    
    let message = `📊 *Haftalık İlerleme* (${weekStart} - ${weekEnd})\n\n`;
    
    taskProgress.forEach(task => {
      message += `🎯 *${task.name}*\n`;
      message += `${task.progressBar} ${task.progressPercent}%\n`;
      message += `${task.actualMinutes} / ${task.targetMinutes} dakika\n\n`;
    });
    
    await bot.sendMessage(msg.chat.id, message, { parse_mode: 'Markdown' });
    
    logger.info(`Sent task progress to user ${msg.from.id}: ${tasks.length} tasks`);
  } catch (error) {
    logger.error(`Failed to handle /tasks: ${error.message}`);
    throw error;
  }
}

module.exports = { handle };
