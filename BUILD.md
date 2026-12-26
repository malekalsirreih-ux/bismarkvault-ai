# Building this snapshot

BismarkVault AI is a TypeScript web app: React client in `client/`,
typed server actions in `server/src/actions.ts`, schema in
`server/src/schema.ts`, Drizzle SQL migrations in `drizzle/`.

## Status: Muse reference snapshot — not a standalone build

Read this first. This snapshot is the source of the app as it runs
inside the Muse web-artifact runtime, exported for inspection and
for a future public repository. It is **not** a proven standalone
build: nobody has installed or built this exact tree outside that
runtime, and this document does not claim otherwise. What is verified
is the live app inside the host runtime (typecheck, bundle, audit);
what is not verified is any build outside it.

## The host SDK boundary

`@hatch/space-sdk` provides `defineAction`, the database/blob/
inference context (`ctx`), the client query client and the client
bundler (`client/build.mjs`). It is **not published on npm**, so a
plain `bun install` outside the Muse runtime cannot resolve it.
`package.json` therefore lists it as `file:./vendor/space-sdk.tgz` —
a valid spec for a tarball you must supply yourself if the host ever
provides one; there is no public download. Everything else (React,
TanStack Query, Drizzle ORM, Zod, Recharts, Tailwind, lucide-react,
unpdf) is a normal public npm dependency at the version the host
installed.

`bun.lock` is included as a version reference with host-absolute
paths replaced as above. Because the SDK entry points at a tarball
you do not have, and the lucide-react/unpdf entries were rewritten
from host tarballs to their public versions, regenerate the lockfile
(`rm bun.lock && bun install`) once you supply the SDK or finish a
standalone extraction; do not treat its integrity hashes for those
three entries as registry-verified.

## Extracting a standalone build (unproven, your work)

To run this outside Muse you would replace the SDK surface:

1. `defineAction` / `ActionsModule` / `Ctx` — a small typed RPC layer;
   each action is `{ description, request, response, handler }` with Zod
   schemas, POSTed as `{ action, args }` to `./actions`.
2. `ctx.db` — Drizzle over SQLite; apply `drizzle/*.sql` in journal order.
3. `ctx.inference.complete(prompt, { schema })` — your model provider,
   returning schema-validated structured output.
4. `ctx.viewer.isOwner` — your auth; owner-only actions fail closed.
5. `ctx.blobs`, `ctx.invalidateQueries`, `ctx.agent.spawnTask` — file
   storage, client cache invalidation, background agent tasks.
6. `client/build.mjs` / `@hatch/space-sdk/client` — your bundler and
   query-client wiring; keep the root element contract in
   `client/src/main.tsx` or adapt it deliberately.

Until that extraction exists and is tested, describe this code as a
reference snapshot of the Muse app, not as a self-hostable release.

## Placeholders for excluded assets

Brand artwork and font binaries are excluded (brand stays outside
the code licence). Logo imports point at
`client/src/assets/logo-placeholder.svg`; `@font-face` rules use
`local()` fallbacks. See `client/src/assets/README.md` and
`client/src/assets/fonts/README.md` to restore real assets.

## Commands (inside the host runtime)

```sh
bun install
bun run typecheck   # tsc --noEmit for client and server
bun run build       # server bundle + client bundle
```

## Licence

The owner has approved AGPL-3.0 for the code (recorded in
`package.json`); the full licence text is added with the public
repository. The BismarkVault name and logo are not covered by that
licence.

## Regenerating this snapshot

```sh
node scripts/generate-source-snapshot.mjs            # refresh embedded copy
node scripts/generate-source-snapshot.mjs --out dir  # also extract to dir
```

Generation is allowlist-based and aborts on secret-shaped content,
host-absolute paths, plausible demo phone/IBAN data, or the name of
the cancelled feature migration 0011 was renamed away from. Verify an
extracted copy with `sha256sum -c SHA256SUMS`.
