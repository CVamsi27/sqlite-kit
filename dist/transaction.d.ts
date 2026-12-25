import type { DatabaseSync } from "node:sqlite";
export type TransactionMode = "deferred" | "immediate" | "exclusive";
export interface TransactionOptions {
    /**
     * Locking mode of the transaction. Defaults to `"deferred"`.
     * Use `"immediate"` to take the write lock up front.
     */
    mode?: TransactionMode;
}
export interface TransactionContext {
    /**
     * Rolls the transaction back when the callback returns. The value returned
     * by the callback is still handed back to the caller.
     */
    rollback(): void;
    /** The locking mode the transaction was started with. */
    readonly mode: TransactionMode;
}
/**
 * Runs `work` inside a transaction. The transaction is committed when the
 * callback returns and rolled back when it throws, in which case the error is
 * rethrown unchanged. Nested transactions are rejected.
 */
export declare function transaction<T>(db: DatabaseSync, work: (tx: TransactionContext) => T, options?: TransactionOptions): T;
//# sourceMappingURL=transaction.d.ts.map