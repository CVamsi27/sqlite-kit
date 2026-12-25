/** Runs a statement that does not return rows. */
export function runStatement(db, sql, ...params) {
    const result = db.prepare(sql).run(...params);
    return { changes: Number(result.changes), lastInsertRowid: result.lastInsertRowid };
}
/** Runs a statement that returns at most one row, or `null` when there is none. */
export function getRow(db, sql, ...params) {
    const row = db.prepare(sql).get(...params);
    return row ?? null;
}
/** Runs a statement that returns rows. */
export function getRows(db, sql, ...params) {
    return db.prepare(sql).all(...params);
}
/** Runs a statement that returns a single scalar value, or `null` when there is none. */
export function runScalar(db, sql, ...params) {
    const row = db.prepare(sql).get(...params);
    if (!row)
        return null;
    const values = Object.values(row);
    return values[0] ?? null;
}
//# sourceMappingURL=query.js.map