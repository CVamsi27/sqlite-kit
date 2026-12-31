import type { DatabaseSync } from "node:sqlite";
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
export declare const MIGRATIONS_TABLE = "__migrations";
export interface MigrationPlan {
    pending: number[];
    applied: number[];
}
/** Inspect just the supplied migrations without creating the ledger or running SQL. */
export declare function planMigrations(db: DatabaseSync, migrations: readonly Migration[]): MigrationPlan;
/**
 * Applies the migrations that have not been applied yet, recording every
 * applied version in the `__migrations` table. Each migration runs inside its
 * own transaction: a failure rolls that migration back and rethrows.
 */
export declare function runMigrations(db: DatabaseSync, migrations: readonly Migration[]): MigrationResult;
//# sourceMappingURL=migrations.d.ts.map