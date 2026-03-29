'use client';

import { useState, useEffect, useCallback } from 'react';

export interface ProjectArtifactData {
  id: string;
  projectId: string;
  title: string;
  content: string;
  artifactType?: 'research' | 'document' | 'analysis' | 'brief' | 'other' | null;
  sourceType?: 'idea_artifact' | 'idea_comment' | 'agent_result' | 'manual' | 'task_result' | null;
  sourceId?: string | null;
  authorType?: 'human' | 'agent' | null;
  authorId?: string | null;
  createdAt?: string;
  updatedAt?: string;
  author?: { id: string; name: string; avatarUrl?: string | null } | null;
}

interface UseProjectArtifactsOptions {
  projectId: string;
}

export function useProjectArtifacts({ projectId }: UseProjectArtifactsOptions) {
  const [artifacts, setArtifacts] = useState<ProjectArtifactData[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchArtifacts = useCallback(async () => {
    try {
      const res = await fetch(`/api/projects/${projectId}/artifacts`);
      if (res.ok) {
        const data = await res.json();
        setArtifacts(data);
      }
    } catch (err) {
      console.error('Failed to fetch project artifacts:', err);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchArtifacts();
  }, [fetchArtifacts]);

  const createArtifact = useCallback(
    async (data: {
      title: string;
      content: string;
      artifactType?: string;
      sourceType?: string;
      sourceId?: string;
    }) => {
      const res = await fetch(`/api/projects/${projectId}/artifacts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (res.ok) {
        const artifact = await res.json();
        setArtifacts((prev) => [...prev, artifact]);
        return artifact;
      }
      throw new Error('Failed to create project artifact');
    },
    [projectId],
  );

  const updateArtifact = useCallback(
    async (artifactId: string, data: Record<string, unknown>) => {
      const res = await fetch(`/api/projects/${projectId}/artifacts/${artifactId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (res.ok) {
        const updated = await res.json();
        setArtifacts((prev) => prev.map((a) => (a.id === artifactId ? { ...a, ...updated } : a)));
        return updated;
      }
      throw new Error('Failed to update project artifact');
    },
    [projectId],
  );

  const deleteArtifact = useCallback(
    async (artifactId: string) => {
      setArtifacts((prev) => prev.filter((a) => a.id !== artifactId));
      try {
        await fetch(`/api/projects/${projectId}/artifacts/${artifactId}`, { method: 'DELETE' });
      } catch {
        fetchArtifacts();
      }
    },
    [projectId, fetchArtifacts],
  );

  return { artifacts, loading, fetchArtifacts, createArtifact, updateArtifact, deleteArtifact };
}
