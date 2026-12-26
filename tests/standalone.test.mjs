import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
test("standalone has no host SDK dependency", () => {
  const pkg = readFileSync("package.json", "utf8");
  assert.equal(pkg.includes("@hatch/space-sdk"), false);
});
test("Syria flag has three red stars", () => {
  const src = readFileSync("client/src/MenuSlider.tsx", "utf8");
  assert.match(src, /\[7\.5, 15, 22\.5\]/);
  assert.match(src, /#ce1126/);
  assert.match(src, /#007a3d/);
});
test("budget cap is ten euros", () => {
  assert.match(readFileSync(".env.example", "utf8"), /AI_MONTHLY_BUDGET_EUR=10/);
  assert.equal(existsSync("api/actions.ts"), true);
});
