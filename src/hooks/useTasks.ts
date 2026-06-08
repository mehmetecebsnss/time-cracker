import { useState, useEffect } from 'react';
import { Task } from '../types';

export const useTasks = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  const loadTasks = async () => {
    try {
      const allTasks = await window.electronAPI.tasks.getAll();
      setTasks(allTasks);
    } catch (error) {
      console.error('Failed to load tasks:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTasks();
  }, []);

  const createTask = async (taskData: {
    name: string;
    category: string;
    weekly_target_minutes: number;
    min_required_minutes: number;
    stretch_target_minutes: number | null;
    color: string;
    pomodoro_length_minutes: number | null;
  }) => {
    try {
      await window.electronAPI.tasks.create(taskData);
      await loadTasks();
      return true;
    } catch (error) {
      console.error('Failed to create task:', error);
      return false;
    }
  };

  const updateTask = async (id: string, updates: Partial<Task>) => {
    try {
      await window.electronAPI.tasks.update(id, updates);
      await loadTasks();
      return true;
    } catch (error) {
      console.error('Failed to update task:', error);
      return false;
    }
  };

  const deleteTask = async (id: string) => {
    try {
      await window.electronAPI.tasks.delete(id);
      await loadTasks();
      return true;
    } catch (error) {
      console.error('Failed to delete task:', error);
      return false;
    }
  };

  return {
    tasks,
    loading,
    refreshTasks: loadTasks,
    createTask,
    updateTask,
    deleteTask,
  };
};
