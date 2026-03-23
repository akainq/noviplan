export type AgentSkillId =
  | 'manager.core.brainstorm'
  | 'manager.core.plan'
  | 'manager.core.execute';

export const VALID_SKILL_IDS: AgentSkillId[] = [
  'manager.core.brainstorm',
  'manager.core.plan',
  'manager.core.execute',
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
