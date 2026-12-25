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
export declare function runStatement(db: DatabaseSync, sql: string, ...params: SqlValue[]): StatementResult;
/** Runs a statement that returns at most one row, or `null` when there is none. */
export declare function getRow<T>(db: DatabaseSync, sql: string, ...params: SqlValue[]): T | null;
/** Runs a statement that returns rows. */
export declare function getRows<T>(db: DatabaseSync, sql: string, ...params: SqlValue[]): T[];
/** Runs a statement that returns a single scalar value, or `null` when there is none. */
export declare function runScalar<T>(db: DatabaseSync, sql: string, ...params: SqlValue[]): T | null;
//# sourceMappingURL=query.d.ts.map