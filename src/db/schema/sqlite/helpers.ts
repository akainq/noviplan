import { randomUUID } from 'node:crypto';
import { integer, text } from 'drizzle-orm/sqlite-core';

export function sqliteUuid(name: string) {
  return text(name).$defaultFn(() => randomUUID());
}

export function sqliteTimestamp(name: string) {
  return integer(name, { mode: 'timestamp_ms' }).$defaultFn(() => new Date());
}

export function sqliteDate(name: string) {
  return text(name);
}

export function sqliteBoolean(name: string) {
  return integer(name, { mode: 'boolean' });
}
