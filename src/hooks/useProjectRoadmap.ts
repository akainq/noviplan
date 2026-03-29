'use client';

import { useCallback, useEffect, useState } from 'react';
import type { RoadmapContent } from '@/lib/roadmaps';

export interface ProjectRoadmapData {
  id: string;
  projectId: string;
  workspaceId: string;
  sourceIdeaId: string | null;
  status: 'generating' | 'ready' | 'failed';
  contentJson: RoadmapContent | null;
  error: string | null;
  createdAt: string;
  updatedAt: string;
}

export function useProjectRoadmap(projectId: string) {
  const [roadmap, setRoadmap] = useState<ProjectRoadmapData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchRoadmap = useCallback(async () => {
    try {
      const res = await fetch(`/api/projects/${projectId}/roadmap`);
      if (!res.ok) return;
      const data = (await res.json()) as ProjectRoadmapData | null;
      setRoadmap(data);
    } catch (error) {
      console.error('Failed to fetch roadmap:', error);
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    void fetchRoadmap();
  }, [fetchRoadmap]);

  useEffect(() => {
    if (!roadmap || roadmap.status !== 'generating') return;
    const timer = setInterval(() => {
      void fetchRoadmap();
    }, 3000);
    return () => clearInterval(timer);
  }, [roadmap, fetchRoadmap]);

  return { roadmap, loading, refresh: fetchRoadmap };
}
