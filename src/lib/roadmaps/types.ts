import type { StepTag } from '@/lib/validation/step-definitions';

export type RoadmapPhaseId = 'mvp' | 'pmf' | 'scale';

export interface RoadmapPhase {
  id: RoadmapPhaseId;
  title: string;
  objective: string;
  items: string[];
  milestone: string;
}

export interface RoadmapSignal {
  stepTag: StepTag;
  title: string;
  summary: string;
  excerpt: string;
  reviewVerdict?: 'ACCEPT' | 'REVISE' | 'REJECT';
  reviewIssues?: string[];
}

export type RoadmapSignalMap = Record<StepTag, RoadmapSignal | null>;

export interface RoadmapContent extends Record<string, unknown> {
  version: 1;
  generatedAt: string;
  phases: RoadmapPhase[];
  blockers: string[];
  assumptions: string[];
  signals: RoadmapSignalMap;
}
