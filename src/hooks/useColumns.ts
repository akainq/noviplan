'use client';

import { useState, useEffect, useCallback } from 'react';
import type { ColumnData } from '@/components/board/Column';

export function useColumns(projectId: string) {
  const [columns, setColumns] = useState<ColumnData[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchColumns = useCallback(async () => {
    try {
      const res = await fetch(`/api/projects/${projectId}/columns`);
      if (res.ok) {
        setColumns(await res.json());
      }
    } catch (err) {
      console.error('Failed to fetch columns:', err);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchColumns();
  }, [fetchColumns]);

  const createColumn = useCallback(
    async (data: { name: string; color?: string; columnType?: string }) => {
      const res = await fetch(`/api/projects/${projectId}/columns`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (res.ok) {
        const col = await res.json();
        setColumns((prev) => [...prev, col]);
        return col;
      }
      throw new Error('Failed to create column');
    },
    [projectId],
  );

  const updateColumns = useCallback(
    async (updates: ColumnData[]) => {
      setColumns(updates);
      const res = await fetch(`/api/projects/${projectId}/columns`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          updates.map((c) => ({
            id: c.id,
            name: c.name,
            color: c.color,
            position: c.position,
          })),
        ),
      });
      if (res.ok) {
        setColumns(await res.json());
      }
    },
    [projectId],
  );

  const deleteColumn = useCallback(
    async (columnId: string, moveToId?: string) => {
      const params = new URLSearchParams({ columnId });
      if (moveToId) params.set('moveToId', moveToId);

      const res = await fetch(`/api/projects/${projectId}/columns?${params}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setColumns((prev) => prev.filter((c) => c.id !== columnId));
      }
    },
    [projectId],
  );

  return { columns, loading, fetchColumns, createColumn, updateColumns, deleteColumn };
}
