import { registerSkill, type AgentSkillContext } from './registry';

function buildUserPromptSection(taskDescription: string | null): string[] {
  if (!taskDescription?.trim()) return [];
  return [
    '## User Instructions',
    '',
    taskDescription.trim(),
    '',
  ];
}

async function tryAddIdeaComment(ctx: AgentSkillContext, content: string): Promise<void> {
  try {
    await ctx.tools.addIdeaComment(content);
  } catch (error) {
    // Comment write is non-critical. Agent result/artifact should still be produced.
    console.warn('[agents] failed to save idea comment', {
      ideaId: ctx.ideaId,
      taskId: ctx.taskId,
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

async function brainstormExecute(ctx: AgentSkillContext): Promise<string> {
  const { idea, taskDescription, tools } = ctx;

  const [existingTasks, existingArtifacts, existingProjects] = await Promise.all([
    tools.listIdeaTasks(),
    tools.listIdeaArtifacts(),
    tools.listProjects(),
  ]);

  const sections: string[] = [];

  sections.push(`# Brainstorm: ${idea.title}`);
  sections.push('');

  const userPrompt = buildUserPromptSection(taskDescription);
  if (userPrompt.length > 0) {
    sections.push(...userPrompt);
  }

  if (idea.goalText) {
    sections.push(`## Goal`);
    sections.push(idea.goalText);
    sections.push('');
  }

  if (idea.description) {
    sections.push(`## Description`);
    sections.push(idea.description);
    sections.push('');
  }

  sections.push('## Context Snapshot');
  sections.push(`- Existing projects in workspace: ${existingProjects.length}`);
  if (existingProjects.length > 0) {
    sections.push(`  - ${existingProjects.map((p) => p.name).join(', ')}`);
  }
  sections.push(`- Tasks on this idea: ${existingTasks.length}`);
  sections.push(`- Artifacts on this idea: ${existingArtifacts.length}`);
  sections.push('');

  if (existingArtifacts.length > 0) {
    sections.push('## Existing Artifacts');
    for (const artifact of existingArtifacts) {
      sections.push(`- **${artifact.title}** (${artifact.artifactType ?? 'other'})`);
    }
    sections.push('');
  }

  sections.push('## Key Questions to Explore');
  if (taskDescription?.trim()) {
    sections.push(`Based on user instructions: "${taskDescription.trim()}"`);
    sections.push('');
  }
  sections.push('1. What problem does this idea solve and for whom?');
  sections.push('2. What are the main risks and unknowns?');
  sections.push('3. What resources (people, tools, budget) are needed?');
  sections.push('4. How does this relate to existing projects?');
  sections.push('5. What does success look like? How will it be measured?');
  sections.push('');

  sections.push('## Suggested Next Steps');
  sections.push('- [ ] Validate the problem statement with stakeholders');
  sections.push('- [ ] Research existing solutions and competitors');
  sections.push('- [ ] Define scope boundaries (what is in / out of scope)');
  sections.push('- [ ] Identify key stakeholders and decision-makers');
  sections.push('- [ ] Estimate rough timeline and effort');
  sections.push('');

  const content = sections.join('\n');

  await tools.createIdeaArtifact({
    title: `Brainstorm: ${idea.title}`,
    content,
    artifactType: 'analysis',
  });

  const commentParts = [`Agent completed brainstorm analysis for "${idea.title}".`];
  if (taskDescription?.trim()) {
    commentParts.push(`User instruction: "${taskDescription.trim()}"`);
  }
  await tryAddIdeaComment(ctx, commentParts.join(' '));

  return content;
}

async function planExecute(ctx: AgentSkillContext): Promise<string> {
  const { idea, taskDescription, tools } = ctx;

  const [existingTasks, existingArtifacts] = await Promise.all([
    tools.listIdeaTasks(),
    tools.listIdeaArtifacts(),
  ]);

  const brainstormArtifact = existingArtifacts.find(
    (a) => a.artifactType === 'analysis' && a.title.toLowerCase().includes('brainstorm'),
  );

  const sections: string[] = [];

  sections.push(`# Execution Plan: ${idea.title}`);
  sections.push('');

  const userPrompt = buildUserPromptSection(taskDescription);
  if (userPrompt.length > 0) {
    sections.push(...userPrompt);
  }

  if (idea.goalText) {
    sections.push(`## Objective`);
    sections.push(idea.goalText);
    sections.push('');
  }

  if (brainstormArtifact) {
    sections.push(`## Based on Brainstorm`);
    sections.push(`Referenced artifact: "${brainstormArtifact.title}"`);
    const preview = brainstormArtifact.content.slice(0, 500);
    if (preview) {
      sections.push('');
      sections.push('> ' + preview.split('\n').filter(Boolean).slice(0, 5).join('\n> '));
    }
    sections.push('');
  }

  sections.push('## Phases');
  sections.push('');
  sections.push('### Phase 1: Discovery & Validation');
  sections.push('- Stakeholder interviews and requirements gathering');
  sections.push('- Market / competitive research');
  sections.push('- Technical feasibility assessment');
  sections.push('');
  sections.push('### Phase 2: Design & Planning');
  sections.push('- Define detailed requirements and acceptance criteria');
  sections.push('- Create technical architecture / design');
  sections.push('- Estimate effort and establish timeline');
  sections.push('');
  sections.push('### Phase 3: Implementation');
  sections.push('- Build core functionality (MVP scope)');
  sections.push('- Internal testing and iteration');
  sections.push('');
  sections.push('### Phase 4: Launch & Review');
  sections.push('- Deploy / release to target audience');
  sections.push('- Collect feedback and measure success metrics');
  sections.push('- Post-launch retrospective');
  sections.push('');

  sections.push('## Current Progress');
  const todoCount = existingTasks.filter((t) => t.status === 'todo').length;
  const inProgressCount = existingTasks.filter((t) => t.status === 'in_progress').length;
  const doneCount = existingTasks.filter((t) => t.status === 'done').length;
  sections.push(`- To do: ${todoCount}`);
  sections.push(`- In progress: ${inProgressCount}`);
  sections.push(`- Done: ${doneCount}`);
  sections.push(`- Artifacts produced: ${existingArtifacts.length}`);
  sections.push('');

  sections.push('## Risks');
  sections.push('| Risk | Impact | Mitigation |');
  sections.push('|------|--------|------------|');
  sections.push('| Unclear requirements | High | Stakeholder workshops early |');
  sections.push('| Resource availability | Medium | Identify alternatives upfront |');
  sections.push('| Scope creep | High | Strict MVP boundaries |');
  sections.push('');

  const content = sections.join('\n');

  await tools.createIdeaArtifact({
    title: `Plan: ${idea.title}`,
    content,
    artifactType: 'document',
  });

  const commentParts = [`Agent created execution plan for "${idea.title}".`];
  if (taskDescription?.trim()) {
    commentParts.push(`User instruction: "${taskDescription.trim()}"`);
  }
  await tryAddIdeaComment(ctx, commentParts.join(' '));

  return content;
}

async function executeExecute(ctx: AgentSkillContext): Promise<string> {
  const { idea, taskDescription, tools } = ctx;

  const [existingTasks, existingArtifacts] = await Promise.all([
    tools.listIdeaTasks(),
    tools.listIdeaArtifacts(),
  ]);

  const planArtifact = existingArtifacts.find(
    (a) => a.artifactType === 'document' && a.title.toLowerCase().includes('plan'),
  );

  const sections: string[] = [];

  sections.push(`# Execution Report: ${idea.title}`);
  sections.push('');

  const userPrompt = buildUserPromptSection(taskDescription);
  if (userPrompt.length > 0) {
    sections.push(...userPrompt);
  }

  if (planArtifact) {
    sections.push(`## Based on Plan`);
    sections.push(`Referenced artifact: "${planArtifact.title}"`);
    sections.push('');
  }

  sections.push('## Summary');
  sections.push(`Total tasks: ${existingTasks.length}`);
  sections.push(`Total artifacts: ${existingArtifacts.length}`);
  sections.push('');

  sections.push('## Task Overview');
  if (existingTasks.length > 0) {
    sections.push('| Task | Status | Executor |');
    sections.push('|------|--------|----------|');
    for (const task of existingTasks) {
      sections.push(
        `| ${task.title} | ${task.status ?? 'todo'} | ${task.executorType ?? 'human'} |`,
      );
    }
  } else {
    sections.push('No tasks created yet.');
  }
  sections.push('');

  sections.push('## Artifacts Produced');
  if (existingArtifacts.length > 0) {
    for (const artifact of existingArtifacts) {
      sections.push(`- **${artifact.title}** (${artifact.artifactType ?? 'other'})`);
    }
  } else {
    sections.push('No artifacts produced yet.');
  }
  sections.push('');

  sections.push('## Recommended Actions');
  const todoTasks = existingTasks.filter((t) => t.status === 'todo');
  if (todoTasks.length > 0) {
    sections.push(`${todoTasks.length} task(s) still in "to do" status:`);
    for (const task of todoTasks) {
      sections.push(`- ${task.title}`);
    }
  } else {
    sections.push('All tasks are in progress or completed.');
  }

  const hasResearch = existingArtifacts.some((a) => a.artifactType === 'research');
  const hasBrief = existingArtifacts.some((a) => a.artifactType === 'brief');
  if (!hasResearch) {
    sections.push('- Consider adding a research artifact with competitive analysis.');
  }
  if (!hasBrief) {
    sections.push('- Consider creating a brief artifact to summarize the final scope.');
  }
  sections.push('');

  const content = sections.join('\n');

  await tools.createIdeaArtifact({
    title: `Execution Report: ${idea.title}`,
    content,
    artifactType: 'brief',
  });

  const commentParts = [`Agent completed execution analysis for "${idea.title}".`];
  if (taskDescription?.trim()) {
    commentParts.push(`User instruction: "${taskDescription.trim()}"`);
  }
  await tryAddIdeaComment(ctx, commentParts.join(' '));

  return content;
}

async function reviseExecute(ctx: AgentSkillContext): Promise<string> {
  const { idea, taskDescription, tools, targetArtifactId } = ctx;

  const existingArtifacts = await tools.listIdeaArtifacts();
  const targetArtifact = targetArtifactId
    ? existingArtifacts.find((a) => a.id === targetArtifactId)
    : null;

  if (!targetArtifact) {
    return `Could not find the target artifact for revision. No changes were made.`;
  }

  if (!process.env.ANTHROPIC_API_KEY && !process.env.GEMINI_API_KEY) {
    return [
      `# Revision requested: ${targetArtifact.title}`,
      '',
      'Automatic revision requires LLM API key (ANTHROPIC_API_KEY, GEMINI_API_KEY, REPLICATE_API_TOKEN, or GROQ_API_KEY).',
      '',
      '## Feedback received',
      taskDescription ?? '(no feedback provided)',
      '',
      '## Current artifact content',
      targetArtifact.content,
    ].join('\n');
  }

  return `Revision of "${targetArtifact.title}" requires Claude engine. This fallback should not be reached when ANTHROPIC_API_KEY is set.`;
}

export function registerManagerCoreSkills() {
  registerSkill({
    id: 'manager.core.brainstorm',
    name: 'Brainstorm',
    description:
      'Analyzes the idea context, gathers data from workspace, and produces a structured brainstorm with key questions and next steps.',
    execute: brainstormExecute,
  });

  registerSkill({
    id: 'manager.core.plan',
    name: 'Plan',
    description:
      'Creates a phased execution plan based on existing brainstorm data, with progress tracking and risk assessment.',
    execute: planExecute,
  });

  registerSkill({
    id: 'manager.core.execute',
    name: 'Execute',
    description:
      'Reviews current state of the idea, generates an execution report with task overview, artifact summary, and recommended actions.',
    execute: executeExecute,
  });

  registerSkill({
    id: 'manager.core.revise',
    name: 'Revise Artifact',
    description:
      'Revises an existing artifact based on user feedback. Reads the current artifact content and comments, then updates it with improvements.',
    execute: reviseExecute,
  });
}
