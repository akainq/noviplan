import { describe, expect, it, vi } from 'vitest';

vi.mock('@/db', () => ({ db: {} }));
vi.mock('@/db/schema', () => ({
  ideaArtifacts: {},
  projectRoadmaps: {},
  validationReviews: {},
  validationRuns: {},
  validationSteps: {},
}));
import { buildRoadmapFromSignals } from './generator';
import type { RoadmapSignalMap } from './types';

describe('buildRoadmapFromSignals', () => {
  it('maps validation signals into phased roadmap structure', () => {
    const signals: RoadmapSignalMap = {
      segment_persona: {
        stepTag: 'segment_persona',
        title: 'Persona',
        summary: 'SMB founders with urgent reporting pain.',
        excerpt: '- Founders in SMB\n- Need weekly KPI snapshot\n- Main channel: LinkedIn',
      },
      tam_sam_som: {
        stepTag: 'tam_sam_som',
        title: 'Market',
        summary: 'SOM in year one is 500 clients.',
        excerpt: 'TAM ... SAM ... SOM = 500 clients in first year',
      },
      competitors: {
        stepTag: 'competitors',
        title: 'Competitors',
        summary: 'Gap in onboarding automation and localized reporting.',
        excerpt: '- Gap: localized onboarding\n- Gap: fast monthly export',
      },
      unit_economics: {
        stepTag: 'unit_economics',
        title: 'Economics',
        summary: 'Healthy unit economics with LTV/CAC above threshold.',
        excerpt: '- Target CAC under $80\n- LTV/CAC 3.4\n- 12m P&L baseline',
      },
      demand_signals: {
        stepTag: 'demand_signals',
        title: 'Demand',
        summary: 'Stable demand in search and community channels.',
        excerpt: '- Search trend stable\n- Query cluster around reporting automation',
      },
      barriers_risks: {
        stepTag: 'barriers_risks',
        title: 'Risks',
        summary: 'License requirements in one target region.',
        excerpt: '- License required before launch\n- Need compliance review',
        reviewIssues: ['Missing regulator filing timeline'],
      },
    };

    const roadmap = buildRoadmapFromSignals(signals);

    expect(roadmap.version).toBe(1);
    expect(roadmap.phases).toHaveLength(3);
    expect(roadmap.phases[0].items.length).toBeGreaterThan(0);
    expect(roadmap.phases[1].milestone).toContain('LTV/CAC');
    expect(roadmap.blockers.some((item) => item.includes('License'))).toBe(true);
    expect(roadmap.assumptions).toHaveLength(0);
  });

  it('creates conservative assumptions when key signals are missing', () => {
    const signals: RoadmapSignalMap = {
      segment_persona: null,
      tam_sam_som: null,
      competitors: null,
      unit_economics: null,
      demand_signals: null,
      barriers_risks: null,
    };

    const roadmap = buildRoadmapFromSignals(signals);

    expect(roadmap.phases).toHaveLength(3);
    expect(roadmap.assumptions.length).toBeGreaterThan(0);
    expect(roadmap.phases[0].objective).toContain('MVP');
  });
});
