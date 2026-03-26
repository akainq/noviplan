import { getIsSqlite } from '@/db/config';
import * as pgSchema from './pg';
import * as sqliteSchema from './sqlite';

const activeSchema = getIsSqlite() ? sqliteSchema : pgSchema;

export const users = activeSchema.users as typeof pgSchema.users;

export const workspaces = activeSchema.workspaces as typeof pgSchema.workspaces;
export const workspaceMembers = activeSchema.workspaceMembers as typeof pgSchema.workspaceMembers;
export const workspacesRelations = activeSchema.workspacesRelations as typeof pgSchema.workspacesRelations;
export const workspaceMembersRelations = activeSchema.workspaceMembersRelations as typeof pgSchema.workspaceMembersRelations;

export const projects = activeSchema.projects as typeof pgSchema.projects;
export const projectsRelations = activeSchema.projectsRelations as typeof pgSchema.projectsRelations;

export const columns = activeSchema.columns as typeof pgSchema.columns;
export const columnsRelations = activeSchema.columnsRelations as typeof pgSchema.columnsRelations;

export const sprints = activeSchema.sprints as typeof pgSchema.sprints;
export const sprintsRelations = activeSchema.sprintsRelations as typeof pgSchema.sprintsRelations;

export const tasks = activeSchema.tasks as typeof pgSchema.tasks;
export const tasksRelations = activeSchema.tasksRelations as typeof pgSchema.tasksRelations;

export const tags = activeSchema.tags as typeof pgSchema.tags;
export const taskTags = activeSchema.taskTags as typeof pgSchema.taskTags;
export const tagsRelations = activeSchema.tagsRelations as typeof pgSchema.tagsRelations;
export const taskTagsRelations = activeSchema.taskTagsRelations as typeof pgSchema.taskTagsRelations;

export const comments = activeSchema.comments as typeof pgSchema.comments;
export const commentsRelations = activeSchema.commentsRelations as typeof pgSchema.commentsRelations;

export const attachments = activeSchema.attachments as typeof pgSchema.attachments;
export const attachmentsRelations = activeSchema.attachmentsRelations as typeof pgSchema.attachmentsRelations;

export const statusLog = activeSchema.statusLog as typeof pgSchema.statusLog;
export const statusLogRelations = activeSchema.statusLogRelations as typeof pgSchema.statusLogRelations;

export const workspaceInvites = activeSchema.workspaceInvites as typeof pgSchema.workspaceInvites;
export const workspaceInvitesRelations = activeSchema.workspaceInvitesRelations as typeof pgSchema.workspaceInvitesRelations;
export const mcpTokens = activeSchema.mcpTokens as typeof pgSchema.mcpTokens;
export const mcpTokensRelations = activeSchema.mcpTokensRelations as typeof pgSchema.mcpTokensRelations;

export const ideas = activeSchema.ideas as typeof pgSchema.ideas;
export const ideasRelations = activeSchema.ideasRelations as typeof pgSchema.ideasRelations;
export const ideaTasks = activeSchema.ideaTasks as typeof pgSchema.ideaTasks;
export const ideaTasksRelations = activeSchema.ideaTasksRelations as typeof pgSchema.ideaTasksRelations;
export const ideaArtifacts = activeSchema.ideaArtifacts as typeof pgSchema.ideaArtifacts;
export const ideaArtifactsRelations = activeSchema.ideaArtifactsRelations as typeof pgSchema.ideaArtifactsRelations;
export const ideaComments = activeSchema.ideaComments as typeof pgSchema.ideaComments;
export const ideaCommentsRelations = activeSchema.ideaCommentsRelations as typeof pgSchema.ideaCommentsRelations;

export const projectArtifacts = activeSchema.projectArtifacts as typeof pgSchema.projectArtifacts;
export const projectArtifactsRelations = activeSchema.projectArtifactsRelations as typeof pgSchema.projectArtifactsRelations;
export const projectRoadmaps = activeSchema.projectRoadmaps as typeof pgSchema.projectRoadmaps;
export const projectRoadmapsRelations = activeSchema.projectRoadmapsRelations as typeof pgSchema.projectRoadmapsRelations;

export const agentConfigs = activeSchema.agentConfigs as typeof pgSchema.agentConfigs;
export const agentConfigsRelations = activeSchema.agentConfigsRelations as typeof pgSchema.agentConfigsRelations;

export const validationRuns = activeSchema.validationRuns as typeof pgSchema.validationRuns;
export const validationRunsRelations = activeSchema.validationRunsRelations as typeof pgSchema.validationRunsRelations;
export const validationSteps = activeSchema.validationSteps as typeof pgSchema.validationSteps;
export const validationStepsRelations = activeSchema.validationStepsRelations as typeof pgSchema.validationStepsRelations;
export const validationReviews = activeSchema.validationReviews as typeof pgSchema.validationReviews;
export const validationReviewsRelations = activeSchema.validationReviewsRelations as typeof pgSchema.validationReviewsRelations;
export const validationStepArtifacts = activeSchema.validationStepArtifacts as typeof pgSchema.validationStepArtifacts;
export const validationStepArtifactsRelations =
  activeSchema.validationStepArtifactsRelations as typeof pgSchema.validationStepArtifactsRelations;

export const workspaceEnvVars = activeSchema.workspaceEnvVars as typeof pgSchema.workspaceEnvVars;
export const workspaceEnvVarsRelations = activeSchema.workspaceEnvVarsRelations as typeof pgSchema.workspaceEnvVarsRelations;
