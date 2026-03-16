import { config } from 'dotenv';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'drizzle-kit';
import {
  getDrizzleCredentials,
  getDrizzleDialect,
  getDrizzleMigrationsDir,
  getDrizzleSchemaPath,
} from './src/db/config';

config({ path: '.env.local', override: true });

const drizzleCredentials = getDrizzleCredentials();
if (getDrizzleDialect() === 'sqlite') {
  mkdirSync(path.dirname(drizzleCredentials.url), { recursive: true });
}

const drizzleConfig = defineConfig({
  schema: getDrizzleSchemaPath(),
  out: getDrizzleMigrationsDir(),
  dialect: getDrizzleDialect(),
  dbCredentials: drizzleCredentials,
});

export default drizzleConfig;
