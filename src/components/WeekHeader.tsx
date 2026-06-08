import React, { useState, useRef } from 'react';
import { Week, Task } from '../types';
import { TimeEngine } from '../services/timeEngine';
import { useTheme } from '../context/ThemeContext';

interface WeekHeaderProps {
  week: Week | null;
  targetProductiveHours: number;
  onTargetChange: (hours: number) => void;
  tasks: Task[];
  onCloseWeek: () => void;
}

function SunIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/>
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
      <line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/>
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
    </svg>
  );
}

export const WeekHeader: React.FC<WeekHeaderProps> = ({
  week,
  targetProductiveHours,
  onTargetChange,
  tasks,
  onCloseWeek,
}) => {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  const [editingTarget, setEditingTarget] = useState(false);
  const [draftHours, setDraftHours]       = useState(targetProductiveHours);
  const inputRef = useRef<HTMLInputElement>(null);

  const surface   = isDark ? 'bg-dark-surface border-dark-border'  : 'bg-light-surface border-light-border shadow-sm';
  const textPrim  = isDark ? 'text-dark-text'      : 'text-light-text';
  const textMuted = isDark ? 'text-dark-muted'     : 'text-light-muted';
  const textSec   = isDark ? 'text-dark-secondary' : 'text-light-secondary';
  const trackBg   = isDark ? 'bg-dark-border'      : 'bg-light-border';
  const badgeBg   = isDark ? 'bg-dark-border text-dark-secondary' : 'bg-light-border text-light-secondary';

  if (!week) {
    return (
      <header className={`border-b ${surface} px-8 py-5 drag-region`}>
        <div className="flex items-center gap-3">
          <div className={`w-2 h-2 rounded-full bg-dark-accent animate-pulse`} />
          <span className={`text-sm ${textMuted}`}>Initializing…</span>
        </div>
      </header>
    );
  }

  const weekProgress      = TimeEngine.getWeekProgress(week);
  const currentDay        = TimeEngine.getCurrentDayOfWeek();
  const allocatedMinutes  = tasks.reduce((s, t) => s + t.weekly_target_minutes, 0);
  const targetMinutes     = targetProductiveHours * 60;
  const unallocatedMinutes = Math.max(0, targetMinutes - allocatedMinutes);
  const allocatedPercent  = Math.min((allocatedMinutes / targetMinutes) * 100, 100);
  const shouldReset       = TimeEngine.shouldResetWeek(week);

  const weekStart = new Date(week.start_date);
  const weekEnd   = new Date(week.end_date);
  const dateRange = `${weekStart.toLocaleDateString('en', { month: 'short', day: 'numeric' })} – ${weekEnd.toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' })}`;

  return (
    <header className={`border-b ${surface} drag-region`}>
      <div className="px-8 py-4 flex items-center justify-between gap-8">

        {/* ── Brand + Week ── */}
        <div className="flex items-center gap-6 min-w-0 no-drag">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-dark-accent flex items-center justify-center">
              <span className="text-white text-xs font-bold">TC</span>
            </div>
            <span className={`text-sm font-semibold tracking-tight ${textPrim}`}>Time Cracker</span>
          </div>

          <div className={`w-px h-6 ${isDark ? 'bg-dark-border' : 'bg-light-border'}`} />

          <div>
            <div className={`text-xs font-medium ${textMuted} uppercase tracking-widest mb-0.5`}>This week</div>
            <div className={`text-sm font-medium ${textSec}`}>{dateRange}</div>
          </div>

          <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${badgeBg}`}>{currentDay}</span>

          {shouldReset && (
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-400">
              Week ended
            </span>
          )}
        </div>

        {/* ── Week timeline ── */}
        <div className="flex-1 max-w-xs no-drag">
          <div className="flex justify-between items-center mb-2">
            <span className={`text-xs font-medium ${textMuted}`}>Week timeline</span>
            <span className={`text-xs num font-medium ${textSec}`}>{weekProgress.toFixed(0)}%</span>
          </div>
          <div className={`h-1.5 rounded-full ${trackBg} overflow-hidden`}>
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-500 to-indigo-500 transition-all duration-700"
              style={{ width: `${weekProgress}%` }}
            />
          </div>
        </div>

        {/* ── Budget ── */}
        <div className="flex items-center gap-8 no-drag">
          <div className="text-right">
            <div className={`text-xs font-medium uppercase tracking-widest mb-1 ${textMuted}`}>Unallocated</div>
            <div className={`text-2xl font-bold num ${textPrim} leading-none`}>
              {TimeEngine.formatMinutesToHours(unallocatedMinutes)}
            </div>
            <div className={`text-xs ${textMuted} mt-1`}>
              of{' '}
              {editingTarget ? (
                <input
                  ref={inputRef}
                  type="number"
                  value={draftHours}
                  min={1}
                  max={168}
                  className={`inline-block w-12 text-center num font-semibold rounded-md px-1 py-0.5 border focus:outline-none transition-colors
                    ${isDark
                      ? 'bg-dark-hover border-dark-accent text-dark-text'
                      : 'bg-light-hover border-light-accent text-light-text'}`}
                  onChange={e => setDraftHours(Number(e.target.value))}
                  onBlur={() => {
                    const val = Math.min(168, Math.max(1, draftHours));
                    onTargetChange(val);
                    setDraftHours(val);
                    setEditingTarget(false);
                  }}
                  onKeyDown={e => {
                    if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                    if (e.key === 'Escape') { setDraftHours(targetProductiveHours); setEditingTarget(false); }
                  }}
                  autoFocus
                />
              ) : (
                <button
                  onClick={() => { setDraftHours(targetProductiveHours); setEditingTarget(true); setTimeout(() => inputRef.current?.select(), 10); }}
                  className={`num font-semibold underline decoration-dotted underline-offset-2 transition-colors
                    ${isDark ? 'text-dark-secondary hover:text-dark-text' : 'text-light-secondary hover:text-light-text'}`}
                  title="Click to change target"
                >
                  {targetProductiveHours}h
                </button>
              )}{' '}
              target
            </div>
          </div>

          <div className="w-32">
            <div className="flex justify-between mb-1.5">
              <span className={`text-xs ${textMuted}`}>{TimeEngine.formatMinutesToHours(allocatedMinutes)} used</span>
              <span className={`text-xs ${textMuted}`}>{targetProductiveHours}h</span>
            </div>
            <div className={`h-1.5 rounded-full ${trackBg} overflow-hidden`}>
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 transition-all duration-700"
                style={{ width: `${allocatedPercent}%` }}
              />
            </div>
          </div>

          {shouldReset && (
            <button
              onClick={onCloseWeek}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-amber-500 hover:bg-amber-400 text-black transition-colors no-drag"
            >
              Close Week
            </button>
          )}

          {/* Theme toggle */}
          <button
            onClick={toggleTheme}
            className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors no-drag
              ${isDark ? 'text-dark-secondary hover:bg-dark-hover hover:text-dark-text' : 'text-light-secondary hover:bg-light-hover hover:text-light-text'}`}
            title={isDark ? 'Switch to light' : 'Switch to dark'}
          >
            {isDark ? <SunIcon /> : <MoonIcon />}
          </button>
        </div>
      </div>
    </header>
  );
};
