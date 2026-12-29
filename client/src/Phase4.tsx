import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle, Check, Download, FileSearch, Gauge, Link2, MonitorSmartphone,
  Network, Radar, Search, ShieldAlert, ShieldCheck, Trash2, Upload,
} from "lucide-react";
import { actionFields } from "./runtime-client";
import type { Actions } from "../../server/src/actions";
import { api, type ApiResponse } from "./api";
import type { BvView } from "./MenuSlider";

const FIELDS = actionFields<typeof Actions>();
export type Lang = "ar" | "en" | "de" | "es" | "fr" | "tr";
type Data = ApiResponse<typeof api, "getPhase4">;
type TrustResult = ApiResponse<typeof api, "checkTrust">;

const cardCls = "rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5";
const btnCls = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-5 py-2.5 font-bold text-[var(--on-accent)] disabled:opacity-40";
const ghostCls = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[var(--border)] px-4 py-2 text-sm font-semibold disabled:opacity-40";
const chipCls = "min-h-11 rounded-full border px-4 py-2 text-sm font-semibold";
const inputCls = "w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3 text-base outline-none focus:border-[var(--accent)]";

const ar = {
  loading: "جارٍ التحميل…", error: "حدث خطأ. حاول مرة أخرى.",
  sensitive: "إجراء حساس يحكمه مركز السيطرة والكبح: وافق هناك أولًا ثم أعد المحاولة هنا.",
  openControl: "افتح مركز السيطرة والكبح", ownerOnly: "الحفظ والبلاغات خاصة بمالك المشروع. الفحص المحلي يعمل للجميع دون رفع أي ملف.",
  deleteBtn: "حذف", confirmDelete: "تأكيد الحذف النهائي؟", cancel: "إلغاء",
  // Sentinel
  senTitle: "BismarkShield Sentinel",
  senSub: "مركز حالة وحماية للكمبيوتر والهاتف. اليوم يعمل الفحص محليًا داخل متصفحك: روابط وملفات نصية تختارها دون رفعها إلى أي خادم. تطبيقات Windows وmacOS وAndroid وiOS قيد التطوير — لا توجد ملفات تحميل بعد، ولن نضع روابط وهمية.",
  platforms: "حالة الإصدارات", inDev: "قيد التطوير", webNow: "يعمل الآن في الويب",
  platformNotes: {
    windows: "فحص روابط وملفات وتنبيهات نظام — مخطط، بلا ملف تحميل بعد.",
    macos: "فحص محلي وتنبيهات — مخطط، بلا ملف تحميل بعد.",
    android: "فحص روابط ورسائل — مخطط، بلا ملف تحميل بعد.",
    ios: "فحص روابط وقائمة حماية — مخطط ضمن حدود نظام iOS، بلا ملف تحميل بعد.",
    web: "فحص محلي للروابط والملفات النصية وقائمة حماية وتنبيهات — متاح هنا الآن.",
  } as Record<string, string>,
  noDownload: "لا تحميل متاحًا بعد",
  localScan: "فحص محلي داخل المتصفح",
  localNote: "لا يُرفع الملف ولا الرابط. نقرأ الملف النصي على جهازك فقط (حتى 1MB)، ولا نحفظ إلا ملخصًا تختاره أنت إن كنت المالك.",
  urlLabel: "رابط للفحص المحلي", urlPh: "الصق الرابط هنا…", scanUrl: "افحص الرابط محليًا",
  fileLabel: "ملف نصي للفحص المحلي", chooseFile: "اختر ملفًا نصيًا",
  textLabel: "أو الصق نصًا للفحص المحلي", textPh: "الصق نص فاتورة أو رسالة هنا…", scanText: "افحص النص محليًا",
  calcBase: "الأساس", calcSum: "مجموع النقاط", calcTotal: "المجموع قبل الحصر بين 0 و100", calcClamped: "محصور بين 0 و100",
  scanResult: "نتيجة الفحص المحلي", score: "درجة الأمان",
  verdicts: { safe: "يبدو آمنًا — تحقق دائمًا", caution: "حذر: توجد علامات تستحق التحقق", danger: "خطر: علامات قوية، لا تتابع" } as Record<string, string>,
  saveSummary: "حفظ الملخص فقط", saved: "حُفظ الملخص.",
  checklist: "قائمة الحماية", checklistNote: "علّم ما أنجزته. للمالك تُحفظ القائمة؛ لغير المالك تبقى في هذه الجلسة فقط.",
  checks: {
    updates: "تحديث نظام التشغيل والتطبيقات والمتصفح",
    passkeys: "مفاتيح مرور Passkeys للحسابات المهمة",
    mfa: "تحقق بخطوتين للبريد والبنك",
    backup: "نسخة احتياطية حديثة ومجربة الاستعادة",
    screen_lock: "قفل شاشة قوي وبصمة أو وجه",
    permissions: "مراجعة صلاحيات التطبيقات والإشعارات",
    recovery: "بريد ورقم استعادة محدّثان",
    downloads: "لا تثبيت من خارج المتاجر الرسمية",
  } as Record<string, string>,
  alerts: "تنبيهات Sentinel",
  alertChecklist: (n: number) => `${n} بند حماية لم يكتمل بعد.`,
  alertDanger: (n: number) => `${n} فحص محفوظ بنتيجة خطر — راجعه ولا تتابع تلك الروابط أو الملفات.`,
  alertPlatform: "تطبيقات الأجهزة قيد التطوير: الحماية الحالية هي فحص الويب المحلي وقائمة الحماية.",
  alertNone: "لا تنبيهات خطر محفوظة. أكمل قائمة الحماية وافحص قبل الضغط.",
  savedScans: "ملخصات فحص محفوظة", scansEmpty: "لا ملخصات محفوظة بعد. افحص رابطًا أو ملفًا ثم احفظ الملخص إن أردت.",
  // Trust
  trustTitle: "شبكة الثقة",
  trustSub: "تحقق من شركة أو رابط أو فاتورة بإشارات خطر ودرجة ثقة مفسّرة نقطةً نقطة. لا ندّعي سمعة خارجية ولا أرقامًا من مصادر غير موجودة: الدرجة من بنية ما تلصقه ومن بلاغات محفوظة هنا فقط.",
  kinds: { company: "شركة", link: "رابط", invoice: "فاتورة" } as Record<string, string>,
  trustInput: "الصق بيانات الشركة أو الرابط أو نص الفاتورة",
  trustPh: "مثال: اسم الشركة وشكلها القانوني وعنوانها ورقم سجلها وبريدها — أو رابط — أو نص فاتورة فيه IBAN…",
  checkBtn: "تحقق الآن", checking: "جارٍ التحقق…",
  trustScore: "درجة الثقة", points: "نقطة",
  trustVerdicts: { trusted_signals: "إشارات ثقة جيدة — تحقق قبل الدفع دائمًا", mixed: "إشارات مختلطة — تحقق من مصدر رسمي مستقل", risky: "إشارات خطر — لا تدفع ولا تضغط قبل تحقق مستقل" } as Record<string, string>,
  community: (n: number) => n === 0 ? "لا بلاغات مجتمعية محفوظة هنا عن هذا المؤشر. هذا لا يعني أنه آمن." : `${n} بلاغ مجتمعي محفوظ هنا عن هذا المؤشر.`,
  searchTitle: "بحث في مؤشرات مجتمعية آمنة",
  searchNote: "ابحث بنطاق أو شركة أو IBAN أو هاتف أو بريد. البحث بمطابقة مشفرة، والنتيجة عدد وفئات فقط — بلا أسماء مبلغين وبلا بيانات شخصية.",
  indKinds: { domain: "نطاق", company: "شركة", iban: "IBAN", phone: "هاتف", email: "بريد" } as Record<string, string>,
  indInput: "المؤشر للبحث أو البلاغ", searchBtn: "ابحث", searching: "جارٍ البحث…",
  searchNone: "لا مؤشرات محفوظة هنا بهذه المطابقة. غياب البلاغ ليس شهادة أمان.",
  searchFound: (n: number, cats: string) => `وجدنا ${n} بلاغًا محفوظًا. الفئات: ${cats}`,
  reportTitle: "بلاغ احتيال مجهول الهوية",
  reportNote: "بموافقة صريحة وبلا بيانات شخصية: نحفظ بصمة مشفرة للمؤشر ونسخة مقنّعة وفئة الاحتيال فقط. لا اسم ولا نص حر. البلاغ إجراء حساس بموافقة مركز السيطرة.",
  categories: { phishing: "تصيد", fake_invoice: "فاتورة مزيفة", impersonation: "انتحال", non_delivery: "عدم تسليم", other: "أخرى" } as Record<string, string>,
  consent: "أوافق صراحة على حفظ بصمة المؤشر المقنّعة وفئته فقط، دون أي بيانات شخصية عني أو عن غيري.",
  reportBtn: "إرسال البلاغ المجهول", reportSaved: "حُفظ البلاغ المجهول.",
  consentRequired: "فعّل الموافقة الصريحة أولًا.",
  reportsList: "بلاغات محفوظة (مقنّعة)", reportsEmpty: "لا بلاغات محفوظة بعد.",
  history: "فحوص ثقة محفوظة", historyEmpty: "لا فحوص محفوظة بعد.",
  signals: {
    https: "الرابط يستخدم HTTPS", no_https: "الرابط بلا HTTPS", ip_host: "المضيف عنوان IP لا نطاق",
    punycode: "نطاق Punycode قد يخفي حروفًا مشابهة", many_subdomains: "نطاقات فرعية كثيرة", unusual_port: "منفذ غير معتاد في الرابط",
    risky_tld: "امتداد نطاق كثير الاستخدام في الاحتيال", shortener: "رابط مختصر يخفي الوجهة",
    brand_lookalike: "اسم علامة معروف داخل نطاق غير رسمي", credentials_in_url: "بيانات دخول داخل الرابط نفسه",
    very_long_url: "رابط طويل جدًا", unparseable: "تعذر فهم بنية الرابط",
    no_structural_flags: "لا علامات بنيوية خطرة في الرابط",
    legal_form: "شكل قانوني مذكور", no_legal_form: "لا شكل قانوني واضح",
    register_number: "رقم سجل تجاري مذكور", vat_id: "رقم ضريبي مذكور",
    full_address: "عنوان كامل مع رمز بريدي", no_full_address: "لا عنوان كامل واضح",
    free_email: "بريد مجاني لجهة تدّعي أنها شركة", pressure: "لغة ضغط واستعجال",
    unusual_payment: "طلب دفع غير معتاد", iban_valid: "IBAN صحيح بنيويًا (فحص Mod-97)",
    iban_invalid: "IBAN غير صحيح بنيويًا", no_iban: "لا IBAN في النص",
    invoice_number: "رقم فاتورة مذكور", bank_details_changed: "ادعاء تغيير بيانات بنكية",
    community_reports: "بلاغات مجتمعية محفوظة هنا",
    script_tag: "وسوم سكربت داخل الملف", macro_words: "كلمات ماكرو أو تنفيذ أوامر",
    urls_found: "روابط داخل الملف", credential_words: "طلب كلمات مرور أو رموز تحقق",
    executable_ext: "امتداد ملف تنفيذي أو سكربت", double_ext: "امتداد مزدوج مضلل",
    clean_text: "لا علامات خطرة واضحة في النص", payment_pressure: "ضغط دفع داخل الملف",
    iban_found: "وجدنا IBAN في النص — تحقق منه من مصدر رسمي مستقل قبل أي دفع",
    amount_found: "وجدنا مبلغًا ماليًا في النص", date_found: "وجدنا تاريخًا في النص",
    percent_found: "وجدنا نسبة مئوية في النص",
  } as Record<string, string>,
};
type Dict = typeof ar;
const en: Dict = {
  ...ar,
  loading: "Loading…", error: "Something went wrong. Try again.",
  sensitive: "Sensitive action governed by the Control & Brake Center: approve there first, then retry here.",
  openControl: "Open Control & Brake Center", ownerOnly: "Saving and reports are owner-only. Local scanning works for everyone without uploading any file.",
  deleteBtn: "Delete", confirmDelete: "Confirm permanent deletion?", cancel: "Cancel",
  senSub: "A status and protection center for computer and phone. Today scanning runs locally in your browser: links and text files you choose, never uploaded. Windows, macOS, Android and iOS apps are in development — no download files exist yet, and we will not fake links.",
  platforms: "Release status", inDev: "In development", webNow: "Works now on the web",
  platformNotes: {
    windows: "Link/file scanning and system alerts — planned, no download yet.",
    macos: "Local scanning and alerts — planned, no download yet.",
    android: "Link and message scanning — planned, no download yet.",
    ios: "Link scanning and protection checklist within iOS limits — planned, no download yet.",
    web: "Local link and text-file scanning, checklist and alerts — available here now.",
  },
  noDownload: "No download available yet",
  localScan: "Local in-browser scan",
  localNote: "Neither file nor link is uploaded. The text file is read on your device only (up to 1MB); only a summary you choose is saved, if you are the owner.",
  urlLabel: "Link for local scan", urlPh: "Paste the link here…", scanUrl: "Scan link locally",
  fileLabel: "Text file for local scan", chooseFile: "Choose a text file",
  textLabel: "Or paste text for a local scan", textPh: "Paste invoice or message text here…", scanText: "Scan text locally",
  calcBase: "Base", calcSum: "Points sum", calcTotal: "Total before clamping to 0–100", calcClamped: "clamped to 0–100",
  scanResult: "Local scan result", score: "Safety score",
  verdicts: { safe: "Looks safe — always verify", caution: "Caution: signs worth checking", danger: "Danger: strong signs, do not continue" },
  saveSummary: "Save summary only", saved: "Summary saved.",
  checklist: "Protection checklist", checklistNote: "Tick what you have done. For the owner it is saved; for others it stays in this session only.",
  checks: {
    updates: "Update OS, apps and browser", passkeys: "Passkeys for important accounts",
    mfa: "Two-step verification for email and bank", backup: "Recent backup with tested restore",
    screen_lock: "Strong screen lock with fingerprint or face", permissions: "Review app permissions and notifications",
    recovery: "Up-to-date recovery email and phone", downloads: "No installs outside official stores",
  },
  alerts: "Sentinel alerts",
  alertChecklist: (n) => `${n} protection items still incomplete.`,
  alertDanger: (n) => `${n} saved scan(s) rated danger — review them and do not follow those links or files.`,
  alertPlatform: "Device apps are in development: current protection is local web scanning plus the checklist.",
  alertNone: "No saved danger alerts. Finish the checklist and scan before you tap.",
  savedScans: "Saved scan summaries", scansEmpty: "No saved summaries yet. Scan a link or file, then save the summary if you wish.",
  trustTitle: "Trust Network",
  trustSub: "Check a company, link or invoice with risk signals and a trust score explained point by point. We claim no external reputation and no numbers from sources that do not exist: the score comes from the structure of what you paste and reports stored here only.",
  kinds: { company: "Company", link: "Link", invoice: "Invoice" },
  trustInput: "Paste company details, a link, or invoice text",
  trustPh: "Example: company name, legal form, address, register number and email — or a link — or invoice text with an IBAN…",
  checkBtn: "Check now", checking: "Checking…", trustScore: "Trust score", points: "points",
  trustVerdicts: { trusted_signals: "Good trust signals — still verify before paying", mixed: "Mixed signals — verify via an independent official source", risky: "Risk signals — do not pay or tap before independent verification" },
  community: (n) => n === 0 ? "No community reports stored here for this indicator. That does not mean it is safe." : `${n} community report(s) stored here for this indicator.`,
  searchTitle: "Search safe community indicators",
  searchNote: "Search by domain, company, IBAN, phone or email. Matching is hashed; the result is only a count and categories — no reporter names, no personal data.",
  indKinds: { domain: "Domain", company: "Company", iban: "IBAN", phone: "Phone", email: "Email" },
  indInput: "Indicator to search or report", searchBtn: "Search", searching: "Searching…",
  searchNone: "No stored indicators match here. No report is not a safety certificate.",
  searchFound: (n, cats) => `Found ${n} stored report(s). Categories: ${cats}`,
  reportTitle: "Anonymous fraud report",
  reportNote: "With explicit consent and no personal data: we store only a hashed fingerprint, a masked indicator and the fraud category. No name, no free text. Reporting is sensitive and needs Control Center approval.",
  categories: { phishing: "Phishing", fake_invoice: "Fake invoice", impersonation: "Impersonation", non_delivery: "Non-delivery", other: "Other" },
  consent: "I explicitly consent to storing only the masked indicator fingerprint and its category, with no personal data about me or anyone else.",
  reportBtn: "Submit anonymous report", reportSaved: "Anonymous report saved.",
  consentRequired: "Enable explicit consent first.",
  reportsList: "Stored reports (masked)", reportsEmpty: "No stored reports yet.",
  history: "Saved trust checks", historyEmpty: "No saved checks yet.",
  signals: {
    https: "Link uses HTTPS", no_https: "Link without HTTPS", ip_host: "Host is an IP address, not a domain",
    punycode: "Punycode domain may hide lookalike letters", many_subdomains: "Many subdomains", unusual_port: "Unusual port in the link",
    risky_tld: "Domain ending often used in fraud", shortener: "Shortened link hides destination",
    brand_lookalike: "Known brand name inside an unofficial domain", credentials_in_url: "Credentials inside the URL itself",
    very_long_url: "Very long URL", unparseable: "URL structure could not be parsed",
    no_structural_flags: "No dangerous structural signs in the link",
    legal_form: "Legal form stated", no_legal_form: "No clear legal form",
    register_number: "Commercial register number stated", vat_id: "VAT/tax ID stated",
    full_address: "Full address with postcode", no_full_address: "No clear full address",
    free_email: "Free email for an alleged company", pressure: "Pressure and urgency language",
    unusual_payment: "Unusual payment request", iban_valid: "IBAN structurally valid (Mod-97)",
    iban_invalid: "IBAN structurally invalid", no_iban: "No IBAN in the text",
    invoice_number: "Invoice number stated", bank_details_changed: "Claimed bank-detail change",
    community_reports: "Community reports stored here",
    script_tag: "Script tags inside the file", macro_words: "Macro or command-execution words",
    urls_found: "Links inside the file", credential_words: "Requests for passwords or verification codes",
    executable_ext: "Executable or script file extension", double_ext: "Misleading double extension",
    clean_text: "No clear dangerous signs in the text", payment_pressure: "Payment pressure inside the file",
    iban_found: "IBAN found in the text — verify it via an independent official source before paying",
    amount_found: "Money amount found in the text", date_found: "Date found in the text",
    percent_found: "Percentage found in the text",
  },
};
const de: Dict = { ...en,
  loading: "Laden…", error: "Etwas ist schiefgelaufen. Bitte erneut versuchen.",
  sensitive: "Sensible Aktion unter dem Kontroll- & Bremszentrum: dort zuerst zustimmen, dann hier erneut versuchen.",
  openControl: "Kontroll- & Bremszentrum öffnen", ownerOnly: "Speichern und Meldungen nur für den Eigentümer. Lokales Scannen geht für alle, ohne Upload.",
  deleteBtn: "Löschen", confirmDelete: "Endgültiges Löschen bestätigen?", cancel: "Abbrechen",
  senSub: "Status- und Schutzzentrum für Computer und Handy. Heute scannt der Browser lokal: Links und Textdateien ohne Upload. Windows-, macOS-, Android- und iOS-Apps sind in Entwicklung — noch keine Downloads, keine falschen Links.",
  platforms: "Release-Status", inDev: "In Entwicklung", webNow: "Funktioniert jetzt im Web", noDownload: "Noch kein Download",
  localScan: "Lokaler Scan im Browser", scanUrl: "Link lokal scannen", chooseFile: "Textdatei wählen",
  scanResult: "Ergebnis des lokalen Scans", score: "Sicherheitswert", saveSummary: "Nur Zusammenfassung speichern", saved: "Zusammenfassung gespeichert.",
  checklist: "Schutz-Checkliste", alerts: "Sentinel-Warnungen", savedScans: "Gespeicherte Scan-Zusammenfassungen",
  trustTitle: "Vertrauensnetzwerk", kinds: { company: "Unternehmen", link: "Link", invoice: "Rechnung" },
  checkBtn: "Jetzt prüfen", checking: "Prüfen…", trustScore: "Vertrauenswert", points: "Punkte",
  searchTitle: "Sichere Community-Indikatoren suchen", searchBtn: "Suchen", searching: "Suchen…",
  reportTitle: "Anonyme Betrugsmeldung", reportBtn: "Anonyme Meldung senden", reportSaved: "Anonyme Meldung gespeichert.",
  consentRequired: "Bitte zuerst ausdrücklich zustimmen.", history: "Gespeicherte Vertrauensprüfungen",
};
const es: Dict = { ...en,
  loading: "Cargando…", error: "Algo salió mal. Inténtalo de nuevo.",
  openControl: "Abrir centro de control y freno", deleteBtn: "Eliminar", cancel: "Cancelar",
  senSub: "Centro de estado y protección para ordenador y teléfono. Hoy el escaneo es local en tu navegador, sin subir nada. Las apps de Windows, macOS, Android e iOS están en desarrollo: aún no hay descargas ni enlaces falsos.",
  platforms: "Estado de versiones", inDev: "En desarrollo", webNow: "Funciona ahora en la web", noDownload: "Aún no hay descarga",
  localScan: "Escaneo local en el navegador", scanUrl: "Escanear enlace localmente", chooseFile: "Elegir archivo de texto",
  checklist: "Lista de protección", alerts: "Alertas Sentinel", trustTitle: "Red de confianza",
  kinds: { company: "Empresa", link: "Enlace", invoice: "Factura" }, checkBtn: "Comprobar ahora",
  trustScore: "Puntuación de confianza", searchBtn: "Buscar", reportTitle: "Informe anónimo de fraude",
  reportBtn: "Enviar informe anónimo",
};
const fr: Dict = { ...en,
  loading: "Chargement…", error: "Une erreur s'est produite. Réessayez.",
  openControl: "Ouvrir le centre de contrôle et de freinage", deleteBtn: "Supprimer", cancel: "Annuler",
  senSub: "Centre d'état et de protection pour ordinateur et téléphone. Aujourd'hui l'analyse est locale dans votre navigateur, sans envoi. Les apps Windows, macOS, Android et iOS sont en développement : aucun téléchargement, aucun faux lien.",
  platforms: "État des versions", inDev: "En développement", webNow: "Fonctionne maintenant sur le web", noDownload: "Pas encore de téléchargement",
  localScan: "Analyse locale dans le navigateur", scanUrl: "Analyser le lien localement", chooseFile: "Choisir un fichier texte",
  checklist: "Liste de protection", alerts: "Alertes Sentinel", trustTitle: "Réseau de confiance",
  kinds: { company: "Entreprise", link: "Lien", invoice: "Facture" }, checkBtn: "Vérifier maintenant",
  trustScore: "Score de confiance", searchBtn: "Rechercher", reportTitle: "Signalement anonyme de fraude",
  reportBtn: "Envoyer le signalement anonyme",
};
const tr: Dict = { ...en,
  loading: "Yükleniyor…", error: "Bir şeyler ters gitti. Tekrar deneyin.",
  openControl: "Kontrol ve Fren Merkezini aç", deleteBtn: "Sil", cancel: "İptal",
  senSub: "Bilgisayar ve telefon için durum ve koruma merkezi. Bugün tarama tarayıcınızda yereldir, hiçbir şey yüklenmez. Windows, macOS, Android ve iOS uygulamaları geliştirme aşamasındadır: henüz indirme yok, sahte bağlantı yok.",
  platforms: "Sürüm durumu", inDev: "Geliştirme aşamasında", webNow: "Şimdi webde çalışıyor", noDownload: "Henüz indirme yok",
  localScan: "Tarayıcıda yerel tarama", scanUrl: "Bağlantıyı yerel tara", chooseFile: "Metin dosyası seç",
  checklist: "Koruma listesi", alerts: "Sentinel uyarıları", trustTitle: "Güven Ağı",
  kinds: { company: "Şirket", link: "Bağlantı", invoice: "Fatura" }, checkBtn: "Şimdi kontrol et",
  trustScore: "Güven puanı", searchBtn: "Ara", reportTitle: "Anonim dolandırıcılık bildirimi",
  reportBtn: "Anonim bildirimi gönder",
};
const S: Record<Lang, Dict> = { ar, en, de, es, fr, tr };
const CHECK_KEYS = ["updates", "passkeys", "mfa", "backup", "screen_lock", "permissions", "recovery", "downloads"];
const PLATFORMS = ["web", "windows", "macos", "android", "ios"] as const;

function Shell({ lang, icon: Icon, title, sub, notice, onNavigate, children }: {
  lang: Lang; icon: typeof Radar; title: string; sub: string; notice: string;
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
          <p className="mt-2 text-[var(--dim)]">{t.sensitive}</p>
          <button type="button" className={`${ghostCls} mt-3`} onClick={() => onNavigate("control")}>
            <Gauge size={16} aria-hidden /> {t.openControl}
          </button>
        </div>
      )}
      <div className="mt-6 space-y-5">{children}</div>
    </div>
  );
}

type LocalResult = { kind: "url" | "file"; label: string; verdict: "safe" | "caution" | "danger"; score: number; signals: string[] };
function verdictOf(score: number): LocalResult["verdict"] { return score >= 75 ? "safe" : score >= 45 ? "caution" : "danger"; }
function scanUrlLocal(raw: string): LocalResult {
  const signals: string[] = []; let score = 85;
  let url: URL | null = null;
  try { url = new URL(raw.includes("://") ? raw : `https://${raw}`); } catch { signals.push("unparseable"); score -= 50; }
  if (url) {
    if (url.protocol === "https:") signals.push("https"); else { signals.push("no_https"); score -= 30; }
    const host = url.hostname;
    // Raw IP host (v4 or v6): legitimate services almost never link this
    // way — danger on its own, even over HTTPS.
    if (/^\d+\.\d+\.\d+\.\d+$/.test(host) || host.includes(":")) { signals.push("ip_host"); score -= 55; }
    if (host.includes("xn--")) { signals.push("punycode"); score -= 30; }
    if (host.split(".").length > 3 && !/\d+\.\d+\.\d+\.\d+/.test(host)) { signals.push("many_subdomains"); score -= 12; }
    if (/\.(zip|mov|top|xyz|click|loan|work|gq|tk|ml|cf)$/.test(host)) { signals.push("risky_tld"); score -= 18; }
    if (["bit.ly", "tinyurl.com", "t.co", "rb.gy", "cutt.ly"].some((d) => host === d || host.endsWith(`.${d}`))) { signals.push("shortener"); score -= 20; }
    const brand = /(^|[.-])(paypal|apple|microsoft|amazon|dhl|google|meta|instagram|whatsapp|sparkasse|volksbank|raiffeisen|postbank|commerzbank|deutsche-?bank|ing|comdirect|consorsbank|n26|revolut|telekom|vodafone|finanzamt|zoll|polizei|bundesbank|dkb|targobank|santander|hermes|dpd|gls|ups|fedex|netflix|spotify|ebay|kleinanzeigen|immobilienscout)([.-]|$)/.test(host);
    // Official = the registrable domain itself or a true subdomain of it.
    // fake-dhl.de must never match dhl.de; dhl.example.com is not DHL either.
    const OFFICIAL = ["paypal.com","paypal.de","apple.com","microsoft.com","amazon.com","amazon.de","amazon.co.uk","dhl.com","dhl.de","deutschepost.de","google.com","google.de","meta.com","instagram.com","whatsapp.com","sparkasse.de","postbank.de","commerzbank.de","deutsche-bank.de","ing.de","comdirect.de","consorsbank.de","n26.com","revolut.com","telekom.de","vodafone.de","finanzamt.de","bund.de","zoll.de","polizei.de","bundesbank.de","dkb.de","targobank.de","santander.de","hermesworld.com","myhermes.de","dpd.com","dpd.de","gls-pakete.de","ups.com","fedex.com","netflix.com","spotify.com","ebay.com","ebay.de","kleinanzeigen.de","immobilienscout24.de"];
    const labels = host.split(".");
    const registrable = /\.(co|com|org|net|ac|gov)\.[a-z]{2}$/.test(host) ? labels.slice(-3).join(".") : labels.slice(-2).join(".");
    const official = OFFICIAL.some((d) => registrable === d || host === d || host.endsWith(`.${d}`))
      || /^(?:volksbank|sparkasse)[a-z-]*\.de$/.test(registrable)
      || /^dhl\.[a-z]{2}$/.test(registrable);
    const compoundBrand = /(^|[.-])(dhlpaket|dhlservice|dhlversand|deutschepost|postdhl|hermespaket|dpdpaket)([.-]|$)/.test(host);
    if ((brand || compoundBrand) && !official) { signals.push("brand_lookalike"); score -= 55; }
    const pathBrand = /(^|[/._-])(paypal|apple|microsoft|amazon|dhl|google|sparkasse|postbank|commerzbank|telekom|finanzamt|revolut|netflix|hermes|dpd|ups|fedex)([/._-]|$)/.test(url.pathname.toLowerCase());
    if (pathBrand && !official && !signals.includes("brand_lookalike")) { signals.push("brand_lookalike"); score -= 55; }
    // Trust-word bait in host or path (login/verify/secure…) on a domain
    // that is not the official one is a classic phishing shape.
    if (!official && /(login|verify|secure|account|update|confirm|support|banking|signin|auth)/.test(host + url.pathname.toLowerCase()) && (brand || compoundBrand || host.includes("-"))) {
      if (!signals.includes("brand_lookalike")) signals.push("brand_lookalike");
      score -= 20;
    }
    if (url.port && url.port !== "443" && url.port !== "80") { signals.push("unusual_port"); score -= 15; }
    if (url.username || url.password) { signals.push("credentials_in_url"); score -= 30; }
    if (raw.length > 120) { signals.push("very_long_url"); score -= 8; }
    if (signals.length === 1 && signals[0] === "https") signals.push("no_structural_flags");
    score = Math.max(0, Math.min(100, score));
    return { kind: "url", label: host, verdict: verdictOf(score), score, signals };
  }
  score = Math.max(0, score);
  return { kind: "url", label: raw.slice(0, 60), verdict: verdictOf(score), score, signals };
}
function scanTextLocal(name: string, text: string): LocalResult {
  const signals: string[] = []; let score = 90;
  const lower = text.toLowerCase();
  if (/<script|javascript:|onerror=|onclick=/.test(lower)) { signals.push("script_tag"); score -= 35; }
  if (/(macro|powershell|cmd\.exe|shell\(|eval\(|base64|autoopen|document_open)/.test(lower)) { signals.push("macro_words"); score -= 30; }
  const urls = [...new Set([...(text.match(/https?:\/\/[^\s"'<>]+/gi) ?? []), ...(text.match(/\b(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/[^\s"'<>]*)?/gi) ?? [])])];
  if (urls.length) {
    signals.push("urls_found"); score -= Math.min(20, urls.length * 5);
    // Analyse every link inside the text with the same structural scan:
    // a phishing or raw-IP link inside a message must surface here, not
    // hide behind a generic "links found" note.
    for (const u of urls.slice(0, 10)) {
      const inner = scanUrlLocal(u.replace(/[).,;]+$/, ""));
      for (const code of inner.signals) {
        if (code === "https" || code === "no_structural_flags") continue;
        if (!signals.includes(code)) signals.push(code);
      }
      if (inner.verdict === "danger") score -= 45;
      else if (inner.verdict === "caution") score -= 20;
    }
  }
  // Claimed brand in the text + a link that is not that brand's official
  // domain (generic host included) is impersonation, never a safe signal.
  if (urls.length && /(pay|zahlung|gebühr|fee|password|passwort|code|verify|verifiz|confirm|bestätig|login|anmeld|urgent|sofort|ادفع|رسوم|كلمة المرور|رمز|تحقق|تأكيد)/.test(lower)
      && /(^|[^a-z0-9])(dhl|paypal|amazon|sparkasse|postbank|telekom|finanzamt)([^a-z0-9]|$)/.test(lower)
      && !urls.some((u) => { const inner = scanUrlLocal(u.replace(/[).,;]+$/, "")); return !inner.signals.includes("brand_lookalike") && /(dhl\.de|dhl\.com|paypal\.com|amazon\.de|amazon\.com|sparkasse\.de|postbank\.de|telekom\.de|finanzamt\.de)$/.test(inner.label); })) {
    if (!signals.includes("brand_lookalike")) { signals.push("brand_lookalike"); score -= 45; }
  }
  if (/(password|passwort|كلمة المرور|verification code|رمز التحقق|tan\b|otp\b)/.test(lower)) { signals.push("credential_words"); score -= 25; }
  if (/(sofort zahlen|pay immediately|ادفع فورًا|urgent payment)/.test(lower)) { signals.push("payment_pressure"); score -= 20; }
  if (/\.(exe|scr|bat|cmd|ps1|vbs|js|jar|msi|apk)$/i.test(name)) { signals.push("executable_ext"); score -= 35; }
  if (/\.[a-z0-9]{2,4}\.(exe|scr|bat|js|vbs)$/i.test(name)) { signals.push("double_ext"); score -= 25; }
  // Document facts are detected locally too, so an invoice text never
  // reads as "clean" while hiding an IBAN, amount, date or percent.
  const ibanMatch = text.match(/\b[A-Za-z]{2}\d{2}(?:[\s-]?[A-Za-z0-9]{4}){2,7}(?:[\s-]?[A-Za-z0-9]{1,3})?\b/);
  if (ibanMatch) signals.push("iban_found");
  if (/(?:€|\bEUR\b|يورو)\s*\d|\d[\d.,]*\s*(?:€|\bEUR\b|يورو)/i.test(text)) signals.push("amount_found");
  if (/\b\d{1,2}[.\/-]\d{1,2}[.\/-](?:20)?\d{2}\b|\b20\d{2}-\d{2}-\d{2}\b/.test(text)) signals.push("date_found");
  if (/\d+(?:[.,]\d+)?\s*(?:%|٪|percent|prozent|بالمئة)/i.test(text)) signals.push("percent_found");
  if (!signals.length) signals.push("clean_text");
  score = Math.max(0, Math.min(100, score));
  return { kind: "file", label: name.slice(0, 120), verdict: verdictOf(score), score, signals };
}

export function Sentinel({ lang, onNavigate }: { lang: Lang; onNavigate: (v: BvView) => void }) {
  const t = S[lang];
  const qc = useQueryClient();
  const [notice, setNotice] = useState("");
  const [url, setUrl] = useState("");
  const [pasteText, setPasteText] = useState("");
  const [result, setResult] = useState<LocalResult | null>(null);
  const [localChecks, setLocalChecks] = useState<Record<string, boolean>>({});
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const q = useQuery({ queryKey: ["phase4"], queryFn: () => api.getPhase4({}) });
  const data: Data | undefined = q.data;
  const invalidate = () => qc.invalidateQueries({ queryKey: ["phase4"] });
  const onErr = (e: Error) => setNotice(e.message || t.error);
  const toggle = useMutation({ mutationFn: (a: { key: string; done: boolean }) => api.toggleSentinelCheck(a), onSuccess: invalidate, onError: onErr });
  const save = useMutation({
    mutationFn: (r: LocalResult) => api.saveSentinelScan({ kind: r.kind, label: r.label, verdict: r.verdict, score: r.score, signals: r.signals }),
    onSuccess: () => { setNotice(t.saved); invalidate(); }, onError: onErr,
  });
  const del = useMutation({ mutationFn: (id: number) => api.deleteSentinelScan({ id }), onSuccess: () => { setConfirmId(null); invalidate(); }, onError: onErr });
  const doneMap = useMemo(() => {
    const m: Record<string, boolean> = { ...localChecks };
    for (const c of data?.checks ?? []) m[c.key] = c.done;
    return m;
  }, [data, localChecks]);
  const incomplete = CHECK_KEYS.filter((k) => !doneMap[k]).length;
  const dangerCount = (data?.scans ?? []).filter((s) => s.verdict === "danger").length;

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    const text = await f.slice(0, 1024 * 1024).text();
    setResult(scanTextLocal(f.name, text));
  };

  return (
    <Shell lang={lang} icon={Radar} title={t.senTitle} sub={t.senSub} notice={notice} onNavigate={onNavigate}>
      <section className={cardCls} aria-label={t.platforms}>
        <h3 className="flex items-center gap-2 text-lg font-bold"><MonitorSmartphone size={19} aria-hidden className="text-[var(--accent)]" />{t.platforms}</h3>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {PLATFORMS.map((p) => (
            <article key={p} className="rounded-2xl bg-[var(--surface2)] p-4">
              <p className="flex flex-wrap items-center justify-between gap-2 font-bold">
                <span dir="ltr">{p === "web" ? "Web" : p === "windows" ? "Windows" : p === "macos" ? "macOS" : p === "android" ? "Android" : "iOS"}</span>
                <span className="rounded-full border border-[var(--accent)] px-2.5 py-0.5 text-xs font-bold text-[var(--accent)]">{p === "web" ? t.webNow : t.inDev}</span>
              </p>
              <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">{t.platformNotes[p]}</p>
              {p !== "web" && (
                <button type="button" disabled className={`${ghostCls} mt-3 w-full`}>
                  <Download size={15} aria-hidden /> {t.noDownload}
                </button>
              )}
            </article>
          ))}
        </div>
      </section>

      <section className={cardCls} aria-label={t.localScan}>
        <h3 className="flex items-center gap-2 text-lg font-bold"><FileSearch size={19} aria-hidden className="text-[var(--accent)]" />{t.localScan}</h3>
        <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{t.localNote}</p>
        <label className="mt-4 block text-sm font-semibold" htmlFor="sen-url">{t.urlLabel}</label>
        <div className="mt-1 flex flex-wrap gap-2">
          <input id="sen-url" dir="ltr" className={`${inputCls} min-w-52 flex-1 text-left`} placeholder={t.urlPh} value={url}
            onChange={(e) => setUrl(e.target.value)} />
          <button type="button" className={btnCls} disabled={!url.trim()} onClick={() => setResult(scanUrlLocal(url.trim()))}>
            <Link2 size={16} aria-hidden /> {t.scanUrl}
          </button>
        </div>
        <label className="mt-4 block text-sm font-semibold" htmlFor="sen-text">{t.textLabel}</label>
        <textarea id="sen-text" rows={4} className={`${inputCls} mt-1`} placeholder={t.textPh}
          value={pasteText} onChange={(e) => setPasteText(e.target.value)} />
        <button type="button" className={`${btnCls} mt-2`} disabled={!pasteText.trim()}
          onClick={() => setResult(scanTextLocal("pasted-text", pasteText))}>
          <FileSearch size={16} aria-hidden /> {t.scanText}
        </button>
        <label className="mt-4 block text-sm font-semibold" htmlFor="sen-file">{t.fileLabel}</label>
        <label className={`${ghostCls} mt-1 cursor-pointer`}>
          <Upload size={16} aria-hidden /> {t.chooseFile}
          <input id="sen-file" type="file" accept=".txt,.md,.csv,.json,.html,.eml,text/*" className="sr-only"
            onChange={(e) => void onFile(e.target.files?.[0])} />
        </label>
        {result && (
          <div className="mt-4 rounded-2xl border-2 border-[var(--accent)] p-4" role="status">
            <p className="text-sm font-semibold text-[var(--dim)]">{t.scanResult} · <span dir="ltr">{result.label}</span></p>
            <p className="mt-1 text-2xl font-bold">{result.score}/100 <span className="text-base">{t.score}</span></p>
            <p className="mt-1 font-bold">{t.verdicts[result.verdict]}</p>
            <ul className="mt-2 space-y-1 text-sm leading-relaxed">
              {result.signals.map((code) => <li key={code}>• {t.signals[code] ?? code}</li>)}
            </ul>
            {data?.isOwner ? (
              <button type="button" className={`${btnCls} mt-3`} disabled={save.isPending} onClick={() => save.mutate(result)}>
                <ShieldCheck size={16} aria-hidden /> {t.saveSummary}
              </button>
            ) : <p className="mt-3 text-sm text-[var(--dim)]">{t.ownerOnly}</p>}
          </div>
        )}
      </section>

      <section className={cardCls} aria-label={t.alerts}>
        <h3 className="flex items-center gap-2 text-lg font-bold"><ShieldAlert size={19} aria-hidden className="text-[var(--accent)]" />{t.alerts}</h3>
        <ul className="mt-3 space-y-2 text-sm leading-relaxed">
          {incomplete > 0 && <li>• {t.alertChecklist(incomplete)}</li>}
          {dangerCount > 0 && <li>• {t.alertDanger(dangerCount)}</li>}
          <li>• {t.alertPlatform}</li>
          {incomplete === 0 && dangerCount === 0 && <li>• {t.alertNone}</li>}
        </ul>
      </section>

      <section className={cardCls} aria-label={t.checklist}>
        <h3 className="text-lg font-bold">{t.checklist} <span className="text-sm text-[var(--dim)]">{CHECK_KEYS.length - incomplete}/{CHECK_KEYS.length}</span></h3>
        <p className="mt-1 text-sm text-[var(--dim)]">{t.checklistNote}</p>
        <div className="mt-3 space-y-2">
          {CHECK_KEYS.map((key) => (
            <label key={key} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-2xl bg-[var(--surface2)] px-4 py-2.5">
              <input type="checkbox" className="h-5 w-5 shrink-0 accent-[var(--accent)]" checked={!!doneMap[key]}
                aria-label={t.checks[key]}
                onChange={(e) => {
                  setLocalChecks((m) => ({ ...m, [key]: e.target.checked }));
                  if (data?.isOwner) toggle.mutate({ key, done: e.target.checked });
                }} />
              <span className={doneMap[key] ? "line-through opacity-60" : ""}>{t.checks[key]}</span>
              {doneMap[key] && <Check size={16} aria-hidden className="ms-auto shrink-0 text-[var(--accent)]" />}
            </label>
          ))}
        </div>
      </section>

      <section className={cardCls} aria-label={t.savedScans}>
        <h3 className="text-lg font-bold">{t.savedScans}</h3>
        {q.isLoading ? <p className="mt-2 text-[var(--dim)]">{t.loading}</p>
          : !data?.isOwner ? <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">{t.ownerOnly}</p>
          : data.scans.length === 0 ? <p className="mt-2 text-sm text-[var(--dim)]">{t.scansEmpty}</p>
          : (
            <ul className="mt-3 space-y-2">
              {data.scans.map((s) => (
                <li key={s.id} className="rounded-2xl bg-[var(--surface2)] p-3 text-sm">
                  <p className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="font-bold" dir="ltr">{s.label}</span>
                    <span className="font-bold">{s.score}/100 · {t.verdicts[s.verdict] ?? s.verdict}</span>
                  </p>
                  <p className="mt-1 text-[var(--dim)]">{s.signals.map((c) => t.signals[c] ?? c).join(" · ")}</p>
                  {confirmId === s.id ? (
                    <span className="mt-2 flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{t.confirmDelete}</span>
                      <button type="button" className={btnCls} onClick={() => del.mutate(s.id)}>{t.deleteBtn}</button>
                      <button type="button" className={ghostCls} onClick={() => setConfirmId(null)}>{t.cancel}</button>
                    </span>
                  ) : (
                    <button type="button" className={`${ghostCls} mt-2`} onClick={() => setConfirmId(s.id)}>
                      <Trash2 size={15} aria-hidden /> {t.deleteBtn}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
      </section>
    </Shell>
  );
}

export function TrustNetwork({ lang, onNavigate }: { lang: Lang; onNavigate: (v: BvView) => void }) {
  const t = S[lang];
  const qc = useQueryClient();
  const [notice, setNotice] = useState("");
  const [kind, setKind] = useState<"company" | "link" | "invoice">("company");
  const [input, setInput] = useState("");
  const [result, setResult] = useState<TrustResult | null>(null);
  const [indKind, setIndKind] = useState<"domain" | "company" | "iban" | "phone" | "email">("domain");
  const [indicator, setIndicator] = useState("");
  const [category, setCategory] = useState<"phishing" | "fake_invoice" | "impersonation" | "non_delivery" | "other">("phishing");
  const [consent, setConsent] = useState(false);
  const [searchOut, setSearchOut] = useState("");
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const q = useQuery({ queryKey: ["phase4"], queryFn: () => api.getPhase4({}) });
  const data = q.data;
  const invalidate = () => qc.invalidateQueries({ queryKey: ["phase4"] });
  const onErr = (e: Error) => setNotice(e.message || t.error);
  const check = useMutation({
    mutationFn: () => api.checkTrust({ kind, input: input.trim() }),
    onSuccess: (r) => { setResult(r); invalidate(); }, onError: onErr,
  });
  const search = useMutation({
    mutationFn: () => api.searchTrustIndicator({ kind: indKind, input: indicator.trim() }),
    onSuccess: (r) => setSearchOut(r.count === 0 ? t.searchNone
      : t.searchFound(r.count, r.categories.map((c) => t.categories[c] ?? c).join("، "))),
    onError: onErr,
  });
  const report = useMutation({
    mutationFn: () => api.submitTrustReport({ kind: indKind, input: indicator.trim(), category, consent: true }),
    onSuccess: () => { setNotice(t.reportSaved); setConsent(false); invalidate(); }, onError: onErr,
  });
  const del = useMutation({ mutationFn: (id: number) => api.deleteTrustReport({ id }), onSuccess: () => { setConfirmId(null); invalidate(); }, onError: onErr });

  return (
    <Shell lang={lang} icon={Network} title={t.trustTitle} sub={t.trustSub} notice={notice} onNavigate={onNavigate}>
      <section className={cardCls} aria-label={t.trustTitle}>
        <div className="flex flex-wrap gap-2" role="group" aria-label={t.trustTitle}>
          {(["company", "link", "invoice"] as const).map((k) => (
            <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}
              className={`${chipCls} ${kind === k ? "border-[var(--accent)] bg-[var(--accent)] font-bold text-[var(--on-accent)]" : "border-[var(--border)]"}`}>
              {t.kinds[k]}
            </button>
          ))}
        </div>
        <label className="mt-4 block text-sm font-semibold" htmlFor="trust-input">{t.trustInput}</label>
        <textarea id="trust-input" rows={5} className={`${inputCls} mt-1`} placeholder={t.trustPh}
          {...FIELDS.checkTrust.input} value={input} onChange={(e) => setInput(e.target.value)} />
        <button type="button" className={`${btnCls} mt-3`} disabled={input.trim().length < 3 || check.isPending}
          onClick={() => check.mutate()}>
          <Search size={16} aria-hidden /> {check.isPending ? t.checking : t.checkBtn}
        </button>
        {result && (
          <div className="mt-4 rounded-2xl border-2 border-[var(--accent)] p-4" role="status">
            <p className="text-3xl font-bold">{result.score}/100 <span className="text-base">{t.trustScore}</span></p>
            <div className="mt-2 h-3 overflow-hidden rounded-full bg-[var(--surface2)]" aria-hidden>
              <div className="h-full rounded-full bg-[var(--accent)]" style={{ width: `${result.score}%` }} />
            </div>
            <p className="mt-2 font-bold">{t.trustVerdicts[result.verdict] ?? result.verdict}</p>
            <ul className="mt-3 space-y-1.5 text-sm leading-relaxed">
              {result.signals.map((s) => (
                <li key={s.code} className="flex items-baseline justify-between gap-3">
                  <span>{s.severity === "good" ? "✓" : s.severity === "bad" ? "✕" : "!"} {t.signals[s.code] ?? s.code}</span>
                  <span className="shrink-0 font-mono font-bold" dir="ltr">{s.points > 0 ? `+${s.points}` : s.points}</span>
                </li>
              ))}
            </ul>
            {(() => {
              const sum = result.signals.reduce((a, x) => a + x.points, 0);
              const raw = 55 + sum;
              return (
                <p data-testid="bv-trust-calc" className="mt-3 rounded-lg bg-[var(--surface2)] p-3 text-sm font-semibold leading-relaxed">
                  <bdi dir="ltr">{`${t.calcBase} 55 ${sum >= 0 ? "+" : "−"} ${Math.abs(sum)} (${t.calcSum}) = ${raw}`}</bdi>
                  {raw !== result.score ? <span>{` — ${t.calcTotal}; ${result.score}/100 (${t.calcClamped})`}</span> : <span>{` = ${result.score}/100`}</span>}
                </p>
              );
            })()}
            <p className="mt-3 text-sm text-[var(--dim)]">{t.community(result.communityReports)}</p>
          </div>
        )}
      </section>

      <section className={cardCls} aria-label={t.searchTitle}>
        <h3 className="text-lg font-bold">{t.searchTitle}</h3>
        <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{t.searchNote}</p>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={t.indInput}>
          {(["domain", "company", "iban", "phone", "email"] as const).map((k) => (
            <button key={k} type="button" aria-pressed={indKind === k} onClick={() => setIndKind(k)}
              className={`${chipCls} ${indKind === k ? "border-[var(--accent)] bg-[var(--accent)] font-bold text-[var(--on-accent)]" : "border-[var(--border)]"}`}>
              {t.indKinds[k]}
            </button>
          ))}
        </div>
        <label className="mt-4 block text-sm font-semibold" htmlFor="trust-ind">{t.indInput}</label>
        <input id="trust-ind" dir="ltr" className={`${inputCls} mt-1 text-left`} value={indicator}
          {...FIELDS.searchTrustIndicator.input} onChange={(e) => setIndicator(e.target.value)} />
        <button type="button" className={`${btnCls} mt-3`} disabled={indicator.trim().length < 3 || search.isPending}
          onClick={() => search.mutate()}>
          <Search size={16} aria-hidden /> {search.isPending ? t.searching : t.searchBtn}
        </button>
        {searchOut && <p className="mt-3 rounded-2xl bg-[var(--surface2)] p-3 text-sm leading-relaxed" role="status">{searchOut}</p>}
      </section>

      <section className={cardCls} aria-label={t.reportTitle}>
        <h3 className="flex items-center gap-2 text-lg font-bold"><ShieldAlert size={19} aria-hidden className="text-[var(--accent)]" />{t.reportTitle}</h3>
        <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{t.reportNote}</p>
        {!data?.isOwner ? <p className="mt-3 text-sm text-[var(--dim)]">{t.ownerOnly}</p> : (
          <>
            <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={t.reportTitle}>
              {(["phishing", "fake_invoice", "impersonation", "non_delivery", "other"] as const).map((c) => (
                <button key={c} type="button" aria-pressed={category === c} onClick={() => setCategory(c)}
                  className={`${chipCls} ${category === c ? "border-[var(--accent)] bg-[var(--accent)] font-bold text-[var(--on-accent)]" : "border-[var(--border)]"}`}>
                  {t.categories[c]}
                </button>
              ))}
            </div>
            <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-2xl bg-[var(--surface2)] p-4 text-sm leading-relaxed">
              <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--accent)]" checked={consent}
                aria-label={t.consent} onChange={(e) => setConsent(e.target.checked)} />
              <span>{t.consent}</span>
            </label>
            <button type="button" className={`${btnCls} mt-3`} disabled={indicator.trim().length < 3 || report.isPending}
              onClick={() => { if (!consent) { setNotice(t.consentRequired); return; } report.mutate(); }}>
              <ShieldCheck size={16} aria-hidden /> {t.reportBtn}
            </button>
          </>
        )}
        {data?.isOwner && (
          <>
            <h4 className="mt-5 font-bold">{t.reportsList}</h4>
            {data.reports.length === 0 ? <p className="mt-1 text-sm text-[var(--dim)]">{t.reportsEmpty}</p> : (
              <ul className="mt-2 space-y-2">
                {data.reports.map((r) => (
                  <li key={r.id} className="rounded-2xl bg-[var(--surface2)] p-3 text-sm">
                    <p className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="font-bold" dir="ltr">{r.masked}</span>
                      <span>{t.indKinds[r.kind] ?? r.kind} · {t.categories[r.category] ?? r.category}</span>
                    </p>
                    {confirmId === r.id ? (
                      <span className="mt-2 flex flex-wrap items-center gap-2">
                        <span className="font-semibold">{t.confirmDelete}</span>
                        <button type="button" className={btnCls} onClick={() => del.mutate(r.id)}>{t.deleteBtn}</button>
                        <button type="button" className={ghostCls} onClick={() => setConfirmId(null)}>{t.cancel}</button>
                      </span>
                    ) : (
                      <button type="button" className={`${ghostCls} mt-2`} onClick={() => setConfirmId(r.id)}>
                        <Trash2 size={15} aria-hidden /> {t.deleteBtn}
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
            <h4 className="mt-5 font-bold">{t.history}</h4>
            {data.trustChecks.length === 0 ? <p className="mt-1 text-sm text-[var(--dim)]">{t.historyEmpty}</p> : (
              <ul className="mt-2 space-y-2">
                {data.trustChecks.map((c) => (
                  <li key={c.id} className="flex flex-wrap items-baseline justify-between gap-2 rounded-2xl bg-[var(--surface2)] p-3 text-sm">
                    <span className="font-bold" dir="ltr">{c.label}</span>
                    <span>{t.kinds[c.kind] ?? c.kind} · {c.score}/100 · {t.trustVerdicts[c.verdict] ?? c.verdict}</span>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>
    </Shell>
  );
}
