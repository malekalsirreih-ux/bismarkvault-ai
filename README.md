# BismarkVault AI

**Powerful AI, under human control.**

BismarkVault AI is a free, non-profit, human-controlled AI platform that helps ordinary people understand contracts, invoices, and official letters before they sign or pay — and keeps every agent action permissioned, auditable, and stoppable.

## ملخص عربي

BismarkVault AI منصة ذكاء اصطناعي مجانية غير ربحية تساعد الناس على فهم العقود والفواتير والرسائل الرسمية قبل التوقيع أو الدفع، وتربط كل نتيجة بمصدرها. فكرتها المركزية هي السيطرة والكبح: لا إجراء مهم دون إذن بشري واضح، صلاحيات محدودة لكل وكيل، سجل تدقيق، وزر إيقاف طارئ.

## Vision: control and braking

AI is racing toward more power. BismarkVault builds the brakes:

- **Human approval** before sensitive actions
- **Least-privilege permissions** per agent
- **Audit log** of every action
- **Emergency stop** that actually stops agents
- **Privacy first** — no sale of user data, no ads inside documents

## What works today

- Document analysis (paste, photo, PDF): risks, deadlines, next steps, source-linked findings with confidence
- Control & Brake Center: agent permissions, approvals, audit log, emergency stop
- BismarkShield: suspicious link/message checks, breach warning signs, local Sentinel checks
- Smart Vault, Money, Legal & Administration, Family spaces with separate access codes
- Business workspace, Operations assistant (drafts only, human-approved sending)
- Developer console: API/MCP/A2A documentation, sandbox keys, usage limits, request log
- Trust Network: company/link/invoice structural checks with explained scores
- Six languages (Arabic, English, German, Spanish, French, Turkish) with full RTL

## Honest limits

- Not a lawyer, bank, or antivirus replacement; explanations support human decisions
- Device apps (Windows/macOS/Android/iOS) are in development; no downloads yet
- Trust scores are structural checks, not external reputation guarantees
- AI results can be wrong; verify source lines before acting

## Run locally (standalone)

```sh
npm install
cp .env.example .env.local # fill values locally; never commit secrets
npm run build
bun server/local.ts       # local preview with /api/actions
```

Production target: Vercel Functions (`api/`) + Turso/libSQL. AI uses an
OpenAI-compatible provider configured only through environment variables,
with a hard monthly budget cap of EUR 10 enforced in the database.
See `DEPLOYMENT-PLAN-AR.md` before any public deployment.

## Contributing & security

See `CONTRIBUTING.md` and `SECURITY.md`. Interface work follows the single
numeric design system in `DESIGN.md`. Never commit real documents, keys, or
personal data; use dummy data in issues and tests.

## Licence

Copyright (C) 2026 Malek Alsirreih.

Licensed under **GNU AGPL-3.0** (owner-approved 26 Dec 2026; see `LICENSE`).

The BismarkVault name, logo, and brand assets are **not** licensed under AGPL-3.0; see `TRADEMARK.md`.
