// Regenerates server/src/migrations.ts from drizzle/*.sql so the Vercel
// Node ESM runtime needs no ?raw imports. Run via `npm run migrations:generate`
// (also invoked by scripts/bundle-api.mjs before bundling).
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const names = readdirSync(join(root, "drizzle"))
  .filter((name) => name.endsWith(".sql"))
  .sort();

const entries = names.map((name) => {
  const sql = readFileSync(join(root, "drizzle", name), "utf8");
  return `  ${JSON.stringify(name)}: ${JSON.stringify(sql)},`;
});

const out = [
  "// Generated from drizzle/*.sql by scripts/generate-migrations.mjs — do not edit.",
  "export const migrations: Record<string, string> = {",
  ...entries,
  "};",
  "",
].join("\n");

writeFileSync(join(root, "server/src/migrations.ts"), out);
console.log(`migrations.ts regenerated from ${names.length} drizzle/*.sql files`);
