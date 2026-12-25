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

const active = new WeakSet<DatabaseSync>();

/**
 * Runs `work` inside a transaction. The transaction is committed when the
 * callback returns and rolled back when it throws, in which case the error is
 * rethrown unchanged. Nested transactions are rejected.
 */
export function transaction<T>(
  db: DatabaseSync,
  work: (tx: TransactionContext) => T,
  options: TransactionOptions = {},
): T {
  const mode = options.mode ?? "deferred";
  if (active.has(db)) {
    throw new Error("Nested transactions are not supported.");
  }

  db.exec(`BEGIN ${mode.toUpperCase()}`);
  active.add(db);

  let rolledBack = false;
  const context: TransactionContext = {
    mode,
    rollback() {
      rolledBack = true;
    },
  };

  try {
    const result = work(context);
    if (rolledBack) {
      db.exec("ROLLBACK");
    } else {
      db.exec("COMMIT");
    }
    return result;
  } catch (error) {
    try {
      db.exec("ROLLBACK");
    } catch {
      // The transaction was already aborted by SQLite.
    }
    throw error;
  } finally {
    active.delete(db);
  }
}
