import { listSkills, type AgentSkill } from '@/lib/agents/registry';
import { registerManagerCoreSkills } from '@/lib/agents/manager-core';
import { registerMarketingSkills } from '@/lib/agents/marketing-core';
import type { AcpAgentManifest } from './types';

let skillsInitialized = false;

function ensureSkills() {
  if (skillsInitialized) return;
  registerManagerCoreSkills();
  registerMarketingSkills();
  skillsInitialized = true;
}

/**
 * Converts internal skill id (e.g. "manager.core.brainstorm")
 * to ACP-compatible DNS label name (e.g. "manager-core-brainstorm").
 */
export function skillIdToAcpName(id: string): string {
  return id.replace(/\./g, '-');
}

/**
 * Converts ACP agent name back to internal skill id.
 */
export function acpNameToSkillId(name: string): string {
  return name.replace(/-/g, '.');
}

function skillToManifest(skill: AgentSkill): AcpAgentManifest {
  return {
    name: skillIdToAcpName(skill.id),
    description: skill.description,
    input_content_types: ['text/plain', 'application/json'],
    output_content_types: ['text/plain', 'text/markdown'],
    metadata: {
      framework: 'noviplan',
      programming_language: 'TypeScript',
      domains: ['project-management'],
      tags: ['Orchestrator'],
      capabilities: [
        {
          name: skill.name,
          description: skill.description,
        },
      ],
    },
  };
}

export function listAcpAgents(): AcpAgentManifest[] {
  ensureSkills();
  return listSkills().map(skillToManifest);
}

export function getAcpAgent(name: string): AcpAgentManifest | undefined {
  ensureSkills();
  const agents = listAcpAgents();
  return agents.find((a) => a.name === name);
}
