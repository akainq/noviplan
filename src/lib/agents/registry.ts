export type AgentSkillId =
  | 'manager.core.brainstorm'
  | 'manager.core.plan'
  | 'manager.core.execute'
  | 'manager.core.revise'
  | 'marketing.page-cro'
  | 'marketing.signup-flow-cro'
  | 'marketing.onboarding-cro'
  | 'marketing.form-cro'
  | 'marketing.popup-cro'
  | 'marketing.paywall-upgrade-cro'
  | 'marketing.copywriting'
  | 'marketing.copy-editing'
  | 'marketing.cold-email'
  | 'marketing.email-sequence'
  | 'marketing.social-content'
  | 'marketing.content-strategy'
  | 'marketing.lead-magnets'
  | 'marketing.seo-audit'
  | 'marketing.ai-seo'
  | 'marketing.programmatic-seo'
  | 'marketing.site-architecture'
  | 'marketing.competitor-alternatives'
  | 'marketing.schema-markup'
  | 'marketing.paid-ads'
  | 'marketing.ad-creative'
  | 'marketing.analytics-tracking'
  | 'marketing.ab-test-setup'
  | 'marketing.churn-prevention'
  | 'marketing.free-tool-strategy'
  | 'marketing.referral-program'
  | 'marketing.marketing-ideas'
  | 'marketing.marketing-psychology'
  | 'marketing.launch-strategy'
  | 'marketing.pricing-strategy'
  | 'marketing.revops'
  | 'marketing.sales-enablement'
  | 'marketing.product-marketing-context';

export const VALID_SKILL_IDS: AgentSkillId[] = [
  'manager.core.brainstorm',
  'manager.core.plan',
  'manager.core.execute',
  'manager.core.revise',
  'marketing.page-cro',
  'marketing.signup-flow-cro',
  'marketing.onboarding-cro',
  'marketing.form-cro',
  'marketing.popup-cro',
  'marketing.paywall-upgrade-cro',
  'marketing.copywriting',
  'marketing.copy-editing',
  'marketing.cold-email',
  'marketing.email-sequence',
  'marketing.social-content',
  'marketing.content-strategy',
  'marketing.lead-magnets',
  'marketing.seo-audit',
  'marketing.ai-seo',
  'marketing.programmatic-seo',
  'marketing.site-architecture',
  'marketing.competitor-alternatives',
  'marketing.schema-markup',
  'marketing.paid-ads',
  'marketing.ad-creative',
  'marketing.analytics-tracking',
  'marketing.ab-test-setup',
  'marketing.churn-prevention',
  'marketing.free-tool-strategy',
  'marketing.referral-program',
  'marketing.marketing-ideas',
  'marketing.marketing-psychology',
  'marketing.launch-strategy',
  'marketing.pricing-strategy',
  'marketing.revops',
  'marketing.sales-enablement',
  'marketing.product-marketing-context',
];

export interface AgentSkillContext {
  ideaId: string;
  taskId: string;
  userId: string;
  workspaceId: string;
  idea: {
    title: string;
    description: string | null;
    goalText: string | null;
    status: string | null;
  };
  taskTitle: string;
  taskDescription: string | null;
  tools: ToolAdapter;
  targetArtifactId?: string | null;
}

export interface ToolAdapter {
  listProjects(): Promise<Array<{ id: string; name: string; prefix: string }>>;
  listIdeaTasks(): Promise<
    Array<{ id: string; title: string; status: string | null; executorType: string | null }>
  >;
  listIdeaArtifacts(): Promise<
    Array<{ id: string; title: string; content: string; artifactType: string | null }>
  >;
  createIdeaArtifact(data: {
    title: string;
    content: string;
    artifactType: 'research' | 'document' | 'analysis' | 'brief' | 'other';
  }): Promise<{ id: string }>;
  updateIdeaArtifact(artifactId: string, data: {
    title?: string;
    content: string;
  }): Promise<{ id: string }>;
  addIdeaComment(content: string): Promise<{ id: string }>;
  listProjectArtifacts?(projectId: string): Promise<
    Array<{ id: string; title: string; content: string; artifactType: string | null }>
  >;
}

export interface AgentSkill {
  id: AgentSkillId;
  name: string;
  description: string;
  execute(ctx: AgentSkillContext): Promise<string>;
}

const skillMap = new Map<AgentSkillId, AgentSkill>();

export function registerSkill(skill: AgentSkill) {
  skillMap.set(skill.id, skill);
}

export function getSkill(id: string): AgentSkill | undefined {
  return skillMap.get(id as AgentSkillId);
}

export function listSkills(): AgentSkill[] {
  return Array.from(skillMap.values());
}

export function isValidSkillId(id: string): id is AgentSkillId {
  return VALID_SKILL_IDS.includes(id as AgentSkillId);
}
