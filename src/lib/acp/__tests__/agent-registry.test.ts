import { describe, it, expect, beforeEach } from 'vitest';
import { registerSkill, type AgentSkill } from '@/lib/agents/registry';
import {
  skillIdToAcpName,
  acpNameToSkillId,
  listAcpAgents,
  getAcpAgent,
} from '../agent-registry';

function makeDummySkill(id: string): AgentSkill {
  return {
    id: id as AgentSkill['id'],
    name: `Test ${id}`,
    description: `Description for ${id}`,
    execute: async () => 'result',
  };
}

describe('ACP Agent Registry', () => {
  beforeEach(() => {
    registerSkill(makeDummySkill('manager.core.brainstorm'));
    registerSkill(makeDummySkill('manager.core.plan'));
    registerSkill(makeDummySkill('manager.core.execute'));
  });

  describe('skillIdToAcpName', () => {
    it('converts dots to hyphens', () => {
      expect(skillIdToAcpName('manager.core.brainstorm')).toBe('manager-core-brainstorm');
      expect(skillIdToAcpName('manager.core.plan')).toBe('manager-core-plan');
      expect(skillIdToAcpName('manager.core.execute')).toBe('manager-core-execute');
    });
  });

  describe('acpNameToSkillId', () => {
    it('converts hyphens to dots', () => {
      expect(acpNameToSkillId('manager-core-brainstorm')).toBe('manager.core.brainstorm');
      expect(acpNameToSkillId('manager-core-plan')).toBe('manager.core.plan');
      expect(acpNameToSkillId('manager-core-execute')).toBe('manager.core.execute');
    });

    it('is the inverse of skillIdToAcpName', () => {
      const original = 'manager.core.brainstorm';
      expect(acpNameToSkillId(skillIdToAcpName(original))).toBe(original);
    });
  });

  describe('listAcpAgents', () => {
    it('returns all agents in ACP manifest format', () => {
      const agents = listAcpAgents();
      expect(agents.length).toBeGreaterThanOrEqual(3);

      const names = agents.map((a) => a.name);
      expect(names).toContain('manager-core-brainstorm');
      expect(names).toContain('manager-core-plan');
      expect(names).toContain('manager-core-execute');
    });

    it('each manifest has required ACP fields', () => {
      const agents = listAcpAgents();
      for (const agent of agents) {
        expect(typeof agent.name).toBe('string');
        expect(agent.name).toMatch(/^[a-z0-9][-a-z0-9]*[a-z0-9]$/);
        expect(typeof agent.description).toBe('string');
        expect(agent.input_content_types.length).toBeGreaterThan(0);
        expect(agent.output_content_types.length).toBeGreaterThan(0);
      }
    });

    it('includes metadata with framework and domains', () => {
      const agents = listAcpAgents();
      for (const agent of agents) {
        expect(agent.metadata?.framework).toBe('noviplan');
        expect(agent.metadata?.domains).toContain('project-management');
        expect(agent.metadata?.capabilities?.length).toBeGreaterThan(0);
      }
    });
  });

  describe('getAcpAgent', () => {
    it('returns a specific agent by ACP name', () => {
      const agent = getAcpAgent('manager-core-brainstorm');
      expect(agent).toBeDefined();
      expect(agent!.name).toBe('manager-core-brainstorm');
    });

    it('returns undefined for unknown agent', () => {
      expect(getAcpAgent('nonexistent-agent')).toBeUndefined();
    });
  });
});
