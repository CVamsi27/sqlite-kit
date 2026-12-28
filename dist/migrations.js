import { nowIso } from "./time.js";
/** Table that records the migrations already applied to a database. */
export const MIGRATIONS_TABLE = "__migrations";
function ensureMigrationsTable(db) {
    db.exec(`CREATE TABLE IF NOT EXISTS ${MIGRATIONS_TABLE} (
      version INTEGER PRIMARY KEY,
      name TEXT,
      applied_at TEXT NOT NULL
    );`);
}
function appliedVersions(db) {
    const rows = db
        .prepare(`SELECT version FROM ${MIGRATIONS_TABLE}`)
        .all();
    return new Set(rows.map((row) => Number(row.version)));
}
function orderedMigrations(migrations) {
    const ordered = [...migrations].sort((a, b) => a.version - b.version);
    const seen = new Set();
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
/** Inspect just the supplied migrations without creating the ledger or running SQL. */
export function planMigrations(db, migrations) {
    const ordered = orderedMigrations(migrations);
    const exists = db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ? COLLATE NOCASE").get(MIGRATIONS_TABLE);
    const done = exists ? appliedVersions(db) : new Set();
    const plan = { pending: [], applied: [] };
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
export function runMigrations(db, migrations) {
    const ordered = orderedMigrations(migrations);
    ensureMigrationsTable(db);
    const done = appliedVersions(db);
    const result = { applied: [], skipped: [] };
    for (const migration of ordered) {
        if (done.has(migration.version)) {
            result.skipped.push(migration.version);
            continue;
        }
        db.exec("BEGIN");
        try {
            db.exec(migration.sql);
            db.prepare(`INSERT INTO ${MIGRATIONS_TABLE} (version, name, applied_at) VALUES (?, ?, ?)`).run(migration.version, migration.name ?? null, nowIso());
            db.exec("COMMIT");
        }
        catch (error) {
            try {
                db.exec("ROLLBACK");
            }
            catch {
                // The transaction was already aborted by SQLite.
            }
            const label = migration.name ? `${migration.version} (${migration.name})` : String(migration.version);
            throw new Error(`Migration ${label} failed: ${error.message}`, { cause: error });
        }
        result.applied.push(migration.version);
    }
    return result;
}
//# sourceMappingURL=migrations.js.map