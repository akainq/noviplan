import { NextRequest } from 'next/server';
import { db } from '@/db';
import { ideas, projects, columns, projectArtifacts, projectRoadmaps } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { decideIdeaSchema } from '@/lib/validators';
import { requireAuth, requireWorkspaceMember, jsonOk, jsonError, handleApiError } from '@/lib/api-utils';
import { startRoadmapGeneration } from '@/lib/roadmaps';

type Params = { params: Promise<{ ideaId: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { ideaId } = await params;

    const [idea] = await db.select().from(ideas).where(eq(ideas.id, ideaId)).limit(1);
    if (!idea) return jsonError('Идея не найдена', 404);
    await requireWorkspaceMember(idea.workspaceId, session.user.id);

    const body = await req.json();
    const parsed = decideIdeaSchema.safeParse(body);
    if (!parsed.success) return jsonError('Некорректные данные', 400);

    const { decision, decisionNote, projectName, projectPrefix, selectedArtifacts } = parsed.data;

    if ((decision === 'reject' || decision === 'pause') && !decisionNote) {
      return jsonError('Обоснование обязательно для отклонения/паузы', 400);
    }

    if (decision === 'promote') {
      const name = projectName || idea.title;
      const prefix = projectPrefix || 'PRJ';

      const [project] = await db
        .insert(projects)
        .values({
          workspaceId: idea.workspaceId,
          name,
          prefix,
        })
        .returning();

      const defaultColumns: { name: string; color: string; position: number; columnType: 'todo' | 'in_progress' | 'done' }[] = [
        { name: 'К выполнению', color: '#6B7280', position: 0, columnType: 'todo' },
        { name: 'В работе', color: '#3B82F6', position: 1, columnType: 'in_progress' },
        { name: 'Готово', color: '#10B981', position: 2, columnType: 'done' },
      ];

      await db.insert(columns).values(
        defaultColumns.map((col) => ({
          ...col,
          projectId: project.id,
        })),
      );

      if (selectedArtifacts && selectedArtifacts.length > 0) {
        await db.insert(projectArtifacts).values(
          selectedArtifacts.map((a) => ({
            projectId: project.id,
            title: a.title,
            content: a.content,
            artifactType: a.artifactType as 'research' | 'document' | 'analysis' | 'brief' | 'other' | undefined,
            sourceType: a.sourceType as 'idea_artifact' | 'idea_comment' | 'agent_result',
            sourceId: a.sourceId,
            authorType: 'human' as const,
            authorId: session.user.id,
          })),
        );
      }

      await db
        .insert(projectRoadmaps)
        .values({
          projectId: project.id,
          workspaceId: idea.workspaceId,
          sourceIdeaId: idea.id,
          status: 'generating',
        })
        .onConflictDoNothing({ target: projectRoadmaps.projectId });

      const [updated] = await db
        .update(ideas)
        .set({
          status: 'promoted',
          promotedProjectId: project.id,
          decisionNote: decisionNote ?? null,
          updatedAt: new Date(),
        })
        .where(eq(ideas.id, ideaId))
        .returning();

      startRoadmapGeneration({
        projectId: project.id,
        workspaceId: idea.workspaceId,
        ideaId: idea.id,
      });

      return jsonOk({ idea: updated, project });
    }

    const statusMap = { reject: 'rejected', pause: 'paused' } as const;

    const [updated] = await db
      .update(ideas)
      .set({
        status: statusMap[decision as 'reject' | 'pause'],
        decisionNote: decisionNote ?? null,
        updatedAt: new Date(),
      })
      .where(eq(ideas.id, ideaId))
      .returning();

    return jsonOk({ idea: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
