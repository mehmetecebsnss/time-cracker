/**
 * /help command handler
 * Shows available bot commands
 */

const logger = require('../../utils/logger');

/**
 * Handle /help command
 * @param {TelegramBot} bot - Bot instance
 * @param {object} msg - Message object
 */
async function handle(bot, msg) {
  try {
    const helpMessage = `
🤖 *PersonalOS Telegram Bot - Yardım*

*Kullanılabilir Komutlar:*

/start - Aktif görevleri listele ve oturum başlat
/stop - Aktif oturumu durdur
/status - Mevcut oturum durumunu göster
/tasks - Haftalık ilerleme raporunu göster
/help - Bu yardım mesajını göster

*Nasıl Kullanılır:*

1️⃣ Görev başlatmak için /start komutunu kullanın
2️⃣ Listeden bir göreve tıklayın
3️⃣ Çalışmaya başlayın! 🎯
4️⃣ Bitirdiğinizde /stop ile durdurun
5️⃣ /status ile mevcut durumu kontrol edin
6️⃣ /tasks ile haftalık ilerlemenizi görün

*Not:* Aynı anda yalnızca bir aktif oturum olabilir.

📱 Sorularınız için: PersonalOS Masaüstü Uygulaması
`;
    
    await bot.sendMessage(msg.chat.id, helpMessage, { parse_mode: 'Markdown' });
    
    logger.info(`Sent help message to user ${msg.from.id}`);
  } catch (error) {
    logger.error(`Failed to handle /help: ${error.message}`);
    throw error;
  }
}

module.exports = { handle };
