import test from "node:test";
import assert from "node:assert/strict";

import { isoOf, newId, nowIso } from "../src/index.ts";

test("nowIso returns an ISO-8601 timestamp", () => {
  const value = nowIso();
  assert.match(value, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
  assert.equal(new Date(value).toISOString(), value);
});

test("isoOf converts a date and epoch milliseconds to ISO-8601", () => {
  const date = new Date("2026-01-31T09:15:00.000Z");
  assert.equal(isoOf(date), "2026-01-31T09:15:00.000Z");
  assert.equal(isoOf(date.getTime()), "2026-01-31T09:15:00.000Z");
});

test("newId returns a prefixed identifier with 16 hex characters", () => {
  const id = newId("mon");
  assert.match(id, /^mon_[0-9a-f]{16}$/);
});

test("newId without a prefix returns the bare hex characters", () => {
  assert.match(newId(), /^[0-9a-f]{16}$/);
});

test("newId does not repeat itself", () => {
  const ids = new Set(Array.from({ length: 500 }, () => newId("evt")));
  assert.equal(ids.size, 500);
});
