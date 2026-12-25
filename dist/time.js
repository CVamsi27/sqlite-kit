/** ISO-8601 timestamp of the current instant, e.g. `2026-01-31T09:15:00.000Z`. */
export function nowIso() {
    return new Date().toISOString();
}
/** ISO-8601 timestamp of a specific date or epoch-millisecond value. */
export function isoOf(value) {
    return (value instanceof Date ? value : new Date(value)).toISOString();
}
//# sourceMappingURL=time.js.map