const logger = require('../utils/logger');

/**
 * Express middleware to require Bearer token authentication
 * @param {Request} req - Express request object
 * @param {Response} res - Express response object
 * @param {Function} next - Express next middleware function
 */
function requireAuth(req, res, next) {
  const header = req.headers['authorization'] ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  
  const expectedToken = process.env.API_SECRET;
  
  if (!token || token !== expectedToken) {
    logger.warn(`Unauthorized API request from ${req.ip} to ${req.method} ${req.path}`);
    return res.status(401).json({ error: 'Unauthorized' });
  }
  
  next();
}

module.exports = requireAuth;
