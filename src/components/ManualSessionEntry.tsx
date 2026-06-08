import React, { useState, useMemo } from 'react';
import { Task } from '../types';
import { useTheme } from '../context/ThemeContext';

interface ManualSessionEntryProps {
  tasks: Task[];
  weekId: string;
  onSubmit: (taskId: string, weekId: string, startTime: string, endTime: string, focusRating: number | null, notes: string | null) => Promise<void>;
  onClose: () => void;
}

const COLOR_MAP: Record<string, string> = {
  'bg-blue-500':   '#3b82f6',
  'bg-purple-500': '#a855f7',
  'bg-green-500':  '#22c55e',
  'bg-yellow-500': '#eab308',
  'bg-red-500':    '#ef4444',
  'bg-pink-500':   '#ec4899',
  'bg-indigo-500': '#6366f1',
  'bg-teal-500':   '#14b8a6',
  'bg-orange-500': '#f97316',
  'bg-cyan-500':   '#06b6d4',
};
const toHex = (c: string) => COLOR_MAP[c] ?? '#7c6af5';

const FOCUS_LABELS = ['', 'Distracted', 'Low', 'Okay', 'Good', 'Deep Flow'];

function ClockIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <circle cx="12" cy="12" r="10"/><polyline points="12,6 12,12 16,14"/>
    </svg>
  );
}

export const ManualSessionEntry: React.FC<ManualSessionEntryProps> = ({ tasks, weekId, onSubmit, onClose }) => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const [selectedTaskId, setSelectedTaskId] = useState(tasks.length > 0 ? tasks[0].id : '');
  const [startDate, setStartDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endDate, setEndDate] = useState('');
  const [endTime, setEndTime] = useState('');
  const [focusRating, setFocusRating] = useState<number | null>(null);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Auto-fill today's date on first open
  useState(() => {
    const today = new Date();
    const dateStr = today.toISOString().split('T')[0];
    setStartDate(dateStr);
    setEndDate(dateStr);
  });

  const selectedTask = tasks.find(t => t.id === selectedTaskId);
  const accent = selectedTask ? toHex(selectedTask.color) : '#a855f7';

  // Calculate duration
  const calculatedMinutes = useMemo(() => {
    if (!startDate || !startTime || !endDate || !endTime) return null;
    const start = new Date(`${startDate}T${startTime}`);
    const end = new Date(`${endDate}T${endTime}`);
    const diffMs = end.getTime() - start.getTime();
    if (diffMs <= 0) return null;
    return Math.floor(diffMs / 60000);
  }, [startDate, startTime, endDate, endTime]);

  const formatDuration = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h > 0 && m > 0) return `${h}h ${m}m`;
    if (h > 0) return `${h}h`;
    return `${m}m`;
  };

  const surface   = isDark ? 'bg-dark-card border-dark-border'   : 'bg-light-surface border-light-border shadow-float';
  const inputBase = isDark
    ? 'bg-dark-surface border-dark-border text-dark-text placeholder-dark-muted focus:border-dark-accent'
    : 'bg-light-card border-light-border text-light-text placeholder-light-muted focus:border-light-accent';
  const labelColor = isDark ? 'text-dark-secondary' : 'text-light-secondary';
  const textPrim   = isDark ? 'text-dark-text'   : 'text-light-text';
  const textMuted  = isDark ? 'text-dark-muted'  : 'text-light-muted';
  const cancelBtn  = isDark
    ? 'bg-dark-border hover:bg-dark-hover text-dark-secondary'
    : 'bg-light-border hover:bg-light-hover text-light-secondary';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (!selectedTaskId) { setError('Please select a task'); return; }
    if (!startDate || !startTime) { setError('Please enter start date and time'); return; }
    if (!endDate || !endTime) { setError('Please enter end date and time'); return; }
    
    const startISO = new Date(`${startDate}T${startTime}`).toISOString();
    const endISO = new Date(`${endDate}T${endTime}`).toISOString();
    
    if (new Date(endISO) <= new Date(startISO)) {
      setError('End time must be after start time');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(selectedTaskId, weekId, startISO, endISO, focusRating, notes || null);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save session');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50 p-4 animate-fade-in"
      style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}>
      <div className={`border rounded-2xl p-7 w-full max-w-md space-y-5 animate-scale-in max-h-[90vh] overflow-y-auto ${surface}`}>
        
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h3 className={`text-lg font-bold ${textPrim}`}>Log Past Session</h3>
            <p className={`text-xs mt-0.5 ${labelColor}`}>Record work done away from computer</p>
          </div>
          <button
            onClick={onClose}
            className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors text-sm
              ${isDark ? 'hover:bg-dark-hover text-dark-muted' : 'hover:bg-light-hover text-light-muted'}`}
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Task Selection */}
          <div className="space-y-1.5">
            <label className={`text-xs font-semibold uppercase tracking-wide ${labelColor}`}>Task</label>
            <select
              value={selectedTaskId}
              onChange={e => setSelectedTaskId(e.target.value)}
              className={`w-full px-3.5 py-2.5 rounded-xl border text-sm transition-colors focus:outline-none ${inputBase}`}
              required
            >
              {tasks.map(t => (
                <option key={t.id} value={t.id}>{t.name} ({t.category})</option>
              ))}
            </select>
            {selectedTask && (
              <div className="flex items-center gap-2 mt-1">
                <div className="w-3 h-3 rounded-full" style={{ background: accent }} />
                <span className={`text-xs ${textMuted}`}>{selectedTask.category}</span>
              </div>
            )}
          </div>

          {/* Start Date/Time */}
          <div className="space-y-1.5">
            <label className={`text-xs font-semibold uppercase tracking-wide ${labelColor}`}>
              <span className="flex items-center gap-1.5"><ClockIcon /> Start Time</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={startDate}
                onChange={e => setStartDate(e.target.value)}
                className={`px-3 py-2.5 rounded-xl border text-sm transition-colors focus:outline-none ${inputBase}`}
                required
              />
              <input
                type="time"
                value={startTime}
                onChange={e => setStartTime(e.target.value)}
                className={`px-3 py-2.5 rounded-xl border text-sm transition-colors focus:outline-none ${inputBase}`}
                required
              />
            </div>
          </div>

          {/* End Date/Time */}
          <div className="space-y-1.5">
            <label className={`text-xs font-semibold uppercase tracking-wide ${labelColor}`}>
              <span className="flex items-center gap-1.5"><ClockIcon /> End Time</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={endDate}
                onChange={e => setEndDate(e.target.value)}
                className={`px-3 py-2.5 rounded-xl border text-sm transition-colors focus:outline-none ${inputBase}`}
                required
              />
              <input
                type="time"
                value={endTime}
                onChange={e => setEndTime(e.target.value)}
                className={`px-3 py-2.5 rounded-xl border text-sm transition-colors focus:outline-none ${inputBase}`}
                required
              />
            </div>
          </div>

          {/* Calculated Duration */}
          {calculatedMinutes !== null && (
            <div
              className="flex items-center justify-between px-4 py-3 rounded-xl"
              style={{
                background: `${accent}15`,
                border: `1px solid ${accent}30`,
              }}
            >
              <span className={`text-sm font-medium ${textPrim}`}>Duration</span>
              <span className="text-lg font-bold num" style={{ color: accent }}>
                {formatDuration(calculatedMinutes)}
              </span>
            </div>
          )}

          {/* Focus Rating (Optional) */}
          <div className="space-y-2">
            <label className={`text-xs font-semibold uppercase tracking-wide ${labelColor}`}>
              Focus Quality <span className={textMuted}>(optional)</span>
            </label>
            <div className="flex gap-2">
              {[1,2,3,4,5].map(r => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setFocusRating(focusRating === r ? null : r)}
                  className="flex-1 py-2 rounded-xl text-sm font-bold transition-all active:scale-95"
                  style={{
                    background: focusRating === r ? accent : (isDark ? '#26262e' : '#e8e8f0'),
                    color:      focusRating === r ? '#fff'  : (isDark ? '#55556a' : '#9090a8'),
                    boxShadow:  focusRating === r ? `0 0 12px ${accent}50` : 'none',
                  }}
                >
                  {r}
                </button>
              ))}
            </div>
            {focusRating && <p className={`text-xs text-center ${textMuted}`}>{FOCUS_LABELS[focusRating]}</p>}
          </div>

          {/* Notes */}
          <div className="space-y-1.5">
            <label className={`text-xs font-semibold uppercase tracking-wide ${labelColor}`}>
              Notes <span className={textMuted}>(optional)</span>
            </label>
            <textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              className={`w-full px-3.5 py-2.5 rounded-xl border text-sm transition-colors focus:outline-none resize-none ${inputBase}`}
              rows={2}
              placeholder="What did you work on?"
            />
          </div>

          {/* Error */}
          {error && (
            <div className="text-xs font-medium text-red-400 bg-red-500/10 px-3 py-2 rounded-xl border border-red-500/20">
              {error}
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-colors ${cancelBtn}`}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || calculatedMinutes === null}
              className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white transition-all active:scale-95 disabled:opacity-50"
              style={{ background: accent }}
            >
              {submitting ? 'Saving...' : 'Log Session'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
