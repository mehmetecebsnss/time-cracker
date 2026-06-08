import { useState, useEffect } from 'react';
import { Week } from '../types';

export const useWeek = () => {
  const [currentWeek, setCurrentWeek] = useState<Week | null>(null);
  const [loading, setLoading] = useState(true);

  const loadCurrentWeek = async () => {
    try {
      const week = await window.electronAPI.weeks.getCurrent();
      setCurrentWeek(week);
    } catch (error) {
      console.error('Failed to load current week:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCurrentWeek();
  }, []);

  const closeWeek = async () => {
    if (!currentWeek) return;
    
    try {
      await window.electronAPI.weeks.close(currentWeek.id);
      await loadCurrentWeek(); // Load new week
      return true;
    } catch (error) {
      console.error('Failed to close week:', error);
      return false;
    }
  };

  return {
    currentWeek,
    loading,
    refreshWeek: loadCurrentWeek,
    closeWeek,
  };
};
