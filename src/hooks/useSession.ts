import { useState, useEffect, useRef } from 'react';
import { Session, Task } from '../types';

export const useSession = (weekId: string | null) => {
  const [activeSession, setActiveSession]   = useState<Session | null>(null);
  const [activeTask, setActiveTask]         = useState<Task | null>(null);
  const [timeRemaining, setTimeRemaining]   = useState<number>(0);
  const [isRunning, setIsRunning]           = useState(false);
  const intervalRef = useRef<number | null>(null);
  const audioRef    = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    audioRef.current = new Audio('data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmwhBSuBzvLZiTcIGWi77eefTRAMUKfj8LZjHAY4ktfyzHksBSR3x/DdkEAKFF606+uoVRQKRp/g8r5sIQUrgc7y2Yk3CBlou+3nn00QDFCn4/C2YxwGOJLX8sx5LAUkd8fw3ZBAC');
  }, []);

  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => {
        setTimeRemaining((prev) => {
          if (prev > 1) return prev - 1;
          if (prev === 1) { handleTimerComplete(); return 0; }
          // Should not reach here in countdown mode, but safety fallback
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isRunning]);

  const handleTimerComplete = () => {
    setIsRunning(false);
    audioRef.current?.play();
  };

  const startSession = async (task: Task, alreadyWorkedMinutes: number = 0) => {
    if (!weekId) return false;
    try {
      const session = await window.electronAPI.sessions.start(task.id, weekId);
      setActiveSession(session as Session);
      setActiveTask(task);

      if (task.pomodoro_length_minutes != null && task.pomodoro_length_minutes > 0) {
        // Pomodoro: her oturumda tam pomodoro süresi
        setTimeRemaining(task.pomodoro_length_minutes * 60);
      } else {
        // Pomodoro yok: haftanın kalan süresi = hedef - şimdiye kadar çalışılan
        const remainingSec = Math.max(0, (task.weekly_target_minutes - alreadyWorkedMinutes) * 60);
        setTimeRemaining(remainingSec);
      }

      setIsRunning(true);
      return true;
    } catch (error) {
      console.error('Failed to start session:', error);
      return false;
    }
  };

  const stopSession = async (focusRating: number, notes: string = '', endTimeOverride?: string) => {
    if (!activeSession) return false;
    try {
      await window.electronAPI.sessions.stop(activeSession.id, focusRating, notes, endTimeOverride);
      setActiveSession(null);
      setActiveTask(null);
      setTimeRemaining(0);
      setIsRunning(false);
      return true;
    } catch (error) {
      console.error('Failed to stop session:', error);
      return false;
    }
  };

  const pauseSession  = () => setIsRunning(false);
  const resumeSession = () => { if (activeSession) setIsRunning(true); };

  return {
    activeSession,
    activeTask,
    timeRemaining,
    isRunning,
    startSession,
    stopSession,
    pauseSession,
    resumeSession,
  };
};
