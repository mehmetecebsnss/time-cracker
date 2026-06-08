// Mock API for browser development with LocalStorage persistence
import { v4 as uuidv4 } from 'uuid';
import type { Task, Week, Session, WeeklyAnalytics, LifetimeAnalytics, ElectronAPI } from '../types';

const STORAGE_KEYS = {
  TASKS: 'time-os-tasks',
  WEEKS: 'time-os-weeks',
  SESSIONS: 'time-os-sessions',
};

class LocalStorageDatabase {
  private loadFromStorage<T>(key: string, defaultValue: T): T {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : defaultValue;
    } catch (error) {
      console.error(`Failed to load ${key}:`, error);
      return defaultValue;
    }
  }

  private saveToStorage<T>(key: string, data: T): void {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch (error) {
      console.error(`Failed to save ${key}:`, error);
    }
  }

  private getTasks(): Task[] {
    return this.loadFromStorage(STORAGE_KEYS.TASKS, []);
  }

  private saveTasks(tasks: Task[]): void {
    this.saveToStorage(STORAGE_KEYS.TASKS, tasks);
  }

  private getWeeks(): Week[] {
    return this.loadFromStorage(STORAGE_KEYS.WEEKS, []);
  }

  private saveWeeks(weeks: Week[]): void {
    this.saveToStorage(STORAGE_KEYS.WEEKS, weeks);
  }

  private getSessions(): Session[] {
    return this.loadFromStorage(STORAGE_KEYS.SESSIONS, []);
  }

  private saveSessions(sessions: Session[]): void {
    this.saveToStorage(STORAGE_KEYS.SESSIONS, sessions);
  }

  constructor() {
    // Initialize with current week if none exists
    const weeks = this.getWeeks();
    if (weeks.length === 0) {
      this.createCurrentWeek();
    }
  }

  private createCurrentWeek() {
    const now = new Date();
    const monday = this.getMonday(now);
    const sunday = this.getSunday(now);
    
    const week: Week = {
      id: uuidv4(),
      start_date: monday.toISOString(),
      end_date: sunday.toISOString(),
      total_productive_minutes: 0,
      created_at: new Date().toISOString(),
    };
    
    const weeks = this.getWeeks();
    weeks.push(week);
    this.saveWeeks(weeks);
  }

  private getMonday(date: Date): Date {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(d.setDate(diff));
    monday.setHours(0, 0, 0, 0);
    return monday;
  }

  private getSunday(date: Date): Date {
    const monday = this.getMonday(date);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    sunday.setHours(23, 59, 59, 999);
    return sunday;
  }

  // Task methods
  async getAllTasks(): Promise<Task[]> {
    return this.getTasks().filter(t => t.is_active);
  }

  async createTask(task: Omit<Task, 'id' | 'created_at' | 'is_active'>): Promise<Task> {
    const tasks = this.getTasks();
    const newTask: Task = {
      ...task,
      id: uuidv4(),
      is_active: true,
      created_at: new Date().toISOString(),
    };
    tasks.push(newTask);
    this.saveTasks(tasks);
    return newTask;
  }

  async updateTask(id: string, updates: Partial<Task>): Promise<void> {
    const tasks = this.getTasks();
    const index = tasks.findIndex(t => t.id === id);
    if (index !== -1) {
      tasks[index] = { ...tasks[index], ...updates };
      this.saveTasks(tasks);
    }
  }

  async deleteTask(id: string): Promise<void> {
    const tasks = this.getTasks();
    const task = tasks.find(t => t.id === id);
    if (task) {
      task.is_active = false;
      this.saveTasks(tasks);
    }
  }

  // Week methods
  async getCurrentWeek(): Promise<Week> {
    const weeks = this.getWeeks();
    const currentWeek = weeks[weeks.length - 1];
    
    // Check if we need a new week
    const now = new Date();
    const weekEnd = new Date(currentWeek.end_date);
    
    if (now > weekEnd) {
      this.createCurrentWeek();
      return this.getWeeks()[this.getWeeks().length - 1];
    }
    
    return currentWeek;
  }

  async closeWeek(_weekId: string): Promise<{ success: boolean }> {
    // Create new week
    this.createCurrentWeek();
    return { success: true };
  }

  async getAllWeeks(): Promise<Week[]> {
    return this.getWeeks();
  }

  // Session methods
  async startSession(taskId: string, weekId: string): Promise<Session> {
    const sessions = this.getSessions();
    const session: Session = {
      id: uuidv4(),
      task_id: taskId,
      start_time: new Date().toISOString(),
      end_time: null,
      duration_minutes: null,
      focus_rating: null,
      notes: null,
      week_id: weekId,
    };
    sessions.push(session);
    this.saveSessions(sessions);
    return session;
  }

  async stopSession(sessionId: string, focusRating: number, notes: string): Promise<{ sessionId: string; durationMinutes: number; endTime: string }> {
    const sessions = this.getSessions();
    const session = sessions.find(s => s.id === sessionId);
    
    if (session) {
      const endTime = new Date();
      const startTime = new Date(session.start_time);
      const durationMinutes = Math.floor((endTime.getTime() - startTime.getTime()) / 60000);
      
      session.end_time = endTime.toISOString();
      session.duration_minutes = durationMinutes;
      session.focus_rating = focusRating;
      session.notes = notes;

      // Update week total
      const weeks = this.getWeeks();
      const week = weeks.find(w => w.id === session.week_id);
      if (week) {
        week.total_productive_minutes += durationMinutes;
        this.saveWeeks(weeks);
      }

      this.saveSessions(sessions);
      return { sessionId, durationMinutes, endTime: endTime.toISOString() };
    }
    return { sessionId, durationMinutes: 0, endTime: new Date().toISOString() };
  }

  async getSessionsByWeek(weekId: string): Promise<Session[]> {
    const sessions = this.getSessions();
    return sessions.filter(s => s.week_id === weekId && s.duration_minutes !== null);
  }

  async getSessionsByTask(taskId: string, weekId: string): Promise<number> {
    const sessions = this.getSessions();
    const filtered = sessions.filter(
      s => s.task_id === taskId && s.week_id === weekId && s.duration_minutes !== null
    );
    return filtered.reduce((sum, s) => sum + (s.duration_minutes || 0), 0);
  }

  // Analytics methods
  async getLifetimeAnalytics(): Promise<LifetimeAnalytics> {
    const tasks = this.getTasks();
    const sessions = this.getSessions();
    
    const byTask = tasks.map(task => {
      const taskSessions = sessions.filter(s => s.task_id === task.id && s.duration_minutes !== null);
      const totalMinutes = taskSessions.reduce((sum, s) => sum + (s.duration_minutes || 0), 0);
      const weekIds = new Set(taskSessions.map(s => s.week_id));
      const ratings = taskSessions.filter(s => s.focus_rating).map(s => s.focus_rating!);

      return {
        id: task.id,
        name: task.name,
        category: task.category,
        color: task.color,
        weekly_target_minutes: task.weekly_target_minutes,
        total_minutes: totalMinutes,
        weeks_active: weekIds.size,
        avg_focus: ratings.length > 0 ? ratings.reduce((a, b) => a + b, 0) / ratings.length : null,
      };
    }).filter(t => t.total_minutes > 0).sort((a, b) => b.total_minutes - a.total_minutes);

    // Group by category
    const categoryMap = new Map<string, { total_minutes: number; ratings: number[] }>();
    sessions.forEach(session => {
      if (session.duration_minutes) {
        const task = tasks.find(t => t.id === session.task_id);
        if (task) {
          const cat = categoryMap.get(task.category) || { total_minutes: 0, ratings: [] };
          cat.total_minutes += session.duration_minutes;
          if (session.focus_rating) {
            cat.ratings.push(session.focus_rating);
          }
          categoryMap.set(task.category, cat);
        }
      }
    });

    const byCategory = Array.from(categoryMap.entries()).map(([category, data]) => ({
      category,
      total_minutes: data.total_minutes,
      avg_focus: data.ratings.length > 0 
        ? data.ratings.reduce((a, b) => a + b, 0) / data.ratings.length 
        : null,
    }));

    return { byTask, byCategory, totalWeeks: new Set(sessions.map(s => s.week_id)).size };
  }

  async getWeeklyAnalytics(weekId: string): Promise<WeeklyAnalytics[]> {
    const tasks = this.getTasks().filter(t => t.is_active);
    const sessions = this.getSessions();
    const result: WeeklyAnalytics[] = [];

    for (const task of tasks) {
      const actualMinutes = await this.getSessionsByTask(task.id, weekId);
      const taskSessions = sessions.filter(
        s => s.task_id === task.id && s.week_id === weekId && s.focus_rating !== null
      );
      const avgFocus = taskSessions.length > 0
        ? taskSessions.reduce((sum, s) => sum + (s.focus_rating || 0), 0) / taskSessions.length
        : null;

      result.push({
        id: task.id,
        name: task.name,
        category: task.category,
        color: task.color,
        weekly_target_minutes: task.weekly_target_minutes,
        actual_minutes: actualMinutes,
        avg_focus: avgFocus,
      });
    }

    return result;
  }
}

const localDB = new LocalStorageDatabase();

export const mockElectronAPI: ElectronAPI = {
  tasks: {
    getAll: () => localDB.getAllTasks(),
    create: (task) => localDB.createTask(task),
    update: (id, updates) => localDB.updateTask(id, updates),
    delete: (id) => localDB.deleteTask(id),
  },
  weeks: {
    getCurrent: () => localDB.getCurrentWeek(),
    close: (weekId) => localDB.closeWeek(weekId),
    getAll: () => localDB.getAllWeeks(),
  },
  sessions: {
    start: (taskId, weekId) => localDB.startSession(taskId, weekId),
    stop: (sessionId, focusRating, notes) => localDB.stopSession(sessionId, focusRating, notes),
    getByWeek: (weekId) => localDB.getSessionsByWeek(weekId),
    getByTask: (taskId, weekId) => localDB.getSessionsByTask(taskId, weekId),
    createManual: async (taskId, weekId, startTime, endTime, focusRating, notes) => {
      const sessions = JSON.parse(localStorage.getItem('time-os-sessions') || '[]');
      const durationMinutes = Math.floor((new Date(endTime).getTime() - new Date(startTime).getTime()) / 60000);
      const session = {
        id: crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2),
        task_id: taskId,
        start_time: startTime,
        end_time: endTime,
        duration_minutes: durationMinutes,
        focus_rating: focusRating,
        notes: notes,
        week_id: weekId,
      };
      sessions.push(session);
      localStorage.setItem('time-os-sessions', JSON.stringify(sessions));
      return session as any;
    },
    getLastByTask: async (taskId: string, weekId: string) => {
      const sessions: any[] = JSON.parse(localStorage.getItem('time-os-sessions') || '[]');
      const filtered = sessions
        .filter(s => s.task_id === taskId && s.week_id === weekId && s.duration_minutes != null)
        .sort((a, b) => new Date(b.end_time).getTime() - new Date(a.end_time).getTime());
      return filtered[0] ?? null;
    },
    update: async (sessionId: string, updates: { start_time?: string; end_time?: string }) => {
      const sessions: any[] = JSON.parse(localStorage.getItem('time-os-sessions') || '[]');
      const idx = sessions.findIndex(s => s.id === sessionId);
      if (idx < 0) throw new Error('Session not found');
      const s = sessions[idx];
      const newStart = updates.start_time ?? s.start_time;
      const newEnd   = updates.end_time   ?? s.end_time;
      sessions[idx] = {
        ...s,
        start_time: newStart,
        end_time: newEnd,
        duration_minutes: Math.max(1, Math.floor((new Date(newEnd).getTime() - new Date(newStart).getTime()) / 60000)),
      };
      localStorage.setItem('time-os-sessions', JSON.stringify(sessions));
      return sessions[idx];
    },
    deleteLastByTask: async (taskId: string, weekId: string) => {
      const sessions: any[] = JSON.parse(localStorage.getItem('time-os-sessions') || '[]');
      const filtered = sessions
        .filter(s => s.task_id === taskId && s.week_id === weekId && s.duration_minutes != null && !s.is_deleted)
        .sort((a, b) => new Date(b.end_time).getTime() - new Date(a.end_time).getTime());
      
      if (filtered.length === 0) return { deleted: null, hasMore: false, hasDeleted: false };
      
      const toDelete = filtered[0];
      const idx = sessions.findIndex(s => s.id === toDelete.id);
      sessions[idx].is_deleted = true;
      localStorage.setItem('time-os-sessions', JSON.stringify(sessions));
      
      const remaining = sessions.filter(s => s.task_id === taskId && s.week_id === weekId && s.duration_minutes != null && !s.is_deleted);
      const hasDeleted = sessions.some(s => s.task_id === taskId && s.week_id === weekId && s.duration_minutes != null && s.is_deleted);
      
      return {
        deleted: toDelete,
        hasMore: remaining.length > 0,
        hasDeleted,
      };
    },
    restoreLastDeleted: async (taskId: string, weekId: string) => {
      const sessions: any[] = JSON.parse(localStorage.getItem('time-os-sessions') || '[]');
      const filtered = sessions
        .filter(s => s.task_id === taskId && s.week_id === weekId && s.duration_minutes != null && s.is_deleted)
        .sort((a, b) => new Date(b.end_time).getTime() - new Date(a.end_time).getTime());
      
      if (filtered.length === 0) return { restored: null };
      
      const toRestore = filtered[0];
      const idx = sessions.findIndex(s => s.id === toRestore.id);
      sessions[idx].is_deleted = false;
      localStorage.setItem('time-os-sessions', JSON.stringify(sessions));
      
      return { restored: toRestore };
    },
  },
  analytics: {
    lifetime: () => localDB.getLifetimeAnalytics(),
    weekly: (weekId) => localDB.getWeeklyAnalytics(weekId),
  },
};

// Extend window with mock API if Electron API is not available
export function initializeMockAPI() {
  if (typeof window !== 'undefined' && !window.electronAPI) {
    console.log('✅ Using LocalStorage for data persistence');
    (window as any).electronAPI = mockElectronAPI;
  }
}
