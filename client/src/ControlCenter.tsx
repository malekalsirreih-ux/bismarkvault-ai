import { useMemo, useState } from "react";
import { spacePercents } from "./display-text";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertOctagon, Briefcase, CalendarClock, Check, Code2, Download, FileSearch, Gauge,
  History, ListChecks, Mail, Network, PiggyBank, Play, Radar, Scale, Search, ShieldAlert, ShieldCheck,
  Trash2, Users, Wallet, X,
} from "lucide-react";
import { actionFields } from "./runtime-client";
import type { Actions } from "../../server/src/actions";
import { api, type ApiResponse } from "./api";
import { AiConsentGate, hasAiConsent, useAiConsent } from "./AiConsent";

const FIELDS = actionFields<typeof Actions>();
import type { BvView } from "./MenuSlider";

type Lang = "ar" | "en" | "de" | "es" | "fr" | "tr";
type AgentKey = "document" | "shield" | "letters" | "council" | "subscriptions" | "deadlines" | "money" | "legal" | "family" | "business" | "operations" | "developers" | "sentinel" | "trust";
type Control = ApiResponse<typeof api, "getControlCenter">;
type ShieldResult = ApiResponse<typeof api, "checkScam">;

const AGENT_ICONS: Record<AgentKey, typeof FileSearch> = {
  document: FileSearch,
  shield: ShieldCheck,
  letters: Mail,
  council: Users,
  subscriptions: PiggyBank,
  deadlines: CalendarClock,
  money: Wallet,
  legal: Scale,
  family: Users,
  business: Briefcase,
  operations: ListChecks,
  developers: Code2,
  sentinel: Radar,
  trust: Network,
};

const ar = {
  title: "مركز السيطرة والكبح",
  subtitle: "أنت من يمسك الفرامل: صلاحيات كل وكيل بيدك، موافقتك قبل الإجراءات الحساسة، سجل تدقيق لكل حدث، وإيقاف طارئ يوقف الوكلاء فعليًا داخل التطبيق.",
  ownerOnly: "التحكم بالصلاحيات والإيقاف خاص بمالك المشروع. حالتك الحالية للعرض فقط.",
  running: "الوكلاء يعملون",
  stopped: "الإيقاف الطارئ مفعّل — جميع الوكلاء متوقفون",
  stoppedAt: "توقف منذ",
  stopBtn: "إيقاف طارئ",
  stopConfirm: "تأكيد الإيقاف: سيُرفض أي تشغيل لوكيل حتى تستأنف بنفسك.",
  confirm: "نعم، أوقف الآن",
  cancel: "إلغاء",
  resumeBtn: "استئناف الوكلاء",
  resumeConfirm: "استئناف مضبوط: تعود الوكلاء للعمل بصلاحياتها الحالية، ويُسجل الاستئناف في سجل التدقيق.",
  confirmResume: "نعم، استأنف",
  agentsTitle: "الوكلاء والصلاحيات",
  agentsNote: "إيقاف وكيل يمنع تشغيله من الخادم فورًا. «موافقة بشرية» تعني أن الوكيل يطلب إذنك هنا قبل كل تشغيل.",
  enabled: "مفعّل",
  disabled: "معطّل",
  approval: "موافقة بشرية قبل التشغيل",
  agents: {
    document: ["وكيل المستندات", "تحليل العقود والفواتير والخطابات والمقارنة والشرح المبسط"],
    shield: ["وكيل الدرع", "فحص الاحتيال والروابط وكشف علامات الاختراق وفحص نطاقك"],
    letters: ["وكيل الرسائل", "صياغة الرسائل الرسمية والتفاوض — إجراء حساس يحتاج موافقتك افتراضيًا"],
    council: ["مجلس الوكلاء", "المجلس والفريق الأحمر ومحاكاة المستقبل وأشعة البنود"],
    subscriptions: ["صيّاد الاشتراكات", "للمالك فقط: اكتشاف التكاليف المتكررة من تحليلات القبو"],
    deadlines: ["حارس المهل", "المواعيد النهائية والتذكيرات وملفات التقويم"],
    money: ["وكيل المال", "تعليم فاتورة مدفوعة وحذف بنود المال — حساس، يحتاج موافقتك افتراضيًا"],
    legal: ["وكيل القانون والإدارة", "خطوة الاعتراض وحذف القضايا — حساس، يحتاج موافقتك افتراضيًا"],
    family: ["وكيل العائلة", "تغيير مشاركة مساحة فرد وحذفها — حساس، يحتاج موافقتك ورمز الفرد"],
    business: ["وكيل الأعمال", "إغلاق الفواتير وحذف سجلات الأعمال وتصدير التقارير — حساس، يحتاج موافقتك افتراضيًا"],
    operations: ["وكيل العمليات", "اعتماد مسودات الإرسال وحذف المهام والمسودات — لا يُرسل شيء دون موافقتك"],
    developers: ["وكيل المطورين", "إنشاء مفاتيح الاختبار وإلغاؤها وبيئة Sandbox — حساس، يحتاج موافقتك افتراضيًا"],
    sentinel: ["وكيل Sentinel", "حذف ملخصات الفحص المحلي — حساس، يحتاج موافقتك افتراضيًا"],
    trust: ["وكيل شبكة الثقة", "إرسال بلاغات الاحتيال المجهولة وحذفها — حساس، يحتاج موافقتك افتراضيًا"],
  } as Record<AgentKey, [string, string]>,
  approvalsTitle: "طلبات الموافقة البشرية",
  approvalsEmpty: "لا طلبات معلّقة. عندما يحتاج وكيل حساس إذنك، يظهر طلبه هنا قبل أن يعمل.",
  approve: "موافقة",
  reject: "رفض",
  approvalNote: "الموافقة تُستهلك مرة واحدة: وافق هنا، ثم أعد تشغيل الإجراء الذي طلبها.",
  status: { pending: "بانتظارك", approved: "وافقت — بانتظار التشغيل", rejected: "مرفوض", consumed: "نُفّذ بعد موافقتك" } as Record<string, string>,
  shieldTitle: "فحص سريع بالدرع",
  shieldNote: "الصق رابطًا أو رسالة أو نصًا مشبوهًا. نفحص البنية والعلامات فقط — لا نزور الرابط ولا نفحص أنظمة خارجية.",
  shieldPlaceholder: "الصق الرابط أو الرسالة المشبوهة هنا…",
  shieldBtn: "افحص الآن",
  shieldChecking: "جارٍ الفحص…",
  openShield: "افتح الدرع الكامل",
  verdict: { likely_scam: "احتيال مرجّح", suspicious: "مشبوه", likely_legit: "يبدو سليمًا — تحقق دائمًا", unclear: "غير حاسم" } as Record<string, string>,
  riskScore: "درجة الخطر",
  doNow: "افعل الآن",
  doNot: "لا تفعل أبدًا",
  vaultTitle: "الخزنة الذكية",
  vaultNote: "بحث وتصنيف ومواعيد وتصدير وحذف آمن لما تملكه. الإعدادات والسجل محفوظان في قاعدة البيانات.",
  searchPh: "ابحث في تحليلاتك المحفوظة…",
  all: "الكل",
  types: { contract: "عقود", invoice: "فواتير", letter: "خطابات", other: "أخرى", auto: "تلقائي" } as Record<string, string>,
  exportBtn: "تصدير الخزنة JSON",
  vaultEmpty: "لا نتائج مطابقة في الخزنة.",
  vaultPrivate: "الخزنة خاصة بالمالك فقط.",
  deleteBtn: "حذف",
  deleteConfirm: "حذف نهائي؟",
  upcoming: "أقرب المهل",
  noDeadlines: "لا مهل مفتوحة قادمة.",
  openVault: "افتح القبو الكامل والتقويم",
  auditTitle: "سجل التدقيق",
  auditEmpty: "لا أحداث بعد. أول تغيير صلاحية أو إيقاف سيظهر هنا بوقته.",
  events: {
    emergency_stop_on: "تفعيل الإيقاف الطارئ",
    emergency_stop_off: "استئناف الوكلاء",
    permission_changed: "تغيير صلاحية وكيل",
    approval_requested: "طلب موافقة بشرية",
    approval_approved: "موافقة بشرية",
    approval_rejected: "رفض موافقة",
    approval_consumed: "تنفيذ بعد موافقة",
    blocked_emergency_stop: "تشغيل مرفوض — الإيقاف الطارئ",
    blocked_agent_disabled: "تشغيل مرفوض — وكيل معطّل",
    vault_exported: "تصدير الخزنة",
    source_snapshot_exported: "تصدير لقطة المصدر",
    money_status_changed: "تغيير حالة بند مال",
    money_item_deleted: "حذف بند مال",
    legal_case_updated: "تحديث قضية قانونية",
    legal_case_deleted: "حذف قضية قانونية",
    family_member_created: "إنشاء مساحة فرد",
    family_member_deleted: "حذف مساحة فرد",
    family_sharing_changed: "تغيير مشاركة مساحة فرد",
    family_code_rejected: "رفض رمز دخول مساحة فرد",
  } as Record<string, string>,
  srcTitle: "لقطة مصدر التطبيق — للمالك فقط",
  srcNote: "أرشيف ZIP بكود التطبيق الحالي للفحص المحلي قبل أي قرار نشر: قائمة ملفات وبصمات SHA-256 وتعليمات بناء. مستبعد منه الأسرار وقاعدة البيانات وسجلاتك ومستنداتك والشعار والملفات الداخلية. لا يُنشر شيء ولا يُدفع إلى أي مستودع من هنا.",
  srcBtn: "تنزيل لقطة المصدر",
  srcMeta: "ملفًا · وُلّدت في",
  srcDone: "نُزّلت اللقطة وسُجّل التصدير في سجل التدقيق. افحصها محليًا قبل أي نشر.",
  loading: "جارٍ تحميل مركز السيطرة…",
  error: "حدث خطأ. حاول مرة أخرى.",
};

type Strings = typeof ar;

const en: Strings = {
  title: "Control & Brake Center",
  subtitle: "You hold the brake: every agent's permissions in your hands, your approval before sensitive actions, an audit log of every event, and an emergency stop that really halts the agents inside this app.",
  ownerOnly: "Changing permissions and the stop is reserved to the project owner. Your view is read-only.",
  running: "Agents are running",
  stopped: "Emergency stop engaged — all agents halted",
  stoppedAt: "Stopped since",
  stopBtn: "Emergency stop",
  stopConfirm: "Confirm the stop: every agent run will be refused until you resume it yourself.",
  confirm: "Yes, stop now",
  cancel: "Cancel",
  resumeBtn: "Resume agents",
  resumeConfirm: "Controlled resume: agents return with their current permissions, and the resume is written to the audit log.",
  confirmResume: "Yes, resume",
  agentsTitle: "Agents & permissions",
  agentsNote: "Switching an agent off blocks it on the server immediately. “Human approval” means the agent asks your permission here before every run.",
  enabled: "On",
  disabled: "Off",
  approval: "Human approval before running",
  agents: {
    document: ["Document agent", "Contracts, invoices, letters, comparison and plain-language explaining"],
    shield: ["Shield agent", "Scam and link checks, breach signs, your own domain scan"],
    letters: ["Letter agent", "Official letters and negotiation — sensitive, needs your approval by default"],
    council: ["Agent Council", "Council, Red Team, Future Simulator and Clause X-Ray"],
    subscriptions: ["Subscription finder", "Owner only: recurring costs and savings from saved vault analyses"],
    deadlines: ["Deadline guard", "Deadlines, reminders and calendar files"],
    money: ["Money agent", "Marking paid and deleting money items — sensitive, needs your approval by default"],
    legal: ["Legal & admin agent", "Objection step and case deletion — sensitive, needs your approval by default"],
    family: ["Family agent", "Sharing changes and space deletion — sensitive, needs your approval and the member code"],
    business: ["Business agent", "Closing invoices, deleting business records, exporting reports — sensitive, needs your approval by default"],
    operations: ["Operations agent", "Approving drafts for sending and deleting tasks/drafts — nothing is sent without your approval"],
    developers: ["Developers agent", "Creating/revoking test keys and the Sandbox — sensitive, needs your approval by default"],
    sentinel: ["Sentinel agent", "Deleting local scan summaries — sensitive, needs your approval by default"],
    trust: ["Trust Network agent", "Submitting and deleting anonymous fraud reports — sensitive, needs your approval by default"],
  },
  approvalsTitle: "Human approval requests",
  approvalsEmpty: "Nothing pending. When a sensitive agent needs your permission, its request appears here before it runs.",
  approve: "Approve",
  reject: "Reject",
  approvalNote: "An approval is consumed once: approve here, then run the action that asked for it again.",
  status: { pending: "Waiting for you", approved: "Approved — awaiting run", rejected: "Rejected", consumed: "Ran after your approval" },
  shieldTitle: "Quick Shield check",
  shieldNote: "Paste a suspicious link, message or text. We inspect structure and signals only — we never visit the link or probe outside systems.",
  shieldPlaceholder: "Paste the suspicious link or message here…",
  shieldBtn: "Check now",
  shieldChecking: "Checking…",
  openShield: "Open the full Shield",
  verdict: { likely_scam: "Likely scam", suspicious: "Suspicious", likely_legit: "Looks legitimate — still verify", unclear: "Unclear" },
  riskScore: "Risk score",
  doNow: "Do now",
  doNot: "Never do",
  vaultTitle: "Smart vault",
  vaultNote: "Search, classification, deadlines, export and safe deletion of what you own. Settings and the log persist in the database.",
  searchPh: "Search your saved analyses…",
  all: "All",
  types: { contract: "Contracts", invoice: "Invoices", letter: "Letters", other: "Other", auto: "Auto" },
  exportBtn: "Export vault as JSON",
  vaultEmpty: "No matching items in the vault.",
  vaultPrivate: "The vault is private to the owner.",
  deleteBtn: "Delete",
  deleteConfirm: "Delete permanently?",
  upcoming: "Nearest deadlines",
  noDeadlines: "No upcoming open deadlines.",
  openVault: "Open the full vault & calendar",
  auditTitle: "Audit log",
  auditEmpty: "No events yet. The first permission change or stop will appear here with its time.",
  events: {
    emergency_stop_on: "Emergency stop engaged",
    emergency_stop_off: "Agents resumed",
    permission_changed: "Agent permission changed",
    approval_requested: "Human approval requested",
    approval_approved: "Human approval granted",
    approval_rejected: "Approval rejected",
    approval_consumed: "Ran after approval",
    blocked_emergency_stop: "Run refused — emergency stop",
    blocked_agent_disabled: "Run refused — agent off",
    vault_exported: "Vault exported",
    source_snapshot_exported: "Source snapshot exported",
    money_status_changed: "Money item status changed",
    money_item_deleted: "Money item deleted",
    legal_case_updated: "Legal case updated",
    legal_case_deleted: "Legal case deleted",
    family_member_created: "Family space created",
    family_member_deleted: "Family space deleted",
    family_sharing_changed: "Family sharing changed",
    family_code_rejected: "Family code rejected",
  },
  srcTitle: "Application source snapshot — owner only",
  srcNote: "A ZIP archive of the current application code for local inspection before any publication decision: file list, SHA-256 hashes and build instructions. Secrets, the database, your records and documents, the logo and internal files are excluded. Nothing is published or pushed anywhere from here.",
  srcBtn: "Download source snapshot",
  srcMeta: "files · generated",
  srcDone: "Snapshot downloaded and the export was audit-logged. Inspect it locally before any publication.",
  loading: "Loading the Control Center…",
  error: "Something went wrong. Try again.",
};

const de: Strings = {
  ...en,
  title: "Kontroll- & Bremszentrum",
  subtitle: "Sie halten die Bremse: Berechtigungen jedes Agenten in Ihrer Hand, Ihre Zustimmung vor sensiblen Aktionen, ein Prüfprotokoll jedes Ereignisses und ein Notstopp, der die Agenten in dieser App wirklich anhält.",
  ownerOnly: "Berechtigungen und Notstopp sind dem Projekteigner vorbehalten. Ihre Ansicht ist schreibgeschützt.",
  running: "Agenten laufen",
  stopped: "Notstopp aktiv — alle Agenten angehalten",
  stoppedAt: "Angehalten seit",
  stopBtn: "Notstopp",
  stopConfirm: "Stopp bestätigen: Jeder Agentenlauf wird abgelehnt, bis Sie selbst fortsetzen.",
  confirm: "Ja, jetzt stoppen",
  cancel: "Abbrechen",
  resumeBtn: "Agenten fortsetzen",
  resumeConfirm: "Kontrollierte Fortsetzung: Agenten kehren mit ihren aktuellen Berechtigungen zurück; die Fortsetzung wird protokolliert.",
  confirmResume: "Ja, fortsetzen",
  agentsTitle: "Agenten & Berechtigungen",
  agentsNote: "Einen Agenten auszuschalten blockiert ihn sofort auf dem Server. „Menschliche Zustimmung“ heißt: Der Agent fragt hier vor jedem Lauf um Erlaubnis.",
  enabled: "An",
  disabled: "Aus",
  approval: "Menschliche Zustimmung vor dem Lauf",
  agents: {
    document: ["Dokumenten-Agent", "Verträge, Rechnungen, Briefe, Vergleich und einfache Sprache"],
    shield: ["Schild-Agent", "Betrugs- und Linkprüfung, Einbruchzeichen, Scan Ihrer Domain"],
    letters: ["Brief-Agent", "Offizielle Briefe und Verhandlung — sensibel, braucht standardmäßig Ihre Zustimmung"],
    council: ["Agentenrat", "Rat, Red Team, Zukunftssimulator und Klausel-Röntgen"],
    subscriptions: ["Abo-Finder", "Wiederkehrende Kosten und Sparchancen aus Ihren Analysen"],
    deadlines: ["Fristenwächter", "Fristen, Erinnerungen und Kalenderdateien"],
    money: ["Geld-Agent", "Als bezahlt markieren und Geldposten löschen — sensibel, Zustimmung standardmäßig nötig"],
    legal: ["Recht & Verwaltung", "Widerspruchsschritt und Falllöschung — sensibel, Zustimmung standardmäßig nötig"],
    family: ["Familien-Agent", "Freigabe ändern und Bereich löschen — sensibel, Ihre Zustimmung und Code nötig"],
    business: ["Unternehmens-Agent", "Rechnungen schließen, Daten löschen, Berichte exportieren — sensibel, Zustimmung nötig"],
    operations: ["Operations-Agent", "Entwürfe zum Senden freigeben, Aufgaben/Entwürfe löschen — nichts ohne Ihre Zustimmung"],
    developers: ["Entwickler-Agent", "Testschlüssel erstellen/widerrufen und Sandbox — sensibel, Zustimmung nötig"],
    sentinel: ["Sentinel-Agent", "Lokale Scan-Zusammenfassungen löschen — sensibel, Zustimmung nötig"],
    trust: ["Vertrauensnetzwerk-Agent", "Anonyme Betrugsmeldungen senden/löschen — sensibel, Zustimmung nötig"],
  },
  approvalsTitle: "Zustimmungsanfragen",
  approvalsEmpty: "Nichts ausstehend. Braucht ein sensibler Agent Ihre Erlaubnis, erscheint die Anfrage hier, bevor er läuft.",
  approve: "Zustimmen",
  reject: "Ablehnen",
  approvalNote: "Eine Zustimmung gilt einmal: hier zustimmen, dann die Aktion erneut starten.",
  status: { pending: "Wartet auf Sie", approved: "Zugestimmt — wartet auf Lauf", rejected: "Abgelehnt", consumed: "Nach Zustimmung gelaufen" },
  shieldTitle: "Schnellprüfung mit dem Schild",
  shieldNote: "Verdächtigen Link, Nachricht oder Text einfügen. Wir prüfen nur Struktur und Signale — wir besuchen den Link nie und prüfen keine fremden Systeme.",
  shieldPlaceholder: "Verdächtigen Link oder Nachricht hier einfügen…",
  shieldBtn: "Jetzt prüfen",
  shieldChecking: "Prüfung läuft…",
  openShield: "Vollständiges Schild öffnen",
  verdict: { likely_scam: "Wahrscheinlich Betrug", suspicious: "Verdächtig", likely_legit: "Wirkt seriös — trotzdem prüfen", unclear: "Unklar" },
  riskScore: "Risikowert",
  doNow: "Jetzt tun",
  doNot: "Niemals tun",
  vaultTitle: "Intelligenter Tresor",
  vaultNote: "Suche, Einordnung, Fristen, Export und sicheres Löschen Ihres Eigentums. Einstellungen und Protokoll bleiben in der Datenbank.",
  searchPh: "Gespeicherte Analysen durchsuchen…",
  all: "Alle",
  types: { contract: "Verträge", invoice: "Rechnungen", letter: "Briefe", other: "Andere", auto: "Auto" },
  exportBtn: "Tresor als JSON exportieren",
  vaultEmpty: "Keine Treffer im Tresor.",
  vaultPrivate: "Der Tresor ist nur für den Eigner.",
  deleteBtn: "Löschen",
  deleteConfirm: "Endgültig löschen?",
  upcoming: "Nächste Fristen",
  noDeadlines: "Keine offenen Fristen bevorstehend.",
  openVault: "Vollständigen Tresor & Kalender öffnen",
  auditTitle: "Prüfprotokoll",
  auditEmpty: "Noch keine Ereignisse. Die erste Berechtigungsänderung oder der erste Stopp erscheint hier mit Uhrzeit.",
  events: {
    emergency_stop_on: "Notstopp aktiviert",
    emergency_stop_off: "Agenten fortgesetzt",
    permission_changed: "Agentenberechtigung geändert",
    approval_requested: "Zustimmung angefragt",
    approval_approved: "Zustimmung erteilt",
    approval_rejected: "Zustimmung abgelehnt",
    approval_consumed: "Nach Zustimmung gelaufen",
    blocked_emergency_stop: "Lauf abgelehnt — Notstopp",
    blocked_agent_disabled: "Lauf abgelehnt — Agent aus",
    vault_exported: "Tresor exportiert",
    source_snapshot_exported: "Quellcode-Snapshot exportiert",
  },
  srcTitle: "Quellcode-Snapshot der App — nur für den Inhaber",
  srcNote: "Ein ZIP-Archiv des aktuellen App-Codes zur lokalen Prüfung vor jeder Veröffentlichungsentscheidung: Dateiliste, SHA-256-Prüfsummen und Bauanleitung. Geheimnisse, Datenbank, Ihre Daten und Dokumente, Logo und interne Dateien sind ausgeschlossen. Von hier wird nichts veröffentlicht oder irgendwohin gepusht.",
  srcBtn: "Quellcode-Snapshot herunterladen",
  srcMeta: "Dateien · erzeugt am",
  srcDone: "Snapshot heruntergeladen und Export im Audit-Log vermerkt. Prüfen Sie ihn lokal vor jeder Veröffentlichung.",
  loading: "Kontrollzentrum wird geladen…",
  error: "Etwas ist schiefgelaufen. Bitte erneut versuchen.",
};

const es: Strings = {
  ...en,
  title: "Centro de control y freno",
  subtitle: "Tú llevas el freno: permisos de cada agente en tu mano, tu aprobación antes de acciones sensibles, registro de auditoría y una parada de emergencia que detiene de verdad a los agentes en esta app.",
  ownerOnly: "Cambiar permisos y la parada es solo para el propietario. Tu vista es de solo lectura.",
  running: "Agentes en marcha",
  stopped: "Parada de emergencia activa — agentes detenidos",
  stoppedAt: "Detenido desde",
  stopBtn: "Parada de emergencia",
  stopConfirm: "Confirma la parada: se rechazará todo agente hasta que reanudes tú mismo.",
  confirm: "Sí, detener ahora",
  cancel: "Cancelar",
  resumeBtn: "Reanudar agentes",
  resumeConfirm: "Reanudación controlada: los agentes vuelven con sus permisos actuales y queda registrada.",
  confirmResume: "Sí, reanudar",
  agentsTitle: "Agentes y permisos",
  agentsNote: "Apagar un agente lo bloquea en el servidor al instante. «Aprobación humana»: el agente pide tu permiso aquí antes de cada ejecución.",
  enabled: "Activo",
  disabled: "Apagado",
  approval: "Aprobación humana antes de ejecutar",
  agents: {
    document: ["Agente de documentos", "Contratos, facturas, cartas, comparación y lenguaje simple"],
    shield: ["Agente Escudo", "Estafas, enlaces, señales de intrusión y escaneo de tu dominio"],
    letters: ["Agente de cartas", "Cartas oficiales y negociación: sensible, requiere tu aprobación por defecto"],
    council: ["Consejo de agentes", "Consejo, equipo rojo, simulador y rayos X de cláusulas"],
    subscriptions: ["Buscador de suscripciones", "Costes recurrentes y ahorro desde tus análisis"],
    deadlines: ["Guardián de plazos", "Plazos, recordatorios y archivos de calendario"],
    money: ["Agente de dinero", "Marcar pagado y borrar partidas: sensible, requiere tu aprobación por defecto"],
    legal: ["Agente legal y administrativo", "Paso de objeción y borrado de casos: sensible, requiere tu aprobación"],
    family: ["Agente familiar", "Cambiar uso compartido y borrar espacios: sensible, tu aprobación y el código"],
    business: ["Agente empresarial", "Cerrar facturas, borrar registros, exportar informes: sensible, requiere tu aprobación"],
    operations: ["Agente de operaciones", "Aprobar borradores para envío y borrar tareas/borradores: nada se envía sin tu aprobación"],
    developers: ["Agente de desarrolladores", "Crear/revocar claves de prueba y Sandbox: sensible, requiere tu aprobación"],
    sentinel: ["Agente Sentinel", "Eliminar resúmenes de escaneo local: sensible, requiere tu aprobación"],
    trust: ["Agente de la Red de Confianza", "Enviar y eliminar informes anónimos: sensible, requiere tu aprobación"],
  },
  approvalsTitle: "Solicitudes de aprobación",
  approvalsEmpty: "Nada pendiente. Cuando un agente sensible necesite tu permiso, su solicitud aparecerá aquí antes de ejecutarse.",
  approve: "Aprobar",
  reject: "Rechazar",
  approvalNote: "La aprobación se consume una vez: aprueba aquí y vuelve a ejecutar la acción.",
  status: { pending: "Esperándote", approved: "Aprobado — en espera", rejected: "Rechazado", consumed: "Ejecutado tras tu aprobación" },
  shieldTitle: "Comprobación rápida del Escudo",
  shieldNote: "Pega un enlace, mensaje o texto sospechoso. Solo inspeccionamos estructura y señales: nunca visitamos el enlace ni sistemas externos.",
  shieldPlaceholder: "Pega aquí el enlace o mensaje sospechoso…",
  shieldBtn: "Comprobar ahora",
  shieldChecking: "Comprobando…",
  openShield: "Abrir el Escudo completo",
  verdict: { likely_scam: "Probable estafa", suspicious: "Sospechoso", likely_legit: "Parece legítimo: verifica igualmente", unclear: "No concluyente" },
  riskScore: "Nivel de riesgo",
  doNow: "Haz ahora",
  doNot: "Nunca hagas",
  vaultTitle: "Bóveda inteligente",
  vaultNote: "Búsqueda, clasificación, plazos, exportación y borrado seguro de lo tuyo. Ajustes y registro persisten en la base de datos.",
  searchPh: "Busca en tus análisis guardados…",
  all: "Todo",
  types: { contract: "Contratos", invoice: "Facturas", letter: "Cartas", other: "Otros", auto: "Auto" },
  exportBtn: "Exportar bóveda en JSON",
  vaultEmpty: "Sin resultados en la bóveda.",
  vaultPrivate: "La bóveda es privada del propietario.",
  deleteBtn: "Borrar",
  deleteConfirm: "¿Borrar definitivamente?",
  upcoming: "Plazos más cercanos",
  noDeadlines: "Sin plazos abiertos próximos.",
  openVault: "Abrir bóveda completa y calendario",
  auditTitle: "Registro de auditoría",
  auditEmpty: "Aún sin eventos. El primer cambio o parada aparecerá aquí con su hora.",
  events: {
    emergency_stop_on: "Parada de emergencia activada",
    emergency_stop_off: "Agentes reanudados",
    permission_changed: "Permiso de agente cambiado",
    approval_requested: "Aprobación solicitada",
    approval_approved: "Aprobación concedida",
    approval_rejected: "Aprobación rechazada",
    approval_consumed: "Ejecutado tras aprobación",
    blocked_emergency_stop: "Ejecución rechazada — parada",
    blocked_agent_disabled: "Ejecución rechazada — agente apagado",
    vault_exported: "Bóveda exportada",
    source_snapshot_exported: "Instantánea de código exportada",
  },
  srcTitle: "Instantánea del código de la aplicación — solo el propietario",
  srcNote: "Un archivo ZIP con el código actual para inspección local antes de cualquier decisión de publicación: lista de archivos, huellas SHA-256 e instrucciones de compilación. Se excluyen secretos, la base de datos, tus registros y documentos, el logotipo y archivos internos. Desde aquí no se publica ni se envía nada a ningún repositorio.",
  srcBtn: "Descargar instantánea del código",
  srcMeta: "archivos · generada el",
  srcDone: "Instantánea descargada y exportación registrada en la auditoría. Inspecciónala localmente antes de publicar.",
  loading: "Cargando el centro de control…",
  error: "Algo salió mal. Inténtalo de nuevo.",
};

const fr: Strings = {
  ...en,
  title: "Centre de contrôle et de freinage",
  subtitle: "Vous tenez le frein : permissions de chaque agent entre vos mains, votre approbation avant les actions sensibles, journal d'audit et arrêt d'urgence qui stoppe réellement les agents dans cette app.",
  ownerOnly: "Modifier les permissions et l'arrêt est réservé au propriétaire. Votre vue est en lecture seule.",
  running: "Agents en marche",
  stopped: "Arrêt d'urgence actif — agents stoppés",
  stoppedAt: "Stoppé depuis",
  stopBtn: "Arrêt d'urgence",
  stopConfirm: "Confirmez l'arrêt : tout lancement d'agent sera refusé jusqu'à votre reprise.",
  confirm: "Oui, stopper maintenant",
  cancel: "Annuler",
  resumeBtn: "Reprendre les agents",
  resumeConfirm: "Reprise contrôlée : les agents reviennent avec leurs permissions actuelles, et la reprise est journalisée.",
  confirmResume: "Oui, reprendre",
  agentsTitle: "Agents et permissions",
  agentsNote: "Éteindre un agent le bloque immédiatement côté serveur. « Approbation humaine » : l'agent demande votre permission ici avant chaque lancement.",
  enabled: "Actif",
  disabled: "Éteint",
  approval: "Approbation humaine avant lancement",
  agents: {
    document: ["Agent documents", "Contrats, factures, courriers, comparaison et langage simple"],
    shield: ["Agent Bouclier", "Arnaques, liens, signes d'intrusion et scan de votre domaine"],
    letters: ["Agent courriers", "Courriers officiels et négociation : sensible, approbation requise par défaut"],
    council: ["Conseil d'agents", "Conseil, équipe rouge, simulateur et rayons X de clauses"],
    subscriptions: ["Chasseur d'abonnements", "Coûts récurrents et économies depuis vos analyses"],
    deadlines: ["Gardien des délais", "Délais, rappels et fichiers calendrier"],
    money: ["Agent argent", "Marquer payé et supprimer des postes : sensible, approbation requise par défaut"],
    legal: ["Agent droit et administration", "Étape d'opposition et suppression de dossiers : sensible, approbation requise"],
    family: ["Agent famille", "Partage et suppression d'espace : sensible, votre approbation et le code requis"],
    business: ["Agent entreprises", "Clôturer des factures, supprimer des registres, exporter des rapports : sensible, approbation requise"],
    operations: ["Agent opérations", "Approuver les brouillons d'envoi et supprimer tâches/brouillons : rien sans votre approbation"],
    developers: ["Agent développeurs", "Créer/révoquer des clés de test et Sandbox : sensible, approbation requise"],
    sentinel: ["Agent Sentinel", "Supprimer les résumés d'analyse locale : sensible, approbation requise"],
    trust: ["Agent Réseau de confiance", "Envoyer et supprimer des signalements anonymes : sensible, approbation requise"],
  },
  approvalsTitle: "Demandes d'approbation",
  approvalsEmpty: "Rien en attente. Quand un agent sensible aura besoin de votre permission, sa demande apparaîtra ici avant son lancement.",
  approve: "Approuver",
  reject: "Refuser",
  approvalNote: "Une approbation est consommée une fois : approuvez ici, puis relancez l'action.",
  status: { pending: "En attente de vous", approved: "Approuvé — en attente", rejected: "Refusé", consumed: "Exécuté après votre approbation" },
  shieldTitle: "Vérification rapide du Bouclier",
  shieldNote: "Collez un lien, message ou texte suspect. Nous inspectons structure et signaux seulement — jamais le lien ni des systèmes externes.",
  shieldPlaceholder: "Collez ici le lien ou message suspect…",
  shieldBtn: "Vérifier maintenant",
  shieldChecking: "Vérification…",
  openShield: "Ouvrir le Bouclier complet",
  verdict: { likely_scam: "Arnaque probable", suspicious: "Suspect", likely_legit: "Semble légitime — vérifiez quand même", unclear: "Incertain" },
  riskScore: "Score de risque",
  doNow: "À faire maintenant",
  doNot: "À ne jamais faire",
  vaultTitle: "Coffre intelligent",
  vaultNote: "Recherche, classement, délais, export et suppression sûre de vos biens. Réglages et journal persistent en base de données.",
  searchPh: "Rechercher dans vos analyses…",
  all: "Tout",
  types: { contract: "Contrats", invoice: "Factures", letter: "Courriers", other: "Autres", auto: "Auto" },
  exportBtn: "Exporter le coffre en JSON",
  vaultEmpty: "Aucun résultat dans le coffre.",
  vaultPrivate: "Le coffre est privé au propriétaire.",
  deleteBtn: "Supprimer",
  deleteConfirm: "Supprimer définitivement ?",
  upcoming: "Délais les plus proches",
  noDeadlines: "Aucun délai ouvert à venir.",
  openVault: "Ouvrir le coffre complet et le calendrier",
  auditTitle: "Journal d'audit",
  auditEmpty: "Aucun événement. Le premier changement ou arrêt apparaîtra ici avec son heure.",
  events: {
    emergency_stop_on: "Arrêt d'urgence activé",
    emergency_stop_off: "Agents repris",
    permission_changed: "Permission d'agent modifiée",
    approval_requested: "Approbation demandée",
    approval_approved: "Approbation accordée",
    approval_rejected: "Approbation refusée",
    approval_consumed: "Exécuté après approbation",
    blocked_emergency_stop: "Lancement refusé — arrêt d'urgence",
    blocked_agent_disabled: "Lancement refusé — agent éteint",
    vault_exported: "Coffre exporté",
    source_snapshot_exported: "Instantané du code exporté",
  },
  srcTitle: "Instantané du code de l'application — propriétaire uniquement",
  srcNote: "Une archive ZIP du code actuel pour inspection locale avant toute décision de publication : liste de fichiers, empreintes SHA-256 et instructions de construction. Secrets, base de données, vos enregistrements et documents, logo et fichiers internes sont exclus. Rien n'est publié ni poussé nulle part depuis ici.",
  srcBtn: "Télécharger l'instantané du code",
  srcMeta: "fichiers · généré le",
  srcDone: "Instantané téléchargé et export consigné dans le journal d'audit. Inspectez-le localement avant toute publication.",
  loading: "Chargement du centre de contrôle…",
  error: "Une erreur est survenue. Réessayez.",
};

const tr: Strings = {
  ...en,
  title: "Kontrol ve Fren Merkezi",
  subtitle: "Fren sizin elinizde: her ajanın izinleri sizde, hassas işlemlerden önce onayınız, her olayın denetim kaydı ve ajanları bu uygulamada gerçekten durduran acil durdurma.",
  ownerOnly: "İzinleri ve durdurmayı değiştirmek proje sahibine özeldir. Görünümünüz salt okunurdur.",
  running: "Ajanlar çalışıyor",
  stopped: "Acil durdurma aktif — tüm ajanlar durdu",
  stoppedAt: "Durdurma zamanı",
  stopBtn: "Acil durdurma",
  stopConfirm: "Durdurmayı onaylayın: siz devam ettirene kadar her ajan çalışması reddedilir.",
  confirm: "Evet, şimdi durdur",
  cancel: "Vazgeç",
  resumeBtn: "Ajanları devam ettir",
  resumeConfirm: "Kontrollü devam: ajanlar mevcut izinleriyle döner ve devam denetim kaydına yazılır.",
  confirmResume: "Evet, devam et",
  agentsTitle: "Ajanlar ve izinler",
  agentsNote: "Bir ajanı kapatmak sunucuda anında engeller. «İnsan onayı»: ajan her çalışmadan önce burada izninizi ister.",
  enabled: "Açık",
  disabled: "Kapalı",
  approval: "Çalışmadan önce insan onayı",
  agents: {
    document: ["Belge ajanı", "Sözleşmeler, faturalar, yazılar, karşılaştırma ve sade dil"],
    shield: ["Kalkan ajanı", "Dolandırıcılık ve bağlantı kontrolü, ihlal işaretleri, alan adı taraması"],
    letters: ["Yazı ajanı", "Resmi yazılar ve pazarlık — hassas, varsayılan olarak onayınız gerekir"],
    council: ["Ajan Konseyi", "Konsey, Kırmızı Takım, Gelecek Simülatörü ve Madde Röntgeni"],
    subscriptions: ["Abonelik bulucu", "Analizlerinizden yinelenen maliyetler ve tasarruf"],
    deadlines: ["Süre bekçisi", "Süreler, hatırlatmalar ve takvim dosyaları"],
    money: ["Para ajanı", "Ödendi işaretleme ve para kalemi silme — hassas, varsayılan onay gerekir"],
    legal: ["Hukuk ve idare ajanı", "İtiraz adımı ve dava silme — hassas, varsayılan onay gerekir"],
    family: ["Aile ajanı", "Paylaşım değişikliği ve alan silme — hassas, onayınız ve üye kodu gerekir"],
    business: ["İşletme ajanı", "Fatura kapatma, kayıt silme, rapor dışa aktarma — hassas, onayınız gerekir"],
    operations: ["Operasyon ajanı", "Gönderim taslaklarını onaylama, görev/taslak silme — onayınız olmadan hiçbir şey gönderilmez"],
    developers: ["Geliştirici ajanı", "Test anahtarı oluşturma/iptal ve Sandbox — hassas, onayınız gerekir"],
    sentinel: ["Sentinel ajanı", "Yerel tarama özetlerini silme — hassas, onayınız gerekir"],
    trust: ["Güven Ağı ajanı", "Anonim dolandırıcılık bildirimleri gönderme/silme — hassas, onayınız gerekir"],
  },
  approvalsTitle: "İnsan onayı istekleri",
  approvalsEmpty: "Bekleyen istek yok. Hassas bir ajan izninize ihtiyaç duyduğunda isteği çalışmadan önce burada görünür.",
  approve: "Onayla",
  reject: "Reddet",
  approvalNote: "Onay bir kez kullanılır: burada onaylayın, sonra işlemi yeniden çalıştırın.",
  status: { pending: "Sizi bekliyor", approved: "Onaylandı — çalışma bekliyor", rejected: "Reddedildi", consumed: "Onayınızdan sonra çalıştı" },
  shieldTitle: "Hızlı Kalkan kontrolü",
  shieldNote: "Şüpheli bağlantı, mesaj veya metni yapıştırın. Yalnızca yapı ve işaretleri inceleriz — bağlantıyı asla ziyaret etmez, dış sistemleri yoklamayız.",
  shieldPlaceholder: "Şüpheli bağlantı veya mesajı buraya yapıştırın…",
  shieldBtn: "Şimdi kontrol et",
  shieldChecking: "Kontrol ediliyor…",
  openShield: "Tam Kalkanı aç",
  verdict: { likely_scam: "Muhtemel dolandırıcılık", suspicious: "Şüpheli", likely_legit: "Meşru görünüyor — yine de doğrulayın", unclear: "Belirsiz" },
  riskScore: "Risk puanı",
  doNow: "Şimdi yapın",
  doNot: "Asla yapmayın",
  vaultTitle: "Akıllı kasa",
  vaultNote: "Size ait olanlarda arama, sınıflandırma, süreler, dışa aktarma ve güvenli silme. Ayarlar ve kayıt veritabanında kalır.",
  searchPh: "Kayıtlı analizlerinizde arayın…",
  all: "Tümü",
  types: { contract: "Sözleşmeler", invoice: "Faturalar", letter: "Yazılar", other: "Diğer", auto: "Otomatik" },
  exportBtn: "Kasayı JSON olarak aktar",
  vaultEmpty: "Kasada eşleşen öğe yok.",
  vaultPrivate: "Kasa yalnızca sahibine özeldir.",
  deleteBtn: "Sil",
  deleteConfirm: "Kalıcı olarak silinsin mi?",
  upcoming: "En yakın süreler",
  noDeadlines: "Yaklaşan açık süre yok.",
  openVault: "Tam kasayı ve takvimi aç",
  auditTitle: "Denetim kaydı",
  auditEmpty: "Henüz olay yok. İlk izin değişikliği veya durdurma saatiyle burada görünür.",
  events: {
    emergency_stop_on: "Acil durdurma aktif",
    emergency_stop_off: "Ajanlar devam etti",
    permission_changed: "Ajan izni değişti",
    approval_requested: "İnsan onayı istendi",
    approval_approved: "İnsan onayı verildi",
    approval_rejected: "Onay reddedildi",
    approval_consumed: "Onaydan sonra çalıştı",
    blocked_emergency_stop: "Çalışma reddedildi — acil durdurma",
    blocked_agent_disabled: "Çalışma reddedildi — ajan kapalı",
    vault_exported: "Kasa dışa aktarıldı",
    source_snapshot_exported: "Kaynak anlık görüntüsü dışa aktarıldı",
  },
  srcTitle: "Uygulama kaynak anlık görüntüsü — yalnızca sahip",
  srcNote: "Herhangi bir yayın kararından önce yerel inceleme için mevcut uygulama kodunun ZIP arşivi: dosya listesi, SHA-256 özetleri ve derleme talimatları. Gizli bilgiler, veritabanı, kayıtlarınız ve belgeleriniz, logo ve dahili dosyalar hariçtir. Buradan hiçbir şey yayınlanmaz veya bir depoya gönderilmez.",
  srcBtn: "Kaynak anlık görüntüsünü indir",
  srcMeta: "dosya · oluşturulma",
  srcDone: "Anlık görüntü indirildi ve dışa aktarma denetim günlüğüne kaydedildi. Yayınlamadan önce yerel olarak inceleyin.",
  loading: "Kontrol Merkezi yükleniyor…",
  error: "Bir şeyler ters gitti. Tekrar deneyin.",
};

const S: Record<Lang, Strings> = { ar, en, de, es, fr, tr };

function fmtTime(iso: string, _lang: Lang): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function Switch({
  checked, label, disabled, onChange,
}: {
  checked: boolean; label: string; disabled: boolean; onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-40 ${checked ? "bg-[var(--accent)]" : "bg-[var(--border)]"}`}
    >
      <span
        aria-hidden
        className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all ${checked ? "start-[22px]" : "start-0.5"}`}
      />
    </button>
  );
}

// Minimal ZIP writer (store method, no compression) so the owner can
// download the source snapshot as one archive without extra dependencies.
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of data) {
    crc = (CRC_TABLE[(crc ^ byte) & 0xff] ?? 0) ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function zipStore(entries: { path: string; content: string }[]): Blob {
  const enc = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  for (const entry of entries) {
    const name = enc.encode(entry.path);
    const data = enc.encode(entry.content);
    const crc = crc32(data);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, 0x0800, true); // UTF-8 filenames
    local.setUint16(8, 0, true); // store
    local.setUint32(14, crc, true);
    local.setUint32(18, data.length, true);
    local.setUint32(22, data.length, true);
    local.setUint16(26, name.length, true);
    chunks.push(new Uint8Array(local.buffer), name, data);

    const cd = new DataView(new ArrayBuffer(46));
    cd.setUint32(0, 0x02014b50, true);
    cd.setUint16(4, 20, true);
    cd.setUint16(6, 20, true);
    cd.setUint16(8, 0x0800, true);
    cd.setUint32(16, crc, true);
    cd.setUint32(20, data.length, true);
    cd.setUint32(24, data.length, true);
    cd.setUint16(28, name.length, true);
    cd.setUint32(42, offset, true);
    central.push(new Uint8Array(cd.buffer), name);
    offset += 30 + name.length + data.length;
  }
  const centralSize = central.reduce((sum, c) => sum + c.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, entries.length, true);
  end.setUint16(10, entries.length, true);
  end.setUint32(12, centralSize, true);
  end.setUint32(16, offset, true);
  return new Blob([...chunks, ...central, new Uint8Array(end.buffer)] as BlobPart[], {
    type: "application/zip",
  });
}

export function ControlCenter({
  lang, onNavigate,
}: {
  lang: Lang;
  onNavigate: (v: BvView) => void;
}) {
  const aiConsent = useAiConsent();
  const t = S[lang];
  const queryClient = useQueryClient();
  const [confirmStop, setConfirmStop] = useState(false);
  const [confirmResume, setConfirmResume] = useState(false);
  const [shieldText, setShieldText] = useState("");
  const [shieldResult, setShieldResult] = useState<ShieldResult | null>(null);
  const [shieldError, setShieldError] = useState("");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [notice, setNotice] = useState("");

  const control = useQuery({
    queryKey: ["control-center"],
    queryFn: () => api.getControlCenter({}),
  });
  const analyses = useQuery({
    queryKey: ["analyses"],
    queryFn: () => api.listAnalyses({ limit: 100 }),
  });
  const deadlines = useQuery({
    queryKey: ["deadlines"],
    queryFn: () => api.listDeadlines({}),
  });

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: ["control-center"] });
  };
  const permMut = useMutation({
    mutationFn: (args: { agentKey: AgentKey; enabled?: boolean; requiresApproval?: boolean }) =>
      api.setAgentPermission(args),
    onSuccess: invalidate,
    onError: (e) => setNotice(e instanceof Error ? e.message : t.error),
  });
  const stopMut = useMutation({
    mutationFn: (stop: boolean) => api.setEmergencyStop({ stop }),
    onSuccess: async () => {
      setConfirmStop(false);
      setConfirmResume(false);
      await invalidate();
    },
    onError: (e) => setNotice(e instanceof Error ? e.message : t.error),
  });
  const decideMut = useMutation({
    mutationFn: (args: { id: number; approve: boolean }) => api.decideApproval(args),
    onSuccess: invalidate,
    onError: (e) => setNotice(e instanceof Error ? e.message : t.error),
  });
  const deleteMut = useMutation({
    mutationFn: (id: number) => api.deleteAnalysis({ id }),
    onSuccess: async () => {
      setDeleteId(null);
      await queryClient.invalidateQueries({ queryKey: ["analyses"] });
      await queryClient.invalidateQueries({ queryKey: ["deadlines"] });
    },
    onError: (e) => setNotice(e instanceof Error ? e.message : t.error),
  });
  const exportMut = useMutation({
    mutationFn: () => api.exportVault({}),
    onSuccess: async (data) => {
      const blob = new Blob([data.json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = data.filename;
      a.click();
      URL.revokeObjectURL(url);
      await invalidate();
    },
    onError: (e) => setNotice(e instanceof Error ? e.message : t.error),
  });
  const sourceInfo = useQuery({
    queryKey: ["source-export-info"],
    queryFn: () => api.getSourceExportInfo({}),
  });
  const sourceMut = useMutation({
    mutationFn: () => api.exportSourceSnapshot({}),
    onSuccess: async (snap) => {
      const blob = zipStore([
        { path: "MANIFEST.md", content: snap.manifest },
        { path: "BUILD.md", content: snap.buildDoc },
        {
          path: "SHA256SUMS",
          content: `${snap.files.map((f) => `${f.sha256}  ${f.path}`).join("\n")}\n`,
        },
        ...snap.files.map((f) => ({ path: f.path, content: f.content })),
      ]);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = snap.filename;
      a.click();
      URL.revokeObjectURL(url);
      setNotice(t.srcDone);
      await invalidate();
    },
    onError: (e) => setNotice(e instanceof Error ? e.message : t.error),
  });
  const shieldMut = useMutation({
    mutationFn: async (text: string): Promise<ShieldResult> => {
      const trimmed = text.trim();
      const looksLikeUrl =
        /^https?:\/\/\S+$/i.test(trimmed) ||
        (/^\S+\.[a-z]{2,}(\/\S*)?$/i.test(trimmed) && !trimmed.includes(" "));
      if (looksLikeUrl) {
        return api.checkLink({ url: trimmed, claimedSender: "", language: lang, aiConsent: hasAiConsent() });
      }
      return api.checkScam({ text: trimmed, language: lang, aiConsent: hasAiConsent() });
    },
    onSuccess: (r) => {
      setShieldResult(r);
      setShieldError("");
    },
    onError: (e) => {
      setShieldResult(null);
      setShieldError(e instanceof Error ? e.message : t.error);
    },
  });

  const data: Control | undefined = control.data;
  const isOwner = data?.isOwner ?? false;
  const pending = (data?.approvals ?? []).filter((a) => a.status === "pending");
  const decided = (data?.approvals ?? []).filter((a) => a.status !== "pending").slice(0, 6);

  const vaultItems = useMemo(() => {
    const items = analyses.data?.items ?? [];
    const q = search.trim().toLowerCase();
    return items.filter((i) => {
      if (typeFilter !== "all" && i.docType !== typeFilter) return false;
      if (q && !`${i.title} ${spacePercents(i.summary)}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [analyses.data, search, typeFilter]);

  const upcoming = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return (deadlines.data?.deadlines ?? [])
      .filter((d) => d.status === "open" && d.dueDate >= today)
      .slice(0, 5);
  }, [deadlines.data]);

  if (control.isLoading) {
    return <p className="py-16 text-center text-[var(--dim)]">{t.loading}</p>;
  }

  return (
    <div className="bv-module-page bv-control-page py-6">
      <section className="text-center">
        <p className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent)] px-3 py-1 text-xs font-semibold text-[var(--accent)]">
          <Gauge size={14} aria-hidden /> BismarkVault AI
        </p>
        <h2 className="font-display mt-3 text-3xl font-bold leading-snug sm:text-4xl">{t.title}</h2>
        <p className="mx-auto mt-2 max-w-2xl text-base leading-relaxed text-[var(--dim)]">{t.subtitle}</p>
        {!isOwner && (
          <p className="mx-auto mt-4 max-w-2xl rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-sm text-[var(--dim)]">
            {t.ownerOnly}
          </p>
        )}
      </section>

      {notice && (
        <p role="alert" className="mt-4 rounded-2xl border border-[var(--accent)] bg-[var(--surface)] p-4 text-sm">
          {notice}
        </p>
      )}

      {/* Emergency stop */}
      <section
        aria-label={t.stopBtn}
        className={`mt-8 rounded-3xl border p-5 sm:p-6 ${data?.emergencyStop ? "border-red-700 bg-red-50" : "border-[var(--border)] bg-[var(--surface)]"}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className={`flex h-12 w-12 items-center justify-center rounded-full ${data?.emergencyStop ? "bg-red-700 text-white" : "bg-[var(--accent-soft)] text-[var(--accent)]"}`}>
              {data?.emergencyStop ? <AlertOctagon size={24} aria-hidden /> : <ShieldCheck size={24} aria-hidden />}
            </span>
            <div>
              <p className="text-lg font-bold">{data?.emergencyStop ? t.stopped : t.running}</p>
              {data?.emergencyStop && data.stoppedAt && (
                <p className="text-sm text-[var(--dim)]">{t.stoppedAt}: {fmtTime(data.stoppedAt, lang)}</p>
              )}
            </div>
          </div>
          {isOwner && !data?.emergencyStop && !confirmStop && (
            <button
              type="button"
              onClick={() => setConfirmStop(true)}
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-red-700 px-5 py-2.5 font-bold text-white"
            >
              <AlertOctagon size={18} aria-hidden /> {t.stopBtn}
            </button>
          )}
          {isOwner && data?.emergencyStop && !confirmResume && (
            <button
              type="button"
              onClick={() => setConfirmResume(true)}
              className="bv-capsule inline-flex min-h-11 items-center gap-2"
            >
              <Play size={18} aria-hidden /> {t.resumeBtn}
            </button>
          )}
        </div>
        {confirmStop && (
          <div className="mt-4 rounded-2xl border border-red-300 bg-white p-4">
            <p className="text-sm leading-relaxed">{t.stopConfirm}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={stopMut.isPending}
                onClick={() => stopMut.mutate(true)}
                className="min-h-11 rounded-full bg-red-700 px-5 py-2 font-bold text-white disabled:opacity-50"
              >
                {t.confirm}
              </button>
              <button
                type="button"
                onClick={() => setConfirmStop(false)}
                className="min-h-11 rounded-full border border-[var(--border)] px-5 py-2 font-semibold"
              >
                {t.cancel}
              </button>
            </div>
          </div>
        )}
        {confirmResume && (
          <div className="mt-4 rounded-2xl border border-[var(--border)] bg-white p-4">
            <p className="text-sm leading-relaxed">{t.resumeConfirm}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={stopMut.isPending}
                onClick={() => stopMut.mutate(false)}
                className="bv-capsule min-h-11"
              >
                {t.confirmResume}
              </button>
              <button
                type="button"
                onClick={() => setConfirmResume(false)}
                className="min-h-11 rounded-full border border-[var(--border)] px-5 py-2 font-semibold"
              >
                {t.cancel}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Agents & permissions */}
      <section aria-label={t.agentsTitle} className="mt-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
        <h3 className="flex items-center gap-2 text-lg font-bold">
          <Users size={20} className="text-[var(--accent)]" aria-hidden /> {t.agentsTitle}
        </h3>
        <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{t.agentsNote}</p>
        <ul className="mt-4 space-y-3">
          {(data?.agents ?? []).map((agent) => {
            const Icon = AGENT_ICONS[agent.key];
            const [name, desc] = t.agents[agent.key];
            return (
              <li
                key={agent.key}
                className={`rounded-2xl border border-[var(--border)] bg-[var(--surface2)] p-4 ${agent.enabled && !data?.emergencyStop ? "" : "opacity-70"}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-[210px] flex-1 items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                      <Icon size={20} aria-hidden />
                    </span>
                    <div>
                      <p className="font-bold">{name}</p>
                      <p className="text-sm leading-relaxed text-[var(--dim)]">{desc}</p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className={`text-xs font-bold ${agent.enabled ? "text-[var(--ok)]" : "text-[var(--dim)]"}`}>
                      {agent.enabled ? t.enabled : t.disabled}
                    </span>
                    <Switch
                      checked={agent.enabled}
                      label={`${name}: ${t.enabled}`}
                      disabled={!isOwner || permMut.isPending}
                      onChange={(v) => permMut.mutate({ agentKey: agent.key, enabled: v })}
                    />
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between gap-3 border-t border-[var(--border)] pt-3">
                  <span className="text-sm font-semibold">{t.approval}</span>
                  <Switch
                    checked={agent.requiresApproval}
                    label={`${name}: ${t.approval}`}
                    disabled={!isOwner || permMut.isPending}
                    onChange={(v) => permMut.mutate({ agentKey: agent.key, requiresApproval: v })}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Human approvals */}
      <section aria-label={t.approvalsTitle} className="mt-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
        <h3 className="flex items-center gap-2 text-lg font-bold">
          <Check size={20} className="text-[var(--accent)]" aria-hidden /> {t.approvalsTitle}
          {pending.length > 0 && (
            <span className="rounded-full bg-red-700 px-2.5 py-0.5 text-xs font-bold text-white" dir="ltr">
              {pending.length}
            </span>
          )}
        </h3>
        <p className="mt-1 text-sm text-[var(--dim)]">{t.approvalNote}</p>
        {pending.length === 0 && decided.length === 0 ? (
          <p className="mt-4 rounded-2xl bg-[var(--surface2)] p-4 text-sm text-[var(--dim)]">{t.approvalsEmpty}</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {[...pending, ...decided].map((a) => (
              <li key={a.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface2)] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-bold">
                    {t.agents[a.agentKey as AgentKey]?.[0] ?? a.agentKey}
                    <span className="ms-2 text-xs font-semibold text-[var(--dim)]" dir="ltr">{a.actionLabel}</span>
                  </p>
                  <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-bold text-[var(--accent)]">
                    {t.status[a.status] ?? a.status}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[var(--dim)]">{fmtTime(a.createdAt, lang)}</p>
                {a.status === "pending" && isOwner && (
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      disabled={decideMut.isPending}
                      onClick={() => decideMut.mutate({ id: a.id, approve: true })}
                      className="bv-capsule min-h-11"
                    >
                      <Check size={16} aria-hidden /> {t.approve}
                    </button>
                    <button
                      type="button"
                      disabled={decideMut.isPending}
                      onClick={() => decideMut.mutate({ id: a.id, approve: false })}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[var(--border)] px-5 py-2 font-semibold"
                    >
                      <X size={16} aria-hidden /> {t.reject}
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Quick Shield check */}
      <section aria-label={t.shieldTitle} className="mt-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
        <h3 className="flex items-center gap-2 text-lg font-bold">
          <ShieldAlert size={20} className="text-[var(--accent)]" aria-hidden /> {t.shieldTitle}
        </h3>
        <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{t.shieldNote}</p>
        <AiConsentGate lang={lang} />
        <label className="sr-only" htmlFor="bv-control-shield">{t.shieldTitle}</label>
        <textarea
          id="bv-control-shield"
          value={shieldText}
          onChange={(e) => setShieldText(e.target.value)}
          placeholder={t.shieldPlaceholder}
          rows={3}
          {...FIELDS.checkScam.text}
          className="mt-3 w-full rounded-2xl border border-[var(--border)] bg-[var(--surface2)] p-4 text-base outline-none focus:border-[var(--accent)]"
        />
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={shieldMut.isPending || shieldText.trim().length < 4 || !aiConsent}
            onClick={() => shieldMut.mutate(shieldText)}
            className="bv-capsule min-h-11 disabled:opacity-50"
          >
            <ShieldCheck size={16} aria-hidden />
            {shieldMut.isPending ? t.shieldChecking : t.shieldBtn}
          </button>
          <button
            type="button"
            onClick={() => onNavigate("shield")}
            className="min-h-11 rounded-full border border-[var(--border)] px-5 py-2 font-semibold"
          >
            {t.openShield}
          </button>
        </div>
        {shieldError && (
          <p role="alert" className="mt-3 rounded-2xl border border-[var(--accent)] bg-[var(--surface2)] p-4 text-sm">
            {shieldError}
          </p>
        )}
        {shieldResult && (
          <div className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--surface2)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-lg font-bold">{t.verdict[shieldResult.verdict]}</p>
              <p className="text-sm font-bold" dir="ltr">
                {t.riskScore}: {shieldResult.score}/100
              </p>
            </div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[var(--border)]" dir="ltr">
              <div
                className={`h-full rounded-full ${shieldResult.score >= 70 ? "bg-red-600" : shieldResult.score >= 40 ? "bg-amber-500" : "bg-emerald-600"}`}
                style={{ width: `${shieldResult.score}%` }}
              />
            </div>
            <p className="mt-3 leading-relaxed">{spacePercents(shieldResult.summary)}</p>
            {shieldResult.signals.length > 0 && (
              <ul className="mt-3 space-y-2">
                {shieldResult.signals.map((s, i) => (
                  <li key={i} className="rounded-xl bg-[var(--surface)] p-3 text-sm">
                    <span className="font-bold">{spacePercents(s.title)}</span>
                    <span className="mt-0.5 block text-[var(--dim)]">{spacePercents(s.detail)}</span>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <p className="font-bold text-[var(--ok)]">{t.doNow}</p>
                <ul className="mt-1 list-disc space-y-1 ps-5 text-sm leading-relaxed">
                  {shieldResult.doNow.map((x, i) => <li key={i}>{x}</li>)}
                </ul>
              </div>
              <div>
                <p className="font-bold text-red-700">{t.doNot}</p>
                <ul className="mt-1 list-disc space-y-1 ps-5 text-sm leading-relaxed">
                  {shieldResult.doNot.map((x, i) => <li key={i}>{x}</li>)}
                </ul>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Smart vault */}
      <section aria-label={t.vaultTitle} className="mt-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="flex items-center gap-2 text-lg font-bold">
            <History size={20} className="text-[var(--accent)]" aria-hidden /> {t.vaultTitle}
          </h3>
          {isOwner && (
            <button
              type="button"
              disabled={exportMut.isPending}
              onClick={() => exportMut.mutate()}
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--accent)] px-4 py-2 font-bold text-[var(--accent)] disabled:opacity-50"
            >
              <Download size={16} aria-hidden /> {t.exportBtn}
            </button>
          )}
        </div>
        <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{t.vaultNote}</p>

        {analyses.data && !analyses.data.vaultAccess ? (
          <p className="mt-4 rounded-2xl bg-[var(--surface2)] p-4 text-sm text-[var(--dim)]">{t.vaultPrivate}</p>
        ) : (
          <>
            <div className="relative mt-4">
              <Search size={18} aria-hidden className="absolute start-3 top-1/2 -translate-y-1/2 text-[var(--dim)]" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.searchPh}
                aria-label={t.searchPh}
                className="min-h-11 w-full rounded-full border border-[var(--border)] bg-[var(--surface2)] py-2.5 pe-4 ps-10 text-base outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={t.vaultTitle}>
              {["all", "contract", "invoice", "letter", "other"].map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={typeFilter === k}
                  onClick={() => setTypeFilter(k)}
                  className={`min-h-11 rounded-full px-4 py-2 text-sm font-bold ${typeFilter === k ? "bg-[var(--text)] text-[var(--bg)]" : "border border-[var(--border)]"}`}
                >
                  {k === "all" ? t.all : t.types[k]}
                </button>
              ))}
            </div>
            {vaultItems.length === 0 ? (
              <p className="mt-4 rounded-2xl bg-[var(--surface2)] p-4 text-sm text-[var(--dim)]">{t.vaultEmpty}</p>
            ) : (
              <ul className="mt-4 space-y-2">
                {vaultItems.slice(0, 12).map((i) => (
                  <li key={i.id} className="flex items-start justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface2)] p-4">
                    <div className="min-w-0">
                      <p className="truncate font-bold">{spacePercents(i.title)}</p>
                      <p className="mt-0.5 line-clamp-2 text-sm text-[var(--dim)]">{spacePercents(i.summary)}</p>
                      <p className="mt-1 text-xs text-[var(--dim)]">
                        {t.types[i.docType] ?? i.docType} · {fmtTime(i.createdAt, lang)}
                      </p>
                    </div>
                    {isOwner && (
                      deleteId === i.id ? (
                        <span className="flex shrink-0 flex-col gap-1.5">
                          <button
                            type="button"
                            disabled={deleteMut.isPending}
                            onClick={() => deleteMut.mutate(i.id)}
                            className="min-h-11 rounded-full bg-red-700 px-3 py-1.5 text-xs font-bold text-white"
                          >
                            {t.deleteConfirm}
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteId(null)}
                            className="min-h-11 rounded-full border border-[var(--border)] px-3 py-1.5 text-xs font-semibold"
                          >
                            {t.cancel}
                          </button>
                        </span>
                      ) : (
                        <button
                          type="button"
                          aria-label={`${t.deleteBtn}: ${i.title}`}
                          onClick={() => setDeleteId(i.id)}
                          className="flex min-h-11 shrink-0 items-center gap-1 rounded-full border border-[var(--border)] px-3 py-1.5 text-xs font-semibold text-red-700"
                        >
                          <Trash2 size={14} aria-hidden /> {t.deleteBtn}
                        </button>
                      )
                    )}
                  </li>
                ))}
              </ul>
            )}

            <h4 className="mt-6 flex items-center gap-2 font-bold">
              <CalendarClock size={18} className="text-[var(--accent)]" aria-hidden /> {t.upcoming}
            </h4>
            {upcoming.length === 0 ? (
              <p className="mt-2 text-sm text-[var(--dim)]">{t.noDeadlines}</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {upcoming.map((d) => (
                  <li key={d.id} className="flex items-center justify-between gap-3 rounded-2xl bg-[var(--surface2)] p-3.5">
                    <span className="min-w-0 truncate font-semibold">{d.title}</span>
                    <span className="shrink-0 rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-bold text-[var(--accent)]" dir="ltr">
                      {d.dueDate}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <button
              type="button"
              onClick={() => onNavigate("history")}
              className="mt-4 min-h-11 rounded-full border border-[var(--border)] px-5 py-2 font-semibold"
            >
              {t.openVault}
            </button>
          </>
        )}
      </section>

      {/* Source snapshot export — owner only, never rendered for others */}
      {isOwner && sourceInfo.data?.isOwner && (
        <section aria-label={t.srcTitle} className="mt-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="flex items-center gap-2 text-lg font-bold">
              <Code2 size={20} className="text-[var(--accent)]" aria-hidden /> {t.srcTitle}
            </h3>
            <button
              type="button"
              disabled={sourceMut.isPending}
              onClick={() => sourceMut.mutate()}
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--accent)] px-4 py-2 font-bold text-[var(--accent)] disabled:opacity-50"
            >
              <Download size={16} aria-hidden /> {t.srcBtn}
            </button>
          </div>
          <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{t.srcNote}</p>
          <p className="mt-2 text-xs text-[var(--dim)]">
            <span dir="ltr">{sourceInfo.data.fileCount}</span> {t.srcMeta}{" "}
            {sourceInfo.data.generatedAt ? fmtTime(sourceInfo.data.generatedAt, lang) : ""} ·{" "}
            <span dir="ltr">{Math.round(sourceInfo.data.totalBytes / 1024)} KB</span>
          </p>
          <ul className="mt-3 space-y-1 text-xs leading-relaxed text-[var(--dim)]" dir="ltr">
            {sourceInfo.data.excluded.map((line) => (
              <li key={line}>✕ {line}</li>
            ))}
          </ul>
        </section>
      )}

      {/* Audit log */}
      <section aria-label={t.auditTitle} className="mt-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
        <h3 className="flex items-center gap-2 text-lg font-bold">
          <History size={20} className="text-[var(--accent)]" aria-hidden /> {t.auditTitle}
        </h3>
        {(data?.audit ?? []).length === 0 ? (
          <p className="mt-3 rounded-2xl bg-[var(--surface2)] p-4 text-sm text-[var(--dim)]">{t.auditEmpty}</p>
        ) : (
          <ol className="mt-4 space-y-0">
            {(data?.audit ?? []).map((e) => (
              <li key={e.id} className="flex items-start gap-3 border-b border-[var(--border)] py-3 last:border-b-0">
                <span
                  aria-hidden
                  className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${e.eventType.startsWith("blocked") || e.eventType === "emergency_stop_on" ? "bg-red-600" : "bg-[var(--accent)]"}`}
                />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">
                    {t.events[e.eventType] ?? e.eventType}
                    {e.agentKey && (
                      <span className="ms-2 text-sm font-normal text-[var(--dim)]">
                        {t.agents[e.agentKey as AgentKey]?.[0] ?? e.agentKey}
                      </span>
                    )}
                  </p>
                  {e.detail && <p className="text-xs text-[var(--dim)]" dir="ltr">{e.detail}</p>}
                </div>
                <time className="shrink-0 text-xs text-[var(--dim)]">{fmtTime(e.createdAt, lang)}</time>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
