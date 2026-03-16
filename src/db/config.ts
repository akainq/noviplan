import path from 'node:path';

export type DatabaseProvider = 'postgres' | 'sqlite';

const DEFAULT_SQLITE_DB_FILE = '.data/neoplanner.dev.sqlite';

function normalizeProvider(value: string | undefined): DatabaseProvider {
  return value === 'sqlite' ? 'sqlite' : 'postgres';
}

export function getDatabaseProvider(): DatabaseProvider {
  return normalizeProvider(process.env.DATABASE_PROVIDER);
}

export function getIsSqlite() {
  return getDatabaseProvider() === 'sqlite';
}

export function getIsPostgres() {
  return getDatabaseProvider() === 'postgres';
}

export function getPostgresDatabaseUrl() {
  return process.env.DATABASE_URL ?? '';
}

export function getSqliteDatabaseFile() {
  return path.resolve(
    process.cwd(),
    process.env.SQLITE_DB_FILE ?? DEFAULT_SQLITE_DB_FILE,
  );
}

export function getDrizzleDialect() {
  return getIsSqlite() ? 'sqlite' : 'postgresql';
}

export function getDrizzleSchemaPath() {
  return getIsSqlite() ? './src/db/schema/sqlite/index.ts' : './src/db/schema/pg/index.ts';
}

export function getDrizzleMigrationsDir() {
  return getIsSqlite() ? './src/db/migrations/sqlite' : './src/db/migrations/postgres';
}

export function getDrizzleCredentials() {
  if (getIsSqlite()) {
    return { url: getSqliteDatabaseFile() };
  }

  const postgresDatabaseUrl = getPostgresDatabaseUrl();
  if (!postgresDatabaseUrl) {
    throw new Error('DATABASE_URL is required when DATABASE_PROVIDER=postgres');
  }

  return { url: postgresDatabaseUrl };
}

export function serializeEstimateValue(value: number | string | null | undefined) {
  if (value == null || value === '') return null;

  const numericValue = typeof value === 'string' ? Number.parseFloat(value) : value;
  if (Number.isNaN(numericValue)) return null;

  return String(numericValue);
}
