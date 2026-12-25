import { randomBytes } from "node:crypto";
/**
 * Generates a prefixed identifier such as `mon_9f2c1a4b7d3e0568`.
 * Without a prefix the 16 hex characters are returned on their own.
 */
export function newId(prefix) {
    const suffix = randomBytes(8).toString("hex");
    return prefix ? `${prefix}_${suffix}` : suffix;
}
//# sourceMappingURL=ids.js.map