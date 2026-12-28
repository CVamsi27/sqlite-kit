# @veillelabs/sqlite-kit

Zero-dependency helpers for Node's built-in `node:sqlite`: database lifecycle
and pragmas, a versioned migration runner, transaction helpers, typed statement
helpers and row mapping utilities.

The kit packages the same database plumb‑ing that was duplicated across every
Veille Labs Hono app, so each service can drop its hand-rolled `db.ts` helpers
without adding a native dependency.

---

## Install

The install command below pins a GitHub snapshot with compiled files. It does
not include changes made after that commit. To test the current checkout, run
`npm ci && npm run build && npm pack` here, then install the resulting tarball
in your project.

```bash
npm install https://codeload.github.com/CVamsi27/sqlite-kit/tar.gz/c607dfd663961c11005796a42d05600159dac5b3
```

Requires Node.js >= 22 (for `node:sqlite`). The package ships ESM only
(`"type": "module"`) and exports type declarations. There are no runtime
dependencies.

---

## Quick start

```ts
import {
  boolToInt,
  getRow,
  getRows,
  nowIso,
  openDatabase,
  runMigrations,
  transaction,
  type Migration,
} from "@veillelabs/sqlite-kit";

const MIGRATIONS: Migration[] = [
  {
    version: 1,
    name: "initial schema",
    sql: `
      CREATE TABLE IF NOT EXISTS projects (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        archived INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      );
    `,
  },
];

const db = openDatabase({ path: "data/app.db" });
runMigrations(db, MIGRATIONS);

transaction(db, () => {
  db.prepare(
    "INSERT INTO projects (id, name, archived, created_at) VALUES (?, ?, ?, ?)",
  ).run("p1", "Website", boolToInt(false), nowIso());
});

const project = getRow<{ id: string; name: string }>(
  db,
  "SELECT id, name FROM projects WHERE id = ?",
  "p1",
);
const projects = getRows<{ id: string }>(db, "SELECT id FROM projects");
```

---

## API reference

### Database lifecycle

| Export | Signature | Description |
| --- | --- | --- |
| `openDatabase` | `(options: OpenDatabaseOptions) => DatabaseSync` | Opens `node:sqlite`, applies pragmas and creates missing parent directories. |
| `closeDatabase` | `(db: DatabaseSync) => void` | Closes the database, ignoring an already-closed error. |
| `isMemoryPath` | `(path: string) => boolean` | True for `:memory:` and `file::memory:`/`mode=memory` paths. |
| `MEMORY_PATH` | `":memory:"` | The in-memory database path. |

`OpenDatabaseOptions`:

| Option | Default | Description |
| --- | --- | --- |
| `path` | required | File path or `":memory:"`. |
| `wal` | `true` | Enable `PRAGMA journal_mode = WAL` for file-backed databases. |
| `foreignKeys` | `true` | Enable `PRAGMA foreign_keys = ON`. |
| `busyTimeoutMs` | — | Apply `PRAGMA busy_timeout` when provided. |
| `createDirectory` | `true` | Create the parent directory for file-backed databases. |

### Migrations

| Export | Signature | Description |
| --- | --- | --- |
| `planMigrations` (source checkout) | `(db, migrations: readonly Migration[]) => MigrationPlan` | Lists applied and pending versions without writing to the database. |
| `runMigrations` | `(db, migrations: readonly Migration[]) => MigrationResult` | Applies pending migrations in ascending `version` order. |
| `MIGRATIONS_TABLE` | `"__migrations"` | Table that records applied versions (`version`, `name`, `applied_at`). |

`Migration` is `{ version: number; name?: string; sql: string }`. Versions must
be unique integers. Already-applied versions are skipped, so existing databases
that were created with `CREATE TABLE IF NOT EXISTS` statements work unchanged:
the first run records version 1 (and later) as applied once the tables exist.

`MigrationResult` reports `{ applied: number[]; skipped: number[] }`.

For a read-only preview, call `planMigrations(db, migrations)`. On a fresh
database, supplying versions 2 and 1 returns `{ pending: [1, 2], applied: [] }`.
Only supplied versions appear. The preview rejects duplicate versions and
does not execute or validate SQL. Another process may change the ledger
before `runMigrations` starts.

### Statement helpers

All helpers take the `DatabaseSync` first and positional `SqlValue` parameters
(`string | number | bigint | Uint8Array | null`).

| Export | Signature | Description |
| --- | --- | --- |
| `runStatement` | `(db, sql, ...params) => StatementResult` | Runs INSERT/UPDATE/DELETE and returns `{ changes, lastInsertRowid }`. |
| `getRow<T>` | `(db, sql, ...params) => T \| null` | Returns one row or `null`. |
| `getRows<T>` | `(db, sql, ...params) => T[]` | Returns all rows. |
| `runScalar<T>` | `(db, sql, ...params) => T \| null` | Returns the first column of the first row, or `null`. |

### Transactions

```ts
transaction(db, () => {
  db.prepare("UPDATE accounts SET balance = balance - ? WHERE id = ?").run(100, "a");
  db.prepare("UPDATE accounts SET balance = balance + ? WHERE id = ?").run(100, "b");
});
```

`transaction(db, work, options?)` wraps `work(tx)` in `BEGIN`/`COMMIT` and rolls
back when the callback throws. `options.mode` is `"deferred"` (default),
`"immediate"` or `"exclusive"`. Nested transactions are not supported and throw
— use a single top-level transaction in the caller. `tx.rollback()` marks the
transaction to be rolled back after the callback returns, while still handing
its return value back to the caller.

### Row and value helpers

| Export | Description |
| --- | --- |
| `asString(value, fallback?)` | Reads a string, falling back when it is not a string. |
| `asOptionalString(value)` | Reads a non-empty string or `null` (empty string becomes `null`). |
| `asNumber(value, fallback?)` | Reads a finite number, falling back otherwise. |
| `asOptionalNumber(value)` | Reads a finite number or `null`. |
| `asBoolean(value, fallback?)` | Reads SQLite `0`/`1` as a boolean. |
| `boolToInt(value)` | Converts a boolean to `0` or `1`. |
| `parseJson<T>(raw)` | Parses JSON, throwing on invalid input. |
| `parseJsonSafe<T>(raw, fallback)` | Parses JSON, falling back on missing/invalid input. |
| `newId(prefix?)` | Generates a random hex id (`prefix_…` when a prefix is given). |
| `nowIso()` | Current time as an ISO-8601 string. |
| `isoOf(value)` | ISO-8601 string for a `Date` or epoch milliseconds. |

`SqlRow` is exported as `Record<string, unknown>` for loosely typed rows.

---

## Migrating from a hand-rolled `db.ts`

```ts
// before
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const db = new DatabaseSync(DEFAULT_DB_PATH);
db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
db.exec("CREATE TABLE IF NOT EXISTS ...");

// after
import {
  getRow,
  getRows,
  openDatabase,
  runMigrations,
  transaction,
  type Migration,
} from "@veillelabs/sqlite-kit";

const db = openDatabase({ path: DEFAULT_DB_PATH });
runMigrations(db, MIGRATIONS);
```

Use `getRow`/`getRows` in place of `db.prepare(sql).get(...) as Row | undefined`
and `db.prepare(sql).all() as Row[]`, and `transaction(db, () => …)` in place of
manual `BEGIN`/`COMMIT`/`ROLLBACK` blocks. Existing SQL strings and parameter
ordering are unchanged.

---

## License

MIT © Veille Labs
