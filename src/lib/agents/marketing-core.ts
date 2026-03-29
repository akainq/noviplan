import { registerSkill, type AgentSkillContext, type AgentSkillId } from './registry';
import { MARKETING_SKILLS, getMarketingSkill } from './marketing-skills';
import { hasProviderApiKey, runLlmAgent } from './llm-router';
import { resolveWorkspaceLlmProvider } from './provider-selection';
import { resolveProviderTools } from './tool-resolver';
import { getWorkspaceEnvMap } from '@/lib/workspace-env';

async function executeMarketingSkill(ctx: AgentSkillContext): Promise<string> {
  const skillId = (ctx as unknown as { _skillId?: string })._skillId;
  const def = skillId ? getMarketingSkill(skillId) : undefined;

  if (!def) {
    return `Error: marketing skill definition not found`;
  }

  const provider = await resolveWorkspaceLlmProvider(ctx.workspaceId);
  if (!hasProviderApiKey(provider)) {
    const result = [
      `# ${def.nameEn}`,
      '',
      def.systemPrompt,
      '',
      '---',
      '**Note:** No LLM API key is configured. This skill requires ANTHROPIC_API_KEY, GEMINI_API_KEY, REPLICATE_API_TOKEN, or GROQ_API_KEY to produce full results.',
      'Configure one of the provider API keys in environment variables to enable AI-powered marketing analysis.',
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

  const providerTools = resolveProviderTools(provider, ['claude:web_search']);
  if (providerTools.warnings.length > 0) {
    console.warn(
      `[marketing-core] tool routing warnings for ${def.id}: ${providerTools.warnings.join('; ')}`,
    );
  }
  const workspaceEnv = await getWorkspaceEnvMap(ctx.workspaceId);

  const result = await runLlmAgent({
    provider,
    systemPrompt: def.systemPrompt,
    userMessage: contextParts.filter(Boolean).join('\n'),
    claudeTools: providerTools.claudeTools,
    useGoogleSearch: providerTools.useGoogleSearch,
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
