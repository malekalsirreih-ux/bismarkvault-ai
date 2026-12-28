# Standalone build

Verified locally on 26 Dec 2026: `npm run typecheck`, `npm run build`, `npm test`, local Bun preview, database migrations, owner login, trust check, and a mock OpenAI-compatible AI call with budget-ledger settlement.

Architecture: Vite/React client, Vercel Functions in `api/`, Drizzle over Turso/libSQL, OpenAI-compatible AI provider via environment variables only. Monthly AI cap is hard-limited to EUR 10 in code and reserved in the database before each call.

Not yet done: no public deployment, no domain/DNS change, no real AI/database credentials, no GitHub push of this standalone tree. Brand logo/fonts remain placeholders outside AGPL.

## Build warnings (27 Dec 2026)

- Deprecated/vulnerable deps removed: `recharts` 2.x was unused in code and
  was deleted with its tree (lodash, d3, victory-vendor, prop-types, ...);
  `@libsql/client` 0.15.15 -> 0.18.0 drops `node-fetch`/`fetch-blob`/
  `node-domexception`. `package-lock.json` now contains zero `deprecated`
  entries. `npm audit` could not run in the agent sandbox (registry policy
  403 on the audit endpoint), so the Preview build log is the audit check.
- `npm warn Unknown env config "cache-dir"`: Vercel's functions builder
  spawns its own internal `npm install` for `api/` dependencies during the
  Build phase with `npm_config_cache_dir` set in its environment; npm 11
  does not recognise that config name and warns. The first Install phase is
  already clean because `installCommand` unsets the variable. `build.env`
  in `vercel.json` now also sets it empty (npm ignores empty env config,
  verified locally with npm 11.21.3). If the warning still appears in the
  functions-install step, it is set by Vercel's builder itself, after and
  outside repository control; it does not affect the deployment, and
  suppressing it via `.npmrc loglevel=error` was rejected because that
  would also hide real warnings.

## Light SSG (28 Dec 2026)

`scripts/prerender.mjs` runs after `vite build`: it injects the homepage
text (all six languages, read from `client/src/App.tsx`) into the initial
HTML root — React replaces it on mount, analysis/vault stay interactive —
and writes static legal pages `dist/impressum.html`, `dist/datenschutz.html`,
`dist/agb.html` (German authoritative first, copy from
`client/src/legal-texts.ts`, unchanged Impressum address) plus a sitemap of
final direct URLs only (`/`, `/impressum`, `/datenschutz`, `/agb`).
`vercel.json` uses `cleanUrls` and excludes the legal paths from the SPA
rewrite; footer legal entries are real links. No Next.js, no design change.
