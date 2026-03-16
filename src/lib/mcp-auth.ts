import { createHash, randomBytes } from 'node:crypto';
import { and, desc, eq, isNull } from 'drizzle-orm';
import { db } from '@/db';
import { mcpTokens } from '@/db/schema';

const MCP_TOKEN_PREFIX = 'npmcp_';

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function buildRawToken() {
  return `${MCP_TOKEN_PREFIX}${randomBytes(24).toString('base64url')}`;
}

function tokenMetadata(rawToken: string) {
  return {
    tokenPrefix: rawToken.slice(0, 12),
    tokenLast4: rawToken.slice(-4),
    tokenHint: `${rawToken.slice(0, 12)}...${rawToken.slice(-4)}`,
  };
}

export async function issueMcpToken(userId: string) {
  const rawToken = buildRawToken();
  const now = new Date();
  const tokenHash = hashToken(rawToken);
  const { tokenPrefix, tokenLast4, tokenHint } = tokenMetadata(rawToken);

  await db
    .update(mcpTokens)
    .set({ revokedAt: now })
    .where(and(eq(mcpTokens.userId, userId), isNull(mcpTokens.revokedAt)));

  await db.insert(mcpTokens).values({
    userId,
    tokenHash,
    tokenPrefix,
    tokenLast4,
    createdAt: now,
  });

  return {
    token: rawToken,
    tokenHint,
  };
}

export async function revokeMcpTokens(userId: string) {
  await db
    .update(mcpTokens)
    .set({ revokedAt: new Date() })
    .where(and(eq(mcpTokens.userId, userId), isNull(mcpTokens.revokedAt)));
}

export async function getActiveMcpToken(userId: string) {
  const [tokenRow] = await db
    .select({
      id: mcpTokens.id,
      tokenPrefix: mcpTokens.tokenPrefix,
      tokenLast4: mcpTokens.tokenLast4,
      createdAt: mcpTokens.createdAt,
      lastUsedAt: mcpTokens.lastUsedAt,
    })
    .from(mcpTokens)
    .where(and(eq(mcpTokens.userId, userId), isNull(mcpTokens.revokedAt)))
    .orderBy(desc(mcpTokens.createdAt))
    .limit(1);

  if (!tokenRow) return null;

  return {
    ...tokenRow,
    tokenHint: `${tokenRow.tokenPrefix}...${tokenRow.tokenLast4}`,
  };
}

export async function authenticateMcpToken(rawToken: string) {
  const [tokenRow] = await db
    .select({
      id: mcpTokens.id,
      userId: mcpTokens.userId,
    })
    .from(mcpTokens)
    .where(
      and(
        eq(mcpTokens.tokenHash, hashToken(rawToken)),
        isNull(mcpTokens.revokedAt),
      ),
    )
    .limit(1);

  if (!tokenRow) return null;

  await db
    .update(mcpTokens)
    .set({ lastUsedAt: new Date() })
    .where(eq(mcpTokens.id, tokenRow.id));

  return tokenRow.userId;
}
