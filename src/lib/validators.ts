import { z } from 'zod';

// Workspaces
export const createWorkspaceSchema = z.object({
  name: z.string().min(1).max(255),
  slug: z
    .string()
    .min(1)
    .max(100)
    .regex(/^[a-z0-9-]+$/),
});

export const updateWorkspaceSchema = z.object({
  name: z.string().min(1).max(255).optional(),
});

// Projects
export const createProjectSchema = z.object({
  name: z.string().min(1).max(255),
  prefix: z.string().min(1).max(10).regex(/^[A-Z0-9][A-Z0-9\-]*$/).optional(),
  description: z.string().optional(),
});

export const updateProjectSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  description: z.string().optional(),
});

// Columns
const columnTypeEnum = z.enum(['todo', 'in_progress', 'done']);

export const createColumnSchema = z.object({
  name: z.string().min(1).max(100),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .optional(),
  columnType: columnTypeEnum.optional().default('todo'),
});

export const updateColumnsSchema = z.array(
  z.object({
    id: z.string().uuid(),
    name: z.string().min(1).max(100).optional(),
    color: z
      .string()
      .regex(/^#[0-9a-fA-F]{6}$/)
      .optional()
      .nullable(),
    columnType: columnTypeEnum.optional(),
    position: z.number().int().min(0),
  }),
);

// Sprints
export const createSprintSchema = z.object({
  name: z.string().min(1).max(255),
  goal: z.string().max(500).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

export const updateSprintSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  goal: z.string().max(500).optional().nullable(),
  status: z.enum(['planning', 'active', 'completed']).optional(),
  startDate: z.string().optional().nullable(),
  endDate: z.string().optional().nullable(),
});

// Tasks
const estimateUnitEnum = z.enum(['hours', 'days', 'weeks', 'months', 'story_points']);

export const createTaskSchema = z.object({
  title: z.string().min(1).max(500),
  description: z.string().optional().nullable(),
  columnId: z.string().uuid(),
  sprintId: z.string().uuid().optional().nullable(),
  assigneeId: z.string().uuid().optional().nullable(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional(),
  deadline: z.string().optional().nullable(),
  estimateValue: z.union([z.number(), z.string()]).optional().nullable(),
  estimateUnit: estimateUnitEnum.optional().nullable(),
  tagIds: z.array(z.string().uuid()).optional(),
  executorType: z.enum(['human', 'agent']).optional(),
  agentSkillId: z.string().max(100).optional().nullable(),
});

export const updateTaskSchema = z.object({
  title: z.string().min(1).max(500).optional(),
  description: z.string().optional().nullable(),
  assigneeId: z.string().uuid().optional().nullable(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional(),
  deadline: z.string().optional().nullable(),
  sprintId: z.string().uuid().optional().nullable(),
  estimateValue: z.union([z.number(), z.string()]).optional().nullable(),
  estimateUnit: estimateUnitEnum.optional().nullable(),
  tagIds: z.array(z.string().uuid()).optional(),
  executorType: z.enum(['human', 'agent']).optional(),
  agentSkillId: z.string().max(100).optional().nullable(),
});

export const moveTaskSchema = z.object({
  columnId: z.string().uuid(),
  position: z.number().int().min(0),
  sprintId: z.string().uuid().optional().nullable(),
});

// Tags
export const createTagSchema = z.object({
  name: z.string().min(1).max(50),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .optional(),
});

export const updateTagSchema = z.object({
  name: z.string().min(1).max(50).optional(),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .optional()
    .nullable(),
});

// Comments
export const createCommentSchema = z.object({
  content: z.string().min(1),
  mentionAgent: z.boolean().optional(),
});

// Members
export const addMemberSchema = z.object({
  email: z.string().email(),
  role: z.enum(['owner', 'member']).optional().default('member'),
});

// Registration
export const registerSchema = z.object({
  name: z.string().min(1).max(255),
  email: z.string().email(),
  password: z.string().min(6).max(100),
});

// Ideas
const ideaStatusEnum = z.enum([
  'draft',
  'evaluating',
  'researching',
  'decided',
  'promoted',
  'rejected',
  'paused',
]);

export const createIdeaSchema = z.object({
  title: z.string().min(1).max(500),
  description: z.string().optional(),
  goalText: z.string().optional(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional(),
});

export const updateIdeaSchema = z.object({
  title: z.string().min(1).max(500).optional(),
  description: z.string().optional().nullable(),
  status: ideaStatusEnum.optional(),
  goalText: z.string().optional().nullable(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional(),
  position: z.number().int().min(0).optional(),
});

const artifactTypeEnum = z.enum(['research', 'document', 'analysis', 'brief', 'other']);
const projectArtifactSourceEnum = z.enum(['idea_artifact', 'idea_comment', 'agent_result', 'manual', 'task_result']);

const promotionArtifactSchema = z.object({
  sourceType: z.enum(['idea_artifact', 'idea_comment', 'agent_result']),
  sourceId: z.string().uuid(),
  title: z.string().min(1).max(500),
  content: z.string().min(1),
  artifactType: artifactTypeEnum.optional(),
});

export const decideIdeaSchema = z.object({
  decision: z.enum(['promote', 'reject', 'pause']),
  decisionNote: z.string().optional(),
  projectName: z.string().min(1).max(255).optional(),
  projectPrefix: z.string().min(1).max(10).regex(/^[A-Z0-9][A-Z0-9\-]*$/).optional(),
  selectedArtifacts: z.array(promotionArtifactSchema).optional(),
});

// Idea Tasks
const ideaTaskStatusEnum = z.enum(['todo', 'in_progress', 'review', 'done']);

export const createIdeaTaskSchema = z.object({
  title: z.string().min(1).max(500),
  description: z.string().optional(),
  executorType: z.enum(['human', 'agent']).optional(),
  assigneeId: z.string().uuid().optional().nullable(),
  agentSkillId: z.string().max(100).optional().nullable(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional(),
});

export const updateIdeaTaskSchema = z.object({
  title: z.string().min(1).max(500).optional(),
  description: z.string().optional().nullable(),
  status: ideaTaskStatusEnum.optional(),
  executorType: z.enum(['human', 'agent']).optional(),
  assigneeId: z.string().uuid().optional().nullable(),
  agentSkillId: z.string().max(100).optional().nullable(),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).optional(),
  position: z.number().int().min(0).optional(),
});

export const moveIdeaTaskSchema = z.object({
  status: ideaTaskStatusEnum,
  position: z.number().int().min(0),
});

// Idea Artifacts
export const createIdeaArtifactSchema = z.object({
  title: z.string().min(1).max(500),
  content: z.string().min(1),
  artifactType: z.enum(['research', 'document', 'analysis', 'brief', 'other']).optional(),
  ideaTaskId: z.string().uuid().optional().nullable(),
});

export const updateIdeaArtifactSchema = z.object({
  title: z.string().min(1).max(500).optional(),
  content: z.string().min(1).optional(),
  artifactType: z.enum(['research', 'document', 'analysis', 'brief', 'other']).optional(),
});

// Idea Artifact Revision
export const requestArtifactRevisionSchema = z.object({
  feedback: z.string().min(1),
});

// Idea Comments
export const createIdeaCommentSchema = z.object({
  content: z.string().min(1),
  ideaTaskId: z.string().uuid().optional().nullable(),
  ideaArtifactId: z.string().uuid().optional().nullable(),
});

// Agent Configs
const agentSourceTypeEnum = z.enum(['builtin', 'github', 'acp']);
const agentLlmProviderEnum = z.enum(['anthropic', 'google']);

export const createAgentConfigSchema = z.object({
  name: z.string().min(1).max(255),
  sourceType: agentSourceTypeEnum,
  skillId: z.string().max(100).optional().nullable(),
  llmProvider: agentLlmProviderEnum.optional().default('anthropic'),
  llmModel: z.string().max(120).optional().nullable(),
  systemPrompt: z.string().optional().nullable(),
  functions: z.array(z.string()).optional().nullable(),
  enabled: z.boolean().optional().default(true),
  githubRepo: z.string().max(500).optional().nullable(),
  githubBranch: z.string().max(100).optional().nullable(),
  githubPath: z.string().max(500).optional().nullable(),
  acpEndpoint: z.string().url().max(1000).optional().nullable(),
  acpAgentName: z.string().max(100).optional().nullable(),
  acpToken: z.string().optional().nullable(),
});

export const updateAgentConfigSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  llmProvider: agentLlmProviderEnum.optional(),
  llmModel: z.string().max(120).optional().nullable(),
  systemPrompt: z.string().optional().nullable(),
  functions: z.array(z.string()).optional().nullable(),
  enabled: z.boolean().optional(),
  githubRepo: z.string().max(500).optional().nullable(),
  githubBranch: z.string().max(100).optional().nullable(),
  githubPath: z.string().max(500).optional().nullable(),
  acpEndpoint: z.string().url().max(1000).optional().nullable(),
  acpAgentName: z.string().max(100).optional().nullable(),
  acpToken: z.string().optional().nullable(),
});

// Workspace ENV Variables
export const workspaceEnvVarKeySchema = z
  .string()
  .min(2)
  .max(80)
  .regex(/^[A-Z][A-Z0-9_]*$/);

export const upsertWorkspaceEnvVarSchema = z.object({
  key: workspaceEnvVarKeySchema,
  value: z.string().min(1).max(10_000),
});

// Validation Pipeline
export const criticIssueSchema = z.object({
  field: z.string(),
  severity: z.enum(['minor', 'major', 'critical']),
  description: z.string(),
  location: z.string(),
});

export const criticVerdictSchema = z.object({
  verdict: z.enum(['ACCEPT', 'REVISE', 'REJECT']),
  score: z.number().min(0).max(1),
  checklist: z.record(z.string(), z.boolean()),
  issues: z.array(criticIssueSchema).default([]),
  suggestions: z.array(z.string()).default([]),
  retry_context: z.object({
    attempt: z.number().int().min(1),
    max_attempts: z.literal(2),
    prev_score: z.number().nullable(),
    focus_only: z.array(z.string()).default([]),
  }),
});

export type CriticVerdict = z.infer<typeof criticVerdictSchema>;
export type CriticIssue = z.infer<typeof criticIssueSchema>;

export const startValidationSchema = z.object({
  goalOverride: z.string().optional(),
});

export const validationDecisionSchema = z.object({
  decision: z.enum(['go', 'no_go']),
  decisionNote: z.string().optional(),
});

export const validationRetrySchema = z.object({
  userFeedback: z.string().max(10_000).optional(),
  retryBlocks: z
    .array(
      z.object({
        criterion: z.string().min(1).max(200),
        fact: z.string().min(1).max(3_000),
        source: z.string().min(1).max(1_500),
      }),
    )
    .max(20)
    .optional(),
});

export const validationRestartSchema = z.object({
  comment: z.string().max(10_000).optional(),
});

// Project Artifacts
export const createProjectArtifactSchema = z.object({
  title: z.string().min(1).max(500),
  content: z.string().min(1),
  artifactType: artifactTypeEnum.optional(),
  sourceType: projectArtifactSourceEnum.optional(),
  sourceId: z.string().uuid().optional().nullable(),
});

export const updateProjectArtifactSchema = z.object({
  title: z.string().min(1).max(500).optional(),
  content: z.string().min(1).optional(),
  artifactType: artifactTypeEnum.optional(),
});
