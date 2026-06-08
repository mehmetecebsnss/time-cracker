export interface Task {
  id: string;
  name: string;
  category: string;
  weekly_target_minutes: number;
  min_required_minutes: number;
  stretch_target_minutes: number | null;
  color: string;
  pomodoro_length_minutes: number | null; // null = no pomodoro for this task
  is_active: boolean;
  created_at: string;
}

export interface Week {
  id: string;
  start_date: string;
  end_date: string;
  total_productive_minutes: number;
  created_at: string;
}

export interface Session {
  id: string;
  task_id: string;
  start_time: string;
  end_time: string | null;
  duration_minutes: number | null;
  focus_rating: number | null;
  notes: string | null;
  week_id: string;
  task_name?: string;
  category?: string;
  is_deleted?: boolean;
}

export interface WeeklyTaskSummary {
  id: string;
  week_id: string;
  task_id: string;
  target_minutes: number;
  actual_minutes: number;
  deviation_percentage: number;
  avg_focus_score: number | null;
}

export interface WeeklyAnalytics {
  id: string;
  name: string;
  category: string;
  color: string;
  weekly_target_minutes: number;
  actual_minutes: number;
  avg_focus: number | null;
}

export interface LifetimeAnalytics {
  byTask: {
    id: string;
    name: string;
    category: string;
    color: string;
    weekly_target_minutes: number;
    total_minutes: number;
    weeks_active: number;
    avg_focus: number | null;
  }[];
  byCategory: {
    category: string;
    total_minutes: number;
    avg_focus: number | null;
  }[];
  totalWeeks: number;
}

export interface ElectronAPI {
  tasks: {
    getAll: () => Promise<Task[]>;
    create: (task: Omit<Task, 'id' | 'created_at' | 'is_active'>) => Promise<Task>;
    update: (id: string, updates: Partial<Task>) => Promise<void>;
    delete: (id: string) => Promise<void>;
  };
  weeks: {
    getCurrent: () => Promise<Week>;
    close: (weekId: string) => Promise<{ success: boolean }>;
    getAll: () => Promise<Week[]>;
  };
  sessions: {
    start: (taskId: string, weekId: string) => Promise<Session>;
    stop: (sessionId: string, focusRating: number, notes: string, endTimeOverride?: string) => Promise<{ sessionId: string; durationMinutes: number; endTime: string }>;
    getByWeek: (weekId: string) => Promise<Session[]>;
    getByTask: (taskId: string, weekId: string) => Promise<number>;
    createManual: (taskId: string, weekId: string, startTime: string, endTime: string, focusRating: number | null, notes: string | null) => Promise<Session>;
    getLastByTask: (taskId: string, weekId: string) => Promise<Session | null>;
    update: (sessionId: string, updates: { start_time?: string; end_time?: string }) => Promise<Session>;
    deleteLastByTask: (taskId: string, weekId: string) => Promise<{ deleted: Session | null; hasMore: boolean; hasDeleted: boolean }>;
    restoreLastDeleted: (taskId: string, weekId: string) => Promise<{ restored: Session | null }>;
  };
  analytics: {
    lifetime: () => Promise<LifetimeAnalytics>;
    weekly: (weekId: string) => Promise<WeeklyAnalytics[]>;
  };
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}
