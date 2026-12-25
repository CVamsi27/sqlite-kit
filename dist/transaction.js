const active = new WeakSet();
/**
 * Runs `work` inside a transaction. The transaction is committed when the
 * callback returns and rolled back when it throws, in which case the error is
 * rethrown unchanged. Nested transactions are rejected.
 */
export function transaction(db, work, options = {}) {
    const mode = options.mode ?? "deferred";
    if (active.has(db)) {
        throw new Error("Nested transactions are not supported.");
    }
    db.exec(`BEGIN ${mode.toUpperCase()}`);
    active.add(db);
    let rolledBack = false;
    const context = {
        mode,
        rollback() {
            rolledBack = true;
        },
    };
    try {
        const result = work(context);
        if (rolledBack) {
            db.exec("ROLLBACK");
        }
        else {
            db.exec("COMMIT");
        }
        return result;
    }
    catch (error) {
        try {
            db.exec("ROLLBACK");
        }
        catch {
            // The transaction was already aborted by SQLite.
        }
        throw error;
    }
    finally {
        active.delete(db);
    }
}
//# sourceMappingURL=transaction.js.map