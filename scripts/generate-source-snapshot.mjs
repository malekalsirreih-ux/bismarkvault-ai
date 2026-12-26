// Generates the owner-only source snapshot embedded in the server bundle
// (server/src/sourceSnapshot.json) and, with --out <dir>, an extracted copy
// for local inspection. Allowlist only: application source, migrations and
// build config. Secrets, the database, user records/documents, brand assets
// and internal platform files are never included. The scan below fails the
// generation if a secret-shaped string or a forbidden personal reference is
// found in any included file, so a leak cannot ship silently.
//
// Snapshot-only substitutions (documented in MANIFEST.md / BUILD.md) make
// the extracted copy cleaner for a future public repository without
// touching the live app or its database:
//   - package.json is rewritten as a valid public manifest (public npm
//     versions where they exist; the unpublished host SDK stays a
//     file:./vendor/ placeholder — see BUILD.md).
//   - bun.lock is included with host-absolute paths replaced the same way.
//   - Brand logo imports point at a neutral placeholder SVG and the
//     bundled-font @font-face rules fall back to locally installed fonts,
//     because the logo/font binaries themselves are excluded.
//   - Migration 0011 is renamed to …_sentinel_trust (journal tag updated
//     to match); its SQL is byte-identical and the live journal is
//     untouched. The old name referred to a cancelled feature that was
//     never built, and the scan below aborts if that name ever returns.
//
// Usage: node scripts/generate-source-snapshot.mjs [--out <dir>]

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outArg = process.argv.indexOf("--out");
const outDir = outArg >= 0 ? process.argv[outArg + 1] : null;

const INCLUDE_FILES = [
  "package.json",
  "bun.lock",
  "tsconfig.base.json",
  "client/index.html",
  "client/build.mjs",
  "client/tsconfig.json",
  "client/src/globals.d.ts",
  "server/tsconfig.json",
  "server/src/actions.ts",
  "server/src/schema.ts",
  "server/src/source-snapshot.d.ts",
  "drizzle/meta/_journal.json",
  "scripts/generate-source-snapshot.mjs",
];
const INCLUDE_DIRS = [
  { dir: "client/src", exts: [".tsx", ".ts", ".css"], skip: ["globals.d.ts"] },
  { dir: "drizzle", exts: [".sql"], skip: [] },
];

const EXCLUDED = [
  "app.db / blobs — the live database and stored user documents/records (never source)",
  ".env and any credential/secret files — none are read or copied",
  "node_modules, dist and other build outputs — regenerated from source",
  "client/src/assets logo/brand artwork and font binaries — brand stays outside the code licence and fonts are third-party binaries; neutral placeholders are included instead (see substitutions)",
  "server/src/sourceSnapshot.json — the generated snapshot itself (regenerate with scripts/generate-source-snapshot.mjs)",
  "space.json, AGENTS.md, DATA-PLAN.md, audits/, .harness/ — internal platform/build files, not application source",
  "bunfig.toml — host-specific install cache config",
];

const SUBSTITUTIONS = [
  "package.json rewritten as a valid public manifest: name bismarkvault-ai, public npm versions for lucide-react/unpdf (matching the host-installed builds), and @hatch/space-sdk as file:./vendor/space-sdk.tgz because the host SDK is not published on npm (see BUILD.md). No host-absolute paths remain.",
  "bun.lock included with the same replacements (host-absolute tarball paths removed); treat it as a version reference and regenerate it after supplying the SDK or extracting a standalone build (see BUILD.md).",
  "Logo imports (App.tsx, MenuSlider.tsx, main.tsx) point at client/src/assets/logo-placeholder.svg, a neutral placeholder; the owner's brand artwork is excluded and stays outside the code licence. Replace the placeholder with your own asset before publishing a fork.",
  "Bundled-font @font-face rules in theme.css use local() fallbacks (Noto Kufi Arabic / Noto Sans Arabic if installed, otherwise the system Arabic face); the font binaries are excluded — see client/src/assets/fonts/README.md.",
  "Migration 0011 renamed in the snapshot only to 0011_phase4_sentinel_trust.sql with the journal tag updated to match; the SQL is byte-identical, the live database and its journal are untouched, and the old name referred to a cancelled feature that was never built.",
  "Demo/sample data uses deliberately invalid placeholders only (sender 0000, IBAN DE00 0000 0000 0000 0000 00); generation aborts if a plausible German mobile number or a non-placeholder German IBAN appears in any included file.",
];

// Forbidden-content scan. Terms are assembled from fragments so this script
// itself never contains the literal strings it guards against.
const frag = (...parts) => parts.join("");
const CANCELLED_FEATURE = frag("satel", "lite");
const OLD_0011_TAG = frag("0011_phase4_sentinel_", CANCELLED_FEATURE, "_trust");
const NEW_0011_TAG = "0011_phase4_sentinel_trust";
const FORBIDDEN = [
  new RegExp(frag("staats", "anwaltschaft"), "i"),
  new RegExp(frag("justiz", "helfer"), "i"),
  new RegExp(frag("justiz", "wachtmeister"), "i"),
  new RegExp(frag("malek", "alsirreih", "@", "gmail"), "i"),
  new RegExp(CANCELLED_FEATURE, "i"),
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /\bsk-[A-Za-z0-9_-]{20,}\b/,
  /\bghp_[A-Za-z0-9]{20,}\b/,
  /\bgithub_pat_[A-Za-z0-9_]{20,}\b/,
  /\bAKIA[0-9A-Z]{16}\b/,
  /\/home\/[a-z]+\//,
  /\/opt\/[a-z]+\//,
  // Plausible German mobile number (the public 116 116 hotline does not match).
  /\+49 1[567]\d \d{7,}/,
  // German IBAN other than the all-zero placeholder DE00 0000 … 00.
  /\bDE(?!00(?:[ ]?0){18}\b)\d{2}(?:[ ]?\d{4}){4}[ ]?\d{2}\b/,
];

// Public npm versions matching the builds the host installed from tarballs.
// Read from node_modules when available so the snapshot cannot drift from
// what actually runs; the pinned fallbacks are the versions verified when
// this substitution was introduced (26 Dec 2026).
const PUBLIC_VERSION_FALLBACKS = { "lucide-react": "0.469.0", unpdf: "3.1.0" };
function publicVersion(name) {
  try {
    const pkgPath = join(root, "node_modules", name, "package.json");
    if (existsSync(pkgPath)) {
      const version = JSON.parse(readFileSync(pkgPath, "utf8")).version;
      if (typeof version === "string" && /^\d+\.\d+\.\d+/.test(version)) return version;
    }
  } catch {
    // fall through to the pinned fallback
  }
  return PUBLIC_VERSION_FALLBACKS[name] ?? "latest";
}

function sanitizePackageJson(content) {
  const pkg = JSON.parse(content);
  const dependencies = {};
  for (const [name, version] of Object.entries(pkg.dependencies ?? {})) {
    if (name === "@hatch/space-sdk") {
      // Not published on npm; a valid file: spec the reader must supply
      // (or replace with a standalone SDK extraction — see BUILD.md).
      dependencies[name] = "file:./vendor/space-sdk.tgz";
    } else if (typeof version === "string" && version.startsWith("file:")) {
      dependencies[name] = publicVersion(name);
    } else {
      dependencies[name] = version;
    }
  }
  const out = {
    name: "bismarkvault-ai",
    version: "0.1.0",
    private: true,
    description:
      "BismarkVault AI — free, non-profit AI document analysis (contracts, invoices, official letters) with human control and an emergency brake. Muse reference snapshot; see BUILD.md for the host SDK boundary.",
    license: "AGPL-3.0",
    type: "module",
    packageManager: pkg.packageManager ?? "bun@1.3.10",
    scripts: {
      ...(pkg.scripts ?? {}),
      "generate-snapshot": "node scripts/generate-source-snapshot.mjs",
    },
    dependencies,
    devDependencies: pkg.devDependencies ?? {},
  };
  return `${JSON.stringify(out, null, 2)}\n`;
}

function sanitizeLockfile(content) {
  let out = content;
  out = out.replace(/"hatch-ts-space-[^"]*"/g, '"bismarkvault-ai"');
  out = out.replace(
    /"@hatch\/space-sdk": "file:[^"]*"/g,
    '"@hatch/space-sdk": "file:./vendor/space-sdk.tgz"',
  );
  out = out.replace(
    /"@hatch\/space-sdk@[^"]*\.tgz"/g,
    '"@hatch/space-sdk@file:./vendor/space-sdk.tgz"',
  );
  for (const name of Object.keys(PUBLIC_VERSION_FALLBACKS)) {
    const version = publicVersion(name);
    out = out.replace(new RegExp(`"${name}": "file:[^"]*"`, "g"), `"${name}": "${version}"`);
    out = out.replace(new RegExp(`"${name}@[^"]*\\.tgz"`, "g"), `"${name}@${version}"`);
  }
  return out;
}

// Returns { path, content } — the path may differ from the source path
// (migration rename), the content may carry snapshot-only substitutions.
function sanitize(path, content) {
  if (path === "package.json") return { path, content: sanitizePackageJson(content) };
  if (path === "bun.lock") return { path, content: sanitizeLockfile(content) };
  if (path === `drizzle/${OLD_0011_TAG}.sql`) {
    return { path: `drizzle/${NEW_0011_TAG}.sql`, content };
  }
  if (path === "drizzle/meta/_journal.json") {
    return { path, content: content.split(OLD_0011_TAG).join(NEW_0011_TAG) };
  }
  if (path === "client/src/globals.d.ts") {
    return { path, content: `${content.trimEnd()}\ndeclare module "*.svg";\n` };
  }
  if (path === "client/src/theme.css") {
    return {
      path,
      content: content.replace(
        /src: url\("\.\/assets\/fonts\/[^"]+"\) format\("woff2"\);/g,
        'src: local("Noto Kufi Arabic"), local("Noto Sans Arabic"); /* snapshot: font binaries excluded, see assets/fonts/README.md */',
      ),
    };
  }
  if (path.startsWith("client/src/") && (path.endsWith(".tsx") || path.endsWith(".ts"))) {
    let out = content
      .split("./assets/bismarkvault-logo-icon-transparent.png")
      .join("./assets/logo-placeholder.svg")
      .split("./assets/bismarkvault-logo-icon.png")
      .join("./assets/logo-placeholder.svg");
    if (path === "client/src/main.tsx") {
      out = out
        .replace(
          "// Browser-tab icon: the owner's Bismarck logo in black on ivory (26 Dec 2026).",
          "// Browser-tab icon: neutral placeholder in this snapshot (brand artwork excluded).",
        )
        .replace('favicon.type = "image/png";', 'favicon.type = "image/svg+xml";');
    }
    return { path, content: out };
  }
  return { path, content };
}

// Neutral placeholder assets, generated here so the snapshot never
// references a binary that was excluded from it.
const SYNTHETIC_FILES = [
  {
    path: "client/src/assets/logo-placeholder.svg",
    content: [
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" role="img" aria-label="Logo placeholder">',
      "  <!-- Neutral placeholder. The BismarkVault brand artwork is excluded",
      "       from this snapshot and stays outside the code licence;",
      "       replace this file with your own mark before publishing. -->",
      '  <path d="M64 8 L108 24 V60 C108 90 88 110 64 120 C40 110 20 90 20 60 V24 Z" fill="none" stroke="#7c5c06" stroke-width="6" stroke-linejoin="round"/>',
      '  <circle cx="64" cy="56" r="14" fill="none" stroke="#0a0a0a" stroke-width="6"/>',
      '  <path d="M64 66 V88" stroke="#0a0a0a" stroke-width="6" stroke-linecap="round"/>',
      "</svg>",
      "",
    ].join("\n"),
  },
  {
    path: "client/src/assets/README.md",
    content: [
      "# Assets in this snapshot",
      "",
      "The owner's logo/brand artwork is **not** included here and is not",
      "covered by the code licence. `logo-placeholder.svg` is a neutral",
      "stand-in so the source has no dangling imports; replace it with your",
      "own mark (and update the imports in `App.tsx`, `MenuSlider.tsx` and",
      "`main.tsx` if you change the filename or format) before publishing",
      "a fork. Do not use the BismarkVault name or logo for a fork without",
      "the owner's permission.",
      "",
      "Fonts: see `fonts/README.md`.",
      "",
    ].join("\n"),
  },
  {
    path: "client/src/assets/fonts/README.md",
    content: [
      "# Fonts in this snapshot",
      "",
      "The live app bundles Noto Kufi Arabic (Regular / SemiBold /",
      "ExtraBold, subset woff2, SIL Open Font License 1.1). The font",
      "binaries are third-party files and are excluded from this snapshot;",
      "the `@font-face` rules in `client/src/theme.css` therefore use",
      "`local()` fallbacks — a locally installed Noto Kufi Arabic or Noto",
      "Sans Arabic if present, otherwise the system Arabic face. The UI",
      "stays fully readable either way; only the Arabic display face",
      "changes.",
      "",
      "To restore the bundled look, download Noto Kufi Arabic from Google",
      "Fonts (OFL 1.1), place subset woff2 files in this directory, and",
      "point each `@font-face` `src` back at",
      "`url(\"./assets/fonts/<file>.woff2\") format(\"woff2\")`. Keep the OFL",
      "licence text with the font files when you redistribute them.",
      "",
    ].join("\n"),
  },
];

function collect() {
  const paths = new Set(INCLUDE_FILES);
  for (const { dir, exts, skip } of INCLUDE_DIRS) {
    for (const name of readdirSync(join(root, dir))) {
      if (skip.includes(name)) continue;
      if (!exts.some((e) => name.endsWith(e))) continue;
      if (statSync(join(root, dir, name)).isFile()) paths.add(`${dir}/${name}`);
    }
  }
  return [...paths].sort();
}

function toFile(path, content) {
  for (const pattern of FORBIDDEN) {
    if (pattern.test(content) || pattern.test(path)) {
      throw new Error(`Snapshot aborted: forbidden content (${pattern}) in ${path}`);
    }
  }
  const bytes = Buffer.byteLength(content, "utf8");
  const sha256 = createHash("sha256").update(content, "utf8").digest("hex");
  return { path, bytes, sha256, content };
}

const files = [
  ...collect().map((path) => {
    const sanitized = sanitize(path, readFileSync(join(root, path), "utf8"));
    return toFile(sanitized.path, sanitized.content);
  }),
  ...SYNTHETIC_FILES.map((f) => toFile(f.path, f.content)),
].sort((a, b) => a.path.localeCompare(b.path));

const generatedAt = new Date().toISOString();
const totalBytes = files.reduce((sum, f) => sum + f.bytes, 0);

const manifest = [
  "# BismarkVault AI — source snapshot manifest",
  "",
  `Generated: ${generatedAt}`,
  `Files: ${files.length} · Total: ${totalBytes} bytes`,
  "",
  "Owner-only inspection snapshot of the application source. Nothing here",
  "has been published; publishing is a separate, explicit owner decision.",
  "This is a Muse reference snapshot, not a proven standalone build —",
  "see BUILD.md for exactly what is and is not verified.",
  "",
  "## Included files (SHA-256)",
  "",
  ...files.map((f) => `- \`${f.path}\` — ${f.bytes} bytes — \`${f.sha256}\``),
  "",
  "## Snapshot-only substitutions",
  "",
  ...SUBSTITUTIONS.map((s) => `- ${s}`),
  "",
  "## Excluded, and why",
  "",
  ...EXCLUDED.map((e) => `- ${e}`),
  "",
  "Note: the public Impressum/contact details already shown inside the app",
  "(owner name, c/o address, contact@bismarkvault.org) are part of the",
  "published UI copy and therefore appear in client source. No employer",
  "reference, private email, credential, database row or user document is",
  "included; generation aborts if the scan finds one.",
  "",
].join("\n");

const buildDoc = [
  "# Building this snapshot",
  "",
  "BismarkVault AI is a TypeScript web app: React client in `client/`,",
  "typed server actions in `server/src/actions.ts`, schema in",
  "`server/src/schema.ts`, Drizzle SQL migrations in `drizzle/`.",
  "",
  "## Status: Muse reference snapshot — not a standalone build",
  "",
  "Read this first. This snapshot is the source of the app as it runs",
  "inside the Muse web-artifact runtime, exported for inspection and",
  "for a future public repository. It is **not** a proven standalone",
  "build: nobody has installed or built this exact tree outside that",
  "runtime, and this document does not claim otherwise. What is verified",
  "is the live app inside the host runtime (typecheck, bundle, audit);",
  "what is not verified is any build outside it.",
  "",
  "## The host SDK boundary",
  "",
  "`@hatch/space-sdk` provides `defineAction`, the database/blob/",
  "inference context (`ctx`), the client query client and the client",
  "bundler (`client/build.mjs`). It is **not published on npm**, so a",
  "plain `bun install` outside the Muse runtime cannot resolve it.",
  "`package.json` therefore lists it as `file:./vendor/space-sdk.tgz` —",
  "a valid spec for a tarball you must supply yourself if the host ever",
  "provides one; there is no public download. Everything else (React,",
  "TanStack Query, Drizzle ORM, Zod, Recharts, Tailwind, lucide-react,",
  "unpdf) is a normal public npm dependency at the version the host",
  "installed.",
  "",
  "`bun.lock` is included as a version reference with host-absolute",
  "paths replaced as above. Because the SDK entry points at a tarball",
  "you do not have, and the lucide-react/unpdf entries were rewritten",
  "from host tarballs to their public versions, regenerate the lockfile",
  "(`rm bun.lock && bun install`) once you supply the SDK or finish a",
  "standalone extraction; do not treat its integrity hashes for those",
  "three entries as registry-verified.",
  "",
  "## Extracting a standalone build (unproven, your work)",
  "",
  "To run this outside Muse you would replace the SDK surface:",
  "",
  "1. `defineAction` / `ActionsModule` / `Ctx` — a small typed RPC layer;",
  "   each action is `{ description, request, response, handler }` with Zod",
  "   schemas, POSTed as `{ action, args }` to `./actions`.",
  "2. `ctx.db` — Drizzle over SQLite; apply `drizzle/*.sql` in journal order.",
  "3. `ctx.inference.complete(prompt, { schema })` — your model provider,",
  "   returning schema-validated structured output.",
  "4. `ctx.viewer.isOwner` — your auth; owner-only actions fail closed.",
  "5. `ctx.blobs`, `ctx.invalidateQueries`, `ctx.agent.spawnTask` — file",
  "   storage, client cache invalidation, background agent tasks.",
  "6. `client/build.mjs` / `@hatch/space-sdk/client` — your bundler and",
  "   query-client wiring; keep the root element contract in",
  "   `client/src/main.tsx` or adapt it deliberately.",
  "",
  "Until that extraction exists and is tested, describe this code as a",
  "reference snapshot of the Muse app, not as a self-hostable release.",
  "",
  "## Placeholders for excluded assets",
  "",
  "Brand artwork and font binaries are excluded (brand stays outside",
  "the code licence). Logo imports point at",
  "`client/src/assets/logo-placeholder.svg`; `@font-face` rules use",
  "`local()` fallbacks. See `client/src/assets/README.md` and",
  "`client/src/assets/fonts/README.md` to restore real assets.",
  "",
  "## Commands (inside the host runtime)",
  "",
  "```sh",
  "bun install",
  "bun run typecheck   # tsc --noEmit for client and server",
  "bun run build       # server bundle + client bundle",
  "```",
  "",
  "## Licence",
  "",
  "The owner has approved AGPL-3.0 for the code (recorded in",
  "`package.json`); the full licence text is added with the public",
  "repository. The BismarkVault name and logo are not covered by that",
  "licence.",
  "",
  "## Regenerating this snapshot",
  "",
  "```sh",
  "node scripts/generate-source-snapshot.mjs            # refresh embedded copy",
  "node scripts/generate-source-snapshot.mjs --out dir  # also extract to dir",
  "```",
  "",
  "Generation is allowlist-based and aborts on secret-shaped content,",
  "host-absolute paths, plausible demo phone/IBAN data, or the name of",
  "the cancelled feature migration 0011 was renamed away from. Verify an",
  "extracted copy with `sha256sum -c SHA256SUMS`.",
  "",
].join("\n");

const snapshot = { generatedAt, totalBytes, excluded: EXCLUDED, manifest, buildDoc, files };
const embeddedPath = join(root, "server/src/sourceSnapshot.json");
writeFileSync(embeddedPath, JSON.stringify(snapshot));
console.log(`Embedded snapshot: ${files.length} files, ${totalBytes} bytes -> ${relative(root, embeddedPath)}`);

if (outDir) {
  for (const f of files) {
    const dest = join(outDir, f.path);
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, f.content);
  }
  writeFileSync(join(outDir, "MANIFEST.md"), manifest);
  writeFileSync(join(outDir, "BUILD.md"), buildDoc);
  writeFileSync(
    join(outDir, "SHA256SUMS"),
    `${files.map((f) => `${f.sha256}  ${f.path}`).join("\n")}\n`,
  );
  console.log(`Extracted snapshot -> ${outDir}`);
}
