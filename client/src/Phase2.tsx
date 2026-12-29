import { useMemo, useState } from "react";
import { spacePercents } from "./display-text";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle, CalendarClock, Check, Copy, FileText, Gauge, Landmark,
  Lock, LockOpen, PiggyBank, Plus, Scale, ShieldCheck, Trash2, Users, Wallet,
} from "lucide-react";
import { actionFields } from "./runtime-client";
import type { Actions } from "../../server/src/actions";
import { api, type ApiResponse } from "./api";
import { AiConsentGate, hasAiConsent, useAiConsent } from "./AiConsent";
import type { BvView } from "./MenuSlider";

const FIELDS = actionFields<typeof Actions>();

export type Lang = "ar" | "en" | "de" | "es" | "fr" | "tr";
type MoneyData = ApiResponse<typeof api, "getMoney">;
type MoneyItem = MoneyData["items"][number];
type LegalData = ApiResponse<typeof api, "getLegal">;
type LegalCase = LegalData["cases"][number];
type FamilyData = ApiResponse<typeof api, "getFamilyOverview">;
type OpenSpace = ApiResponse<typeof api, "openFamilySpace">;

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
  if (!cleaned) return null;
  const n = Number(cleaned);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 100);
}

const ar = {
  ownerOnly: "هذه الوحدة خاصة بمالك المشروع فقط. لا تُعرض أي بيانات لغير المالك.",
  loading: "جارٍ التحميل…",
  error: "حدث خطأ. حاول مرة أخرى.",
  sensitiveNote: "إجراء حساس يحكمه مركز السيطرة والكبح: قد تحتاج موافقة بشرية هناك أولًا، ثم أعد المحاولة هنا.",
  openControl: "افتح مركز السيطرة والكبح",
  add: "إضافة", save: "حفظ", cancel: "إلغاء", deleteBtn: "حذف", confirmDelete: "تأكيد الحذف النهائي؟",
  title: "العنوان", dueDate: "تاريخ الاستحقاق", note: "ملاحظة",
  // Money
  moneyTitle: "المال",
  moneySub: "فواتير واشتراكات وديون وميزانية شهرية تدخلها بنفسك أو تستخرجها من تحليلاتك. لا يوجد أي اتصال بنكي، ولا ندّعيه: الحسابات من أرقامك أنت فقط.",
  budgetTitle: "الميزانية الشهرية",
  monthlyIncome: "الدخل الشهري المتوقع", monthlyLimit: "حد الإنفاق الشهري",
  recurringMonthly: "الالتزامات المتكررة شهريًا", subscriptionsMonthly: "الاشتراكات شهريًا",
  openDebt: "ديون مفتوحة", dueSoon: "يستحق خلال 30 يومًا", overdue: "متأخر",
  budgetLeft: "المتبقي من حد الإنفاق بعد المتكرر",
  budgetFormula: "الحساب: المتكرر الشهري = الشهري + الأسبوعي×52÷12 + السنوي÷12 (المفتوح فقط، بعملة الميزانية). المتبقي = حد الإنفاق − المتكرر الشهري. العملات الأخرى تُجمع وحدها ولا تُخلط.",
  otherCurrencies: "مبالغ مفتوحة بعملات أخرى",
  addMoney: "إضافة بند مال", kind: "النوع", counterparty: "الجهة / الشركة", amount: "المبلغ",
  currency: "العملة", cadence: "التكرار", category: "التصنيف",
  kinds: { invoice: "فاتورة", subscription: "اشتراك", debt: "دين", income: "دخل", expense: "مصروف" } as Record<string, string>,
  cadences: { once: "مرة واحدة", weekly: "أسبوعي", monthly: "شهري", yearly: "سنوي" } as Record<string, string>,
  statuses: { open: "مفتوح", paid: "مدفوع", paused: "موقوف مؤقتًا" } as Record<string, string>,
  all: "الكل", markPaid: "تعليم مدفوع", reopen: "إعادة فتح", pause: "إيقاف مؤقت",
  moneyEmpty: "لا بنود بعد. أضف أول فاتورة أو اشتراك، أو استخرج مبالغ من تحليل محفوظ.",
  importTitle: "استخراج من تحليل محفوظ", chooseAnalysis: "اختر تحليلًا…", extract: "استخرج المبالغ",
  candidates: "مبالغ مقترحة — راجعها قبل الإضافة", addCandidate: "أضف هذا المبلغ",
  noCandidates: "لم نجد مبالغ واضحة في هذا التحليل.",
  duplicateWarn: "تنبيه دفع مكرر: يوجد بند مفتوح بنفس العنوان والمبلغ والعملة. لم نضف شيئًا. إن كان دفعًا جديدًا فعلًا، أكّد الإضافة.",
  confirmAddAnyway: "أكّد: أضفه رغم التكرار",
  amountRequired: "أدخل عنوانًا ومبلغًا صحيحًا أكبر من صفر.",
  dueIn: (d: number) => d < 0 ? `متأخر ${-d} يوم` : d === 0 ? "يستحق اليوم" : `بعد ${d} يوم`,
  fromAnalysis: "من تحليل محفوظ",
  // Legal
  legalTitle: "القانون والإدارة",
  legalSub: "مسار الرسالة الرسمية من الاستلام إلى المهلة والاعتراض والخطوة التالية، مع قوالب خطابات. هذا شرح وتنظيم، وليس استشارة قانونية: عند الخطر أو المهل القصيرة استشر مختصًا.",
  addCase: "قضية / رسالة رسمية جديدة", sender: "الجهة المرسلة", reference: "رقم المرجع / الملف",
  receivedDate: "تاريخ الاستلام", deadlineDate: "المهلة النهائية", nextStep: "الخطوة التالية",
  importCase: "إنشاء من تحليل محفوظ", importCaseBtn: "أنشئ القضية من التحليل",
  stages: { received: "استُلمت", reviewing: "قيد المراجعة", objection: "اعتراض", waiting: "بانتظار الرد", done: "منتهية" } as Record<string, string>,
  legalEmpty: "لا قضايا بعد. أضف أول رسالة رسمية أو أنشئ قضية من تحليل محفوظ.",
  stepsTitle: "خطوات وقائمة تحقق", addStep: "أضف خطوة", stepTitle: "عنوان الخطوة",
  saveNextStep: "حفظ الخطوة التالية",
  templatesTitle: "قوالب الخطابات",
  templateKinds: { widerspruch: "اعتراض (Widerspruch)", fristverlaengerung: "طلب تمديد مهلة", anfrage: "طلب توضيح", kuendigung: "إلغاء عقد (Kündigung)" } as Record<string, string>,
  makeTemplate: "أنشئ القالب", copy: "نسخ", copied: "نُسخ",
  templateNote: "قالب ألماني رسمي بأماكن بين [قوسين] تملؤها بنفسك. راجعه قبل الإرسال، واحتفظ بإثبات الإرسال عند وجود مهلة. ليس استشارة قانونية.",
  aiLetter: "صياغة بالذكاء الاصطناعي من التحليل المرتبط",
  aiLetterNote: "تستخدم وكيل الرسائل الحساس: قد تحتاج موافقة في مركز السيطرة أولًا.",
  deadlineIn: (d: number) => d < 0 ? `انتهت المهلة قبل ${-d} يوم` : d === 0 ? "المهلة تنتهي اليوم" : `تبقى ${d} يوم على المهلة`,
  // Family
  familyTitle: "العائلة",
  familySub: "مساحة خاصة لكل فرد برمز دخول خاص به. لا تظهر ملفات أي فرد أو مواعيده في النظرة العامة، ولا لأي فرد آخر، إلا بموافقة صريحة من داخل مساحته. لا توجد بيانات افتراضية: تبدأ فارغة تمامًا.",
  addMember: "إضافة فرد", memberName: "الاسم الظاهر", relation: "صلة القرابة (اختياري)",
  memberCode: "رمز دخول الفرد (6 أحرف فأكثر)", codeWarn: "الرمز لا يُحفظ كنص ولا يمكن استرجاعه. إن نُسي، لا تُفتح المساحة؛ الحل الوحيد حذفها من مركز السيطرة بموافقة. أعطِ الرمز لصاحبه فقط.",
  familyEmpty: "لا أفراد بعد. أضف أول فرد برمز دخول خاص به.",
  locked: "مساحة مقفلة — المحتوى لا يظهر هنا",
  sharedSummary: "وافق صاحب المساحة على إظهار ملخص",
  itemsCount: (n: number) => `${n} عنصر`, nextAppointment: "أقرب موعد",
  openSpace: "فتح المساحة", enterCode: "أدخل رمز دخول هذا الفرد", wrongCode: "رمز الدخول غير صحيح. لم يُعرض أي محتوى.",
  lockSpace: "إقفال المساحة",
  addItem: "إضافة داخل المساحة", itemKinds: { document: "مستند", appointment: "موعد", note: "ملاحظة" } as Record<string, string>,
  itemDate: "التاريخ", detail: "التفاصيل",
  spaceEmpty: "المساحة فارغة. أضف أول مستند أو موعد أو ملاحظة.",
  sharingTitle: "موافقة المشاركة",
  sharingOn: "الملخص ظاهر في النظرة العامة (العدد وأقرب موعد فقط، لا المحتوى).",
  sharingOff: "لا شيء يظهر في النظرة العامة. الإظهار يحتاج موافقة صريحة من داخل هذه المساحة.",
  enableSharing: "أوافق على إظهار الملخص", disableSharing: "إلغاء إظهار الملخص",
  deleteMember: "حذف المساحة نهائيًا",
};
type Strings = typeof ar;

const en: Strings = {
  ownerOnly: "This module is private to the project owner. No data is shown to anyone else.",
  loading: "Loading…",
  error: "Something went wrong. Try again.",
  sensitiveNote: "Sensitive action governed by the Control & Brake Center: you may need to approve it there first, then retry here.",
  openControl: "Open the Control & Brake Center",
  add: "Add", save: "Save", cancel: "Cancel", deleteBtn: "Delete", confirmDelete: "Confirm permanent deletion?",
  title: "Title", dueDate: "Due date", note: "Note",
  moneyTitle: "Money",
  moneySub: "Invoices, subscriptions, debts and a monthly budget you enter yourself or extract from your analyses. There is no bank connection and we do not claim one: every calculation comes from your own numbers.",
  budgetTitle: "Monthly budget",
  monthlyIncome: "Expected monthly income", monthlyLimit: "Monthly spending limit",
  recurringMonthly: "Recurring commitments / month", subscriptionsMonthly: "Subscriptions / month",
  openDebt: "Open debts", dueSoon: "Due within 30 days", overdue: "Overdue",
  budgetLeft: "Limit left after recurring",
  budgetFormula: "Math: monthly recurring = monthly + weekly×52÷12 + yearly÷12 (open items only, in the budget currency). Left = spending limit − monthly recurring. Other currencies are totalled separately, never mixed.",
  otherCurrencies: "Open amounts in other currencies",
  addMoney: "Add a money item", kind: "Type", counterparty: "Counterparty / company", amount: "Amount",
  currency: "Currency", cadence: "Cadence", category: "Category",
  kinds: { invoice: "Invoice", subscription: "Subscription", debt: "Debt", income: "Income", expense: "Expense" },
  cadences: { once: "One-off", weekly: "Weekly", monthly: "Monthly", yearly: "Yearly" },
  statuses: { open: "Open", paid: "Paid", paused: "Paused" },
  all: "All", markPaid: "Mark paid", reopen: "Reopen", pause: "Pause",
  moneyEmpty: "No items yet. Add your first invoice or subscription, or extract amounts from a saved analysis.",
  importTitle: "Extract from a saved analysis", chooseAnalysis: "Choose an analysis…", extract: "Extract amounts",
  candidates: "Suggested amounts — review before adding", addCandidate: "Add this amount",
  noCandidates: "No clear amounts found in this analysis.",
  duplicateWarn: "Duplicate-payment warning: an open item with the same title, amount and currency already exists. Nothing was added. If this is genuinely a new payment, confirm.",
  confirmAddAnyway: "Confirm: add despite duplicate",
  amountRequired: "Enter a title and a valid amount above zero.",
  dueIn: (d) => d < 0 ? `${-d} days overdue` : d === 0 ? "Due today" : `In ${d} days`,
  fromAnalysis: "From a saved analysis",
  legalTitle: "Legal & Administration",
  legalSub: "Track an official letter from receipt to deadline, objection and next step, with letter templates. This is explanation and organisation, not legal advice: for risk or short deadlines, ask a professional.",
  addCase: "New case / official letter", sender: "Sender / authority", reference: "Reference / file number",
  receivedDate: "Received date", deadlineDate: "Final deadline", nextStep: "Next step",
  importCase: "Create from a saved analysis", importCaseBtn: "Create case from analysis",
  stages: { received: "Received", reviewing: "Reviewing", objection: "Objection", waiting: "Awaiting reply", done: "Done" },
  legalEmpty: "No cases yet. Add your first official letter or create a case from a saved analysis.",
  stepsTitle: "Steps & checklist", addStep: "Add step", stepTitle: "Step title",
  saveNextStep: "Save next step",
  templatesTitle: "Letter templates",
  templateKinds: { widerspruch: "Objection (Widerspruch)", fristverlaengerung: "Deadline extension", anfrage: "Request clarification", kuendigung: "Cancel contract (Kündigung)" },
  makeTemplate: "Generate template", copy: "Copy", copied: "Copied",
  templateNote: "Formal German template with [bracketed] placeholders you fill in yourself. Review before sending and keep proof of sending when a deadline matters. Not legal advice.",
  aiLetter: "Draft with AI from the linked analysis",
  aiLetterNote: "Uses the sensitive letter agent: approval in the Control Center may be required first.",
  deadlineIn: (d) => d < 0 ? `Deadline passed ${-d} days ago` : d === 0 ? "Deadline ends today" : `${d} days left to deadline`,
  familyTitle: "Family",
  familySub: "A private space per member, protected by their own access code. No member's files or appointments appear in the overview, or to any other member, without explicit consent from inside their space. No default data: it starts completely empty.",
  addMember: "Add a member", memberName: "Display name", relation: "Relation (optional)",
  memberCode: "Member access code (6+ characters)", codeWarn: "The code is never stored as text and cannot be recovered. If forgotten, the space cannot be opened; the only remedy is deleting it with Control Center approval. Give the code only to its owner.",
  familyEmpty: "No members yet. Add the first member with their own access code.",
  locked: "Locked space — contents are not shown here",
  sharedSummary: "The member consented to showing a summary",
  itemsCount: (n) => `${n} items`, nextAppointment: "Next appointment",
  openSpace: "Open space", enterCode: "Enter this member's access code", wrongCode: "Wrong access code. No contents were shown.",
  lockSpace: "Lock space",
  addItem: "Add inside the space", itemKinds: { document: "Document", appointment: "Appointment", note: "Note" },
  itemDate: "Date", detail: "Details",
  spaceEmpty: "This space is empty. Add the first document, appointment or note.",
  sharingTitle: "Sharing consent",
  sharingOn: "Summary is visible in the overview (count and next appointment only, never contents).",
  sharingOff: "Nothing appears in the overview. Showing anything requires explicit consent from inside this space.",
  enableSharing: "I consent to showing the summary", disableSharing: "Stop showing the summary",
  deleteMember: "Delete space permanently",
};

const de: Strings = {
  ...en,
  ownerOnly: "Dieses Modul ist nur für den Projekteigner. Niemand sonst sieht Daten.",
  loading: "Wird geladen…", error: "Etwas ist schiefgelaufen. Bitte erneut versuchen.",
  sensitiveNote: "Sensible Aktion unter Kontrolle des Kontroll- & Bremszentrums: ggf. dort zuerst zustimmen, dann hier erneut versuchen.",
  openControl: "Kontroll- & Bremszentrum öffnen",
  add: "Hinzufügen", save: "Speichern", cancel: "Abbrechen", deleteBtn: "Löschen", confirmDelete: "Endgültiges Löschen bestätigen?",
  title: "Titel", dueDate: "Fälligkeitsdatum", note: "Notiz",
  moneyTitle: "Geld",
  moneySub: "Rechnungen, Abos, Schulden und Monatsbudget — selbst eingegeben oder aus Analysen übernommen. Keine Bankverbindung, und wir behaupten keine: Alle Berechnungen stammen aus Ihren eigenen Zahlen.",
  budgetTitle: "Monatsbudget", monthlyIncome: "Erwartetes Monatseinkommen", monthlyLimit: "Monatliches Ausgabenlimit",
  recurringMonthly: "Wiederkehrende Verpflichtungen / Monat", subscriptionsMonthly: "Abos / Monat",
  openDebt: "Offene Schulden", dueSoon: "Fällig in 30 Tagen", overdue: "Überfällig",
  budgetLeft: "Limit übrig nach Wiederkehrendem",
  budgetFormula: "Rechnung: monatlich wiederkehrend = monatlich + wöchentlich×52÷12 + jährlich÷12 (nur offen, Budgetwährung). Übrig = Limit − wiederkehrend. Andere Währungen getrennt, nie vermischt.",
  otherCurrencies: "Offene Beträge in anderen Währungen",
  addMoney: "Geldposten hinzufügen", kind: "Art", counterparty: "Gegenpartei / Firma", amount: "Betrag",
  currency: "Währung", cadence: "Rhythmus", category: "Kategorie",
  kinds: { invoice: "Rechnung", subscription: "Abo", debt: "Schuld", income: "Einkommen", expense: "Ausgabe" },
  cadences: { once: "Einmalig", weekly: "Wöchentlich", monthly: "Monatlich", yearly: "Jährlich" },
  statuses: { open: "Offen", paid: "Bezahlt", paused: "Pausiert" },
  all: "Alle", markPaid: "Als bezahlt markieren", reopen: "Wieder öffnen", pause: "Pausieren",
  moneyEmpty: "Noch keine Posten. Erste Rechnung oder Abo hinzufügen oder Beträge aus einer Analyse übernehmen.",
  importTitle: "Aus gespeicherter Analyse übernehmen", chooseAnalysis: "Analyse wählen…", extract: "Beträge übernehmen",
  candidates: "Vorgeschlagene Beträge — vor dem Hinzufügen prüfen", addCandidate: "Diesen Betrag hinzufügen",
  noCandidates: "Keine klaren Beträge in dieser Analyse gefunden.",
  duplicateWarn: "Warnung Doppelzahlung: Ein offener Posten mit gleichem Titel, Betrag und Währung existiert. Nichts hinzugefügt. Ist es wirklich neu, bestätigen.",
  confirmAddAnyway: "Bestätigen: trotz Duplikat hinzufügen",
  amountRequired: "Titel und gültigen Betrag über null eingeben.",
  dueIn: (d) => d < 0 ? `${-d} Tage überfällig` : d === 0 ? "Heute fällig" : `In ${d} Tagen`,
  fromAnalysis: "Aus gespeicherter Analyse",
  legalTitle: "Recht & Verwaltung",
  legalSub: "Behördenbrief von Eingang bis Frist, Widerspruch und nächstem Schritt verfolgen, mit Briefvorlagen. Erklärung und Organisation, keine Rechtsberatung: bei Risiko oder kurzen Fristen Fachleute fragen.",
  addCase: "Neuer Fall / Behördenbrief", sender: "Absender / Behörde", reference: "Aktenzeichen",
  receivedDate: "Eingangsdatum", deadlineDate: "Endfrist", nextStep: "Nächster Schritt",
  importCase: "Aus gespeicherter Analyse erstellen", importCaseBtn: "Fall aus Analyse erstellen",
  stages: { received: "Eingegangen", reviewing: "In Prüfung", objection: "Widerspruch", waiting: "Wartet auf Antwort", done: "Erledigt" },
  legalEmpty: "Noch keine Fälle. Ersten Behördenbrief hinzufügen oder Fall aus Analyse erstellen.",
  stepsTitle: "Schritte & Checkliste", addStep: "Schritt hinzufügen", stepTitle: "Schritttitel",
  saveNextStep: "Nächsten Schritt speichern",
  templatesTitle: "Briefvorlagen",
  templateKinds: { widerspruch: "Widerspruch", fristverlaengerung: "Fristverlängerung", anfrage: "Klärung erbitten", kuendigung: "Kündigung" },
  makeTemplate: "Vorlage erstellen", copy: "Kopieren", copied: "Kopiert",
  templateNote: "Formale deutsche Vorlage mit [Platzhaltern] zum Selbstausfüllen. Vor dem Senden prüfen, bei Frist Versandnachweis aufbewahren. Keine Rechtsberatung.",
  aiLetter: "Mit KI aus verknüpfter Analyse entwerfen",
  aiLetterNote: "Nutzt den sensiblen Brief-Agenten: Zustimmung im Kontrollzentrum ggf. zuerst nötig.",
  deadlineIn: (d) => d < 0 ? `Frist vor ${-d} Tagen abgelaufen` : d === 0 ? "Frist endet heute" : `Noch ${d} Tage bis zur Frist`,
  familyTitle: "Familie",
  familySub: "Privater Bereich pro Mitglied mit eigenem Zugangscode. Dateien und Termine erscheinen weder in der Übersicht noch für andere Mitglieder ohne ausdrückliche Zustimmung aus dem eigenen Bereich. Keine Standarddaten: startet komplett leer.",
  addMember: "Mitglied hinzufügen", memberName: "Anzeigename", relation: "Verwandtschaft (optional)",
  memberCode: "Zugangscode des Mitglieds (mind. 6 Zeichen)", codeWarn: "Der Code wird nie als Text gespeichert und ist nicht wiederherstellbar. Vergessen heißt: Bereich bleibt zu; nur Löschen mit Zustimmung im Kontrollzentrum hilft. Code nur dem Inhaber geben.",
  familyEmpty: "Noch keine Mitglieder. Erstes Mitglied mit eigenem Zugangscode hinzufügen.",
  locked: "Gesperrter Bereich — Inhalt wird hier nicht gezeigt",
  sharedSummary: "Mitglied hat der Zusammenfassung zugestimmt",
  itemsCount: (n) => `${n} Einträge`, nextAppointment: "Nächster Termin",
  openSpace: "Bereich öffnen", enterCode: "Zugangscode dieses Mitglieds eingeben", wrongCode: "Falscher Zugangscode. Kein Inhalt gezeigt.",
  lockSpace: "Bereich sperren",
  addItem: "Im Bereich hinzufügen", itemKinds: { document: "Dokument", appointment: "Termin", note: "Notiz" },
  itemDate: "Datum", detail: "Details",
  spaceEmpty: "Dieser Bereich ist leer. Erstes Dokument, Termin oder Notiz hinzufügen.",
  sharingTitle: "Freigabe-Zustimmung",
  sharingOn: "Zusammenfassung in Übersicht sichtbar (nur Anzahl und nächster Termin, nie Inhalte).",
  sharingOff: "Nichts erscheint in der Übersicht. Anzeigen braucht ausdrückliche Zustimmung aus diesem Bereich.",
  enableSharing: "Ich stimme der Zusammenfassung zu", disableSharing: "Zusammenfassung nicht mehr zeigen",
  deleteMember: "Bereich endgültig löschen",
};

const es: Strings = {
  ...en,
  ownerOnly: "Este módulo es privado del propietario. Nadie más ve datos.",
  loading: "Cargando…", error: "Algo salió mal. Inténtalo de nuevo.",
  sensitiveNote: "Acción sensible gobernada por el Centro de control y freno: quizá debas aprobarla allí primero y reintentar aquí.",
  openControl: "Abrir el Centro de control y freno",
  add: "Añadir", save: "Guardar", cancel: "Cancelar", deleteBtn: "Borrar", confirmDelete: "¿Confirmar borrado permanente?",
  title: "Título", dueDate: "Fecha de vencimiento", note: "Nota",
  moneyTitle: "Dinero",
  moneySub: "Facturas, suscripciones, deudas y presupuesto mensual que introduces tú o extraes de tus análisis. No hay conexión bancaria ni la afirmamos: todo cálculo viene de tus propios números.",
  budgetTitle: "Presupuesto mensual", monthlyIncome: "Ingresos mensuales esperados", monthlyLimit: "Límite mensual de gasto",
  recurringMonthly: "Compromisos recurrentes / mes", subscriptionsMonthly: "Suscripciones / mes",
  openDebt: "Deudas abiertas", dueSoon: "Vence en 30 días", overdue: "Vencido",
  budgetLeft: "Límite restante tras recurrentes",
  budgetFormula: "Cálculo: recurrente mensual = mensual + semanal×52÷12 + anual÷12 (solo abiertos, moneda del presupuesto). Restante = límite − recurrente. Otras monedas se suman aparte, nunca se mezclan.",
  otherCurrencies: "Importes abiertos en otras monedas",
  addMoney: "Añadir partida", kind: "Tipo", counterparty: "Contraparte / empresa", amount: "Importe",
  currency: "Moneda", cadence: "Frecuencia", category: "Categoría",
  kinds: { invoice: "Factura", subscription: "Suscripción", debt: "Deuda", income: "Ingreso", expense: "Gasto" },
  cadences: { once: "Único", weekly: "Semanal", monthly: "Mensual", yearly: "Anual" },
  statuses: { open: "Abierto", paid: "Pagado", paused: "Pausado" },
  all: "Todo", markPaid: "Marcar pagado", reopen: "Reabrir", pause: "Pausar",
  moneyEmpty: "Aún no hay partidas. Añade tu primera factura o suscripción, o extrae importes de un análisis guardado.",
  importTitle: "Extraer de un análisis guardado", chooseAnalysis: "Elige un análisis…", extract: "Extraer importes",
  candidates: "Importes sugeridos: revísalos antes de añadir", addCandidate: "Añadir este importe",
  noCandidates: "No se hallaron importes claros en este análisis.",
  duplicateWarn: "Aviso de pago duplicado: ya existe una partida abierta con mismo título, importe y moneda. No se añadió nada. Si es un pago nuevo real, confirma.",
  confirmAddAnyway: "Confirmar: añadir pese al duplicado",
  amountRequired: "Introduce título e importe válido mayor que cero.",
  dueIn: (d) => d < 0 ? `Vencido hace ${-d} días` : d === 0 ? "Vence hoy" : `En ${d} días`,
  fromAnalysis: "De un análisis guardado",
  legalTitle: "Legal y administración",
  legalSub: "Sigue una carta oficial desde la recepción hasta el plazo, la objeción y el siguiente paso, con plantillas. Es explicación y organización, no asesoría legal: ante riesgo o plazos cortos, consulta a un profesional.",
  addCase: "Nuevo caso / carta oficial", sender: "Remitente / organismo", reference: "Referencia / expediente",
  receivedDate: "Fecha de recepción", deadlineDate: "Plazo final", nextStep: "Siguiente paso",
  importCase: "Crear desde un análisis guardado", importCaseBtn: "Crear caso desde el análisis",
  stages: { received: "Recibida", reviewing: "En revisión", objection: "Objeción", waiting: "Esperando respuesta", done: "Terminado" },
  legalEmpty: "Aún no hay casos. Añade tu primera carta oficial o crea un caso desde un análisis guardado.",
  stepsTitle: "Pasos y lista de verificación", addStep: "Añadir paso", stepTitle: "Título del paso",
  saveNextStep: "Guardar siguiente paso",
  templatesTitle: "Plantillas de cartas",
  templateKinds: { widerspruch: "Objeción (Widerspruch)", fristverlaengerung: "Prórroga de plazo", anfrage: "Pedir aclaración", kuendigung: "Cancelar contrato (Kündigung)" },
  makeTemplate: "Generar plantilla", copy: "Copiar", copied: "Copiado",
  templateNote: "Plantilla formal en alemán con [marcadores] que rellenas tú. Revísala antes de enviar y guarda prueba de envío si hay plazo. No es asesoría legal.",
  aiLetter: "Redactar con IA desde el análisis vinculado",
  aiLetterNote: "Usa el agente sensible de cartas: puede requerir aprobación previa en el Centro de control.",
  deadlineIn: (d) => d < 0 ? `Plazo vencido hace ${-d} días` : d === 0 ? "El plazo termina hoy" : `Quedan ${d} días de plazo`,
  familyTitle: "Familia",
  familySub: "Un espacio privado por miembro, protegido por su propio código. Ningún archivo o cita aparece en la vista general, ni para otro miembro, sin consentimiento explícito desde su espacio. Sin datos por defecto: empieza totalmente vacío.",
  addMember: "Añadir miembro", memberName: "Nombre visible", relation: "Relación (opcional)",
  memberCode: "Código del miembro (6+ caracteres)", codeWarn: "El código nunca se guarda como texto y no puede recuperarse. Si se olvida, el espacio no se abre; solo cabe borrarlo con aprobación del Centro de control. Da el código solo a su dueño.",
  familyEmpty: "Aún no hay miembros. Añade el primero con su propio código.",
  locked: "Espacio bloqueado: el contenido no se muestra aquí",
  sharedSummary: "El miembro consintió mostrar un resumen",
  itemsCount: (n) => `${n} elementos`, nextAppointment: "Próxima cita",
  openSpace: "Abrir espacio", enterCode: "Introduce el código de este miembro", wrongCode: "Código incorrecto. No se mostró contenido.",
  lockSpace: "Bloquear espacio",
  addItem: "Añadir dentro del espacio", itemKinds: { document: "Documento", appointment: "Cita", note: "Nota" },
  itemDate: "Fecha", detail: "Detalles",
  spaceEmpty: "Este espacio está vacío. Añade el primer documento, cita o nota.",
  sharingTitle: "Consentimiento de uso compartido",
  sharingOn: "Resumen visible en la vista general (solo cantidad y próxima cita, nunca contenido).",
  sharingOff: "Nada aparece en la vista general. Mostrar algo requiere consentimiento explícito desde este espacio.",
  enableSharing: "Consiento mostrar el resumen", disableSharing: "Dejar de mostrar el resumen",
  deleteMember: "Borrar espacio permanentemente",
};

const fr: Strings = {
  ...en,
  ownerOnly: "Ce module est privé au propriétaire. Personne d'autre ne voit de données.",
  loading: "Chargement…", error: "Une erreur est survenue. Réessayez.",
  sensitiveNote: "Action sensible gouvernée par le Centre de contrôle et de freinage : approbation là-bas d'abord, puis réessayez ici.",
  openControl: "Ouvrir le Centre de contrôle et de freinage",
  add: "Ajouter", save: "Enregistrer", cancel: "Annuler", deleteBtn: "Supprimer", confirmDelete: "Confirmer la suppression définitive ?",
  title: "Titre", dueDate: "Date d'échéance", note: "Note",
  moneyTitle: "Argent",
  moneySub: "Factures, abonnements, dettes et budget mensuel saisis par vous ou extraits de vos analyses. Aucune connexion bancaire, et nous n'en prétendons pas : tout calcul vient de vos propres chiffres.",
  budgetTitle: "Budget mensuel", monthlyIncome: "Revenu mensuel attendu", monthlyLimit: "Limite mensuelle de dépenses",
  recurringMonthly: "Engagements récurrents / mois", subscriptionsMonthly: "Abonnements / mois",
  openDebt: "Dettes ouvertes", dueSoon: "Échéance sous 30 jours", overdue: "En retard",
  budgetLeft: "Limite restante après récurrents",
  budgetFormula: "Calcul : récurrent mensuel = mensuel + hebdomadaire×52÷12 + annuel÷12 (ouverts seulement, devise du budget). Restant = limite − récurrent. Autres devises totalisées à part, jamais mélangées.",
  otherCurrencies: "Montants ouverts en autres devises",
  addMoney: "Ajouter un poste", kind: "Type", counterparty: "Contrepartie / entreprise", amount: "Montant",
  currency: "Devise", cadence: "Fréquence", category: "Catégorie",
  kinds: { invoice: "Facture", subscription: "Abonnement", debt: "Dette", income: "Revenu", expense: "Dépense" },
  cadences: { once: "Unique", weekly: "Hebdomadaire", monthly: "Mensuel", yearly: "Annuel" },
  statuses: { open: "Ouvert", paid: "Payé", paused: "En pause" },
  all: "Tout", markPaid: "Marquer payé", reopen: "Rouvrir", pause: "Mettre en pause",
  moneyEmpty: "Aucun poste. Ajoutez votre première facture ou abonnement, ou extrayez des montants d'une analyse enregistrée.",
  importTitle: "Extraire d'une analyse enregistrée", chooseAnalysis: "Choisir une analyse…", extract: "Extraire les montants",
  candidates: "Montants suggérés — vérifiez avant d'ajouter", addCandidate: "Ajouter ce montant",
  noCandidates: "Aucun montant clair dans cette analyse.",
  duplicateWarn: "Alerte double paiement : un poste ouvert avec même titre, montant et devise existe. Rien n'a été ajouté. Si c'est vraiment nouveau, confirmez.",
  confirmAddAnyway: "Confirmer : ajouter malgré le doublon",
  amountRequired: "Saisissez un titre et un montant valide supérieur à zéro.",
  dueIn: (d) => d < 0 ? `En retard de ${-d} jours` : d === 0 ? "Échéance aujourd'hui" : `Dans ${d} jours`,
  fromAnalysis: "D'une analyse enregistrée",
  legalTitle: "Droit et administration",
  legalSub: "Suivez un courrier officiel de la réception au délai, à l'opposition et à la prochaine étape, avec modèles de lettres. Explication et organisation, pas un avis juridique : risque ou délais courts, consultez un professionnel.",
  addCase: "Nouveau dossier / courrier officiel", sender: "Expéditeur / administration", reference: "Référence / dossier",
  receivedDate: "Date de réception", deadlineDate: "Délai final", nextStep: "Prochaine étape",
  importCase: "Créer depuis une analyse enregistrée", importCaseBtn: "Créer le dossier depuis l'analyse",
  stages: { received: "Reçu", reviewing: "En examen", objection: "Opposition", waiting: "En attente de réponse", done: "Terminé" },
  legalEmpty: "Aucun dossier. Ajoutez votre premier courrier officiel ou créez un dossier depuis une analyse.",
  stepsTitle: "Étapes et liste de contrôle", addStep: "Ajouter une étape", stepTitle: "Titre de l'étape",
  saveNextStep: "Enregistrer la prochaine étape",
  templatesTitle: "Modèles de lettres",
  templateKinds: { widerspruch: "Opposition (Widerspruch)", fristverlaengerung: "Prolongation de délai", anfrage: "Demande d'éclaircissement", kuendigung: "Résiliation (Kündigung)" },
  makeTemplate: "Générer le modèle", copy: "Copier", copied: "Copié",
  templateNote: "Modèle allemand formel avec [espaces] à remplir vous-même. Relisez avant envoi et gardez une preuve d'envoi si un délai compte. Pas un avis juridique.",
  aiLetter: "Rédiger avec l'IA depuis l'analyse liée",
  aiLetterNote: "Utilise l'agent courriers sensible : approbation au Centre de contrôle peut être requise d'abord.",
  deadlineIn: (d) => d < 0 ? `Délai passé depuis ${-d} jours` : d === 0 ? "Délai se termine aujourd'hui" : `Plus que ${d} jours de délai`,
  familyTitle: "Famille",
  familySub: "Un espace privé par membre, protégé par son propre code. Aucun fichier ni rendez-vous n'apparaît dans l'aperçu, ni pour un autre membre, sans consentement explicite depuis son espace. Aucune donnée par défaut : départ totalement vide.",
  addMember: "Ajouter un membre", memberName: "Nom affiché", relation: "Lien (optionnel)",
  memberCode: "Code du membre (6+ caractères)", codeWarn: "Le code n'est jamais stocké en texte et ne peut pas être récupéré. Oublié, l'espace reste fermé ; seule la suppression avec approbation du Centre de contrôle reste. Donnez le code à son seul propriétaire.",
  familyEmpty: "Aucun membre. Ajoutez le premier avec son propre code.",
  locked: "Espace verrouillé — contenu non affiché ici",
  sharedSummary: "Le membre a consenti à un résumé",
  itemsCount: (n) => `${n} éléments`, nextAppointment: "Prochain rendez-vous",
  openSpace: "Ouvrir l'espace", enterCode: "Saisissez le code de ce membre", wrongCode: "Code incorrect. Aucun contenu affiché.",
  lockSpace: "Verrouiller l'espace",
  addItem: "Ajouter dans l'espace", itemKinds: { document: "Document", appointment: "Rendez-vous", note: "Note" },
  itemDate: "Date", detail: "Détails",
  spaceEmpty: "Cet espace est vide. Ajoutez le premier document, rendez-vous ou note.",
  sharingTitle: "Consentement de partage",
  sharingOn: "Résumé visible dans l'aperçu (nombre et prochain rendez-vous seulement, jamais le contenu).",
  sharingOff: "Rien n'apparaît dans l'aperçu. Tout affichage exige un consentement explicite depuis cet espace.",
  enableSharing: "Je consens à l'affichage du résumé", disableSharing: "Ne plus afficher le résumé",
  deleteMember: "Supprimer l'espace définitivement",
};

const tr: Strings = {
  ...en,
  ownerOnly: "Bu modül yalnızca proje sahibine özeldir. Başka kimse veri görmez.",
  loading: "Yükleniyor…", error: "Bir şeyler ters gitti. Tekrar deneyin.",
  sensitiveNote: "Kontrol ve Fren Merkezi'nin yönettiği hassas işlem: önce orada onay gerekebilir, sonra burada tekrar deneyin.",
  openControl: "Kontrol ve Fren Merkezini aç",
  add: "Ekle", save: "Kaydet", cancel: "İptal", deleteBtn: "Sil", confirmDelete: "Kalıcı silmeyi onaylıyor musunuz?",
  title: "Başlık", dueDate: "Vade tarihi", note: "Not",
  moneyTitle: "Para",
  moneySub: "Kendinizin girdiği veya analizlerinizden çıkardığınız faturalar, abonelikler, borçlar ve aylık bütçe. Banka bağlantısı yok ve olduğunu iddia etmiyoruz: tüm hesaplar kendi sayılarınızdan.",
  budgetTitle: "Aylık bütçe", monthlyIncome: "Beklenen aylık gelir", monthlyLimit: "Aylık harcama sınırı",
  recurringMonthly: "Aylık yinelenen yükümlülükler", subscriptionsMonthly: "Aylık abonelikler",
  openDebt: "Açık borçlar", dueSoon: "30 gün içinde vadesi dolan", overdue: "Gecikmiş",
  budgetLeft: "Yinelenen sonrası kalan sınır",
  budgetFormula: "Hesap: aylık yinelenen = aylık + haftalık×52÷12 + yıllık÷12 (yalnız açık, bütçe para birimi). Kalan = sınır − yinelenen. Diğer para birimleri ayrı toplanır, asla karıştırılmaz.",
  otherCurrencies: "Diğer para birimlerinde açık tutarlar",
  addMoney: "Para kalemi ekle", kind: "Tür", counterparty: "Karşı taraf / şirket", amount: "Tutar",
  currency: "Para birimi", cadence: "Sıklık", category: "Kategori",
  kinds: { invoice: "Fatura", subscription: "Abonelik", debt: "Borç", income: "Gelir", expense: "Gider" },
  cadences: { once: "Tek seferlik", weekly: "Haftalık", monthly: "Aylık", yearly: "Yıllık" },
  statuses: { open: "Açık", paid: "Ödendi", paused: "Duraklatıldı" },
  all: "Tümü", markPaid: "Ödendi işaretle", reopen: "Yeniden aç", pause: "Duraklat",
  moneyEmpty: "Henüz kalem yok. İlk faturanızı veya aboneliğinizi ekleyin ya da kayıtlı analizden tutar çıkarın.",
  importTitle: "Kayıtlı analizden çıkar", chooseAnalysis: "Analiz seçin…", extract: "Tutarları çıkar",
  candidates: "Önerilen tutarlar — eklemeden önce gözden geçirin", addCandidate: "Bu tutarı ekle",
  noCandidates: "Bu analizde net tutar bulunamadı.",
  duplicateWarn: "Çift ödeme uyarısı: aynı başlık, tutar ve para birimiyle açık kalem var. Hiçbir şey eklenmedi. Gerçekten yeni ödemeyse onaylayın.",
  confirmAddAnyway: "Onayla: yinelenmeye rağmen ekle",
  amountRequired: "Başlık ve sıfırdan büyük geçerli tutar girin.",
  dueIn: (d) => d < 0 ? `${-d} gün gecikmiş` : d === 0 ? "Bugün vadesi doluyor" : `${d} gün içinde`,
  fromAnalysis: "Kayıtlı analizden",
  legalTitle: "Hukuk ve İdare",
  legalSub: "Resmi yazıyı teslimden süreye, itiraza ve sonraki adıma kadar izleyin; yazı şablonlarıyla. Açıklama ve düzenlemedir, hukuki danışmanlık değildir: risk veya kısa sürede uzmana danışın.",
  addCase: "Yeni dava / resmi yazı", sender: "Gönderen / kurum", reference: "Referans / dosya no",
  receivedDate: "Teslim tarihi", deadlineDate: "Son süre", nextStep: "Sonraki adım",
  importCase: "Kayıtlı analizden oluştur", importCaseBtn: "Davayı analizden oluştur",
  stages: { received: "Teslim alındı", reviewing: "İnceleniyor", objection: "İtiraz", waiting: "Yanıt bekleniyor", done: "Tamamlandı" },
  legalEmpty: "Henüz dava yok. İlk resmi yazınızı ekleyin veya kayıtlı analizden dava oluşturun.",
  stepsTitle: "Adımlar ve kontrol listesi", addStep: "Adım ekle", stepTitle: "Adım başlığı",
  saveNextStep: "Sonraki adımı kaydet",
  templatesTitle: "Yazı şablonları",
  templateKinds: { widerspruch: "İtiraz (Widerspruch)", fristverlaengerung: "Süre uzatma", anfrage: "Açıklama isteme", kuendigung: "Sözleşme feshi (Kündigung)" },
  makeTemplate: "Şablonu oluştur", copy: "Kopyala", copied: "Kopyalandı",
  templateNote: "Kendinizin dolduracağı [yer tutuculu] resmi Almanca şablon. Göndermeden önce gözden geçirin, süre varsa gönderim kanıtını saklayın. Hukuki danışmanlık değildir.",
  aiLetter: "Bağlı analizden yapay zekâ ile taslak",
  aiLetterNote: "Hassas yazı ajanını kullanır: önce Kontrol Merkezi onayı gerekebilir.",
  deadlineIn: (d) => d < 0 ? `Süre ${-d} gün önce doldu` : d === 0 ? "Süre bugün bitiyor" : `Süreye ${d} gün kaldı`,
  familyTitle: "Aile",
  familySub: "Her üye için kendi erişim koduyla korunan özel alan. Hiçbir üyenin dosyaları veya randevuları, kendi alanından açık onay olmadan genel görünümde veya başka üyeye görünmez. Varsayılan veri yok: tamamen boş başlar.",
  addMember: "Üye ekle", memberName: "Görünen ad", relation: "Yakınlık (isteğe bağlı)",
  memberCode: "Üye erişim kodu (6+ karakter)", codeWarn: "Kod asla metin olarak saklanmaz ve kurtarılamaz. Unutulursa alan açılmaz; tek çare Kontrol Merkezi onayıyla silmektir. Kodu yalnızca sahibine verin.",
  familyEmpty: "Henüz üye yok. İlk üyeyi kendi erişim koduyla ekleyin.",
  locked: "Kilitli alan — içerik burada gösterilmez",
  sharedSummary: "Üye özet gösterimine onay verdi",
  itemsCount: (n) => `${n} öğe`, nextAppointment: "Sonraki randevu",
  openSpace: "Alanı aç", enterCode: "Bu üyenin erişim kodunu girin", wrongCode: "Yanlış erişim kodu. İçerik gösterilmedi.",
  lockSpace: "Alanı kilitle",
  addItem: "Alan içine ekle", itemKinds: { document: "Belge", appointment: "Randevu", note: "Not" },
  itemDate: "Tarih", detail: "Ayrıntılar",
  spaceEmpty: "Bu alan boş. İlk belge, randevu veya notu ekleyin.",
  sharingTitle: "Paylaşım onayı",
  sharingOn: "Özet genel görünümde görünür (yalnız sayı ve sonraki randevu, asla içerik).",
  sharingOff: "Genel görünümde hiçbir şey görünmez. Göstermek, bu alandan açık onay gerektirir.",
  enableSharing: "Özetin gösterilmesine onay veriyorum", disableSharing: "Özeti göstermeyi durdur",
  deleteMember: "Alanı kalıcı sil",
};

const S: Record<Lang, Strings> = { ar, en, de, es, fr, tr };

const inputCls = "mt-1 w-full min-h-11 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-base";
const labelCls = "block text-sm font-semibold";
const cardCls = "rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6";
const btnCls = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-5 py-2.5 font-bold text-[var(--on-accent)] disabled:opacity-40";
const ghostCls = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[var(--border)] px-4 py-2 text-sm font-semibold disabled:opacity-40";

function Shell({ lang, icon: Icon, title, sub, notice, onNavigate, children }: {
  lang: Lang; icon: typeof Wallet; title: string; sub: string; notice: string;
  onNavigate: (v: BvView) => void; children: React.ReactNode;
}) {
  const t = S[lang];
  return (
    <div className="bv-module-page py-6">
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

type MoneyKind = "invoice" | "subscription" | "debt" | "income" | "expense";
type Candidate = ApiResponse<typeof api, "moneyCandidatesFromAnalysis">["candidates"][number];

export function Money({ lang, onNavigate }: { lang: Lang; onNavigate: (v: BvView) => void }) {
  const t = S[lang];
  const qc = useQueryClient();
  const [notice, setNotice] = useState("");
  const [filter, setFilter] = useState<string>("all");
  const [kind, setKind] = useState<MoneyKind>("invoice");
  const [title, setTitle] = useState("");
  const [counterparty, setCounterparty] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("EUR");
  const [dueDate, setDueDate] = useState("");
  const [cadence, setCadence] = useState<"once" | "weekly" | "monthly" | "yearly">("once");
  const [category, setCategory] = useState("");
  const [income, setIncome] = useState<string | null>(null);
  const [limit, setLimit] = useState<string | null>(null);
  const [analysisId, setAnalysisId] = useState("");
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [dupPayload, setDupPayload] = useState<Parameters<typeof api.addMoneyItem>[0] | null>(null);
  const [dupItem, setDupItem] = useState<MoneyItem | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const q = useQuery({ queryKey: ["money"], queryFn: () => api.getMoney({}) });
  const invalidate = () => qc.invalidateQueries({ queryKey: ["money"] });
  const onErr = (e: unknown) => setNotice(e instanceof Error ? e.message : t.error);

  const addMut = useMutation({
    mutationFn: (args: Parameters<typeof api.addMoneyItem>[0]) => api.addMoneyItem(args),
    onSuccess: async (r, args) => {
      if (!r.created && r.duplicate) {
        setDupPayload(args); setDupItem(r.duplicate); setNotice("");
        return;
      }
      setDupPayload(null); setDupItem(null); setNotice("");
      setTitle(""); setCounterparty(""); setAmount(""); setDueDate(""); setCategory("");
      await invalidate();
    },
    onError: onErr,
  });
  const statusMut = useMutation({
    mutationFn: (args: { id: number; status: "open" | "paid" | "paused" }) => api.updateMoneyItemStatus(args),
    onSuccess: async () => { setNotice(""); await invalidate(); },
    onError: onErr,
  });
  const deleteMut = useMutation({
    mutationFn: (id: number) => api.deleteMoneyItem({ id }),
    onSuccess: async () => { setDeleteId(null); setNotice(""); await invalidate(); },
    onError: onErr,
  });
  const budgetMut = useMutation({
    mutationFn: (args: { monthlyIncomeCents: number; monthlyLimitCents: number; currency: "EUR" | "USD" | "GBP" | "CHF" | "SAR" | "AED" | "TRY" }) => api.setBudget(args),
    onSuccess: async () => { setNotice(""); await invalidate(); },
    onError: onErr,
  });
  const extractMut = useMutation({
    mutationFn: (id: number) => api.moneyCandidatesFromAnalysis({ analysisId: id }),
    onSuccess: (r) => { setCandidates(r.candidates); setNotice(r.candidates.length ? "" : t.noCandidates); },
    onError: onErr,
  });

  const data = q.data;
  const stats = useMemo(() => {
    const items = data?.items ?? [];
    const cur = data?.budget.currency ?? "EUR";
    const open = items.filter((i) => i.status === "open");
    const monthlyEq = (i: MoneyItem) =>
      i.cadence === "monthly" ? i.amountCents
      : i.cadence === "weekly" ? Math.round(i.amountCents * 52 / 12)
      : i.cadence === "yearly" ? Math.round(i.amountCents / 12) : 0;
    const recurring = open.filter((i) => i.currency === cur && i.kind !== "income")
      .reduce((s, i) => s + monthlyEq(i), 0);
    const subs = open.filter((i) => i.currency === cur && i.kind === "subscription")
      .reduce((s, i) => s + monthlyEq(i), 0);
    const debt = open.filter((i) => i.currency === cur && i.kind === "debt")
      .reduce((s, i) => s + i.amountCents, 0);
    const dueSoonItems = open.filter((i) => {
      const d = daysUntil(i.dueDate);
      return i.currency === cur && i.kind !== "income" && d !== null && d >= 0 && d <= 30;
    });
    const overdueItems = open.filter((i) => {
      const d = daysUntil(i.dueDate);
      return i.kind !== "income" && d !== null && d < 0;
    });
    const others = new Map<string, number>();
    for (const i of open) {
      if (i.currency !== cur && i.kind !== "income") others.set(i.currency, (others.get(i.currency) ?? 0) + i.amountCents);
    }
    return {
      cur, recurring, subs, debt,
      dueSoon: dueSoonItems.reduce((s, i) => s + i.amountCents, 0),
      overdueCount: overdueItems.length,
      left: (data?.budget.monthlyLimitCents ?? 0) - recurring,
      others: [...others.entries()],
    };
  }, [data]);

  if (q.isLoading) return <p className="py-16 text-center text-[var(--dim)]">{t.loading}</p>;

  const submitAdd = () => {
    const cents = parseAmountInput(amount);
    if (!title.trim() || cents === null || cents <= 0) { setNotice(t.amountRequired); return; }
    addMut.mutate({
      kind, title: title.trim(), counterparty: counterparty.trim(), amountCents: cents,
      currency: currency as "EUR", dueDate, cadence, category: category.trim(), note: "",
      analysisId: null, confirmDuplicate: false,
    });
  };

  const visible = (data?.items ?? []).filter((i) => filter === "all" || i.kind === filter);

  return (
    <Shell lang={lang} icon={Wallet} title={t.moneyTitle} sub={t.moneySub} notice={notice} onNavigate={onNavigate}>
      {!data?.isOwner ? <OwnerGate lang={lang} /> : (
        <>
          <section className={cardCls} aria-label={t.budgetTitle}>
            <h3 className="flex items-center gap-2 text-xl font-bold"><PiggyBank size={21} aria-hidden className="text-[var(--accent)]" />{t.budgetTitle}</h3>
            <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-3">
              {[
                [t.recurringMonthly, fmtMoney(stats.recurring, stats.cur, lang)],
                [t.subscriptionsMonthly, fmtMoney(stats.subs, stats.cur, lang)],
                [t.openDebt, fmtMoney(stats.debt, stats.cur, lang)],
                [t.dueSoon, fmtMoney(stats.dueSoon, stats.cur, lang)],
                [t.overdue, String(stats.overdueCount)],
                [t.budgetLeft, fmtMoney(stats.left, stats.cur, lang)],
              ].map(([label, value]) => (
                <div key={label} className="rounded-2xl border border-[var(--border)] p-3 text-center">
                  <p className="text-lg font-bold" dir="ltr">{value}</p>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--dim)]">{label}</p>
                </div>
              ))}
            </div>
            {stats.others.length > 0 && (
              <p className="mt-3 text-sm text-[var(--dim)]">
                {t.otherCurrencies}: {stats.others.map(([c, v]) => fmtMoney(v, c, lang)).join(" · ")}
              </p>
            )}
            <p className="mt-3 text-sm leading-relaxed text-[var(--dim)]">{t.budgetFormula}</p>
            <form className="mt-4 grid gap-3 sm:grid-cols-3" onSubmit={(e) => {
              e.preventDefault();
              budgetMut.mutate({
                monthlyIncomeCents: parseAmountInput(income ?? String(data.budget.monthlyIncomeCents / 100)) ?? 0,
                monthlyLimitCents: parseAmountInput(limit ?? String(data.budget.monthlyLimitCents / 100)) ?? 0,
                currency: data.budget.currency as "EUR",
              });
            }}>
              <label className={labelCls}>{t.monthlyIncome}
                <input aria-label={t.monthlyIncome} inputMode="decimal" dir="ltr" className={inputCls}
                  value={income ?? String(data.budget.monthlyIncomeCents / 100)}
                  onChange={(e) => setIncome(e.target.value)} />
              </label>
              <label className={labelCls}>{t.monthlyLimit}
                <input aria-label={t.monthlyLimit} inputMode="decimal" dir="ltr" className={inputCls}
                  value={limit ?? String(data.budget.monthlyLimitCents / 100)}
                  onChange={(e) => setLimit(e.target.value)} />
              </label>
              <div className="flex items-end">
                <button type="submit" className={`${btnCls} w-full`} disabled={budgetMut.isPending}>{t.save}</button>
              </div>
            </form>
          </section>

          <section className={cardCls} aria-label={t.addMoney}>
            <h3 className="flex items-center gap-2 text-xl font-bold"><Plus size={21} aria-hidden className="text-[var(--accent)]" />{t.addMoney}</h3>
            <form className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); submitAdd(); }}>
              <label className={labelCls}>{t.kind}
                <select aria-label={t.kind} className={inputCls} value={kind} onChange={(e) => setKind(e.target.value as MoneyKind)}>
                  {(Object.keys(t.kinds) as MoneyKind[]).map((k) => <option key={k} value={k}>{t.kinds[k]}</option>)}
                </select>
              </label>
              <label className={labelCls}>{t.title}
                <input aria-label={t.title} {...FIELDS.addMoneyItem.title} className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} />
              </label>
              <label className={labelCls}>{t.counterparty}
                <input aria-label={t.counterparty} {...FIELDS.addMoneyItem.counterparty} className={inputCls} value={counterparty} onChange={(e) => setCounterparty(e.target.value)} />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className={labelCls}>{t.amount}
                  <input aria-label={t.amount} inputMode="decimal" dir="ltr" className={inputCls} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" />
                </label>
                <label className={labelCls}>{t.currency}
                  <select aria-label={t.currency} className={inputCls} value={currency} onChange={(e) => setCurrency(e.target.value)}>
                    {["EUR", "USD", "GBP", "CHF", "SAR", "AED", "TRY"].map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </label>
              </div>
              <label className={labelCls}>{t.dueDate}
                <input aria-label={t.dueDate} type="date" dir="ltr" className={inputCls} value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
              </label>
              <label className={labelCls}>{t.cadence}
                <select aria-label={t.cadence} className={inputCls} value={cadence} onChange={(e) => setCadence(e.target.value as typeof cadence)}>
                  {Object.keys(t.cadences).map((c) => <option key={c} value={c}>{t.cadences[c]}</option>)}
                </select>
              </label>
              <label className={labelCls}>{t.category}
                <input aria-label={t.category} {...FIELDS.addMoneyItem.category} className={inputCls} value={category} onChange={(e) => setCategory(e.target.value)} />
              </label>
              <div className="flex items-end">
                <button type="submit" className={`${btnCls} w-full`} disabled={addMut.isPending}><Plus size={17} aria-hidden />{t.add}</button>
              </div>
            </form>
            {dupItem && dupPayload && (
              <div role="alert" className="mt-4 rounded-2xl border border-[var(--warn)] p-4 text-sm leading-relaxed">
                <p className="flex items-start gap-2 font-semibold">
                  <AlertTriangle size={17} aria-hidden className="mt-0.5 shrink-0" />
                  {t.duplicateWarn}
                </p>
                <p className="mt-2">{dupItem.title} · <span dir="ltr">{fmtMoney(dupItem.amountCents, dupItem.currency, lang)}</span> · {fmtDate(dupItem.dueDate, lang)}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" className={btnCls} disabled={addMut.isPending}
                    onClick={() => addMut.mutate({ ...dupPayload, confirmDuplicate: true })}>{t.confirmAddAnyway}</button>
                  <button type="button" className={ghostCls} onClick={() => { setDupItem(null); setDupPayload(null); }}>{t.cancel}</button>
                </div>
              </div>
            )}
          </section>

          <section className={cardCls} aria-label={t.importTitle}>
            <h3 className="flex items-center gap-2 text-xl font-bold"><FileText size={21} aria-hidden className="text-[var(--accent)]" />{t.importTitle}</h3>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <select aria-label={t.chooseAnalysis} className={`${inputCls} mt-0 flex-1`} value={analysisId} onChange={(e) => setAnalysisId(e.target.value)}>
                <option value="">{t.chooseAnalysis}</option>
                {data.analyses.map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}
              </select>
              <button type="button" className={btnCls} disabled={!analysisId || extractMut.isPending}
                onClick={() => extractMut.mutate(Number(analysisId))}>{t.extract}</button>
            </div>
            {candidates.length > 0 && (
              <div className="mt-4">
                <p className="text-sm font-semibold">{t.candidates}</p>
                <ul className="mt-2 space-y-2">
                  {candidates.map((c, i) => (
                    <li key={`${c.title}-${i}`} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border)] p-3">
                      <span className="min-w-0">
                        <span className="block font-semibold">{spacePercents(c.title)}</span>
                        <span className="block text-sm text-[var(--dim)]">
                          <span dir="ltr">{fmtMoney(c.amountCents, c.currency, lang)}</span>
                          {c.dueDate ? ` · ${fmtDate(c.dueDate, lang)}` : ""}
                        </span>
                      </span>
                      <button type="button" className={ghostCls} disabled={addMut.isPending} onClick={() => addMut.mutate({
                        kind: "invoice", title: c.title, counterparty: "", amountCents: c.amountCents,
                        currency: c.currency as "EUR", dueDate: c.dueDate ?? "", cadence: "once",
                        category: "", note: c.detail, analysisId: Number(analysisId) || null, confirmDuplicate: false,
                      })}>{t.addCandidate}</button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          <section aria-label={t.moneyTitle}>
            <div className="flex flex-wrap gap-2" role="group" aria-label={t.kind}>
              {["all", ...Object.keys(t.kinds)].map((k) => (
                <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)}
                  className={`min-h-11 rounded-full border px-4 py-2 text-sm font-semibold ${filter === k ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]" : "border-[var(--border)]"}`}>
                  {k === "all" ? t.all : t.kinds[k]}
                </button>
              ))}
            </div>
            {visible.length === 0 ? (
              <p className={`${cardCls} mt-4 text-center text-[var(--dim)]`}>{t.moneyEmpty}</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {visible.map((i) => {
                  const d = daysUntil(i.dueDate);
                  return (
                    <li key={i.id} className={cardCls}>
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-bold">{spacePercents(i.title)}</p>
                          <p className="mt-1 text-sm text-[var(--dim)]">
                            {t.kinds[i.kind]} · {t.cadences[i.cadence]} · {t.statuses[i.status]}
                            {i.counterparty ? ` · ${i.counterparty}` : ""}
                            {i.category ? ` · ${i.category}` : ""}
                            {i.analysisId ? ` · ${t.fromAnalysis}` : ""}
                          </p>
                          {i.dueDate && (
                            <p className={`mt-1 flex items-center gap-1.5 text-sm font-semibold ${d !== null && d < 0 && i.status === "open" ? "text-red-600" : "text-[var(--dim)]"}`}>
                              <CalendarClock size={15} aria-hidden /> {fmtDate(i.dueDate, lang)}
                              {i.status === "open" && d !== null ? ` · ${t.dueIn(d)}` : ""}
                            </p>
                          )}
                        </div>
                        <p className="text-xl font-bold" dir="ltr">{fmtMoney(i.amountCents, i.currency, lang)}</p>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {i.status !== "paid" && (
                          <button type="button" className={ghostCls} disabled={statusMut.isPending}
                            onClick={() => statusMut.mutate({ id: i.id, status: "paid" })}>
                            <Check size={15} aria-hidden />{t.markPaid}
                          </button>
                        )}
                        {i.status === "paid" && (
                          <button type="button" className={ghostCls} disabled={statusMut.isPending}
                            onClick={() => statusMut.mutate({ id: i.id, status: "open" })}>{t.reopen}</button>
                        )}
                        {i.status === "open" && (
                          <button type="button" className={ghostCls} disabled={statusMut.isPending}
                            onClick={() => statusMut.mutate({ id: i.id, status: "paused" })}>{t.pause}</button>
                        )}
                        {i.status === "paused" && (
                          <button type="button" className={ghostCls} disabled={statusMut.isPending}
                            onClick={() => statusMut.mutate({ id: i.id, status: "open" })}>{t.reopen}</button>
                        )}
                        {deleteId === i.id ? (
                          <>
                            <button type="button" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-red-700 px-4 py-2 text-sm font-bold text-white"
                              disabled={deleteMut.isPending} onClick={() => deleteMut.mutate(i.id)}>{t.confirmDelete}</button>
                            <button type="button" className={ghostCls} onClick={() => setDeleteId(null)}>{t.cancel}</button>
                          </>
                        ) : (
                          <button type="button" className={ghostCls} aria-label={`${t.deleteBtn}: ${i.title}`}
                            onClick={() => setDeleteId(i.id)}><Trash2 size={15} aria-hidden />{t.deleteBtn}</button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      )}
    </Shell>
  );
}

type Stage = "received" | "reviewing" | "objection" | "waiting" | "done";
type TemplateKind = "widerspruch" | "fristverlaengerung" | "anfrage" | "kuendigung";
const STAGE_ORDER: Stage[] = ["received", "reviewing", "objection", "waiting", "done"];

function letterTemplate(kind: TemplateKind, c: LegalCase): { subject: string; body: string } {
  const ref = c.reference || "[Aktenzeichen / Referenznummer]";
  const sender = c.sender || "[Name der Behörde / Firma]";
  const deadline = c.deadlineDate || "[Fristdatum]";
  const subjects: Record<TemplateKind, string> = {
    widerspruch: `Widerspruch gegen Ihren Bescheid / Ihre Rechnung – ${ref}`,
    fristverlaengerung: `Antrag auf Fristverlängerung – ${ref}`,
    anfrage: `Bitte um Klärung – ${ref}`,
    kuendigung: `Kündigung meines Vertrags – ${ref}`,
  };
  const middles: Record<TemplateKind, string> = {
    widerspruch: `hiermit lege ich fristgerecht Widerspruch gegen Ihren Bescheid / Ihre Rechnung mit dem Aktenzeichen ${ref} ein.\n\nBegründung: [Begründung hier eintragen – nur Tatsachen, die Sie belegen können.]\n\nIch bitte um eine schriftliche Entscheidung und, falls zutreffend, um Aussetzung der Vollziehung bis zur Entscheidung über diesen Widerspruch.`,
    fristverlaengerung: `bezugnehmend auf Ihr Schreiben mit dem Aktenzeichen ${ref} und der Frist bis zum ${deadline} bitte ich höflich um eine Verlängerung der Frist bis zum [neues Datum].\n\nGrund: [kurzen, ehrlichen Grund eintragen.]\n\nIch bitte um schriftliche Bestätigung der neuen Frist.`,
    anfrage: `bezugnehmend auf Ihr Schreiben mit dem Aktenzeichen ${ref} bitte ich um Klärung der folgenden Punkte:\n\n1. [Frage 1]\n2. [Frage 2]\n\nIch bitte um eine schriftliche Antwort bis zum [Datum].`,
    kuendigung: `hiermit kündige ich meinen Vertrag mit der Referenz ${ref} zum nächstmöglichen Zeitpunkt.\n\nIch bitte um eine schriftliche Kündigungsbestätigung mit dem genauen Enddatum. Ein erteiltes SEPA-Lastschriftmandat widerrufe ich mit Wirkung zum Vertragsende.`,
  };
  const body = [
    "[Ihr vollständiger Name]",
    "[Ihre Straße und Hausnummer]",
    "[PLZ und Ort]",
    "",
    sender,
    "[Straße und Hausnummer des Empfängers]",
    "[PLZ und Ort des Empfängers]",
    "",
    "[Ort], [Datum]",
    "",
    `Betreff: ${subjects[kind]}`,
    "",
    "Sehr geehrte Damen und Herren,",
    "",
    middles[kind],
    "",
    "Mit freundlichen Grüßen",
    "",
    "[Unterschrift]",
    "[Ihr Name in Druckbuchstaben]",
  ].join("\n");
  return { subject: subjects[kind], body };
}

export function Legal({ lang, onNavigate }: { lang: Lang; onNavigate: (v: BvView) => void }) {
  const aiConsent = useAiConsent();
  const t = S[lang];
  const qc = useQueryClient();
  const [notice, setNotice] = useState("");
  const [title, setTitle] = useState("");
  const [sender, setSender] = useState("");
  const [reference, setReference] = useState("");
  const [receivedDate, setReceivedDate] = useState("");
  const [deadlineDate, setDeadlineDate] = useState("");
  const [nextStep, setNextStep] = useState("");
  const [analysisId, setAnalysisId] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [stepTitle, setStepTitle] = useState("");
  const [stepDue, setStepDue] = useState("");
  const [nextStepDraft, setNextStepDraft] = useState<string | null>(null);
  const [templateKind, setTemplateKind] = useState<TemplateKind>("widerspruch");
  const [template, setTemplate] = useState<{ subject: string; body: string } | null>(null);
  const [aiLetter, setAiLetter] = useState<{ subject: string; body: string; explanation: string; checklist: string[] } | null>(null);
  const [copied, setCopied] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const q = useQuery({ queryKey: ["legal"], queryFn: () => api.getLegal({}) });
  const invalidate = () => qc.invalidateQueries({ queryKey: ["legal"] });
  const onErr = (e: unknown) => setNotice(e instanceof Error ? e.message : t.error);

  const addMut = useMutation({
    mutationFn: (args: Parameters<typeof api.addLegalCase>[0]) => api.addLegalCase(args),
    onSuccess: async (r) => {
      setNotice(""); setTitle(""); setSender(""); setReference(""); setReceivedDate("");
      setDeadlineDate(""); setNextStep(""); setSelectedId(r.id);
      await invalidate();
    },
    onError: onErr,
  });
  const updateMut = useMutation({
    mutationFn: (args: Parameters<typeof api.updateLegalCase>[0]) => api.updateLegalCase(args),
    onSuccess: async () => { setNotice(""); setNextStepDraft(null); await invalidate(); },
    onError: onErr,
  });
  const stepMut = useMutation({
    mutationFn: async (args: { caseId: number; title: string; dueDate: string }) => api.addLegalStep(args),
    onSuccess: async () => { setStepTitle(""); setStepDue(""); await invalidate(); },
    onError: onErr,
  });
  const toggleMut = useMutation({
    mutationFn: (args: { id: number; done: boolean }) => api.toggleLegalStep(args),
    onSuccess: invalidate,
    onError: onErr,
  });
  const deleteMut = useMutation({
    mutationFn: (id: number) => api.deleteLegalCase({ id }),
    onSuccess: async () => { setDeleteId(null); setSelectedId(null); setNotice(""); await invalidate(); },
    onError: onErr,
  });
  const aiMut = useMutation({
    mutationFn: (args: { analysisId: number; kind: TemplateKind }) =>
      api.generateLetter({
        analysisId: args.analysisId, kind: args.kind, language: lang, country: "de",
        senderName: "", senderAddress: "", recipientName: "", recipientAddress: "", note: "", aiConsent: hasAiConsent(),
      }),
    onSuccess: (r) => { setAiLetter(r.letter); setNotice(""); },
    onError: onErr,
  });

  if (q.isLoading) return <p className="py-16 text-center text-[var(--dim)]">{t.loading}</p>;
  const data = q.data;
  const selected = data?.cases.find((c) => c.id === selectedId) ?? data?.cases[0] ?? null;

  return (
    <Shell lang={lang} icon={Scale} title={t.legalTitle} sub={t.legalSub} notice={notice} onNavigate={onNavigate}>
      {!data?.isOwner ? <OwnerGate lang={lang} /> : (
        <>
          <section className={cardCls} aria-label={t.addCase}>
            <h3 className="flex items-center gap-2 text-xl font-bold"><Landmark size={21} aria-hidden className="text-[var(--accent)]" />{t.addCase}</h3>
            <form className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={(e) => {
              e.preventDefault();
              if (!title.trim()) { setNotice(t.amountRequired); return; }
              addMut.mutate({
                title: title.trim(), sender: sender.trim(), reference: reference.trim(),
                receivedDate, deadlineDate, nextStep: nextStep.trim(), note: "", analysisId: null,
              });
            }}>
              <label className={labelCls}>{t.title}
                <input aria-label={t.title} {...FIELDS.addLegalCase.title} className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} />
              </label>
              <label className={labelCls}>{t.sender}
                <input aria-label={t.sender} {...FIELDS.addLegalCase.sender} className={inputCls} value={sender} onChange={(e) => setSender(e.target.value)} />
              </label>
              <label className={labelCls}>{t.reference}
                <input aria-label={t.reference} {...FIELDS.addLegalCase.reference} dir="ltr" className={inputCls} value={reference} onChange={(e) => setReference(e.target.value)} />
              </label>
              <label className={labelCls}>{t.nextStep}
                <input aria-label={t.nextStep} {...FIELDS.addLegalCase.nextStep} className={inputCls} value={nextStep} onChange={(e) => setNextStep(e.target.value)} />
              </label>
              <label className={labelCls}>{t.receivedDate}
                <input aria-label={t.receivedDate} type="date" dir="ltr" className={inputCls} value={receivedDate} onChange={(e) => setReceivedDate(e.target.value)} />
              </label>
              <label className={labelCls}>{t.deadlineDate}
                <input aria-label={t.deadlineDate} type="date" dir="ltr" className={inputCls} value={deadlineDate} onChange={(e) => setDeadlineDate(e.target.value)} />
              </label>
              <div className="flex items-end sm:col-span-2">
                <button type="submit" className={`${btnCls} w-full sm:w-auto`} disabled={addMut.isPending}><Plus size={17} aria-hidden />{t.add}</button>
              </div>
            </form>
            <div className="mt-5 border-t border-[var(--border)] pt-4">
              <p className="text-sm font-semibold">{t.importCase}</p>
              <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                <select aria-label={t.chooseAnalysis} className={`${inputCls} mt-0 flex-1`} value={analysisId} onChange={(e) => setAnalysisId(e.target.value)}>
                  <option value="">{t.chooseAnalysis}</option>
                  {data.analyses.map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}
                </select>
                <button type="button" className={btnCls} disabled={!analysisId || addMut.isPending}
                  onClick={() => addMut.mutate({
                    title: "", sender: "", reference: "", receivedDate: "", deadlineDate: "",
                    nextStep: "", note: "", analysisId: Number(analysisId),
                  })}>{t.importCaseBtn}</button>
              </div>
            </div>
          </section>

          {data.cases.length === 0 ? (
            <p className={`${cardCls} text-center text-[var(--dim)]`}>{t.legalEmpty}</p>
          ) : (
            <section aria-label={t.legalTitle} className="space-y-3">
              {data.cases.map((c) => {
                const d = daysUntil(c.deadlineDate);
                const isSel = selected?.id === c.id;
                return (
                  <article key={c.id} className={`${cardCls} ${isSel ? "border-[var(--accent)]" : ""}`}>
                    <button type="button" className="w-full text-start" aria-pressed={isSel}
                      onClick={() => { setSelectedId(c.id); setTemplate(null); setAiLetter(null); setNextStepDraft(null); }}>
                      <span className="flex flex-wrap items-start justify-between gap-2">
                        <span className="font-bold">{spacePercents(c.title)}</span>
                        <span className="rounded-full border border-[var(--accent)] px-3 py-1 text-xs font-bold text-[var(--accent)]">{t.stages[c.stage]}</span>
                      </span>
                      <span className="mt-1 block text-sm text-[var(--dim)]">
                        {c.sender}{c.reference ? ` · ${c.reference}` : ""}
                        {c.receivedDate ? ` · ${t.receivedDate}: ${fmtDate(c.receivedDate, lang)}` : ""}
                      </span>
                      {c.deadlineDate && (
                        <span className={`mt-1 flex items-center gap-1.5 text-sm font-semibold ${d !== null && d < 0 && c.stage !== "done" ? "text-red-600" : "text-[var(--dim)]"}`}>
                          <CalendarClock size={15} aria-hidden />
                          {t.deadlineDate}: {fmtDate(c.deadlineDate, lang)}{d !== null && c.stage !== "done" ? ` · ${t.deadlineIn(d)}` : ""}
                        </span>
                      )}
                      {c.nextStep && <span className="mt-1 block text-sm">{t.nextStep}: {c.nextStep}</span>}
                    </button>
                    <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label={t.stages[c.stage]}>
                      {STAGE_ORDER.map((s, idx) => {
                        const activeIdx = STAGE_ORDER.indexOf(c.stage);
                        return (
                          <button key={s} type="button" aria-pressed={c.stage === s}
                            disabled={updateMut.isPending}
                            onClick={() => updateMut.mutate({ id: c.id, stage: s })}
                            className={`min-h-11 rounded-full border px-3 py-2 text-xs font-bold ${idx <= activeIdx ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]" : "border-[var(--border)] text-[var(--dim)]"}`}>
                            {idx + 1}. {t.stages[s]}
                          </button>
                        );
                      })}
                    </div>
                  </article>
                );
              })}
            </section>
          )}

          {selected && (
            <section className={cardCls} aria-label={selected.title}>
              <h3 className="text-xl font-bold">{spacePercents(selected.title)}</h3>
              <form className="mt-4 flex flex-col gap-2 sm:flex-row" onSubmit={(e) => {
                e.preventDefault();
                updateMut.mutate({ id: selected.id, nextStep: (nextStepDraft ?? selected.nextStep).trim() });
              }}>
                <label className={`${labelCls} flex-1`}>{t.nextStep}
                  <input aria-label={t.nextStep} {...FIELDS.updateLegalCase.nextStep} className={inputCls}
                    value={nextStepDraft ?? selected.nextStep}
                    onChange={(e) => setNextStepDraft(e.target.value)} />
                </label>
                <div className="flex items-end">
                  <button type="submit" className={btnCls} disabled={updateMut.isPending}>{t.saveNextStep}</button>
                </div>
              </form>

              <h4 className="mt-6 font-bold">{t.stepsTitle}</h4>
              {selected.steps.length > 0 && (
                <ul className="mt-2 space-y-2">
                  {selected.steps.map((s) => (
                    <li key={s.id}>
                      <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-2xl border border-[var(--border)] p-3">
                        <input type="checkbox" className="h-5 w-5 shrink-0" checked={s.done}
                          aria-label={s.title}
                          onChange={(e) => toggleMut.mutate({ id: s.id, done: e.target.checked })} />
                        <span className={s.done ? "line-through opacity-60" : ""}>
                          {spacePercents(s.title)}{s.dueDate ? ` · ${fmtDate(s.dueDate, lang)}` : ""}
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
              )}
              <form className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto_auto]" onSubmit={(e) => {
                e.preventDefault();
                if (!stepTitle.trim()) return;
                stepMut.mutate({ caseId: selected.id, title: stepTitle.trim(), dueDate: stepDue });
              }}>
                <input aria-label={t.stepTitle} {...FIELDS.addLegalStep.title} className={`${inputCls} mt-0`}
                  placeholder={t.stepTitle} value={stepTitle} onChange={(e) => setStepTitle(e.target.value)} />
                <input aria-label={t.dueDate} type="date" dir="ltr" className={`${inputCls} mt-0`}
                  value={stepDue} onChange={(e) => setStepDue(e.target.value)} />
                <button type="submit" className={ghostCls} disabled={stepMut.isPending || !stepTitle.trim()}>
                  <Plus size={15} aria-hidden />{t.addStep}
                </button>
              </form>

              <h4 className="mt-6 font-bold">{t.templatesTitle}</h4>
              <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{t.templateNote}</p>
              <AiConsentGate lang={lang} />
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <select aria-label={t.templatesTitle} className={`${inputCls} mt-0 flex-1`} value={templateKind}
                  onChange={(e) => setTemplateKind(e.target.value as TemplateKind)}>
                  {Object.keys(t.templateKinds).map((k) => <option key={k} value={k}>{t.templateKinds[k]}</option>)}
                </select>
                <button type="button" className={btnCls}
                  onClick={() => { setTemplate(letterTemplate(templateKind, selected)); setCopied(false); }}>
                  {t.makeTemplate}
                </button>
                {selected.analysisId !== null && (
                  <button type="button" className={ghostCls} disabled={aiMut.isPending || !aiConsent}
                    onClick={() => aiMut.mutate({ analysisId: selected.analysisId as number, kind: templateKind })}>
                    {t.aiLetter}
                  </button>
                )}
              </div>
              {selected.analysisId !== null && <p className="mt-2 text-xs text-[var(--dim)]">{t.aiLetterNote}</p>}
              {template && (
                <div className="mt-4 rounded-2xl border border-[var(--border)] p-4" dir="ltr">
                  <p className="font-bold">{template.subject}</p>
                  <pre className="mt-3 whitespace-pre-wrap font-sans text-sm leading-relaxed">{template.body}</pre>
                  <button type="button" className={`${ghostCls} mt-3`} onClick={async () => {
                    try { await navigator.clipboard.writeText(`${template.subject}\n\n${template.body}`); setCopied(true); } catch { /* clipboard unavailable */ }
                  }}>
                    <Copy size={15} aria-hidden />{copied ? t.copied : t.copy}
                  </button>
                </div>
              )}
              {aiLetter && (
                <div className="mt-4 rounded-2xl border border-[var(--accent)] p-4">
                  <p className="font-bold" dir="ltr">{aiLetter.subject}</p>
                  <pre className="mt-3 whitespace-pre-wrap font-sans text-sm leading-relaxed" dir="ltr">{aiLetter.body}</pre>
                  <p className="mt-3 text-sm leading-relaxed text-[var(--dim)]">{spacePercents(aiLetter.explanation)}</p>
                  {aiLetter.checklist.length > 0 && (
                    <ul className="mt-2 list-disc space-y-1 ps-5 text-sm">
                      {aiLetter.checklist.map((c, i) => <li key={i}>{c}</li>)}
                    </ul>
                  )}
                </div>
              )}

              <div className="mt-6 border-t border-[var(--border)] pt-4">
                {deleteId === selected.id ? (
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-red-700 px-4 py-2 text-sm font-bold text-white"
                      disabled={deleteMut.isPending} onClick={() => deleteMut.mutate(selected.id)}>{t.confirmDelete}</button>
                    <button type="button" className={ghostCls} onClick={() => setDeleteId(null)}>{t.cancel}</button>
                  </div>
                ) : (
                  <button type="button" className={ghostCls} onClick={() => setDeleteId(selected.id)}>
                    <Trash2 size={15} aria-hidden />{t.deleteBtn}
                  </button>
                )}
              </div>
            </section>
          )}
        </>
      )}
    </Shell>
  );
}

export function Family({ lang, onNavigate }: { lang: Lang; onNavigate: (v: BvView) => void }) {
  const t = S[lang];
  const qc = useQueryClient();
  const [notice, setNotice] = useState("");
  const [name, setName] = useState("");
  const [relation, setRelation] = useState("");
  const [newCode, setNewCode] = useState("");
  const [openId, setOpenId] = useState<number | null>(null);
  const [codeDraft, setCodeDraft] = useState("");
  const [space, setSpace] = useState<{ code: string; data: OpenSpace } | null>(null);
  const [itemKind, setItemKind] = useState<"document" | "appointment" | "note">("appointment");
  const [itemTitle, setItemTitle] = useState("");
  const [itemDate, setItemDate] = useState("");
  const [itemDetail, setItemDetail] = useState("");
  const [deleteMemberId, setDeleteMemberId] = useState<number | null>(null);

  const q = useQuery({ queryKey: ["family"], queryFn: () => api.getFamilyOverview({}) });
  const invalidate = () => qc.invalidateQueries({ queryKey: ["family"] });
  const onErr = (e: unknown) => setNotice(e instanceof Error ? e.message : t.error);

  const refreshSpace = async (memberId: number, code: string) => {
    const data = await api.openFamilySpace({ memberId, code });
    if (data.ok) setSpace({ code, data });
    return data;
  };

  const createMut = useMutation({
    mutationFn: () => api.createFamilyMember({ displayName: name.trim(), relation: relation.trim(), code: newCode }),
    onSuccess: async () => { setName(""); setRelation(""); setNewCode(""); setNotice(""); await invalidate(); },
    onError: onErr,
  });
  const openMut = useMutation({
    mutationFn: (args: { memberId: number; code: string }) => api.openFamilySpace(args),
    onSuccess: (r, args) => {
      if (!r.ok) { setNotice(t.wrongCode); setSpace(null); return; }
      setNotice(""); setSpace({ code: args.code, data: r }); setCodeDraft("");
    },
    onError: onErr,
  });
  const addItemMut = useMutation({
    mutationFn: async () => {
      if (!space?.data.member) throw new Error(t.error);
      return api.addFamilyItem({
        memberId: space.data.member.id, code: space.code, kind: itemKind,
        title: itemTitle.trim(), itemDate, detail: itemDetail.trim(),
      });
    },
    onSuccess: async () => {
      setItemTitle(""); setItemDate(""); setItemDetail(""); setNotice("");
      if (space?.data.member) await refreshSpace(space.data.member.id, space.code);
      await invalidate();
    },
    onError: onErr,
  });
  const deleteItemMut = useMutation({
    mutationFn: async (itemId: number) => {
      if (!space?.data.member) throw new Error(t.error);
      return api.deleteFamilyItem({ memberId: space.data.member.id, code: space.code, itemId });
    },
    onSuccess: async () => {
      if (space?.data.member) await refreshSpace(space.data.member.id, space.code);
      await invalidate();
    },
    onError: onErr,
  });
  const sharingMut = useMutation({
    mutationFn: async (shareSummary: boolean) => {
      if (!space?.data.member) throw new Error(t.error);
      return api.setFamilySharing({ memberId: space.data.member.id, code: space.code, shareSummary });
    },
    onSuccess: async () => {
      setNotice("");
      if (space?.data.member) await refreshSpace(space.data.member.id, space.code);
      await invalidate();
    },
    onError: onErr,
  });
  const deleteMemberMut = useMutation({
    mutationFn: (memberId: number) => api.deleteFamilyMember({ memberId }),
    onSuccess: async () => {
      setDeleteMemberId(null); setSpace(null); setOpenId(null); setNotice("");
      await invalidate();
    },
    onError: onErr,
  });

  if (q.isLoading) return <p className="py-16 text-center text-[var(--dim)]">{t.loading}</p>;
  const data: FamilyData | undefined = q.data;
  const member = space?.data.member ?? null;

  return (
    <Shell lang={lang} icon={Users} title={t.familyTitle} sub={t.familySub} notice={notice} onNavigate={onNavigate}>
      {!data?.isOwner ? <OwnerGate lang={lang} /> : (
        <>
          <section className={cardCls} aria-label={t.addMember}>
            <h3 className="flex items-center gap-2 text-xl font-bold"><Plus size={21} aria-hidden className="text-[var(--accent)]" />{t.addMember}</h3>
            <form className="mt-4 grid gap-3 sm:grid-cols-3" onSubmit={(e) => {
              e.preventDefault();
              if (!name.trim() || newCode.length < 6) { setNotice(t.memberCode); return; }
              createMut.mutate();
            }}>
              <label className={labelCls}>{t.memberName}
                <input aria-label={t.memberName} {...FIELDS.createFamilyMember.displayName} className={inputCls} value={name} onChange={(e) => setName(e.target.value)} />
              </label>
              <label className={labelCls}>{t.relation}
                <input aria-label={t.relation} {...FIELDS.createFamilyMember.relation} className={inputCls} value={relation} onChange={(e) => setRelation(e.target.value)} />
              </label>
              <label className={labelCls}>{t.memberCode}
                <input aria-label={t.memberCode} {...FIELDS.createFamilyMember.code} type="password" autoComplete="new-password" dir="ltr" className={inputCls} value={newCode} onChange={(e) => setNewCode(e.target.value)} />
              </label>
              <div className="sm:col-span-3">
                <p className="flex items-start gap-2 text-sm leading-relaxed text-[var(--dim)]">
                  <Lock size={15} aria-hidden className="mt-1 shrink-0" />{t.codeWarn}
                </p>
                <button type="submit" className={`${btnCls} mt-3`} disabled={createMut.isPending}>
                  <Plus size={17} aria-hidden />{t.add}
                </button>
              </div>
            </form>
          </section>

          {data.members.length === 0 ? (
            <p className={`${cardCls} text-center text-[var(--dim)]`}>{t.familyEmpty}</p>
          ) : (
            <section aria-label={t.familyTitle} className="grid gap-3 sm:grid-cols-2">
              {data.members.map((m) => (
                <article key={m.id} className={cardCls}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-lg font-bold">{m.displayName}</p>
                      {m.relation && <p className="text-sm text-[var(--dim)]">{m.relation}</p>}
                    </div>
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
                      {member?.id === m.id ? <LockOpen size={19} aria-hidden /> : <Lock size={19} aria-hidden />}
                    </span>
                  </div>
                  {m.shareSummary ? (
                    <p className="mt-3 text-sm leading-relaxed">
                      <span className="font-semibold">{t.sharedSummary}</span>
                      {m.itemCount !== null ? ` · ${t.itemsCount(m.itemCount)}` : ""}
                      {m.nextAppointment ? <span className="block text-[var(--dim)]">{t.nextAppointment}: {m.nextAppointment}</span> : null}
                    </p>
                  ) : (
                    <p className="mt-3 flex items-center gap-1.5 text-sm text-[var(--dim)]">
                      <Lock size={14} aria-hidden />{t.locked}
                    </p>
                  )}
                  {openId === m.id && member?.id !== m.id ? (
                    <form className="mt-3 flex gap-2" onSubmit={(e) => {
                      e.preventDefault();
                      openMut.mutate({ memberId: m.id, code: codeDraft });
                    }}>
                      <input aria-label={t.enterCode} {...FIELDS.openFamilySpace.code} type="password" autoComplete="current-password" dir="ltr"
                        placeholder={t.enterCode} className={`${inputCls} mt-0 flex-1`}
                        value={codeDraft} onChange={(e) => setCodeDraft(e.target.value)} />
                      <button type="submit" className={btnCls} disabled={openMut.isPending || !codeDraft}>{t.openSpace}</button>
                    </form>
                  ) : member?.id !== m.id ? (
                    <button type="button" className={`${ghostCls} mt-3`}
                      onClick={() => { setOpenId(m.id); setCodeDraft(""); setNotice(""); }}>
                      <LockOpen size={15} aria-hidden />{t.openSpace}
                    </button>
                  ) : null}
                  <div className="mt-3">
                    {deleteMemberId === m.id ? (
                      <span className="flex flex-wrap gap-2">
                        <button type="button" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-red-700 px-4 py-2 text-sm font-bold text-white"
                          disabled={deleteMemberMut.isPending} onClick={() => deleteMemberMut.mutate(m.id)}>{t.confirmDelete}</button>
                        <button type="button" className={ghostCls} onClick={() => setDeleteMemberId(null)}>{t.cancel}</button>
                      </span>
                    ) : (
                      <button type="button" className={ghostCls} aria-label={`${t.deleteMember}: ${m.displayName}`}
                        onClick={() => setDeleteMemberId(m.id)}>
                        <Trash2 size={15} aria-hidden />{t.deleteMember}
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </section>
          )}

          {member && space && (
            <section className={`${cardCls} border-[var(--accent)]`} aria-label={member.displayName}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="flex items-center gap-2 text-xl font-bold">
                  <LockOpen size={20} aria-hidden className="text-[var(--accent)]" />
                  {member.displayName}{member.relation ? ` · ${member.relation}` : ""}
                </h3>
                <button type="button" className={ghostCls} onClick={() => { setSpace(null); setOpenId(null); }}>
                  <Lock size={15} aria-hidden />{t.lockSpace}
                </button>
              </div>

              {space.data.items.length === 0 ? (
                <p className="mt-4 text-center text-[var(--dim)]">{t.spaceEmpty}</p>
              ) : (
                <ul className="mt-4 space-y-2">
                  {space.data.items.map((i) => (
                    <li key={i.id} className="flex flex-wrap items-start justify-between gap-2 rounded-2xl border border-[var(--border)] p-3">
                      <span className="min-w-0">
                        <span className="block font-semibold">{spacePercents(i.title)}</span>
                        <span className="block text-sm text-[var(--dim)]">
                          {t.itemKinds[i.kind]}{i.itemDate ? ` · ${fmtDate(i.itemDate, lang)}` : ""}
                        </span>
                        {i.detail && <span className="mt-1 block text-sm leading-relaxed">{spacePercents(i.detail)}</span>}
                      </span>
                      <button type="button" className={ghostCls} aria-label={`${t.deleteBtn}: ${i.title}`}
                        disabled={deleteItemMut.isPending} onClick={() => deleteItemMut.mutate(i.id)}>
                        <Trash2 size={15} aria-hidden />{t.deleteBtn}
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <form className="mt-5 grid gap-3 sm:grid-cols-2" onSubmit={(e) => {
                e.preventDefault();
                if (!itemTitle.trim()) return;
                addItemMut.mutate();
              }}>
                <p className="font-bold sm:col-span-2">{t.addItem}</p>
                <label className={labelCls}>{t.kind}
                  <select aria-label={t.kind} className={inputCls} value={itemKind}
                    onChange={(e) => setItemKind(e.target.value as typeof itemKind)}>
                    {Object.keys(t.itemKinds).map((k) => <option key={k} value={k}>{t.itemKinds[k]}</option>)}
                  </select>
                </label>
                <label className={labelCls}>{t.title}
                  <input aria-label={t.title} {...FIELDS.addFamilyItem.title} className={inputCls} value={itemTitle} onChange={(e) => setItemTitle(e.target.value)} />
                </label>
                <label className={labelCls}>{t.itemDate}
                  <input aria-label={t.itemDate} type="date" dir="ltr" className={inputCls} value={itemDate} onChange={(e) => setItemDate(e.target.value)} />
                </label>
                <label className={labelCls}>{t.detail}
                  <input aria-label={t.detail} {...FIELDS.addFamilyItem.detail} className={inputCls} value={itemDetail} onChange={(e) => setItemDetail(e.target.value)} />
                </label>
                <div className="sm:col-span-2">
                  <button type="submit" className={btnCls} disabled={addItemMut.isPending || !itemTitle.trim()}>
                    <Plus size={17} aria-hidden />{t.add}
                  </button>
                </div>
              </form>

              <div className="mt-6 rounded-2xl border border-[var(--border)] p-4">
                <p className="font-bold">{t.sharingTitle}</p>
                <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
                  {member.shareSummary ? t.sharingOn : t.sharingOff}
                </p>
                <button type="button" className={`${member.shareSummary ? ghostCls : btnCls} mt-3`}
                  disabled={sharingMut.isPending}
                  onClick={() => sharingMut.mutate(!member.shareSummary)}>
                  <ShieldCheck size={16} aria-hidden />
                  {member.shareSummary ? t.disableSharing : t.enableSharing}
                </button>
              </div>
            </section>
          )}
        </>
      )}
    </Shell>
  );
}
