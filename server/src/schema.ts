import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const cases = sqliteTable("cases", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const analyses = sqliteTable("analyses", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  caseId: integer("case_id"),
  title: text("title").notNull(),
  docType: text("doc_type", { enum: ["auto", "contract", "invoice", "letter", "other"] }).notNull(),
  language: text("language", { enum: ["ar", "en", "de", "es", "fr", "tr"] }).notNull(),
  country: text("country", { enum: ["de", "gulf", "eu", "us", "uk"] }).notNull().default("de"),
  focus: text("focus", { enum: ["full", "financial", "legal", "actions"] }).notNull(),
  sourceKind: text("source_kind", { enum: ["text", "image", "pdf"] }).notNull(),
  sourceText: text("source_text"),
  resultJson: text("result_json").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const followups = sqliteTable("followups", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  analysisId: integer("analysis_id").notNull(),
  question: text("question").notNull(),
  answer: text("answer").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const deadlines = sqliteTable("deadlines", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  analysisId: integer("analysis_id"),
  title: text("title").notNull(),
  dueDate: text("due_date").notNull(),
  note: text("note"),
  status: text("status", { enum: ["open", "done", "snoozed"] })
    .notNull()
    .default("open"),
  snoozedUntil: text("snoozed_until"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const letters = sqliteTable("letters", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  analysisId: integer("analysis_id").notNull(),
  kind: text("kind", {
    enum: ["kuendigung", "widerspruch", "fristverlaengerung", "anfrage", "verhandlung"],
  }).notNull(),
  subject: text("subject").notNull(),
  body: text("body").notNull(),
  explanation: text("explanation").notNull(),
  checklistJson: text("checklist_json").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const feedback = sqliteTable("feedback", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  analysisId: integer("analysis_id"),
  rating: integer("rating").notNull(),
  comment: text("comment").notNull().default(""),
  language: text("language", { enum: ["ar", "en", "de", "es", "fr", "tr"] }).notNull().default("ar"),
  country: text("country", { enum: ["de", "gulf", "eu", "us", "uk"] }).notNull().default("de"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const devWaitlist = sqliteTable("dev_waitlist", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull().default(""),
  email: text("email").notNull().unique(),
  interest: text("interest", { enum: ["api", "mcp", "a2a", "other"] }).notNull().default("api"),
  useCase: text("use_case").notNull().default(""),
  language: text("language", { enum: ["ar", "en", "de", "es", "fr", "tr"] }).notNull().default("ar"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const weatherCache = sqliteTable("weather_cache", {
  cacheKey: text("cache_key").primaryKey(),
  payloadJson: text("payload_json").notNull(),
  fetchedAt: integer("fetched_at", { mode: "timestamp_ms" }).notNull(),
});

// Phase 1 (26 Dec 2026): Control & Brake Center — agent permissions,
// emergency stop state, human approvals, and the audit log. Settings and
// history persist here so the brake survives reloads and devices.
export const agentPermissions = sqliteTable("agent_permissions", {
  agentKey: text("agent_key").primaryKey(),
  enabled: integer("enabled").notNull().default(1),
  requiresApproval: integer("requires_approval").notNull().default(0),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const controlState = sqliteTable("control_state", {
  id: integer("id").primaryKey(),
  emergencyStop: integer("emergency_stop").notNull().default(0),
  stoppedAt: integer("stopped_at", { mode: "timestamp_ms" }),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const approvalRequests = sqliteTable("approval_requests", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  agentKey: text("agent_key").notNull(),
  actionLabel: text("action_label").notNull().default(""),
  status: text("status", { enum: ["pending", "approved", "rejected", "consumed"] })
    .notNull()
    .default("pending"),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
  decidedAt: integer("decided_at", { mode: "timestamp_ms" }),
});

export const auditLog = sqliteTable("audit_log", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  eventType: text("event_type").notNull(),
  agentKey: text("agent_key"),
  detail: text("detail").notNull().default(""),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

// Phase 2 (26 Dec 2026): Money, Legal & Administration, Family spaces.
// All owner-private; family contents additionally sit behind a per-member
// access code (salted hash only) and stay out of the family overview unless
// the member explicitly consents to sharing a summary.
export const moneyItems = sqliteTable("money_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  kind: text("kind", { enum: ["invoice", "subscription", "debt", "income", "expense"] }).notNull(),
  title: text("title").notNull(),
  counterparty: text("counterparty").notNull().default(""),
  amountCents: integer("amount_cents").notNull(),
  currency: text("currency").notNull().default("EUR"),
  dueDate: text("due_date"),
  cadence: text("cadence", { enum: ["once", "weekly", "monthly", "yearly"] }).notNull().default("once"),
  status: text("status", { enum: ["open", "paid", "paused"] }).notNull().default("open"),
  category: text("category").notNull().default(""),
  note: text("note").notNull().default(""),
  analysisId: integer("analysis_id"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const budgetSettings = sqliteTable("budget_settings", {
  id: integer("id").primaryKey(),
  monthlyIncomeCents: integer("monthly_income_cents").notNull().default(0),
  monthlyLimitCents: integer("monthly_limit_cents").notNull().default(0),
  currency: text("currency").notNull().default("EUR"),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const legalCases = sqliteTable("legal_cases", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  sender: text("sender").notNull().default(""),
  reference: text("reference").notNull().default(""),
  receivedDate: text("received_date"),
  deadlineDate: text("deadline_date"),
  stage: text("stage", { enum: ["received", "reviewing", "objection", "waiting", "done"] }).notNull().default("received"),
  nextStep: text("next_step").notNull().default(""),
  note: text("note").notNull().default(""),
  analysisId: integer("analysis_id"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const legalSteps = sqliteTable("legal_steps", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  caseId: integer("case_id").notNull(),
  title: text("title").notNull(),
  dueDate: text("due_date"),
  done: integer("done").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const familyMembers = sqliteTable("family_members", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  displayName: text("display_name").notNull(),
  relation: text("relation").notNull().default(""),
  codeSalt: text("code_salt").notNull(),
  codeHash: text("code_hash").notNull(),
  shareSummary: integer("share_summary").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const familyItems = sqliteTable("family_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  memberId: integer("member_id").notNull(),
  kind: text("kind", { enum: ["document", "appointment", "note"] }).notNull(),
  title: text("title").notNull(),
  itemDate: text("item_date"),
  detail: text("detail").notNull().default(""),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

// Phase 3 (26 Dec 2026): Business, Operations assistant, Developer console.
// All owner-private; no default/sample rows. Developer keys are test/sandbox
// keys stored only as salted hashes; the full key is shown once at creation.
export const businessProfile = sqliteTable("business_profile", {
  id: integer("id").primaryKey(),
  name: text("name").notNull().default(""),
  sector: text("sector").notNull().default(""),
  currency: text("currency").notNull().default("EUR"),
  note: text("note").notNull().default(""),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const businessItems = sqliteTable("business_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  kind: text("kind", { enum: ["contract", "invoice_out", "invoice_in", "employee", "risk", "compliance"] }).notNull(),
  title: text("title").notNull(),
  counterparty: text("counterparty").notNull().default(""),
  amountCents: integer("amount_cents").notNull().default(0),
  currency: text("currency").notNull().default("EUR"),
  dueDate: text("due_date"),
  status: text("status", { enum: ["open", "done", "watch"] }).notNull().default("open"),
  severity: text("severity", { enum: ["low", "medium", "high"] }).notNull().default("medium"),
  role: text("role", { enum: ["owner", "admin", "staff", "viewer", "none"] }).notNull().default("none"),
  note: text("note").notNull().default(""),
  analysisId: integer("analysis_id"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const opsTasks = sqliteTable("ops_tasks", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  client: text("client").notNull().default(""),
  dueDate: text("due_date"),
  priority: text("priority", { enum: ["now", "soon", "later"] }).notNull().default("soon"),
  status: text("status", { enum: ["open", "done"] }).notNull().default("open"),
  note: text("note").notNull().default(""),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

export const opsDrafts = sqliteTable("ops_drafts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  client: text("client").notNull().default(""),
  channel: text("channel", { enum: ["email", "message"] }).notNull().default("email"),
  subject: text("subject").notNull().default(""),
  body: text("body").notNull(),
  status: text("status", { enum: ["draft", "approved", "sent", "discarded"] }).notNull().default("draft"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
  decidedAt: integer("decided_at", { mode: "timestamp_ms" }),
});

export const devApiKeys = sqliteTable("dev_api_keys", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  label: text("label").notNull(),
  prefix: text("prefix").notNull().unique(),
  keySalt: text("key_salt").notNull(),
  keyHash: text("key_hash").notNull(),
  scopes: text("scopes").notNull().default("analyze"),
  rateLimitPerDay: integer("rate_limit_per_day").notNull().default(100),
  status: text("status", { enum: ["active", "revoked"] }).notNull().default("active"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
  lastUsedAt: integer("last_used_at", { mode: "timestamp_ms" }),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }),
});

export const devRequests = sqliteTable("dev_requests", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  keyId: integer("key_id"),
  endpoint: text("endpoint").notNull(),
  statusCode: integer("status_code").notNull(),
  mode: text("mode", { enum: ["sandbox"] }).notNull().default("sandbox"),
  detail: text("detail").notNull().default(""),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});

// Phase 4 (26 Dec 2026): Sentinel and trust network.
// Sentinel scans run locally in the browser; only an owner-chosen summary is
// stored. Trust reports store a hash
// and a masked indicator, never a name or personal data.
export const sentinelChecks = sqliteTable("sentinel_checks", {
  checkKey: text("check_key").primaryKey(),
  done: integer("done").notNull().default(0),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});
export const sentinelScans = sqliteTable("sentinel_scans", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  kind: text("kind", { enum: ["url", "file"] }).notNull(),
  label: text("label").notNull(),
  verdict: text("verdict", { enum: ["safe", "caution", "danger"] }).notNull(),
  score: integer("score").notNull(),
  signalsJson: text("signals_json").notNull().default("[]"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});
export const trustChecks = sqliteTable("trust_checks", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  kind: text("kind", { enum: ["company", "link", "invoice"] }).notNull(),
  label: text("label").notNull(),
  score: integer("score").notNull(),
  verdict: text("verdict", { enum: ["trusted_signals", "mixed", "risky"] }).notNull(),
  signalsJson: text("signals_json").notNull().default("[]"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});
export const trustReports = sqliteTable("trust_reports", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  kind: text("kind", { enum: ["domain", "company", "iban", "phone", "email"] }).notNull(),
  indicatorHash: text("indicator_hash").notNull(),
  masked: text("masked").notNull(),
  category: text("category", { enum: ["phishing", "fake_invoice", "impersonation", "non_delivery", "other"] }).notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().$defaultFn(() => new Date()),
});
