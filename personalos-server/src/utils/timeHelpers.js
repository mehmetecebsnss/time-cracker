/**
 * Time calculation utilities for session duration and week boundaries
 */

/**
 * Calculate duration in minutes between two ISO 8601 timestamps
 * @param {string} startISO - Start time in ISO 8601 format
 * @param {string} endISO - End time in ISO 8601 format
 * @returns {number} - Duration in minutes (rounded down)
 */
function calcDurationMinutes(startISO, endISO) {
  const start = new Date(startISO);
  const end = new Date(endISO);
  
  // Validate dates
  if (isNaN(start.getTime()) || isNaN(end.getTime())) {
    throw new Error('Invalid ISO 8601 date format');
  }
  
  // Calculate difference in milliseconds, then convert to minutes
  const durationMs = end.getTime() - start.getTime();
  
  // Prevent negative durations
  if (durationMs < 0) {
    return 0;
  }
  
  return Math.floor(durationMs / (1000 * 60));
}

/**
 * Get week boundaries (Monday start) for a given date
 * @param {Date|string} date - Date object or ISO 8601 string
 * @returns {{ startDate: string, endDate: string }} - Week boundaries in ISO 8601 format
 */
function getWeekBounds(date) {
  const targetDate = typeof date === 'string' ? new Date(date) : date;
  
  if (isNaN(targetDate.getTime())) {
    throw new Error('Invalid date');
  }
  
  // Get day of week (0 = Sunday, 1 = Monday, ..., 6 = Saturday)
  const dayOfWeek = targetDate.getDay();
  
  // Calculate days to subtract to get to Monday
  // If Sunday (0), go back 6 days; otherwise go back (dayOfWeek - 1) days
  const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  
  // Calculate Monday of this week
  const monday = new Date(targetDate);
  monday.setDate(targetDate.getDate() - daysToMonday);
  monday.setHours(0, 0, 0, 0);
  
  // Calculate Sunday of this week (6 days after Monday)
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  sunday.setHours(23, 59, 59, 999);
  
  return {
    startDate: monday.toISOString(),
    endDate: sunday.toISOString()
  };
}

/**
 * Format duration minutes into human-readable format
 * @param {number} minutes - Duration in minutes
 * @returns {string} - Formatted duration (e.g., "1s 23d", "45d", "2s 30d")
 */
function formatDuration(minutes) {
  if (minutes < 0) {
    return '0d';
  }
  
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  
  if (hours === 0) {
    return `${mins}d`;
  }
  
  return `${hours}s ${mins}d`;
}

/**
 * Get current timestamp in ISO 8601 format
 * @returns {string} - Current timestamp
 */
function getCurrentTimestamp() {
  return new Date().toISOString();
}

module.exports = {
  calcDurationMinutes,
  getWeekBounds,
  formatDuration,
  getCurrentTimestamp
};
