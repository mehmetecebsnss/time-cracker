import React from 'react';
import { WeeklyAnalytics } from '../types';
import { TimeEngine } from '../services/timeEngine';
import { useTheme } from '../context/ThemeContext';

interface WeekClosureModalProps {
  isOpen: boolean;
  weekData: WeeklyAnalytics[];
  onConfirm: () => void;
  onCancel: () => void;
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

export const WeekClosureModal: React.FC<WeekClosureModalProps> = ({
  isOpen, weekData, onConfirm, onCancel,
}) => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  if (!isOpen) return null;

  const totalActual = weekData.reduce((s, t) => s + t.actual_minutes, 0);
  const totalTarget = weekData.reduce((s, t) => s + t.weekly_target_minutes, 0);
  const achievement = totalTarget > 0 ? (totalActual / totalTarget) * 100 : 0;

  const surface    = isDark ? 'bg-dark-card border-dark-border'  : 'bg-light-surface border-light-border shadow-float';
  const rowBg      = isDark ? 'bg-dark-surface'  : 'bg-light-card border border-light-border';
  const textPrim   = isDark ? 'text-dark-text'   : 'text-light-text';
  const textMuted  = isDark ? 'text-dark-muted'  : 'text-light-muted';
  const textSec    = isDark ? 'text-dark-secondary' : 'text-light-secondary';
  const statBg     = isDark ? 'bg-dark-surface border-dark-border' : 'bg-light-card border-light-border';
  const cancelBtn  = isDark
    ? 'bg-dark-border hover:bg-dark-hover text-dark-secondary'
    : 'bg-light-border hover:bg-light-hover text-light-secondary';

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50 p-4 animate-fade-in"
      style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(6px)' }}>
      <div className={`border rounded-2xl p-7 w-full max-w-lg space-y-6 animate-scale-in max-h-[90vh] overflow-y-auto ${surface}`}>

        {/* Header */}
        <div>
          <div className={`text-xs font-semibold uppercase tracking-widest mb-1 ${textMuted}`}>Week review</div>
          <h2 className={`text-2xl font-bold ${textPrim}`}>Close this week?</h2>
          <p className={`text-sm mt-1 ${textSec}`}>Your progress will be saved and counters reset.</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3">
          <div className={`border rounded-xl p-4 ${statBg}`}>
            <div className={`text-xs font-semibold uppercase tracking-wide mb-1 ${textMuted}`}>Total logged</div>
            <div className={`text-3xl font-bold num ${textPrim}`}>{TimeEngine.formatMinutesToHours(totalActual)}</div>
          </div>
          <div className={`border rounded-xl p-4 ${statBg}`}>
            <div className={`text-xs font-semibold uppercase tracking-wide mb-1 ${textMuted}`}>Target hit</div>
            <div className={`text-3xl font-bold num ${achievement >= 100 ? 'text-emerald-400' : achievement >= 70 ? 'text-amber-400' : 'text-red-400'}`}>
              {achievement.toFixed(0)}%
            </div>
          </div>
        </div>

        {/* Task list */}
        <div className="space-y-2">
          <div className={`text-xs font-semibold uppercase tracking-wide ${textMuted}`}>Per task</div>
          {weekData.map(task => {
            const hex = toHex(task.color);
            const pct = task.weekly_target_minutes > 0
              ? Math.min((task.actual_minutes / task.weekly_target_minutes) * 100, 100)
              : 0;
            const dev = TimeEngine.calculateDeviation(task.actual_minutes, task.weekly_target_minutes);
            const devPos = dev >= 0;

            return (
              <div key={task.id} className={`rounded-xl p-3.5 ${rowBg}`}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: hex }} />
                    <span className={`text-sm font-medium truncate ${textPrim}`}>{task.name}</span>
                    <span className={`text-xs ${textMuted}`}>{task.category}</span>
                  </div>
                  <div className="text-right flex-shrink-0 ml-3">
                    <span className={`text-sm num font-semibold ${textPrim}`}>
                      {TimeEngine.formatMinutesToHours(task.actual_minutes)}
                    </span>
                    <span className={`text-xs ${textMuted}`}> / {TimeEngine.formatMinutesToHours(task.weekly_target_minutes)}</span>
                    <div className={`text-xs font-semibold ${devPos ? 'text-emerald-400' : 'text-red-400'}`}>
                      {devPos ? '+' : ''}{dev.toFixed(0)}%
                      {task.avg_focus != null && <span className={`ml-1.5 font-normal ${textMuted}`}>· {task.avg_focus.toFixed(1)} focus</span>}
                    </div>
                  </div>
                </div>
                {/* Mini progress bar */}
                <div className={`h-1 rounded-full ${isDark ? 'bg-dark-border' : 'bg-light-border'} overflow-hidden`}>
                  <div className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${pct}%`, background: hex }} />
                </div>
              </div>
            );
          })}
        </div>

        {/* Warning */}
        <div className="flex items-start gap-3 px-4 py-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
          <span className="text-amber-400 text-sm mt-0.5">⚠</span>
          <p className="text-xs text-amber-300/80">This action cannot be undone. Task time counters will reset for the new week.</p>
        </div>

        {/* Actions */}
        <div className="flex gap-2.5">
          <button onClick={onCancel}
            className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-colors ${cancelBtn}`}>
            Keep open
          </button>
          <button onClick={onConfirm}
            className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white transition-all bg-dark-accent hover:bg-dark-accentHover active:scale-95">
            Close & reset
          </button>
        </div>
      </div>
    </div>
  );
};
