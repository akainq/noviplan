import { db } from '@/db';
import { workspaceEnvVars } from '@/db/schema';
import { eq } from 'drizzle-orm';

export const RESERVED_WORKSPACE_ENV_KEYS = new Set([
  'ANTHROPIC_API_KEY',
  'GEMINI_API_KEY',
  'GROQ_API_KEY',
  'AUTH_SECRET',
  'DATABASE_URL',
  'S3_SECRET_KEY',
  'S3_ACCESS_KEY',
  'AUTH_GOOGLE_SECRET',
  'AUTH_GOOGLE_ID',
]);

export async function getWorkspaceEnvMap(workspaceId: string): Promise<Record<string, string>> {
  const rows = await db
    .select({
      key: workspaceEnvVars.key,
      value: workspaceEnvVars.value,
    })
    .from(workspaceEnvVars)
    .where(eq(workspaceEnvVars.workspaceId, workspaceId));

  return rows.reduce<Record<string, string>>((acc, row) => {
    acc[row.key] = row.value;
    return acc;
  }, {});
}

export function maskEnvValue(value: string): string {
  if (!value) return '';
  if (value.length <= 4) return '*'.repeat(value.length);
  return `${value.slice(0, 2)}${'*'.repeat(Math.max(4, value.length - 4))}${value.slice(-2)}`;
}
