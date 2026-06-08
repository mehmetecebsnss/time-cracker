import React, { useState } from 'react';
import { useTheme } from '../context/ThemeContext';

export const DataManager: React.FC = () => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [open, setOpen] = useState(false);

  const surface   = isDark ? 'bg-dark-card border-dark-border'  : 'bg-light-surface border-light-border shadow-float';
  const textMuted = isDark ? 'text-dark-muted'  : 'text-light-muted';
  const rowBtn    = isDark
    ? 'w-full text-left px-3 py-2.5 rounded-xl text-xs font-medium text-dark-secondary hover:bg-dark-hover transition-colors flex items-center gap-2.5'
    : 'w-full text-left px-3 py-2.5 rounded-xl text-xs font-medium text-light-secondary hover:bg-light-hover transition-colors flex items-center gap-2.5';

  const exportData = () => {
    const data = {
      tasks:    localStorage.getItem('time-os-tasks'),
      weeks:    localStorage.getItem('time-os-weeks'),
      sessions: localStorage.getItem('time-os-sessions'),
      exportDate: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `time-cracker-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const data = JSON.parse(ev.target?.result as string);
        if (data.tasks)    localStorage.setItem('time-os-tasks', data.tasks);
        if (data.weeks)    localStorage.setItem('time-os-weeks', data.weeks);
        if (data.sessions) localStorage.setItem('time-os-sessions', data.sessions);
        alert('Data imported. Refreshing…');
        window.location.reload();
      } catch { alert('Invalid file format.'); }
    };
    reader.readAsText(file);
  };

  const clearData = () => {
    if (confirm('Delete ALL data? This cannot be undone.')) {
      localStorage.removeItem('time-os-tasks');
      localStorage.removeItem('time-os-weeks');
      localStorage.removeItem('time-os-sessions');
      window.location.reload();
    }
  };

  return (
    <div className="fixed bottom-6 left-6 z-40">
      {open && (
        <div className={`border rounded-2xl p-4 mb-3 space-y-1 animate-slide-up ${surface}`} style={{ width: 200 }}>
          <div className={`text-[10px] font-semibold uppercase tracking-widest px-3 pb-1 ${textMuted}`}>Data</div>

          <button onClick={exportData} className={rowBtn}>
            <span>↑</span> Export backup
          </button>

          <label className={rowBtn + ' cursor-pointer'}>
            <span>↓</span> Import backup
            <input type="file" accept=".json" onChange={importData} className="hidden" />
          </label>

          <div className={`border-t my-1 ${isDark ? 'border-dark-border' : 'border-light-border'}`} />

          <button onClick={clearData}
            className="w-full text-left px-3 py-2.5 rounded-xl text-xs font-medium text-red-400 hover:bg-red-500/10 transition-colors flex items-center gap-2.5">
            <span>⚠</span> Clear all data
          </button>
        </div>
      )}

      <button
        onClick={() => setOpen(o => !o)}
        className={`w-9 h-9 rounded-xl flex items-center justify-center text-sm transition-colors shadow-glass
          ${isDark
            ? 'bg-dark-card border border-dark-border text-dark-muted hover:text-dark-text hover:bg-dark-hover'
            : 'bg-light-surface border border-light-border text-light-muted hover:text-light-text hover:bg-light-hover'}`}
        title="Data management"
      >
        {open ? '✕' : '⋯'}
      </button>
    </div>
  );
};
