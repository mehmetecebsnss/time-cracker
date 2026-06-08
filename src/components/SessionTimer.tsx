import React, { useState } from 'react';
import { Task } from '../types';
import { useTheme } from '../context/ThemeContext';

interface SessionTimerProps {
  task: Task | null;
  timeRemaining: number;   // always positive, counting down
  isRunning: boolean;
  onPause: () => void;
  onResume: () => void;
  onStop: (focusRating: number, notes: string, endTimeOverride?: string) => void;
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

function PauseIcon() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>;
}
function PlayIcon() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="5,3 19,12 5,21"/></svg>;
}
function StopIcon() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="3" width="18" height="18" rx="2"/></svg>;
}

/** Format seconds as "Xh Ym" when >= 3600s, otherwise "MM:SS" */
function formatCountdown(secs: number): { primary: string; secondary?: string } {
  const s = Math.max(0, secs);
  if (s >= 3600) {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    return { primary: `${h}h`, secondary: `${m}m` };
  }
  const m = Math.floor(s / 60);
  const r = s % 60;
  return { primary: `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}` };
}

/** Get current local datetime string for <input type="datetime-local"> */
function nowLocalISO(): string {
  const d = new Date();
  d.setSeconds(0, 0);
  return d.toISOString().slice(0, 16);
}

export const SessionTimer: React.FC<SessionTimerProps> = ({
  task, timeRemaining, isRunning, onPause, onResume, onStop,
}) => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const [showStop, setShowStop]           = useState(false);
  const [focusRating, setFocus]           = useState(4);
  const [notes, setNotes]                 = useState('');
  const [useEndOverride, setUseEndOverride] = useState(false);
  const [endOverride, setEndOverride]     = useState('');

  if (!task) return null;

  const accent      = toHex(task.color);
  const hasPomodoro = task.pomodoro_length_minutes != null && task.pomodoro_length_minutes > 0;
  // totalSec: ring için referans süre (her zaman görevin tam hedefi)
  const totalSec    = hasPomodoro
    ? task.pomodoro_length_minutes! * 60
    : task.weekly_target_minutes * 60;

  // elapsed: totalSec içinde ne kadar tüketildi
  const elapsed  = Math.max(0, totalSec - timeRemaining);
  const progress = totalSec > 0 ? Math.min((elapsed / totalSec) * 100, 100) : 0;

  const display = formatCountdown(timeRemaining);

  // SVG ring
  const R    = 44;
  const circ = 2 * Math.PI * R;
  const dash = circ * (1 - progress / 100);

  const surface   = isDark ? 'bg-dark-card border-dark-border'   : 'bg-light-surface border-light-border';
  const textPrim  = isDark ? 'text-dark-text'   : 'text-light-text';
  const textMuted = isDark ? 'text-dark-muted'  : 'text-light-muted';
  const textSec   = isDark ? 'text-dark-secondary' : 'text-light-secondary';
  const inputBase = isDark
    ? 'bg-dark-surface border-dark-border text-dark-text placeholder-dark-muted focus:border-dark-accent'
    : 'bg-light-card border-light-border text-light-text placeholder-light-muted focus:border-light-accent';
  const overlayBg = isDark ? 'bg-dark-card border-dark-border' : 'bg-light-surface border-light-border';
  const cancelBtn = isDark
    ? 'bg-dark-border hover:bg-dark-hover text-dark-secondary'
    : 'bg-light-border hover:bg-light-hover text-light-secondary';

  const handleOpenStop = () => {
    setUseEndOverride(false);
    setEndOverride(nowLocalISO());
    setShowStop(true);
  };

  const confirmStop = () => {
    const override = useEndOverride && endOverride
      ? new Date(endOverride).toISOString()
      : undefined;
    onStop(focusRating, notes, override);
    setShowStop(false);
    setFocus(4);
    setNotes('');
    setUseEndOverride(false);
  };

  const elapsedMin = Math.ceil(elapsed / 60);

  return (
    <>
      {/* ── Floating timer widget ── */}
      <div
        className={`fixed bottom-6 right-6 border rounded-2xl p-5 shadow-float animate-slide-up z-40 ${surface}`}
        style={{ width: 240, boxShadow: `0 8px 32px ${accent}20, 0 2px 8px rgba(0,0,0,0.2)` }}
      >
        {/* Header */}
        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-2.5 h-2.5 rounded-full animate-pulse" style={{ background: accent }} />
          <div className="min-w-0">
            <div className={`text-sm font-semibold truncate ${textPrim}`}>{task.name}</div>
            <div className={`text-xs ${textMuted}`}>{task.category}</div>
          </div>
        </div>

        {/* Ring timer */}
        <div className="flex justify-center mb-4">
          <div className="relative" style={{ width: 100, height: 100 }}>
            <svg width="100" height="100" className="-rotate-90">
              <circle cx="50" cy="50" r={R} fill="none" stroke={isDark ? '#26262e' : '#e0e0e8'} strokeWidth="6" />
              <circle
                cx="50" cy="50" r={R} fill="none"
                stroke={accent} strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={circ}
                strokeDashoffset={dash}
                style={{ transition: 'stroke-dashoffset 1s linear' }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              {display.secondary ? (
                <div className="flex items-end gap-0.5 leading-none">
                  <span className={`text-2xl font-bold num ${textPrim}`}>{display.primary}</span>
                  <span className={`text-base font-bold num mb-0.5 ${textPrim}`}>{display.secondary}</span>
                </div>
              ) : (
                <span className={`text-2xl font-bold num leading-none ${textPrim}`}>{display.primary}</span>
              )}
              <span className={`text-[9px] font-medium uppercase tracking-widest mt-1 ${textMuted}`}>
                {isRunning ? 'remaining' : 'paused'}
              </span>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="flex gap-2">
          <button
            onClick={isRunning ? onPause : onResume}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold text-white transition-all active:scale-95"
            style={{ background: accent }}
          >
            {isRunning ? <><PauseIcon /> Pause</> : <><PlayIcon /> Resume</>}
          </button>
          <button
            onClick={handleOpenStop}
            className={`px-3 py-2 rounded-xl text-xs font-semibold transition-colors
              ${isDark ? 'bg-dark-border hover:bg-dark-hover text-dark-secondary' : 'bg-light-border hover:bg-light-hover text-light-secondary'}`}
          >
            <StopIcon />
          </button>
        </div>
      </div>

      {/* ── Stop / rate modal ── */}
      {showStop && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4 animate-fade-in"
          style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}>
          <div className={`border rounded-2xl p-7 w-full max-w-sm space-y-5 animate-scale-in ${overlayBg}`}>
            <div>
              <h3 className={`text-lg font-bold ${textPrim}`}>End session</h3>
              <p className={`text-xs mt-0.5 ${textMuted}`}>{task.name} · {elapsedMin} min worked</p>
            </div>

            {/* End time override */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className={`text-xs font-semibold uppercase tracking-wide ${textSec}`}>
                  End time
                </label>
                <button
                  type="button"
                  onClick={() => setUseEndOverride(v => !v)}
                  className="flex items-center gap-1.5 text-xs font-medium transition-colors"
                  style={{ color: useEndOverride ? accent : (isDark ? '#55556a' : '#9090a8') }}
                >
                  <div className={`w-8 h-4 rounded-full transition-colors relative ${useEndOverride ? 'bg-purple-500' : (isDark ? 'bg-dark-border' : 'bg-light-border')}`}>
                    <div className={`absolute top-0.5 w-3 h-3 rounded-full bg-white transition-transform ${useEndOverride ? 'right-0.5' : 'left-0.5'}`} />
                  </div>
                  Override
                </button>
              </div>
              {useEndOverride && (
                <input
                  type="datetime-local"
                  value={endOverride}
                  onChange={e => setEndOverride(e.target.value)}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-sm transition-colors focus:outline-none ${inputBase}`}
                />
              )}
              {!useEndOverride && (
                <p className={`text-xs ${textMuted}`}>Uses current time. Enable override if you forgot to stop earlier.</p>
              )}
            </div>

            {/* Focus rating */}
            <div className="space-y-2.5">
              <label className={`text-xs font-semibold uppercase tracking-wide ${textSec}`}>Focus quality</label>
              <div className="flex gap-2">
                {[1,2,3,4,5].map(r => (
                  <button
                    key={r}
                    onClick={() => setFocus(r)}
                    className="flex-1 py-2.5 rounded-xl text-sm font-bold transition-all active:scale-95"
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
              <p className={`text-xs text-center ${textMuted}`}>{FOCUS_LABELS[focusRating]}</p>
            </div>

            {/* Notes */}
            <div className="space-y-1.5">
              <label className={`text-xs font-semibold uppercase tracking-wide ${textSec}`}>Notes <span className={textMuted}>(optional)</span></label>
              <textarea
                value={notes}
                onChange={e => setNotes(e.target.value)}
                className={`w-full px-3.5 py-2.5 rounded-xl border text-sm transition-colors focus:outline-none resize-none ${inputBase}`}
                rows={2}
                placeholder="Any observations…"
              />
            </div>

            <div className="flex gap-2.5">
              <button onClick={() => setShowStop(false)}
                className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-colors ${cancelBtn}`}>
                Keep going
              </button>
              <button onClick={confirmStop}
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white transition-all active:scale-95"
                style={{ background: accent }}>
                Save session
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
