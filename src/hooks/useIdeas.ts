'use client';

import { useState, useEffect, useCallback } from 'react';

export interface IdeaData {
  id: string;
  workspaceId: string;
  number: number;
  slug: string;
  title: string;
  description?: string | null;
  status?: 'draft' | 'evaluating' | 'researching' | 'decided' | 'promoted' | 'rejected' | 'paused' | null;
  goalText?: string | null;
  decisionNote?: string | null;
  promotedProjectId?: string | null;
  authorId?: string | null;
  priority?: 'low' | 'medium' | 'high' | 'urgent' | null;
  position: number;
  createdAt?: string;
  updatedAt?: string;
  author?: { id: string; name: string; avatarUrl?: string | null } | null;
}

interface UseIdeasOptions {
  workspaceId: string;
}

export function useIdeas({ workspaceId }: UseIdeasOptions) {
  const [ideas, setIdeas] = useState<IdeaData[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchIdeas = useCallback(async () => {
    try {
      const res = await fetch(`/api/ideas?workspaceId=${workspaceId}`);
      if (res.ok) {
        const data = await res.json();
        setIdeas(data);
      }
    } catch (err) {
      console.error('Failed to fetch ideas:', err);
    } finally {
      setLoading(false);
    }
  }, [workspaceId]);

  useEffect(() => {
    fetchIdeas();
  }, [fetchIdeas]);

  const createIdea = useCallback(
    async (data: { title: string; description?: string; goalText?: string; priority?: string }) => {
      const res = await fetch(`/api/ideas?workspaceId=${workspaceId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (res.ok) {
        const idea = await res.json();
        setIdeas((prev) => [...prev, idea]);
        return idea;
      }
      throw new Error('Failed to create idea');
    },
    [workspaceId],
  );

  const updateIdea = useCallback(
    async (ideaId: string, data: Record<string, unknown>) => {
      const res = await fetch(`/api/ideas/${ideaId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (res.ok) {
        const updated = await res.json();
        setIdeas((prev) => prev.map((i) => (i.id === ideaId ? { ...i, ...updated } : i)));
        return updated;
      }
      throw new Error('Failed to update idea');
    },
    [],
  );

  const moveIdea = useCallback(
    async (ideaId: string, status: string, position: number) => {
      setIdeas((prev) =>
        prev.map((i) => (i.id === ideaId ? { ...i, status: status as IdeaData['status'], position } : i)),
      );

      try {
        const res = await fetch(`/api/ideas/${ideaId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status, position }),
        });
        if (!res.ok) {
          fetchIdeas();
        }
      } catch {
        fetchIdeas();
      }
    },
    [fetchIdeas],
  );

  const deleteIdea = useCallback(
    async (ideaId: string) => {
      setIdeas((prev) => prev.filter((i) => i.id !== ideaId));
      try {
        await fetch(`/api/ideas/${ideaId}`, { method: 'DELETE' });
      } catch {
        fetchIdeas();
      }
    },
    [fetchIdeas],
  );

  const decideIdea = useCallback(
    async (ideaId: string, data: { decision: string; decisionNote?: string; projectName?: string; projectPrefix?: string }) => {
      const res = await fetch(`/api/ideas/${ideaId}/decide`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (res.ok) {
        const result = await res.json();
        setIdeas((prev) => prev.map((i) => (i.id === ideaId ? { ...i, ...result.idea } : i)));
        return result;
      }
      throw new Error('Failed to decide idea');
    },
    [],
  );

  return { ideas, loading, fetchIdeas, createIdea, updateIdea, moveIdea, deleteIdea, decideIdea };
}
