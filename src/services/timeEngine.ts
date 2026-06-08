import { Week } from '../types';

export class TimeEngine {
  /**
   * Get the Monday of the current week
   */
  static getMonday(date: Date = new Date()): Date {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(d.setDate(diff));
    monday.setHours(0, 0, 0, 0);
    return monday;
  }

  /**
   * Get the Sunday of the current week
   */
  static getSunday(date: Date = new Date()): Date {
    const monday = this.getMonday(date);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    sunday.setHours(23, 59, 59, 999);
    return sunday;
  }

  /**
   * Check if current week is closed
   */
  static isWeekClosed(week: Week): boolean {
    const now = new Date();
    const endDate = new Date(week.end_date);
    return now > endDate;
  }

  /**
   * Get remaining minutes in the week (168 hours = 10080 minutes)
   */
  static getRemainingWeekMinutes(usedMinutes: number): number {
    const TOTAL_WEEK_MINUTES = 168 * 60; // 10080
    return Math.max(0, TOTAL_WEEK_MINUTES - usedMinutes);
  }

  /**
   * Get remaining productive capacity
   */
  static getRemainingProductiveMinutes(
    targetProductiveMinutes: number,
    usedMinutes: number
  ): number {
    return Math.max(0, targetProductiveMinutes - usedMinutes);
  }

  /**
   * Calculate week progress percentage (0-100)
   */
  static getWeekProgress(week: Week): number {
    const now = new Date();
    const start = new Date(week.start_date);
    const end = new Date(week.end_date);
    
    if (now < start) return 0;
    if (now > end) return 100;
    
    const total = end.getTime() - start.getTime();
    const elapsed = now.getTime() - start.getTime();
    
    return Math.min(100, Math.max(0, (elapsed / total) * 100));
  }

  /**
   * Get current day of week (Mon-Sun)
   */
  static getCurrentDayOfWeek(): string {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return days[new Date().getDay()];
  }

  /**
   * Format minutes to hours:minutes
   */
  static formatMinutes(minutes: number): string {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  }

  /**
   * Format minutes to decimal hours
   */
  static formatMinutesToHours(minutes: number): string {
    return (minutes / 60).toFixed(1) + 'h';
  }

  /**
   * Check if it's time for weekly reset (Sunday 23:59)
   */
  static shouldResetWeek(week: Week): boolean {
    const now = new Date();
    const endDate = new Date(week.end_date);
    return now > endDate;
  }

  /**
   * Calculate deviation percentage
   */
  static calculateDeviation(actual: number, target: number): number {
    if (target === 0) return 0;
    return ((actual - target) / target) * 100;
  }
}
