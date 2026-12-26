# Standalone build

Verified locally on 26 Dec 2026: `npm run typecheck`, `npm run build`, `npm test`, local Bun preview, database migrations, owner login, trust check, and a mock OpenAI-compatible AI call with budget-ledger settlement.

Architecture: Vite/React client, Vercel Functions in `api/`, Drizzle over Turso/libSQL, OpenAI-compatible AI provider via environment variables only. Monthly AI cap is hard-limited to EUR 10 in code and reserved in the database before each call.

Not yet done: no public deployment, no domain/DNS change, no real AI/database credentials, no GitHub push of this standalone tree. Brand logo/fonts remain placeholders outside AGPL.
