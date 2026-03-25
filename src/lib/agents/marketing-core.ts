import { registerSkill, type AgentSkillContext, type AgentSkillId } from './registry';
import { MARKETING_SKILLS, getMarketingSkill } from './marketing-skills';
import { runClaudeAgent } from './claude-engine';
import { buildClaudeToolsArray } from './claude-tool-defs';
import { getWorkspaceEnvMap } from '@/lib/workspace-env';

async function executeMarketingSkill(ctx: AgentSkillContext): Promise<string> {
  const skillId = (ctx as unknown as { _skillId?: string })._skillId;
  const def = skillId ? getMarketingSkill(skillId) : undefined;

  if (!def) {
    return `Error: marketing skill definition not found`;
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    const result = [
      `# ${def.nameEn}`,
      '',
      def.systemPrompt,
      '',
      '---',
      '**Note:** ANTHROPIC_API_KEY is not configured. This skill requires Claude AI to produce full results.',
      'Configure the API key in environment variables to enable AI-powered marketing analysis.',
    ].join('\n');

    await ctx.tools.createIdeaArtifact({
      title: def.nameEn,
      content: result,
      artifactType: 'analysis',
    });

    return result;
  }

  const contextParts = [
    `# Task: ${ctx.taskTitle}`,
    ctx.taskDescription ? `\n## Instructions\n${ctx.taskDescription}` : '',
    `\n## Idea: ${ctx.idea.title}`,
    ctx.idea.description ? `\nDescription: ${ctx.idea.description}` : '',
    ctx.idea.goalText ? `\nGoal: ${ctx.idea.goalText}` : '',
    ctx.idea.status ? `\nStatus: ${ctx.idea.status}` : '',
  ];

  const [existingArtifacts, existingTasks, existingProjects] = await Promise.all([
    ctx.tools.listIdeaArtifacts(),
    ctx.tools.listIdeaTasks(),
    ctx.tools.listProjects(),
  ]);

  if (existingArtifacts.length > 0) {
    contextParts.push('\n## Existing Artifacts');
    for (const a of existingArtifacts) {
      contextParts.push(`- **${a.title}** (${a.artifactType ?? 'other'}): ${a.content.slice(0, 200)}...`);
    }
  }

  if (existingTasks.length > 0) {
    contextParts.push('\n## Existing Tasks');
    for (const t of existingTasks) {
      contextParts.push(`- ${t.title} [${t.status ?? 'todo'}] (${t.executorType ?? 'human'})`);
    }
  }

  if (existingProjects.length > 0) {
    contextParts.push('\n## Workspace Projects');
    contextParts.push(existingProjects.map((p) => `- ${p.name} (${p.prefix})`).join('\n'));
  }

  const claudeTools = buildClaudeToolsArray(['claude:web_search']);
  const workspaceEnv = await getWorkspaceEnvMap(ctx.workspaceId);

  const result = await runClaudeAgent({
    systemPrompt: def.systemPrompt,
    userMessage: contextParts.filter(Boolean).join('\n'),
    claudeTools,
    internalFunctions: ['listIdeaArtifacts', 'createIdeaArtifact', 'addIdeaComment'],
    toolAdapter: ctx.tools,
    workspaceEnv,
  });

  return result;
}

function makeExecutor(skillId: string) {
  return async (ctx: AgentSkillContext): Promise<string> => {
    (ctx as unknown as { _skillId: string })._skillId = skillId;
    return executeMarketingSkill(ctx);
  };
}

export function registerMarketingSkills() {
  for (const skill of MARKETING_SKILLS) {
    registerSkill({
      id: skill.id as AgentSkillId,
      name: skill.nameEn,
      description: skill.descriptionEn,
      execute: makeExecutor(skill.id),
    });
  }
}
