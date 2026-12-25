import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

import { closeDatabase, isMemoryPath, openDatabase } from "../src/index.ts";

test("openDatabase creates missing parent directories for file-backed databases", (t) => {
  const root = mkdtempSync(join(tmpdir(), "sqlite-kit-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));

  const dbPath = join(root, "nested", "deep", "app.db");
  const db = openDatabase({ path: dbPath });
  t.after(() => closeDatabase(db));

  assert.equal(db.prepare("SELECT 1 AS ok").get()?.ok, 1);
  assert.equal(isMemoryPath(dbPath), false);
});

test("openDatabase applies WAL and foreign key pragmas to file-backed databases", (t) => {
  const root = mkdtempSync(join(tmpdir(), "sqlite-kit-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));

  const db = openDatabase({ path: join(root, "app.db") });
  t.after(() => closeDatabase(db));

  assert.equal(db.prepare("PRAGMA journal_mode").get()?.journal_mode, "wal");
  assert.equal(db.prepare("PRAGMA foreign_keys").get()?.foreign_keys, 1);
});

test("openDatabase leaves in-memory databases without WAL", (t) => {
  const db = openDatabase({ path: ":memory:" });
  t.after(() => closeDatabase(db));

  assert.equal(db.prepare("PRAGMA journal_mode").get()?.journal_mode, "memory");
  assert.equal(db.prepare("PRAGMA foreign_keys").get()?.foreign_keys, 1);
  assert.equal(isMemoryPath(":memory:"), true);
  assert.equal(isMemoryPath("file::memory:"), true);
});

test("openDatabase applies the busy timeout only when requested", (t) => {
  const withTimeout = openDatabase({ path: ":memory:", busyTimeoutMs: 5000 });
  t.after(() => closeDatabase(withTimeout));
  assert.equal(withTimeout.prepare("PRAGMA busy_timeout").get()?.timeout, 5000);

  const withoutTimeout = openDatabase({ path: ":memory:" });
  t.after(() => closeDatabase(withoutTimeout));
  assert.equal(withoutTimeout.prepare("PRAGMA busy_timeout").get()?.timeout, 0);
});

test("openDatabase rejects a negative busy timeout", () => {
  assert.throws(
    () => openDatabase({ path: ":memory:", busyTimeoutMs: -1 }),
    /busyTimeoutMs must be a non-negative number/,
  );
});

test("closeDatabase is idempotent and swallows close errors", () => {
  const db = openDatabase({ path: ":memory:" });
  closeDatabase(db);
  assert.doesNotThrow(() => closeDatabase(db));
});

test("openDatabase propagates the error raised by an unusable path", () => {
  const db = new DatabaseSync(":memory:");
  db.close();
  assert.throws(() => openDatabase({ path: "" }), /database path is required/);
});
