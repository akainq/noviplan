'use client';

import { useState, useEffect, useCallback } from 'react';
import type { SprintData } from '@/components/sprint/SprintCard';

export function useSprints(projectId: string) {
  const [sprints, setSprints] = useState<SprintData[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchSprints = useCallback(async () => {
    try {
      const res = await fetch(`/api/projects/${projectId}/sprints`);
      if (res.ok) {
        setSprints(await res.json());
      }
    } catch (err) {
      console.error('Failed to fetch sprints:', err);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchSprints();
  }, [fetchSprints]);

  const createSprint = useCallback(
    async (data: { name: string; goal?: string; startDate?: string; endDate?: string }) => {
      const res = await fetch(`/api/projects/${projectId}/sprints`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (res.ok) {
        const sprint = await res.json();
        setSprints((prev) => [sprint, ...prev]);
        return sprint;
      }
      throw new Error('Failed to create sprint');
    },
    [projectId],
  );

  const updateSprint = useCallback(
    async (sprintId: string, data: Record<string, unknown>) => {
      const res = await fetch(`/api/sprints/${sprintId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (res.ok) {
        const updated = await res.json();
        setSprints((prev) => prev.map((s) => (s.id === sprintId ? { ...s, ...updated } : s)));
        return updated;
      }
      throw new Error('Failed to update sprint');
    },
    [],
  );

  const deleteSprint = useCallback(
    async (sprintId: string) => {
      const res = await fetch(`/api/sprints/${sprintId}`, { method: 'DELETE' });
      if (res.ok) {
        setSprints((prev) => prev.filter((s) => s.id !== sprintId));
      }
    },
    [],
  );

  return { sprints, loading, fetchSprints, createSprint, updateSprint, deleteSprint };
}
