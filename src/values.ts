/** A raw SQLite row, as returned by `node:sqlite`. */
export type SqlRow = Record<string, unknown>;

/** Reads a value as a string, falling back to `fallback` when it is not a string. */
export function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

/**
 * Reads a value as a string, or `null` when it is missing or empty.
 * Empty strings collapse to `null`.
 */
export function asOptionalString(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

/** Reads a value as a finite number, falling back to `fallback` when it is not. */
export function asNumber(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

/** Reads a value as a finite number, or `null` when it is missing or not finite. */
export function asOptionalNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

/**
 * Reads a value as a boolean. SQLite stores booleans as `0`/`1` integers, so
 * any non-zero integer is `true`. Non-numeric values use `fallback`.
 */
export function asBoolean(value: unknown, fallback = false): boolean {
  if (typeof value === "number") return value !== 0;
  if (typeof value === "boolean") return value;
  return fallback;
}

/** Converts a boolean to the integer SQLite stores it as (`0` or `1`). */
export function boolToInt(value: boolean): 0 | 1 {
  return value ? 1 : 0;
}

/** Parses JSON, throwing when the payload is not valid JSON. */
export function parseJson<T>(raw: string): T {
  return JSON.parse(raw) as T;
}

/** Parses JSON, returning `fallback` when the payload is missing or invalid. */
export function parseJsonSafe<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== "string" || !raw.trim()) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}
