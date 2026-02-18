import { NextRequest } from 'next/server';
import { db } from '@/db';
import { attachments, tasks, projects } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { deleteS3Object, getPresignedDownloadUrl } from '@/lib/s3';
import { requireAuth, requireWorkspaceMember, jsonOk, jsonError, handleApiError } from '@/lib/api-utils';

type Params = { params: Promise<{ projectId: string; taskId: string }> };

export async function GET(_req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { projectId, taskId } = await params;

    const [project] = await db.select().from(projects).where(eq(projects.id, projectId)).limit(1);
    if (!project) return jsonError('Проект не найден', 404);
    await requireWorkspaceMember(project.workspaceId, session.user.id);

    const result = await db
      .select()
      .from(attachments)
      .where(eq(attachments.taskId, taskId));

    const withUrls = await Promise.all(
      result.map(async (att) => ({
        ...att,
        url: await getPresignedDownloadUrl(att.s3Key),
      })),
    );

    return jsonOk(withUrls);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { projectId, taskId } = await params;

    const [project] = await db.select().from(projects).where(eq(projects.id, projectId)).limit(1);
    if (!project) return jsonError('Проект не найден', 404);
    await requireWorkspaceMember(project.workspaceId, session.user.id);

    const [task] = await db
      .select()
      .from(tasks)
      .where(and(eq(tasks.id, taskId), eq(tasks.projectId, projectId)))
      .limit(1);
    if (!task) return jsonError('Задача не найдена', 404);

    const body = await req.json();
    const { s3Key, fileName, fileSize, mimeType } = body;

    if (!s3Key || !fileName || !fileSize || !mimeType) {
      return jsonError('Все поля обязательны', 400);
    }

    const [attachment] = await db
      .insert(attachments)
      .values({
        taskId,
        uploaderId: session.user.id,
        fileName,
        fileSize,
        mimeType,
        s3Key,
      })
      .returning();

    return jsonOk(attachment, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { projectId } = await params;

    const [project] = await db.select().from(projects).where(eq(projects.id, projectId)).limit(1);
    if (!project) return jsonError('Проект не найден', 404);
    await requireWorkspaceMember(project.workspaceId, session.user.id);

    const { searchParams } = new URL(req.url);
    const attachmentId = searchParams.get('attachmentId');
    if (!attachmentId) return jsonError('attachmentId обязателен', 400);

    const [att] = await db
      .select()
      .from(attachments)
      .where(eq(attachments.id, attachmentId))
      .limit(1);

    if (att) {
      await deleteS3Object(att.s3Key);
      await db.delete(attachments).where(eq(attachments.id, attachmentId));
    }

    return jsonOk({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
