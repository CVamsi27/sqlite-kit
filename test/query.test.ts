import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";

import {
  asBoolean,
  asNumber,
  asOptionalNumber,
  asOptionalString,
  asString,
  getRow,
  getRows,
  parseJson,
  parseJsonSafe,
  runScalar,
  runStatement,
} from "../src/index.ts";

test("asString returns the value when it is a string and the fallback otherwise", () => {
  assert.equal(asString("hello"), "hello");
  assert.equal(asString(""), "");
  assert.equal(asString(42), "");
  assert.equal(asString(null, "none"), "none");
});

test("asOptionalString collapses missing and empty values to null", () => {
  assert.equal(asOptionalString("value"), "value");
  assert.equal(asOptionalString(""), null);
  assert.equal(asOptionalString(null), null);
  assert.equal(asOptionalString(undefined), null);
  assert.equal(asOptionalString(7), null);
});

test("asNumber falls back for values that are not finite numbers", () => {
  assert.equal(asNumber(12), 12);
  assert.equal(asNumber(0), 0);
  assert.equal(asNumber("12"), 0);
  assert.equal(asNumber(Number.NaN), 0);
  assert.equal(asNumber(null, 5), 5);
  assert.equal(asNumber(Number.POSITIVE_INFINITY, 5), 5);
});

test("asOptionalNumber keeps null for values that are not finite numbers", () => {
  assert.equal(asOptionalNumber(12), 12);
  assert.equal(asOptionalNumber("12"), null);
  assert.equal(asOptionalNumber(null), null);
  assert.equal(asOptionalNumber(Number.NaN), null);
});

test("asBoolean reads SQLite integer booleans", () => {
  assert.equal(asBoolean(1), true);
  assert.equal(asBoolean(0), false);
  assert.equal(asBoolean(true), true);
  assert.equal(asBoolean(false), false);
  assert.equal(asBoolean(null), false);
  assert.equal(asBoolean(null, true), true);
});

test("parseJson returns the parsed payload and throws on invalid JSON", () => {
  assert.deepEqual(parseJson<{ a: number }>('{"a":1}'), { a: 1 });
  assert.throws(() => parseJson("not json"), SyntaxError);
});

test("parseJsonSafe returns the fallback for missing or invalid payloads", () => {
  assert.deepEqual(parseJsonSafe<number[]>("[1,2]", []), [1, 2]);
  assert.deepEqual(parseJsonSafe("not json", []), []);
  assert.deepEqual(parseJsonSafe("", []), []);
  assert.deepEqual(parseJsonSafe(null, []), []);
  assert.deepEqual(parseJsonSafe(undefined, []), []);
});

test("runStatement reports the number of affected rows", () => {
  const db = new DatabaseSync(":memory:");
  db.exec("CREATE TABLE t (id INTEGER PRIMARY KEY, name TEXT);");

  const insert = runStatement(db, "INSERT INTO t (name) VALUES (?)", "a");
  assert.equal(insert.changes, 1);

  const update = runStatement(db, "UPDATE t SET name = ? WHERE id = ?", "b", 1);
  assert.equal(update.changes, 1);

  const missing = runStatement(db, "DELETE FROM t WHERE id = ?", 99);
  assert.equal(missing.changes, 0);
  db.close();
});

test("getRow returns null when the statement matches no row", () => {
  const db = new DatabaseSync(":memory:");
  db.exec("CREATE TABLE t (id INTEGER PRIMARY KEY, name TEXT);");
  db.prepare("INSERT INTO t (name) VALUES (?)").run("a");

  const row = getRow<{ id: number; name: string }>(db, "SELECT * FROM t WHERE id = ?", 1);
  assert.equal(row?.id, 1);
  assert.equal(row?.name, "a");
  assert.equal(getRow(db, "SELECT * FROM t WHERE id = ?", 99), null);
  db.close();
});

test("getRows returns every matching row and an empty array otherwise", () => {
  const db = new DatabaseSync(":memory:");
  db.exec("CREATE TABLE t (id INTEGER PRIMARY KEY, name TEXT);");
  db.prepare("INSERT INTO t (name) VALUES (?)").run("a");
  db.prepare("INSERT INTO t (name) VALUES (?)").run("b");

  const rows = getRows<{ name: string }>(db, "SELECT * FROM t ORDER BY id");
  assert.deepEqual(rows.map((row) => row.name), ["a", "b"]);
  assert.deepEqual(getRows(db, "SELECT * FROM t WHERE id = ?", 99), []);
  db.close();
});

test("runScalar reads the first column of the first row", () => {
  const db = new DatabaseSync(":memory:");
  db.exec("CREATE TABLE t (id INTEGER PRIMARY KEY, name TEXT);");
  db.prepare("INSERT INTO t (name) VALUES (?)").run("a");

  assert.equal(runScalar<number>(db, "SELECT COUNT(*) FROM t"), 1);
  assert.equal(runScalar(db, "SELECT COUNT(*) FROM t WHERE id = ?", 99), 0);
  db.close();
});

test("statement helpers propagate SQLite errors", () => {
  const db = new DatabaseSync(":memory:");
  assert.throws(() => getRows(db, "SELECT * FROM missing_table"), /missing_table/);
  assert.throws(
    () => runStatement(db, "INSERT INTO missing_table (a) VALUES (?)", 1),
    /missing_table/,
  );
  db.close();
});
