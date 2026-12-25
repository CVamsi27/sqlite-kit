/** A raw SQLite row, as returned by `node:sqlite`. */
export type SqlRow = Record<string, unknown>;
/** Reads a value as a string, falling back to `fallback` when it is not a string. */
export declare function asString(value: unknown, fallback?: string): string;
/**
 * Reads a value as a string, or `null` when it is missing or empty.
 * Empty strings collapse to `null`.
 */
export declare function asOptionalString(value: unknown): string | null;
/** Reads a value as a finite number, falling back to `fallback` when it is not. */
export declare function asNumber(value: unknown, fallback?: number): number;
/** Reads a value as a finite number, or `null` when it is missing or not finite. */
export declare function asOptionalNumber(value: unknown): number | null;
/**
 * Reads a value as a boolean. SQLite stores booleans as `0`/`1` integers, so
 * any non-zero integer is `true`. Non-numeric values use `fallback`.
 */
export declare function asBoolean(value: unknown, fallback?: boolean): boolean;
/** Converts a boolean to the integer SQLite stores it as (`0` or `1`). */
export declare function boolToInt(value: boolean): 0 | 1;
/** Parses JSON, throwing when the payload is not valid JSON. */
export declare function parseJson<T>(raw: string): T;
/** Parses JSON, returning `fallback` when the payload is missing or invalid. */
export declare function parseJsonSafe<T>(raw: unknown, fallback: T): T;
//# sourceMappingURL=values.d.ts.map