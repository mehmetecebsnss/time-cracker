import React, { useState } from 'react';
import { useTheme } from '../context/ThemeContext';

interface TaskManagerProps {
  onCreateTask: (task: {
    name: string;
    category: string;
    weekly_target_minutes: number;
    min_required_minutes: number;
    stretch_target_minutes: number | null;
    color: string;
    pomodoro_length_minutes: number | null;
  }) => void;
}

const COLORS = [
  { label: 'Violet',  value: 'bg-purple-500',  hex: '#a855f7' },
  { label: 'Blue',    value: 'bg-blue-500',     hex: '#3b82f6' },
  { label: 'Indigo',  value: 'bg-indigo-500',   hex: '#6366f1' },
  { label: 'Teal',    value: 'bg-teal-500',     hex: '#14b8a6' },
  { label: 'Green',   value: 'bg-green-500',    hex: '#22c55e' },
  { label: 'Amber',   value: 'bg-yellow-500',   hex: '#eab308' },
  { label: 'Red',     value: 'bg-red-500',      hex: '#ef4444' },
  { label: 'Pink',    value: 'bg-pink-500',     hex: '#ec4899' },
  { label: 'Orange',  value: 'bg-orange-500',   hex: '#f97316' },
  { label: 'Cyan',    value: 'bg-cyan-500',     hex: '#06b6d4' },
];

function PlusIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
    </svg>
  );
}

export const TaskManager: React.FC<TaskManagerProps> = ({ onCreateTask }) => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const [isOpen, setIsOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    category: '',
    weeklyHours: 10,
    minHours: 5,
    color: 'bg-purple-500',
    pomodoroMin: 25,
    pomodoroEnabled: true,
  });

  const surface    = isDark ? 'bg-dark-card border-dark-border'   : 'bg-light-surface border-light-border shadow-float';
  const inputBase  = isDark
    ? 'bg-dark-surface border-dark-border text-dark-text placeholder-dark-muted focus:border-dark-accent'
    : 'bg-light-card border-light-border text-light-text placeholder-light-muted focus:border-light-accent';
  const labelColor = isDark ? 'text-dark-secondary' : 'text-light-secondary';
  const textPrim   = isDark ? 'text-dark-text'   : 'text-light-text';
  const cancelBtn  = isDark
    ? 'bg-dark-border hover:bg-dark-hover text-dark-secondary'
    : 'bg-light-border hover:bg-light-hover text-light-secondary';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onCreateTask({
      name: form.name,
      category: form.category,
      weekly_target_minutes: form.weeklyHours * 60,
      min_required_minutes:  form.minHours * 60,
      stretch_target_minutes: null,
      color: form.color,
      pomodoro_length_minutes: form.pomodoroEnabled ? form.pomodoroMin : null,
    });
    setForm({ name: '', category: '', weeklyHours: 10, minHours: 5, color: 'bg-purple-500', pomodoroMin: 25, pomodoroEnabled: true });
    setIsOpen(false);
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm text-white transition-all duration-200
          bg-dark-accent hover:bg-dark-accentHover active:scale-95 shadow-glow"
      >
        <PlusIcon />
        New Task
      </button>

      {isOpen && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4 animate-fade-in"
          style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}>
          <div className={`border rounded-2xl p-7 w-full max-w-md space-y-5 animate-scale-in max-h-[90vh] overflow-y-auto ${surface}`}>
            
            {/* Header */}
            <div className="flex items-center justify-between">
              <div>
                <h3 className={`text-lg font-bold ${textPrim}`}>New Task</h3>
                <p className={`text-xs mt-0.5 ${labelColor}`}>Add to your weekly schedule</p>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors text-sm
                  ${isDark ? 'hover:bg-dark-hover text-dark-muted' : 'hover:bg-light-hover text-light-muted'}`}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Name */}
              <div className="space-y-1.5">
                <label className={`text-xs font-semibold uppercase tracking-wide ${labelColor}`}>Task Name</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-sm transition-colors focus:outline-none ${inputBase}`}
                  placeholder="e.g. Deep Work"
                  required
                />
              </div>

              {/* Category */}
              <div className="space-y-1.5">
                <label className={`text-xs font-semibold uppercase tracking-wide ${labelColor}`}>Category</label>
                <input
                  type="text"
                  value={form.category}
                  onChange={e => setForm({ ...form, category: e.target.value })}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-sm transition-colors focus:outline-none ${inputBase}`}
                  placeholder="e.g. Work, Study, Health"
                  required
                />
              </div>

              {/* Hours */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className={`text-xs font-semibold uppercase tracking-wide ${labelColor}`}>Weekly Target</label>
                  <div className="relative">
                    <input
                      type="number"
                      value={form.weeklyHours}
                      onChange={e => setForm({ ...form, weeklyHours: Number(e.target.value) })}
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-sm transition-colors focus:outline-none num ${inputBase}`}
                      min="1" max="168" required
                    />
                    <span className={`absolute right-3 top-1/2 -translate-y-1/2 text-xs pointer-events-none ${labelColor}`}>h</span>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className={`text-xs font-semibold uppercase tracking-wide ${labelColor}`}>Minimum</label>
                  <div className="relative">
                    <input
                      type="number"
                      value={form.minHours}
                      onChange={e => setForm({ ...form, minHours: Number(e.target.value) })}
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-sm transition-colors focus:outline-none num ${inputBase}`}
                      min="0" max="168" required
                    />
                    <span className={`absolute right-3 top-1/2 -translate-y-1/2 text-xs pointer-events-none ${labelColor}`}>h</span>
                  </div>
                </div>
              </div>

              {/* Color */}
              <div className="space-y-2">
                <label className={`text-xs font-semibold uppercase tracking-wide ${labelColor}`}>Color</label>
                <div className="flex flex-wrap gap-2">
                  {COLORS.map(c => (
                    <button
                      key={c.value}
                      type="button"
                      onClick={() => setForm({ ...form, color: c.value })}
                      className="w-8 h-8 rounded-lg transition-transform active:scale-90"
                      style={{
                        background: c.hex,
                        boxShadow: form.color === c.value ? `0 0 0 2px ${isDark ? '#0c0c0e' : '#f5f5f7'}, 0 0 0 4px ${c.hex}` : 'none',
                        transform: form.color === c.value ? 'scale(1.15)' : 'scale(1)',
                      }}
                      title={c.label}
                    />
                  ))}
                </div>
              </div>

              {/* Pomodoro */}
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
                    <input
                      type="number"
                      value={form.pomodoroMin}
                      onChange={e => setForm({ ...form, pomodoroMin: Number(e.target.value) })}
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-sm transition-colors focus:outline-none num ${inputBase}`}
                      min="5" step="5"
                    />
                    <span className={`absolute right-3 top-1/2 -translate-y-1/2 text-xs pointer-events-none ${labelColor}`}>min</span>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-colors ${cancelBtn}`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white transition-all bg-dark-accent hover:bg-dark-accentHover active:scale-95"
                >
                  Create Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
