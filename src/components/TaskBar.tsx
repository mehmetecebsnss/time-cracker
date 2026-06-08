import React, { useState, useEffect } from 'react';
import { Task } from '../types';
import { TimeEngine } from '../services/timeEngine';
import { useTheme } from '../context/ThemeContext';

interface TaskBarProps {
  task: Task;
  actualMinutes: number;
  onStart: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onEditLastSession: () => void;
  onDeleteLastSession: () => void;
  onRestoreLastSession: () => void;
  hasDeletedSession: boolean;  // göster/gizle geri al butonu
  isActive: boolean;
  disabled: boolean;
  // Drag-to-reorder
  dragging: boolean;
  dragOver: boolean;
  onDragStart: (e: React.DragEvent) => void;
  onDragOver:  (e: React.DragEvent) => void;
  onDragEnd:   (e: React.DragEvent) => void;
  onDrop:      (e: React.DragEvent) => void;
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
function toHex(c: string) { return COLOR_MAP[c] ?? '#7c6af5'; }

function PlayIcon() {
  return <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><polygon points="5,3 19,12 5,21"/></svg>;
}
function EditIcon() {
  return <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>;
}
function TrashIcon() {
  return <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="3,6 5,6 21,6"/><path d="M19,6l-1,14H6L5,6"/><path d="M10,11v6"/><path d="M14,11v6"/><path d="M9,6V4h6v2"/></svg>;
}
function HistoryIcon() {
  return <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="1,4 1,10 7,10"/><path d="M3.51 15a9 9 0 1 0 .49-4.95"/></svg>;
}
function UndoIcon() {
  // Geri sarma: X içinde çizgi (sil/geri al)
  return <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="9,14 4,9 9,4"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/></svg>;
}
function RedoIcon() {
  // İleri: restore
  return <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="15,14 20,9 15,4"/><path d="M4 20v-7a4 4 0 0 1 4-4h12"/></svg>;
}
function DragHandle() {
  return (
    <svg width="10" height="14" viewBox="0 0 10 14" fill="currentColor" style={{ opacity: 0.35 }}>
      <circle cx="3" cy="2.5" r="1.2"/><circle cx="7" cy="2.5" r="1.2"/>
      <circle cx="3" cy="7"   r="1.2"/><circle cx="7" cy="7"   r="1.2"/>
      <circle cx="3" cy="11.5" r="1.2"/><circle cx="7" cy="11.5" r="1.2"/>
    </svg>
  );
}

export const TaskBar: React.FC<TaskBarProps> = ({
  task, actualMinutes,
  onStart, onEdit, onDelete, onEditLastSession,
  onDeleteLastSession, onRestoreLastSession, hasDeletedSession,
  isActive, disabled,
  dragging, dragOver,
  onDragStart, onDragOver, onDragEnd, onDrop,
}) => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const [progress, setProgress]           = useState(0);
  const [isOnTrack, setIsOnTrack]         = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [hovered, setHovered]            = useState(false);

  useEffect(() => {
    if (hovered) {
      console.log(`TaskBar ${task.name} hovered, hasDeletedSession:`, hasDeletedSession);
    }
  }, [hovered, hasDeletedSession, task.name]);

  useEffect(() => {
    const pct = task.weekly_target_minutes > 0
      ? (actualMinutes / task.weekly_target_minutes) * 100
      : 0;
    setProgress(Math.min(pct, 100));
    setIsOnTrack(actualMinutes >= task.min_required_minutes);
  }, [actualMinutes, task]);

  const accentHex = toHex(task.color);
  const minPct    = task.weekly_target_minutes > 0
    ? (task.min_required_minutes / task.weekly_target_minutes) * 100
    : 0;

  const cardBorder = isDark ? '#26262e' : '#e0e0e8';
  const trackBg   = isDark ? '#26262e' : '#e8e8f0';
  const textPrim  = isDark ? '#f0f0f5' : '#0c0c0e';
  const textMuted = isDark ? '#55556a' : '#9090a8';
  const textSec   = isDark ? '#a0a0b0' : '#5a5a70';

  return (
    <div
      className="flex flex-col items-center gap-3 select-none relative"
      style={{
        width: 96, // 88'den 96'ya çıkardık
        opacity:   dragging  ? 0.4 : 1,
        transform: dragOver  ? 'scale(1.04)' : 'none',
        transition: 'opacity 0.15s, transform 0.15s',
      }}
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDrop={onDrop}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => { setHovered(false); setConfirmDelete(false); }}
    >
      {/* Drag handle — visible on hover */}
      <div
        className="absolute -top-1 left-1/2 -translate-x-1/2 cursor-grab active:cursor-grabbing transition-opacity"
        style={{ opacity: hovered && !isActive ? 1 : 0 }}
      >
        <DragHandle />
      </div>

      {/* Drop indicator line */}
      {dragOver && (
        <div
          className="absolute -left-4 top-0 bottom-0 w-0.5 rounded-full pointer-events-none"
          style={{ background: accentHex }}
        />
      )}

      {/* ── Column bar ── */}
      <button
        onClick={!disabled ? onStart : undefined}
        disabled={disabled}
        title={disabled ? 'Session in progress' : `Start ${task.name}`}
        className="relative rounded-xl overflow-hidden transition-transform duration-200"
        style={{
          width: 56,
          height: 200,
          background: trackBg,
          border: `1.5px solid ${isActive ? accentHex : cardBorder}`,
          boxShadow: isActive ? `0 0 16px ${accentHex}40` : 'none',
          cursor: disabled ? 'default' : 'pointer',
          transform: hovered && !disabled ? 'translateY(-2px)' : 'none',
          marginTop: 12, // make room for drag handle
        }}
      >
        {/* Fill */}
        <div
          className="absolute bottom-0 left-0 right-0 transition-all duration-700"
          style={{
            height: `${progress}%`,
            background: isOnTrack
              ? `linear-gradient(to top, ${accentHex}, ${accentHex}bb)`
              : `linear-gradient(to top, #ef4444, #ef4444bb)`,
          }}
        />

        {/* Min required marker — dashed line with subtle glow */}
        {task.min_required_minutes > 0 && task.min_required_minutes < task.weekly_target_minutes && (
          <div
            className="absolute left-0 right-0 pointer-events-none"
            style={{ bottom: `${minPct}%` }}
          >
            {/* Glow backing */}
            <div style={{
              position: 'absolute', left: 0, right: 0, top: -2,
              height: 5,
              background: `linear-gradient(to right, transparent, ${accentHex}30, transparent)`,
            }} />
            {/* Dashed line */}
            <div style={{
              height: 1.5,
              background: `repeating-linear-gradient(
                to right,
                ${accentHex}90 0px, ${accentHex}90 4px,
                transparent 4px, transparent 8px
              )`,
            }} />
          </div>
        )}

        {/* Active pulse ring */}
        {isActive && (
          <div
            className="absolute inset-0 rounded-xl animate-pulse pointer-events-none"
            style={{ background: `${accentHex}10` }}
          />
        )}

        {/* Play icon overlay */}
        {!isActive && !disabled && hovered && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-8 h-8 rounded-full flex items-center justify-center"
              style={{ background: `${accentHex}dd` }}>
              <PlayIcon />
            </div>
          </div>
        )}

        {/* Progress % label */}
        <div
          className="absolute top-2 left-0 right-0 text-center text-[10px] font-semibold num"
          style={{ color: progress > 20 ? `${accentHex}cc` : textMuted }}
        >
          {progress > 0 ? `${Math.round(progress)}%` : ''}
        </div>
      </button>

      {/* ── Task name ── */}
      <div
        className="text-center leading-tight font-medium text-xs truncate w-full px-1"
        style={{ color: isActive ? accentHex : textPrim, maxWidth: 88 }}
        title={task.name}
      >
        {task.name}
      </div>

      {/* ── Time stats ── */}
      <div className="text-center" style={{ color: textMuted }}>
        <div className="num text-xs font-medium" style={{ color: textSec }}>
          {TimeEngine.formatMinutesToHours(actualMinutes)}
        </div>
        <div className="text-[10px] mt-0.5">
          / {TimeEngine.formatMinutesToHours(task.weekly_target_minutes)}
        </div>
      </div>

      {/* ── Category ── */}
      <div
        className="text-[9px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full"
        style={{
          background: `${accentHex}18`,
          color: accentHex,
          border: `1px solid ${accentHex}30`,
        }}
      >
        {task.category}
      </div>

      {/* ── Actions ── */}
      <div
        className="flex flex-wrap gap-1 justify-center transition-opacity duration-150"
        style={{ 
          opacity: hovered ? 1 : 0, 
          maxWidth: 96,
          minHeight: '48px' // Sabit yükseklik - butonlar göründüğünde de gizli olduğunda da aynı
        }}
      >
        {confirmDelete ? (
          <>
            <button
              onClick={() => { onDelete(); setConfirmDelete(false); }}
              className="text-[10px] px-2 py-1 rounded-md font-semibold transition-colors"
              style={{ background: '#ef444420', color: '#ef4444' }}
            >
              Confirm
            </button>
            <button
              onClick={() => setConfirmDelete(false)}
              className="text-[10px] px-1.5 py-1 rounded-md transition-colors"
              style={{ background: isDark ? '#26262e' : '#e0e0e8', color: textMuted }}
            >
              ✕
            </button>
          </>
        ) : (
          <>
            <button onClick={onEdit}
              className="w-5 h-5 rounded-md flex items-center justify-center transition-colors hover:scale-110"
              style={{ background: isDark ? '#26262e' : '#e8e8f0', color: textSec }}
              title="Edit task">
              <EditIcon />
            </button>
            <button onClick={onEditLastSession}
              className="w-5 h-5 rounded-md flex items-center justify-center transition-colors hover:scale-110"
              style={{ background: isDark ? '#26262e' : '#e8e8f0', color: textSec }}
              title="Edit last session">
              <HistoryIcon />
            </button>
            <button onClick={onDeleteLastSession}
              className="w-5 h-5 rounded-md flex items-center justify-center transition-colors hover:scale-110"
              style={{ background: isDark ? '#26262e' : '#e8e8f0', color: '#ef4444' }}
              title="Undo last session">
              <UndoIcon />
            </button>
            <button onClick={onRestoreLastSession}
              className="w-5 h-5 rounded-md flex items-center justify-center transition-all hover:scale-110"
              style={{ 
                background: isDark ? '#26262e' : '#e8e8f0', 
                color: '#22c55e',
                opacity: hasDeletedSession ? 1 : 0,
                pointerEvents: hasDeletedSession ? 'auto' : 'none'
              }}
              title={hasDeletedSession ? "Restore last removed session" : ""}>
              <RedoIcon />
            </button>
            <button onClick={() => setConfirmDelete(true)}
              className="w-5 h-5 rounded-md flex items-center justify-center transition-colors hover:scale-110"
              style={{ background: isDark ? '#26262e' : '#e8e8f0', color: textSec }}
              title="Delete task">
              <TrashIcon />
            </button>
          </>
        )}
      </div>
    </div>
  );
};
