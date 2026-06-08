import React, { useState, useMemo } from 'react';
import { Session, Task } from '../types';
import { useTheme } from '../context/ThemeContext';

interface SessionEditModalProps {
  session: Session;
  task: Task;
  onSave: (sessionId: string, updates: { start_time: string; end_time: string }) => Promise<void>;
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

function toLocalInput(isoStr: string): string {
  const d = new Date(isoStr);
  // Format: YYYY-MM-DDTHH:MM
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export const SessionEditModal: React.FC<SessionEditModalProps> = ({ session, task, onSave, onClose }) => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const accent = toHex(task.color);

  const [startVal, setStartVal] = useState(() => toLocalInput(session.start_time));
  const [endVal,   setEndVal]   = useState(() => session.end_time ? toLocalInput(session.end_time) : toLocalInput(new Date().toISOString()));
  const [saving, setSaving]     = useState(false);
  const [error, setError]       = useState('');

  const durationMins = useMemo(() => {
    if (!startVal || !endVal) return null;
    const diff = (new Date(endVal).getTime() - new Date(startVal).getTime()) / 60000;
    return diff > 0 ? Math.floor(diff) : null;
  }, [startVal, endVal]);

  const formatDuration = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h > 0 && m > 0) return `${h}h ${m}m`;
    if (h > 0) return `${h}h`;
    return `${m}m`;
  };

  const surface   = isDark ? 'bg-dark-card border-dark-border' : 'bg-light-surface border-light-border shadow-float';
  const inputBase = isDark
    ? 'bg-dark-surface border-dark-border text-dark-text placeholder-dark-muted focus:border-dark-accent'
    : 'bg-light-card border-light-border text-light-text placeholder-light-muted focus:border-light-accent';
  const labelColor = isDark ? 'text-dark-secondary' : 'text-light-secondary';
  const textPrim   = isDark ? 'text-dark-text' : 'text-light-text';
  const cancelBtn  = isDark
    ? 'bg-dark-border hover:bg-dark-hover text-dark-secondary'
    : 'bg-light-border hover:bg-light-hover text-light-secondary';

  const handleSave = async () => {
    setError('');
    if (!durationMins) { setError('End time must be after start time'); return; }
    setSaving(true);
    try {
      await onSave(session.id, {
        start_time: new Date(startVal).toISOString(),
        end_time:   new Date(endVal).toISOString(),
      });
      onClose();
    } catch (e: any) {
      setError(e.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50 p-4 animate-fade-in"
      style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}>
      <div className={`border rounded-2xl p-7 w-full max-w-sm space-y-5 animate-scale-in ${surface}`}>
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h3 className={`text-lg font-bold ${textPrim}`}>Edit Session</h3>
            <div className="flex items-center gap-2 mt-0.5">
              <div className="w-2.5 h-2.5 rounded-full" style={{ background: accent }} />
              <p className={`text-xs ${labelColor}`}>{task.name} — last session</p>
            </div>
          </div>
          <button onClick={onClose}
            className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm transition-colors
              ${isDark ? 'hover:bg-dark-hover text-dark-muted' : 'hover:bg-light-hover text-light-muted'}`}>
            ✕
          </button>
        </div>

        {/* Start */}
        <div className="space-y-1.5">
          <label className={`text-xs font-semibold uppercase tracking-wide ${labelColor}`}>Start time</label>
          <input
            type="datetime-local"
            value={startVal}
            onChange={e => setStartVal(e.target.value)}
            className={`w-full px-3.5 py-2.5 rounded-xl border text-sm transition-colors focus:outline-none ${inputBase}`}
          />
        </div>

        {/* End */}
        <div className="space-y-1.5">
          <label className={`text-xs font-semibold uppercase tracking-wide ${labelColor}`}>End time</label>
          <input
            type="datetime-local"
            value={endVal}
            onChange={e => setEndVal(e.target.value)}
            className={`w-full px-3.5 py-2.5 rounded-xl border text-sm transition-colors focus:outline-none ${inputBase}`}
          />
        </div>

        {/* Duration preview */}
        {durationMins !== null && (
          <div className="flex items-center justify-between px-4 py-3 rounded-xl"
            style={{ background: `${accent}15`, border: `1px solid ${accent}30` }}>
            <span className={`text-sm font-medium ${textPrim}`}>New duration</span>
            <span className="text-lg font-bold num" style={{ color: accent }}>{formatDuration(durationMins)}</span>
          </div>
        )}

        {error && (
          <div className="text-xs font-medium text-red-400 bg-red-500/10 px-3 py-2 rounded-xl border border-red-500/20">
            {error}
          </div>
        )}

        <div className="flex gap-2.5 pt-1">
          <button onClick={onClose}
            className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-colors ${cancelBtn}`}>
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving || !durationMins}
            className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white transition-all active:scale-95 disabled:opacity-50"
            style={{ background: accent }}>
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </div>
    </div>
  );
};
