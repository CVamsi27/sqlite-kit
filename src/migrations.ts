import type { DatabaseSync } from "node:sqlite";

import { nowIso } from "./time.ts";

export interface Migration {
  /** Monotonic version. Migrations run in ascending version order. */
  version: number;
  /** Optional human-readable label recorded alongside the version. */
  name?: string;
  /** SQL applied to the database. */
  sql: string;
}

export interface MigrationResult {
  /** Versions applied by this run, in the order they were applied. */
  applied: number[];
  /** Versions that were already applied and therefore skipped. */
  skipped: number[];
}

/** Table that records the migrations already applied to a database. */
export const MIGRATIONS_TABLE = "__migrations";

function ensureMigrationsTable(db: DatabaseSync): void {
  db.exec(
    `CREATE TABLE IF NOT EXISTS ${MIGRATIONS_TABLE} (
      version INTEGER PRIMARY KEY,
      name TEXT,
      applied_at TEXT NOT NULL
    );`,
  );
}

function appliedVersions(db: DatabaseSync): Set<number> {
  const rows = db
    .prepare(`SELECT version FROM ${MIGRATIONS_TABLE}`)
    .all() as unknown as Array<{ version: number }>;
  return new Set(rows.map((row) => Number(row.version)));
}

function orderedMigrations(migrations: readonly Migration[]): Migration[] {
  const ordered = [...migrations].sort((a, b) => a.version - b.version);
  const seen = new Set<number>();
  for (const migration of ordered) {
    if (!Number.isInteger(migration.version)) {
      throw new Error(`Migration version must be an integer: ${String(migration.version)}`);
    }
    if (seen.has(migration.version)) {
      throw new Error(`Duplicate migration version: ${migration.version}`);
    }
    seen.add(migration.version);
  }

  return ordered;
}

export interface MigrationPlan {
  pending: number[];
  applied: number[];
}

/** Inspect just the supplied migrations without creating the ledger or running SQL. */
export function planMigrations(db: DatabaseSync, migrations: readonly Migration[]): MigrationPlan {
  const ordered = orderedMigrations(migrations);
  const exists = db.prepare(
    "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ? COLLATE NOCASE",
  ).get(MIGRATIONS_TABLE);
  const done = exists ? appliedVersions(db) : new Set<number>();
  const plan: MigrationPlan = { pending: [], applied: [] };
  for (const { version } of ordered) {
    (done.has(version) ? plan.applied : plan.pending).push(version);
  }
  return plan;
}

/**
 * Applies the migrations that have not been applied yet, recording every
 * applied version in the `__migrations` table. Each migration runs inside its
 * own transaction: a failure rolls that migration back and rethrows.
 */
export function runMigrations(
  db: DatabaseSync,
  migrations: readonly Migration[],
): MigrationResult {
  const ordered = orderedMigrations(migrations);
  ensureMigrationsTable(db);
  const done = appliedVersions(db);
  const result: MigrationResult = { applied: [], skipped: [] };

  for (const migration of ordered) {
    if (done.has(migration.version)) {
      result.skipped.push(migration.version);
      continue;
    }

    db.exec("BEGIN");
    try {
      db.exec(migration.sql);
      db.prepare(
        `INSERT INTO ${MIGRATIONS_TABLE} (version, name, applied_at) VALUES (?, ?, ?)`,
      ).run(migration.version, migration.name ?? null, nowIso());
      db.exec("COMMIT");
    } catch (error) {
      try {
        db.exec("ROLLBACK");
      } catch {
        // The transaction was already aborted by SQLite.
      }
      const label = migration.name ? `${migration.version} (${migration.name})` : String(migration.version);
      throw new Error(`Migration ${label} failed: ${(error as Error).message}`, { cause: error });
    }
    result.applied.push(migration.version);
  }

  return result;
}
