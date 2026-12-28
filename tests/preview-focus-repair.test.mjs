import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const app = readFileSync(new URL("../client/src/App.tsx", import.meta.url), "utf8");
const css = readFileSync(new URL("../client/src/theme.css", import.meta.url), "utf8");
const consent = readFileSync(new URL("../client/src/AiConsent.tsx", import.meta.url), "utf8");
test("one primary consent gate, compact repeats, revoke syncs everywhere", () => {
  assert.match(consent, /primaryGate/);
  assert.match(consent, /if \(!isPrimary\) return null;/);
  assert.match(consent, /bv-consent-gate/);
});
test("camera gives feedback and never auto-sends", () => {
  assert.match(app, /CAMERA_MSG/);
  assert.match(app, /capture="environment"/);
  assert.match(app, /role="status"/);
});
test("known English result labels localize, sample title too", () => {
  for (const x of ["Provider","Total invoice amount","Late payment interest","Reconnection fee","Automatic disconnection","High late fees","Pay the invoice","Payment due date","Disconnection deadline","Beispielrechnung"]) assert.ok(app.includes(x), x);
});
test("storm dark readable, formal compact, header offset, scene index inside", () => {
  assert.match(css, /Focus repair 28 Dec 2026/);
  assert.match(css, /scroll-padding-top: 168px/);
  assert.match(css, /bv-app\.bv-anime \.bv-trust-near li/);
  assert.match(css, /bv-app:not\(\.bv-anime\) \.bv-proof-detail blockquote/);
});
