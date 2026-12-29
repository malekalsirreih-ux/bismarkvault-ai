import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const actions = readFileSync(new URL("../server/src/actions.ts", import.meta.url), "utf8");
const entry = readFileSync(new URL("../server/entries/actions.ts", import.meta.url), "utf8");
const consent = readFileSync(new URL("../client/src/AiConsent.tsx", import.meta.url), "utf8");

// agents-cli style fixed scenarios: every AI action that sends user content
// must carry the explicit consent contract, checked before the provider.
const AI_ACTIONS = [
  "analyzeDocument", "askFollowUp", "askDocumentAssistant", "generateLetter",
  "checkScam", "compareDocuments", "explainLetter", "negotiate",
  "findSubscriptions", "conveneCouncil", "simulateFuture", "clauseXray",
  "checkLink", "analyzeBreach", "generateOpsDraft",
];

function actionBlock(name) {
  const start = actions.indexOf(`  ${name}: defineAction`);
  assert.notEqual(start, -1, `${name} exists`);
  const next = actions.indexOf("\n  ", start + 10);
  // block until the next top-level action definition
  const rest = actions.slice(start + 10);
  const m = rest.match(/\n  [a-zA-Z]+: defineAction/);
  return actions.slice(start, m ? start + 10 + m.index : undefined);
}

test("every user-content AI action requires explicit consent before provider", () => {
  for (const name of AI_ACTIONS) {
    const block = actionBlock(name);
    assert.match(block, /requireAiConsent\(args\.aiConsent\)/, name);
    const consentAt = block.indexOf("requireAiConsent");
    const providerAt = block.indexOf("inference.complete");
    if (providerAt !== -1) assert.ok(consentAt < providerAt, `${name}: consent before provider`);
  }
  // flagship council/simulator share the flagship request contract
  assert.match(actions, /const flagshipRequest = z\.object\(\{[\s\S]*?aiConsent: z\.boolean\(\)\.default\(false\)/);
});

test("consent is checked before human approval is consumed", () => {
  for (const name of ["analyzeDocument", "generateLetter", "negotiate"]) {
    const block = actionBlock(name);
    assert.ok(block.indexOf("requireAiConsent") < block.indexOf("assertAgentAllowed"), name);
  }
});

test("approval is bound to the exact action, not any action of the agent", () => {
  assert.match(actions, /r\.status === "approved" && r\.actionLabel === actionLabel/);
  assert.match(actions, /r\.status === "pending" && r\.actionLabel === actionLabel/);
});

test("emergency stop and disabled agent block with audit entries", () => {
  assert.match(actions, /blocked_emergency_stop/);
  assert.match(actions, /blocked_agent_disabled/);
  assert.match(actions, /agent_action_started/);
  assert.match(actions, /approval_requested/);
  assert.match(actions, /approval_consumed/);
});

test("memory scopes are explicit and vault fails closed", () => {
  assert.match(actions, /AGENT_CONTRACTS/);
  assert.match(actions, /memory: "current_input_only"/);
  assert.match(actions, /memory: "owner_vault"/);
  assert.match(actions, /function canAccessVault\(ctx: Ctx\): boolean \{\s*return ctx\.viewer\?\.isOwner === true;/);
  // public assistant mode never reads a saved vault by id
  assert.match(actions, /args\.analysisId !== null && canAccessVault\(ctx\)/);
  // saving is opt-in in the server contract too
  assert.match(actions, /save: z\.boolean\(\)\.default\(false\)/);
  // session consent is not long-term memory
  assert.match(consent, /sessionStorage/);
  // localStorage carries only cross-tab event timestamps, never consent.
  assert.doesNotMatch(consent, /localStorage\.setItem\(KEY/);
});

test("source quotes are verified verbatim, invented quotes stripped", () => {
  assert.match(actions, /function stripUnverifiedSourceQuotes/);
  assert.match(actions, /stripUnverifiedSourceQuotes\(rawResult, args\.text\)/);
  assert.match(actions, /verifiedAssistantQuote\(modelAnswer\.sourceQuote, sourceText, result\)/);
});

test("specialized agents stay under control center defaults", () => {
  for (const key of ["document", "shield", "letters", "council", "money", "legal", "operations"]) {
    assert.match(actions, new RegExp(`${key}: \\{ enabled: true, requiresApproval: (true|false) \\}`), key);
  }
  assert.match(actions, /letters: \{ enabled: true, requiresApproval: true \}/);
  assert.match(actions, /money: \{ enabled: true, requiresApproval: true \}/);
  assert.match(actions, /legal: \{ enabled: true, requiresApproval: true \}/);
});

test("usage limits and safe errors remain in the entry contract", () => {
  assert.match(entry, /AI_ACTIONS/);
  assert.match(entry, /rateLimit\(`ip:\$\{ip\}:ai:day`/);
  assert.match(entry, /code: "INVALID_REQUEST"/);
  assert.match(entry, /code: "RESPONSE_INVALID"/);
  // threat-weather refresh is a cost trigger: owner only
  assert.match(actionBlock("refreshThreatWeather"), /requireOwner\(ctx\)/);
});

test("consent gate copy exists in six languages", () => {
  for (const lang of ["ar", "en", "de", "es", "fr", "tr"]) {
    assert.match(consent, new RegExp(`\\b${lang}: "`), lang);
  }
});
