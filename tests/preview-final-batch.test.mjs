import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs";
const css=fs.readFileSync("client/src/theme.css","utf8");
const app=fs.readFileSync("client/src/App.tsx","utf8");
const consent=fs.readFileSync("client/src/AiConsent.tsx","utf8");
test("formal proof light, storm dark consistent",()=>{
 assert.match(css,/not\(\.bv-anime\) \.bv-proof/);
 assert.match(css,/\.bv-app\.bv-anime \{ background: #05070d/);
 assert.match(css,/bv-anime \.bv-topbar/);
});
test("consent colon space and compact repeats",()=>{
 assert.match(consent,/الاصطناعي:  أوافق/);
 assert.match(consent,/if \(!isPrimary\) return null;/);
});
test("labels and shadda and direction",()=>{
 assert.match(app,/aliases: \["المُصدر", "المصدر", "issuer", "source"/);
 assert.match(app,/aliases: \["العميل", "customer"/);
 assert.match(app,/كاشف الاحتيال والتصيّد/);
 assert.match(css,/\.bv-scene-index \{[^}]*direction: ltr/);
 assert.match(css,/\.bv-proof-doc, \.bv-proof-line/);
});
