'use client';

import { useState, useEffect, useCallback } from 'react';
import type { TaskData } from '@/components/board/TaskCard';

interface UseTasksOptions {
  projectId: string;
  sprintId?: string | null;
}

export function useTasks({ projectId, sprintId }: UseTasksOptions) {
  const [tasks, setTasks] = useState<TaskData[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTasks = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (sprintId) params.set('sprintId', sprintId);

      const res = await fetch(`/api/projects/${projectId}/tasks?${params}`);
      if (res.ok) {
        const data = await res.json();
        setTasks(data);
      }
    } catch (err) {
      console.error('Failed to fetch tasks:', err);
    } finally {
      setLoading(false);
    }
  }, [projectId, sprintId]);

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
      columnId: string;
      description?: string;
      priority?: string;
      assigneeId?: string;
      sprintId?: string | null;
      estimateValue?: number;
      estimateUnit?: string;
      executorType?: string;
      agentSkillId?: string;
    }) => {
      const res = await fetch(`/api/projects/${projectId}/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (res.ok) {
        const task = await res.json();
        setTasks((prev) => [...prev, task]);
        return task;
      }
      const errBody = await res.json().catch(() => null);
      console.error('Failed to create task:', res.status, errBody);
      throw new Error(errBody?.error ?? 'Failed to create task');
    },
    [projectId],
  );

  const updateTask = useCallback(
    async (taskId: string, data: Record<string, unknown>) => {
      const res = await fetch(`/api/projects/${projectId}/tasks/${taskId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (res.ok) {
        const updated = await res.json();
        setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, ...updated } : t)));
        return updated;
      }
      throw new Error('Failed to update task');
    },
    [projectId],
  );

  const moveTask = useCallback(
    async (taskId: string, columnId: string, position: number) => {
      // Optimistic update
      setTasks((prev) =>
        prev.map((t) => (t.id === taskId ? { ...t, columnId, position } : t)),
      );

      try {
        const res = await fetch(`/api/projects/${projectId}/tasks/${taskId}/move`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ columnId, position }),
        });
        if (!res.ok) {
          // Rollback on failure
          fetchTasks();
        }
      } catch {
        fetchTasks();
      }
    },
    [projectId, fetchTasks],
  );

  const deleteTask = useCallback(
    async (taskId: string) => {
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
      try {
        await fetch(`/api/projects/${projectId}/tasks/${taskId}`, {
          method: 'DELETE',
        });
      } catch {
        fetchTasks();
      }
    },
    [projectId, fetchTasks],
  );

  return { tasks, loading, fetchTasks, createTask, updateTask, moveTask, deleteTask };
}
