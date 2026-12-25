import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
/** Path that opens an in-memory database. */
export const MEMORY_PATH = ":memory:";
/** True when the path opens an in-memory database instead of a file. */
export function isMemoryPath(dbPath) {
    return dbPath === MEMORY_PATH || dbPath.startsWith("file::memory:") || dbPath.includes("mode=memory");
}
/**
 * Opens a `node:sqlite` database and applies the standard pragma set:
 * WAL journaling for file-backed databases, foreign key enforcement and an
 * optional busy timeout.
 */
export function openDatabase(options) {
    const { path: dbPath } = options;
    if (!dbPath)
        throw new Error("A database path is required.");
    const memory = isMemoryPath(dbPath);
    if (!memory && options.createDirectory !== false) {
        mkdirSync(dirname(resolve(dbPath)), { recursive: true });
    }
    const db = new DatabaseSync(dbPath);
    if (options.wal !== false && !memory) {
        db.exec("PRAGMA journal_mode = WAL;");
    }
    if (options.foreignKeys !== false) {
        db.exec("PRAGMA foreign_keys = ON;");
    }
    if (options.busyTimeoutMs !== undefined) {
        const timeout = Math.trunc(options.busyTimeoutMs);
        if (!Number.isFinite(timeout) || timeout < 0) {
            throw new Error("busyTimeoutMs must be a non-negative number of milliseconds.");
        }
        db.exec(`PRAGMA busy_timeout = ${timeout};`);
    }
    return db;
}
/** Closes a database, ignoring the error raised when it is already closed. */
export function closeDatabase(db) {
    try {
        db.close();
    }
    catch {
        // The database was already closed.
    }
}
//# sourceMappingURL=database.js.map