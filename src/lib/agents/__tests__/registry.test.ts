import { describe, it, expect, beforeEach } from 'vitest';
import {
  registerSkill,
  getSkill,
  listSkills,
  isValidSkillId,
  VALID_SKILL_IDS,
  type AgentSkill,
  type AgentSkillContext,
} from '../registry';

function makeDummySkill(id: string): AgentSkill {
  return {
    id: id as AgentSkill['id'],
    name: `Test ${id}`,
    description: `Description for ${id}`,
    execute: async () => 'result',
  };
}

describe('Agent Skill Registry', () => {
  it('registers and retrieves a skill', () => {
    const skill = makeDummySkill('manager.core.brainstorm');
    registerSkill(skill);

    const retrieved = getSkill('manager.core.brainstorm');
    expect(retrieved).toBeDefined();
    expect(retrieved?.id).toBe('manager.core.brainstorm');
    expect(retrieved?.name).toBe('Test manager.core.brainstorm');
  });

  it('returns undefined for unknown skill', () => {
    const retrieved = getSkill('nonexistent.skill');
    expect(retrieved).toBeUndefined();
  });

  it('lists all registered skills', () => {
    registerSkill(makeDummySkill('manager.core.brainstorm'));
    registerSkill(makeDummySkill('manager.core.plan'));
    registerSkill(makeDummySkill('manager.core.execute'));

    const skills = listSkills();
    expect(skills.length).toBeGreaterThanOrEqual(3);
    expect(skills.map((s) => s.id)).toContain('manager.core.brainstorm');
    expect(skills.map((s) => s.id)).toContain('manager.core.plan');
    expect(skills.map((s) => s.id)).toContain('manager.core.execute');
  });

  it('validates skill IDs correctly', () => {
    expect(isValidSkillId('manager.core.brainstorm')).toBe(true);
    expect(isValidSkillId('manager.core.plan')).toBe(true);
    expect(isValidSkillId('manager.core.execute')).toBe(true);
    expect(isValidSkillId('random.unknown')).toBe(false);
    expect(isValidSkillId('')).toBe(false);
  });

  it('VALID_SKILL_IDS contains all manager core skills', () => {
    expect(VALID_SKILL_IDS).toContain('manager.core.brainstorm');
    expect(VALID_SKILL_IDS).toContain('manager.core.plan');
    expect(VALID_SKILL_IDS).toContain('manager.core.execute');
    expect(VALID_SKILL_IDS).toContain('manager.core.revise');
  });

  it('skill execute returns a string result', async () => {
    const skill = makeDummySkill('manager.core.brainstorm');
    registerSkill(skill);

    const result = await skill.execute({} as AgentSkillContext);
    expect(typeof result).toBe('string');
  });
});
