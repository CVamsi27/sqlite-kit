import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";

import { MIGRATIONS_TABLE, runMigrations, type Migration } from "../src/index.ts";

function memory(): DatabaseSync {
  return new DatabaseSync(":memory:");
}

const schema: Migration[] = [
  { version: 1, name: "create widgets", sql: "CREATE TABLE widgets (id TEXT PRIMARY KEY, name TEXT NOT NULL);" },
  { version: 2, name: "create widget tags", sql: "CREATE TABLE widget_tags (widget_id TEXT NOT NULL, tag TEXT NOT NULL);" },
];

test("runMigrations applies pending migrations in ascending version order", () => {
  const db = memory();
  const result = runMigrations(db, [schema[1]!, schema[0]!]);

  assert.deepEqual(result.applied, [1, 2]);
  assert.deepEqual(result.skipped, []);
  assert.equal(
    db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'widgets'").get() !== undefined,
    true,
  );
  db.close();
});

test("runMigrations records applied versions and skips them on a second run", () => {
  const db = memory();
  runMigrations(db, schema);
  const second = runMigrations(db, schema);

  assert.deepEqual(second.applied, []);
  assert.deepEqual(second.skipped, [1, 2]);
  const rows = db.prepare(`SELECT version FROM ${MIGRATIONS_TABLE} ORDER BY version`).all() as Array<{ version: number }>;
  assert.deepEqual(rows.map((row) => row.version), [1, 2]);
  db.close();
});

test("runMigrations applies only the migrations that are missing", () => {
  const db = memory();
  runMigrations(db, [schema[0]!]);
  const result = runMigrations(db, schema);

  assert.deepEqual(result.applied, [2]);
  assert.deepEqual(result.skipped, [1]);
  db.close();
});

test("runMigrations rejects duplicate migration versions", () => {
  const db = memory();
  assert.throws(
    () => runMigrations(db, [schema[0]!, { version: 1, sql: "SELECT 1;" }]),
    /Duplicate migration version: 1/,
  );
  db.close();
});

test("runMigrations rejects a non-integer migration version", () => {
  const db = memory();
  assert.throws(
    () => runMigrations(db, [{ version: 1.5, sql: "SELECT 1;" }]),
    /Migration version must be an integer/,
  );
  db.close();
});

test("runMigrations rolls a failed migration back and rethrows", () => {
  const db = memory();
  assert.throws(
    () =>
      runMigrations(db, [
        { version: 1, name: "good", sql: "CREATE TABLE kept (id TEXT PRIMARY KEY);" },
        { version: 2, name: "broken", sql: "CREATE TABLE broken (id TEXT PRIMARY KEY); INSERT INTO missing VALUES (1);" },
      ]),
    /Migration 2 \(broken\) failed/,
  );

  const tables = db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
    .all() as Array<{ name: string }>;
  const names = tables.map((table) => table.name);
  assert.equal(names.includes("kept"), true);
  assert.equal(names.includes("broken"), false);
  assert.equal(names.includes(MIGRATIONS_TABLE), true);

  const applied = db.prepare(`SELECT version FROM ${MIGRATIONS_TABLE}`).all() as Array<{ version: number }>;
  assert.deepEqual(applied.map((row) => row.version), [1]);
  db.close();
});

test("runMigrations is a no-op for an empty migration list", () => {
  const db = memory();
  const result = runMigrations(db, []);
  assert.deepEqual(result.applied, []);
  assert.deepEqual(result.skipped, []);
  db.close();
});

test("planMigrations previews ordered pending versions without writing even a ledger", async () => {
  const { planMigrations } = await import("../src/index.ts");
  const db = memory();
  try {
    db.exec("PRAGMA query_only=ON");
    const reversed = [...schema].reverse();
    assert.deepEqual(planMigrations(db, reversed), { pending: [1, 2], applied: [] });
    assert.equal(db.prepare("SELECT * FROM sqlite_master").all().length, 0);
    assert.deepEqual(reversed.map(m => m.version), [2, 1]);
    db.exec("PRAGMA query_only=OFF");
    runMigrations(db, schema.slice(0, 1));
    db.exec("PRAGMA query_only=ON");
    assert.deepEqual(planMigrations(db, reversed), { pending: [2], applied: [1] });
    assert.throws(() => planMigrations(db, [...schema, ...schema]), /Duplicate/);
  } finally {
    db.close();
  }
});
