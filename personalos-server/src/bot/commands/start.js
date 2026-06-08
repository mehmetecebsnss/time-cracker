/**
 * /start command handler
 * Lists active tasks with inline keyboard for selection
 */

const { getDatabase } = require('../../db/database');
const logger = require('../../utils/logger');

/**
 * Handle /start command
 * @param {TelegramBot} bot - Bot instance
 * @param {object} msg - Message object
 */
async function handle(bot, msg) {
  try {
    const db = getDatabase();
    
    // Fetch all active tasks
    const tasks = db.prepare(`
      SELECT * FROM tasks 
      WHERE is_active = 1 
      ORDER BY name
    `).all();
    
    if (tasks.length === 0) {
      await bot.sendMessage(
        msg.chat.id,
        'ℹ️ Henüz aktif görev bulunmuyor.\n\nMasaüstü uygulamasından görev ekleyin.'
      );
      return;
    }
    
    // Build inline keyboard with task buttons
    const keyboard = tasks.map(task => [{
      text: `${task.name}`,
      callback_data: `start_task:${task.id}`
    }]);
    
    await bot.sendMessage(
      msg.chat.id,
      '🎯 *Görev seçin:*\n\nBaşlatmak istediğiniz göreve tıklayın.',
      {
        parse_mode: 'Markdown',
        reply_markup: {
          inline_keyboard: keyboard
        }
      }
    );
    
    logger.info(`Sent task list to user ${msg.from.id}: ${tasks.length} tasks`);
  } catch (error) {
    logger.error(`Failed to handle /start: ${error.message}`);
    throw error;
  }
}

module.exports = { handle };
