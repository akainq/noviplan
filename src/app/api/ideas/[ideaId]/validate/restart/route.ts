import { NextRequest } from 'next/server';
import { db } from '@/db';
import { ideaComments, ideas } from '@/db/schema';
import { eq } from 'drizzle-orm';
import {
  requireAuth,
  requireWorkspaceMember,
  jsonOk,
  jsonError,
  handleApiError,
} from '@/lib/api-utils';
import { validationRestartSchema } from '@/lib/validators';
import { restartPipeline } from '@/lib/validation/pipeline-runner';
import { hasAnyLlmApiKeyConfigured } from '@/lib/agents/provider-selection';

type Params = { params: Promise<{ ideaId: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  try {
    const session = await requireAuth();
    const { ideaId } = await params;

    const [idea] = await db.select().from(ideas).where(eq(ideas.id, ideaId)).limit(1);
    if (!idea) return jsonError('Идея не найдена', 404);
    await requireWorkspaceMember(idea.workspaceId, session.user.id);

    if (!hasAnyLlmApiKeyConfigured()) {
      return jsonError(
        'Не настроен ни один LLM API ключ (ANTHROPIC_API_KEY, GEMINI_API_KEY, REPLICATE_API_TOKEN или GROQ_API_KEY)',
        500,
      );
    }

    const body = await req.json().catch(() => ({}));
    const parsed = validationRestartSchema.safeParse(body);
    if (!parsed.success) return jsonError('Некорректные данные', 400);

    const comment = parsed.data.comment?.trim();
    if (comment) {
      await db.insert(ideaComments).values({
        ideaId,
        authorId: session.user.id,
        authorType: 'human',
        content: `Validation hard restart:\n${comment}`,
      });
    }

    const { runId } = await restartPipeline(ideaId, session.user.id);

    return jsonOk({ runId }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
