import { NextRequest } from 'next/server';
import { getPresignedUploadUrl, generateS3Key } from '@/lib/s3';
import { requireAuth, jsonOk, jsonError, handleApiError } from '@/lib/api-utils';

export async function GET(req: NextRequest) {
  try {
    await requireAuth();

    const { searchParams } = new URL(req.url);
    const fileName = searchParams.get('fileName');
    const mimeType = searchParams.get('mimeType');
    const workspaceId = searchParams.get('workspaceId');
    const projectId = searchParams.get('projectId');

    if (!fileName || !mimeType || !workspaceId || !projectId) {
      return jsonError('fileName, mimeType, workspaceId и projectId обязательны', 400);
    }

    const s3Key = generateS3Key(workspaceId, projectId, fileName);
    const uploadUrl = await getPresignedUploadUrl(s3Key, mimeType);

    return jsonOk({ uploadUrl, s3Key });
  } catch (error) {
    return handleApiError(error);
  }
}
