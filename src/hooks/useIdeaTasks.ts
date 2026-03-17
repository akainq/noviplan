'use client';

import { useState, useEffect, useCallback } from 'react';

export interface IdeaTaskData {
  id: string;
  ideaId: string;
  title: string;
  description?: string | null;
  status?: 'todo' | 'in_progress' | 'review' | 'done' | null;
  executorType?: 'human' | 'agent' | null;
  assigneeId?: string | null;
  agentSkillId?: string | null;
  agentStatus?: string | null;
  agentResult?: string | null;
  priority?: 'low' | 'medium' | 'high' | 'urgent' | null;
  position: number;
  createdAt?: string;
  updatedAt?: string;
  assignee?: { id: string; name: string; avatarUrl?: string | null } | null;
}

interface UseIdeaTasksOptions {
  ideaId: string;
}

export function useIdeaTasks({ ideaId }: UseIdeaTasksOptions) {
  const [tasks, setTasks] = useState<IdeaTaskData[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTasks = useCallback(async () => {
    try {
      const res = await fetch(`/api/ideas/${ideaId}/tasks`);
      if (res.ok) {
        const data = await res.json();
        setTasks(data);
      }
    } catch (err) {
      console.error('Failed to fetch idea tasks:', err);
    } finally {
      setLoading(false);
    }
  }, [ideaId]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const createTask = useCallback(
    async (data: { title: string; description?: string; executorType?: string; assigneeId?: string; priority?: string }) => {
      const res = await fetch(`/api/ideas/${ideaId}/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (res.ok) {
        const task = await res.json();
        setTasks((prev) => [...prev, task]);
        return task;
      }
      throw new Error('Failed to create idea task');
    },
    [ideaId],
  );

  const updateTask = useCallback(
    async (taskId: string, data: Record<string, unknown>) => {
      const res = await fetch(`/api/ideas/${ideaId}/tasks/${taskId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (res.ok) {
        const updated = await res.json();
        setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, ...updated } : t)));
        return updated;
      }
      throw new Error('Failed to update idea task');
    },
    [ideaId],
  );

  const deleteTask = useCallback(
    async (taskId: string) => {
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
      try {
        await fetch(`/api/ideas/${ideaId}/tasks/${taskId}`, { method: 'DELETE' });
      } catch {
        fetchTasks();
      }
    },
    [ideaId, fetchTasks],
  );

  return { tasks, loading, fetchTasks, createTask, updateTask, deleteTask };
}
