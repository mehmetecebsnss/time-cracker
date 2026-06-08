import React, { useState } from 'react';
import { Task } from '../types';
import { useTheme } from '../context/ThemeContext';

interface TaskEditorProps {
  task: Task;
  isOpen: boolean;
  onClose: () => void;
  onSave: (taskId: string, updates: Partial<Task>) => void;
}

const COLORS = [
  { value: 'bg-purple-500',  hex: '#a855f7' },
  { value: 'bg-blue-500',    hex: '#3b82f6' },
  { value: 'bg-indigo-500',  hex: '#6366f1' },
  { value: 'bg-teal-500',    hex: '#14b8a6' },
  { value: 'bg-green-500',   hex: '#22c55e' },
  { value: 'bg-yellow-500',  hex: '#eab308' },
  { value: 'bg-red-500',     hex: '#ef4444' },
  { value: 'bg-pink-500',    hex: '#ec4899' },
  { value: 'bg-orange-500',  hex: '#f97316' },
  { value: 'bg-cyan-500',    hex: '#06b6d4' },
];

export const TaskEditor: React.FC<TaskEditorProps> = ({ task, isOpen, onClose, onSave }) => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const [form, setForm] = useState({
    name:         task.name,
    category:     task.category,
    weeklyHours:  task.weekly_target_minutes / 60,
    minHours:     task.min_required_minutes / 60,
    color:        task.color,
    pomodoroMin:  task.pomodoro_length_minutes ?? 25,
    pomodoroEnabled: task.pomodoro_length_minutes !== null,
  });

  const surface   = isDark ? 'bg-dark-card border-dark-border'   : 'bg-light-surface border-light-border shadow-float';
  const inputBase = isDark
    ? 'bg-dark-surface border-dark-border text-dark-text placeholder-dark-muted focus:border-dark-accent'
    : 'bg-light-card border-light-border text-light-text placeholder-light-muted focus:border-light-accent';
  const labelColor = isDark ? 'text-dark-secondary' : 'text-light-secondary';
  const textPrim   = isDark ? 'text-dark-text'   : 'text-light-text';
  const cancelBtn  = isDark
    ? 'bg-dark-border hover:bg-dark-hover text-dark-secondary'
    : 'bg-light-border hover:bg-light-hover text-light-secondary';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(task.id, {
      name:                   form.name,
      category:               form.category,
      weekly_target_minutes:  form.weeklyHours * 60,
      min_required_minutes:   form.minHours * 60,
      color:                  form.color,
      pomodoro_length_minutes: form.pomodoroEnabled ? form.pomodoroMin : null,
    });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50 p-4 animate-fade-in"
      style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}>
      <div className={`border rounded-2xl p-7 w-full max-w-md space-y-5 animate-scale-in max-h-[90vh] overflow-y-auto ${surface}`}>

        <div className="flex items-center justify-between">
          <div>
            <h3 className={`text-lg font-bold ${textPrim}`}>Edit Task</h3>
            <p className={`text-xs mt-0.5 ${labelColor}`}>{task.name}</p>
          </div>
          <button
            onClick={onClose}
            className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors text-sm
              ${isDark ? 'hover:bg-dark-hover text-dark-muted' : 'hover:bg-light-hover text-light-muted'}`}
          >✕</button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className={`text-xs font-semibold uppercase tracking-wide ${labelColor}`}>Task Name</label>
            <input type="text" value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })}
              className={`w-full px-3.5 py-2.5 rounded-xl border text-sm transition-colors focus:outline-none ${inputBase}`}
              required />
          </div>

          <div className="space-y-1.5">
            <label className={`text-xs font-semibold uppercase tracking-wide ${labelColor}`}>Category</label>
            <input type="text" value={form.category}
              onChange={e => setForm({ ...form, category: e.target.value })}
              className={`w-full px-3.5 py-2.5 rounded-xl border text-sm transition-colors focus:outline-none ${inputBase}`}
              required />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className={`text-xs font-semibold uppercase tracking-wide ${labelColor}`}>Weekly Target</label>
              <div className="relative">
                <input type="number" value={form.weeklyHours}
                  onChange={e => setForm({ ...form, weeklyHours: Number(e.target.value) })}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-sm transition-colors focus:outline-none num ${inputBase}`}
                  min="1" max="168" required />
                <span className={`absolute right-3 top-1/2 -translate-y-1/2 text-xs pointer-events-none ${labelColor}`}>h</span>
              </div>
            </div>
            <div className="space-y-1.5">
              <label className={`text-xs font-semibold uppercase tracking-wide ${labelColor}`}>Minimum</label>
              <div className="relative">
                <input type="number" value={form.minHours}
                  onChange={e => setForm({ ...form, minHours: Number(e.target.value) })}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-sm transition-colors focus:outline-none num ${inputBase}`}
                  min="0" max="168" required />
                <span className={`absolute right-3 top-1/2 -translate-y-1/2 text-xs pointer-events-none ${labelColor}`}>h</span>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className={`text-xs font-semibold uppercase tracking-wide ${labelColor}`}>Color</label>
            <div className="flex flex-wrap gap-2">
              {COLORS.map(c => (
                <button key={c.value} type="button"
                  onClick={() => setForm({ ...form, color: c.value })}
                  className="w-8 h-8 rounded-lg transition-transform active:scale-90"
                  style={{
                    background: c.hex,
                    boxShadow: form.color === c.value ? `0 0 0 2px ${isDark ? '#0c0c0e' : '#f5f5f7'}, 0 0 0 4px ${c.hex}` : 'none',
                    transform: form.color === c.value ? 'scale(1.15)' : 'scale(1)',
                  }}
                />
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className={`text-xs font-semibold uppercase tracking-wide ${labelColor}`}>Pomodoro Timer</label>
              <button
                type="button"
                onClick={() => setForm({ ...form, pomodoroEnabled: !form.pomodoroEnabled })}
                className="flex items-center gap-1.5 text-xs font-medium transition-colors"
                style={{ color: form.pomodoroEnabled ? '#a855f7' : (isDark ? '#55556a' : '#9090a8') }}
              >
                <div className={`w-10 h-5 rounded-full transition-colors relative ${form.pomodoroEnabled ? 'bg-purple-500' : (isDark ? 'bg-dark-border' : 'bg-light-border')}`}>
                  <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${form.pomodoroEnabled ? 'right-0.5' : 'left-0.5'}`} />
                </div>
                {form.pomodoroEnabled ? 'Enabled' : 'Disabled'}
              </button>
            </div>
            {form.pomodoroEnabled && (
              <div className="relative">
                <input type="number" value={form.pomodoroMin}
                  onChange={e => setForm({ ...form, pomodoroMin: Number(e.target.value) })}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-sm transition-colors focus:outline-none num ${inputBase}`}
                  min="5" step="5" />
                <span className={`absolute right-3 top-1/2 -translate-y-1/2 text-xs pointer-events-none ${labelColor}`}>min</span>
              </div>
            )}
          </div>

          <div className="flex gap-2.5 pt-2">
            <button type="button" onClick={onClose}
              className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-colors ${cancelBtn}`}>
              Cancel
            </button>
            <button type="submit"
              className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white transition-all bg-dark-accent hover:bg-dark-accentHover active:scale-95">
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
