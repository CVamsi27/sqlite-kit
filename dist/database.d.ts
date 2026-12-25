import { DatabaseSync } from "node:sqlite";
/** Path that opens an in-memory database. */
export declare const MEMORY_PATH = ":memory:";
export interface OpenDatabaseOptions {
    /** File path of the database, or `":memory:"` for an in-memory database. */
    path: string;
    /**
     * Enable WAL journaling for file-backed databases. Defaults to `true`.
     * In-memory databases never use WAL.
     */
    wal?: boolean;
    /** Enforce foreign key constraints. Defaults to `true`. */
    foreignKeys?: boolean;
    /** Busy timeout in milliseconds. No pragma is applied when omitted. */
    busyTimeoutMs?: number;
    /** Create missing parent directories. Defaults to `true`. */
    createDirectory?: boolean;
}
/** True when the path opens an in-memory database instead of a file. */
export declare function isMemoryPath(dbPath: string): boolean;
/**
 * Opens a `node:sqlite` database and applies the standard pragma set:
 * WAL journaling for file-backed databases, foreign key enforcement and an
 * optional busy timeout.
 */
export declare function openDatabase(options: OpenDatabaseOptions): DatabaseSync;
/** Closes a database, ignoring the error raised when it is already closed. */
export declare function closeDatabase(db: DatabaseSync): void;
//# sourceMappingURL=database.d.ts.map