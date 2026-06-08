import React, { useState, useEffect } from 'react';
import { Task, WeeklyAnalytics, LifetimeAnalytics } from '../types';
import { useTheme } from '../context/ThemeContext';

interface OverviewPanelProps {
  tasks: Task[];
  weekId: string | null;
  taskMinutes: Record<string, number>; // this week's actual minutes per task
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

function fmt(minutes: number): string {
  if (minutes <= 0) return '0m';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h > 0 && m > 0) return `${h}h ${m}m`;
  if (h > 0) return `${h}h`;
  return `${m}m`;
}

function fmtLong(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h >= 100) return `${h}h`;
  if (h > 0 && m > 0) return `${h}h ${m}m`;
  if (h > 0) return `${h}h`;
  return `${m}m`;
}

// Colour bands for focus score
function focusColor(score: number | null): string {
  if (score === null) return '#55556a';
  if (score >= 4.5) return '#22c55e';
  if (score >= 3.5) return '#a855f7';
  if (score >= 2.5) return '#eab308';
  return '#ef4444';
}

// ── Weekly row ────────────────────────────────────────────────────────────────
interface WeekRowProps {
  name: string;
  category: string;
  color: string;
  actual: number;
  target: number;
  minRequired: number;
  avgFocus: number | null;
  rank: number;
  isDark: boolean;
}

const WeekRow: React.FC<WeekRowProps> = ({
  name, category, color, actual, target, minRequired, avgFocus, rank, isDark
}) => {
  const accent    = toHex(color);
  const pct       = target > 0 ? Math.min((actual / target) * 100, 100) : 0;
  const minPct    = target > 0 ? Math.min((minRequired / target) * 100, 100) : 0;
  const achieved  = actual >= minRequired;
  const over      = actual > target;
  const remaining = Math.max(0, target - actual);
  const textPrim  = isDark ? '#f0f0f5' : '#0c0c0e';
  const textMuted = isDark ? '#55556a' : '#9090a8';
  const textSec   = isDark ? '#a0a0b0' : '#5a5a70';
  const trackBg   = isDark ? '#1e1e26' : '#ebebf3';

  return (
    <div className="flex items-center gap-4 py-3 group"
      style={{ borderBottom: `1px solid ${isDark ? '#1e1e26' : '#ebebf3'}` }}>

      {/* Rank */}
      <div className="w-5 text-right text-xs font-bold num shrink-0" style={{ color: rank <= 3 ? accent : textMuted }}>
        {rank}
      </div>

      {/* Colour dot + name */}
      <div className="w-36 shrink-0">
        <div className="flex items-center gap-2 mb-0.5">
          <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: accent }} />
          <span className="text-sm font-semibold truncate" style={{ color: textPrim }}>{name}</span>
        </div>
        <span className="text-[10px] font-semibold uppercase tracking-wider ml-4.5 pl-0.5"
          style={{ color: accent, opacity: 0.75 }}>{category}</span>
      </div>

      {/* Progress bar */}
      <div className="flex-1 relative">
        <div className="h-4 rounded-full overflow-hidden relative" style={{ background: trackBg }}>
          {/* Fill */}
          <div
            className="absolute left-0 top-0 h-full rounded-full transition-all duration-700"
            style={{
              width: `${pct}%`,
              background: over
                ? `linear-gradient(to right, ${accent}, #a855f7)`
                : achieved
                  ? `linear-gradient(to right, ${accent}cc, ${accent})`
                  : `linear-gradient(to right, #ef4444cc, #ef4444)`,
            }}
          />
          {/* Min marker */}
          {minRequired > 0 && minRequired < target && (
            <div
              className="absolute top-0 h-full w-0.5 pointer-events-none"
              style={{
                left: `${minPct}%`,
                background: `${accent}90`,
              }}
            />
          )}
        </div>
        {/* % badge */}
        <div className="absolute right-1 top-0 h-4 flex items-center">
          <span className="text-[9px] font-bold num" style={{ color: pct > 15 ? '#fff' : textMuted }}>
            {Math.round(pct)}%
          </span>
        </div>
      </div>

      {/* Actual / target */}
      <div className="w-24 text-right shrink-0">
        <span className="text-sm font-bold num" style={{ color: achieved ? accent : '#ef4444' }}>
          {fmt(actual)}
        </span>
        <span className="text-xs mx-1" style={{ color: textMuted }}>/</span>
        <span className="text-xs num" style={{ color: textSec }}>{fmt(target)}</span>
      </div>

      {/* Gap */}
      <div className="w-20 text-right shrink-0">
        {actual > 0 && (
          remaining > 0
            ? <span className="text-xs num" style={{ color: '#ef4444' }}>−{fmt(remaining)}</span>
            : <span className="text-xs num font-semibold" style={{ color: '#22c55e' }}>✓ done</span>
        )}
      </div>

      {/* Focus */}
      <div className="w-12 text-right shrink-0">
        {avgFocus !== null && (
          <span className="text-xs font-bold num" style={{ color: focusColor(avgFocus) }}>
            {avgFocus.toFixed(1)}
          </span>
        )}
      </div>
    </div>
  );
};

// ── Lifetime row ──────────────────────────────────────────────────────────────
interface LifetimeRowProps {
  name: string;
  category: string;
  color: string;
  totalMinutes: number;
  weeklyTargetMinutes: number;
  weeksActive: number;
  avgFocus: number | null;
  rank: number;
  maxMinutes: number;
  isDark: boolean;
}

const LifetimeRow: React.FC<LifetimeRowProps> = ({
  name, category, color, totalMinutes, weeklyTargetMinutes, weeksActive,
  avgFocus, rank, maxMinutes, isDark,
}) => {
  const accent    = toHex(color);
  const pct       = maxMinutes > 0 ? (totalMinutes / maxMinutes) * 100 : 0;
  const avgPerWeek = weeksActive > 0 ? Math.round(totalMinutes / weeksActive) : 0;
  const weeklyHitPct = weeklyTargetMinutes > 0
    ? Math.min(Math.round((avgPerWeek / weeklyTargetMinutes) * 100), 999)
    : null;
  const textPrim  = isDark ? '#f0f0f5' : '#0c0c0e';
  const textMuted = isDark ? '#55556a' : '#9090a8';
  const textSec   = isDark ? '#a0a0b0' : '#5a5a70';
  const trackBg   = isDark ? '#1e1e26' : '#ebebf3';

  return (
    <div className="flex items-center gap-4 py-3"
      style={{ borderBottom: `1px solid ${isDark ? '#1e1e26' : '#ebebf3'}` }}>

      {/* Rank */}
      <div className="w-5 text-right text-xs font-bold num shrink-0"
        style={{ color: rank <= 3 ? accent : textMuted }}>
        {rank}
      </div>

      {/* Name */}
      <div className="w-36 shrink-0">
        <div className="flex items-center gap-2 mb-0.5">
          <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: accent }} />
          <span className="text-sm font-semibold truncate" style={{ color: textPrim }}>{name}</span>
        </div>
        <span className="text-[10px] font-semibold uppercase tracking-wider"
          style={{ color: accent, opacity: 0.75, marginLeft: '18px' }}>{category}</span>
      </div>

      {/* Bar — proportional to top task */}
      <div className="flex-1 relative">
        <div className="h-4 rounded-full overflow-hidden" style={{ background: trackBg }}>
          <div
            className="h-full rounded-full transition-all duration-700"
            style={{
              width: `${pct}%`,
              background: `linear-gradient(to right, ${accent}99, ${accent})`,
            }}
          />
        </div>
      </div>

      {/* Total */}
      <div className="w-20 text-right shrink-0">
        <span className="text-sm font-bold num" style={{ color: accent }}>
          {fmtLong(totalMinutes)}
        </span>
      </div>

      {/* Avg / week */}
      <div className="w-20 text-right shrink-0">
        <span className="text-xs num" style={{ color: textSec }}>{fmt(avgPerWeek)}</span>
        <span className="text-[10px] block" style={{ color: textMuted }}>/ week</span>
      </div>

      {/* Target hit % */}
      <div className="w-16 text-right shrink-0">
        {weeklyHitPct !== null && (
          <span className="text-xs font-bold num"
            style={{ color: weeklyHitPct >= 100 ? '#22c55e' : weeklyHitPct >= 70 ? '#eab308' : '#ef4444' }}>
            {weeklyHitPct}%
          </span>
        )}
        <span className="text-[10px] block" style={{ color: textMuted }}>of target</span>
      </div>

      {/* Focus */}
      <div className="w-12 text-right shrink-0">
        {avgFocus !== null && (
          <span className="text-xs font-bold num" style={{ color: focusColor(avgFocus) }}>
            {avgFocus.toFixed(1)}
          </span>
        )}
      </div>
    </div>
  );
};

// ── Main panel ────────────────────────────────────────────────────────────────
export const OverviewPanel: React.FC<OverviewPanelProps> = ({ tasks, weekId, taskMinutes }) => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const [tab, setTab]                   = useState<'week' | 'lifetime'>('week');
  const [weeklyData, setWeeklyData]     = useState<WeeklyAnalytics[]>([]);
  const [lifetimeData, setLifetimeData] = useState<LifetimeAnalytics | null>(null);
  const [loading, setLoading]           = useState(false);

  // Load data when tab changes or taskMinutes refreshes
  useEffect(() => {
    if (!weekId) return;
    setLoading(true);
    if (tab === 'week') {
      window.electronAPI.analytics.weekly(weekId)
        .then(d => { setWeeklyData(d); setLoading(false); })
        .catch(() => setLoading(false));
    } else {
      window.electronAPI.analytics.lifetime()
        .then(d => { setLifetimeData(d); setLoading(false); })
        .catch(() => setLoading(false));
    }
  }, [tab, weekId, taskMinutes]);

  const textPrim  = isDark ? '#f0f0f5' : '#0c0c0e';
  const textMuted = isDark ? '#55556a' : '#9090a8';
  const textSec   = isDark ? '#a0a0b0' : '#5a5a70';
  const surface   = isDark ? '#13131a' : '#f8f8fc';
  const cardBg    = isDark ? '#18181f' : '#ffffff';
  const border    = isDark ? '#26262e' : '#e0e0e8';
  const tabActive = isDark ? '#26262e' : '#e8e8f2';

  // ── Weekly sorted data ──
  const sortedWeekly = [...weeklyData]
    .sort((a, b) => b.actual_minutes - a.actual_minutes);

  const weekTotalActual   = sortedWeekly.reduce((s, r) => s + r.actual_minutes, 0);
  const weekTotalTarget   = sortedWeekly.reduce((s, r) => s + r.weekly_target_minutes, 0);
  const weekTasksOnTrack  = sortedWeekly.filter(r => {
    const t = tasks.find(t => t.id === r.id);
    return t ? r.actual_minutes >= t.min_required_minutes : false;
  }).length;

  // ── Lifetime sorted (already sorted by query) ──
  const lifetimeTasks = lifetimeData?.byTask ?? [];
  const lifetimeTotal = lifetimeTasks.reduce((s, r) => s + r.total_minutes, 0);
  const maxLifetime   = lifetimeTasks[0]?.total_minutes ?? 1;

  return (
    <div
      className="mx-8 mb-8 rounded-2xl overflow-hidden"
      style={{ background: cardBg, border: `1px solid ${border}` }}
    >
      {/* ── Header ── */}
      <div
        className="flex items-center justify-between px-6 py-4"
        style={{ borderBottom: `1px solid ${border}`, background: surface }}
      >
        <div>
          <h2 className="text-base font-bold" style={{ color: textPrim }}>Overview</h2>
          <p className="text-xs mt-0.5" style={{ color: textMuted }}>
            {tab === 'week'
              ? `${sortedWeekly.length} tasks · ${fmt(weekTotalActual)} logged this week`
              : `${lifetimeTasks.length} tasks · ${fmtLong(lifetimeTotal)} total`}
          </p>
        </div>

        {/* Tabs */}
        <div
          className="flex rounded-xl p-1 gap-1"
          style={{ background: tabActive }}
        >
          {(['week', 'lifetime'] as const).map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className="px-4 py-1.5 rounded-lg text-xs font-semibold transition-all"
              style={{
                background: tab === t ? (isDark ? '#0c0c0e' : '#fff') : 'transparent',
                color:      tab === t ? textPrim : textMuted,
                boxShadow:  tab === t ? '0 1px 4px rgba(0,0,0,0.15)' : 'none',
              }}
            >
              {t === 'week' ? 'This Week' : 'All Time'}
            </button>
          ))}
        </div>
      </div>

      {/* ── Summary stat strip ── */}
      {tab === 'week' && weeklyData.length > 0 && (
        <div
          className="grid grid-cols-4 divide-x"
          style={{ borderBottom: `1px solid ${border}` }}
        >
          {[
            { label: 'Logged',     value: fmt(weekTotalActual),  sub: `of ${fmt(weekTotalTarget)} target` },
            { label: 'On track',   value: `${weekTasksOnTrack}/${sortedWeekly.length}`, sub: 'tasks above minimum' },
            { label: 'Completion', value: weekTotalTarget > 0 ? `${Math.round((weekTotalActual / weekTotalTarget) * 100)}%` : '—', sub: 'of weekly target' },
            { label: 'Remaining',  value: fmt(Math.max(0, weekTotalTarget - weekTotalActual)), sub: 'to hit all targets' },
          ].map(s => (
            <div key={s.label} className="px-6 py-3 text-center"
              style={{ borderColor: border }}>
              <div className="text-lg font-bold num" style={{ color: textPrim }}>{s.value}</div>
              <div className="text-[10px] font-medium uppercase tracking-wider mt-0.5" style={{ color: textMuted }}>{s.label}</div>
              <div className="text-[10px] mt-0.5" style={{ color: textSec }}>{s.sub}</div>
            </div>
          ))}
        </div>
      )}

      {tab === 'lifetime' && lifetimeData && (
        <div
          className="grid grid-cols-4 divide-x"
          style={{ borderBottom: `1px solid ${border}` }}
        >
          {[
            { label: 'Total logged',   value: fmtLong(lifetimeTotal),           sub: 'across all time' },
            { label: 'Weeks tracked',  value: `${lifetimeData.totalWeeks}`,      sub: 'weeks in database' },
            { label: 'Tasks tracked',  value: `${lifetimeTasks.length}`,         sub: 'unique tasks' },
            { label: 'Avg focus',
              value: (() => {
                const scores = lifetimeTasks.filter(t => t.avg_focus != null).map(t => t.avg_focus!);
                return scores.length ? (scores.reduce((a,b) => a+b, 0) / scores.length).toFixed(1) : '—';
              })(),
              sub: 'overall quality' },
          ].map(s => (
            <div key={s.label} className="px-6 py-3 text-center"
              style={{ borderColor: border }}>
              <div className="text-lg font-bold num" style={{ color: textPrim }}>{s.value}</div>
              <div className="text-[10px] font-medium uppercase tracking-wider mt-0.5" style={{ color: textMuted }}>{s.label}</div>
              <div className="text-[10px] mt-0.5" style={{ color: textSec }}>{s.sub}</div>
            </div>
          ))}
        </div>
      )}

      {/* ── Table ── */}
      <div className="px-6 pb-2">
        {loading && (
          <div className="py-10 text-center text-xs" style={{ color: textMuted }}>Loading…</div>
        )}

        {/* Column headers */}
        {!loading && (
          <div className="flex items-center gap-4 pt-3 pb-1">
            <div className="w-5 shrink-0" />
            <div className="w-36 text-[10px] font-semibold uppercase tracking-wider shrink-0"
              style={{ color: textMuted }}>Task</div>
            <div className="flex-1 text-[10px] font-semibold uppercase tracking-wider"
              style={{ color: textMuted }}>Progress</div>
            {tab === 'week' ? (
              <>
                <div className="w-24 text-right text-[10px] font-semibold uppercase tracking-wider shrink-0"
                  style={{ color: textMuted }}>Logged / Target</div>
                <div className="w-20 text-right text-[10px] font-semibold uppercase tracking-wider shrink-0"
                  style={{ color: textMuted }}>Gap</div>
              </>
            ) : (
              <>
                <div className="w-20 text-right text-[10px] font-semibold uppercase tracking-wider shrink-0"
                  style={{ color: textMuted }}>Total</div>
                <div className="w-20 text-right text-[10px] font-semibold uppercase tracking-wider shrink-0"
                  style={{ color: textMuted }}>Avg/week</div>
                <div className="w-16 text-right text-[10px] font-semibold uppercase tracking-wider shrink-0"
                  style={{ color: textMuted }}>vs Target</div>
              </>
            )}
            <div className="w-12 text-right text-[10px] font-semibold uppercase tracking-wider shrink-0"
              style={{ color: textMuted }}>Focus</div>
          </div>
        )}

        {/* Rows */}
        {!loading && tab === 'week' && (
          sortedWeekly.length === 0
            ? <div className="py-10 text-center text-xs" style={{ color: textMuted }}>No sessions logged this week yet.</div>
            : sortedWeekly.map((row, i) => {
                const task = tasks.find(t => t.id === row.id);
                return (
                  <WeekRow
                    key={row.id}
                    name={row.name}
                    category={row.category}
                    color={row.color}
                    actual={row.actual_minutes}
                    target={row.weekly_target_minutes}
                    minRequired={task?.min_required_minutes ?? 0}
                    avgFocus={row.avg_focus}
                    rank={i + 1}
                    isDark={isDark}
                  />
                );
              })
        )}

        {!loading && tab === 'lifetime' && (
          lifetimeTasks.length === 0
            ? <div className="py-10 text-center text-xs" style={{ color: textMuted }}>No sessions logged yet.</div>
            : lifetimeTasks.map((row, i) => (
                <LifetimeRow
                  key={row.id}
                  name={row.name}
                  category={row.category}
                  color={row.color}
                  totalMinutes={row.total_minutes}
                  weeklyTargetMinutes={row.weekly_target_minutes}
                  weeksActive={row.weeks_active}
                  avgFocus={row.avg_focus}
                  rank={i + 1}
                  maxMinutes={maxLifetime}
                  isDark={isDark}
                />
              ))
        )}

        {/* Category breakdown */}
        {!loading && tab === 'lifetime' && lifetimeData && lifetimeData.byCategory.length > 1 && (
          <div className="mt-4 mb-2">
            <div className="text-[10px] font-semibold uppercase tracking-wider mb-3" style={{ color: textMuted }}>
              By Category
            </div>
            <div className="flex flex-wrap gap-2">
              {lifetimeData.byCategory.map(cat => (
                <div key={cat.category}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-xl"
                  style={{ background: isDark ? '#1e1e26' : '#f0f0f8', border: `1px solid ${border}` }}>
                  <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: textSec }}>
                    {cat.category}
                  </span>
                  <span className="text-xs font-bold num" style={{ color: textPrim }}>
                    {fmtLong(cat.total_minutes)}
                  </span>
                  {cat.avg_focus !== null && (
                    <span className="text-[10px] num" style={{ color: focusColor(cat.avg_focus) }}>
                      ★{cat.avg_focus.toFixed(1)}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
