import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { build } from "esbuild";
import { createClient } from "@libsql/client";

test("database initialization is idempotent and preserves rows", async () => {
  const dir = mkdtempSync(join(process.cwd(), ".tmp-bv-migrations-"));
  const dbPath = join(dir, "test.db");
  const entry = join(dir, "entry.mjs");
  const bundle = join(dir, "bundle.mjs");
  writeFileSync(entry, `
    import { ensureDatabase } from ${JSON.stringify(join(process.cwd(), "server/src/runtime/server.ts"))};
    import { migrations } from ${JSON.stringify(join(process.cwd(), "server/src/migrations.ts"))};
    await ensureDatabase(migrations);
    console.log("ready");
  `);
  await build({ entryPoints: [entry], outfile: bundle, bundle: true, packages: "external", platform: "node", format: "esm", logLevel: "silent" });
  const env = { ...process.env, TURSO_DATABASE_URL: `file:${dbPath}`, TURSO_AUTH_TOKEN: "" };
  const run = () => execFileSync(process.execPath, [bundle], { env, encoding: "utf8" });

  // First initialization, then a second full run in a fresh process.
  assert.match(run(), /ready/);
  assert.match(run(), /ready/);

  // Simulate a partial earlier run: schema + data exist, migration
  // bookkeeping lost, legacy table present again. Re-init must succeed
  // and keep the existing analysis row.
  const c = createClient({ url: `file:${dbPath}` });
  await c.execute({ sql: "INSERT INTO analyses(title,doc_type,language,focus,source_kind,result_json,created_at) VALUES(?,?,?,?,?,?,?)", args: ["keep", "invoice", "ar", "risk", "text", "{}", 1] });
  await c.execute("CREATE TABLE IF NOT EXISTS entries (id INTEGER PRIMARY KEY AUTOINCREMENT, text TEXT NOT NULL, created_at INTEGER NOT NULL)");
  await c.execute("DELETE FROM _bv_migrations");
  assert.match(run(), /ready/);
  const rows = await c.execute("SELECT title, case_id, country FROM analyses");
  assert.equal(rows.rows.length, 1);
  assert.equal(rows.rows[0].title, "keep");
  const mig = await c.execute("SELECT COUNT(*) AS n FROM _bv_migrations");
  assert.equal(Number(mig.rows[0].n), 11);
  c.close();
  rmSync(dir, { recursive: true, force: true });
});
