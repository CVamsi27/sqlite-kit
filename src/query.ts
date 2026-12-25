import type { DatabaseSync } from "node:sqlite";

/** Values accepted as bound statement parameters. */
export type SqlValue = string | number | bigint | Uint8Array | null;

export interface StatementResult {
  /** Number of rows the statement inserted, updated or deleted. */
  changes: number;
  /** Rowid of the last inserted row. */
  lastInsertRowid: number | bigint;
}

/** Runs a statement that does not return rows. */
export function runStatement(
  db: DatabaseSync,
  sql: string,
  ...params: SqlValue[]
): StatementResult {
  const result = db.prepare(sql).run(...params);
  return { changes: Number(result.changes), lastInsertRowid: result.lastInsertRowid };
}

/** Runs a statement that returns at most one row, or `null` when there is none. */
export function getRow<T>(
  db: DatabaseSync,
  sql: string,
  ...params: SqlValue[]
): T | null {
  const row = db.prepare(sql).get(...params);
  return (row as T | undefined) ?? null;
}

/** Runs a statement that returns rows. */
export function getRows<T>(
  db: DatabaseSync,
  sql: string,
  ...params: SqlValue[]
): T[] {
  return db.prepare(sql).all(...params) as unknown as T[];
}

/** Runs a statement that returns a single scalar value, or `null` when there is none. */
export function runScalar<T>(
  db: DatabaseSync,
  sql: string,
  ...params: SqlValue[]
): T | null {
  const row = db.prepare(sql).get(...params) as Record<string, unknown> | undefined;
  if (!row) return null;
  const values = Object.values(row);
  return (values[0] as T | undefined) ?? null;
}
