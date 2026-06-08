/**
 * Logger utility with secret masking for systemd journal compatibility
 */

const SECRETS_TO_MASK = ['API_SECRET', 'TELEGRAM_BOT_TOKEN'];

/**
 * Mask secret values in log messages
 * @param {string} message - The log message
 * @returns {string} - Message with secrets masked
 */
function maskSecrets(message) {
  let maskedMessage = message;
  
  // Mask secret environment variable values
  SECRETS_TO_MASK.forEach(secretKey => {
    const secretValue = process.env[secretKey];
    if (secretValue && secretValue.length > 0) {
      // Replace the actual secret value with asterisks
      const regex = new RegExp(secretValue.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g');
      maskedMessage = maskedMessage.replace(regex, '***MASKED***');
    }
  });
  
  return maskedMessage;
}

/**
 * Format log entry with timestamp and level
 * @param {string} level - Log level (INFO, ERROR, WARN, DEBUG)
 * @param {string} message - Log message
 * @returns {string} - Formatted log entry
 */
function formatLog(level, message) {
  const timestamp = new Date().toISOString();
  const maskedMessage = maskSecrets(message);
  return `[${timestamp}] [${level}] ${maskedMessage}`;
}

/**
 * Log info message to stdout (systemd journal)
 * @param {string} message - Log message
 */
function info(message) {
  console.log(formatLog('INFO', message));
}

/**
 * Log error message to stderr (systemd journal)
 * @param {string} message - Log message
 */
function error(message) {
  console.error(formatLog('ERROR', message));
}

/**
 * Log warning message to stdout (systemd journal)
 * @param {string} message - Log message
 */
function warn(message) {
  console.log(formatLog('WARN', message));
}

/**
 * Log debug message to stdout (systemd journal)
 * @param {string} message - Log message
 */
function debug(message) {
  console.log(formatLog('DEBUG', message));
}

module.exports = {
  info,
  error,
  warn,
  debug,
  maskSecrets,
  formatLog
};
