import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

function isPersistenceDisabled(): boolean {
  return (
    Boolean(process.env.VITEST) ||
    process.env.NODE_ENV === 'test' ||
    process.env.PERSIST_DATA === 'false'
  );
}

function getStorePath(filename: string): string {
  const dir = resolve(process.env.DATA_DIR ?? join(process.cwd(), 'data'));
  return join(dir, filename);
}

/**
 * Loads persisted JSON state from disk when running outside tests.
 * Falls back to `createInitial()` on first boot or if persistence is disabled.
 */
export function loadJsonStore<T>(filename: string, createInitial: () => T): T {
  if (isPersistenceDisabled()) return createInitial();

  const filePath = getStorePath(filename);
  if (!existsSync(filePath)) {
    const initial = createInitial();
    saveJsonStore(filename, initial);
    return initial;
  }

  try {
    return JSON.parse(readFileSync(filePath, 'utf8')) as T;
  } catch {
    return createInitial();
  }
}

/** Writes JSON state to disk when persistence is active. */
export function saveJsonStore<T>(filename: string, data: T): void {
  if (isPersistenceDisabled()) return;

  const filePath = getStorePath(filename);
  const dir = resolve(process.env.DATA_DIR ?? join(process.cwd(), 'data'));
  mkdirSync(dir, { recursive: true });
  writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}
