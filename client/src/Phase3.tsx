import { useMemo, useState } from "react";
import { spacePercents } from "./display-text";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle, Briefcase, CalendarClock, Check, Copy, Download, FileText,
  Gauge, KeyRound, ListChecks, Mail, Play, Plus, ShieldCheck, Sparkles,
  Trash2, Users,
} from "lucide-react";
import { actionFields } from "./runtime-client";
import type { Actions } from "../../server/src/actions";
import { api, type ApiResponse } from "./api";
import { AiConsentGate, hasAiConsent, useAiConsent } from "./AiConsent";
import type { BvView } from "./MenuSlider";

const FIELDS = actionFields<typeof Actions>();

export type Lang = "ar" | "en" | "de" | "es" | "fr" | "tr";
type BizData = ApiResponse<typeof api, "getBusiness">;
type BizItem = BizData["items"][number];
type OpsData = ApiResponse<typeof api, "getOps">;
type OpsTask = OpsData["tasks"][number];
type OpsDraft = OpsData["drafts"][number];
type DevData = ApiResponse<typeof api, "getDevConsole">;

const LOCALE: Record<Lang, string> = {
  ar: "ar-EG-u-nu-latn", en: "en-GB", de: "de-DE", es: "es-ES", fr: "fr-FR", tr: "tr-TR",
};
function fmtMoney(cents: number, currency: string, lang: Lang): string {
  try {
    const text = new Intl.NumberFormat(currency === "EUR" ? "de-DE" : LOCALE[lang], { style: "currency", currency, minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(cents / 100);
    return currency === "EUR" ? text.replace(/\u00a0/g, " ") : text;
  } catch {
    return `${(cents / 100).toFixed(2)} ${currency}`;
  }
}
function fmtDate(iso: string | null, _lang: Lang): string {
  if (!iso) return "—";
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
}
function daysUntil(iso: string | null): number | null {
  if (!iso) return null;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const due = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(due.getTime())) return null;
  return Math.round((due.getTime() - today.getTime()) / 86400000);
}
function parseAmountInput(v: string): number | null {
  const cleaned = v.trim().replace(/\s/g, "").replace(",", ".");
  if (!cleaned) return 0;
  const n = Number(cleaned);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 100);
}
async function copyText(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}
function downloadFile(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}

const ar = {
  ownerOnly: "هذه الوحدة خاصة بمالك المشروع فقط. لا تُعرض أي بيانات لغير المالك.",
  loading: "جارٍ التحميل…",
  error: "حدث خطأ. حاول مرة أخرى.",
  sensitiveNote: "إجراء حساس يحكمه مركز السيطرة والكبح: قد تحتاج موافقة بشرية هناك أولًا، ثم أعد المحاولة هنا.",
  openControl: "افتح مركز السيطرة والكبح",
  add: "إضافة", save: "حفظ", cancel: "إلغاء", deleteBtn: "حذف", confirmDelete: "تأكيد الحذف النهائي؟",
  title: "العنوان", dueDate: "التاريخ / المهلة", note: "ملاحظة", amount: "المبلغ", currency: "العملة",
  copy: "نسخ", copied: "نُسخ", all: "الكل",
  dueIn: (d: number) => d < 0 ? `متأخر ${-d} يوم` : d === 0 ? "اليوم" : `بعد ${d} يوم`,
  // Business
  bizTitle: "BismarkVault للأعمال",
  bizSub: "مساحة شركة صغيرة: عقود وفواتير صادرة وواردة وموظفون بأدوار وصلاحيات ومخاطر ومهل امتثال، وتقارير قابلة للتصدير. تنظيم من سجلاتك أنت — ليس محاسبة رسمية ولا إقرارًا ضريبيًا ولا استشارة قانونية، ولا توجد بيانات افتراضية.",
  profileTitle: "ملف الشركة", companyName: "اسم الشركة", sector: "القطاع / النشاط", mainCurrency: "العملة الرئيسية",
  profileSaved: "حُفظ ملف الشركة.",
  receivables: "مستحقات مفتوحة (فواتير صادرة)", payables: "التزامات مفتوحة (فواتير واردة)",
  contractsSoon: "عقود تنتهي خلال 90 يومًا", highRisks: "مخاطر عالية مفتوحة",
  complianceSoon: "مهل امتثال خلال 30 يومًا", employeesCount: "الموظفون",
  addBiz: "إضافة سجل أعمال", kind: "النوع", counterparty: "الطرف الآخر / الشركة",
  kinds: { contract: "عقد", invoice_out: "فاتورة صادرة", invoice_in: "فاتورة واردة", employee: "موظف", risk: "خطر", compliance: "امتثال / مهلة رسمية" } as Record<string, string>,
  statuses: { open: "مفتوح", done: "منتهٍ / مدفوع", watch: "تحت المراقبة" } as Record<string, string>,
  severities: { low: "منخفضة", medium: "متوسطة", high: "عالية" } as Record<string, string>,
  severity: "الخطورة", role: "الدور والصلاحية",
  roles: { owner: "مالك", admin: "مدير", staff: "موظف", viewer: "مشاهد", none: "—" } as Record<string, string>,
  bizEmpty: "لا سجلات بعد. أضف أول عقد أو فاتورة أو موظف — تبدأ فارغة تمامًا، بلا بيانات افتراضية.",
  markDone: "إغلاق / مدفوع", markWatch: "مراقبة", reopen: "إعادة فتح",
  closeInvoiceNote: "إغلاق فاتورة إجراء حساس يحتاج موافقة مركز السيطرة افتراضيًا.",
  rolesTitle: "الأدوار والصلاحيات",
  rolesNote: "الأدوار سجل تنظيمي لصلاحيات فريقك. بصدق: الوصول الفعلي اليوم للمالك فقط، ولا توجد حسابات فريق بعد — تُفعَّل الصلاحيات فعليًا عند إطلاق حسابات متعددة المستخدمين.",
  roleRows: [
    ["مالك", "كل شيء: السجلات والتقارير والصلاحيات والإيقاف الطارئ"],
    ["مدير", "السجلات والمهام والمسودات، دون حذف نهائي أو تصدير"],
    ["موظف", "مهامه ومسوداته فقط، دون مال أو تقارير"],
    ["مشاهد", "قراءة فقط، دون تعديل أو إرسال"],
  ] as [string, string][],
  exportTitle: "تقرير قابل للتصدير",
  exportNote: "التصدير إجراء حساس يحتاج موافقة مركز السيطرة افتراضيًا. التقرير من سجلاتك فقط، وليس محاسبة أو إقرارًا ضريبيًا.",
  exportJson: "تصدير JSON", exportCsv: "تصدير CSV",
  titleRequired: "أدخل عنوانًا صحيحًا.",
  // Operations
  opsTitle: "مساعد العمليات",
  opsSub: "مهام ومتابعة عملاء ومسودات بريد ورسائل وتقرير يومي. لا يُرسل شيء تلقائيًا أبدًا: الاعتماد للإرسال يمر بموافقة بشرية في مركز السيطرة، ثم ترسل بنفسك عبر قناتك — لا توجد قناة إرسال معتمدة متصلة اليوم.",
  openTasks: "مهام مفتوحة", overdueTasks: "مهام متأخرة", todayTasks: "تستحق اليوم", draftsWaiting: "مسودات بانتظار الاعتماد",
  addTask: "مهمة / متابعة عميل جديدة", client: "العميل", priority: "الأولوية",
  priorities: { now: "الآن", soon: "قريبًا", later: "لاحقًا" } as Record<string, string>,
  tasksEmpty: "لا مهام بعد. أضف أول مهمة أو متابعة عميل.",
  taskDone: "إنجاز", taskReopen: "إعادة فتح",
  draftsTitle: "مسودات البريد والرسائل",
  addDraft: "مسودة يدوية", channel: "القناة", channels: { email: "بريد إلكتروني", message: "رسالة" } as Record<string, string>,
  subject: "الموضوع", body: "نص المسودة",
  aiDraft: "صياغة بالذكاء الاصطناعي", purpose: "الغرض من الرسالة (حقائقك فقط، بلا اختراع)", tone: "النبرة",
  tones: { formal: "رسمية", friendly: "ودودة", firm: "حازمة" } as Record<string, string>,
  generate: "صِغ المسودة", generating: "جارٍ الصياغة…",
  aiDraftNote: "الصياغة داخلية فقط ولا تُرسل شيئًا. الإيقاف الطارئ ومفتاح وكيل العمليات يسريان عليها.",
  draftsEmpty: "لا مسودات بعد. اكتب مسودة أو صِغ واحدة بالذكاء الاصطناعي.",
  draftStatuses: { draft: "مسودة", approved: "معتمدة للإرسال اليدوي", sent: "أُرسلت يدويًا", discarded: "مستبعدة" } as Record<string, string>,
  approveSend: "اعتماد للإرسال", markSent: "أرسلتها بنفسي", discard: "استبعاد",
  approveNote: "الاعتماد إجراء حساس بموافقة مركز السيطرة. بعد الاعتماد انسخ النص وأرسله من بريدك أو تطبيقك بنفسك، ثم علّمه مرسلًا هنا.",
  reportTitle: "التقرير اليومي",
  reportNote: "ملخص اليوم من مهامك ومسوداتك، جاهز للنسخ. لا يُرسل لأحد.",
  copyReport: "نسخ التقرير",
  reportHead: (date: string) => `تقرير العمليات اليومي — ${date}`,
  reportLines: {
    overdue: "متأخرة", today: "تستحق اليوم", open: "مهام مفتوحة", waiting: "مسودات بانتظار الاعتماد",
    approved: "معتمدة بانتظار إرسالك اليدوي", none: "لا شيء",
  },
  // Developers console
  devConsoleTitle: "وحدة تحكم المطورين: مفاتيح اختبار وبيئة Sandbox",
  devConsoleSub: "مفاتيح تجريبية آمنة تُعرض كاملة مرة واحدة عند إنشائها ثم لا تظهر أبدًا (يُحفظ تجزئتها فقط)، بحدود استخدام يومية وسجل طلبات وبيئة اختبار ببيانات وهمية.",
  readyTitle: "ما هو جاهز الآن وما هو خارطة طريق",
  readyNow: "جاهز الآن", roadmap: "خارطة طريق",
  readyItems: [
    "وكيل الويب كاملًا بست لغات (تحليل، احتيال، روابط، رسائل، مهل)",
    "مفاتيح اختبار Sandbox بنطاقات صلاحية وحدود يومية وانتهاء وإلغاء فوري",
    "بيئة اختبار تتحقق من المفتاح والنطاق والحد وتسجل كل طلب",
    "توثيق MCP وA2A أدناه بصيغتهما العملية المستهدفة",
  ],
  roadmapItems: [
    "واجهة REST عامة على HTTPS بمفاتيح إنتاج — غير منشورة بعد، والمفاتيح هنا لا تعمل خارج Sandbox",
    "خادم MCP حي يستدعيه مساعدون آخرون",
    "نقطة A2A حية ببطاقة وكيل منشورة",
    "رموز وصول قصيرة العمر بدل المفاتيح الطويلة عند الإطلاق العام",
  ],
  mcpTitle: "توثيق MCP (الصيغة المستهدفة)",
  mcpNote: "أدوات MCP المخططة ومدخلاتها. الخادم نفسه خارطة طريق؛ الصيغة هنا هي ما سننشره حتى تبني عليها من اليوم.",
  a2aTitle: "بطاقة وكيل A2A (مثال مستهدف)",
  a2aNote: "بطاقة تصف القدرات والحدود وشرط الموافقة البشرية. النقطة الحية خارطة طريق.",
  keysTitle: "مفاتيح الاختبار",
  keyLabel: "اسم المفتاح / المشروع", scopes: "نطاقات الصلاحية",
  scopeNames: { analyze: "تحليل مستند", scam: "فحص احتيال", link: "فحص رابط", letters: "رسائل رسمية", usage: "الاستهلاك" } as Record<string, string>,
  rateLimit: "الحد اليومي (طلبات ناجحة)", expiryDays: "الانتهاء بعد (أيام)",
  createKey: "إنشاء مفتاح اختبار",
  createKeyNote: "إنشاء المفتاح وإلغاؤه إجراءان حساسان بموافقة مركز السيطرة افتراضيًا.",
  keyOnce: "مفتاحك الكامل — يُعرض الآن فقط ولن يظهر مرة أخرى. انسخه واحفظه في مكان آمن:",
  keysEmpty: "لا مفاتيح بعد. أنشئ أول مفتاح اختبار.",
  keyActive: "فعّال", keyRevoked: "ملغي", revoke: "إلغاء المفتاح",
  usedToday: "استُخدم اليوم", expires: "ينتهي", lastUsed: "آخر استخدام", never: "أبدًا",
  sandboxTitle: "بيئة الاختبار Sandbox",
  sandboxNote: "الصق مفتاح اختبار واختر نقطة مخططة: نتحقق من التجزئة والحالة والانتهاء والنطاق والحد اليومي، ونسجل الطلب، ونعيد استجابة مثال ببيانات وهمية. لا مستند حقيقي يُعالج ولا واجهة عامة تُستدعى.",
  pasteKey: "مفتاح الاختبار", endpoint: "النقطة المخططة", runTest: "تشغيل الاختبار", running: "جارٍ الاختبار…",
  statusCode: "رمز الحالة", remaining: "المتبقي اليوم",
  logTitle: "سجل الطلبات", logEmpty: "لا طلبات مسجلة بعد. شغّل اختبار Sandbox لترى أول سجل.",
};
type Strings = typeof ar;

const en: Strings = {
  ownerOnly: "This module is private to the project owner. No data is shown to anyone else.",
  loading: "Loading…",
  error: "Something went wrong. Try again.",
  sensitiveNote: "Sensitive action governed by the Control & Brake Center: you may need to approve it there first, then retry here.",
  openControl: "Open the Control & Brake Center",
  add: "Add", save: "Save", cancel: "Cancel", deleteBtn: "Delete", confirmDelete: "Confirm permanent deletion?",
  title: "Title", dueDate: "Date / deadline", note: "Note", amount: "Amount", currency: "Currency",
  copy: "Copy", copied: "Copied", all: "All",
  dueIn: (d) => d < 0 ? `${-d} days overdue` : d === 0 ? "Today" : `In ${d} days`,
  bizTitle: "BismarkVault for Business",
  bizSub: "A small-company workspace: contracts, outgoing and incoming invoices, employees with roles and permissions, risks and compliance deadlines, and exportable reports. Organisation from your own records — not official accounting, tax filing or legal advice, and no default data.",
  profileTitle: "Company profile", companyName: "Company name", sector: "Sector / activity", mainCurrency: "Main currency",
  profileSaved: "Company profile saved.",
  receivables: "Open receivables (outgoing invoices)", payables: "Open payables (incoming invoices)",
  contractsSoon: "Contracts ending within 90 days", highRisks: "Open high risks",
  complianceSoon: "Compliance deadlines within 30 days", employeesCount: "Employees",
  addBiz: "Add a business record", kind: "Type", counterparty: "Counterparty / company",
  kinds: { contract: "Contract", invoice_out: "Outgoing invoice", invoice_in: "Incoming invoice", employee: "Employee", risk: "Risk", compliance: "Compliance / official deadline" },
  statuses: { open: "Open", done: "Done / paid", watch: "Watching" },
  severities: { low: "Low", medium: "Medium", high: "High" },
  severity: "Severity", role: "Role & permission",
  roles: { owner: "Owner", admin: "Admin", staff: "Staff", viewer: "Viewer", none: "—" },
  bizEmpty: "No records yet. Add your first contract, invoice or employee — it starts completely empty, no default data.",
  markDone: "Close / paid", markWatch: "Watch", reopen: "Reopen",
  closeInvoiceNote: "Closing an invoice is sensitive and needs Control Center approval by default.",
  rolesTitle: "Roles & permissions",
  rolesNote: "Roles are an organisational record of your team's permissions. Honestly: actual access today is owner-only and there are no team accounts yet — permissions become enforced when multi-user accounts launch.",
  roleRows: [
    ["Owner", "Everything: records, reports, permissions, emergency stop"],
    ["Admin", "Records, tasks and drafts, without permanent deletion or export"],
    ["Staff", "Own tasks and drafts only, no money or reports"],
    ["Viewer", "Read-only, no edits or sending"],
  ],
  exportTitle: "Exportable report",
  exportNote: "Export is sensitive and needs Control Center approval by default. The report comes from your records only and is not accounting or a tax filing.",
  exportJson: "Export JSON", exportCsv: "Export CSV",
  titleRequired: "Enter a valid title.",
  opsTitle: "Operations Assistant",
  opsSub: "Tasks, client follow-ups, email/message drafts and a daily report. Nothing is ever sent automatically: approval for sending goes through human approval in the Control Center, then you send it yourself through your own channel — no approved sending channel is connected today.",
  openTasks: "Open tasks", overdueTasks: "Overdue tasks", todayTasks: "Due today", draftsWaiting: "Drafts awaiting approval",
  addTask: "New task / client follow-up", client: "Client", priority: "Priority",
  priorities: { now: "Now", soon: "Soon", later: "Later" },
  tasksEmpty: "No tasks yet. Add your first task or client follow-up.",
  taskDone: "Done", taskReopen: "Reopen",
  draftsTitle: "Email & message drafts",
  addDraft: "Manual draft", channel: "Channel", channels: { email: "Email", message: "Message" },
  subject: "Subject", body: "Draft text",
  aiDraft: "Draft with AI", purpose: "Purpose of the message (your facts only, nothing invented)", tone: "Tone",
  tones: { formal: "Formal", friendly: "Friendly", firm: "Firm" },
  generate: "Draft it", generating: "Drafting…",
  aiDraftNote: "Drafting is internal only and sends nothing. The emergency stop and the operations-agent switch apply to it.",
  draftsEmpty: "No drafts yet. Write one manually or draft with AI.",
  draftStatuses: { draft: "Draft", approved: "Approved for manual sending", sent: "Sent manually", discarded: "Discarded" },
  approveSend: "Approve for sending", markSent: "I sent it myself", discard: "Discard",
  approveNote: "Approval is sensitive and governed by the Control Center. After approval, copy the text and send it from your own email or app, then mark it sent here.",
  reportTitle: "Daily report",
  reportNote: "Today's summary from your tasks and drafts, ready to copy. It is sent to no one.",
  copyReport: "Copy report",
  reportHead: (date) => `Daily operations report — ${date}`,
  reportLines: {
    overdue: "Overdue", today: "Due today", open: "Open tasks", waiting: "Drafts awaiting approval",
    approved: "Approved, awaiting your manual send", none: "None",
  },
  devConsoleTitle: "Developer console: test keys & Sandbox",
  devConsoleSub: "Safe test keys shown in full once at creation and never again (only their hash is stored), with daily usage limits, a request log, and a sandbox with fictional data.",
  readyTitle: "What is ready now and what is roadmap",
  readyNow: "Ready now", roadmap: "Roadmap",
  readyItems: [
    "The full web agent in six languages (analysis, scams, links, letters, deadlines)",
    "Sandbox test keys with permission scopes, daily limits, expiry and instant revocation",
    "A sandbox that verifies key, scope and limit and logs every request",
    "MCP and A2A documentation below in their practical target format",
  ],
  roadmapItems: [
    "A public HTTPS REST API with production keys — not published yet; these keys do not work outside the Sandbox",
    "A live MCP server other assistants can call",
    "A live A2A endpoint with a published agent card",
    "Short-lived access tokens instead of long keys at public launch",
  ],
  mcpTitle: "MCP documentation (target format)",
  mcpNote: "The planned MCP tools and their inputs. The server itself is roadmap; this format is what we will publish, so you can build against it today.",
  a2aTitle: "A2A agent card (target example)",
  a2aNote: "A card describing capabilities, limits and the human-approval condition. The live endpoint is roadmap.",
  keysTitle: "Test keys",
  keyLabel: "Key / project name", scopes: "Permission scopes",
  scopeNames: { analyze: "Document analysis", scam: "Scam check", link: "Link check", letters: "Official letters", usage: "Usage" },
  rateLimit: "Daily limit (successful requests)", expiryDays: "Expires after (days)",
  createKey: "Create test key",
  createKeyNote: "Creating and revoking keys are sensitive and need Control Center approval by default.",
  keyOnce: "Your full key — shown now only and never again. Copy it and store it safely:",
  keysEmpty: "No keys yet. Create your first test key.",
  keyActive: "Active", keyRevoked: "Revoked", revoke: "Revoke key",
  usedToday: "Used today", expires: "Expires", lastUsed: "Last used", never: "Never",
  sandboxTitle: "Sandbox tester",
  sandboxNote: "Paste a test key and pick a planned endpoint: we verify hash, status, expiry, scope and daily limit, log the request, and return an example response with fictional data. No real document is processed and no public API is called.",
  pasteKey: "Test key", endpoint: "Planned endpoint", runTest: "Run test", running: "Testing…",
  statusCode: "Status code", remaining: "Remaining today",
  logTitle: "Request log", logEmpty: "No requests logged yet. Run a Sandbox test to see the first entry.",
};

const de: Strings = {
  ...en,
  ownerOnly: "Dieses Modul ist nur für den Projekteigner. Niemand sonst sieht Daten.",
  loading: "Wird geladen…", error: "Etwas ist schiefgelaufen. Bitte erneut versuchen.",
  sensitiveNote: "Sensible Aktion unter Kontrolle des Kontroll- & Bremszentrums: ggf. dort zuerst zustimmen, dann hier erneut versuchen.",
  openControl: "Kontroll- & Bremszentrum öffnen",
  add: "Hinzufügen", save: "Speichern", cancel: "Abbrechen", deleteBtn: "Löschen", confirmDelete: "Endgültiges Löschen bestätigen?",
  title: "Titel", dueDate: "Datum / Frist", note: "Notiz", amount: "Betrag", currency: "Währung",
  copy: "Kopieren", copied: "Kopiert", all: "Alle",
  dueIn: (d) => d < 0 ? `${-d} Tage überfällig` : d === 0 ? "Heute" : `In ${d} Tagen`,
  bizTitle: "BismarkVault für Unternehmen",
  bizSub: "Arbeitsbereich für kleine Firmen: Verträge, Ausgangs- und Eingangsrechnungen, Mitarbeiter mit Rollen und Berechtigungen, Risiken und Compliance-Fristen, exportierbare Berichte. Organisation aus Ihren eigenen Daten — keine offizielle Buchhaltung, Steuererklärung oder Rechtsberatung, keine Standarddaten.",
  profileTitle: "Firmenprofil", companyName: "Firmenname", sector: "Branche / Tätigkeit", mainCurrency: "Hauptwährung",
  receivables: "Offene Forderungen (Ausgangsrechnungen)", payables: "Offene Verbindlichkeiten (Eingangsrechnungen)",
  contractsSoon: "Verträge enden in 90 Tagen", highRisks: "Offene hohe Risiken",
  complianceSoon: "Compliance-Fristen in 30 Tagen", employeesCount: "Mitarbeiter",
  addBiz: "Geschäftsdaten hinzufügen", kind: "Art", counterparty: "Gegenpartei / Firma",
  kinds: { contract: "Vertrag", invoice_out: "Ausgangsrechnung", invoice_in: "Eingangsrechnung", employee: "Mitarbeiter", risk: "Risiko", compliance: "Compliance / amtliche Frist" },
  statuses: { open: "Offen", done: "Erledigt / bezahlt", watch: "Beobachtung" },
  rolesTitle: "Rollen & Berechtigungen", exportTitle: "Exportierbarer Bericht",
  opsTitle: "Operations-Assistent",
  opsSub: "Aufgaben, Kundenbetreuung, E-Mail-/Nachrichtenentwürfe und Tagesbericht. Nichts wird automatisch gesendet: Freigabe über menschliche Zustimmung im Kontrollzentrum, dann senden Sie selbst über Ihren Kanal.",
  addTask: "Neue Aufgabe / Kundenbetreuung", client: "Kunde", priority: "Priorität",
  draftsTitle: "E-Mail- und Nachrichtenentwürfe", reportTitle: "Tagesbericht",
  devConsoleTitle: "Entwicklerkonsole: Testschlüssel & Sandbox",
  readyTitle: "Was bereit ist und was Roadmap ist", readyNow: "Bereit", roadmap: "Roadmap",
  keysTitle: "Testschlüssel", createKey: "Testschlüssel erstellen", sandboxTitle: "Sandbox-Tester", logTitle: "Anfrageprotokoll",
};

const es: Strings = {
  ...en,
  ownerOnly: "Este módulo es privado del propietario. No se muestran datos a nadie más.",
  loading: "Cargando…", error: "Algo salió mal. Inténtalo de nuevo.",
  sensitiveNote: "Acción sensible gobernada por el Centro de control y freno: quizá debas aprobarla allí primero y reintentar aquí.",
  openControl: "Abrir el Centro de control y freno",
  add: "Añadir", save: "Guardar", cancel: "Cancelar", deleteBtn: "Eliminar", confirmDelete: "¿Confirmar eliminación permanente?",
  title: "Título", dueDate: "Fecha / plazo", note: "Nota", amount: "Importe", currency: "Moneda",
  copy: "Copiar", copied: "Copiado", all: "Todo",
  bizTitle: "BismarkVault para empresas",
  bizSub: "Espacio para pequeñas empresas: contratos, facturas emitidas y recibidas, empleados con roles y permisos, riesgos y plazos de cumplimiento, e informes exportables. Organización desde tus registros: no es contabilidad oficial, declaración fiscal ni asesoría legal, sin datos predeterminados.",
  profileTitle: "Perfil de empresa", companyName: "Nombre de la empresa", sector: "Sector / actividad", mainCurrency: "Moneda principal",
  addBiz: "Añadir registro empresarial", kind: "Tipo", counterparty: "Contraparte / empresa",
  kinds: { contract: "Contrato", invoice_out: "Factura emitida", invoice_in: "Factura recibida", employee: "Empleado", risk: "Riesgo", compliance: "Cumplimiento / plazo oficial" },
  rolesTitle: "Roles y permisos", exportTitle: "Informe exportable",
  opsTitle: "Asistente de operaciones",
  opsSub: "Tareas, seguimiento de clientes, borradores de correo/mensaje e informe diario. Nada se envía automáticamente: la aprobación pasa por el Centro de control y luego envías tú por tu canal.",
  addTask: "Nueva tarea / seguimiento", client: "Cliente", priority: "Prioridad",
  draftsTitle: "Borradores de correo y mensajes", reportTitle: "Informe diario",
  devConsoleTitle: "Consola de desarrolladores: claves de prueba y Sandbox",
  readyTitle: "Qué está listo y qué es hoja de ruta", readyNow: "Listo ahora", roadmap: "Hoja de ruta",
  keysTitle: "Claves de prueba", createKey: "Crear clave de prueba", sandboxTitle: "Probador Sandbox", logTitle: "Registro de solicitudes",
};

const fr: Strings = {
  ...en,
  ownerOnly: "Ce module est réservé au propriétaire. Aucune donnée n'est montrée à d'autres.",
  loading: "Chargement…", error: "Une erreur s'est produite. Réessayez.",
  sensitiveNote: "Action sensible régie par le Centre de contrôle et de freinage : approuvez-la d'abord là-bas, puis réessayez ici.",
  openControl: "Ouvrir le Centre de contrôle et de freinage",
  add: "Ajouter", save: "Enregistrer", cancel: "Annuler", deleteBtn: "Supprimer", confirmDelete: "Confirmer la suppression définitive ?",
  title: "Titre", dueDate: "Date / délai", note: "Note", amount: "Montant", currency: "Devise",
  copy: "Copier", copied: "Copié", all: "Tout",
  bizTitle: "BismarkVault pour les entreprises",
  bizSub: "Espace pour petites entreprises : contrats, factures émises et reçues, employés avec rôles et permissions, risques et délais de conformité, rapports exportables. Organisation à partir de vos registres : ni comptabilité officielle, ni déclaration fiscale, ni conseil juridique, aucune donnée par défaut.",
  profileTitle: "Profil de l'entreprise", companyName: "Nom de l'entreprise", sector: "Secteur / activité", mainCurrency: "Devise principale",
  addBiz: "Ajouter un enregistrement", kind: "Type", counterparty: "Contrepartie / entreprise",
  kinds: { contract: "Contrat", invoice_out: "Facture émise", invoice_in: "Facture reçue", employee: "Employé", risk: "Risque", compliance: "Conformité / délai officiel" },
  rolesTitle: "Rôles et permissions", exportTitle: "Rapport exportable",
  opsTitle: "Assistant d'opérations",
  opsSub: "Tâches, suivi clients, brouillons d'e-mail/message et rapport quotidien. Rien n'est envoyé automatiquement : l'approbation passe par le Centre de contrôle, puis vous envoyez vous-même par votre canal.",
  addTask: "Nouvelle tâche / suivi client", client: "Client", priority: "Priorité",
  draftsTitle: "Brouillons d'e-mail et de messages", reportTitle: "Rapport quotidien",
  devConsoleTitle: "Console développeurs : clés de test et Sandbox",
  readyTitle: "Ce qui est prêt et ce qui relève de la feuille de route", readyNow: "Prêt", roadmap: "Feuille de route",
  keysTitle: "Clés de test", createKey: "Créer une clé de test", sandboxTitle: "Testeur Sandbox", logTitle: "Journal des requêtes",
};

const tr: Strings = {
  ...en,
  ownerOnly: "Bu modül yalnızca proje sahibine özeldir. Başkasına veri gösterilmez.",
  loading: "Yükleniyor…", error: "Bir şeyler ters gitti. Tekrar deneyin.",
  sensitiveNote: "Kontrol ve Fren Merkezi tarafından yönetilen hassas işlem: önce orada onaylayıp burada tekrar deneyin.",
  openControl: "Kontrol ve Fren Merkezi'ni aç",
  add: "Ekle", save: "Kaydet", cancel: "İptal", deleteBtn: "Sil", confirmDelete: "Kalıcı silme onaylansın mı?",
  title: "Başlık", dueDate: "Tarih / süre", note: "Not", amount: "Tutar", currency: "Para birimi",
  copy: "Kopyala", copied: "Kopyalandı", all: "Tümü",
  bizTitle: "İşletmeler için BismarkVault",
  bizSub: "Küçük şirket alanı: sözleşmeler, giden ve gelen faturalar, rol ve yetkili çalışanlar, riskler ve uyum süreleri, dışa aktarılabilir raporlar. Kendi kayıtlarınızdan düzenleme — resmi muhasebe, vergi beyanı veya hukuki danışmanlık değildir, varsayılan veri yoktur.",
  profileTitle: "Şirket profili", companyName: "Şirket adı", sector: "Sektör / faaliyet", mainCurrency: "Ana para birimi",
  addBiz: "İş kaydı ekle", kind: "Tür", counterparty: "Karşı taraf / şirket",
  kinds: { contract: "Sözleşme", invoice_out: "Giden fatura", invoice_in: "Gelen fatura", employee: "Çalışan", risk: "Risk", compliance: "Uyum / resmi süre" },
  rolesTitle: "Roller ve yetkiler", exportTitle: "Dışa aktarılabilir rapor",
  opsTitle: "Operasyon Asistanı",
  opsSub: "Görevler, müşteri takibi, e-posta/mesaj taslakları ve günlük rapor. Hiçbir şey otomatik gönderilmez: gönderim onayı Kontrol Merkezi'nden geçer, sonra kendi kanalınızdan siz gönderirsiniz.",
  addTask: "Yeni görev / müşteri takibi", client: "Müşteri", priority: "Öncelik",
  draftsTitle: "E-posta ve mesaj taslakları", reportTitle: "Günlük rapor",
  devConsoleTitle: "Geliştirici konsolu: test anahtarları ve Sandbox",
  readyTitle: "Hazır olanlar ve yol haritası", readyNow: "Şimdi hazır", roadmap: "Yol haritası",
  keysTitle: "Test anahtarları", createKey: "Test anahtarı oluştur", sandboxTitle: "Sandbox test aracı", logTitle: "İstek günlüğü",
};

const S: Record<Lang, Strings> = { ar, en, de, es, fr, tr };

const inputCls = "mt-1 w-full min-h-11 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-base";
const labelCls = "block text-sm font-semibold";
const cardCls = "bv-card rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6";
const btnCls = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-5 py-2.5 font-bold text-[var(--on-accent)] disabled:opacity-40";
const ghostCls = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[var(--border)] px-4 py-2 text-sm font-semibold disabled:opacity-40";
const chipCls = "min-h-11 rounded-full border px-4 py-2 text-sm font-semibold";
const CURRENCIES = ["EUR", "USD", "GBP", "CHF", "SAR", "AED", "TRY"] as const;
type Currency = (typeof CURRENCIES)[number];

function Shell({ lang, icon: Icon, title, sub, notice, onNavigate, pageClass = "", children }: {
  lang: Lang; icon: typeof Briefcase; title: string; sub: string; notice: string;
  onNavigate: (v: BvView) => void; pageClass?: string; children: React.ReactNode;
}) {
  const t = S[lang];
  return (
    <div className={`bv-module-page ${pageClass} py-6`}>
      <section className="text-center">
        <p className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent)] px-3 py-1 text-xs font-semibold text-[var(--accent)]">
          <Icon size={14} aria-hidden /> BismarkVault AI
        </p>
        <h2 className="font-display mt-3 text-3xl font-bold leading-snug sm:text-4xl">{title}</h2>
        <p className="mx-auto mt-2 max-w-2xl text-base leading-relaxed text-[var(--dim)]">{sub}</p>
      </section>
      {notice && (
        <div role="alert" className="mt-5 rounded-2xl border border-[var(--accent)] bg-[var(--surface)] p-4 text-sm leading-relaxed">
          <p className="flex items-start gap-2"><AlertTriangle size={17} aria-hidden className="mt-0.5 shrink-0 text-[var(--accent)]" />{notice}</p>
          <p className="mt-2 text-[var(--dim)]">{t.sensitiveNote}</p>
          <button type="button" className={`${ghostCls} mt-3`} onClick={() => onNavigate("control")}>
            <Gauge size={16} aria-hidden /> {t.openControl}
          </button>
        </div>
      )}
      <div className="mt-6 space-y-5">{children}</div>
    </div>
  );
}

function OwnerGate({ lang }: { lang: Lang }) {
  return (
    <p className={`${cardCls} text-center leading-relaxed`}>
      <ShieldCheck size={22} aria-hidden className="mx-auto mb-2 text-[var(--accent)]" />
      {S[lang].ownerOnly}
    </p>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-[var(--surface2)] p-4">
      <p className="text-2xl font-bold">{value}</p>
      <p className="mt-1 text-sm leading-snug text-[var(--dim)]">{label}</p>
    </div>
  );
}

type BizKind = "contract" | "invoice_out" | "invoice_in" | "employee" | "risk" | "compliance";
const BIZ_KINDS: BizKind[] = ["contract", "invoice_out", "invoice_in", "employee", "risk", "compliance"];

export function Business({ lang, onNavigate }: { lang: Lang; onNavigate: (v: BvView) => void }) {
  const t = S[lang];
  const qc = useQueryClient();
  const [notice, setNotice] = useState("");
  const [filter, setFilter] = useState<string>("all");
  const [kind, setKind] = useState<BizKind>("contract");
  const [title, setTitle] = useState("");
  const [counterparty, setCounterparty] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState<Currency>("EUR");
  const [dueDate, setDueDate] = useState("");
  const [severity, setSeverity] = useState<"low" | "medium" | "high">("medium");
  const [role, setRole] = useState<"owner" | "admin" | "staff" | "viewer" | "none">("staff");
  const [note, setNote] = useState("");
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [pName, setPName] = useState<string | null>(null);
  const [pSector, setPSector] = useState<string | null>(null);
  const [pCurrency, setPCurrency] = useState<Currency | null>(null);
  const [profileSaved, setProfileSaved] = useState(false);

  const q = useQuery({ queryKey: ["business"], queryFn: () => api.getBusiness({}) });
  const invalidate = () => qc.invalidateQueries({ queryKey: ["business"] });
  const onErr = (e: unknown) => setNotice(e instanceof Error ? e.message : t.error);

  const addMut = useMutation({
    mutationFn: (args: Parameters<typeof api.addBusinessItem>[0]) => api.addBusinessItem(args),
    onSuccess: async () => {
      setNotice(""); setTitle(""); setCounterparty(""); setAmount(""); setDueDate(""); setNote("");
      await invalidate();
    },
    onError: onErr,
  });
  const statusMut = useMutation({
    mutationFn: (args: { id: number; status: "open" | "done" | "watch" }) => api.updateBusinessItemStatus(args),
    onSuccess: async () => { setNotice(""); await invalidate(); },
    onError: onErr,
  });
  const deleteMut = useMutation({
    mutationFn: (id: number) => api.deleteBusinessItem({ id }),
    onSuccess: async () => { setDeleteId(null); setNotice(""); await invalidate(); },
    onError: onErr,
  });
  const profileMut = useMutation({
    mutationFn: (args: Parameters<typeof api.setBusinessProfile>[0]) => api.setBusinessProfile(args),
    onSuccess: async () => { setProfileSaved(true); setNotice(""); await invalidate(); },
    onError: onErr,
  });
  const exportMut = useMutation({
    mutationFn: (fmt: "json" | "csv") => api.exportBusinessReport({}).then((r) => ({ r, fmt })),
    onSuccess: ({ r, fmt }) => {
      setNotice("");
      const stamp = r.generatedAt.slice(0, 10);
      if (fmt === "json") downloadFile(`bismarkvault-business-${stamp}.json`, r.json, "application/json");
      else downloadFile(`bismarkvault-business-${stamp}.csv`, r.csv, "text/csv");
    },
    onError: onErr,
  });

  const data = q.data;
  const items = useMemo(() => data?.items ?? [], [data]);
  const mainCurrency = data?.profile.currency ?? "EUR";
  const sumOpen = (k: BizKind) => items
    .filter((i) => i.kind === k && i.status === "open" && i.currency === mainCurrency)
    .reduce((acc, i) => acc + i.amountCents, 0);
  const within = (k: BizKind, days: number) => items.filter((i) => {
    if (i.kind !== k || i.status === "done") return false;
    const d = daysUntil(i.dueDate);
    return d !== null && d >= 0 && d <= days;
  }).length;
  const shown = filter === "all" ? items : items.filter((i) => i.kind === filter);

  const submitAdd = () => {
    if (!title.trim()) { setNotice(t.titleRequired); return; }
    const cents = parseAmountInput(amount);
    if (cents === null) { setNotice(t.titleRequired); return; }
    addMut.mutate({
      kind, title: title.trim(), counterparty: counterparty.trim(),
      amountCents: cents, currency, dueDate, severity,
      role: kind === "employee" ? role : "none", note: note.trim(), analysisId: null,
    });
  };

  return (
    <Shell pageClass="bv-business-page" lang={lang} icon={Briefcase} title={t.bizTitle} sub={t.bizSub} notice={notice} onNavigate={onNavigate}>
      {q.isLoading && <p className="text-center text-[var(--dim)]">{t.loading}</p>}
      {data && !data.isOwner && <OwnerGate lang={lang} />}
      {data?.isOwner && (
        <>
          <section className={cardCls} aria-label={t.profileTitle}>
            <h3 className="flex items-center gap-2 text-lg font-bold"><Briefcase size={20} className="text-[var(--accent)]" aria-hidden /> {t.profileTitle}</h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <label className={labelCls}>{t.companyName}
                <input {...FIELDS.setBusinessProfile.name} className={inputCls} value={pName ?? data.profile.name} onChange={(e) => setPName(e.target.value)} />
              </label>
              <label className={labelCls}>{t.sector}
                <input {...FIELDS.setBusinessProfile.sector} className={inputCls} value={pSector ?? data.profile.sector} onChange={(e) => setPSector(e.target.value)} />
              </label>
              <label className={labelCls}>{t.mainCurrency}
                <select aria-label={t.mainCurrency} className={inputCls} value={pCurrency ?? (data.profile.currency as Currency)} onChange={(e) => setPCurrency(e.target.value as Currency)}>
                  {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </label>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button type="button" className={btnCls} disabled={profileMut.isPending}
                onClick={() => profileMut.mutate({
                  name: (pName ?? data.profile.name).trim(),
                  sector: (pSector ?? data.profile.sector).trim(),
                  currency: pCurrency ?? (data.profile.currency as Currency),
                  note: data.profile.note,
                })}>
                <Check size={17} aria-hidden /> {t.save}
              </button>
              {profileSaved && <span className="text-sm font-semibold text-[var(--accent)]">{t.profileSaved}</span>}
            </div>
          </section>

          <section className="grid grid-cols-2 gap-3 lg:grid-cols-3" aria-label={t.bizTitle}>
            <Stat label={t.receivables} value={fmtMoney(sumOpen("invoice_out"), mainCurrency, lang)} />
            <Stat label={t.payables} value={fmtMoney(sumOpen("invoice_in"), mainCurrency, lang)} />
            <Stat label={t.contractsSoon} value={String(within("contract", 90))} />
            <Stat label={t.highRisks} value={String(items.filter((i) => i.kind === "risk" && i.severity === "high" && i.status !== "done").length)} />
            <Stat label={t.complianceSoon} value={String(within("compliance", 30))} />
            <Stat label={t.employeesCount} value={String(items.filter((i) => i.kind === "employee").length)} />
          </section>

          <section className={cardCls} aria-label={t.addBiz}>
            <h3 className="flex items-center gap-2 text-lg font-bold"><Plus size={20} className="text-[var(--accent)]" aria-hidden /> {t.addBiz}</h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className={labelCls}>{t.kind}
                <select aria-label={t.kind} className={inputCls} value={kind} onChange={(e) => setKind(e.target.value as BizKind)}>
                  {BIZ_KINDS.map((k) => <option key={k} value={k}>{t.kinds[k]}</option>)}
                </select>
              </label>
              <label className={labelCls}>{t.title}
                <input {...FIELDS.addBusinessItem.title} className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} />
              </label>
              <label className={labelCls}>{t.counterparty}
                <input {...FIELDS.addBusinessItem.counterparty} className={inputCls} value={counterparty} onChange={(e) => setCounterparty(e.target.value)} />
              </label>
              {(kind === "contract" || kind === "invoice_out" || kind === "invoice_in") && (
                <>
                  <label className={labelCls}>{t.amount}
                    <input aria-label={t.amount} className={inputCls} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" />
                  </label>
                  <label className={labelCls}>{t.currency}
                    <select aria-label={t.currency} className={inputCls} value={currency} onChange={(e) => setCurrency(e.target.value as Currency)}>
                      {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </label>
                </>
              )}
              {kind === "employee" && (
                <label className={labelCls}>{t.role}
                  <select aria-label={t.role} className={inputCls} value={role} onChange={(e) => setRole(e.target.value as typeof role)}>
                    {(["owner", "admin", "staff", "viewer"] as const).map((r) => <option key={r} value={r}>{t.roles[r]}</option>)}
                  </select>
                </label>
              )}
              {(kind === "risk" || kind === "compliance") && (
                <label className={labelCls}>{t.severity}
                  <select aria-label={t.severity} className={inputCls} value={severity} onChange={(e) => setSeverity(e.target.value as typeof severity)}>
                    {(["low", "medium", "high"] as const).map((sv) => <option key={sv} value={sv}>{t.severities[sv]}</option>)}
                  </select>
                </label>
              )}
              <label className={labelCls}>{t.dueDate}
                <input aria-label={t.dueDate} type="date" className={inputCls} value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
              </label>
              <label className={labelCls}>{t.note}
                <input {...FIELDS.addBusinessItem.note} className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} />
              </label>
            </div>
            <button type="button" className={`${btnCls} mt-4`} disabled={addMut.isPending} onClick={submitAdd}>
              <Plus size={17} aria-hidden /> {t.add}
            </button>
          </section>

          <section className={cardCls} aria-label={t.bizTitle}>
            <div className="flex flex-wrap gap-2" role="group" aria-label={t.kind}>
              {["all", ...BIZ_KINDS].map((k) => (
                <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)}
                  className={`${chipCls} ${filter === k ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]" : "border-[var(--border)]"}`}>
                  {k === "all" ? t.all : t.kinds[k]}
                </button>
              ))}
            </div>
            {shown.length === 0 && <p className="mt-4 leading-relaxed text-[var(--dim)]">{t.bizEmpty}</p>}
            <ul className="mt-4 space-y-3">
              {shown.map((i: BizItem) => {
                const d = daysUntil(i.dueDate);
                return (
                  <li key={i.id} className="rounded-2xl border border-[var(--border)] p-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="font-bold">{spacePercents(i.title)}</p>
                      {i.amountCents > 0 && <p className="font-bold text-[var(--accent)]">{fmtMoney(i.amountCents, i.currency, lang)}</p>}
                    </div>
                    <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
                      {t.kinds[i.kind]} · {t.statuses[i.status]}
                      {i.counterparty ? ` · ${i.counterparty}` : ""}
                      {i.kind === "employee" && i.role !== "none" ? ` · ${t.role}: ${t.roles[i.role]}` : ""}
                      {(i.kind === "risk" || i.kind === "compliance") ? ` · ${t.severity}: ${t.severities[i.severity]}` : ""}
                      {i.dueDate ? ` · ${fmtDate(i.dueDate, lang)}${d !== null && i.status !== "done" ? ` (${t.dueIn(d)})` : ""}` : ""}
                    </p>
                    {i.note && <p className="mt-1 text-sm leading-relaxed">{spacePercents(i.note)}</p>}
                    <div className="mt-3 flex flex-wrap gap-2">
                      {i.status !== "done" && (
                        <button type="button" className={ghostCls} disabled={statusMut.isPending}
                          onClick={() => statusMut.mutate({ id: i.id, status: "done" })}>
                          <Check size={15} aria-hidden /> {t.markDone}
                        </button>
                      )}
                      {i.status === "open" && (
                        <button type="button" className={ghostCls} disabled={statusMut.isPending}
                          onClick={() => statusMut.mutate({ id: i.id, status: "watch" })}>{t.markWatch}</button>
                      )}
                      {i.status !== "open" && (
                        <button type="button" className={ghostCls} disabled={statusMut.isPending}
                          onClick={() => statusMut.mutate({ id: i.id, status: "open" })}>{t.reopen}</button>
                      )}
                      {deleteId === i.id ? (
                        <>
                          <button type="button" className={ghostCls} disabled={deleteMut.isPending}
                            onClick={() => deleteMut.mutate(i.id)}>
                            <Trash2 size={15} aria-hidden /> {t.confirmDelete}
                          </button>
                          <button type="button" className={ghostCls} onClick={() => setDeleteId(null)}>{t.cancel}</button>
                        </>
                      ) : (
                        <button type="button" className={ghostCls} aria-label={`${t.deleteBtn}: ${i.title}`}
                          onClick={() => setDeleteId(i.id)}>
                          <Trash2 size={15} aria-hidden /> {t.deleteBtn}
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
            <p className="mt-3 text-sm text-[var(--dim)]">{t.closeInvoiceNote}</p>
          </section>

          <section className={cardCls} aria-label={t.rolesTitle}>
            <h3 className="flex items-center gap-2 text-lg font-bold"><Users size={20} className="text-[var(--accent)]" aria-hidden /> {t.rolesTitle}</h3>
            <ul className="mt-3 space-y-2">
              {t.roleRows.map(([r, desc]) => (
                <li key={r} className="flex flex-wrap gap-x-3 rounded-2xl bg-[var(--surface2)] p-3 text-sm leading-relaxed">
                  <strong className="min-w-20">{r}</strong><span className="text-[var(--dim)]">{desc}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm leading-relaxed text-[var(--dim)]">{t.rolesNote}</p>
          </section>

          <section className={cardCls} aria-label={t.exportTitle}>
            <h3 className="flex items-center gap-2 text-lg font-bold"><Download size={20} className="text-[var(--accent)]" aria-hidden /> {t.exportTitle}</h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">{t.exportNote}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" className={btnCls} disabled={exportMut.isPending} onClick={() => exportMut.mutate("json")}>
                <Download size={16} aria-hidden /> {t.exportJson}
              </button>
              <button type="button" className={ghostCls} disabled={exportMut.isPending} onClick={() => exportMut.mutate("csv")}>
                <Download size={16} aria-hidden /> {t.exportCsv}
              </button>
            </div>
          </section>
        </>
      )}
    </Shell>
  );
}

export function Operations({ lang, onNavigate }: { lang: Lang; onNavigate: (v: BvView) => void }) {
  const aiConsent = useAiConsent();
  const t = S[lang];
  const qc = useQueryClient();
  const [notice, setNotice] = useState("");
  const [taskTitle, setTaskTitle] = useState("");
  const [taskClient, setTaskClient] = useState("");
  const [taskDue, setTaskDue] = useState("");
  const [priority, setPriority] = useState<"now" | "soon" | "later">("soon");
  const [taskNote, setTaskNote] = useState("");
  const [dClient, setDClient] = useState("");
  const [dChannel, setDChannel] = useState<"email" | "message">("email");
  const [dSubject, setDSubject] = useState("");
  const [dBody, setDBody] = useState("");
  const [purpose, setPurpose] = useState("");
  const [tone, setTone] = useState<"formal" | "friendly" | "firm">("friendly");
  const [deleteTaskId, setDeleteTaskId] = useState<number | null>(null);
  const [deleteDraftId, setDeleteDraftId] = useState<number | null>(null);
  const [copiedId, setCopiedId] = useState<string>("");

  const q = useQuery({ queryKey: ["ops"], queryFn: () => api.getOps({}) });
  const invalidate = () => qc.invalidateQueries({ queryKey: ["ops"] });
  const onErr = (e: unknown) => setNotice(e instanceof Error ? e.message : t.error);
  const done = async () => { setNotice(""); await invalidate(); };

  const addTaskMut = useMutation({
    mutationFn: (args: Parameters<typeof api.addOpsTask>[0]) => api.addOpsTask(args),
    onSuccess: async () => { setTaskTitle(""); setTaskClient(""); setTaskDue(""); setTaskNote(""); await done(); },
    onError: onErr,
  });
  const taskStatusMut = useMutation({
    mutationFn: (args: { id: number; status: "open" | "done" }) => api.updateOpsTaskStatus(args),
    onSuccess: done, onError: onErr,
  });
  const deleteTaskMut = useMutation({
    mutationFn: (id: number) => api.deleteOpsTask({ id }),
    onSuccess: async () => { setDeleteTaskId(null); await done(); },
    onError: onErr,
  });
  const addDraftMut = useMutation({
    mutationFn: (args: Parameters<typeof api.addOpsDraft>[0]) => api.addOpsDraft(args),
    onSuccess: async () => { setDClient(""); setDSubject(""); setDBody(""); await done(); },
    onError: onErr,
  });
  const genDraftMut = useMutation({
    mutationFn: () => api.generateOpsDraft({
      client: dClient.trim(), purpose: purpose.trim(), tone, channel: dChannel, language: lang, aiConsent: hasAiConsent(),
    }),
    onSuccess: async () => { setPurpose(""); await done(); },
    onError: onErr,
  });
  const decideMut = useMutation({
    mutationFn: (args: { id: number; decision: "approve" | "discard" | "sent" }) => api.decideOpsDraft(args),
    onSuccess: done, onError: onErr,
  });
  const deleteDraftMut = useMutation({
    mutationFn: (id: number) => api.deleteOpsDraft({ id }),
    onSuccess: async () => { setDeleteDraftId(null); await done(); },
    onError: onErr,
  });

  const data = q.data;
  const tasks = useMemo(() => data?.tasks ?? [], [data]);
  const drafts = useMemo(() => data?.drafts ?? [], [data]);
  const openTasks = tasks.filter((x) => x.status === "open");
  const overdue = openTasks.filter((x) => { const d = daysUntil(x.dueDate); return d !== null && d < 0; });
  const dueToday = openTasks.filter((x) => daysUntil(x.dueDate) === 0);
  const waiting = drafts.filter((x) => x.status === "draft");
  const approved = drafts.filter((x) => x.status === "approved");

  const report = useMemo(() => {
    const fmtTask = (x: OpsTask) => `- ${x.title}${x.client ? ` (${x.client})` : ""}${x.dueDate ? ` · ${fmtDate(x.dueDate, lang)}` : ""} · ${t.priorities[x.priority]}`;
    const lines = [
      t.reportHead(new Intl.DateTimeFormat(LOCALE[lang], { dateStyle: "full" }).format(new Date())),
      "",
      `${t.reportLines.overdue} (${overdue.length}):`,
      ...(overdue.length ? overdue.map(fmtTask) : [`- ${t.reportLines.none}`]),
      "",
      `${t.reportLines.today} (${dueToday.length}):`,
      ...(dueToday.length ? dueToday.map(fmtTask) : [`- ${t.reportLines.none}`]),
      "",
      `${t.reportLines.open}: ${openTasks.length}`,
      `${t.reportLines.waiting}: ${waiting.length}`,
      `${t.reportLines.approved}: ${approved.length}`,
    ];
    return lines.join("\n");
  }, [t, lang, overdue, dueToday, openTasks.length, waiting.length, approved.length]);

  const doCopy = async (id: string, text: string) => {
    if (await copyText(text)) { setCopiedId(id); setTimeout(() => setCopiedId(""), 2000); }
  };

  return (
    <Shell pageClass="bv-operations-page" lang={lang} icon={ListChecks} title={t.opsTitle} sub={t.opsSub} notice={notice} onNavigate={onNavigate}>
      {q.isLoading && <p className="text-center text-[var(--dim)]">{t.loading}</p>}
      {data && !data.isOwner && <OwnerGate lang={lang} />}
      {data?.isOwner && (
        <>
          <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label={t.opsTitle}>
            <Stat label={t.openTasks} value={String(openTasks.length)} />
            <Stat label={t.overdueTasks} value={String(overdue.length)} />
            <Stat label={t.todayTasks} value={String(dueToday.length)} />
            <Stat label={t.draftsWaiting} value={String(waiting.length)} />
          </section>

          <section className={cardCls} aria-label={t.addTask}>
            <h3 className="flex items-center gap-2 text-lg font-bold"><ListChecks size={20} className="text-[var(--accent)]" aria-hidden /> {t.addTask}</h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className={labelCls}>{t.title}
                <input {...FIELDS.addOpsTask.title} className={inputCls} value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} />
              </label>
              <label className={labelCls}>{t.client}
                <input {...FIELDS.addOpsTask.client} className={inputCls} value={taskClient} onChange={(e) => setTaskClient(e.target.value)} />
              </label>
              <label className={labelCls}>{t.dueDate}
                <input aria-label={t.dueDate} type="date" className={inputCls} value={taskDue} onChange={(e) => setTaskDue(e.target.value)} />
              </label>
              <label className={labelCls}>{t.priority}
                <select aria-label={t.priority} className={inputCls} value={priority} onChange={(e) => setPriority(e.target.value as typeof priority)}>
                  {(["now", "soon", "later"] as const).map((p) => <option key={p} value={p}>{t.priorities[p]}</option>)}
                </select>
              </label>
              <label className={labelCls}>{t.note}
                <input {...FIELDS.addOpsTask.note} className={inputCls} value={taskNote} onChange={(e) => setTaskNote(e.target.value)} />
              </label>
            </div>
            <button type="button" className={`${btnCls} mt-4`} disabled={addTaskMut.isPending}
              onClick={() => {
                if (!taskTitle.trim()) { setNotice(t.titleRequired); return; }
                addTaskMut.mutate({ title: taskTitle.trim(), client: taskClient.trim(), dueDate: taskDue, priority, note: taskNote.trim() });
              }}>
              <Plus size={17} aria-hidden /> {t.add}
            </button>
            {tasks.length === 0 && <p className="mt-4 leading-relaxed text-[var(--dim)]">{t.tasksEmpty}</p>}
            <ul className="mt-4 space-y-3">
              {tasks.map((x: OpsTask) => {
                const d = daysUntil(x.dueDate);
                return (
                  <li key={x.id} className="rounded-2xl border border-[var(--border)] p-4">
                    <p className={`font-bold ${x.status === "done" ? "line-through opacity-60" : ""}`}>{spacePercents(x.title)}</p>
                    <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
                      {t.priorities[x.priority]}
                      {x.client ? ` · ${x.client}` : ""}
                      {x.dueDate ? ` · ${fmtDate(x.dueDate, lang)}${d !== null && x.status === "open" ? ` (${t.dueIn(d)})` : ""}` : ""}
                    </p>
                    {x.note && <p className="mt-1 text-sm leading-relaxed">{spacePercents(x.note)}</p>}
                    <div className="mt-3 flex flex-wrap gap-2">
                      {x.status === "open" ? (
                        <button type="button" className={ghostCls} disabled={taskStatusMut.isPending}
                          onClick={() => taskStatusMut.mutate({ id: x.id, status: "done" })}>
                          <Check size={15} aria-hidden /> {t.taskDone}
                        </button>
                      ) : (
                        <button type="button" className={ghostCls} disabled={taskStatusMut.isPending}
                          onClick={() => taskStatusMut.mutate({ id: x.id, status: "open" })}>{t.taskReopen}</button>
                      )}
                      {deleteTaskId === x.id ? (
                        <>
                          <button type="button" className={ghostCls} disabled={deleteTaskMut.isPending}
                            onClick={() => deleteTaskMut.mutate(x.id)}>
                            <Trash2 size={15} aria-hidden /> {t.confirmDelete}
                          </button>
                          <button type="button" className={ghostCls} onClick={() => setDeleteTaskId(null)}>{t.cancel}</button>
                        </>
                      ) : (
                        <button type="button" className={ghostCls} aria-label={`${t.deleteBtn}: ${x.title}`}
                          onClick={() => setDeleteTaskId(x.id)}>
                          <Trash2 size={15} aria-hidden /> {t.deleteBtn}
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className={cardCls} aria-label={t.draftsTitle}>
            <h3 className="flex items-center gap-2 text-lg font-bold"><Mail size={20} className="text-[var(--accent)]" aria-hidden /> {t.draftsTitle}</h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className={labelCls}>{t.client}
                <input {...FIELDS.addOpsDraft.client} className={inputCls} value={dClient} onChange={(e) => setDClient(e.target.value)} />
              </label>
              <label className={labelCls}>{t.channel}
                <select aria-label={t.channel} className={inputCls} value={dChannel} onChange={(e) => setDChannel(e.target.value as typeof dChannel)}>
                  {(["email", "message"] as const).map((c) => <option key={c} value={c}>{t.channels[c]}</option>)}
                </select>
              </label>
              <label className={labelCls}>{t.subject}
                <input {...FIELDS.addOpsDraft.subject} className={inputCls} value={dSubject} onChange={(e) => setDSubject(e.target.value)} />
              </label>
              <label className={labelCls}>{t.tone}
                <select aria-label={t.tone} className={inputCls} value={tone} onChange={(e) => setTone(e.target.value as typeof tone)}>
                  {(["formal", "friendly", "firm"] as const).map((tn) => <option key={tn} value={tn}>{t.tones[tn]}</option>)}
                </select>
              </label>
            </div>
            <label className={`${labelCls} mt-3`}>{t.purpose}
              <textarea {...FIELDS.generateOpsDraft.purpose} className={inputCls} rows={3} value={purpose} onChange={(e) => setPurpose(e.target.value)} />
            </label>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button type="button" className={btnCls} disabled={genDraftMut.isPending || purpose.trim().length < 3 || !aiConsent}
                onClick={() => genDraftMut.mutate()}>
                <Sparkles size={16} aria-hidden /> {genDraftMut.isPending ? t.generating : `${t.aiDraft} — ${t.generate}`}
              </button>
            </div>
            <AiConsentGate lang={lang} />
            <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">{t.aiDraftNote}</p>
            <label className={`${labelCls} mt-4`}>{t.body}
              <textarea {...FIELDS.addOpsDraft.body} className={inputCls} rows={5} value={dBody} onChange={(e) => setDBody(e.target.value)} />
            </label>
            <button type="button" className={`${ghostCls} mt-3`} disabled={addDraftMut.isPending || !dBody.trim()}
              onClick={() => addDraftMut.mutate({ client: dClient.trim(), channel: dChannel, subject: dSubject.trim(), body: dBody.trim() })}>
              <Plus size={16} aria-hidden /> {t.addDraft}
            </button>

            {drafts.length === 0 && <p className="mt-4 leading-relaxed text-[var(--dim)]">{t.draftsEmpty}</p>}
            <ul className="mt-4 space-y-3">
              {drafts.map((x: OpsDraft) => (
                <li key={x.id} className="rounded-2xl border border-[var(--border)] p-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="font-bold">{x.subject || x.client || t.channels[x.channel]}</p>
                    <span className="rounded-full border border-[var(--accent)] px-3 py-1 text-xs font-bold text-[var(--accent)]">
                      {t.draftStatuses[x.status]}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-[var(--dim)]">
                    {t.channels[x.channel]}{x.client ? ` · ${x.client}` : ""}
                  </p>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">{x.body}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button type="button" className={ghostCls}
                      onClick={() => void doCopy(`draft-${x.id}`, x.subject ? `${x.subject}\n\n${x.body}` : x.body)}>
                      <Copy size={15} aria-hidden /> {copiedId === `draft-${x.id}` ? t.copied : t.copy}
                    </button>
                    {x.status === "draft" && (
                      <button type="button" className={ghostCls} disabled={decideMut.isPending}
                        onClick={() => decideMut.mutate({ id: x.id, decision: "approve" })}>
                        <ShieldCheck size={15} aria-hidden /> {t.approveSend}
                      </button>
                    )}
                    {x.status === "approved" && (
                      <button type="button" className={ghostCls} disabled={decideMut.isPending}
                        onClick={() => decideMut.mutate({ id: x.id, decision: "sent" })}>
                        <Check size={15} aria-hidden /> {t.markSent}
                      </button>
                    )}
                    {(x.status === "draft" || x.status === "approved") && (
                      <button type="button" className={ghostCls} disabled={decideMut.isPending}
                        onClick={() => decideMut.mutate({ id: x.id, decision: "discard" })}>{t.discard}</button>
                    )}
                    {deleteDraftId === x.id ? (
                      <>
                        <button type="button" className={ghostCls} disabled={deleteDraftMut.isPending}
                          onClick={() => deleteDraftMut.mutate(x.id)}>
                          <Trash2 size={15} aria-hidden /> {t.confirmDelete}
                        </button>
                        <button type="button" className={ghostCls} onClick={() => setDeleteDraftId(null)}>{t.cancel}</button>
                      </>
                    ) : (
                      <button type="button" className={ghostCls} aria-label={`${t.deleteBtn}: ${x.subject || x.client}`}
                        onClick={() => setDeleteDraftId(x.id)}>
                        <Trash2 size={15} aria-hidden /> {t.deleteBtn}
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm leading-relaxed text-[var(--dim)]">{t.approveNote}</p>
          </section>

          <section className={cardCls} aria-label={t.reportTitle}>
            <h3 className="flex items-center gap-2 text-lg font-bold"><CalendarClock size={20} className="text-[var(--accent)]" aria-hidden /> {t.reportTitle}</h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">{t.reportNote}</p>
            <pre className="mt-3 whitespace-pre-wrap rounded-2xl bg-[var(--surface2)] p-4 text-sm leading-relaxed">{report}</pre>
            <button type="button" className={`${btnCls} mt-4`} onClick={() => void doCopy("report", report)}>
              <Copy size={16} aria-hidden /> {copiedId === "report" ? t.copied : t.copyReport}
            </button>
          </section>
        </>
      )}
    </Shell>
  );
}

const MCP_TOOLS = [
  { name: "analyze_document", input: '{ "text": "…", "language": "ar", "country": "de", "focus": "full" }', scope: "analyze" },
  { name: "check_scam", input: '{ "text": "…", "language": "ar" }', scope: "scam" },
  { name: "check_link", input: '{ "url": "https://…", "language": "ar" }', scope: "link" },
  { name: "generate_letter", input: '{ "kind": "widerspruch", "country": "de", "language": "ar" }', scope: "letters" },
  { name: "get_usage", input: "{}", scope: "usage" },
];
const A2A_CARD = JSON.stringify({
  name: "BismarkVault AI",
  description: "Document, contract and invoice analysis with financial/legal risk detection, scam and link checks, official letters and deadlines. Free non-profit.",
  url: "https://bismarkvault.org (A2A endpoint: roadmap)",
  version: "0.1.0-roadmap",
  capabilities: { streaming: false, pushNotifications: false },
  skills: [
    { id: "analyze_document", name: "Analyze document", tags: ["contracts", "invoices", "risk"] },
    { id: "check_scam", name: "Scam check", tags: ["phishing", "fraud"] },
    { id: "check_link", name: "Link check", tags: ["phishing", "url"] },
  ],
  security: {
    scopes: ["analyze", "scam", "link", "letters", "usage"],
    humanApprovalRequiredFor: ["sending letters", "deleting data", "any irreversible action"],
    emergencyStop: "Owner can halt all agents instantly in the Control & Brake Center.",
  },
}, null, 2);
const ENDPOINTS = ["POST /v1/analyze", "POST /v1/scam-check", "POST /v1/link-check", "POST /v1/letters", "GET /v1/usage"] as const;
type Endpoint = (typeof ENDPOINTS)[number];
const ALL_SCOPES = ["analyze", "scam", "link", "letters", "usage"] as const;
type Scope = (typeof ALL_SCOPES)[number];

export function DevConsole({ lang, onNavigate }: { lang: Lang; onNavigate: (v: BvView) => void }) {
  const t = S[lang];
  const qc = useQueryClient();
  const [notice, setNotice] = useState("");
  const [label, setLabel] = useState("");
  const [scopes, setScopes] = useState<Scope[]>(["analyze", "scam", "link"]);
  const [rateLimit, setRateLimit] = useState("100");
  const [expiryDays, setExpiryDays] = useState("90");
  const [fullKey, setFullKey] = useState("");
  const [copiedKey, setCopiedKey] = useState(false);
  const [testKey, setTestKey] = useState("");
  const [endpoint, setEndpoint] = useState<Endpoint>("POST /v1/analyze");
  const [testResult, setTestResult] = useState<{ statusCode: number; responseJson: string; remainingToday: number | null } | null>(null);
  const [revokeId, setRevokeId] = useState<number | null>(null);

  const q = useQuery({ queryKey: ["dev-console"], queryFn: () => api.getDevConsole({}) });
  const invalidate = () => qc.invalidateQueries({ queryKey: ["dev-console"] });
  const onErr = (e: unknown) => setNotice(e instanceof Error ? e.message : t.error);

  const createMut = useMutation({
    mutationFn: () => api.createDevKey({
      label: label.trim(), scopes,
      rateLimitPerDay: Math.max(1, Math.min(100000, Number(rateLimit) || 100)),
      expiresInDays: Math.max(1, Math.min(365, Number(expiryDays) || 90)),
    }),
    onSuccess: async (r) => { setFullKey(r.fullKey); setTestKey(r.fullKey); setLabel(""); setNotice(""); await invalidate(); },
    onError: onErr,
  });
  const revokeMut = useMutation({
    mutationFn: (id: number) => api.revokeDevKey({ id }),
    onSuccess: async () => { setRevokeId(null); setNotice(""); await invalidate(); },
    onError: onErr,
  });
  const testMut = useMutation({
    mutationFn: () => api.runSandboxTest({ apiKey: testKey.trim(), endpoint }),
    onSuccess: async (r) => { setTestResult(r); setNotice(""); await invalidate(); },
    onError: onErr,
  });

  const data: DevData | undefined = q.data;
  const toggleScope = (sc: Scope) =>
    setScopes((prev) => prev.includes(sc) ? prev.filter((x) => x !== sc) : [...prev, sc]);

  return (
    <div className="mt-6 space-y-5">
      {notice && (
        <div role="alert" className="rounded-2xl border border-[var(--accent)] bg-[var(--surface)] p-4 text-sm leading-relaxed">
          <p className="flex items-start gap-2"><AlertTriangle size={17} aria-hidden className="mt-0.5 shrink-0 text-[var(--accent)]" />{notice}</p>
          <p className="mt-2 text-[var(--dim)]">{t.sensitiveNote}</p>
          <button type="button" className={`${ghostCls} mt-3`} onClick={() => onNavigate("control")}>
            <Gauge size={16} aria-hidden /> {t.openControl}
          </button>
        </div>
      )}

      <section className={cardCls} aria-label={t.devConsoleTitle}>
        <h3 className="flex items-center gap-2 text-lg font-bold"><KeyRound size={20} className="text-[var(--accent)]" aria-hidden /> {t.devConsoleTitle}</h3>
        <p className="mt-2 leading-relaxed text-[var(--dim)]">{t.devConsoleSub}</p>
        <h4 className="mt-5 font-bold">{t.readyTitle}</h4>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl bg-[var(--surface2)] p-4">
            <p className="font-bold text-[var(--accent)]">{t.readyNow}</p>
            <ul className="mt-2 space-y-2 text-sm leading-relaxed">
              {t.readyItems.map((x) => (
                <li key={x} className="flex items-start gap-2"><Check size={15} aria-hidden className="mt-0.5 shrink-0 text-[var(--accent)]" />{x}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl bg-[var(--surface2)] p-4">
            <p className="font-bold">{t.roadmap}</p>
            <ul className="mt-2 space-y-2 text-sm leading-relaxed text-[var(--dim)]">
              {t.roadmapItems.map((x) => (
                <li key={x} className="flex items-start gap-2"><CalendarClock size={15} aria-hidden className="mt-0.5 shrink-0" />{x}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className={cardCls} aria-label={t.mcpTitle}>
        <h3 className="flex items-center gap-2 text-lg font-bold"><FileText size={20} className="text-[var(--accent)]" aria-hidden /> {t.mcpTitle}</h3>
        <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">{t.mcpNote}</p>
        <ul className="mt-3 space-y-2">
          {MCP_TOOLS.map((tool) => (
            <li key={tool.name} className="rounded-2xl bg-[var(--surface2)] p-3">
              <p className="flex flex-wrap items-baseline justify-between gap-2">
                <code dir="ltr" className="font-mono text-sm font-bold">{tool.name}</code>
                <span className="text-xs font-semibold text-[var(--dim)]">scope: {tool.scope}</span>
              </p>
              <pre dir="ltr" className="mt-1 overflow-x-auto text-left font-mono text-xs leading-relaxed text-[var(--dim)]">{tool.input}</pre>
            </li>
          ))}
        </ul>
        <h4 className="mt-5 font-bold">{t.a2aTitle}</h4>
        <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{t.a2aNote}</p>
        <pre dir="ltr" className="mt-2 max-h-80 overflow-auto rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3 text-left font-mono text-xs leading-relaxed">{A2A_CARD}</pre>
      </section>

      {q.isLoading && <p className="text-center text-[var(--dim)]">{t.loading}</p>}
      {data && !data.isOwner && <OwnerGate lang={lang} />}
      {data?.isOwner && (
        <>
          <section className={cardCls} aria-label={t.keysTitle}>
            <h3 className="flex items-center gap-2 text-lg font-bold"><KeyRound size={20} className="text-[var(--accent)]" aria-hidden /> {t.keysTitle}</h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <label className={labelCls}>{t.keyLabel}
                <input {...FIELDS.createDevKey.label} className={inputCls} value={label} onChange={(e) => setLabel(e.target.value)} />
              </label>
              <label className={labelCls}>{t.rateLimit}
                <input aria-label={t.rateLimit} type="number" min={1} max={100000} className={inputCls} value={rateLimit} onChange={(e) => setRateLimit(e.target.value)} />
              </label>
              <label className={labelCls}>{t.expiryDays}
                <input aria-label={t.expiryDays} type="number" min={1} max={365} className={inputCls} value={expiryDays} onChange={(e) => setExpiryDays(e.target.value)} />
              </label>
            </div>
            <p className={`${labelCls} mt-4`}>{t.scopes}</p>
            <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label={t.scopes}>
              {ALL_SCOPES.map((sc) => (
                <button key={sc} type="button" aria-pressed={scopes.includes(sc)} onClick={() => toggleScope(sc)}
                  className={`${chipCls} ${scopes.includes(sc) ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]" : "border-[var(--border)]"}`}>
                  {t.scopeNames[sc]} · {sc}
                </button>
              ))}
            </div>
            <button type="button" className={`${btnCls} mt-4`} disabled={createMut.isPending || !label.trim() || scopes.length === 0}
              onClick={() => createMut.mutate()}>
              <KeyRound size={16} aria-hidden /> {t.createKey}
            </button>
            <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">{t.createKeyNote}</p>
            {fullKey && (
              <div role="alert" className="mt-4 rounded-2xl border-2 border-[var(--accent)] p-4">
                <p className="text-sm font-bold leading-relaxed">{t.keyOnce}</p>
                <p dir="ltr" className="mt-2 break-all rounded-xl bg-[var(--surface2)] p-3 text-left font-mono text-sm">{fullKey}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" className={ghostCls}
                    onClick={() => { void copyText(fullKey).then((ok) => { if (ok) { setCopiedKey(true); setTimeout(() => setCopiedKey(false), 2000); } }); }}>
                    <Copy size={15} aria-hidden /> {copiedKey ? t.copied : t.copy}
                  </button>
                  <button type="button" className={ghostCls} onClick={() => setFullKey("")}>{t.cancel}</button>
                </div>
              </div>
            )}
            {data.keys.length === 0 && <p className="mt-4 leading-relaxed text-[var(--dim)]">{t.keysEmpty}</p>}
            <ul className="mt-4 space-y-3">
              {data.keys.map((k) => (
                <li key={k.id} className="rounded-2xl border border-[var(--border)] p-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="font-bold">{k.label}</p>
                    <span className="rounded-full border border-[var(--accent)] px-3 py-1 text-xs font-bold text-[var(--accent)]">
                      {k.status === "active" ? t.keyActive : t.keyRevoked}
                    </span>
                  </div>
                  <p dir="ltr" className="mt-1 text-left font-mono text-sm text-[var(--dim)]">{k.prefix}_••••••••</p>
                  <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
                    {t.scopes}: {k.scopes.join(", ")} · {t.usedToday}: {k.usedToday}/{k.rateLimitPerDay}
                    {k.expiresAt ? ` · ${t.expires}: ${fmtDate(k.expiresAt.slice(0, 10), lang)}` : ""}
                    {` · ${t.lastUsed}: ${k.lastUsedAt ? fmtDate(k.lastUsedAt.slice(0, 10), lang) : t.never}`}
                  </p>
                  {k.status === "active" && (
                    revokeId === k.id ? (
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button type="button" className={ghostCls} disabled={revokeMut.isPending}
                          onClick={() => revokeMut.mutate(k.id)}>
                          <Trash2 size={15} aria-hidden /> {t.confirmDelete}
                        </button>
                        <button type="button" className={ghostCls} onClick={() => setRevokeId(null)}>{t.cancel}</button>
                      </div>
                    ) : (
                      <button type="button" className={`${ghostCls} mt-3`} aria-label={`${t.revoke}: ${k.label}`}
                        onClick={() => setRevokeId(k.id)}>
                        <Trash2 size={15} aria-hidden /> {t.revoke}
                      </button>
                    )
                  )}
                </li>
              ))}
            </ul>
          </section>

          <section className={cardCls} aria-label={t.sandboxTitle}>
            <h3 className="flex items-center gap-2 text-lg font-bold"><Play size={20} className="text-[var(--accent)]" aria-hidden /> {t.sandboxTitle}</h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">{t.sandboxNote}</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className={labelCls}>{t.pasteKey}
                <input {...FIELDS.runSandboxTest.apiKey} aria-label={t.pasteKey} type="password" autoComplete="off" dir="ltr"
                  className={`${inputCls} text-left font-mono`} value={testKey} onChange={(e) => setTestKey(e.target.value)} />
              </label>
              <label className={labelCls}>{t.endpoint}
                <select aria-label={t.endpoint} dir="ltr" className={`${inputCls} text-left font-mono`} value={endpoint}
                  onChange={(e) => setEndpoint(e.target.value as Endpoint)}>
                  {ENDPOINTS.map((ep) => <option key={ep} value={ep}>{ep}</option>)}
                </select>
              </label>
            </div>
            <button type="button" className={`${btnCls} mt-4`} disabled={testMut.isPending || testKey.trim().length < 10}
              onClick={() => testMut.mutate()}>
              <Play size={16} aria-hidden /> {testMut.isPending ? t.running : t.runTest}
            </button>
            {testResult && (
              <div className="mt-4">
                <p className="text-sm font-bold">
                  {t.statusCode}: {testResult.statusCode}
                  {testResult.remainingToday !== null ? ` · ${t.remaining}: ${testResult.remainingToday}` : ""}
                </p>
                <pre dir="ltr" className="mt-2 max-h-80 overflow-auto rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3 text-left font-mono text-xs leading-relaxed">{testResult.responseJson}</pre>
              </div>
            )}
          </section>

          <section className={cardCls} aria-label={t.logTitle}>
            <h3 className="flex items-center gap-2 text-lg font-bold"><ListChecks size={20} className="text-[var(--accent)]" aria-hidden /> {t.logTitle}</h3>
            {data.requests.length === 0 && <p className="mt-3 leading-relaxed text-[var(--dim)]">{t.logEmpty}</p>}
            <ul className="mt-3 space-y-2">
              {data.requests.map((r) => (
                <li key={r.id} className="flex flex-wrap items-baseline justify-between gap-2 rounded-2xl bg-[var(--surface2)] p-3 text-sm">
                  <span dir="ltr" className="font-mono">{r.endpoint}</span>
                  <span className="font-bold">{r.statusCode}</span>
                  <span className="text-[var(--dim)]">{spacePercents(r.detail)}</span>
                  <span className="text-[var(--dim)]">{new Intl.DateTimeFormat(LOCALE[lang], { dateStyle: "short", timeStyle: "short" }).format(new Date(r.createdAt))}</span>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
