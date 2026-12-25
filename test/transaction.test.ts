import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";

import { transaction } from "../src/index.ts";

function memory(): DatabaseSync {
  const db = new DatabaseSync(":memory:");
  db.exec("CREATE TABLE items (id INTEGER PRIMARY KEY, name TEXT NOT NULL);");
  return db;
}

test("transaction commits the writes of a successful callback", () => {
  const db = memory();
  const result = transaction(db, () => {
    db.prepare("INSERT INTO items (name) VALUES (?)").run("kept");
    return "done";
  });

  assert.equal(result, "done");
  const rows = db.prepare("SELECT name FROM items").all() as Array<{ name: string }>;
  assert.deepEqual(rows.map((row) => row.name), ["kept"]);
  db.close();
});

test("transaction rolls back and rethrows when the callback throws", () => {
  const db = memory();
  assert.throws(
    () =>
      transaction(db, () => {
        db.prepare("INSERT INTO items (name) VALUES (?)").run("discarded");
        throw new Error("boom");
      }),
    /boom/,
  );

  const rows = db.prepare("SELECT name FROM items").all() as Array<{ name: string }>;
  assert.deepEqual(rows.map((row) => row.name), []);
  db.close();
});

test("transaction rethrows the original error unchanged", () => {
  const db = memory();
  const failure = new TypeError("original failure");
  assert.throws(
    () =>
      transaction(db, () => {
        throw failure;
      }),
    (error: unknown) => error === failure,
  );
  db.close();
});

test("transaction rolls back on request but still returns the callback value", () => {
  const db = memory();
  const result = transaction(db, (tx) => {
    db.prepare("INSERT INTO items (name) VALUES (?)").run("discarded");
    tx.rollback();
    return null;
  });

  assert.equal(result, null);
  const rows = db.prepare("SELECT name FROM items").all() as Array<{ name: string }>;
  assert.deepEqual(rows.map((row) => row.name), []);
  db.close();
});

test("transaction exposes the locking mode it was started with", () => {
  const db = memory();
  const mode = transaction(db, (tx) => tx.mode);
  assert.equal(mode, "deferred");

  const immediate = transaction(db, (tx) => tx.mode, { mode: "immediate" });
  assert.equal(immediate, "immediate");
  db.close();
});

test("transaction rejects a nested transaction", () => {
  const db = memory();
  assert.throws(
    () =>
      transaction(db, () => {
        transaction(db, () => undefined);
      }),
    /Nested transactions are not supported/,
  );
  db.close();
});

test("transaction leaves the database usable after a rollback", () => {
  const db = memory();
  assert.throws(() =>
    transaction(db, () => {
      throw new Error("boom");
    }),
  );
  transaction(db, () => {
    db.prepare("INSERT INTO items (name) VALUES (?)").run("after");
  });
  const rows = db.prepare("SELECT name FROM items").all() as Array<{ name: string }>;
  assert.deepEqual(rows.map((row) => row.name), ["after"]);
  db.close();
});
