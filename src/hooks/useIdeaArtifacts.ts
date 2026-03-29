'use client';

import { useState, useEffect, useCallback } from 'react';

export interface IdeaArtifactData {
  id: string;
  ideaId: string;
  ideaTaskId?: string | null;
  title: string;
  content: string;
  artifactType?: 'research' | 'document' | 'analysis' | 'brief' | 'other' | null;
  authorType?: 'human' | 'agent' | null;
  authorId?: string | null;
  createdAt?: string;
  updatedAt?: string;
  author?: { id: string; name: string; avatarUrl?: string | null } | null;
}

interface UseIdeaArtifactsOptions {
  ideaId: string;
}

export function useIdeaArtifacts({ ideaId }: UseIdeaArtifactsOptions) {
  const [artifacts, setArtifacts] = useState<IdeaArtifactData[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchArtifacts = useCallback(async () => {
    try {
      const res = await fetch(`/api/ideas/${ideaId}/artifacts`);
      if (res.ok) {
        const data = await res.json();
        setArtifacts(data);
      }
    } catch (err) {
      console.error('Failed to fetch idea artifacts:', err);
    } finally {
      setLoading(false);
    }
  }, [ideaId]);

  useEffect(() => {
    fetchArtifacts();
  }, [fetchArtifacts]);

  const createArtifact = useCallback(
    async (data: { title: string; content: string; artifactType?: string; ideaTaskId?: string }) => {
      const res = await fetch(`/api/ideas/${ideaId}/artifacts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (res.ok) {
        const artifact = await res.json();
        setArtifacts((prev) => [...prev, artifact]);
        return artifact;
      }
      throw new Error('Failed to create idea artifact');
    },
    [ideaId],
  );

  const updateArtifact = useCallback(
    async (artifactId: string, data: Record<string, unknown>) => {
      const res = await fetch(`/api/ideas/${ideaId}/artifacts/${artifactId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (res.ok) {
        const updated = await res.json();
        setArtifacts((prev) => prev.map((a) => (a.id === artifactId ? { ...a, ...updated } : a)));
        return updated;
      }
      throw new Error('Failed to update idea artifact');
    },
    [ideaId],
  );

  const deleteArtifact = useCallback(
    async (artifactId: string) => {
      setArtifacts((prev) => prev.filter((a) => a.id !== artifactId));
      try {
        await fetch(`/api/ideas/${ideaId}/artifacts/${artifactId}`, { method: 'DELETE' });
      } catch {
        fetchArtifacts();
      }
    },
    [ideaId, fetchArtifacts],
  );

  return { artifacts, loading, fetchArtifacts, createArtifact, updateArtifact, deleteArtifact };
}
