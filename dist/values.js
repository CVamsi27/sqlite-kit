/** Reads a value as a string, falling back to `fallback` when it is not a string. */
export function asString(value, fallback = "") {
    return typeof value === "string" ? value : fallback;
}
/**
 * Reads a value as a string, or `null` when it is missing or empty.
 * Empty strings collapse to `null`.
 */
export function asOptionalString(value) {
    return typeof value === "string" && value.length > 0 ? value : null;
}
/** Reads a value as a finite number, falling back to `fallback` when it is not. */
export function asNumber(value, fallback = 0) {
    return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}
/** Reads a value as a finite number, or `null` when it is missing or not finite. */
export function asOptionalNumber(value) {
    return typeof value === "number" && Number.isFinite(value) ? value : null;
}
/**
 * Reads a value as a boolean. SQLite stores booleans as `0`/`1` integers, so
 * any non-zero integer is `true`. Non-numeric values use `fallback`.
 */
export function asBoolean(value, fallback = false) {
    if (typeof value === "number")
        return value !== 0;
    if (typeof value === "boolean")
        return value;
    return fallback;
}
/** Converts a boolean to the integer SQLite stores it as (`0` or `1`). */
export function boolToInt(value) {
    return value ? 1 : 0;
}
/** Parses JSON, throwing when the payload is not valid JSON. */
export function parseJson(raw) {
    return JSON.parse(raw);
}
/** Parses JSON, returning `fallback` when the payload is missing or invalid. */
export function parseJsonSafe(raw, fallback) {
    if (typeof raw !== "string" || !raw.trim())
        return fallback;
    try {
        return JSON.parse(raw);
    }
    catch {
        return fallback;
    }
}
//# sourceMappingURL=values.js.map