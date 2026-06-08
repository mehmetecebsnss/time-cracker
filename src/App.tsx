import { useState, useEffect, useCallback } from 'react';
import { WeekHeader } from './components/WeekHeader';
import { TaskBar } from './components/TaskBar';
import { SessionTimer } from './components/SessionTimer';
import { TaskManager } from './components/TaskManager';
import { TaskEditor } from './components/TaskEditor';
import { WeekClosureModal } from './components/WeekClosureModal';
import { ManualSessionEntry } from './components/ManualSessionEntry';
import { SessionEditModal } from './components/SessionEditModal';
import { DataManager } from './components/DataManager';
import { OverviewPanel } from './components/OverviewPanel';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { useTasks } from './hooks/useTasks';
import { useWeek } from './hooks/useWeek';
import { useSession } from './hooks/useSession';
import { Task, Session, WeeklyAnalytics } from './types';
import { initializeMockAPI } from './services/mockAPI';

initializeMockAPI();

const ORDER_KEY = 'time-cracker-task-order';

function loadOrder(): string[] {
  try { return JSON.parse(localStorage.getItem(ORDER_KEY) || '[]'); } catch { return []; }
}
function saveOrder(ids: string[]) {
  localStorage.setItem(ORDER_KEY, JSON.stringify(ids));
}

function applyOrder(tasks: Task[], order: string[]): Task[] {
  if (!order.length) return tasks;
  const map = new Map(tasks.map(t => [t.id, t]));
  const ordered: Task[] = [];
  for (const id of order) {
    const t = map.get(id);
    if (t) ordered.push(t);
    map.delete(id);
  }
  // Append any new tasks not in saved order
  map.forEach(t => ordered.push(t));
  return ordered;
}

function AppInner() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const { tasks: rawTasks, createTask, updateTask, deleteTask, refreshTasks } = useTasks();
  const { currentWeek, closeWeek, refreshWeek } = useWeek();
  const { activeSession, timeRemaining, isRunning, startSession, stopSession, pauseSession, resumeSession } =
    useSession(currentWeek?.id || null);

  const [taskOrder, setTaskOrder]             = useState<string[]>(loadOrder);
  const [dragFromId, setDragFromId]           = useState<string | null>(null);
  const [dragOverId, setDragOverId]           = useState<string | null>(null);

  const [taskMinutes, setTaskMinutes]         = useState<Record<string, number>>({});
  const [showClosureModal, setShowClosureModal] = useState(false);
  const [weeklyAnalytics, setWeeklyAnalytics]  = useState<WeeklyAnalytics[]>([]);
  const [hasDeletedSession, setHasDeletedSession] = useState<Record<string, boolean>>({});
  const [targetProductiveHours, setTargetProductiveHours] = useState(() => {
    return Number(localStorage.getItem('time-cracker-target-hours')) || 60;
  });
  const [error, setError]                     = useState<string | null>(null);
  const [editingTask, setEditingTask]         = useState<Task | null>(null);
  const [showManualEntry, setShowManualEntry] = useState(false);

  // Session edit modal state
  const [editingSession, setEditingSession]   = useState<Session | null>(null);
  const [editingSessionTask, setEditingSessionTask] = useState<Task | null>(null);

  const tasks = applyOrder(rawTasks, taskOrder);

  useEffect(() => {
    if (typeof window !== 'undefined' && !window.electronAPI) {
      setError('Electron API not available. Run the app via Electron.');
    }
  }, []);

  // Keep order in sync when tasks are added/removed
  useEffect(() => {
    setTaskOrder(prev => {
      const merged = applyOrder(rawTasks, prev).map(t => t.id);
      saveOrder(merged);
      return merged;
    });
  }, [rawTasks]);

  useEffect(() => {
    if (!currentWeek) return;
    const load = async () => {
      try {
        const minutes: Record<string, number> = {};
        const deleted: Record<string, boolean> = {};
        const sessions = await window.electronAPI.sessions.getByWeek(currentWeek.id);
        
        for (const task of rawTasks) {
          minutes[task.id] = await window.electronAPI.sessions.getByTask(task.id, currentWeek.id);
          deleted[task.id] = sessions.some((s: Session) => s.task_id === task.id && s.is_deleted);
        }
        setTaskMinutes(minutes);
        setHasDeletedSession(deleted);
      } catch (err) {
        console.error('Failed to load session data:', err);
      }
    };
    load();
  }, [rawTasks, currentWeek, activeSession]);

  // ── Drag handlers ──────────────────────────────────────────────────────────
  const handleDragStart = (taskId: string) => (e: React.DragEvent) => {
    setDragFromId(taskId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (taskId: string) => (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (taskId !== dragFromId) setDragOverId(taskId);
  };

  const handleDrop = (taskId: string) => (e: React.DragEvent) => {
    e.preventDefault();
    if (!dragFromId || dragFromId === taskId) return;
    const current = tasks.map(t => t.id);
    const fromIdx = current.indexOf(dragFromId);
    const toIdx   = current.indexOf(taskId);
    if (fromIdx < 0 || toIdx < 0) return;
    const next = [...current];
    next.splice(fromIdx, 1);
    next.splice(toIdx, 0, dragFromId);
    saveOrder(next);
    setTaskOrder(next);
    setDragFromId(null);
    setDragOverId(null);
  };

  const handleDragEnd = () => {
    setDragFromId(null);
    setDragOverId(null);
  };

  // ── RefreshMinutes helper ──────────────────────────────────────────────────
  const refreshMinutes = useCallback(async () => {
    if (!currentWeek) return;
    try {
      const minutes: Record<string, number> = {};
      const deleted: Record<string, boolean> = {};
      const sessions = await window.electronAPI.sessions.getByWeek(currentWeek.id);
      for (const task of rawTasks) {
        minutes[task.id] = await window.electronAPI.sessions.getByTask(task.id, currentWeek.id);
        deleted[task.id] = sessions.some((s: Session) => s.task_id === task.id && s.is_deleted);
      }
      setTaskMinutes(minutes);
      setHasDeletedSession(deleted);
    } catch (err) {
      console.error('Failed to refresh minutes:', err);
    }
  }, [rawTasks, currentWeek]);

  // ── Session handlers ───────────────────────────────────────────────────────
  const handleStartSession = async (task: Task) => {
    if (activeSession) return;
    await startSession(task, taskMinutes[task.id] || 0);
  };

  const handleStopSession = async (focusRating: number, notes: string, endTimeOverride?: string) => {
    await stopSession(focusRating, notes, endTimeOverride);
    await refreshMinutes();
    await refreshWeek();
  };

  const handleCloseWeek = async () => {
    if (!currentWeek) return;
    const analytics = await window.electronAPI.analytics.weekly(currentWeek.id);
    setWeeklyAnalytics(analytics);
    setShowClosureModal(true);
  };

  const confirmCloseWeek = async () => {
    await closeWeek();
    setShowClosureModal(false);
    await refreshTasks();
    await refreshWeek();
  };

  const handleManualSession = async (taskId: string, weekId: string, startTime: string, endTime: string, focusRating: number | null, notes: string | null) => {
    await window.electronAPI.sessions.createManual(taskId, weekId, startTime, endTime, focusRating, notes);
    await refreshMinutes();
    await refreshWeek();
  };

  // ── Last session edit ──────────────────────────────────────────────────────
  const handleEditLastSession = async (task: Task) => {
    if (!currentWeek) return;
    const session = await window.electronAPI.sessions.getLastByTask(task.id, currentWeek.id);
    if (!session) return; // no sessions yet, nothing to edit
    setEditingSession(session);
    setEditingSessionTask(task);
  };

  const handleSaveSessionEdit = async (sessionId: string, updates: { start_time: string; end_time: string }) => {
    await window.electronAPI.sessions.update(sessionId, updates);
    await refreshMinutes();
    await refreshWeek();
    setEditingSession(null);
    setEditingSessionTask(null);
  };

  // ── Delete/Restore last session ────────────────────────────────────────────
  const handleDeleteLastSession = async (task: Task) => {
    if (!currentWeek) return;
    const result = await window.electronAPI.sessions.deleteLastByTask(task.id, currentWeek.id);
    if (result.deleted) {
      // Update hasDeletedSession state for this task
      setHasDeletedSession(prev => ({ ...prev, [task.id]: result.hasDeleted }));
      await refreshMinutes();
      await refreshWeek();
    }
  };

  const handleRestoreLastSession = async (task: Task) => {
    if (!currentWeek) return;
    const result = await window.electronAPI.sessions.restoreLastDeleted(task.id, currentWeek.id);
    if (result.restored) {
      // Check if there are still more deleted sessions
      const sessions = await window.electronAPI.sessions.getByWeek(currentWeek.id);
      const stillHasDeleted = sessions.some((s: Session) => s.task_id === task.id && s.is_deleted);
      setHasDeletedSession(prev => ({ ...prev, [task.id]: stillHasDeleted }));
      await refreshMinutes();
      await refreshWeek();
    }
  };

  const activeTask = rawTasks.find(t => t.id === activeSession?.task_id);

  // ── Error state ────────────────────────────────────────────────────────────
  if (error) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${isDark ? 'bg-dark-bg' : 'bg-light-bg'}`}>
        <div className="max-w-md p-8 rounded-2xl border border-red-500/30 bg-red-500/5 text-center space-y-3">
          <div className="text-3xl">⚠️</div>
          <h2 className="text-lg font-bold text-red-400">Electron API unavailable</h2>
          <p className={`text-sm ${isDark ? 'text-dark-secondary' : 'text-light-secondary'}`}>{error}</p>
          <code className="block text-xs bg-black/30 rounded-lg px-3 py-2 text-violet-400">npm run dev</code>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen flex flex-col ${isDark ? 'bg-dark-bg text-dark-text' : 'bg-light-bg text-light-text'}`}>
      {/* ── Header ── */}
      <WeekHeader
        week={currentWeek}
        targetProductiveHours={targetProductiveHours}
        onTargetChange={(h) => {
          setTargetProductiveHours(h);
          localStorage.setItem('time-cracker-target-hours', String(h));
        }}
        tasks={tasks}
        onCloseWeek={handleCloseWeek}
      />

      {/* ── Main ── */}
      <main className="flex-1 px-8 py-8 max-w-screen-xl mx-auto w-full">
        {/* Title row */}
        <div className="flex items-end justify-between mb-10">
          <div>
            <h1 className={`text-2xl font-bold tracking-tight ${isDark ? 'text-dark-text' : 'text-light-text'}`}>
              Weekly Schedule
            </h1>
            <p className={`text-sm mt-1 ${isDark ? 'text-dark-muted' : 'text-light-muted'}`}>
              {tasks.length > 0
                ? `${tasks.length} task${tasks.length !== 1 ? 's' : ''} · click a bar to start a session`
                : 'Add your first task to begin'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {currentWeek && tasks.length > 0 && (
              <button
                onClick={() => setShowManualEntry(true)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm transition-all duration-200 active:scale-95
                  ${isDark ? 'bg-dark-border hover:bg-dark-hover text-dark-secondary' : 'bg-light-border hover:bg-light-hover text-light-secondary'}`}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                  <circle cx="12" cy="12" r="10"/><polyline points="12,6 12,12 16,14"/>
                </svg>
                Log Past Session
              </button>
            )}
            <TaskManager onCreateTask={createTask} />
          </div>
        </div>

        {/* Task grid */}
        {tasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-32 space-y-5">
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center text-2xl"
              style={{ background: isDark ? '#18181c' : '#f0f0f5', border: `1.5px solid ${isDark ? '#26262e' : '#e0e0e8'}` }}
            >
              ⏱
            </div>
            <div className="text-center space-y-1">
              <h2 className={`text-lg font-semibold ${isDark ? 'text-dark-text' : 'text-light-text'}`}>No tasks yet</h2>
              <p className={`text-sm ${isDark ? 'text-dark-muted' : 'text-light-muted'}`}>
                Create a task and assign it weekly hours to get started
              </p>
            </div>
            <TaskManager onCreateTask={createTask} />
          </div>
        ) : (
          <div className="flex flex-wrap gap-8 items-end pt-4">
            {tasks.map(task => (
              <TaskBar
                key={task.id}
                task={task}
                actualMinutes={taskMinutes[task.id] || 0}
                onStart={() => handleStartSession(task)}
                onEdit={() => setEditingTask(task)}
                onDelete={() => deleteTask(task.id)}
                onEditLastSession={() => handleEditLastSession(task)}
                onDeleteLastSession={() => handleDeleteLastSession(task)}
                onRestoreLastSession={() => handleRestoreLastSession(task)}
                hasDeletedSession={hasDeletedSession[task.id] || false}
                isActive={activeSession?.task_id === task.id}
                disabled={!!activeSession && activeSession.task_id !== task.id}
                dragging={dragFromId === task.id}
                dragOver={dragOverId === task.id}
                onDragStart={handleDragStart(task.id)}
                onDragOver={handleDragOver(task.id)}
                onDragEnd={handleDragEnd}
                onDrop={handleDrop(task.id)}
              />
            ))}
          </div>
        )}
      </main>

      {/* ── Overview panel ── */}
      {tasks.length > 0 && currentWeek && (
        <OverviewPanel
          tasks={tasks}
          weekId={currentWeek.id}
          taskMinutes={taskMinutes}
        />
      )}

      {/* ── Overlays ── */}
      {activeSession && (
        <SessionTimer
          task={activeTask || null}
          timeRemaining={timeRemaining}
          isRunning={isRunning}
          onPause={pauseSession}
          onResume={resumeSession}
          onStop={handleStopSession}
        />
      )}

      <WeekClosureModal
        isOpen={showClosureModal}
        weekData={weeklyAnalytics}
        onConfirm={confirmCloseWeek}
        onCancel={() => setShowClosureModal(false)}
      />

      {editingTask && (
        <TaskEditor
          task={editingTask}
          isOpen={true}
          onClose={() => setEditingTask(null)}
          onSave={async (id, updates) => { await updateTask(id, updates); setEditingTask(null); }}
        />
      )}

      {showManualEntry && currentWeek && (
        <ManualSessionEntry
          tasks={tasks}
          weekId={currentWeek.id}
          onSubmit={handleManualSession}
          onClose={() => setShowManualEntry(false)}
        />
      )}

      {editingSession && editingSessionTask && (
        <SessionEditModal
          session={editingSession}
          task={editingSessionTask}
          onSave={handleSaveSessionEdit}
          onClose={() => { setEditingSession(null); setEditingSessionTask(null); }}
        />
      )}

      <DataManager />
    </div>
  );
}

function App() {
  return (
    <ThemeProvider>
      <AppInner />
    </ThemeProvider>
  );
}

export default App;
