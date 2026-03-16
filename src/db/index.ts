import { mkdirSync } from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import { drizzle as drizzleSqlite } from 'drizzle-orm/better-sqlite3';
import { drizzle as drizzlePg } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import {
  getIsSqlite,
  getPostgresDatabaseUrl,
  getSqliteDatabaseFile,
} from './config';
import * as pgSchema from './schema/pg';
import * as sqliteSchema from './schema/sqlite';

export const db = (() => {
  if (getIsSqlite()) {
    const sqliteDatabaseFile = getSqliteDatabaseFile();
    const sqliteDir = path.dirname(sqliteDatabaseFile);
    mkdirSync(sqliteDir, { recursive: true });

    const client = new Database(sqliteDatabaseFile);
    client.exec('PRAGMA foreign_keys = ON;');
    return drizzleSqlite(client, { schema: sqliteSchema });
  }

  const postgresDatabaseUrl = getPostgresDatabaseUrl();
  if (!postgresDatabaseUrl) {
    throw new Error('DATABASE_URL is required when DATABASE_PROVIDER=postgres');
  }

  const client = postgres(postgresDatabaseUrl);
  return drizzlePg(client, { schema: pgSchema });
})() as ReturnType<typeof drizzlePg>;
