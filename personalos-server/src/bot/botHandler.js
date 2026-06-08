/**
 * Telegram Bot Handler
 * Manages bot initialization, authentication, and command routing
 */

const TelegramBot = require('node-telegram-bot-api');
const logger = require('../utils/logger');

let bot = null;

/**
 * Check if user is authorized to use the bot
 * @param {object} msg - Telegram message object
 * @returns {boolean} - True if authorized
 */
function checkAuth(msg) {
  const userId = msg.from.id;
  const allowedUserId = parseInt(process.env.TELEGRAM_ALLOWED_USER_ID, 10);
  
  if (userId !== allowedUserId) {
    logger.warn(`Unauthorized bot access attempt from user ${userId}`);
    return false;
  }
  
  return true;
}

/**
 * Initialize and start the Telegram bot
 */
function startBot() {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  
  if (!token) {
    logger.error('TELEGRAM_BOT_TOKEN not configured');
    process.exit(1);
  }
  
  try {
    // Create bot instance with polling
    bot = new TelegramBot(token, { polling: true });
    
    logger.info('Telegram bot initialized');
    
    // Import command handlers
    const startCommand = require('./commands/start');
    const stopCommand = require('./commands/stop');
    const statusCommand = require('./commands/status');
    const tasksCommand = require('./commands/tasks');
    const helpCommand = require('./commands/help');
    const callbackHandler = require('./callbackHandler');
    
    // Register command handlers
    bot.onText(/\/start/, async (msg) => {
      if (!checkAuth(msg)) {
        bot.sendMessage(msg.chat.id, '⛔ Unauthorized');
        return;
      }
      
      logger.info(`/start command from user ${msg.from.id}`);
      try {
        await startCommand.handle(bot, msg);
      } catch (error) {
        logger.error(`Error handling /start: ${error.message}`);
        bot.sendMessage(msg.chat.id, '❌ Bir hata oluştu, lütfen tekrar deneyin.');
      }
    });
    
    bot.onText(/\/stop/, async (msg) => {
      if (!checkAuth(msg)) {
        bot.sendMessage(msg.chat.id, '⛔ Unauthorized');
        return;
      }
      
      logger.info(`/stop command from user ${msg.from.id}`);
      try {
        await stopCommand.handle(bot, msg);
      } catch (error) {
        logger.error(`Error handling /stop: ${error.message}`);
        bot.sendMessage(msg.chat.id, '❌ Bir hata oluştu, lütfen tekrar deneyin.');
      }
    });
    
    bot.onText(/\/status/, async (msg) => {
      if (!checkAuth(msg)) {
        bot.sendMessage(msg.chat.id, '⛔ Unauthorized');
        return;
      }
      
      logger.info(`/status command from user ${msg.from.id}`);
      try {
        await statusCommand.handle(bot, msg);
      } catch (error) {
        logger.error(`Error handling /status: ${error.message}`);
        bot.sendMessage(msg.chat.id, '❌ Bir hata oluştu, lütfen tekrar deneyin.');
      }
    });
    
    bot.onText(/\/tasks/, async (msg) => {
      if (!checkAuth(msg)) {
        bot.sendMessage(msg.chat.id, '⛔ Unauthorized');
        return;
      }
      
      logger.info(`/tasks command from user ${msg.from.id}`);
      try {
        await tasksCommand.handle(bot, msg);
      } catch (error) {
        logger.error(`Error handling /tasks: ${error.message}`);
        bot.sendMessage(msg.chat.id, '❌ Bir hata oluştu, lütfen tekrar deneyin.');
      }
    });
    
    bot.onText(/\/help/, async (msg) => {
      if (!checkAuth(msg)) {
        bot.sendMessage(msg.chat.id, '⛔ Unauthorized');
        return;
      }
      
      logger.info(`/help command from user ${msg.from.id}`);
      try {
        await helpCommand.handle(bot, msg);
      } catch (error) {
        logger.error(`Error handling /help: ${error.message}`);
        bot.sendMessage(msg.chat.id, '❌ Bir hata oluştu, lütfen tekrar deneyin.');
      }
    });
    
    // Register callback query handler (for inline keyboard buttons)
    bot.on('callback_query', async (query) => {
      if (!checkAuth(query.message)) {
        bot.answerCallbackQuery(query.id, { text: '⛔ Unauthorized' });
        return;
      }
      
      logger.info(`Callback query from user ${query.from.id}: ${query.data}`);
      try {
        await callbackHandler.handle(bot, query);
      } catch (error) {
        logger.error(`Error handling callback: ${error.message}`);
        bot.answerCallbackQuery(query.id, { text: '❌ Bir hata oluştu' });
      }
    });
    
    // Error handling
    bot.on('polling_error', (error) => {
      logger.error(`Bot polling error: ${error.message}`);
    });
    
    logger.info('Bot command handlers registered');
  } catch (error) {
    logger.error(`Failed to start bot: ${error.message}`);
    throw error;
  }
}

/**
 * Stop the bot
 */
function stopBot() {
  if (bot) {
    bot.stopPolling();
    logger.info('Bot stopped');
  }
}

module.exports = {
  startBot,
  stopBot,
  getBot: () => bot
};
