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
  targetArtifactId?: string | null;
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

  useEffect(() => {
    const hasRunning = tasks.some(
      (t) => t.executorType === 'agent' && (t.agentStatus === 'queued' || t.agentStatus === 'running'),
    );
    if (!hasRunning) return;

    const interval = setInterval(fetchTasks, 3000);
    return () => clearInterval(interval);
  }, [tasks, fetchTasks]);

  const createTask = useCallback(
    async (data: {
      title: string;
      description?: string;
      executorType?: string;
      assigneeId?: string;
      agentSkillId?: string;
      priority?: string;
    }) => {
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

  const moveTask = useCallback(
    async (taskId: string, status: IdeaTaskData['status'], position: number) => {
      setTasks((prev) => {
        const taskToMove = prev.find((task) => task.id === taskId);
        if (!taskToMove) return prev;

        const statuses: Array<NonNullable<IdeaTaskData['status']>> = ['todo', 'in_progress', 'review', 'done'];
        const nextStatus = status ?? 'todo';
        const withoutMoved = prev.filter((task) => task.id !== taskId);

        const grouped: Record<string, IdeaTaskData[]> = {};
        for (const currentStatus of statuses) {
          grouped[currentStatus] = withoutMoved
            .filter((task) => (task.status ?? 'todo') === currentStatus)
            .sort((a, b) => a.position - b.position);
        }

        const target = grouped[nextStatus] ?? [];
        const safePosition = Math.max(0, Math.min(position, target.length));
        target.splice(safePosition, 0, { ...taskToMove, status: nextStatus });
        grouped[nextStatus] = target;

        const reordered: IdeaTaskData[] = [];
        for (const currentStatus of statuses) {
          const column = grouped[currentStatus] ?? [];
          column.forEach((task, index) => {
            reordered.push({ ...task, status: currentStatus, position: index });
          });
        }
        return reordered;
      });

      try {
        const res = await fetch(`/api/ideas/${ideaId}/tasks/${taskId}/move`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            status: status ?? 'todo',
            position,
          }),
        });

        if (!res.ok) {
          await fetchTasks();
        }
      } catch {
        await fetchTasks();
      }
    },
    [ideaId, fetchTasks],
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

  return { tasks, loading, fetchTasks, createTask, updateTask, moveTask, deleteTask };
}
