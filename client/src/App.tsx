import { Suspense, lazy, useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaTopScrim } from "./runtime-client";
import {
ShieldCheck, FileText, Scale, Wallet, ListChecks, History, Vault, Info, Sparkles,
Upload, Camera, Trash2, Search, Download, Copy, Send, X, AlertTriangle,
CalendarClock, Landmark, Gauge, MessageCircleQuestion, FlaskConical, Check,
FileUp, BellRing, Mail, CalendarPlus, Clock, RotateCcw, ShieldAlert,
ArrowLeftRight, Languages, EyeOff, PiggyBank, Handshake, Volume2, Square,
Share2, Wrench, Route, Ban, Users, Crown, Swords, ScanSearch, Hourglass,
HeartHandshake, Calculator, Gavel, Star, Globe, Compass, FileSearch, Code2
} from "lucide-react";
import { actionFields } from "./runtime-client";
import type { Actions } from "../../server/src/actions";
import {
  MAX_FREE_PAGES,
  MAX_FREE_TEXT_CHARS,
  documentTooLongMessage,
} from "../../server/src/document-limits";
import { api, type ApiResponse } from "./api";
import { Dashboard, NewsTicker } from "./Dashboard";
// Heavy module views load on demand so the first screen stays light.
const Shield = lazy(() => import("./Shield").then((m) => ({ default: m.Shield })));
const Developers = lazy(() => import("./Developers").then((m) => ({ default: m.Developers })));
const ControlCenter = lazy(() => import("./ControlCenter").then((m) => ({ default: m.ControlCenter })));
const Money = lazy(() => import("./Phase2").then((m) => ({ default: m.Money })));
const Legal = lazy(() => import("./Phase2").then((m) => ({ default: m.Legal })));
const Family = lazy(() => import("./Phase2").then((m) => ({ default: m.Family })));
const Business = lazy(() => import("./Phase3").then((m) => ({ default: m.Business })));
const Operations = lazy(() => import("./Phase3").then((m) => ({ default: m.Operations })));
const Sentinel = lazy(() => import("./Phase4").then((m) => ({ default: m.Sentinel })));
const TrustNetwork = lazy(() => import("./Phase4").then((m) => ({ default: m.TrustNetwork })));
import { GUIDE_STEPS, GUIDE_TEXT, ModuleNote } from "./ModuleExplainer";
import { bismarkVaultLogo } from "./assets/bismarkvault-logo";
import { MenuButton, MenuDrawer, LangFlag, LANG_NAMES, type BvView } from "./MenuSlider";
import { LEGAL_TEXTS } from "./legal-texts";
import { findSourceExcerpt } from "./source-links";
import { AiConsentGate, hasAiConsent, useAiConsent } from "./AiConsent";

const FIELDS = actionFields<typeof Actions>();

// Activated Dein Impressum c/o address (provider email, 21 Dec 2026).
const IMPRESSUM_ADDRESS = [
  "Malek Alsirreih",
  "c/o Impressumservice Dein-Impressum",
  "Stettiner Str. 41",
  "35410 Hungen",
];

type Lang = "ar" | "en" | "de" | "es" | "fr" | "tr";
type Country = "de" | "gulf" | "eu" | "us" | "uk";
type DocType = "auto" | "contract" | "invoice" | "letter" | "other";
type Focus = "full" | "financial" | "legal" | "actions";
type Result = ApiResponse<typeof api, "analyzeDocument">["result"];
type Analysis = NonNullable<ApiResponse<typeof api, "getAnalysis">["analysis"]>;
type LetterKind = "kuendigung" | "widerspruch" | "fristverlaengerung" | "anfrage" | "verhandlung";
type Letter = ApiResponse<typeof api, "generateLetter">["letter"];
type Deadline = ApiResponse<typeof api, "listDeadlines">["deadlines"][number];
type ScamResult = ApiResponse<typeof api, "checkScam">;
type CompareResult = ApiResponse<typeof api, "compareDocuments">;
type ExplainResult = ApiResponse<typeof api, "explainLetter">;
type SubsResult = ApiResponse<typeof api, "findSubscriptions">;
type NegResult = ApiResponse<typeof api, "negotiate">;
type NegGoal = "reduce_price" | "exit_contract" | "better_terms";
type CouncilResult = ApiResponse<typeof api, "conveneCouncil">;
type SimResult = ApiResponse<typeof api, "simulateFuture">;
type XrayResult = ApiResponse<typeof api, "clauseXray">;

/* The one dark scene: human control, the brake, the emergency stop. */
const DARK_SCENE: Record<Lang, { title: string; sub: string; cta: string; items: [string, string][] }> = {
  ar: {
    title: "أنت من يمسك الفرامل",
    sub: "أنت صاحب القرار: نعرض الدليل والمخاطر، ولا نوقّع أو ندفع أو نرسل نيابة عنك.",
    cta: "افتح مركز السيطرة والكبح",
    items: [
      ["السيطرة", "أنت تختار ما تشاركه؛ الحفظ في القبو للمالك فقط، والزائر يستخدم الأدوات دون حفظ."],
      ["الكبح", "لا إجراء مهم دون موافقتك الصريحة؛ تستطيع إيقافه قبل التنفيذ."],
      ["التوقف الطارئ", "زر واحد يوقف إجراءات الذكاء فورًا عند الحاجة."],
    ],
  },
  en: {
    title: "You hold the brake",
    sub: "You decide: we show evidence and risks; we do not sign, pay or send on your behalf.",
    cta: "Open the Control & Brake Center",
    items: [
      ["Control", "You choose what to share; Vault saving is owner-only, and visitors use the tools without saving."],
      ["The brake", "No important action without your explicit approval; stop it before it runs."],
      ["Emergency stop", "One button pauses AI actions instantly when needed."],
    ],
  },
  de: {
    title: "Sie halten die Bremse",
    sub: "Sie entscheiden: Wir zeigen Belege und Risiken; wir unterschreiben, zahlen oder senden nicht für Sie.",
    cta: "Kontroll- & Bremszentrum öffnen",
    items: [
      ["Kontrolle", "Sie wählen, was Sie teilen; Speichern im Tresor ist nur für den Eigentümer, Besucher nutzen die Werkzeuge ohne Speicherung."],
      ["Die Bremse", "Keine wichtige Aktion ohne Ihre ausdrückliche Freigabe; vorher stoppbar."],
      ["Notstopp", "Ein Knopf pausiert KI-Aktionen sofort, wenn nötig."],
    ],
  },
  es: {
    title: "Tú llevas el freno",
    sub: "Tú decides: mostramos pruebas y riesgos; no firmamos, pagamos ni enviamos por ti.",
    cta: "Abrir el centro de control y freno",
    items: [
      ["Control", "Tú eliges qué compartir; guardar en la bóveda es solo para el propietario y los visitantes usan las herramientas sin guardar."],
      ["El freno", "Ninguna acción importante sin tu aprobación explícita; puedes detenerla antes."],
      ["Parada de emergencia", "Un botón pausa las acciones de IA al instante."],
    ],
  },
  fr: {
    title: "C'est vous qui tenez le frein",
    sub: "Vous décidez : nous montrons preuves et risques ; nous ne signons, payons ni envoyons à votre place.",
    cta: "Ouvrir le centre de contrôle et de freinage",
    items: [
      ["Contrôle", "Vous choisissez quoi partager ; l’enregistrement dans le Coffre est réservé au propriétaire, les visiteurs utilisent les outils sans enregistrer."],
      ["Le frein", "Aucune action importante sans votre accord explicite ; arrêtable avant exécution."],
      ["Arrêt d’urgence", "Un bouton met les actions IA en pause immédiatement."],
    ],
  },
  tr: {
    title: "Fren sizin elinizde",
    sub: "Karar sizin: kanıtları ve riskleri gösteririz; sizin yerinize imzalamaz, ödemez veya göndermeyiz.",
    cta: "Kontrol ve Fren Merkezini aç",
    items: [
      ["Kontrol", "Neyi paylaşacağınızı siz seçersiniz; Kasaya kaydetmek yalnızca sahibine özeldir, ziyaretçiler araçları kaydetmeden kullanır."],
      ["Fren", "Açık onayınız olmadan önemli eylem yok; çalışmadan durdurabilirsiniz."],
      ["Acil durdurma", "Tek düğme yapay zekâ eylemlerini anında duraklatır."],
    ],
  },
};

/* Safe fictional proof example: every finding is visibly tied to its source
   line, with human-readable confidence and a reset. Nothing is sent. */
const PROOF_LINES = [
  "Rechnung Nr. 1042 — Beispiel GmbH",
  "Gesamtbetrag: 450,00 €",
  "Zahlbar bis: 15. Januar 2027",
  "Bei verspäteter Zahlung: 5 % pro Monat",
];
const PROOF: Record<Lang, {
  eyebrow: string; title: string; before: string; after: string; source: string;
  findings: string; reset: string; use: string; limit: string; see: string;
  items: [string, string, string][];
}> = {
  ar: {
    eyebrow: "مثال آمن · بيانات وهمية", title: "من نص المستند إلى قرار أوضح",
    before: "المستند", after: "ماذا يعني؟", source: "المصدر داخل النص", findings: "النتيجة",
    reset: "التراجع عن الاختيار", use: "جرّب هذا المثال في التحليل", see: "شاهد المثال",
    limit: "شرح مساعد وليس استشارة قانونية أو مالية. راجع الأصل، واستشر مختصًا عند الخطر أو المبلغ الكبير.",
    items: [
      ["المبلغ المطلوب", "ستدفع 450,00 € إن قبلت هذه الفاتورة.", "ثقة عالية — الرقم مكتوب صراحة في النص."],
      ["آخر موعد للدفع", "المهلة تنتهي في 15.01.2027؛ ضع تذكيرًا قبلها.", "ثقة عالية — التاريخ مذكور مباشرة."],
      ["كلفة التأخير", "التأخير قد يضيف 5% كل شهر، أي نحو 60% سنويًا قبل أي رسوم أخرى.", "ثقة متوسطة — الشرط واضح، لكن مشروعيته تحتاج مراجعة مختص."],
    ],
  },
  en: {
    eyebrow: "Safe example · fictional data", title: "From document text to a clearer decision",
    before: "Document", after: "What it means", source: "Source in the text", findings: "Finding",
    reset: "Undo selection", use: "Try this example in analysis", see: "See the example",
    limit: "Helpful explanation, not legal or financial advice. Check the original and ask a professional for high risk or large amounts.",
    items: [
      ["Amount due", "You would pay 450,00 € if you accept this invoice.", "High confidence — the number is stated explicitly."],
      ["Payment deadline", "The deadline is 15.01.2027; set a reminder before it.", "High confidence — the date is stated directly."],
      ["Cost of delay", "Delay may add 5% per month, about 60% a year before other fees.", "Medium confidence — the clause is clear, but its enforceability needs professional review."],
    ],
  },
  de: {
    eyebrow: "Sicheres Beispiel · fiktive Daten", title: "Vom Dokumenttext zur klareren Entscheidung",
    before: "Dokument", after: "Was es bedeutet", source: "Quelle im Text", findings: "Ergebnis",
    reset: "Auswahl rückgängig", use: "Dieses Beispiel analysieren", see: "Beispiel ansehen",
    limit: "Hilfreiche Erklärung, keine Rechts- oder Finanzberatung. Original prüfen und bei hohem Risiko oder großen Beträgen Fachleute fragen.",
    items: [
      ["Fälliger Betrag", "Sie würden 450,00 € zahlen, wenn Sie diese Rechnung akzeptieren.", "Hohe Sicherheit — die Zahl steht ausdrücklich im Text."],
      ["Zahlungsfrist", "Die Frist endet am 15.01.2027; setzen Sie vorher eine Erinnerung.", "Hohe Sicherheit — das Datum steht direkt im Text."],
      ["Kosten der Verspätung", "Verspätung kann 5 % pro Monat kosten, etwa 60 % pro Jahr vor weiteren Gebühren.", "Mittlere Sicherheit — die Klausel ist klar, ihre Durchsetzbarkeit braucht fachliche Prüfung."],
    ],
  },
  es: {
    eyebrow: "Ejemplo seguro · datos ficticios", title: "Del texto del documento a una decisión más clara",
    before: "Documento", after: "Qué significa", source: "Fuente en el texto", findings: "Resultado",
    reset: "Deshacer selección", use: "Probar este ejemplo en el análisis", see: "Ver el ejemplo",
    limit: "Explicación de ayuda, no asesoría legal ni financiera. Revisa el original y consulta a un profesional ante riesgo o importes grandes.",
    items: [
      ["Importe a pagar", "Pagarías 450,00 € si aceptas esta factura.", "Confianza alta: la cifra está escrita explícitamente."],
      ["Fecha límite", "El plazo termina el 15.01.2027; pon un recordatorio antes.", "Confianza alta: la fecha está indicada directamente."],
      ["Coste del retraso", "El retraso puede añadir 5 % al mes, cerca de 60 % al año antes de otros cargos.", "Confianza media: la cláusula es clara, pero su validez necesita revisión profesional."],
    ],
  },
  fr: {
    eyebrow: "Exemple sûr · données fictives", title: "Du texte du document à une décision plus claire",
    before: "Document", after: "Ce que cela signifie", source: "Source dans le texte", findings: "Résultat",
    reset: "Annuler la sélection", use: "Essayer cet exemple dans l’analyse", see: "Voir l’exemple",
    limit: "Explication d’aide, pas un avis juridique ou financier. Vérifiez l’original et consultez un professionnel en cas de risque ou de montant élevé.",
    items: [
      ["Montant dû", "Vous paieriez 450,00 € si vous acceptez cette facture.", "Confiance élevée — le chiffre est écrit explicitement."],
      ["Date limite", "Le délai se termine le 15.01.2027 ; mettez un rappel avant.", "Confiance élevée — la date est indiquée directement."],
      ["Coût du retard", "Le retard peut ajouter 5 % par mois, environ 60 % par an avant autres frais.", "Confiance moyenne — la clause est claire, mais sa validité demande un avis professionnel."],
    ],
  },
  tr: {
    eyebrow: "Güvenli örnek · kurgusal veriler", title: "Belge metninden daha net bir karara",
    before: "Belge", after: "Ne anlama geliyor?", source: "Metindeki kaynak", findings: "Sonuç",
    reset: "Seçimi geri al", use: "Bu örneği analizde dene", see: "Örneği gör",
    limit: "Yardımcı açıklamadır; hukuki veya mali danışmanlık değildir. Aslı kontrol edin, yüksek risk veya büyük tutarda uzmana danışın.",
    items: [
      ["Ödenecek tutar", "Bu faturayı kabul ederseniz 450,00 € ödersiniz.", "Yüksek güven — sayı metinde açıkça yazıyor."],
      ["Ödeme süresi", "Süre 15.01.2027 tarihinde bitiyor; öncesine hatırlatma koyun.", "Yüksek güven — tarih doğrudan belirtilmiş."],
      ["Gecikme maliyeti", "Gecikme ayda %5, diğer ücretlerden önce yılda yaklaşık %60 ekleyebilir.", "Orta güven — madde açık, ancak geçerliliği uzman incelemesi gerektirir."],
    ],
  },
};

function ProofExample({ lang, onUse }: { lang: Lang; onUse: () => void }) {
  const p = PROOF[lang];
  const [manual, setManual] = useState<number | null>(0);
  const [touched, setTouched] = useState(false);
  const [scrollIdx, setScrollIdx] = useState(0);
  const selected = touched ? manual : scrollIdx;
  const setSelected = (i: number | null) => { setTouched(true); setManual(i); };
  const [mode, setMode] = useState<"before" | "after">("after");
  const proofRef = useRef<HTMLElement>(null);
  /* Scroll tells the story: as the scene crosses the viewport, the document
     tilts upright and each finding lights its source line in turn — until
     the visitor takes over by tapping. Transform/opacity only. */
  useEffect(() => {
    const el = proofRef.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const rect = el.getBoundingClientRect();
        const progress = Math.min(1, Math.max(0, (window.innerHeight * 0.92 - rect.top) / (rect.height * 0.9)));
        el.style.setProperty("--bv-proof-p", progress.toFixed(3));
        setScrollIdx(Math.min(2, Math.floor(progress * 3)));
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { cancelAnimationFrame(raf); window.removeEventListener("scroll", onScroll); };
  }, []);
  const active = selected === null ? null : p.items[selected];
  return (
    <section ref={proofRef} id="bv-proof" aria-label={p.title} className="bv-proof">
      <div className="bv-proof-head">
        <div>
          <p className="bv-proof-eyebrow">{p.eyebrow}</p>
          <h2>{p.title}</h2>
        </div>
        <div className="bv-proof-toggle" role="group" aria-label={`${p.before} / ${p.after}`}>
          <button type="button" aria-pressed={mode === "before"} className={mode === "before" ? "is-on" : ""} onClick={() => setMode("before")}>{p.before}</button>
          <button type="button" aria-pressed={mode === "after"} className={mode === "after" ? "is-on" : ""} onClick={() => setMode("after")}>{p.after}</button>
        </div>
      </div>
      <div className="bv-proof-grid">
        <div className="bv-proof-doc" dir="ltr" aria-label={p.source}>
          <p className="bv-proof-doc-label" dir={lang === "ar" ? "rtl" : "ltr"}>{p.source}</p>
          {PROOF_LINES.map((line, i) => {
            const findingIndex = i - 1;
            const isActive = selected !== null && findingIndex === selected;
            return findingIndex >= 0 ? (
              <button key={line} type="button" aria-pressed={isActive} className={`bv-proof-line${isActive ? " is-active" : ""}`}
                onClick={() => { setSelected(findingIndex); setMode("after"); }}>
                <bdi>{line}</bdi>
              </button>
            ) : (
              <p key={line} className="bv-proof-line is-title"><bdi>{line}</bdi></p>
            );
          })}
        </div>
        <div className="bv-proof-side">
          <div className="bv-proof-findings" role="group" aria-label={p.findings}>
            {p.items.map(([label], i) => (
              <button key={label} type="button" aria-pressed={selected === i}
                className={`bv-proof-finding${selected === i ? " is-active" : ""}`}
                onClick={() => { setSelected(i); setMode("after"); }}>
                <span>{label}</span>
                <span aria-hidden>{lang === "ar" ? "←" : "→"}</span>
              </button>
            ))}
          </div>
          <div className="bv-proof-detail" aria-live="polite">
            {mode === "before" || !active ? (
              <p>{p.limit}</p>
            ) : (
              <>
                <strong>{active[0]}</strong>
                <p><bdi>{normalizeDisplayText(active[1], lang)}</bdi></p>
                <blockquote dir="ltr">“{PROOF_LINES[(selected ?? 0) + 1]}”</blockquote>
                <p className="bv-proof-confidence"><Check size={16} aria-hidden /> {active[2]}</p>
              </>
            )}
          </div>
          <div className="bv-proof-actions">
            <button type="button" className="bv-proof-reset" disabled={selected === null}
              onClick={() => { setSelected(null); setMode("before"); }}>
              <RotateCcw size={16} aria-hidden /> {p.reset}
            </button>
            <button type="button" className="bv-proof-use" onClick={onUse}>{p.use}</button>
          </div>
        </div>
      </div>
      <p className="bv-proof-limit"><Info size={16} aria-hidden /> {p.limit}</p>
    </section>
  );
}


/* Storm Dragon direction approved by Malek: Preview default, Formal remains available. */
const ANIME_TEXT: Record<Lang, { label: string; formal: string; anime: string; guardian: string; protectedDoc: string; control: string; yours: string; emergency: string; emergencySub: string; stop: string; perMonth: string }> = {
  ar: { label: "مظهر الصفحة", formal: "رسمي", anime: "تنين العاصفة", guardian: "بيسمارك الحارس", protectedDoc: "مستند محمي", control: "السيطرة", yours: "لك", emergency: "إيقاف طارئ", emergencySub: "أوقف إجراءات الذكاء فورًا. أنت من يمسك الفرامل.", stop: "افتح مركز السيطرة", perMonth: "كل شهر" },
  en: { label: "Page style", formal: "Formal", anime: "Storm Dragon", guardian: "Bismarck, the guardian", protectedDoc: "Protected document", control: "Control", yours: "Yours", emergency: "Emergency stop", emergencySub: "Pause AI actions instantly. You hold the brake.", stop: "Open Control Center", perMonth: "/ month" },
  de: { label: "Seitenstil", formal: "Formell", anime: "Sturmdrache", guardian: "Bismarck, der Wächter", protectedDoc: "Geschütztes Dokument", control: "Kontrolle", yours: "Ihre", emergency: "Notstopp", emergencySub: "KI-Aktionen sofort pausieren. Sie halten die Bremse.", stop: "Kontrollzentrum öffnen", perMonth: "/ Monat" },
  es: { label: "Estilo de página", formal: "Formal", anime: "Dragón de tormenta", guardian: "Bismarck, el guardián", protectedDoc: "Documento protegido", control: "Control", yours: "Tuyo", emergency: "Parada de emergencia", emergencySub: "Pausa las acciones de IA al instante. Tú tienes el freno.", stop: "Abrir centro de control", perMonth: "/ mes" },
  fr: { label: "Style de page", formal: "Formel", anime: "Dragon de tempête", guardian: "Bismarck, le gardien", protectedDoc: "Document protégé", control: "Contrôle", yours: "À vous", emergency: "Arrêt d'urgence", emergencySub: "Mettez les actions IA en pause instantanément. Vous tenez le frein.", stop: "Ouvrir le centre de contrôle", perMonth: "/ mois" },
  tr: { label: "Sayfa stili", formal: "Resmi", anime: "Fırtına Ejderhası", guardian: "Bismarck, koruyucu", protectedDoc: "Korunan belge", control: "Kontrol", yours: "Sizde", emergency: "Acil durdurma", emergencySub: "AI eylemlerini anında duraklatın. Fren sizde.", stop: "Kontrol merkezini aç", perMonth: "/ ay" },
};

const FREE_NOTE: Record<Lang, string> = {
  ar: "BismarkVault مجاني. لا نبيع بياناتك ولا نعرض إعلانات. تكاليف التشغيل نتحملها نحن.",
  en: "BismarkVault is free. We do not sell your data and show no ads. We cover the operating costs ourselves.",
  de: "BismarkVault ist kostenlos. Wir verkaufen keine Daten und zeigen keine Werbung. Die Betriebskosten tragen wir selbst.",
  es: "BismarkVault es gratuito. No vendemos tus datos ni mostramos publicidad. Nosotros asumimos los costes de funcionamiento.",
  fr: "BismarkVault est gratuit. Nous ne vendons pas vos données et n’affichons aucune publicité. Nous prenons en charge les coûts de fonctionnement.",
  tr: "BismarkVault ücretsizdir. Verilerinizi satmıyoruz ve reklam göstermiyoruz. İşletme maliyetlerini biz karşılıyoruz.",
};
const HERO_LIMIT: Record<Lang, string> = {
  ar: "شرح مساعد — راجع الأصل قبل القرار", en: "Helpful explanation — check the original before deciding",
  de: "Hilfreiche Erklärung — Original vor der Entscheidung prüfen", es: "Explicación de ayuda: revisa el original antes de decidir",
  fr: "Explication d’aide — vérifiez l’original avant de décider", tr: "Yardımcı açıklama — karar öncesi aslı kontrol edin",
};
const OPTIONS_LABEL: Record<Lang, string> = {
  ar: "خيارات إضافية — العنوان والنوع والدولة والحفظ", en: "More options — title, type, country, saving",
  de: "Weitere Optionen — Titel, Typ, Land, Speicherung", es: "Más opciones: título, tipo, país, guardado",
  fr: "Plus d’options — titre, type, pays, enregistrement", tr: "Diğer seçenekler — başlık, tür, ülke, kaydetme",
};
const CAMERA_MSG: Record<Lang, { opening: string; cancelled: string; failed: string }> = {
  ar: { opening: "جارٍ فتح الكاميرا… إن لم تظهر، اسمح بإذن الكاميرا في المتصفح أو استخدم رفع صورة. لن يُرسل شيء تلقائيًا.", cancelled: "أُلغي التصوير أو تعذر فتح الكاميرا. اسمح بإذن الكاميرا أو استخدم رفع صورة.", failed: "تعذرت قراءة الصورة. جرّب التصوير مجددًا أو ارفع صورة أوضح." },
  en: { opening: "Opening the camera… If nothing appears, allow camera permission in your browser or use image upload. Nothing is sent automatically.", cancelled: "Capture was cancelled or the camera could not open. Allow camera permission or use image upload.", failed: "The image could not be read. Retake it or upload a clearer image." },
  de: { opening: "Kamera wird geöffnet… Falls nichts erscheint, Kameraerlaubnis im Browser erlauben oder Bild hochladen. Nichts wird automatisch gesendet.", cancelled: "Aufnahme abgebrochen oder Kamera konnte nicht geöffnet werden. Erlaubnis erteilen oder Bild hochladen.", failed: "Das Bild konnte nicht gelesen werden. Erneut aufnehmen oder klareres Bild hochladen." },
  es: { opening: "Abriendo la cámara… Si no aparece, permite el acceso a la cámara o sube una imagen. Nada se envía automáticamente.", cancelled: "Captura cancelada o no se pudo abrir la cámara. Permite el acceso o sube una imagen.", failed: "No se pudo leer la imagen. Repite la foto o sube una más clara." },
  fr: { opening: "Ouverture de l’appareil photo… Si rien n’apparaît, autorisez la caméra ou importez une image. Rien n’est envoyé automatiquement.", cancelled: "Capture annulée ou caméra inaccessible. Autorisez la caméra ou importez une image.", failed: "Image illisible. Reprenez la photo ou importez une image plus nette." },
  tr: { opening: "Kamera açılıyor… Bir şey görünmezse kamera izni verin veya görsel yükleyin. Hiçbir şey otomatik gönderilmez.", cancelled: "Çekim iptal edildi veya kamera açılamadı. İzin verin veya görsel yükleyin.", failed: "Görsel okunamadı. Yeniden çekin veya daha net bir görsel yükleyin." },
};
const TRUST_NEAR: Record<Lang, [string, string, string]> = {
  ar: ["إيقاف الحفظ يعني عدم تخزين المستند أو النتيجة", "للمالك فقط: حذف أي تحليل محفوظ أو السجل كاملًا من القبو", "الذكاء الاصطناعي قد يخطئ — راجع الأصل قبل القرار"],
  en: ["Saving off means the document and result are not stored", "Owner only: delete any saved analysis, or the whole history, from the Vault", "AI can be wrong — check the original before deciding"],
  de: ["Ohne Speicherung werden Dokument und Ergebnis nicht abgelegt", "Nur Eigentümer: gespeicherte Analyse oder gesamten Verlauf im Tresor löschen", "KI kann irren — Original vor der Entscheidung prüfen"],
  es: ["Sin guardar, el documento y el resultado no se almacenan", "Solo propietario: borra cualquier análisis guardado o todo el historial en la Bóveda", "La IA puede equivocarse: revisa el original antes de decidir"],
  fr: ["Sans enregistrement, document et résultat ne sont pas conservés", "Propriétaire uniquement : supprimez une analyse ou tout l’historique dans le Coffre", "L’IA peut se tromper — vérifiez l’original avant de décider"],
  tr: ["Kaydetme kapalıyken belge ve sonuç saklanmaz", "Yalnızca sahip: kayıtlı analizi veya tüm geçmişi Kasadan silin", "Yapay zekâ yanılabilir — karar öncesi aslı kontrol edin"],
};

/* Explicit consent gate: nothing is sent to the AI provider before the
   user ticks this box for the current document. */
const AI_CONSENT: Record<Lang, { label: string; required: string }> = {
  ar: { label: "أوافق على إرسال هذا المستند/النص/الصورة إلى مزوّد ذكاء اصطناعي (OpenRouter ومزوّد النموذج، وقد تتم المعالجة خارج المنطقة الاقتصادية الأوروبية) لأدوات الذكاء الاصطناعي في هذه الجلسة فقط. أفهم أنني يجب ألا أرسل كلمات مرور أو أرقامًا سرية.", required: "يلزم تأكيد الموافقة قبل إرسال المستند للتحليل." },
  en: { label: "I agree that this document/text/image is sent to an AI provider (OpenRouter and the model provider, possibly processed outside the EEA) for the AI tools in this session only. I understand I must not send passwords or secret numbers.", required: "Please confirm consent before the document is sent for analysis." },
  de: { label: "Ich stimme zu, dass dieses Dokument/dieser Text/dieses Bild nur für die KI-Werkzeuge in dieser Sitzung an einen KI-Anbieter (OpenRouter und den Modellanbieter, ggf. Verarbeitung außerhalb des EWR) gesendet wird. Ich sende keine Passwörter oder Geheimzahlen.", required: "Bitte bestätigen Sie die Einwilligung, bevor das Dokument zur Analyse gesendet wird." },
  es: { label: "Acepto que este documento/texto/imagen se envíe a un proveedor de IA (OpenRouter y el proveedor del modelo, posiblemente fuera del EEE) solo para las herramientas de IA de esta sesión. No enviaré contraseñas ni números secretos.", required: "Confirma el consentimiento antes de enviar el documento para su análisis." },
  fr: { label: "J’accepte que ce document/texte/image soit envoyé à un fournisseur d’IA (OpenRouter et le fournisseur du modèle, traitement possible hors EEE) uniquement pour les outils d’IA de cette session. Je n’enverrai ni mots de passe ni numéros secrets.", required: "Veuillez confirmer le consentement avant l’envoi du document pour analyse." },
  tr: { label: "Bu belge/metin/görüntünün yalnızca bu oturumdaki yapay zekâ araçları için bir yapay zekâ sağlayıcısına (OpenRouter ve model sağlayıcısı, AEA dışında işlenebilir) gönderilmesini kabul ediyorum. Şifre veya gizli numara göndermeyeceğim.", required: "Belge analize gönderilmeden önce onayı işaretleyin." },
};
const SOURCE_LINK: Record<Lang, { show: string; hide: string; title: string; notFound: string }> = {
  ar: { show: "اعرض المصدر في النص", hide: "إخفاء المصدر", title: "من النص الأصلي", notFound: "لم يُعثر على هذا البند حرفيًا في النص الأصلي (قد يكون محسوبًا أو من صورة) — راجع الأصل بنفسك." },
  en: { show: "Show source in text", hide: "Hide source", title: "From the original text", notFound: "Not found verbatim in the original text (it may be computed or from an image) — check the original yourself." },
  de: { show: "Quelle im Text zeigen", hide: "Quelle ausblenden", title: "Aus dem Originaltext", notFound: "Nicht wörtlich im Originaltext gefunden (evtl. berechnet oder aus einem Bild) — bitte Original selbst prüfen." },
  es: { show: "Mostrar fuente en el texto", hide: "Ocultar fuente", title: "Del texto original", notFound: "No se encontró literalmente en el texto original (puede ser calculado o de una imagen): revisa el original." },
  fr: { show: "Afficher la source dans le texte", hide: "Masquer la source", title: "Extrait du texte original", notFound: "Introuvable mot pour mot dans le texte original (calculé ou issu d’une image) — vérifiez l’original." },
  tr: { show: "Kaynağı metinde göster", hide: "Kaynağı gizle", title: "Orijinal metinden", notFound: "Orijinal metinde birebir bulunamadı (hesaplanmış veya görüntüden olabilir) — aslı kendiniz kontrol edin." },
};
/* Specialized assistant: document/result/deadlines/risks only, explicit
   consent for every question, no execution. */
const RATE_LIMIT_TEXT: Record<Lang, string> = {
  ar: "وصلت إلى حد الاستخدام المؤقت. انتظر قليلًا ثم حاول مجددًا؛ لم يُرسل طلبك الآن.",
  en: "You reached the temporary usage limit. Please wait a little and try again; your request was not sent now.",
  de: "Sie haben das vorübergehende Nutzungslimit erreicht. Bitte warten Sie kurz und versuchen Sie es erneut; Ihre Anfrage wurde jetzt nicht gesendet.",
  es: "Alcanzaste el límite temporal de uso. Espera un poco e inténtalo de nuevo; tu solicitud no se envió ahora.",
  fr: "Vous avez atteint la limite temporaire d’utilisation. Attendez un peu puis réessayez ; votre demande n’a pas été envoyée maintenant.",
  tr: "Geçici kullanım sınırına ulaştınız. Lütfen biraz bekleyip yeniden deneyin; isteğiniz şimdi gönderilmedi.",
};
const ASSISTANT_TEXT: Record<Lang, {
  title: string; scope: string; consent: string; consentRequired: string; revokeConsent: string;
  placeholder: string; ask: string; asking: string; source: string;
  noSource: string; savedNote: string; currentNote: string; suggestions: [string, string, string];
}> = {
  ar: {
    title: "مساعد المستند المتخصص",
    scope: "يجيب فقط عن هذا المستند ونتيجة تحليله ومواعيده ومخاطره، مع اقتباس من المصدر عند الإمكان. لا ينفذ إجراءات ولا يرسل أو يدفع أو يوقّع نيابة عنك.",
    consent: "أوافق على إرسال سؤالي ومحتوى هذا المستند/نتيجة تحليله إلى مزوّد ذكاء اصطناعي (OpenRouter ومزوّد النموذج، وقد تتم المعالجة خارج المنطقة الاقتصادية الأوروبية) للإجابة عن أسئلتي حول هذا المستند خلال هذه الجلسة فقط، حتى ألغي الموافقة.",
    consentRequired: "يلزم تأكيد الموافقة قبل إرسال السؤال ومحتوى المستند.", revokeConsent: "إلغاء الموافقة",
    placeholder: "مثال: ما آخر موعد؟",
    ask: "اسأل المساعد", asking: "يجيب من المستند…", source: "المصدر داخل المستند",
    noSource: "لا يوجد اقتباس حرفي مؤكد لهذه الإجابة — راجع الأصل بنفسك.",
    savedNote: "هذا تحليل محفوظ؛ ستُحفظ الأسئلة والأجوبة معه في القبو.",
    currentNote: "هذا تحليل حالي غير محفوظ؛ تبقى المحادثة في هذه الصفحة فقط.",
    suggestions: ["ما أهم موعد؟", "ما أكبر خطر؟", "كم سأدفع إجمالًا؟"],
  },
  en: {
    title: "Specialized document assistant",
    scope: "Answers only about this document, its analysis, deadlines and risks, with a source quote when possible. It executes nothing and does not send, pay or sign for you.",
    consent: "I agree that my question and this document/analysis content are sent to an AI provider (OpenRouter and the model provider, possibly processed outside the EEA) only to answer my questions about this document during this session, until I withdraw consent.",
    consentRequired: "Please confirm consent before the question and document content are sent.", revokeConsent: "Withdraw consent",
    placeholder: "e.g. What is the deadline?",
    ask: "Ask the assistant", asking: "Answering from the document…", source: "Source in the document",
    noSource: "No verified verbatim quote for this answer — check the original yourself.",
    savedNote: "Saved analysis: questions and answers will be stored with it in the Vault.",
    currentNote: "Current unsaved analysis: this conversation stays on this page only.",
    suggestions: ["What is the most important deadline?", "What is the biggest risk?", "What do I pay in total?"],
  },
  de: {
    title: "Spezialisierter Dokumentenassistent",
    scope: "Antwortet nur zu diesem Dokument, seiner Analyse, Fristen und Risiken, wenn möglich mit Quellen-Zitat. Er führt nichts aus und sendet, zahlt oder unterschreibt nicht für Sie.",
    consent: "Ich stimme zu, dass meine Frage und der Inhalt dieses Dokuments/dieser Analyse nur zur Beantwortung meiner Fragen zu diesem Dokument in dieser Sitzung an einen KI-Anbieter (OpenRouter und den Modellanbieter, ggf. Verarbeitung außerhalb des EWR) gesendet werden, bis ich die Einwilligung widerrufe.",
    consentRequired: "Bitte bestätigen Sie die Einwilligung, bevor Frage und Dokumentinhalt gesendet werden.", revokeConsent: "Einwilligung widerrufen",
    placeholder: "z. B. Welche Frist gilt?",
    ask: "Assistent fragen", asking: "Antwortet aus dem Dokument…", source: "Quelle im Dokument",
    noSource: "Kein geprüftes wörtliches Zitat zu dieser Antwort — bitte Original selbst prüfen.",
    savedNote: "Gespeicherte Analyse: Fragen und Antworten werden mit ihr im Tresor gespeichert.",
    currentNote: "Aktuelle, nicht gespeicherte Analyse: Diese Unterhaltung bleibt nur auf dieser Seite.",
    suggestions: ["Welche Frist ist am wichtigsten?", "Was ist das größte Risiko?", "Was zahle ich insgesamt?"],
  },
  es: {
    title: "Asistente especializado del documento",
    scope: "Responde solo sobre este documento, su análisis, plazos y riesgos, con cita de la fuente cuando sea posible. No ejecuta nada ni envía, paga o firma por ti.",
    consent: "Acepto que mi pregunta y el contenido de este documento/análisis se envíen a un proveedor de IA (OpenRouter y el proveedor del modelo, posiblemente fuera del EEE) solo para responder a mis preguntas sobre este documento durante esta sesión, hasta que retire el consentimiento.",
    consentRequired: "Confirma el consentimiento antes de enviar la pregunta y el contenido del documento.", revokeConsent: "Retirar el consentimiento",
    placeholder: "p. ej. ¿Cuál es el plazo?",
    ask: "Preguntar al asistente", asking: "Respondiendo desde el documento…", source: "Fuente en el documento",
    noSource: "Sin cita literal verificada para esta respuesta: revisa el original.",
    savedNote: "Análisis guardado: las preguntas y respuestas se guardarán con él en la Bóveda.",
    currentNote: "Análisis actual no guardado: esta conversación queda solo en esta página.",
    suggestions: ["¿Cuál es el plazo más importante?", "¿Cuál es el mayor riesgo?", "¿Cuánto pago en total?"],
  },
  fr: {
    title: "Assistant spécialisé du document",
    scope: "Répond uniquement sur ce document, son analyse, ses échéances et ses risques, avec une citation source si possible. Il n’exécute rien et n’envoie, ne paie ni ne signe à votre place.",
    consent: "J’accepte que ma question et le contenu de ce document/cette analyse soient envoyés à un fournisseur d’IA (OpenRouter et le fournisseur du modèle, traitement possible hors EEE) uniquement pour répondre à mes questions sur ce document pendant cette session, jusqu’à ce que je retire mon consentement.",
    consentRequired: "Veuillez confirmer le consentement avant l’envoi de la question et du contenu du document.", revokeConsent: "Retirer le consentement",
    placeholder: "ex. : Quelle est l’échéance ?",
    ask: "Demander à l’assistant", asking: "Répond depuis le document…", source: "Source dans le document",
    noSource: "Aucune citation mot pour mot vérifiée pour cette réponse — vérifiez l’original.",
    savedNote: "Analyse enregistrée : questions et réponses seront conservées avec elle dans le Coffre.",
    currentNote: "Analyse actuelle non enregistrée : cette conversation reste sur cette page uniquement.",
    suggestions: ["Quelle échéance est la plus importante ?", "Quel est le plus grand risque ?", "Combien paierai-je au total ?"],
  },
  tr: {
    title: "Uzman belge asistanı",
    scope: "Yalnızca bu belge, analizi, son tarihleri ve riskleri hakkında, mümkünse kaynak alıntısıyla cevap verir. Hiçbir işlem yapmaz; sizin yerinize göndermez, ödemez veya imzalamaz.",
    consent: "Sorumun ve bu belge/analiz içeriğinin yalnızca bu oturumda bu belge hakkındaki sorularımı cevaplamak için bir yapay zekâ sağlayıcısına (OpenRouter ve model sağlayıcısı, AEA dışında işlenebilir) gönderilmesini, onayımı geri çekene kadar kabul ediyorum.",
    consentRequired: "Soru ve belge içeriği gönderilmeden önce onayı işaretleyin.", revokeConsent: "Onayı geri çek",
    placeholder: "örn. Son tarih ne?",
    ask: "Asistana sor", asking: "Belgeden cevap veriyor…", source: "Belgedeki kaynak",
    noSource: "Bu cevap için doğrulanmış birebir alıntı yok — aslı kendiniz kontrol edin.",
    savedNote: "Kayıtlı analiz: sorular ve cevaplar Kasada onunla saklanacak.",
    currentNote: "Geçerli kayıtlı olmayan analiz: bu konuşma yalnızca bu sayfada kalır.",
    suggestions: ["En önemli son tarih ne?", "En büyük risk ne?", "Toplam ne ödeyeceğim?"],
  },
};
const DEADLINE_ALERT: Record<Lang, { title: string; in7: string; tomorrow: string; today: string; honest: string; open: string }> = {
  ar: { title: "تنبيه مواعيد قريبة", in7: "يستحق خلال 7 أيام", tomorrow: "يستحق غدًا", today: "يستحق اليوم", honest: "تنبيه داخل الموقع فقط — لا إشعارات بريد أو هاتف منا. نزّل ملف التقويم (.ics) ليذكّرك هاتفك قبل 7 أيام ويوم واحد.", open: "افتح القبو" },
  en: { title: "Upcoming deadline alert", in7: "due within 7 days", tomorrow: "due tomorrow", today: "due today", honest: "In-site alert only — we send no email or phone notifications. Download the calendar file (.ics) so your phone reminds you 7 days and 1 day before.", open: "Open the Vault" },
  de: { title: "Fristenwarnung", in7: "fällig innerhalb von 7 Tagen", tomorrow: "morgen fällig", today: "heute fällig", honest: "Nur Hinweis auf dieser Website — keine E-Mail- oder Handy-Benachrichtigungen von uns. Kalenderdatei (.ics) herunterladen, damit Ihr Handy 7 Tage und 1 Tag vorher erinnert.", open: "Tresor öffnen" },
  es: { title: "Alerta de fechas próximas", in7: "vence en 7 días", tomorrow: "vence mañana", today: "vence hoy", honest: "Alerta solo en el sitio: no enviamos correos ni notificaciones al teléfono. Descarga el archivo de calendario (.ics) para que tu teléfono te recuerde 7 días y 1 día antes.", open: "Abrir la Bóveda" },
  fr: { title: "Alerte d’échéances proches", in7: "échéance sous 7 jours", tomorrow: "échéance demain", today: "échéance aujourd’hui", honest: "Alerte sur le site uniquement — aucun e-mail ni notification téléphonique de notre part. Téléchargez le fichier calendrier (.ics) pour un rappel 7 jours et 1 jour avant.", open: "Ouvrir le Coffre" },
  tr: { title: "Yaklaşan son tarih uyarısı", in7: "7 gün içinde doluyor", tomorrow: "yarın doluyor", today: "bugün doluyor", honest: "Yalnızca site içi uyarı — e-posta veya telefon bildirimi göndermiyoruz. Telefonunuz 7 gün ve 1 gün önce hatırlatsın diye takvim dosyasını (.ics) indirin.", open: "Kasayı aç" },
};


const T = {
  ar: {
    dir: "rtl" as const,
    tagline: "افهم مستندك قبل أن توقّع",
    freeBadge: "مشروع مجاني غير ربحي",
    heroTitle: "افهم أي مستند قبل أن توقّع أو تدفع",
    heroSub: "عقد أو فاتورة أو خطاب رسمي — بالنص أو PDF أو صورة. شرح بسيط للمبالغ والمهل والمخاطر.",
    navAnalyze: "التحليل", navHistory: "القبو", navAbout: "الثقة والمشروع",
    intakeTitle: "حلّل مستندك",
    titleLabel: "عنوان للمستند (اختياري)", titlePh: "مثال: عقد إيجار، فاتورة كهرباء…",
    docType: "نوع المستند", focus: "تركيز التحليل", outLang: "لغة النتيجة",
    types: { auto: "اكتشاف تلقائي", contract: "عقد", invoice: "فاتورة", letter: "خطاب رسمي", other: "أخرى" },
    focuses: { full: "شامل", financial: "مالي", legal: "قانوني", actions: "إجراءات ومهل" },
    pasteLabel: "الصق نص المستند", pastePh: "الصق نص العقد أو الفاتورة أو الخطاب كاملًا…",
    charOne: "حرف", charOther: "أحرف", uploadTxt: "رفع ملف نصي", uploadImg: "رفع صورة مستند", cameraDoc: "صوّر ورقة أو ملفًا بالكاميرا", retakePhoto: "إعادة التصوير",
    removeImg: "إزالة الصورة", sample: "جرّب نموذجًا جاهزًا",
    samples: { invoice: "فاتورة برسوم تأخير", contract: "عقد ببنود خطرة", letter: "خطاب رسمي بمهلة" },
    saveLabel: "حفظ في القبو", saveHint: "للمالك فقط وغير مفعّل افتراضيًا. الزائر يحلّل دون حفظ.",
    analyze: "حلّل المستند", analyzing: "الوكلاء يعملون…",
    pipeline: ["قراءة المستند واستخراج النص", "الوكيل المالي: المبالغ والرسوم والتواريخ", "رادار المخاطر القانونية والبنود الحساسة", "محرك الإجراءات: المهل والخطوات التالية", "صياغة الملخص بلغة بسيطة"],
    tooShort: "النص قصير جدًا. الصق نص المستند كاملًا أو ارفع صورة واضحة له.",
    resultTitle: "نتيجة التحليل", detected: "النوع المكتشف", riskScore: "درجة المخاطر",
    riskLevels: { low: "منخفضة", medium: "متوسطة", high: "عالية", unknown: "غير محددة" },
    summary: "الملخص بلغة بسيطة", keyFacts: "الحقائق المستخرجة",
    factKinds: { party: "طرف", amount: "مبلغ", date: "تاريخ", deadline: "مهلة", reference: "رقم مرجعي", other: "أخرى" },
    finance: "المركز المالي", legal: "رادار المخاطر القانونية", actions: "محرك الإجراءات",
    severity: { low: "منخفضة", medium: "متوسطة", high: "عالية" },
    priority: { now: "الآن", soon: "قريبًا", later: "لاحقًا" },
    clause: "نص البند", openQ: "نقاط غير واضحة تحتاج تحققًا",
    noneFound: "لم يُعثر على عناصر في هذا القسم ضمن النص المقدم.",
    disclaimer: "تنبيه مهم: هذا التحليل مساعدة لفهم المستند وليس استشارة قانونية أو مالية. قبل التوقيع أو الدفع أو الاعتراض، راجع مختصًا مؤهلًا خاصة عند المخاطر العالية.",
    copyReport: "نسخ التقرير", downloadReport: "تنزيل التقرير", copied: "تم النسخ",
    followTitle: "اسأل الوكيل عن هذا المستند", followPh: "مثال: ما آخر موعد للاعتراض؟ كم سأدفع إجمالًا؟",
    ask: "اسأل", asking: "يفكر…", followNeedSave: "أسئلة المتابعة المحفوظة للمالك فقط؛ مساعد المستند الحالي يعمل للزائر دون حفظ.",
    historyTitle: "قبو المستندات", searchPh: "ابحث في تحليلاتك…",
    emptyHistory: "قبو المالك فارغ بعد. الحفظ خاص بالمالك فقط؛ الزائر يحلّل دون حفظ.",
    risks: "مخاطر", steps: "خطوات", del: "حذف", clearAll: "حذف كل السجل",
    confirmDel: "متأكد؟", yes: "نعم، احذف", cancel: "إلغاء",
    openAnalysis: "فتح التحليل", imageDoc: "مستند مصوّر", textDoc: "نص",
    statsAnalyses: "تحليل محفوظ", statsHigh: "بمخاطر عالية", statsActions: "إجراء مقترح",
    aboutTitle: "عن BismarkVault AI",
    aboutBody: "مشروع مجاني غير ربحي في مرحلته الأولى، من فكرة وتصميم وملكية Malek Alsirreih. الهدف: أن يفهم الإنسان العادي أي عقد أو فاتورة أو خطاب رسمي قبل أن يوقّع أو يدفع، دون حواجز مالية. لا أسعار، لا باقات، لا بيع — أداة مساعدة فقط.",
    howTitle: "كيف يعمل الوكيل؟",
    how: [
      ["وكيل القراءة", "يقرأ النص الملصق أو صورة المستند ويستخرج الأطراف والمبالغ والتواريخ والأرقام المرجعية."],
      ["الوكيل المالي", "يجمع المبالغ والرسوم والفوائد وشروط الدفع، ويحسب ما قد يكلفك فعليًا."],
      ["رادار المخاطر", "يرصد البنود الحساسة: الغرامات، التجديد التلقائي، الإنهاء، المسؤولية، والبنود أحادية الجانب — مع اقتباس نص البند."],
      ["محرك الإجراءات", "يحوّل النتيجة إلى خطوات مرتبة بالأولوية مع المهل، وأسئلة متابعة تجيب من المستند نفسه."],
      ["أدوات إضافية", "كاشف احتيال وتصيد، مقارنة عقد قديم بجديد، شرح الخطابات الألمانية بعربية بسيطة مع تصنيف عاجل، إخفاء البيانات الحساسة على جهازك، صيّاد اشتراكات وتوفير، مساعد تفاوض، وقضايا بخط زمني."],
      ["استمع وشارك", "قراءة صوتية للملخص وبطاقة ملخص جاهزة للنسخ إلى العائلة أو واتساب."],
    ] as [string, string][],
    privacyTitle: "الخصوصية وبياناتك",
    privacyBody: "القبو خاص بالمالك فقط؛ الزائر لا يحفظ ولا يعود إلى تحليل محفوظ. التحليلات والرسائل والمواعيد المحفوظة تُخزَّن داخل هذا التطبيق فقط ليرجع إليها المالك، ويمكن للمالك حذف أي تحليل أو السجل كاملًا في أي وقت من «القبو». عند إيقاف خيار الحفظ لا يُخزَّن المستند ولا نتيجته. لا تُدخل كلمات مرور أو أرقامًا سرية في أي مستند تحلّله.",
    legalTitle: "بيانات المشروع والمسؤولية",
    legalBody: "BismarkVault AI — فكرة وتصميم وملكية: Malek Alsirreih. مشروع غير ربحي في مرحلة أولى. النتائج مولّدة بالذكاء الاصطناعي وقد تخطئ؛ تحقق دائمًا من المستند الأصلي. ليست استشارة قانونية (keine Rechtsberatung) ولا بديلًا عن محامٍ أو مستشار ضرائب.",
    errorGeneric: "حدث خطأ أثناء التحليل. تحقق من النص وحاول مجددًا.",
    uploadPdf: "رفع ملف PDF", pdfReading: "جارٍ قراءة PDF…",
    pdfLoaded: "تمت قراءة PDF ({pages} صفحة). راجع النص المستخرج أدناه ثم اضغط تحليل.",
    pdfNoText: "هذا الـ PDF لا يحتوي نصًا قابلًا للقراءة، ربما لأنه ممسوح ضوئيًا. صوّر صفحاته كصورة بدلًا من ذلك.",
    pdfDoc: "ملف PDF",
    deadlinesTitle: "تنبيهات المواعيد النهائية",
    deadlinesSub: "مهلك مرتبة بالأقرب. نزّل ملف تقويم (.ics) لأي موعد ليذكّرك هاتفك قبل انتهائه.",
    noDeadlines: "لا مواعيد بعد. حلّل مستندًا فيه مهلة وستظهر هنا تلقائيًا، أو أضف موعدًا يدويًا أدناه.",
    dueToday: "اليوم!", dueTomorrow: "غدًا", dueInDays: "بعد {n} يوم", overdueDays: "متأخر منذ {n} يوم",
    markDone: "تم الإنجاز", reopen: "إعادة فتح", snooze7: "تأجيل 7 أيام", snoozedUntil: "مؤجل حتى {date}",
    icsBtn: "تقويم .ics", addDeadlineTitle: "إضافة موعد يدوي",
    deadlineTitlePh: "عنوان الموعد، مثال: آخر موعد للاعتراض", addBtn: "أضف الموعد",
    resultDeadlines: "المهل المكتشفة في المستند",
    savedToReminders: "حُفظت هذه المهل في «تنبيهات المواعيد» داخل القبو.",
    notSavedReminders: "تنبيهات القبو للمالك فقط. كزائر نزّل ملف التقويم (.ics) ليذكّرك هاتفك.",
    letterTitle: "مولّد الرسائل الرسمية",
    letterSub: "رسالة رسمية بصيغة حزمة الدولة المختارة: إلغاء، اعتراض، تمديد مهلة، أو استفسار. ما تتركه فارغًا يظهر بين [قوسين] لتكمله قبل الإرسال.",
    letterKinds: { kuendigung: "إلغاء عقد", widerspruch: "اعتراض رسمي", fristverlaengerung: "تمديد مهلة", anfrage: "استفسار", verhandlung: "تفاوض" },
    senderName: "اسمك الكامل", senderAddress: "عنوانك (الشارع، الرمز البريدي، المدينة)",
    recipientName: "اسم الجهة المستلمة (اختياري)", recipientAddress: "عنوان الجهة (اختياري)",
    letterNote: "سببك أو ملاحظتك (اختياري)", letterNotePh: "مثال: ألغي العقد لأنني انتقلت إلى مدينة أخرى…",
    generateLetterBtn: "ولّد الرسالة الرسمية", generatingLetter: "جارٍ الصياغة…",
    letterReview: "راجع الرسالة جيدًا، أكمل ما بين [القوسين]، ووقّعها قبل الإرسال. هذه صياغة مساعدة وليست استشارة قانونية. عند المهل المهمة أرسلها بطريقة تثبت الإرسال في بلدك (بريد مسجل أو ما يعادله) واحتفظ بنسخة والإيصال.",
    copyLetter: "نسخ الرسالة", downloadLetter: "تنزيل الرسالة",
    letterExplanation: "ماذا تقول الرسالة؟", letterChecklist: "قائمة التحقق قبل الإرسال",
    savedLetters: "رسائل محفوظة لهذا المستند",
    letterNeedSave: "مولّد الرسائل يحتاج تحليلًا محفوظًا في قبو المالك فقط؛ الزائر لا يستطيع الحفظ.",
    vaultPrivate: "القبو خاص بمالك المشروع فقط. يمكنك استخدام التحليل والأدوات المجانية دون حفظ.",
    navTools: "الأدوات",
    toolsTitle: "أدوات إضافية",
    toolsSub: "أدوات مجانية لمواقف محددة: كشف الاحتيال، مقارنة العقود، شرح الخطابات، إخفاء البيانات الحساسة، ومراجعة الاشتراكات.",
    scamTitle: "كاشف الاحتيال والتصيّد",
    scamSub: "الصق الرسالة المشبوهة كما وصلتك. ستحصل على تقييم واضح: ما تفعله الآن، وما لا تفعله أبدًا.",
    scamPh: "الصق هنا نص الرسالة المشبوهة كاملًا مع اسم المرسل والروابط كما وصلتك…",
    scamBtn: "افحص الاحتيال", scamBusy: "جارٍ الفحص…", scamSample: "جرّب رسالة احتيال نموذجية",
    scamVerdicts: { likely_scam: "احتيال على الأرجح", suspicious: "مشبوه — احذر", likely_legit: "يبدو سليمًا على الأرجح", unclear: "غير واضح — تحقق بنفسك" },
    scamScore: "احتمالية الاحتيال", scamSignals: "علامات الخطر", scamLegit: "ما يبدو سليمًا",
    doNow: "افعل الآن", doNot: "لا تفعل أبدًا", verifySteps: "تحقق بأمان",
    scamDisclaimer: "هذا تقييم مخاطر وليس إثباتًا. لا تدفع ولا تنقر رابطًا بناءً على أي رسالة قبل التحقق من القناة الرسمية بنفسك.",
    compareTitle: "مقارنة مستندين: قديم × جديد",
    compareSub: "الصق النسخة القديمة والجديدة. سنبرز كل تغيير، خاصة ما هو ضدك.",
    oldDoc: "المستند القديم", newDoc: "المستند الجديد",
    oldPh: "الصق نص العقد/المستند القديم…", newPh: "الصق نص العقد/المستند الجديد…",
    compareBtn: "قارن المستندين", compareBusy: "جارٍ المقارنة…", compareSample: "جرّب نموذج عقدين",
    compareVerdicts: { better: "الجديد أفضل لك", worse: "الجديد أسوأ لك", mixed: "مختلط: مكاسب وخسائر", unclear: "غير واضح" },
    changes: "التغييرات", before: "قبل", after: "بعد",
    impact: { worse: "ضدك", better: "لصالحك", neutral: "محايد", unclear: "غير واضح" },
    watchOut: "انتبه قبل القبول", recommendation: "التوصية",
    explainTitle: "اشرح لي هذا الخطاب الألماني ببساطة",
    explainSub: "الصق الخطاب الرسمي. سنشرحه بعربية بسيطة ونصنّف عجلته: الآن، هذا الأسبوع، أو للحفظ فقط.",
    explainPh: "الصق هنا نص الخطاب الرسمي الألماني كاملًا…",
    explainBtn: "اشرح ببساطة", explainBusy: "جارٍ الشرح…", explainSample: "جرّب خطابًا رسميًا نموذجيًا",
    triage: { act_now: "تصرّف الآن", this_week: "هذا الأسبوع", file_only: "احفظه فقط" },
    whoFrom: "من أرسله؟", whatTheyWant: "ماذا يريدون منك؟", amountDue: "المبلغ المطلوب",
    deadlineLabel: "المهلة", consequences: "ماذا يحدث إن لم تفعل شيئًا؟", stepsLabel: "خطواتك بالترتيب",
    germanTerms: "كلمات ألمانية صعبة في الخطاب",
    redactTitle: "إخفاء البيانات الحساسة قبل المشاركة",
    redactSub: "يُخفى IBAN والبريد والهاتف والعناوين وأرقام الهوية على جهازك، دون إرسال أي شيء إلى خادم.",
    redactPh: "الصق النص الذي تريد إخفاء بياناته الحساسة…",
    redactFromAnalyzer: "استخدم نص منطقة التحليل",
    redactFound: "تم إخفاء {n} عنصرًا حساسًا",
    redactTypes: { iban: "IBAN", email: "بريد إلكتروني", phone: "هاتف", address: "عنوان", id: "رقم هوية/مرجعي", name: "اسم" },
    maskedPreview: "النسخة المخفية", copyMasked: "نسخ النسخة المخفية", useMasked: "حلّل النسخة المخفية",
    redactNone: "لم يُكتشف أي عنصر حساس بعد. الصق نصًا فيه بيانات لترى الإخفاء فورًا.",
    redactWarn: "الإخفاء تلقائي وقد يفوّت شيئًا: راجع النسخة المخفية بنفسك دائمًا قبل مشاركتها.",
    subsTitle: "صيّاد الاشتراكات والتوفير",
    subsSub: "للمالك فقط: نراجع التحليلات المحفوظة في القبو ونجمع تكاليفك المتكررة مع مواعيد التجديد وخطوات التوفير.",
    subsBtn: "امسح القبو بحثًا عن اشتراكات", subsBusy: "جارٍ المسح…",
    subsEmpty: "لا تحليلات محفوظة بعد، أو لا تكاليف متكررة فيها. هذه الأداة للمالك فقط؛ الزائر يستطيع التحليل دون حفظ.",
    subsTotal: "المجموع الشهري التقديري", perYear: "سنويًا", renewal: "التجديد/الإلغاء",
    savingsAction: "خطوة التوفير", sourceDoc: "من مستند",
    confidence: { high: "مؤكد", medium: "مرجح", low: "محتمل" },
    savingsIdeas: "أفكار توفير إضافية",
    casesTitle: "القضايا والخط الزمني",
    casesSub: "اجمع مستندات الموضوع الواحد في قضية واحدة، مع خط زمني للمستندات والمبالغ والمهل.",
    caseNamePh: "اسم القضية، مثال: نزاع فاتورة الكهرباء", createCase: "أنشئ قضية",
    noCases: "لا قضايا بعد. أنشئ أول قضية ثم أسند إليها تحليلاتك من القائمة أدناه.",
    timeline: "الخط الزمني", assignCase: "القضية", noCase: "بدون قضية", deleteCase: "حذف القضية",
    eventKinds: { document: "مستند", deadline: "مهلة", amount: "مبلغ" },
    caseDocs: "مستند", openDeadlinesLabel: "مهل مفتوحة", overdueLabel: "مهل متأخرة",
    caseEmpty: "هذه القضية فارغة. أسند إليها تحليلات من القائمة أدناه.",
    negTitle: "مساعد التفاوض",
    negSub: "نقاط قوة، نص مكالمة، ورسالة تفاوض جاهزة — لخفض السعر أو تحسين الشروط أو الخروج من العقد.",
    negGoals: { reduce_price: "خفض السعر", exit_contract: "الخروج من العقد", better_terms: "تحسين الشروط" },
    negNote: "معلومات تساعدك في التفاوض (اختياري)", negNotePh: "مثال: عميل منذ 3 سنوات، وجدت عرضًا أرخص بـ20 €…",
    negBtn: "جهّز التفاوض", negBusy: "جارٍ التحضير…",
    talkingPoints: "نقاط قوتك في التفاوض", phoneScript: "نص المكالمة",
    negEmail: "رسالة التفاوض", fallbackPlan: "إن رفضوا: الخطة البديلة",
    copyScript: "نسخ نص المكالمة", copyEmail: "نسخ الرسالة",
    negNeedSave: "مساعد التفاوض يحتاج تحليلًا محفوظًا في قبو المالك فقط؛ الزائر لا يستطيع الحفظ.",
    readAloud: "استمع إلى الملخص", stopReading: "إيقاف القراءة",
    shareCard: "نسخ بطاقة ملخص للعائلة/واتساب", shareBtn: "مشاركة الملخص",
    councilTitle: "مجلس الوكلاء + فريق الخصم",
    councilSub: "خمسة متخصصين يراجعون المستند من زوايا مختلفة، بينهم فريق خصم يدافع عن الطرف الآخر. ثم يأتي الحكم النهائي.",
    tabCouncil: "مجلس الوكلاء", tabSim: "محاكاة المستقبل",
    conveneBtn: "اعقد المجلس الآن", convening: "المجلس منعقد… الوكلاء يتناظرون",
    councilRoles: { financial: "المحلل المالي", legal: "محامي المخاطر", consumer: "مدافع المستهلك", negotiator: "المفاوض", redteam: "فريق الخصم — ضدك" },
    stance: { sign: "وقّع / اقبل", negotiate: "تفاوض أولًا", walk_away: "انسحب / اعترض", caution: "احذر" },
    concern: "مستوى القلق", evidence: "الأدلة من المستند", watchOutLabel: "أهم تحذير",
    chiefTitle: "حكم الوكيل الرئيس",
    decision: { sign: "وقّع / اقبل", negotiate: "تفاوض قبل التوقيع", walk_away: "لا توقّع — انسحب" },
    chiefConfidence: "الثقة", topMoves: "أهم 3 خطوات الآن", redTeamAnswer: "كيف تُبطل هجوم فريق الخصم",
    simTitle: "محاكاة المستقبل: ماذا سيكلفك هذا المستند؟",
    simSub: "التكلفة بعد سنة و3 و5 سنوات في ثلاثة سيناريوهات: لا تفعل شيئًا، ألغِ عند أول فرصة، أو تفاوض.",
    simulateBtn: "شغّل المحاكاة", simulating: "جارٍ حساب السنوات القادمة…",
    after1y: "بعد سنة", after3y: "بعد 3 سنوات", after5y: "بعد 5 سنوات",
    assumptions: "الافتراضات وراء الأرقام", bestScenario: "الأفضل لك",
    maxSaving: "أقصى توفير خلال 5 سنوات", keyDates: "تواريخ حاسمة", riskNoteLabel: "المخاطرة",
    simNoNumbers: "لا أرقام كافية في المستند لحساب هذا السيناريو بصدق.",
    xrayBtn: "أشعة سينية للبند", xrayTitle: "الأشعة السينية للبند", xrayLoading: "جارٍ فحص البند…",
    plainMeaning: "ماذا يعني فعلًا؟", worstCase: "أسوأ سيناريو واقعي",
    fairness: "عدالة البند", whoBenefits: { other_side: "يخدم الطرف الآخر", user: "يخدمك", both: "متوازن للطرفين", unclear: "غير واضح" },
    fairerClause: "بند أعدل بلغة حزمة الدولة — جاهز للاقتراح", proposalNote: "كيف تقترحه؟",
    copyClause: "نسخ البند المقترح",
    flagshipDisclaimer: "المجلس والمحاكاة والأشعة السينية أدوات دعم قرار مولّدة بالذكاء الاصطناعي من نص مستندك، وقد تخطئ. ليست استشارة قانونية أو مالية؛ عند المبالغ الكبيرة أو المخاطر العالية راجع محاميًا أو مركز حماية المستهلك (Verbraucherzentrale).",
    flagshipError: "تعذّر تشغيل هذه الأداة الآن. حاول مجددًا بعد لحظة.",
    mission: "افهم أي مستند، بأي لغة، قبل أن توقّع.",
    contactTitle: "التواصل والبيانات القانونية (Impressum)",
    contactBody: "لأي سؤال أو ملاحظة عن المشروع، راسلنا على البريد الرسمي:",
    ownerLine: "المالك والمسؤول عن المشروع: Malek Alsirreih — Mettmann، ألمانيا",
    addressLabel: "العنوان البريدي القانوني (Impressum):",
    countryLabel: "حزمة الدولة",
    countryHint: "تحدد العملة والمهل الشائعة وصيغة الرسائل.",
    countries: { de: "ألمانيا", gulf: "السعودية / الخليج", eu: "الاتحاد الأوروبي (عام)", us: "أمريكا", uk: "بريطانيا" },
    countryDesc: { de: "€ · اعتراض وإلغاء وبريد مسجل", gulf: "ريال/عملات خليجية · رسائل عربية وتواريخ هجرية", eu: "€ · انسحاب 14 يومًا وحماية بيانات", us: "دولار · قانون الولاية وبريد معتمد", uk: "جنيه إسترليني · مهلة تراجع وأمين مظالم" },
    countryNote: "إرشاد عام وليس استشارة قانونية. تحقق من المهل المهمة لدى مختص محلي.",
    tourBtn: "جولة إرشادية", tourSkip: "تخطَّ الجولة", tourNext: "التالي", tourBack: "السابق", tourDone: "ابدأ الاستخدام",
    tourSteps: [
      ["1 · حلّل أي مستند", "الصق نصًا أو ارفع PDF أو صوّر عقدًا أو فاتورة أو خطابًا رسميًا. اختر لغتك وحزمة الدولة أولًا — فالتحليل يتبعهما. الحفظ غير مفعّل افتراضيًا للخصوصية."],
      ["2 · مجلس الوكلاء وفريق الخصم", "بعد التحليل يحاكم خمسة وكلاء متخصصين المستند — ومنهم فريق خصم عدائي يدافع عن الطرف الآخر. ومحاكاة المستقبل تُريك ما قد يكلفك بعد سنة و3 و5 سنوات."],
      ["3 · مهل تحميك", "للمالك تصل المهل إلى القبو مع الأيام المتبقية والتأجيل؛ وللزائر تنزيل تقويم (.ics) لينبّهه هاتفه قبل انتهاء الوقت دون حفظ."],
      ["4 · رسائل جاهزة للإرسال", "ولّد رسالة إلغاء أو اعتراض أو تمديد أو استفسار بصيغة حزمة دولتك، راجع ما بين [القوسين]، وقّع، وأرسل مع إثبات إرسال."],
    ] as [string, string][],
    feedbackTitle: "هل كان هذا التحليل مفيدًا؟",
    feedbackSub: "قيّمه بلا اسم أو بريد. يُحفظ فقط عدد النجوم وتعليقك الاختياري ولغتك — دون نص مستندك. التعليقات للمالك فقط، ويظهر علنًا المتوسط والعدد فقط.",
    feedbackComment: "تعليق اختياري", feedbackPh: "ما الذي كان غير واضح أو خاطئًا أو ناقصًا؟ (اختياري)",
    feedbackSend: "أرسل الملاحظات", feedbackSending: "جارٍ الإرسال…", feedbackThanks: "شكرًا! حُفظت ملاحظاتك للمالك.",
    feedbackNeedRating: "اختر تقييمًا بالنجوم أولًا.", starsLabel: "قيّم هذا التحليل من نجمة إلى خمس نجوم",
    feedbackInboxTitle: "صندوق الملاحظات (للمالك فقط)", feedbackEmpty: "لا ملاحظات بعد. التقييمات التي يرسلها المستخدمون بعد التحليل ستظهر هنا.",
    feedbackAverage: "متوسط التقييم", feedbackCountOne: "تقييم حقيقي واحد", feedbackCountLabel: "تقييمات حقيقية", feedbackAlready: "قيّمت هذا التحليل من قبل. شكرًا!",
    trustTitle: "الثقة والشفافية",
    trustIntro: "BismarkVault AI مشروع مجاني غير ربحي من Malek Alsirreih وله رسالة عالمية واحدة. هذه الصفحة تقول بوضوح كيف تُعامل بياناتك — دون ألعاب حروف صغيرة.",
    trustDataTitle: "كيف تُعامل بياناتك",
    trustDataBody: "المستندات التي تحلّلها تُعالج لإنتاج النتيجة. الحفظ في القبو للمالك فقط؛ إن فعّله المالك تُخزَّن التحليلات والرسائل والمهل داخل هذا التطبيق ليرجع إليها؛ ويمكنه حذف أي عنصر أو كل شيء في أي وقت من القبو. وإن كان الحفظ موقوفًا لا يُخزَّن المستند ولا النتيجة. الملاحظات تحفظ تقييمك وتعليقك ولغتك وحزمة دولتك فقط — أبدًا نص مستندك. لا تلصق كلمات مرور أو أرقامًا سرية في أي مستند.",
    trustVaultTitle: "قبو للمالك فقط",
    trustVaultBody: "التحليلات والرسائل والمهل والقضايا المحفوظة وصندوق الملاحظات لا يراها إلا مالك المشروع. الزوار الآخرون يستطيعون استخدام التحليل والأدوات المجانية دون حفظ، ولا يستطيعون قراءة قبو المالك.",
    trustNoSellTitle: "لا بيع، لا أسعار، لا إعلانات",
    trustNoSellBody: "بياناتك لا تُباع ولا تُستخدم للإعلانات، ولا توجد أسعار أو باقات أو حواجز دفع. المشروع غير ربحي في هذه المرحلة؛ وإن تغيّر ذلك يومًا سيُعلن هنا أولًا بوضوح.",
    roadmapTitle: "خارطة طريق فتح المصدر",
    roadmap: [
      "الآن: ست لغات للواجهة، حزم دول، جولة إرشادية، وملاحظات المستخدمين لمعرفة ما يجب إصلاحه أولًا.",
      "التالي: نشر الكود المصدري علنًا مع توثيق ليستطيع أي شخص تدقيق كيفية معاملة المستندات.",
      "ثم: ترجمات مجتمعية وحزم دول أكثر، تُراجع مع ناطقين محليين.",
      "دائمًا: تحليل أساسي مجاني، وتنبيهات صادقة، ولا ادعاء أن مخرجات الذكاء الاصطناعي استشارة قانونية.",
    ],
    newAnalysis: "تحليل جديد",
  },
  en: {
    dir: "ltr" as const,
    tagline: "The Sovereign Digital Vault",
    freeBadge: "Free non-profit project",
    heroTitle: "Understand any document before you sign or pay",
    heroSub: "A contract, invoice or official letter — as text, PDF or photo. Amounts, deadlines and risks, in plain language.",
    navAnalyze: "Analyze", navHistory: "Vault", navAbout: "Trust",
    intakeTitle: "Analyze your document",
    titleLabel: "Document title (optional)", titlePh: "e.g. rental contract, electricity bill…",
    docType: "Document type", focus: "Analysis focus", outLang: "Result language",
    types: { auto: "Auto-detect", contract: "Contract", invoice: "Invoice", letter: "Official letter", other: "Other" },
    focuses: { full: "Full", financial: "Financial", legal: "Legal", actions: "Actions & deadlines" },
    pasteLabel: "Paste the document text", pastePh: "Paste the full contract, invoice, or letter here… The more complete the text, the sharper the analysis.",
    charOne: "character", charOther: "characters", uploadTxt: "Upload text file", uploadImg: "Upload document image", cameraDoc: "Photograph a paper or file", retakePhoto: "Retake photo",
    removeImg: "Remove image", sample: "Try a ready-made sample",
    samples: { invoice: "Invoice with late fees", contract: "Contract with risky clauses", letter: "Official letter with deadline" },
    saveLabel: "Save to vault", saveHint: "Owner-only and off by default. Visitors analyze without saving.",
    analyze: "Analyze document", analyzing: "Agents working…",
    pipeline: ["Reading the document and extracting text", "Finance agent: amounts, fees, dates", "Legal risk radar and sensitive clauses", "Action engine: deadlines and next steps", "Writing the plain-language summary"],
    tooShort: "Text too short. Paste the full document or upload a clear image of it.",
    resultTitle: "Analysis result", detected: "Detected type", riskScore: "Risk level",
    riskLevels: { low: "Low", medium: "Medium", high: "High", unknown: "Undetermined" },
    summary: "Plain-language summary", keyFacts: "Extracted facts",
    factKinds: { party: "Party", amount: "Amount", date: "Date", deadline: "Deadline", reference: "Reference", other: "Other" },
    finance: "Finance Center", legal: "Legal Risk Radar", actions: "Action Engine",
    severity: { low: "Low", medium: "Medium", high: "High" },
    priority: { now: "Now", soon: "Soon", later: "Later" },
    clause: "Clause text", openQ: "Unclear points to verify",
    noneFound: "Nothing found in this section within the provided text.",
    disclaimer: "Important: this analysis helps you understand the document; it is not legal or financial advice. Before signing, paying, or objecting, consult a qualified professional, especially at high risk.",
    copyReport: "Copy report", downloadReport: "Download report", copied: "Copied",
    followTitle: "Ask the agent about this document", followPh: "e.g. What is the objection deadline? What do I pay in total?",
    ask: "Ask", asking: "Thinking…", followNeedSave: "Saved follow-ups are owner-only; the current-document assistant works for visitors without saving.",
    historyTitle: "Document vault", searchPh: "Search your analyses…",
    emptyHistory: "The owner Vault is empty. Saving is owner-only; visitors analyze without saving.",
    risks: "risks", steps: "steps", del: "Delete", clearAll: "Delete entire history",
    confirmDel: "Are you sure?", yes: "Yes, delete", cancel: "Cancel",
    openAnalysis: "Open analysis", imageDoc: "Photographed document", textDoc: "Text",
    statsAnalyses: "saved analyses", statsHigh: "high risk", statsActions: "suggested actions",
    aboutTitle: "About BismarkVault AI",
    aboutBody: "A free, non-profit project in its first phase, conceived, designed, and owned by Malek Alsirreih. The goal: ordinary people understand any contract, invoice, or official letter before signing or paying, with no paywall. No prices, no plans, no selling — just a helping tool.",
    howTitle: "How does the agent work?",
    how: [
      ["Reading agent", "Reads pasted text or a document photo and extracts parties, amounts, dates, and reference numbers."],
      ["Finance agent", "Collects amounts, fees, interest, and payment terms, and computes what it may really cost you."],
      ["Risk radar", "Flags sensitive clauses: penalties, auto-renewal, termination, liability, one-sided terms — quoting the clause."],
      ["Action engine", "Turns the result into prioritized steps with deadlines, plus follow-up questions answered from the document itself."],
      ["Outside-the-box tools", "Scam & phishing detector, old-vs-new contract comparison, plain-language explainer for German letters with urgency triage, on-device redaction of sensitive data, subscription & savings finder, negotiation helper, and cases with timelines."],
      ["Listen & share", "Read-aloud of the summary and a ready-to-copy summary card for family or WhatsApp."],
    ] as [string, string][],
    privacyTitle: "Privacy and your data",
    privacyBody: "The Vault is owner-only; visitors cannot save or return to a saved analysis. Saved analyses, letters, and deadlines are stored inside this app only so the owner can return to them; the owner can delete any analysis or the whole history anytime from the Vault. With saving off, neither document nor result is stored. Never paste passwords or secret numbers into a document you analyze.",
    legalTitle: "Project details & liability",
    legalBody: "BismarkVault AI — idea, design, and ownership: Malek Alsirreih. Non-profit project in an early phase. Results are AI-generated and can be wrong; always verify against the original document. Not legal advice (keine Rechtsberatung) and no substitute for a lawyer or tax advisor.",
    errorGeneric: "Something went wrong during analysis. Check the text and try again.",
    uploadPdf: "Upload a PDF file", pdfReading: "Reading PDF…",
    pdfLoaded: "PDF read ({pages} pages). Review the extracted text below, then analyze.",
    pdfNoText: "This PDF contains no readable text, probably a scan. Photograph its pages as an image instead.",
    pdfDoc: "PDF file",
    deadlinesTitle: "Deadline reminders",
    deadlinesSub: "Deadlines detected in your saved analyses, soonest first. Download a calendar file (.ics) for any deadline so your phone reminds you in time.",
    noDeadlines: "No deadlines yet. Analyze a document with a deadline and it appears here automatically, or add one manually below.",
    dueToday: "Today!", dueTomorrow: "Tomorrow", dueInDays: "in {n} days", overdueDays: "{n} days overdue",
    markDone: "Mark done", reopen: "Reopen", snooze7: "Snooze 7 days", snoozedUntil: "Snoozed until {date}",
    icsBtn: "Calendar .ics", addDeadlineTitle: "Add a deadline manually",
    deadlineTitlePh: "Deadline title, e.g. last day to object", addBtn: "Add deadline",
    resultDeadlines: "Deadlines detected in the document",
    savedToReminders: "These deadlines were saved to the deadline reminders in the vault.",
    notSavedReminders: "Vault reminders are owner-only. As a visitor, download the calendar file (.ics) so your phone reminds you.",
    letterTitle: "Formal letter generator",
    letterSub: "A formal letter from this analysis in the language and format of your selected country pack: contract cancellation, objection, deadline extension, or inquiry. Fill in your details, or leave them blank and complete the [bracketed placeholders] yourself before sending.",
    letterKinds: { kuendigung: "Cancellation", widerspruch: "Formal objection", fristverlaengerung: "Deadline extension", anfrage: "Inquiry", verhandlung: "Negotiation" },
    senderName: "Your full name", senderAddress: "Your address (street, postcode, city)",
    recipientName: "Recipient name (optional)", recipientAddress: "Recipient address (optional)",
    letterNote: "Your reason or note (optional)", letterNotePh: "e.g. I am cancelling because I moved to another city…",
    generateLetterBtn: "Generate the formal letter", generatingLetter: "Drafting…",
    letterReview: "Review the letter carefully, complete everything in [brackets], and sign before sending. This is drafting help, not legal advice. For important deadlines use your country proof-of-sending method (registered/certified mail or equivalent) and keep a copy and the receipt.",
    copyLetter: "Copy letter", downloadLetter: "Download letter",
    letterExplanation: "What does the letter say?", letterChecklist: "Checklist before sending",
    savedLetters: "Saved letters for this document",
    letterNeedSave: "The letter generator needs an analysis saved in the owner-only Vault; visitors cannot save.",
    vaultPrivate: "The vault is private to the project owner. You can use the analysis and the free tools without saving.",
    navTools: "Tools",
    toolsTitle: "Outside-the-box tools",
    toolsSub: "More than a document analyzer: a scam detector, contract comparison, plain-language explainer for German letters, sensitive-data redaction, and a subscription & savings finder — all free.",
    scamTitle: "Scam & phishing detector",
    scamSub: "Paste a suspicious message, invoice, or letter (SMS, WhatsApp, email, odd bill) and the agent scores the fraud signals and tells you what to do — and what never to do.",
    scamPh: "Paste the full suspicious message here, including sender name and links exactly as received…",
    scamBtn: "Check for scam", scamBusy: "Checking…", scamSample: "Try a sample scam message",
    scamVerdicts: { likely_scam: "Likely a scam", suspicious: "Suspicious — be careful", likely_legit: "Probably legitimate", unclear: "Unclear — verify yourself" },
    scamScore: "Scam probability", scamSignals: "Red flags", scamLegit: "What looks legitimate",
    doNow: "Do now", doNot: "Never do", verifySteps: "Verify safely",
    scamDisclaimer: "This is a risk assessment, not proof. Never pay or click a link from any message before verifying through the official channel yourself.",
    compareTitle: "Compare two documents: old × new",
    compareSub: "Old contract vs new contract? Updated terms? Paste both texts and the agent highlights every change, especially those against you.",
    oldDoc: "Old document", newDoc: "New document",
    oldPh: "Paste the old contract/document text…", newPh: "Paste the new contract/document text…",
    compareBtn: "Compare documents", compareBusy: "Comparing…", compareSample: "Try a sample contract pair",
    compareVerdicts: { better: "New one is better for you", worse: "New one is worse for you", mixed: "Mixed: gains and losses", unclear: "Unclear" },
    changes: "Changes", before: "Before", after: "After",
    impact: { worse: "Against you", better: "In your favor", neutral: "Neutral", unclear: "Unclear" },
    watchOut: "Watch out before accepting", recommendation: "Recommendation",
    explainTitle: "Explain this German letter simply",
    explainSub: "A confusing official German letter? Paste it and the agent explains it in very simple language with urgency triage: act now, this week, or just file it.",
    explainPh: "Paste the full official German letter here…",
    explainBtn: "Explain simply", explainBusy: "Explaining…", explainSample: "Try a sample official letter",
    triage: { act_now: "Act now", this_week: "This week", file_only: "Just file it" },
    whoFrom: "Who sent it?", whatTheyWant: "What do they want from you?", amountDue: "Amount due",
    deadlineLabel: "Deadline", consequences: "What happens if you do nothing?", stepsLabel: "Your steps, in order",
    germanTerms: "Hard German words in the letter",
    redactTitle: "Hide sensitive data before sharing",
    redactSub: "Paste any text and the app instantly detects (on your device, nothing sent to a server) IBANs, emails, phone numbers, addresses, ID numbers, and names, and gives you a masked version safe to share or analyze.",
    redactPh: "Paste the text whose sensitive data you want to hide…",
    redactFromAnalyzer: "Use the analyzer text",
    redactFound: "{n} sensitive items hidden",
    redactTypes: { iban: "IBAN", email: "Email", phone: "Phone", address: "Address", id: "ID/reference number", name: "Name" },
    maskedPreview: "Masked version", copyMasked: "Copy masked version", useMasked: "Analyze the masked version",
    redactNone: "No sensitive items detected yet. Paste text containing data to see masking instantly.",
    redactWarn: "Masking is automatic and can miss things: always review the masked version yourself before sharing it.",
    subsTitle: "Subscription & savings finder",
    subsSub: "Owner only: the agent scans saved vault analyses and collects your recurring costs: subscriptions, memberships, installments, insurance — with renewal dates and concrete savings steps.",
    subsBtn: "Scan the vault for subscriptions", subsBusy: "Scanning…",
    subsEmpty: "No saved analyses yet, or no recurring costs in them. This tool is owner-only; visitors can analyze without saving.",
    subsTotal: "Estimated monthly total", perYear: "per year", renewal: "Renewal/cancellation",
    savingsAction: "Savings step", sourceDoc: "From document",
    confidence: { high: "Confirmed", medium: "Likely", low: "Possible" },
    savingsIdeas: "More savings ideas",
    casesTitle: "Cases & timeline",
    casesSub: "Group the documents of one matter (dispute, contract, authority) into a case, and the app builds a chronological timeline: documents, amounts, and deadlines.",
    caseNamePh: "Case name, e.g. electricity bill dispute", createCase: "Create case",
    noCases: "No cases yet. Create your first case, then assign analyses to it from the list below.",
    timeline: "Timeline", assignCase: "Case", noCase: "No case", deleteCase: "Delete case",
    eventKinds: { document: "Document", deadline: "Deadline", amount: "Amount" },
    caseDocs: "documents", openDeadlinesLabel: "open deadlines", overdueLabel: "overdue deadlines",
    caseEmpty: "This case is empty. Assign analyses to it from the list below.",
    negTitle: "Negotiation helper",
    negSub: "From this analysis: negotiation talking points, a polite phone script, and a ready negotiation email in your country pack language — to cut the price, improve terms, or exit the contract.",
    negGoals: { reduce_price: "Reduce price", exit_contract: "Exit contract", better_terms: "Better terms" },
    negNote: "Facts that help your negotiation (optional)", negNotePh: "e.g. customer for 3 years, found an offer 20 € cheaper…",
    negBtn: "Prepare negotiation", negBusy: "Preparing…",
    talkingPoints: "Your talking points", phoneScript: "Phone script",
    negEmail: "Negotiation email", fallbackPlan: "If they refuse: fallback plan",
    copyScript: "Copy phone script", copyEmail: "Copy email",
    negNeedSave: "The negotiation helper needs an analysis saved in the owner-only Vault; visitors cannot save.",
    readAloud: "Listen to the summary", stopReading: "Stop reading",
    shareCard: "Copy summary card for family/WhatsApp", shareBtn: "Share summary",
    councilTitle: "Agent Council + Red Team",
    councilSub: "Five specialist agents put this document on trial: a financial analyst, a legal-risk lawyer, a consumer advocate, a negotiator, and a hostile Red Team arguing the other side's strongest case against you. Then the chief agent delivers the final judgment.",
    tabCouncil: "Agent Council", tabSim: "Future Simulator",
    conveneBtn: "Convene the council", convening: "Council in session… agents are debating",
    councilRoles: { financial: "Financial Analyst", legal: "Legal Risk Lawyer", consumer: "Consumer Advocate", negotiator: "Negotiator", redteam: "Red Team — against you" },
    stance: { sign: "Sign / accept", negotiate: "Negotiate first", walk_away: "Walk away / object", caution: "Be careful" },
    concern: "Concern level", evidence: "Evidence from the document", watchOutLabel: "Key warning",
    chiefTitle: "Chief Agent's Judgment",
    decision: { sign: "Sign / accept", negotiate: "Negotiate before signing", walk_away: "Do not sign — walk away" },
    chiefConfidence: "Confidence", topMoves: "Top 3 moves now", redTeamAnswer: "How to neutralize the Red Team",
    simTitle: "Future Simulator: what will this document cost you?",
    simSub: "Projected cumulative cost and risk after 1, 3, and 5 years under three scenarios: do nothing, cancel/object at the first chance, or negotiate.",
    simulateBtn: "Run the simulation", simulating: "Computing the coming years…",
    after1y: "After 1 year", after3y: "After 3 years", after5y: "After 5 years",
    assumptions: "Assumptions behind the numbers", bestScenario: "Best for you",
    maxSaving: "Maximum saving over 5 years", keyDates: "Critical dates", riskNoteLabel: "Risk",
    simNoNumbers: "Not enough figures in the document to compute this scenario honestly.",
    xrayBtn: "Clause X-Ray", xrayTitle: "Clause X-Ray", xrayLoading: "Scanning the clause…",
    plainMeaning: "What it really means", worstCase: "Realistic worst case",
    fairness: "Clause fairness", whoBenefits: { other_side: "Serves the other side", user: "Serves you", both: "Balanced for both", unclear: "Unclear" },
    fairerClause: "A fairer clause in your country pack language — ready to propose", proposalNote: "How to propose it",
    copyClause: "Copy the proposed clause",
    flagshipDisclaimer: "The council, simulation, and X-Ray are AI decision-support tools generated from your document's text and can be wrong. They are not legal or financial advice; for large amounts or high risk, consult a lawyer or an official consumer advice body in your country.",
    flagshipError: "This tool could not run right now. Please try again in a moment.",
    mission: "Understand any document, in any language, before you sign.",
    contactTitle: "Contact & legal notice (Impressum)",
    contactBody: "For any question or feedback about the project, write to our official email:",
    ownerLine: "Owner & person responsible: Malek Alsirreih — Mettmann, Germany",
    addressLabel: "Legal postal address (Impressum):",
    countryLabel: "Country pack",
    countryHint: "Tailors jurisdiction, currency, typical deadlines, and letter format.",
    countries: { de: "Germany", gulf: "Saudi Arabia / Gulf", eu: "EU (generic)", us: "USA", uk: "UK" },
    countryDesc: { de: "€ · Widerspruch, Kündigung, Einschreiben", gulf: "SAR/Gulf currencies · Arabic letters, Hijri dates", eu: "€ · 14-day withdrawal, GDPR", us: "USD · state law, certified mail", uk: "GBP · cooling-off, ombudsman" },
    countryNote: "Country packs are orientation, not legal advice: local law varies and changes. Verify important deadlines with a qualified local professional or official consumer body.",
    tourBtn: "Guided tour", tourSkip: "Skip tour", tourNext: "Next", tourBack: "Back", tourDone: "Start using it",
    tourSteps: [
      ["1 · Analyze any document", "Paste text, upload a PDF, or photograph a contract, invoice, or official letter. Choose your language and country pack first — the analysis follows both. Saving is off by default for privacy."],
      ["2 · Agent Council & Red Team", "After an analysis, five specialist agents put the document on trial — including a hostile Red Team arguing the other side. The Future Simulator shows what it may cost you over 1, 3, and 5 years."],
      ["3 · Deadlines that protect you", "For the owner, deadlines land in the Vault with days remaining and snooze; visitors download a calendar (.ics) file so their phone warns them, without saving."],
      ["4 · Letters ready to send", "Generate a formal cancellation, objection, extension, or inquiry letter in your country pack format, review the [placeholders], sign, and send with proof of posting."],
    ] as [string, string][],
    feedbackTitle: "Was this analysis helpful?",
    feedbackSub: "Rate it with no name or email. Only your stars, optional comment and language are stored — never your document text. Comments stay owner-only; publicly only the average and count are shown.",
    feedbackComment: "Optional comment", feedbackPh: "What was unclear, wrong, or missing? (optional)",
    feedbackSend: "Send feedback", feedbackSending: "Sending…", feedbackThanks: "Thank you! Your feedback was saved for the owner.",
    feedbackNeedRating: "Please choose a star rating first.", starsLabel: "Rate this analysis from 1 to 5 stars",
    feedbackInboxTitle: "Feedback inbox (owner only)", feedbackEmpty: "No feedback yet. Ratings users send after an analysis will appear here.",
    feedbackAverage: "Average rating", feedbackCountOne: "real rating", feedbackCountLabel: "real ratings", feedbackAlready: "You already rated this analysis. Thank you!",
    trustTitle: "Trust & transparency",
    trustIntro: "BismarkVault AI is a free, non-profit project by Malek Alsirreih with one global mission. This page says plainly how your data is handled — no fine print games.",
    trustDataTitle: "How your data is handled",
    trustDataBody: "Documents you analyze are processed to produce the result. Vault saving is owner-only; if the owner enables it, the analysis, letters, and deadlines are stored inside this app so the owner can return to them; the owner can delete any entry or everything anytime in the Vault. If saving is off, the document and result are not stored. Feedback stores only your rating, comment, language, and country pack — never your document text. Never paste passwords or secret numbers into any document.",
    trustVaultTitle: "Owner-only vault",
    trustVaultBody: "Saved analyses, letters, deadlines, cases, and the feedback inbox are visible only to the project owner. Other visitors can use the free analysis and tools without saving, and cannot read the owner's vault.",
    trustNoSellTitle: "No selling, no pricing, no ads",
    trustNoSellBody: "Your data is not sold, not used for advertising, and there are no prices, plans, or paywalls. The project is non-profit in this phase; if that ever changes, it will be stated here first, plainly.",
    roadmapTitle: "Open-source roadmap",
    roadmap: [
      "Now: six interface languages, country packs, guided tour, and user feedback to learn what to fix first.",
      "Next: publish the source code openly with documentation so anyone can audit how documents are handled.",
      "Then: community translations and more country packs, reviewed with local speakers.",
      "Always: free core analysis, honest disclaimers, and no claim that AI output is legal advice.",
    ],
    newAnalysis: "New analysis",
  },
  de: {
    dir: "ltr" as const,
    tagline: "Der souveräne digitale Tresor",
    freeBadge: "Kostenloses Non-Profit-Projekt",
    heroTitle: "Jedes Dokument verstehen, bevor Sie unterschreiben oder zahlen",
    heroSub: "Vertrag, Rechnung oder Behördenbrief — als Text, PDF oder Foto. Beträge, Fristen und Risiken in einfacher Sprache.",
    navAnalyze: "Analyse", navHistory: "Tresor", navAbout: "Vertrauen",
    intakeTitle: "Dokument analysieren",
    titleLabel: "Dokumenttitel (optional)", titlePh: "z. B. Mietvertrag, Stromrechnung…",
    docType: "Dokumenttyp", focus: "Analysefokus", outLang: "Ergebnissprache",
    types: { auto: "Automatisch erkennen", contract: "Vertrag", invoice: "Rechnung", letter: "Behördenbrief", other: "Sonstiges" },
    focuses: { full: "Umfassend", financial: "Finanziell", legal: "Rechtlich", actions: "Schritte & Fristen" },
    pasteLabel: "Dokumenttext einfügen", pastePh: "Fügen Sie hier den vollständigen Vertrag, die Rechnung oder den Brief ein… Je vollständiger der Text, desto genauer die Analyse.",
    charOne: "Zeichen", charOther: "Zeichen", uploadTxt: "Textdatei hochladen", uploadImg: "Dokumentbild hochladen", cameraDoc: "Blatt oder Akte fotografieren", retakePhoto: "Foto erneut aufnehmen",
    removeImg: "Bild entfernen", sample: "Fertiges Beispiel testen",
    samples: { invoice: "Rechnung mit Verzugsgebühren", contract: "Vertrag mit riskanten Klauseln", letter: "Behördenbrief mit Frist" },
    saveLabel: "Im Tresor speichern", saveHint: "Nur für den Eigentümer und standardmäßig aus. Besucher analysieren ohne Speicherung.",
    analyze: "Dokument analysieren", analyzing: "Agenten arbeiten…",
    pipeline: ["Dokument lesen und Text extrahieren", "Finanz-Agent: Beträge, Gebühren, Daten", "Rechtliches Risiko-Radar und sensible Klauseln", "Aktions-Engine: Fristen und nächste Schritte", "Zusammenfassung in einfacher Sprache"],
    tooShort: "Text zu kurz. Fügen Sie das vollständige Dokument ein oder laden Sie ein klares Bild hoch.",
    resultTitle: "Analyseergebnis", detected: "Erkannter Typ", riskScore: "Risikostufe",
    riskLevels: { low: "Niedrig", medium: "Mittel", high: "Hoch", unknown: "Unbestimmt" },
    summary: "Zusammenfassung in einfacher Sprache", keyFacts: "Extrahierte Fakten",
    factKinds: { party: "Partei", amount: "Betrag", date: "Datum", deadline: "Frist", reference: "Aktenzeichen", other: "Sonstiges" },
    finance: "Finanzzentrum", legal: "Rechtliches Risiko-Radar", actions: "Aktions-Engine",
    severity: { low: "Niedrig", medium: "Mittel", high: "Hoch" },
    priority: { now: "Jetzt", soon: "Bald", later: "Später" },
    clause: "Klauseltext", openQ: "Unklare Punkte zur Prüfung",
    noneFound: "In diesem Abschnitt wurde im vorgelegten Text nichts gefunden.",
    disclaimer: "Wichtig: Diese Analyse hilft beim Verstehen des Dokuments; sie ist keine Rechts- oder Finanzberatung. Vor Unterschrift, Zahlung oder Widerspruch qualifizierten Rat einholen, besonders bei hohem Risiko.",
    copyReport: "Bericht kopieren", downloadReport: "Bericht herunterladen", copied: "Kopiert",
    followTitle: "Agenten zu diesem Dokument fragen", followPh: "z. B. Bis wann kann ich widersprechen? Was zahle ich insgesamt?",
    ask: "Fragen", asking: "Denkt nach…", followNeedSave: "Gespeicherte Rückfragen sind nur für den Eigentümer; der Dokumentenassistent funktioniert für Besucher ohne Speicherung.",
    historyTitle: "Dokumententresor", searchPh: "Analysen durchsuchen…",
    emptyHistory: "Der Eigentümer-Tresor ist leer. Speichern ist nur für den Eigentümer; Besucher analysieren ohne Speicherung.",
    risks: "Risiken", steps: "Schritte", del: "Löschen", clearAll: "Gesamten Verlauf löschen",
    confirmDel: "Sicher?", yes: "Ja, löschen", cancel: "Abbrechen",
    openAnalysis: "Analyse öffnen", imageDoc: "Fotografiertes Dokument", textDoc: "Text",
    statsAnalyses: "gespeicherte Analysen", statsHigh: "hohes Risiko", statsActions: "vorgeschlagene Schritte",
    aboutTitle: "Über BismarkVault AI",
    aboutBody: "Ein kostenloses Non-Profit-Projekt in der ersten Phase — Idee, Design und Eigentum: Malek Alsirreih. Ziel: Menschen verstehen jeden Vertrag, jede Rechnung und jeden Behördenbrief, bevor sie unterschreiben oder zahlen — ohne Bezahlschranke. Keine Preise, keine Pakete, kein Verkauf — nur ein Hilfswerkzeug.",
    howTitle: "Wie arbeitet der Agent?",
    how: [
      ["Lese-Agent", "Liest eingefügten Text oder ein Dokumentfoto und extrahiert Parteien, Beträge, Daten und Aktenzeichen."],
      ["Finanz-Agent", "Sammelt Beträge, Gebühren, Zinsen und Zahlungsbedingungen und berechnet die tatsächlichen Kosten."],
      ["Risiko-Radar", "Markiert sensible Klauseln: Strafen, automatische Verlängerung, Kündigung, Haftung, einseitige Bedingungen — mit Zitat."],
      ["Aktions-Engine", "Macht aus dem Ergebnis priorisierte Schritte mit Fristen, plus Rückfragen aus dem Dokument selbst."],
      ["Werkzeuge abseits der Routine", "Betrugs- & Phishing-Detektor, Vergleich alt gegen neu, Behördenbriefe in einfacher Sprache mit Dringlichkeit, Schwärzen sensibler Daten auf dem Gerät, Abo- & Sparfinder, Verhandlungshelfer und Fälle mit Zeitstrahl."],
      ["Anhören & teilen", "Vorlesen der Zusammenfassung und eine kopierfertige Zusammenfassung für Familie oder WhatsApp."],
    ] as [string, string][],
    privacyTitle: "Datenschutz und Ihre Daten",
    privacyBody: "Der Tresor ist nur für den Eigentümer; Besucher können nichts speichern oder zu einer gespeicherten Analyse zurückkehren. Gespeicherte Analysen, Briefe und Fristen liegen nur in dieser App, damit der Eigentümer darauf zurückgreifen kann; der Eigentümer kann einzelne Analysen löschen oder den ganzen Verlauf jederzeit im Tresor. Bei ausgeschalteter Speicherung wird weder Dokument noch Ergebnis gespeichert. Niemals Passwörter oder Geheimnummern einfügen.",
    legalTitle: "Projektangaben & Haftung",
    legalBody: "BismarkVault AI — Idee, Design und Eigentum: Malek Alsirreih. Non-Profit-Projekt in früher Phase. Ergebnisse sind KI-generiert und können fehlerhaft sein; immer mit dem Original abgleichen. Keine Rechtsberatung und kein Ersatz für Anwalt oder Steuerberater.",
    errorGeneric: "Bei der Analyse ist ein Fehler aufgetreten. Text prüfen und erneut versuchen.",
    uploadPdf: "PDF-Datei hochladen", pdfReading: "PDF wird gelesen…",
    pdfLoaded: "PDF gelesen ({pages} Seiten). Prüfen Sie den extrahierten Text unten und analysieren Sie dann.",
    pdfNoText: "Diese PDF enthält keinen lesbaren Text, vermutlich ein Scan. Fotografieren Sie die Seiten stattdessen als Bild.",
    pdfDoc: "PDF-Datei",
    deadlinesTitle: "Fristen-Erinnerungen",
    deadlinesSub: "In Ihren gespeicherten Analysen erkannte Fristen, die nächste zuerst. Laden Sie für jede Frist eine Kalenderdatei (.ics) herunter, damit Ihr Handy Sie rechtzeitig erinnert.",
    noDeadlines: "Noch keine Fristen. Analysieren Sie ein Dokument mit Frist; sie erscheint hier automatisch. Oder fügen Sie unten manuell eine hinzu.",
    dueToday: "Heute!", dueTomorrow: "Morgen", dueInDays: "in {n} Tagen", overdueDays: "{n} Tage überfällig",
    markDone: "Erledigt", reopen: "Wieder öffnen", snooze7: "7 Tage verschieben", snoozedUntil: "Verschoben bis {date}",
    icsBtn: "Kalender .ics", addDeadlineTitle: "Frist manuell hinzufügen",
    deadlineTitlePh: "Fristtitel, z. B. letzter Tag für Widerspruch", addBtn: "Frist hinzufügen",
    resultDeadlines: "Im Dokument erkannte Fristen",
    savedToReminders: "Diese Fristen wurden in den Fristen-Erinnerungen im Tresor gespeichert.",
    notSavedReminders: "Tresor-Erinnerungen sind nur für den Eigentümer. Laden Sie als Besucher die Kalenderdatei (.ics) herunter, damit Ihr Handy Sie erinnert.",
    letterTitle: "Generator für deutsche Briefe",
    letterSub: "Ein formeller deutscher Brief aus dieser Analyse: Kündigung, Widerspruch, Fristverlängerung oder Anfrage. Tragen Sie Ihre Daten ein oder lassen Sie sie leer und ergänzen Sie die [Platzhalter in Klammern] vor dem Versand selbst.",
    letterKinds: { kuendigung: "Kündigung", widerspruch: "Widerspruch", fristverlaengerung: "Fristverlängerung", anfrage: "Anfrage", verhandlung: "Verhandlung" },
    senderName: "Ihr vollständiger Name", senderAddress: "Ihre Adresse (Straße, PLZ, Ort)",
    recipientName: "Empfängername (optional)", recipientAddress: "Empfängeradresse (optional)",
    letterNote: "Ihr Grund oder Hinweis (optional)", letterNotePh: "z. B. Ich kündige, weil ich in eine andere Stadt gezogen bin…",
    generateLetterBtn: "Deutschen Brief erstellen", generatingLetter: "Wird formuliert…",
    letterReview: "Prüfen Sie den Brief sorgfältig, ergänzen Sie alles in [Klammern] und unterschreiben Sie vor dem Versand. Dies ist Formulierungshilfe, keine Rechtsberatung. Bei wichtigen Fristen per Einschreiben senden und Kopie sowie Beleg aufbewahren.",
    copyLetter: "Brief kopieren", downloadLetter: "Brief herunterladen",
    letterExplanation: "Was sagt der Brief?", letterChecklist: "Checkliste vor dem Versand",
    savedLetters: "Gespeicherte Briefe zu diesem Dokument",
    letterNeedSave: "Der Briefgenerator braucht eine im Eigentümer-Tresor gespeicherte Analyse; Besucher können nicht speichern.",
    vaultPrivate: "Der Tresor ist nur für den Projekteigentümer. Analyse und kostenlose Werkzeuge können Sie ohne Speicherung nutzen.",
    navTools: "Werkzeuge",
    toolsTitle: "Werkzeuge abseits der Routine",
    toolsSub: "Mehr als ein Dokumenten-Analysator: Betrugsdetektor, Vertragsvergleich, Erklärung von Behördenbriefen in einfacher Sprache, Schwärzen sensibler Daten und ein Abo- & Sparfinder — alles kostenlos.",
    scamTitle: "Betrugs- & Phishing-Detektor",
    scamSub: "Fügen Sie eine verdächtige Nachricht, Rechnung oder einen Brief ein (SMS, WhatsApp, E-Mail, seltsame Rechnung); der Agent bewertet die Betrugssignale und sagt, was zu tun ist — und was niemals.",
    scamPh: "Fügen Sie hier die vollständige verdächtige Nachricht ein, inkl. Absender und Links, wie erhalten…",
    scamBtn: "Auf Betrug prüfen", scamBusy: "Wird geprüft…", scamSample: "Beispiel-Betrugsnachricht testen",
    scamVerdicts: { likely_scam: "Wahrscheinlich Betrug", suspicious: "Verdächtig — Vorsicht", likely_legit: "Wahrscheinlich echt", unclear: "Unklar — selbst prüfen" },
    scamScore: "Betrugswahrscheinlichkeit", scamSignals: "Warnsignale", scamLegit: "Was echt wirkt",
    doNow: "Jetzt tun", doNot: "Niemals tun", verifySteps: "Sicher prüfen",
    scamDisclaimer: "Dies ist eine Risikoeinschätzung, kein Beweis. Zahlen Sie nie und klicken Sie nie auf Links aus Nachrichten, bevor Sie selbst über den offiziellen Kanal geprüft haben.",
    compareTitle: "Zwei Dokumente vergleichen: alt × neu",
    compareSub: "Alter Vertrag gegen neuen? Geänderte Bedingungen? Fügen Sie beide Texte ein; der Agent hebt jede Änderung hervor, besonders die zu Ihrem Nachteil.",
    oldDoc: "Altes Dokument", newDoc: "Neues Dokument",
    oldPh: "Text des alten Vertrags/Dokuments einfügen…", newPh: "Text des neuen Vertrags/Dokuments einfügen…",
    compareBtn: "Dokumente vergleichen", compareBusy: "Wird verglichen…", compareSample: "Beispiel-Vertragspaar testen",
    compareVerdicts: { better: "Neu ist besser für Sie", worse: "Neu ist schlechter für Sie", mixed: "Gemischt: Gewinne und Verluste", unclear: "Unklar" },
    changes: "Änderungen", before: "Vorher", after: "Nachher",
    impact: { worse: "Zu Ihrem Nachteil", better: "Zu Ihrem Vorteil", neutral: "Neutral", unclear: "Unklar" },
    watchOut: "Vor dem Akzeptieren beachten", recommendation: "Empfehlung",
    explainTitle: "Diesen Behördenbrief einfach erklären",
    explainSub: "Ein verwirrender Behördenbrief? Fügen Sie ihn ein; der Agent erklärt ihn in sehr einfacher Sprache mit Dringlichkeit: jetzt handeln, diese Woche, oder nur abheften.",
    explainPh: "Fügen Sie hier den vollständigen Behördenbrief ein…",
    explainBtn: "Einfach erklären", explainBusy: "Wird erklärt…", explainSample: "Beispiel-Behördenbrief testen",
    triage: { act_now: "Jetzt handeln", this_week: "Diese Woche", file_only: "Nur abheften" },
    whoFrom: "Wer hat ihn geschickt?", whatTheyWant: "Was wollen sie von Ihnen?", amountDue: "Fälliger Betrag",
    deadlineLabel: "Frist", consequences: "Was passiert, wenn Sie nichts tun?", stepsLabel: "Ihre Schritte der Reihe nach",
    germanTerms: "Schwierige deutsche Wörter im Brief",
    redactTitle: "Sensible Daten vor dem Teilen schwärzen",
    redactSub: "Fügen Sie einen Text ein; die App erkennt sofort (auf Ihrem Gerät, nichts wird an einen Server gesendet) IBANs, E-Mails, Telefonnummern, Adressen, Ausweisnummern und Namen und liefert eine geschwärzte Version zum Teilen oder Analysieren.",
    redactPh: "Text einfügen, dessen sensible Daten geschwärzt werden sollen…",
    redactFromAnalyzer: "Text aus der Analyse verwenden",
    redactFound: "{n} sensible Angaben geschwärzt",
    redactTypes: { iban: "IBAN", email: "E-Mail", phone: "Telefon", address: "Adresse", id: "Ausweis-/Aktennummer", name: "Name" },
    maskedPreview: "Geschwärzte Version", copyMasked: "Geschwärzte Version kopieren", useMasked: "Geschwärzte Version analysieren",
    redactNone: "Noch keine sensiblen Angaben erkannt. Fügen Sie Text mit Daten ein, um das Schwärzen sofort zu sehen.",
    redactWarn: "Das Schwärzen ist automatisch und kann etwas übersehen: Prüfen Sie die geschwärzte Version vor dem Teilen immer selbst.",
    subsTitle: "Abo- & Sparfinder",
    subsSub: "Nur Eigentümer: Der Agent durchsucht gespeicherte Analysen im Tresor und sammelt Ihre laufenden Kosten: Abos, Mitgliedschaften, Raten, Versicherungen — mit Verlängerungsdaten und konkreten Sparschritten.",
    subsBtn: "Tresor nach Abos durchsuchen", subsBusy: "Wird durchsucht…",
    subsEmpty: "Noch keine gespeicherten Analysen oder keine laufenden Kosten darin. Dieses Werkzeug ist nur für den Eigentümer; Besucher analysieren ohne Speicherung.",
    subsTotal: "Geschätzte Monatssumme", perYear: "pro Jahr", renewal: "Verlängerung/Kündigung",
    savingsAction: "Sparschritt", sourceDoc: "Aus Dokument",
    confidence: { high: "Bestätigt", medium: "Wahrscheinlich", low: "Möglich" },
    savingsIdeas: "Weitere Sparideen",
    casesTitle: "Fälle & Zeitstrahl",
    casesSub: "Gruppieren Sie die Dokumente einer Angelegenheit (Streit, Vertrag, Behörde) zu einem Fall; die App baut einen chronologischen Zeitstrahl: Dokumente, Beträge und Fristen.",
    caseNamePh: "Fallname, z. B. Streit um Stromrechnung", createCase: "Fall erstellen",
    noCases: "Noch keine Fälle. Erstellen Sie Ihren ersten Fall und ordnen Sie ihm unten Analysen zu.",
    timeline: "Zeitstrahl", assignCase: "Fall", noCase: "Kein Fall", deleteCase: "Fall löschen",
    eventKinds: { document: "Dokument", deadline: "Frist", amount: "Betrag" },
    caseDocs: "Dokumente", openDeadlinesLabel: "offene Fristen", overdueLabel: "überfällige Fristen",
    caseEmpty: "Dieser Fall ist leer. Ordnen Sie ihm unten Analysen zu.",
    negTitle: "Verhandlungshelfer",
    negSub: "Aus dieser Analyse: Verhandlungsargumente, ein höfliches deutsches Telefonskript und eine fertige deutsche Verhandlungs-E-Mail — um den Preis zu senken, Bedingungen zu verbessern oder aus dem Vertrag auszusteigen.",
    negGoals: { reduce_price: "Preis senken", exit_contract: "Vertrag verlassen", better_terms: "Bessere Bedingungen" },
    negNote: "Fakten, die Ihrer Verhandlung helfen (optional)", negNotePh: "z. B. Kunde seit 3 Jahren, Angebot 20 € günstiger gefunden…",
    negBtn: "Verhandlung vorbereiten", negBusy: "Wird vorbereitet…",
    talkingPoints: "Ihre Argumente", phoneScript: "Deutsches Telefonskript",
    negEmail: "Deutsche Verhandlungs-E-Mail", fallbackPlan: "Bei Ablehnung: Plan B",
    copyScript: "Telefonskript kopieren", copyEmail: "E-Mail kopieren",
    negNeedSave: "Der Verhandlungshelfer braucht eine im Eigentümer-Tresor gespeicherte Analyse; Besucher können nicht speichern.",
    readAloud: "Zusammenfassung anhören", stopReading: "Vorlesen stoppen",
    shareCard: "Zusammenfassung für Familie/WhatsApp kopieren", shareBtn: "Zusammenfassung teilen",
    councilTitle: "Agentenrat + Red Team",
    councilSub: "Fünf spezialisierte Agenten stellen dieses Dokument vor Gericht: Finanzanalyst, Risikoanwalt, Verbraucherschützer, Verhandler und ein feindliches Red Team, das die stärksten Argumente der Gegenseite gegen Sie vertritt. Danach fällt der Chefagent das endgültige Urteil.",
    tabCouncil: "Agentenrat", tabSim: "Zukunftssimulation",
    conveneBtn: "Rat einberufen", convening: "Rat tagt… die Agenten debattieren",
    councilRoles: { financial: "Finanzanalyst", legal: "Risikoanwalt", consumer: "Verbraucherschützer", negotiator: "Verhandler", redteam: "Red Team — gegen Sie" },
    stance: { sign: "Unterschreiben / annehmen", negotiate: "Erst verhandeln", walk_away: "Ablehnen / widersprechen", caution: "Vorsicht" },
    concern: "Besorgnisstufe", evidence: "Belege aus dem Dokument", watchOutLabel: "Wichtigste Warnung",
    chiefTitle: "Urteil des Chefagenten",
    decision: { sign: "Unterschreiben / annehmen", negotiate: "Vor Unterschrift verhandeln", walk_away: "Nicht unterschreiben — ablehnen" },
    chiefConfidence: "Sicherheit", topMoves: "Die 3 wichtigsten Schritte jetzt", redTeamAnswer: "So entkräften Sie das Red Team",
    simTitle: "Zukunftssimulation: Was kostet Sie dieses Dokument?",
    simSub: "Prognostizierte Gesamtkosten und Risiken nach 1, 3 und 5 Jahren in drei Szenarien: nichts tun, bei erster Gelegenheit kündigen/widersprechen oder verhandeln.",
    simulateBtn: "Simulation starten", simulating: "Die kommenden Jahre werden berechnet…",
    after1y: "Nach 1 Jahr", after3y: "Nach 3 Jahren", after5y: "Nach 5 Jahren",
    assumptions: "Annahmen hinter den Zahlen", bestScenario: "Am besten für Sie",
    maxSaving: "Maximale Ersparnis in 5 Jahren", keyDates: "Entscheidende Termine", riskNoteLabel: "Risiko",
    simNoNumbers: "Nicht genug Zahlen im Dokument, um dieses Szenario ehrlich zu berechnen.",
    xrayBtn: "Klausel-Röntgen", xrayTitle: "Klausel-Röntgen", xrayLoading: "Klausel wird durchleuchtet…",
    plainMeaning: "Was es wirklich bedeutet", worstCase: "Realistischer Ernstfall",
    fairness: "Fairness der Klausel", whoBenefits: { other_side: "Dient der Gegenseite", user: "Dient Ihnen", both: "Für beide ausgewogen", unclear: "Unklar" },
    fairerClause: "Eine fairere Klausel auf Deutsch — bereit zum Vorschlagen", proposalNote: "So schlagen Sie sie vor",
    copyClause: "Deutsche Klausel kopieren",
    flagshipDisclaimer: "Rat, Simulation und Röntgen sind KI-Entscheidungshilfen aus dem Text Ihres Dokuments und können irren. Keine Rechts- oder Finanzberatung; bei großen Beträgen oder hohem Risiko Anwalt oder Verbraucherzentrale konsultieren.",
    flagshipError: "Dieses Werkzeug konnte gerade nicht laufen. Bitte gleich erneut versuchen.",
    mission: "Jedes Dokument verstehen, in jeder Sprache, bevor Sie unterschreiben.",
    contactTitle: "Kontakt & Impressum",
    contactBody: "Für Fragen oder Rückmeldungen zum Projekt schreiben Sie an unsere offizielle E-Mail:",
    ownerLine: "Inhaber & Verantwortlicher: Malek Alsirreih — Mettmann, Deutschland",
    addressLabel: "Postanschrift (Impressum):",
    countryLabel: "Länderpaket",
    countryHint: "Passt Rechtsraum, Währung, typische Fristen und Briefformat an.",
    countries: { de: "Deutschland", gulf: "Saudi-Arabien / Golf", eu: "EU (allgemein)", us: "USA", uk: "Großbritannien" },
    countryDesc: { de: "€ · Widerspruch, Kündigung, Einschreiben", gulf: "SAR/Golfwährungen · arabische Briefe, Hidschri-Daten", eu: "€ · 14 Tage Widerruf, DSGVO", us: "USD · Bundesstaatsrecht, Certified Mail", uk: "GBP · Widerrufsfrist, Ombudsstelle" },
    countryNote: "Länderpakete sind Orientierung, keine Rechtsberatung: Lokales Recht unterscheidet sich und ändert sich. Wichtige Fristen bei qualifizierten Fachleuten oder offiziellen Verbraucher Stellen prüfen.",
    tourBtn: "Geführte Tour", tourSkip: "Tour überspringen", tourNext: "Weiter", tourBack: "Zurück", tourDone: "Loslegen",
    tourSteps: [
      ["1 · Jedes Dokument analysieren", "Text einfügen, PDF hochladen oder Vertrag, Rechnung oder Behördenbrief fotografieren. Zuerst Sprache und Länderpaket wählen — die Analyse folgt beiden. Speicherung ist aus Datenschutzgründen standardmäßig aus."],
      ["2 · Agentenrat & Red Team", "Nach der Analyse stellen fünf spezialisierte Agenten das Dokument vor Gericht — darunter ein feindliches Red Team für die Gegenseite. Die Zukunftssimulation zeigt die Kosten nach 1, 3 und 5 Jahren."],
      ["3 · Fristen, die Sie schützen", "Für den Eigentümer landen Fristen im Tresor mit Resttagen und Verschieben; Besucher laden eine Kalenderdatei (.ics) herunter, damit ihr Handy sie ohne Speicherung warnt."],
      ["4 · Briefe, bereit zum Versand", "Formelle Kündigung, Widerspruch, Fristverlängerung oder Anfrage im Format Ihres Länderpakets erstellen, [Platzhalter] prüfen, unterschreiben und mit Versandnachweis senden."],
    ] as [string, string][],
    feedbackTitle: "War diese Analyse hilfreich?",
    feedbackSub: "Bewerten Sie ohne Name oder E-Mail. Gespeichert werden nur Sterne, optionaler Kommentar und Sprache — nie Ihr Dokumenttext. Kommentare bleiben nur für den Eigentümer; öffentlich erscheinen nur Durchschnitt und Anzahl.",
    feedbackComment: "Optionaler Kommentar", feedbackPh: "Was war unklar, falsch oder fehlte? (optional)",
    feedbackSend: "Feedback senden", feedbackSending: "Wird gesendet…", feedbackThanks: "Danke! Ihr Feedback wurde für den Eigentümer gespeichert.",
    feedbackNeedRating: "Bitte zuerst Sterne wählen.", starsLabel: "Diese Analyse mit 1 bis 5 Sternen bewerten",
    feedbackInboxTitle: "Feedback-Postfach (nur Eigentümer)", feedbackEmpty: "Noch kein Feedback. Bewertungen nach einer Analyse erscheinen hier.",
    feedbackAverage: "Durchschnittsbewertung", feedbackCountOne: "echte Bewertung", feedbackCountLabel: "echte Bewertungen", feedbackAlready: "Sie haben diese Analyse bereits bewertet. Danke!",
    trustTitle: "Vertrauen & Transparenz",
    trustIntro: "BismarkVault AI ist ein kostenloses Non-Profit-Projekt von Malek Alsirreih mit einer globalen Mission. Diese Seite sagt klar, wie Ihre Daten behandelt werden — ohne Kleingedrucktes-Spiele.",
    trustDataTitle: "Wie Ihre Daten behandelt werden",
    trustDataBody: "Analysierte Dokumente werden verarbeitet, um das Ergebnis zu erzeugen. Speichern im Tresor ist nur für den Eigentümer; bei aktivierter Speicherung liegen Analysen, Briefe und Fristen in dieser App, damit der Eigentümer darauf zurückgreifen und Einträge löschen kann oder alles jederzeit im Tresor. Bei deaktivierter Speicherung werden weder Dokument noch Ergebnis gespeichert. Feedback speichert nur Bewertung, Kommentar, Sprache und Länderpaket — niemals Ihren Dokumenttext. Niemals Passwörter oder Geheimnummern einfügen.",
    trustVaultTitle: "Tresor nur für den Eigentümer",
    trustVaultBody: "Gespeicherte Analysen, Briefe, Fristen, Fälle und das Feedback-Postfach sieht nur der Projekteigentümer. Andere Besucher können Analyse und Werkzeuge kostenlos ohne Speicherung nutzen und den Tresor nicht lesen.",
    trustNoSellTitle: "Kein Verkauf, keine Preise, keine Werbung",
    trustNoSellBody: "Ihre Daten werden nicht verkauft und nicht für Werbung genutzt; es gibt keine Preise, Pakete oder Bezahlschranken. Das Projekt ist in dieser Phase Non-Profit; falls sich das je ändert, steht es hier zuerst, klar und deutlich.",
    roadmapTitle: "Open-Source-Fahrplan",
    roadmap: [
      "Jetzt: sechs Oberflächensprachen, Länderpakete, geführte Tour und Nutzer-Feedback, um zu lernen, was zuerst zu verbessern ist.",
      "Als Nächstes: Quellcode offen mit Dokumentation veröffentlichen, damit jede Person prüfen kann, wie Dokumente behandelt werden.",
      "Dann: Community-Übersetzungen und mehr Länderpakete, geprüft mit lokalen Sprecherinnen und Sprechern.",
      "Immer: kostenlose Kernanalyse, ehrliche Hinweise und kein Anspruch, dass KI-Ergebnisse Rechtsberatung sind.",
    ],
    newAnalysis: "Neue Analyse",
  },
  es: {
    dir: "ltr" as const,
    tagline: "La bóveda digital soberana",
    freeBadge: "Proyecto gratuito sin fines de lucro",
    heroTitle: "Entiende cualquier documento antes de firmar o pagar",
    heroSub: "Un contrato, una factura o una carta oficial, en texto, PDF o foto. Importes, plazos y riesgos en lenguaje sencillo.",
    navAnalyze: "Analizar",
    navHistory: "Bóveda",
    navAbout: "Confianza",
    intakeTitle: "Analiza tu documento",
    titleLabel: "Título del documento (opcional)",
    titlePh: "p. ej., contrato de alquiler, factura de electricidad…",
    docType: "Tipo de documento",
    focus: "Enfoque del análisis",
    outLang: "Idioma del resultado",
    types: {
      auto: "Detección automática",
      contract: "Contrato",
      invoice: "Factura",
      letter: "Carta oficial",
      other: "Otro",
    },
    focuses: {
      full: "Completo",
      financial: "Financiero",
      legal: "Legal",
      actions: "Acciones y plazos",
    },
    pasteLabel: "Pega el texto del documento",
    pastePh: "Pega aquí el contrato, la factura o la carta completa… Cuanto más completo sea el texto, más preciso será el análisis.",
    charOne: "carácter", charOther: "caracteres",
    uploadTxt: "Subir archivo de texto",
    uploadImg: "Subir imagen del documento", cameraDoc: "Fotografiar una hoja o archivo", retakePhoto: "Repetir foto",
    removeImg: "Eliminar imagen",
    sample: "Prueba un ejemplo listo para usar",
    samples: {
      invoice: "Factura con recargos por demora",
      contract: "Contrato con cláusulas de riesgo",
      letter: "Carta oficial con plazo",
    },
    saveLabel: "Guardar en la bóveda",
    saveHint: "Solo para el propietario y desactivado por defecto. Los visitantes analizan sin guardar.",
    analyze: "Analizar documento",
    analyzing: "Agentes trabajando…",
    pipeline: [
      "Leyendo el documento y extrayendo el texto",
      "Agente financiero: importes, cargos y fechas",
      "Radar de riesgos legales y cláusulas sensibles",
      "Motor de acciones: plazos y próximos pasos",
      "Redactando el resumen en lenguaje sencillo",
    ],
    tooShort: "Texto demasiado corto. Pega el documento completo o sube una imagen clara de él.",
    resultTitle: "Resultado del análisis",
    detected: "Tipo detectado",
    riskScore: "Nivel de riesgo",
    riskLevels: {
      low: "Bajo",
      medium: "Medio",
      high: "Alto",
      unknown: "Sin determinar",
    },
    summary: "Resumen en lenguaje sencillo",
    keyFacts: "Datos extraídos",
    factKinds: {
      party: "Parte",
      amount: "Importe",
      date: "Fecha",
      deadline: "Plazo",
      reference: "Referencia",
      other: "Otro",
    },
    finance: "Centro financiero",
    legal: "Radar de riesgos legales",
    actions: "Motor de acciones",
    severity: {
      low: "Bajo",
      medium: "Medio",
      high: "Alto",
    },
    priority: {
      now: "Ahora",
      soon: "Pronto",
      later: "Más tarde",
    },
    clause: "Texto de la cláusula",
    openQ: "Puntos poco claros por verificar",
    noneFound: "No se encontró nada en esta sección en el texto proporcionado.",
    disclaimer: "Importante: este análisis te ayuda a entender el documento; no es asesoramiento legal ni financiero. Antes de firmar, pagar o presentar una objeción, consulta a un profesional cualificado, especialmente si el riesgo es alto.",
    copyReport: "Copiar informe",
    downloadReport: "Descargar informe",
    copied: "Copiado",
    followTitle: "Pregunta al agente sobre este documento",
    followPh: "p. ej. ¿Cuál es el plazo para objetar? ¿Cuánto pago en total?",
    ask: "Preguntar",
    asking: "Pensando…",
    followNeedSave: "Los seguimientos guardados son solo para el propietario; el asistente del documento actual funciona para visitantes sin guardar.",
    historyTitle: "Bóveda de documentos",
    searchPh: "Busca tus análisis…",
    emptyHistory: "La bóveda del propietario está vacía. Guardar es solo para el propietario; los visitantes analizan sin guardar.",
    risks: "riesgos",
    steps: "pasos",
    del: "Eliminar",
    clearAll: "Eliminar todo el historial",
    confirmDel: "¿Estás seguro?",
    yes: "Sí, eliminar",
    cancel: "Cancelar",
    openAnalysis: "Abrir análisis",
    imageDoc: "Documento fotografiado",
    textDoc: "Texto",
    statsAnalyses: "análisis guardados",
    statsHigh: "riesgo alto",
    statsActions: "acciones sugeridas",
    aboutTitle: "Acerca de BismarkVault AI",
    aboutBody: "Un proyecto gratuito y sin fines de lucro en su primera fase, concebido, diseñado y propiedad de Malek Alsirreih. El objetivo: que las personas comunes entiendan cualquier contrato, factura o carta oficial antes de firmar o pagar, sin muros de pago. Sin precios, sin planes, sin ventas — solo una herramienta de ayuda.",
    howTitle: "¿Cómo funciona el agente?",
    how: [
      [
        "Agente de lectura",
        "Lee el texto pegado o la foto de un documento y extrae las partes, los importes, las fechas y los números de referencia.",
      ],
      [
        "Agente financiero",
        "Recopila importes, comisiones, intereses y condiciones de pago, y calcula cuánto podría costarte realmente.",
      ],
      [
        "Radar de riesgos",
        "Señala cláusulas sensibles: penalizaciones, renovación automática, rescisión, responsabilidad, condiciones unilaterales — citando la cláusula.",
      ],
      [
        "Motor de acciones",
        "Convierte el resultado en pasos priorizados con plazos, además de preguntas de seguimiento respondidas a partir del propio documento.",
      ],
      [
        "Herramientas fuera de lo común",
        "Detector de estafas y phishing, comparación de contratos antiguos y nuevos, explicación en lenguaje sencillo de cartas en alemán con clasificación por urgencia, ocultación de datos sensibles en el dispositivo, buscador de suscripciones y ahorros, asistente de negociación y casos con líneas de tiempo.",
      ],
      [
        "Escuchar y compartir",
        "Lectura en voz alta del resumen y una tarjeta de resumen lista para copiar para tu familia o WhatsApp.",
      ],
    ] as [string, string][],
    privacyTitle: "Privacidad y tus datos",
    privacyBody: "La bóveda es solo para el propietario; los visitantes no pueden guardar ni volver a un análisis guardado. Los análisis, las cartas y las fechas límite guardados se almacenan solo dentro de esta app para que el propietario pueda volver a consultarlos; el propietario puede eliminar cualquier análisis o todo el historial en cualquier momento desde la bóveda. Con el guardado desactivado, no se almacena ni el documento ni el resultado. Nunca pegues contraseñas ni números secretos en un documento que analices.",
    legalTitle: "Detalles del proyecto y responsabilidad",
    legalBody: "BismarkVault AI — idea, diseño y propiedad: Malek Alsirreih. Proyecto sin fines de lucro en una fase inicial. Los resultados los genera la IA y pueden ser incorrectos; compruébalos siempre con el documento original. No es asesoramiento legal (keine Rechtsberatung) ni sustituye a un abogado o asesor fiscal.",
    errorGeneric: "Algo salió mal durante el análisis. Revisa el texto e inténtalo de nuevo.",
    uploadPdf: "Subir un archivo PDF",
    pdfReading: "Leyendo el PDF…",
    pdfLoaded: "PDF leído ({pages} páginas). Revisa el texto extraído a continuación y luego analízalo.",
    pdfNoText: "Este PDF no contiene texto legible, probablemente es un escaneo. En su lugar, fotografía sus páginas como imagen.",
    pdfDoc: "Archivo PDF",
    deadlinesTitle: "Recordatorios de fechas límite",
    deadlinesSub: "Fechas límite detectadas en tus análisis guardados, primero las más próximas. Descarga un archivo de calendario (.ics) para cualquier fecha límite para que tu teléfono te recuerde a tiempo.",
    noDeadlines: "Aún no hay fechas límite. Analiza un documento con una fecha límite y aparecerá aquí automáticamente, o agrega una manualmente a continuación.",
    dueToday: "¡Hoy!",
    dueTomorrow: "Mañana",
    dueInDays: "en {n} días",
    overdueDays: "{n} días de retraso",
    markDone: "Marcar como hecho",
    reopen: "Reabrir",
    snooze7: "Posponer 7 días",
    snoozedUntil: "Pospuesto hasta {date}",
    icsBtn: "Calendario .ics",
    addDeadlineTitle: "Agregar una fecha límite manualmente",
    deadlineTitlePh: "Título de la fecha límite, p. ej., último día para presentar una objeción",
    addBtn: "Agregar fecha límite",
    resultDeadlines: "Fechas límite detectadas en el documento",
    savedToReminders: "Estas fechas límite se guardaron en los recordatorios de fechas límite de la bóveda.",
    notSavedReminders: "Los recordatorios de la bóveda son solo para el propietario. Como visitante, descarga el archivo de calendario (.ics) para que tu teléfono te recuerde.",
    letterTitle: "Generador de cartas formales",
    letterSub: "Una carta formal basada en este análisis, en el idioma y el formato del paquete de país que elegiste: cancelación de contrato, objeción, ampliación de plazo o consulta. Completa tus datos o déjalos en blanco y completa por tu cuenta los [marcadores entre corchetes] antes de enviarla.",
    letterKinds: {
      kuendigung: "Cancelación",
      widerspruch: "Objeción formal",
      fristverlaengerung: "Ampliación de plazo",
      anfrage: "Consulta",
      verhandlung: "Negociación",
    },
    senderName: "Tu nombre completo",
    senderAddress: "Tu dirección (calle, código postal, ciudad)",
    recipientName: "Nombre del destinatario (opcional)",
    recipientAddress: "Dirección del destinatario (opcional)",
    letterNote: "Tu motivo o nota (opcional)",
    letterNotePh: "p. ej., cancelo porque me mudé a otra ciudad…",
    generateLetterBtn: "Generar la carta formal",
    generatingLetter: "Redactando…",
    letterReview: "Revisa la carta con atención, completa todo lo que está entre [corchetes] y fírmala antes de enviarla. Esto es una ayuda para redactar, no asesoramiento legal. Para fechas límite importantes, usa el método de tu país para acreditar el envío (correo registrado/certificado o equivalente) y guarda una copia y el recibo.",
    copyLetter: "Copiar carta",
    downloadLetter: "Descargar carta",
    letterExplanation: "¿Qué dice la carta?",
    letterChecklist: "Lista de comprobación antes de enviar",
    savedLetters: "Cartas guardadas para este documento",
    letterNeedSave: "El generador de cartas necesita un análisis guardado en la bóveda del propietario; los visitantes no pueden guardar.",
    vaultPrivate: "La bóveda es privada y está reservada al propietario del proyecto. Puedes usar el análisis y las herramientas gratuitas sin guardar.",
    navTools: "Herramientas",
    toolsTitle: "Herramientas fuera de lo común",
    toolsSub: "Más que un analizador de documentos: un detector de estafas, comparación de contratos, una herramienta que explica cartas en alemán en lenguaje sencillo, ocultación de datos sensibles y un buscador de suscripciones y ahorros — todo gratis.",
    scamTitle: "Detector de estafas y phishing",
    scamSub: "Pega un mensaje, factura o carta sospechosos (SMS, WhatsApp, correo electrónico, una factura extraña) y el agente puntúa las señales de fraude y te dice qué hacer — y qué no debes hacer nunca.",
    scamPh: "Pega aquí el mensaje sospechoso completo, incluyendo el nombre del remitente y los enlaces exactamente como lo recibiste…",
    scamBtn: "Comprobar si es una estafa",
    scamBusy: "Comprobando…",
    scamSample: "Prueba un mensaje de estafa de ejemplo",
    scamVerdicts: {
      likely_scam: "Probablemente una estafa",
      suspicious: "Sospechoso — ten cuidado",
      likely_legit: "Probablemente legítimo",
      unclear: "No está claro — verifícalo por tu cuenta",
    },
    scamScore: "Probabilidad de estafa",
    scamSignals: "Señales de alerta",
    scamLegit: "Lo que parece legítimo",
    doNow: "Qué hacer ahora",
    doNot: "Qué no hacer nunca",
    verifySteps: "Verifica de forma segura",
    scamDisclaimer: "Esto es una evaluación del riesgo, no una prueba. Nunca pagues ni hagas clic en un enlace de ningún mensaje antes de verificarlo por tu cuenta a través del canal oficial.",
    compareTitle: "Compara dos documentos: antiguo × nuevo",
    compareSub: "¿Contrato antiguo frente a contrato nuevo? ¿Condiciones actualizadas? Pega ambos textos y el agente resalta todos los cambios, especialmente los que te perjudican.",
    oldDoc: "Documento antiguo",
    newDoc: "Documento nuevo",
    oldPh: "Pega el texto del contrato/documento antiguo…",
    newPh: "Pega el texto del contrato/documento nuevo…",
    compareBtn: "Comparar documentos",
    compareBusy: "Comparando…",
    compareSample: "Prueba un par de contratos de ejemplo",
    compareVerdicts: {
      better: "El nuevo es mejor para ti",
      worse: "El nuevo es peor para ti",
      mixed: "Mixto: ventajas y desventajas",
      unclear: "No está claro",
    },
    changes: "Cambios",
    before: "Antes",
    after: "Después",
    impact: {
      worse: "En tu contra",
      better: "A tu favor",
      neutral: "Neutro",
      unclear: "No está claro",
    },
    watchOut: "Ten cuidado antes de aceptar",
    recommendation: "Recomendación",
    explainTitle: "Explica esta carta en alemán de forma sencilla",
    explainSub: "¿Una carta oficial en alemán que no entiendes? Pégala y el agente te la explica en un lenguaje muy sencillo, con clasificación por urgencia: actúa ahora, esta semana o solo archívala.",
    explainPh: "Pega aquí la carta oficial en alemán completa…",
    explainBtn: "Explicar de forma sencilla",
    explainBusy: "Explicando…",
    explainSample: "Prueba una carta oficial de ejemplo",
    triage: {
      act_now: "Actúa ahora",
      this_week: "Esta semana",
      file_only: "Solo archívala",
    },
    whoFrom: "¿Quién la envió?",
    whatTheyWant: "¿Qué quieren de ti?",
    amountDue: "Importe a pagar",
    deadlineLabel: "Fecha límite",
    consequences: "¿Qué pasa si no haces nada?",
    stepsLabel: "Tus pasos, en orden",
    germanTerms: "Palabras alemanas difíciles en la carta",
    redactTitle: "Oculta los datos sensibles antes de compartirlos",
    redactSub: "Pega cualquier texto y la app detecta al instante (en tu dispositivo, sin enviar nada a un servidor) números IBAN, correos electrónicos, números de teléfono, direcciones, números de identificación y nombres, y te ofrece una versión enmascarada segura para compartir o analizar.",
    redactPh: "Pega el texto cuyos datos sensibles quieres ocultar…",
    redactFromAnalyzer: "Usar el texto del analizador",
    redactFound: "{n} datos sensibles ocultos",
    redactTypes: {
      iban: "IBAN",
      email: "Correo electrónico",
      phone: "Teléfono",
      address: "Dirección",
      id: "Número de identificación/referencia",
      name: "Nombre",
    },
    maskedPreview: "Versión enmascarada",
    copyMasked: "Copiar versión enmascarada",
    useMasked: "Analizar la versión enmascarada",
    redactNone: "Aún no se han detectado datos sensibles. Pega un texto con datos para ver cómo se ocultan al instante.",
    redactWarn: "El enmascarado es automático y puede pasar algo por alto: revisa siempre personalmente la versión enmascarada antes de compartirla.",
    subsTitle: "Buscador de suscripciones y ahorros",
    subsSub: "Solo propietario: el agente escanea los análisis guardados en tu bóveda y recopila tus gastos recurrentes: suscripciones, membresías, pagos a plazos y seguros — con fechas de renovación y pasos concretos para ahorrar.",
    subsBtn: "Escanear la bóveda en busca de suscripciones",
    subsBusy: "Escaneando…",
    subsEmpty: "Aún no hay análisis guardados o no contienen gastos recurrentes. Esta herramienta es solo para el propietario; los visitantes analizan sin guardar.",
    subsTotal: "Total mensual estimado",
    perYear: "al año",
    renewal: "Renovación/cancelación",
    savingsAction: "Paso para ahorrar",
    sourceDoc: "Del documento",
    confidence: {
      high: "Confirmado",
      medium: "Probable",
      low: "Posible",
    },
    savingsIdeas: "Más ideas para ahorrar",
    casesTitle: "Casos y línea de tiempo",
    casesSub: "Agrupa los documentos de un mismo asunto (una disputa, un contrato o un organismo oficial) en un caso, y la app creará una línea de tiempo cronológica: documentos, importes y fechas límite.",
    caseNamePh: "Nombre del caso, p. ej., disputa por la factura de electricidad",
    createCase: "Crear caso",
    noCases: "Aún no hay casos. Crea tu primer caso y luego asígnale análisis desde la lista de abajo.",
    timeline: "Línea de tiempo",
    assignCase: "Caso",
    noCase: "Sin caso",
    deleteCase: "Eliminar caso",
    eventKinds: {
      document: "Documento",
      deadline: "Fecha límite",
      amount: "Importe",
    },
    caseDocs: "documentos",
    openDeadlinesLabel: "fechas límite pendientes",
    overdueLabel: "fechas límite vencidas",
    caseEmpty: "Este caso está vacío. Asígnale análisis desde la lista de abajo.",
    negTitle: "Asistente de negociación",
    negSub: "A partir de este análisis: puntos clave para negociar, un guion amable para la llamada y un correo de negociación listo para enviar en el idioma de tu paquete de país — para bajar el precio, mejorar las condiciones o salir del contrato.",
    negGoals: {
      reduce_price: "Bajar el precio",
      exit_contract: "Salir del contrato",
      better_terms: "Mejores condiciones",
    },
    negNote: "Datos que ayudan en tu negociación (opcional)",
    negNotePh: "p. ej., cliente desde hace 3 años, encontré una oferta 20 € más barata…",
    negBtn: "Preparar negociación",
    negBusy: "Preparando…",
    talkingPoints: "Tus puntos clave",
    phoneScript: "Guion para la llamada",
    negEmail: "Correo de negociación",
    fallbackPlan: "Si se niegan: plan alternativo",
    copyScript: "Copiar guion para la llamada",
    copyEmail: "Copiar correo",
    negNeedSave: "El asistente de negociación necesita un análisis guardado en la bóveda del propietario; los visitantes no pueden guardar.",
    readAloud: "Escuchar el resumen",
    stopReading: "Detener la lectura",
    shareCard: "Copiar tarjeta de resumen para la familia/WhatsApp",
    shareBtn: "Compartir resumen",
    councilTitle: "Consejo de agentes + Red Team",
    councilSub: "Cinco agentes especialistas someten este documento a juicio: un analista financiero, un abogado especializado en riesgos legales, un defensor del consumidor, un negociador y un Red Team hostil que defiende el argumento más sólido de la otra parte en tu contra. Luego, el agente principal dicta el veredicto final.",
    tabCouncil: "Consejo de agentes",
    tabSim: "Simulador de futuro",
    conveneBtn: "Convocar al consejo",
    convening: "Consejo en sesión… los agentes están debatiendo",
    councilRoles: {
      financial: "Analista financiero",
      legal: "Abogado de riesgos legales",
      consumer: "Defensor del consumidor",
      negotiator: "Negociador",
      redteam: "Red Team — en tu contra",
    },
    stance: {
      sign: "Firmar / aceptar",
      negotiate: "Negociar primero",
      walk_away: "Retirarse / objetar",
      caution: "Ten cuidado",
    },
    concern: "Nivel de preocupación",
    evidence: "Evidencia del documento",
    watchOutLabel: "Advertencia clave",
    chiefTitle: "Veredicto del agente principal",
    decision: {
      sign: "Firmar / aceptar",
      negotiate: "Negociar antes de firmar",
      walk_away: "No firmes — retírate",
    },
    chiefConfidence: "Confianza",
    topMoves: "Las 3 acciones principales ahora",
    redTeamAnswer: "Cómo neutralizar al Red Team",
    simTitle: "Simulador de futuro: ¿cuánto te costará este documento?",
    simSub: "Costo y riesgo acumulados proyectados después de 1, 3 y 5 años en tres escenarios: no hacer nada, cancelar/objetar en la primera oportunidad o negociar.",
    simulateBtn: "Ejecutar la simulación",
    simulating: "Calculando los próximos años…",
    after1y: "Después de 1 año",
    after3y: "Después de 3 años",
    after5y: "Después de 5 años",
    assumptions: "Supuestos en los que se basan las cifras",
    bestScenario: "Lo mejor para ti",
    maxSaving: "Ahorro máximo en 5 años",
    keyDates: "Fechas críticas",
    riskNoteLabel: "Riesgo",
    simNoNumbers: "No hay suficientes cifras en el documento para calcular este escenario con honestidad.",
    xrayBtn: "Radiografía de la cláusula",
    xrayTitle: "Radiografía de la cláusula",
    xrayLoading: "Escaneando la cláusula…",
    plainMeaning: "Lo que realmente significa",
    worstCase: "Peor escenario realista",
    fairness: "Equidad de la cláusula",
    whoBenefits: {
      other_side: "Favorece a la otra parte",
      user: "Te favorece",
      both: "Equilibrado para ambas partes",
      unclear: "Poco claro",
    },
    fairerClause: "Una cláusula más justa en el idioma de tu paquete de país, lista para proponer",
    proposalNote: "Cómo proponerla",
    copyClause: "Copiar la cláusula propuesta",
    flagshipDisclaimer: "El consejo, la simulación y la radiografía son herramientas de IA de apoyo para decidir, generadas a partir del texto de tu documento, y pueden equivocarse. No son asesoramiento legal ni financiero; para importes grandes o riesgos altos, consulta a un abogado o a un organismo oficial de defensa del consumidor de tu país.",
    flagshipError: "Esta herramienta no pudo ejecutarse ahora. Inténtalo de nuevo en un momento.",
    mission: "Entiende cualquier documento, en cualquier idioma, antes de firmar.",
    contactTitle: "Contacto y aviso legal (Impressum)",
    contactBody: "Para cualquier pregunta o comentario sobre el proyecto, escribe a nuestro correo oficial:",
    ownerLine: "Propietario y responsable: Malek Alsirreih — Mettmann, Alemania",
    addressLabel: "Dirección postal legal (Impressum):",
    countryLabel: "Paquete de país",
    countryHint: "Adapta la jurisdicción, la moneda, los plazos habituales y el formato de las cartas.",
    countries: {
      de: "Alemania",
      gulf: "Arabia Saudita / Golfo",
      eu: "UE (genérico)",
      us: "EE. UU.",
      uk: "Reino Unido",
    },
    countryDesc: {
      de: "€ · Widerspruch, Kündigung, Einschreiben",
      gulf: "SAR/monedas del Golfo · cartas en árabe, fechas hiyríes",
      eu: "€ · desistimiento de 14 días, RGPD",
      us: "USD · ley estatal, correo certificado",
      uk: "GBP · plazo de desistimiento, defensor del consumidor",
    },
    countryNote: "Los paquetes de país son una orientación, no asesoramiento legal: la legislación local varía y cambia. Verifica los plazos importantes con un profesional local cualificado o un organismo oficial de defensa del consumidor.",
    tourBtn: "Visita guiada",
    tourSkip: "Saltar la visita",
    tourNext: "Siguiente",
    tourBack: "Atrás",
    tourDone: "Empezar a usarla",
    tourSteps: [
      [
        "1 · Analiza cualquier documento",
        "Pega texto, sube un PDF o fotografía un contrato, una factura o una carta oficial. Elige primero tu idioma y tu paquete de país: el análisis seguirá ambos. El guardado está desactivado por defecto por privacidad.",
      ],
      [
        "2 · Consejo de agentes y Equipo Rojo",
        "Después de un análisis, cinco agentes especialistas someten el documento a juicio, incluido un Equipo Rojo hostil que defiende la otra parte. El Simulador de futuro muestra cuánto podría costarte en 1, 3 y 5 años.",
      ],
      [
        "3 · Plazos que te protegen",
        "Para el propietario, los plazos llegan a la Bóveda con días restantes y opción de posponer; los visitantes descargan un calendario (.ics) para que su teléfono les avise sin guardar.",
      ],
      [
        "4 · Cartas listas para enviar",
        "Genera una carta formal de cancelación, objeción, prórroga o consulta en el formato de tu paquete de país, revisa los [marcadores], fírmala y envíala con comprobante de envío.",
      ],
    ] as [string, string][],
    feedbackTitle: "¿Te resultó útil este análisis?",
    feedbackSub: "Califícalo sin nombre ni correo. Solo se guardan tus estrellas, tu comentario opcional y tu idioma, nunca el texto de tu documento. Los comentarios son solo para el propietario; en público solo se muestran el promedio y el total.",
    feedbackComment: "Comentario opcional", feedbackPh: "¿Qué fue poco claro, incorrecto o faltó? (opcional)",
    feedbackSend: "Enviar comentarios",
    feedbackSending: "Enviando…",
    feedbackThanks: "¡Gracias! Tus comentarios se guardaron para el propietario.",
    feedbackNeedRating: "Elige primero una calificación con estrellas.",
    starsLabel: "Califica este análisis de 1 a 5 estrellas",
    feedbackInboxTitle: "Bandeja de comentarios (solo propietario)",
    feedbackEmpty: "Aún no hay comentarios. Aquí aparecerán las calificaciones que envíen los usuarios después de un análisis.",
    feedbackAverage: "Calificación promedio", feedbackCountOne: "calificación real", feedbackCountLabel: "calificaciones reales", feedbackAlready: "Ya calificaste este análisis. ¡Gracias!",
    trustTitle: "Confianza y transparencia",
    trustIntro: "BismarkVault AI es un proyecto gratuito y sin fines de lucro de Malek Alsirreih con una misión global. Esta página explica con claridad cómo se tratan tus datos, sin trucos en la letra pequeña.",
    trustDataTitle: "Cómo se tratan tus datos",
    trustDataBody: "Los documentos que analizas se procesan para producir el resultado. Guardar en la bóveda es solo para el propietario; si el propietario lo activa, el análisis, las cartas y los plazos se guardan dentro de esta app para que el propietario pueda volver a ellos y eliminar cualquier entrada o todo en cualquier momento en la Bóveda. Si el guardado está desactivado, el documento y el resultado no se guardan. Los comentarios solo guardan tu calificación, comentario, idioma y paquete de país, nunca el texto de tu documento. Nunca pegues contraseñas ni números secretos en ningún documento.",
    trustVaultTitle: "Bóveda solo para el propietario",
    trustVaultBody: "Los análisis, cartas, plazos y casos guardados, y la bandeja de comentarios, solo son visibles para el propietario del proyecto. Otros visitantes pueden usar el análisis y las herramientas gratuitas sin guardar, y no pueden leer la bóveda del propietario.",
    trustNoSellTitle: "Sin venta, sin precios, sin anuncios",
    trustNoSellBody: "Tus datos no se venden ni se usan para publicidad, y no hay precios, planes ni muros de pago. El proyecto no tiene fines de lucro en esta fase; si eso cambia alguna vez, se dirá aquí primero, con claridad.",
    roadmapTitle: "Hoja de ruta de código abierto",
    roadmap: [
      "Ahora: seis idiomas de interfaz, paquetes de país, visita guiada y comentarios de usuarios para saber qué corregir primero.",
      "Siguiente: publicar el código fuente abiertamente con documentación para que cualquiera pueda auditar cómo se gestionan los documentos.",
      "Después: traducciones de la comunidad y más paquetes por país, con revisión de hablantes locales.",
      "Siempre: análisis esencial gratuito, avisos honestos y sin afirmar que la respuesta de la IA es asesoramiento legal.",
    ],
    newAnalysis: "Nuevo análisis",
  },
  fr: {
    dir: "ltr" as const,
    tagline: "Le coffre-fort numérique souverain",
    freeBadge: "Projet gratuit à but non lucratif",
    heroTitle: "Comprenez tout document avant de signer ou de payer",
    heroSub: "Un contrat, une facture ou un courrier officiel, en texte, PDF ou photo. Montants, délais et risques en langage clair.",
    navAnalyze: "Analyser",
    navHistory: "Coffre-fort",
    navAbout: "Confiance",
    intakeTitle: "Analysez votre document",
    titleLabel: "Titre du document (facultatif)",
    titlePh: "ex. : contrat de location, facture d’électricité…",
    docType: "Type de document",
    focus: "Axe d’analyse",
    outLang: "Langue du résultat",
    types: {
      auto: "Détection automatique",
      contract: "Contrat",
      invoice: "Facture",
      letter: "Courrier officiel",
      other: "Autre",
    },
    focuses: {
      full: "Complète",
      financial: "Financière",
      legal: "Juridique",
      actions: "Actions & échéances",
    },
    pasteLabel: "Collez le texte du document",
    pastePh: "Collez ici le contrat, la facture ou le courrier en entier… Plus le texte est complet, plus l’analyse est précise.",
    charOne: "caractère", charOther: "caractères",
    uploadTxt: "Importer un fichier texte",
    uploadImg: "Importer une image du document", cameraDoc: "Photographier une feuille ou un dossier", retakePhoto: "Reprendre la photo",
    removeImg: "Retirer l’image",
    sample: "Essayez un exemple prêt à l’emploi",
    samples: {
      invoice: "Facture avec frais de retard",
      contract: "Contrat avec clauses risquées",
      letter: "Courrier officiel avec échéance",
    },
    saveLabel: "Enregistrer dans le coffre-fort",
    saveHint: "Réservé au propriétaire et désactivé par défaut. Les visiteurs analysent sans enregistrer.",
    analyze: "Analyser le document",
    analyzing: "Les agents travaillent…",
    pipeline: [
      "Lecture du document et extraction du texte",
      "Agent finances : montants, frais, dates",
      "Radar des risques juridiques et clauses sensibles",
      "Moteur d’actions : échéances et prochaines étapes",
      "Rédaction du résumé en langage clair",
    ],
    tooShort: "Texte trop court. Collez le document en entier ou importez-en une image nette.",
    resultTitle: "Résultat de l’analyse",
    detected: "Type détecté",
    riskScore: "Niveau de risque",
    riskLevels: {
      low: "Faible",
      medium: "Moyen",
      high: "Élevé",
      unknown: "Indéterminé",
    },
    summary: "Résumé en langage clair",
    keyFacts: "Éléments extraits",
    factKinds: {
      party: "Partie",
      amount: "Montant",
      date: "Date",
      deadline: "Échéance",
      reference: "Référence",
      other: "Autre",
    },
    finance: "Centre financier",
    legal: "Radar des risques juridiques",
    actions: "Moteur d'action",
    severity: {
      low: "Faible",
      medium: "Moyen",
      high: "Élevé",
    },
    priority: {
      now: "Maintenant",
      soon: "Bientôt",
      later: "Plus tard",
    },
    clause: "Texte de la clause",
    openQ: "Points incertains à vérifier",
    noneFound: "Rien n'a été trouvé dans cette section du texte fourni.",
    disclaimer: "Important : cette analyse vous aide à comprendre le document ; il ne s'agit pas d'un conseil juridique ou financier. Avant de signer, de payer ou de contester, consultez un professionnel qualifié, surtout en cas de risque élevé.",
    copyReport: "Copier le rapport",
    downloadReport: "Télécharger le rapport",
    copied: "Copié",
    followTitle: "Posez une question à l'agent sur ce document",
    followPh: "ex. : Quelle est la date limite d'opposition ? Combien dois-je payer au total ?",
    ask: "Demander",
    asking: "Réflexion en cours…",
    followNeedSave: "Les suivis enregistrés sont réservés au propriétaire ; l’assistant du document actuel fonctionne pour les visiteurs sans enregistrement.",
    historyTitle: "Coffre-fort de documents",
    searchPh: "Recherchez dans vos analyses…",
    emptyHistory: "Le Coffre du propriétaire est vide. L’enregistrement est réservé au propriétaire ; les visiteurs analysent sans enregistrer.",
    risks: "risques",
    steps: "étapes",
    del: "Supprimer",
    clearAll: "Supprimer tout l'historique",
    confirmDel: "Êtes-vous sûr ?",
    yes: "Oui, supprimer",
    cancel: "Annuler",
    openAnalysis: "Ouvrir l'analyse",
    imageDoc: "Document photographié",
    textDoc: "Texte",
    statsAnalyses: "analyses enregistrées",
    statsHigh: "risque élevé",
    statsActions: "actions suggérées",
    aboutTitle: "À propos de BismarkVault AI",
    aboutBody: "Un projet gratuit et à but non lucratif, dans sa première phase, conçu, créé et détenu par Malek Alsirreih. L'objectif : permettre à chacun de comprendre tout contrat, facture ou courrier officiel avant de signer ou de payer, sans accès payant. Aucun prix, aucun abonnement, aucune vente — simplement un outil d'aide.",
    howTitle: "Comment fonctionne l'agent ?",
    how: [
      [
        "Agent de lecture",
        "Lit le texte collé ou la photo d'un document et extrait les parties, les montants, les dates et les numéros de référence.",
      ],
      [
        "Agent financier",
        "Recueille les montants, les frais, les intérêts et les conditions de paiement, et calcule ce que cela pourrait réellement vous coûter.",
      ],
      [
        "Radar des risques",
        "Signale les clauses sensibles : pénalités, renouvellement automatique, résiliation, responsabilité, conditions déséquilibrées — en citant la clause.",
      ],
      [
        "Moteur d'action",
        "Transforme le résultat en étapes priorisées avec des échéances, et répond aux questions de suivi à partir du document lui-même.",
      ],
      [
        "Outils qui sortent de l'ordinaire",
        "Détecteur d'escroqueries et d'hameçonnage, comparaison entre ancien et nouveau contrat, explication en langage clair des courriers allemands avec tri par urgence, masquage des données sensibles directement sur l'appareil, recherche d'abonnements et d'économies, aide à la négociation, et dossiers avec chronologies.",
      ],
      [
        "Écouter et partager",
        "Lecture à voix haute du résumé et carte de synthèse prête à copier pour votre famille ou WhatsApp.",
      ],
    ] as [string, string][],
    privacyTitle: "Confidentialité et vos données",
    privacyBody: "Le Coffre est réservé au propriétaire ; les visiteurs ne peuvent rien enregistrer ni revenir à une analyse enregistrée. Les analyses, lettres et échéances enregistrées sont conservées uniquement dans cette application afin que le propriétaire puisse y revenir ; le propriétaire peut supprimer à tout moment une analyse ou tout l'historique depuis le Coffre. Si l'enregistrement est désactivé, ni le document ni le résultat ne sont conservés. Ne collez jamais de mots de passe ou de numéros secrets dans un document que vous analysez.",
    legalTitle: "Détails du projet et responsabilité",
    legalBody: "BismarkVault AI — idée, conception et propriété : Malek Alsirreih. Projet à but non lucratif en phase de démarrage. Les résultats sont générés par IA et peuvent être erronés ; vérifiez-les toujours par rapport au document original. Ce n'est pas un conseil juridique (keine Rechtsberatung) ni un substitut à un avocat ou à un conseiller fiscal.",
    errorGeneric: "Une erreur s'est produite pendant l'analyse. Vérifiez le texte et réessayez.",
    uploadPdf: "Téléverser un fichier PDF",
    pdfReading: "Lecture du PDF…",
    pdfLoaded: "PDF lu ({pages} pages). Vérifiez le texte extrait ci-dessous, puis lancez l'analyse.",
    pdfNoText: "Ce PDF ne contient aucun texte lisible, il s'agit probablement d'un scan. Photographiez plutôt ses pages en image.",
    pdfDoc: "Fichier PDF",
    deadlinesTitle: "Rappels d'échéances",
    deadlinesSub: "Échéances détectées dans vos analyses enregistrées, les plus proches en premier. Téléchargez un fichier de calendrier (.ics) pour chaque échéance afin que votre téléphone vous la rappelle à temps.",
    noDeadlines: "Aucune échéance pour le moment. Analysez un document comportant une échéance et elle apparaîtra ici automatiquement, ou ajoutez-en une manuellement ci-dessous.",
    dueToday: "Aujourd'hui !",
    dueTomorrow: "Demain",
    dueInDays: "dans {n} jours",
    overdueDays: "{n} jours de retard",
    markDone: "Marquer comme fait",
    reopen: "Rouvrir",
    snooze7: "Reporter de 7 jours",
    snoozedUntil: "Reportée jusqu'au {date}",
    icsBtn: "Calendrier .ics",
    addDeadlineTitle: "Ajouter une échéance manuellement",
    deadlineTitlePh: "Titre de l'échéance, par ex. dernier jour pour faire opposition",
    addBtn: "Ajouter l'échéance",
    resultDeadlines: "Échéances détectées dans le document",
    savedToReminders: "Ces échéances ont été enregistrées dans les rappels d'échéances du Coffre.",
    notSavedReminders: "Les rappels du Coffre sont réservés au propriétaire. En visiteur, téléchargez le fichier calendrier (.ics) pour que votre téléphone vous rappelle.",
    letterTitle: "Générateur de lettre formelle",
    letterSub: "Une lettre formelle à partir de cette analyse, dans la langue et le format du pack pays que vous avez sélectionné : résiliation de contrat, opposition, prolongation de délai ou demande de renseignements. Renseignez vos coordonnées, ou laissez-les vides et complétez vous-même les [éléments entre crochets] avant l'envoi.",
    letterKinds: {
      kuendigung: "Résiliation",
      widerspruch: "Opposition formelle",
      fristverlaengerung: "Prolongation de délai",
      anfrage: "Demande de renseignements",
      verhandlung: "Négociation",
    },
    senderName: "Votre nom complet",
    senderAddress: "Votre adresse (rue, code postal, ville)",
    recipientName: "Nom du destinataire (facultatif)",
    recipientAddress: "Adresse du destinataire (facultatif)",
    letterNote: "Votre motif ou remarque (facultatif)",
    letterNotePh: "par ex. Je résilie car j'ai déménagé dans une autre ville…",
    generateLetterBtn: "Générer la lettre formelle",
    generatingLetter: "Rédaction…",
    letterReview: "Relisez attentivement la lettre, complétez tout ce qui est entre [crochets] et signez-la avant de l'envoyer. Il s'agit d'une aide à la rédaction, pas d'un conseil juridique. Pour les échéances importantes, utilisez la méthode de preuve d'envoi en vigueur dans votre pays (courrier recommandé/certifié ou équivalent) et conservez une copie ainsi que le reçu.",
    copyLetter: "Copier la lettre",
    downloadLetter: "Télécharger la lettre",
    letterExplanation: "Que dit la lettre ?",
    letterChecklist: "Liste de contrôle avant l'envoi",
    savedLetters: "Lettres enregistrées pour ce document",
    letterNeedSave: "Le générateur de lettre exige une analyse enregistrée dans le Coffre du propriétaire ; les visiteurs ne peuvent pas enregistrer.",
    vaultPrivate: "Le Coffre est privé et réservé au propriétaire du projet. Vous pouvez utiliser l'analyse et les outils gratuits sans rien enregistrer.",
    navTools: "Outils",
    toolsTitle: "Des outils qui sortent de l'ordinaire",
    toolsSub: "Bien plus qu'un analyseur de documents : un détecteur d'arnaques, une comparaison de contrats, un explicateur en langage simple pour les lettres allemandes, un masquage des données sensibles et un outil pour repérer vos abonnements et vos économies possibles — le tout gratuitement.",
    scamTitle: "Détecteur d'arnaques et de phishing",
    scamSub: "Collez un message suspect, une facture suspecte ou une lettre suspecte (SMS, WhatsApp, e-mail, facture étrange) et l'agent évaluera les signaux de fraude et vous dira quoi faire — et ce qu'il ne faut jamais faire.",
    scamPh: "Collez ici le message suspect en entier, y compris le nom de l'expéditeur et les liens, exactement tels que reçus…",
    scamBtn: "Vérifier s'il s'agit d'une arnaque",
    scamBusy: "Vérification…",
    scamSample: "Essayer un exemple de message d'arnaque",
    scamVerdicts: {
      likely_scam: "Probablement une arnaque",
      suspicious: "Suspect — faites attention",
      likely_legit: "Probablement légitime",
      unclear: "Pas clair — vérifiez par vous-même",
    },
    scamScore: "Probabilité d'arnaque",
    scamSignals: "Signaux d'alerte",
    scamLegit: "Ce qui semble légitime",
    doNow: "À faire maintenant",
    doNot: "À ne jamais faire",
    verifySteps: "Vérifier en toute sécurité",
    scamDisclaimer: "Il s'agit d'une évaluation des risques, pas d'une preuve. Ne payez jamais et ne cliquez jamais sur un lien contenu dans un message avant de vérifier vous-même par le canal officiel.",
    compareTitle: "Comparer deux documents : ancien × nouveau",
    compareSub: "Ancien contrat contre nouveau contrat ? Conditions mises à jour ? Collez les deux textes et l'agent met en évidence chaque changement, surtout ceux qui vous sont défavorables.",
    oldDoc: "Ancien document",
    newDoc: "Nouveau document",
    oldPh: "Collez le texte de l'ancien contrat/document…",
    newPh: "Collez le texte du nouveau contrat/document…",
    compareBtn: "Comparer les documents",
    compareBusy: "Comparaison…",
    compareSample: "Essayer un exemple de deux contrats",
    compareVerdicts: {
      better: "Le nouveau vous est plus favorable",
      worse: "Le nouveau vous est moins favorable",
      mixed: "Mixte : gains et pertes",
      unclear: "Pas clair",
    },
    changes: "Changements",
    before: "Avant",
    after: "Après",
    impact: {
      worse: "En votre défaveur",
      better: "En votre faveur",
      neutral: "Neutre",
      unclear: "Pas clair",
    },
    watchOut: "Attention avant d'accepter",
    recommendation: "Recommandation",
    explainTitle: "Expliquer simplement cette lettre allemande",
    explainSub: "Une lettre officielle allemande qui vous laisse perplexe ? Collez-la et l'agent vous l'explique en langage très simple, avec un tri par urgence : agir maintenant, cette semaine, ou simplement la classer.",
    explainPh: "Collez ici la lettre officielle allemande en entier…",
    explainBtn: "Expliquer simplement",
    explainBusy: "Explication…",
    explainSample: "Essayer un exemple de lettre officielle",
    triage: {
      act_now: "Agir maintenant",
      this_week: "Cette semaine",
      file_only: "Simplement la classer",
    },
    whoFrom: "Qui l'a envoyée ?",
    whatTheyWant: "Qu'attendent-ils de vous ?",
    amountDue: "Montant dû",
    deadlineLabel: "Date limite",
    consequences: "Que se passe-t-il si vous ne faites rien ?",
    stepsLabel: "Vos étapes, dans l'ordre",
    germanTerms: "Mots allemands difficiles dans la lettre",
    redactTitle: "Masquer les données sensibles avant de partager",
    redactSub: "Collez n'importe quel texte et l'application détecte instantanément (sur votre appareil, rien n'est envoyé à un serveur) les IBAN, e-mails, numéros de téléphone, adresses, numéros d'identification et noms, et vous donne une version masquée que vous pouvez partager ou analyser en toute sécurité.",
    redactPh: "Collez le texte dont vous souhaitez masquer les données sensibles…",
    redactFromAnalyzer: "Utiliser le texte de l'analyseur",
    redactFound: "{n} éléments sensibles masqués",
    redactTypes: {
      iban: "IBAN",
      email: "E-mail",
      phone: "Téléphone",
      address: "Adresse",
      id: "Numéro d'identification / de référence",
      name: "Nom",
    },
    maskedPreview: "Version masquée",
    copyMasked: "Copier la version masquée",
    useMasked: "Analyser la version masquée",
    redactNone: "Aucun élément sensible détecté pour l'instant. Collez un texte contenant des données pour voir le masquage instantanément.",
    redactWarn: "Le masquage est automatique et peut laisser passer certaines informations : relisez toujours vous-même la version masquée avant de la partager.",
    subsTitle: "Recherche d'abonnements et d'économies",
    subsSub: "Propriétaire uniquement : l'agent analyse les analyses enregistrées dans le coffre-fort et recense vos frais récurrents : abonnements, adhésions, paiements échelonnés, assurances — avec les dates de renouvellement et des actions concrètes pour économiser.",
    subsBtn: "Rechercher les abonnements dans le coffre-fort",
    subsBusy: "Analyse en cours…",
    subsEmpty: "Aucune analyse enregistrée pour l'instant, ou aucun frais récurrent détecté. Cet outil est réservé au propriétaire ; les visiteurs analysent sans enregistrer.",
    subsTotal: "Total mensuel estimé",
    perYear: "par an",
    renewal: "Renouvellement / résiliation",
    savingsAction: "Action pour économiser",
    sourceDoc: "Document d'origine",
    confidence: {
      high: "Confirmé",
      medium: "Probable",
      low: "Possible",
    },
    savingsIdeas: "Plus d'idées pour économiser",
    casesTitle: "Dossiers et chronologie",
    casesSub: "Regroupez les documents d'une même affaire (litige, contrat, administration) dans un dossier, et l'application crée une chronologie : documents, montants et échéances.",
    caseNamePh: "Nom du dossier, par ex. litige sur une facture d'électricité",
    createCase: "Créer un dossier",
    noCases: "Aucun dossier pour l'instant. Créez votre premier dossier, puis attribuez-lui des analyses depuis la liste ci-dessous.",
    timeline: "Chronologie",
    assignCase: "Dossier",
    noCase: "Aucun dossier",
    deleteCase: "Supprimer le dossier",
    eventKinds: {
      document: "Document",
      deadline: "Échéance",
      amount: "Montant",
    },
    caseDocs: "documents",
    openDeadlinesLabel: "échéances en cours",
    overdueLabel: "échéances dépassées",
    caseEmpty: "Ce dossier est vide. Attribuez-lui des analyses depuis la liste ci-dessous.",
    negTitle: "Aide à la négociation",
    negSub: "À partir de cette analyse : des arguments de négociation, un script téléphonique poli et un e-mail de négociation prêt à envoyer dans la langue de votre pack pays — pour baisser le prix, améliorer les conditions ou résilier le contrat.",
    negGoals: {
      reduce_price: "Baisser le prix",
      exit_contract: "Résilier le contrat",
      better_terms: "Meilleures conditions",
    },
    negNote: "Informations utiles pour votre négociation (facultatif)",
    negNotePh: "par ex. client depuis 3 ans, offre trouvée 20 € moins chère…",
    negBtn: "Préparer la négociation",
    negBusy: "Préparation en cours…",
    talkingPoints: "Vos arguments",
    phoneScript: "Script téléphonique",
    negEmail: "E-mail de négociation",
    fallbackPlan: "S'ils refusent : plan de repli",
    copyScript: "Copier le script d'appel",
    copyEmail: "Copier l'e-mail",
    negNeedSave: "L’assistant de négociation exige une analyse enregistrée dans le Coffre du propriétaire ; les visiteurs ne peuvent pas enregistrer.",
    readAloud: "Écouter le résumé",
    stopReading: "Arrêter la lecture",
    shareCard: "Copier la fiche résumé pour la famille/WhatsApp",
    shareBtn: "Partager le résumé",
    councilTitle: "Conseil des agents + Red Team",
    councilSub: "Cinq agents spécialisés font le procès de ce document : un analyste financier, un avocat spécialisé en risques juridiques, un défenseur des consommateurs, un négociateur et une Red Team hostile qui présente les arguments les plus solides de l'autre partie contre vous. L'agent en chef rend ensuite le jugement final.",
    tabCouncil: "Conseil des agents",
    tabSim: "Simulateur d'avenir",
    conveneBtn: "Réunir le conseil",
    convening: "Conseil en session… les agents débattent",
    councilRoles: {
      financial: "Analyste financier",
      legal: "Avocat spécialisé en risques juridiques",
      consumer: "Défenseur des consommateurs",
      negotiator: "Négociateur",
      redteam: "Red Team — contre vous",
    },
    stance: {
      sign: "Signer / accepter",
      negotiate: "Négocier d'abord",
      walk_away: "Renoncer / contester",
      caution: "Faites attention",
    },
    concern: "Niveau de préoccupation",
    evidence: "Preuves tirées du document",
    watchOutLabel: "Avertissement clé",
    chiefTitle: "Jugement de l'agent en chef",
    decision: {
      sign: "Signer / accepter",
      negotiate: "Négocier avant de signer",
      walk_away: "Ne pas signer — renoncer",
    },
    chiefConfidence: "Confiance",
    topMoves: "Vos 3 actions prioritaires dès maintenant",
    redTeamAnswer: "Comment neutraliser la Red Team",
    simTitle: "Simulateur d'avenir : combien ce document vous coûtera-t-il ?",
    simSub: "Coût cumulé et risques projetés après 1, 3 et 5 ans selon trois scénarios : ne rien faire, résilier/contester dès la première occasion, ou négocier.",
    simulateBtn: "Lancer la simulation",
    simulating: "Calcul des années à venir…",
    after1y: "Après 1 an",
    after3y: "Après 3 ans",
    after5y: "Après 5 ans",
    assumptions: "Hypothèses derrière les chiffres",
    bestScenario: "Le meilleur pour vous",
    maxSaving: "Économie maximale sur 5 ans",
    keyDates: "Dates critiques",
    riskNoteLabel: "Risque",
    simNoNumbers: "Il n'y a pas assez de chiffres dans le document pour calculer honnêtement ce scénario.",
    xrayBtn: "Radiographie de la clause",
    xrayTitle: "Radiographie de la clause",
    xrayLoading: "Analyse de la clause…",
    plainMeaning: "Ce que cela signifie vraiment",
    worstCase: "Pire scénario réaliste",
    fairness: "Équité de la clause",
    whoBenefits: {
      other_side: "Favorise l'autre partie",
      user: "Vous favorise",
      both: "Équilibré pour les deux parties",
      unclear: "Peu clair",
    },
    fairerClause: "Une clause plus équitable dans la langue de votre pack pays — prête à proposer",
    proposalNote: "Comment la proposer",
    copyClause: "Copier la clause proposée",
    flagshipDisclaimer: "Le conseil, la simulation et X-Ray sont des outils d'aide à la décision par IA, générés à partir du texte de votre document, et ils peuvent se tromper. Ils ne constituent pas un avis juridique ou financier ; pour des montants importants ou un risque élevé, consultez un avocat ou un organisme officiel de conseil aux consommateurs de votre pays.",
    flagshipError: "Cet outil n'a pas pu fonctionner pour le moment. Veuillez réessayer dans un instant.",
    mission: "Comprenez n'importe quel document, dans n'importe quelle langue, avant de signer.",
    contactTitle: "Contact & mentions légales (Impressum)",
    contactBody: "Pour toute question ou remarque sur le projet, écrivez à notre e-mail officiel :",
    ownerLine: "Propriétaire et responsable : Malek Alsirreih — Mettmann, Allemagne",
    addressLabel: "Adresse postale légale (Impressum) :",
    countryLabel: "Pack pays",
    countryHint: "Adapte la juridiction, la devise, les délais habituels et le format des lettres.",
    countries: {
      de: "Allemagne",
      gulf: "Arabie saoudite / Golfe",
      eu: "UE (générique)",
      us: "États-Unis",
      uk: "Royaume-Uni",
    },
    countryDesc: {
      de: "€ · Widerspruch, Kündigung, Einschreiben",
      gulf: "Devises SAR/du Golfe · lettres en arabe, dates hégiriennes",
      eu: "€ · rétractation de 14 jours, RGPD",
      us: "USD · droit des États, courrier recommandé",
      uk: "GBP · délai de rétractation, médiateur",
    },
    countryNote: "Les packs pays servent de repère, pas d'avis juridique : le droit local varie et évolue. Vérifiez les délais importants auprès d'un professionnel local qualifié ou d'un organisme officiel de défense des consommateurs.",
    tourBtn: "Visite guidée",
    tourSkip: "Passer la visite",
    tourNext: "Suivant",
    tourBack: "Retour",
    tourDone: "Commencer à l'utiliser",
    tourSteps: [
      [
        "1 · Analysez n'importe quel document",
        "Collez du texte, importez un PDF ou photographiez un contrat, une facture ou un courrier officiel. Choisissez d'abord votre langue et votre pack pays — l'analyse suit les deux. Désactivez l'enregistrement pour les documents sensibles.",
      ],
      [
        "2 · Conseil d'agents & Red Team",
        "Après une analyse, cinq agents spécialistes mettent le document à l'épreuve — y compris une Red Team hostile qui défend l'autre camp. Le Simulateur d'avenir vous montre ce que cela pourrait vous coûter sur 1, 3 et 5 ans.",
      ],
      [
        "3 · Des délais qui vous protègent",
        "Pour le propriétaire, les délais arrivent dans le Coffre avec jours restants et report ; les visiteurs téléchargent un calendrier (.ics) pour être avertis sans enregistrer.",
      ],
      [
        "4 · Des lettres prêtes à envoyer",
        "Générez une lettre formelle de résiliation, d'opposition, de prolongation de délai ou de renseignements au format de votre pack pays, vérifiez les [champs à compléter], signez et envoyez-la avec une preuve d'envoi.",
      ],
    ] as [string, string][],
    feedbackTitle: "Cette analyse vous a-t-elle été utile ?",
    feedbackSub: "Évaluez sans nom ni e-mail. Seules vos étoiles, votre commentaire facultatif et votre langue sont conservés — jamais le texte de votre document. Les commentaires restent réservés au propriétaire ; en public, seuls la moyenne et le nombre s'affichent.",
    feedbackComment: "Commentaire facultatif", feedbackPh: "Qu'est-ce qui n'était pas clair, était incorrect ou manquait ? (facultatif)",
    feedbackSend: "Envoyer votre avis",
    feedbackSending: "Envoi…",
    feedbackThanks: "Merci ! Votre avis a été enregistré pour le propriétaire.",
    feedbackNeedRating: "Veuillez d'abord choisir une note en étoiles.",
    starsLabel: "Évaluez cette analyse de 1 à 5 étoiles",
    feedbackInboxTitle: "Boîte de réception des avis (propriétaire uniquement)",
    feedbackEmpty: "Aucun avis pour le moment. Les notes envoyées par les utilisateurs après une analyse apparaîtront ici.",
    feedbackAverage: "Note moyenne", feedbackCountOne: "avis réel", feedbackCountLabel: "avis réels", feedbackAlready: "Vous avez déjà évalué cette analyse. Merci !",
    trustTitle: "Confiance & transparence",
    trustIntro: "BismarkVault AI est un projet gratuit et à but non lucratif de Malek Alsirreih, avec une mission mondiale unique. Cette page explique clairement comment vos données sont traitées — sans pièges dans les petites lignes.",
    trustDataTitle: "Comment vos données sont traitées",
    trustDataBody: "Les documents que vous analysez sont traités pour produire le résultat. L'enregistrement dans le Coffre est réservé au propriétaire ; si le propriétaire l'active, l'analyse, les lettres et les délais sont conservés dans cette application afin que le propriétaire puisse y revenir et supprimer une entrée ou tout, à tout moment, dans le Coffre-fort. Si l'enregistrement est désactivé, le document et le résultat ne sont pas conservés. Les avis ne conservent que votre note, votre commentaire, votre langue et votre pack pays — jamais le texte de votre document. Ne collez jamais de mots de passe ni de numéros secrets dans un document.",
    trustVaultTitle: "Coffre-fort réservé au propriétaire",
    trustVaultBody: "Les analyses, lettres, délais et dossiers enregistrés, ainsi que la boîte de réception des avis, ne sont visibles que par le propriétaire du projet. Les autres visiteurs peuvent utiliser l'analyse et les outils gratuits sans enregistrement, et ne peuvent pas lire le coffre-fort du propriétaire.",
    trustNoSellTitle: "Aucune vente, aucun prix, aucune publicité",
    trustNoSellBody: "Vos données ne sont pas vendues ni utilisées à des fins publicitaires, et il n'y a ni prix, ni formules, ni accès payants. Le projet est à but non lucratif à cette étape ; si cela change un jour, ce sera indiqué ici en premier, clairement.",
    roadmapTitle: "Feuille de route open source",
    roadmap: [
      "Actuellement : six langues d'interface, packs pays, visite guidée et avis des utilisateurs pour savoir quoi corriger en priorité.",
      "Prochaine étape : publier le code source de manière ouverte, avec une documentation, afin que chacun puisse vérifier comment les documents sont traités.",
      "Ensuite : des traductions réalisées par la communauté et plus de packs pays, relus avec des locuteurs locaux.",
      "Toujours : une analyse de base gratuite, des avertissements honnêtes, et sans jamais présenter les résultats de l'IA comme des conseils juridiques.",
    ],
    newAnalysis: "Nouvelle analyse",
  },
  tr: {
    dir: "ltr" as const,
    tagline: "Egemen Dijital Kasa",
    freeBadge: "Ücretsiz, kâr amacı gütmeyen proje",
    heroTitle: "İmzalamadan veya ödeme yapmadan önce her belgeyi anlayın",
    heroSub: "Sözleşme, fatura veya resmi yazı — metin, PDF veya fotoğraf olarak. Tutarlar, süreler ve riskler sade dille.",
    navAnalyze: "Analiz edin",
    navHistory: "Kasa",
    navAbout: "Güven",
    intakeTitle: "Belgenizi analiz edin",
    titleLabel: "Belge başlığı (isteğe bağlı)",
    titlePh: "örn. kira sözleşmesi, elektrik faturası…",
    docType: "Belge türü",
    focus: "Analiz odağı",
    outLang: "Sonuç dili",
    types: {
      auto: "Otomatik algılama",
      contract: "Sözleşme",
      invoice: "Fatura",
      letter: "Resmî yazı",
      other: "Diğer",
    },
    focuses: {
      full: "Kapsamlı",
      financial: "Finansal",
      legal: "Hukuki",
      actions: "Eylemler ve son tarihler",
    },
    pasteLabel: "Belge metnini yapıştırın",
    pastePh: "Sözleşmenin, faturanın veya yazının tamamını buraya yapıştırın… Metin ne kadar eksiksiz olursa analiz o kadar isabetli olur.",
    charOne: "karakter", charOther: "karakter",
    uploadTxt: "Metin dosyası yükleyin",
    uploadImg: "Belge görseli yükleyin", cameraDoc: "Kağıt veya dosya fotoğraflayın", retakePhoto: "Fotoğrafı yeniden çekin",
    removeImg: "Görseli kaldırın",
    sample: "Hazır bir örneği deneyin",
    samples: {
      invoice: "Gecikme ücretli fatura",
      contract: "Riskli maddeler içeren sözleşme",
      letter: "Son tarihli resmî yazı",
    },
    saveLabel: "Kasaya kaydedin",
    saveHint: "Yalnızca sahibine özel ve varsayılan olarak kapalı. Ziyaretçiler kaydetmeden analiz eder.",
    analyze: "Belgeyi analiz edin",
    analyzing: "Aracılar çalışıyor…",
    pipeline: [
      "Belge okunuyor ve metin çıkarılıyor",
      "Finans aracısı: tutarlar, ücretler, tarihler",
      "Hukuki risk radarı ve hassas maddeler",
      "Eylem motoru: son tarihler ve sonraki adımlar",
      "Sade dilli özet yazılıyor",
    ],
    tooShort: "Metin çok kısa. Belgenin tamamını yapıştırın veya net bir görselini yükleyin.",
    resultTitle: "Analiz sonucu",
    detected: "Algılanan tür",
    riskScore: "Risk düzeyi",
    riskLevels: {
      low: "Düşük",
      medium: "Orta",
      high: "Yüksek",
      unknown: "Belirlenemedi",
    },
    summary: "Sade bir dille özet",
    keyFacts: "Çıkarılan bilgiler",
    factKinds: {
      party: "Taraf",
      amount: "Tutar",
      date: "Tarih",
      deadline: "Son tarih",
      reference: "Referans",
      other: "Diğer",
    },
    finance: "Finans Merkezi",
    legal: "Hukuki Risk Radarı",
    actions: "Eylem Motoru",
    severity: {
      low: "Düşük",
      medium: "Orta",
      high: "Yüksek",
    },
    priority: {
      now: "Şimdi",
      soon: "Yakında",
      later: "Daha sonra",
    },
    clause: "Madde metni",
    openQ: "Doğrulanması gereken belirsiz noktalar",
    noneFound: "Sağlanan metinde bu bölümde bir şey bulunamadı.",
    disclaimer: "Önemli: Bu analiz belgeyi anlamanıza yardımcı olur; hukuki veya finansal tavsiye değildir. İmzalamadan, ödeme yapmadan veya itiraz etmeden önce, özellikle yüksek risk durumunda, nitelikli bir uzmana danışın.",
    copyReport: "Raporu kopyalayın",
    downloadReport: "Raporu indirin",
    copied: "Kopyalandı",
    followTitle: "Bu belge hakkında ajana sorun",
    followPh: "örn. İtiraz süresi ne zaman doluyor? Toplam ne kadar ödeyeceğim?",
    ask: "Sorun",
    asking: "Düşünüyor…",
    followNeedSave: "Kayıtlı takip soruları yalnızca sahibine özeldir; geçerli belge asistanı ziyaretçiler için kaydetmeden çalışır.",
    historyTitle: "Belge kasası",
    searchPh: "Analizlerinizde arayın…",
    emptyHistory: "Sahibin Kasası boş. Kaydetmek yalnızca sahibine özeldir; ziyaretçiler kaydetmeden analiz eder.",
    risks: "riskler",
    steps: "adımlar",
    del: "Silin",
    clearAll: "Tüm geçmişi silin",
    confirmDel: "Emin misiniz?",
    yes: "Evet, silin",
    cancel: "İptal edin",
    openAnalysis: "Analizi açın",
    imageDoc: "Fotoğrafı çekilen belge",
    textDoc: "Metin",
    statsAnalyses: "kaydedilen analizler",
    statsHigh: "yüksek risk",
    statsActions: "önerilen eylemler",
    aboutTitle: "BismarkVault AI hakkında",
    aboutBody: "İlk aşamasında olan; fikri ortaya konan, tasarlanan ve sahibi Malek Alsirreih olan ücretsiz, kâr amacı gütmeyen bir proje. Amaç: Sıradan insanların herhangi bir sözleşmeyi, faturayı veya resmi yazıyı imzalamadan ya da ödeme yapmadan önce, herhangi bir ödeme duvarı olmadan anlayabilmesi. Fiyat yok, plan yok, satış yok — sadece yardımcı bir araç.",
    howTitle: "Ajan nasıl çalışır?",
    how: [
      [
        "Okuma ajanı",
        "Yapıştırılan metni veya belge fotoğrafını okur; tarafları, tutarları, tarihleri ve referans numaralarını çıkarır.",
      ],
      [
        "Finans ajanı",
        "Tutarları, ücretleri, faizi ve ödeme koşullarını toplar ve size gerçekten ne kadara mal olabileceğini hesaplar.",
      ],
      [
        "Risk radarı",
        "Hassas maddeleri işaretler: cezalar, otomatik yenileme, fesih, sorumluluk, tek taraflı koşullar — maddeyi alıntılayarak.",
      ],
      [
        "Eylem motoru",
        "Sonucu, son tarihleri olan öncelikli adımlara dönüştürür; ayrıca belgenin kendisinden yanıtlanan takip soruları sunar.",
      ],
      [
        "Kalıpların dışında araçlar",
        "Dolandırıcılık ve kimlik avı dedektörü, eski-yeni sözleşme karşılaştırması, aciliyet sınıflandırmasıyla Almanca yazılar için sade dilde açıklama, cihaz üzerinde hassas verilerin karartılması, abonelik ve tasarruf bulucu, müzakere yardımcısı ve zaman çizelgeli vakalar.",
      ],
      ["Dinleyin ve paylaşın", "Özetin sesli okunması ve aileniz veya WhatsApp için kopyalamaya hazır özet kartı."],
    ] as [string, string][],
    privacyTitle: "Gizlilik ve verileriniz",
    privacyBody: "Kasa yalnızca sahibine özeldir; ziyaretçiler kaydedemez veya kayıtlı bir analize geri dönemez. Kaydedilen analizler, mektuplar ve son tarihler, sahibin onlara geri dönebilmesi için yalnızca bu uygulamanın içinde saklanır; sahip istediği zaman herhangi bir analizi veya tüm geçmişi Kasa'dan silebilir. Kaydetme kapalıyken ne belge ne de sonuç saklanır. Analiz ettiğiniz bir belgeye asla parolalarınızı veya gizli numaralarınızı yapıştırmayın.",
    legalTitle: "Proje ayrıntıları & sorumluluk",
    legalBody: "BismarkVault AI — fikir, tasarım ve sahiplik: Malek Alsirreih. Erken aşamada, kâr amacı gütmeyen bir proje. Sonuçlar yapay zekâ tarafından oluşturulur ve hatalı olabilir; her zaman özgün belgeyle karşılaştırarak doğrulayın. Hukuki danışmanlık değildir (keine Rechtsberatung) ve avukatın veya vergi danışmanının yerini tutmaz.",
    errorGeneric: "Analiz sırasında bir şeyler ters gitti. Metni kontrol edip tekrar deneyin.",
    uploadPdf: "PDF dosyası yükleyin",
    pdfReading: "PDF okunuyor…",
    pdfLoaded: "PDF okundu ({pages} sayfa). Aşağıda çıkarılan metni gözden geçirin, ardından analiz edin.",
    pdfNoText: "Bu PDF okunabilir metin içermiyor; muhtemelen bir tarama. Bunun yerine sayfalarını görüntü olarak fotoğraflayın.",
    pdfDoc: "PDF dosyası",
    deadlinesTitle: "Son tarih hatırlatıcıları",
    deadlinesSub: "Kaydedilen analizlerinizde tespit edilen son tarihler, en yakından başlayarak sıralanır. Telefonunuz size zamanında hatırlatsın diye istediğiniz son tarih için takvim dosyası (.ics) indirin.",
    noDeadlines: "Henüz son tarih yok. Son tarihi olan bir belgeyi analiz edin, burada otomatik olarak görünsün; ya da aşağıdan elle bir tane ekleyin.",
    dueToday: "Bugün!",
    dueTomorrow: "Yarın",
    dueInDays: "{n} gün sonra",
    overdueDays: "{n} gün gecikti",
    markDone: "Tamamlandı olarak işaretleyin",
    reopen: "Yeniden açın",
    snooze7: "7 günlüğüne erteleyin",
    snoozedUntil: "{date} tarihine kadar ertelendi",
    icsBtn: "Takvim .ics",
    addDeadlineTitle: "Elle son tarih ekleyin",
    deadlineTitlePh: "Son tarih başlığı, örn. itiraz için son gün",
    addBtn: "Son tarih ekleyin",
    resultDeadlines: "Belgede tespit edilen son tarihler",
    savedToReminders: "Bu son tarihler, Kasa'daki son tarih hatırlatıcılarına kaydedildi.",
    notSavedReminders: "Kasa hatırlatıcıları yalnızca sahibine özeldir. Ziyaretçi olarak takvim dosyasını (.ics) indirin; telefonunuz hatırlatsın.",
    letterTitle: "Resmi mektup oluşturucu",
    letterSub: "Seçtiğiniz ülke paketinin dilinde ve biçiminde, bu analizden resmi bir mektup: sözleşme feshi, itiraz, süre uzatma veya bilgi talebi. Bilgilerinizi doldurun ya da boş bırakıp göndermeden önce [köşeli parantez içindeki yer tutucuları] kendiniz tamamlayın.",
    letterKinds: {
      kuendigung: "Fesih",
      widerspruch: "Resmi itiraz",
      fristverlaengerung: "Süre uzatma",
      anfrage: "Bilgi talebi",
      verhandlung: "Müzakere",
    },
    senderName: "Adınız ve soyadınız",
    senderAddress: "Adresiniz (sokak, posta kodu, şehir)",
    recipientName: "Alıcı adı (isteğe bağlı)",
    recipientAddress: "Alıcı adresi (isteğe bağlı)",
    letterNote: "Gerekçeniz veya notunuz (isteğe bağlı)",
    letterNotePh: "örn. Başka bir şehre taşındığım için feshediyorum…",
    generateLetterBtn: "Resmi mektubu oluşturun",
    generatingLetter: "Taslak hazırlanıyor…",
    letterReview: "Mektubu dikkatle gözden geçirin, [köşeli parantez] içindeki her şeyi tamamlayın ve göndermeden önce imzalayın. Bu, taslak hazırlama yardımıdır, hukuki danışmanlık değildir. Önemli son tarihler için ülkenizde gönderimi kanıtlayan yöntemi kullanın (taahhütlü/iadeli taahhütlü posta veya eşdeğeri) ve bir kopyayla makbuzu saklayın.",
    copyLetter: "Mektubu kopyalayın",
    downloadLetter: "Mektubu indirin",
    letterExplanation: "Mektupta ne yazıyor?",
    letterChecklist: "Göndermeden önce kontrol listesi",
    savedLetters: "Bu belge için kaydedilen mektuplar",
    letterNeedSave: "Mektup oluşturucu, sahibin Kasasında kayıtlı analiz ister; ziyaretçiler kaydedemez.",
    vaultPrivate: "Kasa, proje sahibine özeldir. Analizi ve ücretsiz araçları kaydetmeden kullanabilirsiniz.",
    navTools: "Araçlar",
    toolsTitle: "Alışılmışın dışında araçlar",
    toolsSub: "Bir belge analiz aracından daha fazlası: dolandırıcılık dedektörü, sözleşme karşılaştırma, Almanca mektuplar için sade dilde açıklama, hassas veri maskeleme ve abonelik & tasarruf bulucu — hepsi ücretsiz.",
    scamTitle: "Dolandırıcılık & kimlik avı dedektörü",
    scamSub: "Şüpheli bir mesaj, fatura veya mektup (SMS, WhatsApp, e-posta, tuhaf bir fatura) yapıştırın; ajan dolandırıcılık işaretlerini puanlayıp size ne yapmanız gerektiğini — ve neyi asla yapmamanız gerektiğini — söylesin.",
    scamPh: "Şüpheli mesajın tamamını, gönderen adını ve bağlantıları aldığınız şekliyle buraya yapıştırın…",
    scamBtn: "Dolandırıcılığı kontrol edin",
    scamBusy: "Kontrol ediliyor…",
    scamSample: "Örnek bir dolandırıcılık mesajı deneyin",
    scamVerdicts: {
      likely_scam: "Büyük olasılıkla dolandırıcılık",
      suspicious: "Şüpheli — dikkatli olun",
      likely_legit: "Muhtemelen meşru",
      unclear: "Belirsiz — kendiniz doğrulayın",
    },
    scamScore: "Dolandırıcılık olasılığı",
    scamSignals: "Uyarı işaretleri",
    scamLegit: "Meşru görünen yönler",
    doNow: "Şimdi yapın",
    doNot: "Asla yapmayın",
    verifySteps: "Güvenli şekilde doğrulayın",
    scamDisclaimer: "Bu bir risk değerlendirmesidir, kanıt değildir. Resmi kanal üzerinden kendiniz doğrulamadan önce hiçbir mesaj için ödeme yapmayın veya bağlantıya tıklamayın.",
    compareTitle: "İki belgeyi karşılaştırın: eski × yeni",
    compareSub: "Eski sözleşme ile yeni sözleşme mi? Güncellenmiş şartlar mı? İki metni de yapıştırın, yapay zekâ ajanı özellikle aleyhinize olanlar başta olmak üzere her değişikliği vurgulasın.",
    oldDoc: "Eski belge",
    newDoc: "Yeni belge",
    oldPh: "Eski sözleşme/belge metnini yapıştırın…",
    newPh: "Yeni sözleşme/belge metnini yapıştırın…",
    compareBtn: "Belgeleri karşılaştırın",
    compareBusy: "Karşılaştırılıyor…",
    compareSample: "Örnek bir sözleşme çifti deneyin",
    compareVerdicts: {
      better: "Yenisi sizin için daha iyi",
      worse: "Yenisi sizin için daha kötü",
      mixed: "Karışık: kazançlar ve kayıplar",
      unclear: "Belirsiz",
    },
    changes: "Değişiklikler",
    before: "Önce",
    after: "Sonra",
    impact: {
      worse: "Aleyhinize",
      better: "Lehinize",
      neutral: "Nötr",
      unclear: "Belirsiz",
    },
    watchOut: "Kabul etmeden önce dikkat edin",
    recommendation: "Öneri",
    explainTitle: "Bu Almanca mektubu basitçe açıklayın",
    explainSub: "Kafa karıştırıcı resmi bir Almanca mektup mu? Yapıştırın; yapay zekâ ajanı, aciliyet sınıflandırmasıyla çok basit bir dille açıklasın: şimdi harekete geçin, bu hafta veya sadece dosyaya kaldırın.",
    explainPh: "Resmi Almanca mektubun tamamını buraya yapıştırın…",
    explainBtn: "Basitçe açıklayın",
    explainBusy: "Açıklanıyor…",
    explainSample: "Örnek bir resmi mektup deneyin",
    triage: {
      act_now: "Şimdi harekete geçin",
      this_week: "Bu hafta",
      file_only: "Sadece dosyaya kaldırın",
    },
    whoFrom: "Kim gönderdi?",
    whatTheyWant: "Sizden ne istiyorlar?",
    amountDue: "Ödenecek tutar",
    deadlineLabel: "Son tarih",
    consequences: "Hiçbir şey yapmazsanız ne olur?",
    stepsLabel: "Sırasıyla adımlarınız",
    germanTerms: "Mektuptaki zor Almanca kelimeler",
    redactTitle: "Paylaşmadan önce hassas verileri gizleyin",
    redactSub: "Herhangi bir metni yapıştırın; uygulama (cihazınızda, sunucuya hiçbir şey gönderilmeden) IBAN'ları, e-postaları, telefon numaralarını, adresleri, kimlik numaralarını ve adları anında tespit eder ve paylaşmak veya analiz etmek için güvenli, maskelenmiş bir sürüm verir.",
    redactPh: "Hassas verilerini gizlemek istediğiniz metni yapıştırın…",
    redactFromAnalyzer: "Analiz aracındaki metni kullanın",
    redactFound: "{n} hassas öğe gizlendi",
    redactTypes: {
      iban: "IBAN",
      email: "E-posta",
      phone: "Telefon",
      address: "Adres",
      id: "Kimlik/referans numarası",
      name: "İsim",
    },
    maskedPreview: "Maskelenmiş sürüm",
    copyMasked: "Maskelenmiş sürümü kopyalayın",
    useMasked: "Maskelenmiş sürümü analiz edin",
    redactNone: "Henüz hassas öğe tespit edilmedi. Maskelemeyi anında görmek için veri içeren bir metin yapıştırın.",
    redactWarn: "Maskeleme otomatiktir ve bazı şeyleri kaçırabilir: paylaşmadan önce maskelenmiş sürümü her zaman kendiniz gözden geçirin.",
    subsTitle: "Abonelik & tasarruf bulucu",
    subsSub: "Yalnızca sahip: Ajan, kasada kayıtlı analizleri tarar ve yinelenen maliyetlerinizi toplar: abonelikler, üyelikler, taksitler, sigortalar — yenileme tarihleri ve somut tasarruf adımlarıyla birlikte.",
    subsBtn: "Kasayı abonelikler için tarayın",
    subsBusy: "Taranıyor…",
    subsEmpty: "Henüz kayıtlı analiz yok veya bunlarda yinelenen maliyet bulunmuyor. Bu araç yalnızca sahibine özeldir; ziyaretçiler kaydetmeden analiz eder.",
    subsTotal: "Tahmini aylık toplam",
    perYear: "yıllık",
    renewal: "Yenileme/iptal",
    savingsAction: "Tasarruf adımı",
    sourceDoc: "Belgeden",
    confidence: {
      high: "Doğrulandı",
      medium: "Muhtemel",
      low: "Olası",
    },
    savingsIdeas: "Daha fazla tasarruf fikri",
    casesTitle: "Dosyalar & zaman çizelgesi",
    casesSub: "Bir konunun (anlaşmazlık, sözleşme, resmi kurum) belgelerini bir dosyada gruplayın; uygulama kronolojik bir zaman çizelgesi oluşturur: belgeler, tutarlar ve son tarihler.",
    caseNamePh: "Dosya adı, örn. elektrik faturası anlaşmazlığı",
    createCase: "Dosya oluşturun",
    noCases: "Henüz dosya yok. İlk dosyanızı oluşturun, ardından aşağıdaki listeden ona analizler atayın.",
    timeline: "Zaman çizelgesi",
    assignCase: "Dosya",
    noCase: "Dosya yok",
    deleteCase: "Dosyayı silin",
    eventKinds: {
      document: "Belge",
      deadline: "Son tarih",
      amount: "Tutar",
    },
    caseDocs: "belge",
    openDeadlinesLabel: "açık son tarih",
    overdueLabel: "gecikmiş son tarih",
    caseEmpty: "Bu dosya boş. Aşağıdaki listeden ona analizler atayın.",
    negTitle: "Müzakere yardımcısı",
    negSub: "Bu analizden: müzakere konuşma noktaları, nazik bir telefon metni ve ülke paketinizin dilinde hazır bir müzakere e-postası — fiyatı düşürmek, koşulları iyileştirmek veya sözleşmeden çıkmak için.",
    negGoals: {
      reduce_price: "Fiyatı düşürün",
      exit_contract: "Sözleşmeden çıkın",
      better_terms: "Daha iyi koşullar",
    },
    negNote: "Müzakerenize yardımcı olacak bilgiler (isteğe bağlı)",
    negNotePh: "örn. 3 yıldır müşteriyim, 20 € daha ucuz bir teklif buldum…",
    negBtn: "Müzakereyi hazırlayın",
    negBusy: "Hazırlanıyor…",
    talkingPoints: "Konuşma noktalarınız",
    phoneScript: "Telefon metni",
    negEmail: "Pazarlık e-postası",
    fallbackPlan: "Reddederlerse: yedek plan",
    copyScript: "Telefon görüşmesi metnini kopyalayın",
    copyEmail: "E-postayı kopyalayın",
    negNeedSave: "Pazarlık yardımcısı, sahibin Kasasında kayıtlı analiz ister; ziyaretçiler kaydedemez.",
    readAloud: "Özeti dinleyin",
    stopReading: "Okumayı durdurun",
    shareCard: "Aile/WhatsApp için özet kartını kopyalayın",
    shareBtn: "Özeti paylaşın",
    councilTitle: "Ajan Konseyi + Kırmızı Takım",
    councilSub: "Beş uzman ajan bu belgeyi yargılıyor: bir finans analisti, bir hukuki risk avukatı, bir tüketici savunucusu, bir pazarlıkçı ve karşı tarafın size karşı en güçlü tezini savunan düşmanca bir Kırmızı Takım. Ardından baş ajan nihai kararı veriyor.",
    tabCouncil: "Ajan Konseyi",
    tabSim: "Gelecek Simülatörü",
    conveneBtn: "Konseyi toplayın",
    convening: "Konsey oturumda… ajanlar tartışıyor",
    councilRoles: {
      financial: "Finans Analisti",
      legal: "Hukuki Risk Avukatı",
      consumer: "Tüketici Savunucusu",
      negotiator: "Pazarlıkçı",
      redteam: "Kırmızı Takım — size karşı",
    },
    stance: {
      sign: "İmzalayın / kabul edin",
      negotiate: "Önce pazarlık yapın",
      walk_away: "Vazgeçin / itiraz edin",
      caution: "Dikkatli olun",
    },
    concern: "Endişe düzeyi",
    evidence: "Belgeden kanıtlar",
    watchOutLabel: "Temel uyarı",
    chiefTitle: "Baş Ajanın Kararı",
    decision: {
      sign: "İmzalayın / kabul edin",
      negotiate: "İmzalamadan önce pazarlık yapın",
      walk_away: "İmzalamayın — vazgeçin",
    },
    chiefConfidence: "Güven",
    topMoves: "Şimdi yapmanız gereken en önemli 3 hamle",
    redTeamAnswer: "Kırmızı Takımı nasıl etkisiz hâle getirebilirsiniz",
    simTitle: "Gelecek Simülatörü: bu belge size ne kadara mal olacak?",
    simSub: "Üç senaryoya göre 1, 3 ve 5 yıl sonra öngörülen toplam maliyet ve risk: hiçbir şey yapmazsanız, ilk fırsatta iptal eder/itiraz ederseniz ya da pazarlık yaparsanız.",
    simulateBtn: "Simülasyonu çalıştırın",
    simulating: "Önümüzdeki yıllar hesaplanıyor…",
    after1y: "1 yıl sonra",
    after3y: "3 yıl sonra",
    after5y: "5 yıl sonra",
    assumptions: "Sayıların arkasındaki varsayımlar",
    bestScenario: "Sizin için en iyisi",
    maxSaving: "5 yılda maksimum tasarruf",
    keyDates: "Kritik tarihler",
    riskNoteLabel: "Risk",
    simNoNumbers: "Bu senaryoyu dürüstçe hesaplamak için belgede yeterli sayısal veri yok.",
    xrayBtn: "Madde Röntgeni",
    xrayTitle: "Madde Röntgeni",
    xrayLoading: "Madde taranıyor…",
    plainMeaning: "Gerçekte ne anlama geliyor",
    worstCase: "Gerçekçi en kötü durum",
    fairness: "Maddenin adilliği",
    whoBenefits: {
      other_side: "Karşı tarafın yararına",
      user: "Sizin yararınıza",
      both: "İki taraf için de dengeli",
      unclear: "Belirsiz",
    },
    fairerClause: "Ülke paketi dilinizde daha adil bir madde — önermeye hazır",
    proposalNote: "Bunu nasıl önerebilirsiniz",
    copyClause: "Önerilen maddeyi kopyalayın",
    flagshipDisclaimer: "Konsey, simülasyon ve X-Ray, belgenizin metninden üretilen yapay zekâ karar destek araçlarıdır ve hatalı olabilir. Bunlar hukuki veya mali tavsiye değildir; büyük tutarlar veya yüksek risk söz konusuysa bir avukata ya da ülkenizdeki resmi bir tüketici danışma kuruluşuna başvurun.",
    flagshipError: "Bu araç şu anda çalıştırılamadı. Lütfen kısa bir süre sonra tekrar deneyin.",
    mission: "İmzalamadan önce her belgeyi, her dilde anlayın.",
    contactTitle: "İletişim ve yasal bildirim (Impressum)",
    contactBody: "Proje hakkında her türlü soru veya geri bildirim için resmi e-postamıza yazın:",
    ownerLine: "Sahibi ve sorumlu kişi: Malek Alsirreih — Mettmann, Almanya",
    addressLabel: "Yasal posta adresi (Impressum):",
    countryLabel: "Ülke paketi",
    countryHint: "Uygulanacak hukuku, para birimini, olağan son tarihleri ve mektup biçimini size göre uyarlar.",
    countries: {
      de: "Almanya",
      gulf: "Suudi Arabistan / Körfez",
      eu: "AB (genel)",
      us: "ABD",
      uk: "Birleşik Krallık",
    },
    countryDesc: {
      de: "€ · Widerspruch, Kündigung, Einschreiben",
      gulf: "SAR/Körfez para birimleri · Arapça mektuplar, Hicri tarihler",
      eu: "€ · 14 günlük cayma, GDPR",
      us: "USD · eyalet hukuku, taahhütlü posta",
      uk: "GBP · cayma süresi, ombudsman",
    },
    countryNote: "Ülke paketleri yönlendirme amaçlıdır, hukuki tavsiye değildir: yerel hukuk farklılık gösterir ve değişir. Önemli son tarihleri nitelikli bir yerel uzman veya resmi bir tüketici kuruluşuyla doğrulayın.",
    tourBtn: "Rehberli tur",
    tourSkip: "Turu atlayın",
    tourNext: "İleri",
    tourBack: "Geri",
    tourDone: "Kullanmaya başlayın",
    tourSteps: [
      [
        "1 · Herhangi bir belgeyi analiz edin",
        "Metni yapıştırın, bir PDF yükleyin veya bir sözleşmenin, faturanın ya da resmi yazının fotoğrafını çekin. Önce dilinizi ve ülke paketinizi seçin — analiz ikisine de uyar. Kaydetme gizlilik için varsayılan olarak kapalıdır.",
      ],
      [
        "2 · Ajan Konseyi ve Kırmızı Ekip",
        "Bir analizden sonra beş uzman ajan, karşı tarafı savunan düşmanca bir Kırmızı Ekip de dahil olmak üzere belgeyi adeta yargılar. Gelecek Simülatörü, bunun size 1, 3 ve 5 yıl içinde ne kadara mal olabileceğini gösterir.",
      ],
      [
        "3 · Sizi koruyan son tarihler",
        "Sahip için son tarihler kalan gün ve ertelemeyle Kasaya eklenir; ziyaretçiler kaydetmeden telefon uyarısı için takvim (.ics) indirir.",
      ],
      [
        "4 · Göndermeye hazır mektuplar",
        "Ülke paketi biçiminizde resmi bir fesih, itiraz, süre uzatma veya bilgi talebi mektubu oluşturun, [yer tutucuları] gözden geçirin, imzalayın ve gönderim kanıtıyla gönderin.",
      ],
    ] as [string, string][],
    feedbackTitle: "Bu analiz yardımcı oldu mu?",
    feedbackSub: "Ad veya e-posta olmadan puanlayın. Yalnızca yıldızlarınız, isteğe bağlı yorumunuz ve diliniz saklanır — belge metniniz asla. Yorumlar yalnızca sahibe görünür; herkese yalnızca ortalama ve sayı gösterilir.",
    feedbackComment: "İsteğe bağlı yorum", feedbackPh: "Ne belirsiz, yanlış veya eksikti? (isteğe bağlı)",
    feedbackSend: "Geri bildirim gönderin",
    feedbackSending: "Gönderiliyor…",
    feedbackThanks: "Teşekkür ederiz! Geri bildiriminiz sahip için kaydedildi.",
    feedbackNeedRating: "Lütfen önce bir yıldız puanı seçin.",
    starsLabel: "Bu analizi 1 ile 5 yıldız arasında değerlendirin",
    feedbackInboxTitle: "Geri bildirim gelen kutusu (yalnızca sahip)",
    feedbackEmpty: "Henüz geri bildirim yok. Kullanıcıların bir analizden sonra gönderdiği puanlar burada görünecek.",
    feedbackAverage: "Ortalama puan", feedbackCountOne: "gerçek puan", feedbackCountLabel: "gerçek puan", feedbackAlready: "Bu analizi zaten puanladınız. Teşekkürler!",
    trustTitle: "Güven ve şeffaflık",
    trustIntro: "BismarkVault AI, Malek Alsirreih tarafından yürütülen, tek bir küresel misyona sahip, ücretsiz ve kâr amacı gütmeyen bir projedir. Bu sayfa verilerinizin nasıl işlendiğini açıkça anlatır — küçük puntolu yazı oyunları yok.",
    trustDataTitle: "Verileriniz nasıl işlenir",
    trustDataBody: "Analiz ettiğiniz belgeler, sonucu üretmek için işlenir. Kasaya kaydetmek yalnızca sahibine özeldir; sahip kaydetmeyi açarsa analiz, mektuplar ve son tarihler, daha sonra sahibinin onlara dönebilmesi için bu uygulamanın içinde saklanır; sahip Kasada herhangi bir kaydı veya her şeyi istediği zaman silebilir. Kaydetme kapalıysa belge ve sonuç saklanmaz. Geri bildirim yalnızca puanınızı, yorumunuzu, dilinizi ve ülke paketinizi saklar — belge metninizi asla saklamaz. Hiçbir belgeye asla parola veya gizli numaralar yapıştırmayın.",
    trustVaultTitle: "Yalnızca sahibe ait kasa",
    trustVaultBody: "Kaydedilen analizler, mektuplar, son tarihler, dosyalar ve geri bildirim gelen kutusu yalnızca proje sahibi tarafından görülebilir. Diğer ziyaretçiler ücretsiz analizi ve araçları kaydetmeden kullanabilir ve sahibin kasasını okuyamaz.",
    trustNoSellTitle: "Satış yok, ücretlendirme yok, reklam yok",
    trustNoSellBody: "Verileriniz satılmaz, reklam için kullanılmaz ve fiyat, plan veya ödeme duvarı yoktur. Proje bu aşamada kâr amacı gütmez; bu durum bir gün değişirse, önce burada açıkça belirtilecektir.",
    roadmapTitle: "Açık kaynak yol haritası",
    roadmap: [
      "Şimdi: altı arayüz dili, ülke paketleri, rehberli tur ve önce neyin düzeltileceğini öğrenmek için kullanıcı geri bildirimi.",
      "Sırada: belgelerin nasıl işlendiğini herkesin denetleyebilmesi için kaynak kodunu belgeleriyle birlikte açıkça yayımlamak.",
      "Ardından: yerel konuşurlar tarafından gözden geçirilen topluluk çevirileri ve daha fazla ülke paketi.",
      "Her zaman: ücretsiz temel analiz, dürüst sorumluluk reddi beyanları ve yapay zekâ çıktısının hukuki tavsiye olduğu yönünde hiçbir iddia.",
    ],
    newAnalysis: "Yeni analiz",
  },
} as const;

const SAMPLES: Record<"invoice" | "contract" | "letter", { title: string; text: string }> = {
  invoice: {
    title: "Beispielrechnung",
    text: `Rechnung Nr. 2026-1847
Muster Energie GmbH, Beispielstraße 12, 40210 Düsseldorf
Kunde: Max Mustermann, Kundennummer 8841-22
Rechnungsdatum: 02.12.2026
Stromverbrauch November 2026: 412 kWh à 0,34 € = 140,08 €
Grundgebühr: 12,90 €
Mahngebühr (1. Mahnung): 7,50 €
Gesamtbetrag: 160,48 €
Zahlbar bis: 16.12.2026
Bei verspäteter Zahlung berechnen wir Verzugszinsen von 5 % pro Monat sowie eine weitere Mahngebühr von 15,00 € je Mahnung. Erfolgt innerhalb von 14 Tagen nach Fälligkeit keine Zahlung, wird der Anschluss ohne weitere Ankündigung gesperrt; die Entsperrung kostet 89,00 €.`,
  },
  contract: {
    title: "Beispielvertrag",
    text: `Dienstleistungsvertrag zwischen FitLife Studios GmbH (Anbieter) und dem Kunden.
§1 Laufzeit: Der Vertrag beginnt am 01.01.2027 und läuft 24 Monate. Er verlängert sich automatisch um weitere 12 Monate, wenn er nicht spätestens 3 Monate vor Ablauf schriftlich per Einschreiben gekündigt wird.
§2 Beitrag: 49,90 € monatlich, Abbuchung am 1. des Monats. Der Anbieter darf den Beitrag jährlich um bis zu 8 % erhöhen, ohne dass ein Sonderkündigungsrecht besteht.
§3 Aufnahmegebühr: einmalig 79,00 €. Bei Zahlungsverzug: Verzugszinsen 12 % p.a. und 10,00 € je Rücklastschrift.
§4 Haftung: Der Anbieter haftet nur bei Vorsatz. Die Haftung des Kunden für Schäden an Geräten ist unbegrenzt.
§5 Gerichtsstand ist München. Änderungen der AGB gelten als akzeptiert, wenn der Kunde nicht innerhalb von 14 Tagen widerspricht.`,
  },
  letter: {
    title: "Beispiel Behördenbrief",
    text: `Stadt Musterhausen, Amt für Sozialleistungen
Aktenzeichen: 51.2-2026-00931
Datum: 05.12.2026
Sehr geehrte Frau Beispiel,
nach Prüfung Ihrer Unterlagen fordern wir die Rückzahlung von Leistungen in Höhe von 1.240,00 € für den Zeitraum März bis Mai 2026, da sich Ihr Einkommen geändert hat.
Bitte überweisen Sie den Betrag bis spätestens 05.01.2027 auf das angegebene Konto. Bei nicht fristgerechter Zahlung entstehen Säumniszuschläge von 1 % pro angefangenem Monat.
Gegen diesen Bescheid können Sie innerhalb eines Monats nach Bekanntgabe schriftlich Widerspruch einlegen. Der Widerspruch hat keine aufschiebende Wirkung; die Zahlungspflicht bleibt bestehen, sofern keine Aussetzung beantragt und bewilligt wird.`,
  },
};

const SAMPLE_TITLES: Record<Lang, Record<keyof typeof SAMPLES, string>> = {
  ar: { invoice: "فاتورة تجريبية", contract: "عقد تجريبي", letter: "خطاب رسمي تجريبي" },
  en: { invoice: "Sample invoice", contract: "Sample contract", letter: "Sample official letter" },
  de: { invoice: "Beispielrechnung", contract: "Beispielvertrag", letter: "Beispiel Behördenbrief" },
  es: { invoice: "Factura de ejemplo", contract: "Contrato de ejemplo", letter: "Carta oficial de ejemplo" },
  fr: { invoice: "Facture d’exemple", contract: "Contrat d’exemple", letter: "Lettre officielle d’exemple" },
  tr: { invoice: "Örnek fatura", contract: "Örnek sözleşme", letter: "Örnek resmi yazı" },
};
function sampleKeyForTitle(value: string): keyof typeof SAMPLES | null {
  const clean = value.trim();
  for (const titles of Object.values(SAMPLE_TITLES)) {
    for (const [key, title] of Object.entries(titles)) if (title === clean) return key as keyof typeof SAMPLES;
  }
  if (/Beispielrechnung|Sample Invoice/i.test(clean)) return "invoice";
  if (/Beispielvertrag|Sample Contract/i.test(clean)) return "contract";
  if (/Behördenbrief|Sample Official Letter/i.test(clean)) return "letter";
  return null;
}
// Fictional sample only: the sender number and IBAN are deliberately
// invalid placeholders (0000 / DE00 0000 …) so no real-looking phone
// number or checksum-valid account can ever be copied out of the demo.
const SCAM_SAMPLE = `SMS von: 0000
Sehr geehrter Kunde, Ihr Konto bei der MusterBank wurde aus Sicherheitsgründen gesperrt. Verifizieren Sie Ihre Identität innerhalb von 24 Stunden, sonst wird Ihr Konto endgültig geschlossen: http://musterbank-sicherheit-login.example.com
Geben Sie dort Ihre PIN und eine TAN ein. Alternativ überweisen Sie 1,00 € zur Verifizierung auf IBAN DE00 0000 0000 0000 0000 00.
Ihre MusterBank Sicherheitsabteilung`;

const COMPARE_OLD = `FitLife Studios GmbH — Vertrag (alt, 2025)
Beitrag: 39,90 € monatlich. Aufnahmegebühr: keine.
Laufzeit: 12 Monate ab 01.02.2025. Kündigung mit 1 Monat Frist zum Laufzeitende, per E-Mail möglich. Keine automatische Verlängerung; der Vertrag endet automatisch.
Preisgarantie für die gesamte Laufzeit. Getränke-Flatrate inklusive. Haftung des Anbieters nach den gesetzlichen Vorschriften.`;

const COMPARE_NEW = `FitLife Studios GmbH — Vertrag (neu, 2027)
Beitrag: 49,90 € monatlich. Aufnahmegebühr: einmalig 79,00 €.
Laufzeit: 24 Monate ab 01.02.2027. Automatische Verlängerung um 12 Monate, wenn nicht 3 Monate vor Ablauf schriftlich per Einschreiben gekündigt wird.
Der Anbieter darf den Beitrag jährlich um bis zu 8 % erhöhen, ohne Sonderkündigungsrecht. Getränke-Flatrate kostet zusätzlich 9,90 € monatlich. Haftung des Anbieters nur bei Vorsatz.`;

type RedactKind = "iban" | "email" | "phone" | "address" | "id" | "name";

function redactText(input: string): { masked: string; counts: Record<RedactKind, number>; total: number } {
  const counts: Record<RedactKind, number> = { iban: 0, email: 0, phone: 0, address: 0, id: 0, name: 0 };
  let out = input;
  out = out.replace(/\b[A-Z]{2}\d{2}(?:[ ]?\d{4}){2,7}(?:[ ]?\d{1,3})?\b/g, (m) => {
    const compact = m.replace(/ /g, "");
    if (compact.length < 15 || compact.length > 34) return m;
    counts.iban += 1;
    return "[IBAN]";
  });
  out = out.replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, () => {
    counts.email += 1;
    return "[E-Mail]";
  });
  out = out.replace(
    /(Kundennummer|Aktenzeichen|Rechnungsnummer|Vertragsnummer|Steueridentifikationsnummer|Steuer-ID|Personalausweisnummer|Kontonummer|Mitgliedsnummer|Versichertennummer|Kunden-Nr\.?|Vertragsnr\.?)([:\s#]+)([A-Z0-9][A-Z0-9./-]{3,})/gi,
    (_m, label: string, sep: string) => {
      counts.id += 1;
      return `${label}${sep}[Nummer]`;
    },
  );
  out = out.replace(/\b\d{2}\/\d{3}\/\d{5}\b/g, () => {
    counts.id += 1;
    return "[Nummer]";
  });
  out = out.replace(/(?:\+49|0049|0)[\s/-]?\(?\d{2,5}\)?(?:[\s/-]\d{2,}){1,}/g, (m) => {
    const digits = m.replace(/\D/g, "");
    if (digits.length < 9 || digits.length > 15) return m;
    counts.phone += 1;
    return "[Telefon]";
  });
  out = out.replace(/\b\d{9,}\b/g, () => {
    counts.id += 1;
    return "[Nummer]";
  });
  out = out.replace(
    /\b[\p{L}.-]+(?:straße|strasse|str\.|weg|platz|allee|gasse|ring|damm)\s+\d+[a-z]?\b/giu,
    () => {
      counts.address += 1;
      return "[Adresse]";
    },
  );
  out = out.replace(/\b\d{5}\s+[\p{L}-]+/gu, () => {
    counts.address += 1;
    return "[PLZ Ort]";
  });
  out = out.replace(/\b(Herr|Frau|Herrn)\s+[\p{L}-]+(?:\s+[\p{L}-]+)?/gu, (_m, title: string) => {
    counts.name += 1;
    return `${title} [Name]`;
  });
  out = out.replace(
    /\b(Name|Kunde|Kundin|Empfänger|Absender)([:\s]+)[\p{L}-]+(?:\s+[\p{L}-]+){0,2}/gu,
    (_m, label: string, sep: string) => {
      counts.name += 1;
      return `${label}${sep}[Name]`;
    },
  );
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  return { masked: out, counts, total };
}


const ASSISTANT_ARCHIVE_TEXT: Record<Lang, { confirm: string; title: string; note: string; continueBtn: string; cancelBtn: string }> = {
  ar: { confirm: "إعادة التحليل ستنقل محادثة المساعد الحالية إلى أرشيف ظاهر أسفل المساعد ولن تُرسل مع المستند الجديد. متابعة؟", title: "محادثة المساعد السابقة (محفوظة)", note: "حُفظت من التحليل السابق ولا تُستخدم في إجابات المستند الحالي.", continueBtn: "متابعة التحليل", cancelBtn: "إلغاء" },
  en: { confirm: "Re-analysing will move the current assistant conversation to a visible archive below the assistant; it will not be sent with the new document. Continue?", title: "Previous assistant conversation (kept)", note: "Kept from the previous analysis and not used for answers about the current document.", continueBtn: "Continue analysis", cancelBtn: "Cancel" },
  de: { confirm: "Eine neue Analyse verschiebt die aktuelle Assistenten-Unterhaltung in ein sichtbares Archiv unter dem Assistenten; sie wird nicht mit dem neuen Dokument gesendet. Fortfahren?", title: "Frühere Assistenten-Unterhaltung (aufbewahrt)", note: "Aus der früheren Analyse aufbewahrt und nicht für Antworten zum aktuellen Dokument verwendet.", continueBtn: "Analyse fortsetzen", cancelBtn: "Abbrechen" },
  es: { confirm: "Un nuevo análisis moverá la conversación actual del asistente a un archivo visible debajo del asistente; no se enviará con el nuevo documento. ¿Continuar?", title: "Conversación anterior del asistente (guardada)", note: "Guardada del análisis anterior y no se usa para responder sobre el documento actual.", continueBtn: "Continuar análisis", cancelBtn: "Cancelar" },
  fr: { confirm: "Une nouvelle analyse déplacera la conversation actuelle de l’assistant vers une archive visible sous l’assistant ; elle ne sera pas envoyée avec le nouveau document. Continuer ?", title: "Conversation précédente de l’assistant (conservée)", note: "Conservée de l’analyse précédente et non utilisée pour les réponses sur le document actuel.", continueBtn: "Continuer l’analyse", cancelBtn: "Annuler" },
  tr: { confirm: "Yeniden analiz, geçerli asistan görüşmesini asistanın altında görünür bir arşive taşır; yeni belgeyle gönderilmez. Devam edilsin mi?", title: "Önceki asistan görüşmesi (saklandı)", note: "Önceki analizden saklandı ve geçerli belge hakkındaki yanıtlarda kullanılmaz.", continueBtn: "Analize devam et", cancelBtn: "Vazgeç" },
};
const SCAM_TOO_SHORT_TEXT: Record<Lang, string> = {
  ar: "النص قصير جدًا للفحص. الصق الرسالة أو الرابط كاملًا (10 أحرف على الأقل) ثم حاول مرة أخرى.",
  en: "The text is too short to check. Paste the full message or link (at least 10 characters) and try again.",
  de: "Der Text ist zu kurz für eine Prüfung. Fügen Sie die vollständige Nachricht oder den Link ein (mindestens 10 Zeichen) und versuchen Sie es erneut.",
  es: "El texto es demasiado corto para comprobarlo. Pega el mensaje o enlace completo (al menos 10 caracteres) e inténtalo de nuevo.",
  fr: "Le texte est trop court pour être vérifié. Collez le message ou le lien complet (au moins 10 caractères) et réessayez.",
  tr: "Metin kontrol için çok kısa. Mesajın veya bağlantının tamamını yapıştırın (en az 10 karakter) ve yeniden deneyin.",
};

const RESULT_UI_TEXT: Record<Lang, { saveOptional: string; resultLanguageNote: string }> = {
  ar: { saveOptional: "الحفظ في القبو للمالك فقط، وهو اختياري وغير مفعّل افتراضيًا. الزائر يستخدم التحليل دون حفظ.", resultLanguageNote: "عناوين الأقسام والقيم المعروفة تتبع لغة الواجهة؛ أما نص النتيجة الحر فيبقى بلغة التحليل الأصلية." },
  en: { saveOptional: "Vault saving is owner-only, optional and off by default. Visitors analyze without saving.", resultLanguageNote: "Section headings and known values follow the interface language; free result text remains in the original analysis language." },
  de: { saveOptional: "Speichern im Tresor ist nur für den Eigentümer, optional und standardmäßig aus. Besucher analysieren ohne Speicherung.", resultLanguageNote: "Abschnittsüberschriften und bekannte Werte folgen der Oberflächensprache; freier Ergebnistext bleibt in der ursprünglichen Analysesprache." },
  es: { saveOptional: "Guardar en la bóveda es solo para el propietario, opcional y desactivado por defecto. Los visitantes analizan sin guardar.", resultLanguageNote: "Los títulos de sección y los valores conocidos siguen el idioma de la interfaz; el texto libre del resultado permanece en el idioma original del análisis." },
  fr: { saveOptional: "L’enregistrement dans le Coffre est réservé au propriétaire, facultatif et désactivé par défaut. Les visiteurs analysent sans enregistrer.", resultLanguageNote: "Les titres de section et les valeurs connues suivent la langue de l’interface ; le texte libre du résultat reste dans la langue d’analyse d’origine." },
  tr: { saveOptional: "Kasaya kaydetmek yalnızca sahibine özeldir, isteğe bağlıdır ve varsayılan olarak kapalıdır. Ziyaretçiler kaydetmeden analiz eder.", resultLanguageNote: "Bölüm başlıkları ve bilinen değerler arayüz dilini izler; serbest sonuç metni özgün analiz dilinde kalır." },
};

/* Result content is generated in the analysis language. When the UI
   language changes afterwards, known document types and fact labels are
   relabelled locally (no new AI call, no data loss); free text such as
   the summary is preserved exactly as generated. */
const RESULT_LABELS: { aliases: string[]; labels: Record<Lang, string> }[] = [
  { aliases: ["فاتورة", "invoice", "rechnung", "factura", "facture", "fatura"], labels: { ar: "فاتورة", en: "Invoice", de: "Rechnung", es: "Factura", fr: "Facture", tr: "Fatura" } },
  { aliases: ["عقد إيجار", "rental contract", "lease", "mietvertrag", "contrato de alquiler", "contrat de location", "kira sözleşmesi"], labels: { ar: "عقد إيجار", en: "Rental contract", de: "Mietvertrag", es: "Contrato de alquiler", fr: "Contrat de location", tr: "Kira sözleşmesi" } },
  { aliases: ["عقد عمل", "employment contract", "arbeitsvertrag", "contrato de trabajo", "contrat de travail", "iş sözleşmesi"], labels: { ar: "عقد عمل", en: "Employment contract", de: "Arbeitsvertrag", es: "Contrato de trabajo", fr: "Contrat de travail", tr: "İş sözleşmesi" } },
  { aliases: ["عقد", "contract", "vertrag", "contrato", "contrat", "sözleşme"], labels: { ar: "عقد", en: "Contract", de: "Vertrag", es: "Contrato", fr: "Contrat", tr: "Sözleşme" } },
  { aliases: ["خطاب رسمي", "official letter", "behördenbrief", "amtliches schreiben", "carta oficial", "lettre officielle", "resmi yazı"], labels: { ar: "خطاب رسمي", en: "Official letter", de: "Behördenbrief", es: "Carta oficial", fr: "Lettre officielle", tr: "Resmi yazı" } },
  { aliases: ["خطاب", "letter", "brief", "schreiben", "carta", "lettre", "mektup", "yazı"], labels: { ar: "خطاب", en: "Letter", de: "Brief", es: "Carta", fr: "Lettre", tr: "Mektup" } },
  { aliases: ["كشف حساب", "bank statement", "kontoauszug", "extracto bancario", "relevé bancaire", "hesap özeti"], labels: { ar: "كشف حساب", en: "Bank statement", de: "Kontoauszug", es: "Extracto bancario", fr: "Relevé bancaire", tr: "Hesap özeti" } },
  { aliases: ["قسيمة راتب", "payslip", "gehaltsabrechnung", "nómina", "fiche de paie", "maaş bordrosu"], labels: { ar: "قسيمة راتب", en: "Payslip", de: "Gehaltsabrechnung", es: "Nómina", fr: "Fiche de paie", tr: "Maaş bordrosu" } },
  { aliases: ["تأمين", "insurance", "versicherung", "seguro", "assurance", "sigorta"], labels: { ar: "تأمين", en: "Insurance", de: "Versicherung", es: "Seguro", fr: "Assurance", tr: "Sigorta" } },
  { aliases: ["إشعار ضريبي", "tax notice", "steuerbescheid", "notificación fiscal", "avis d’imposition", "vergi bildirimi"], labels: { ar: "إشعار ضريبي", en: "Tax notice", de: "Steuerbescheid", es: "Notificación fiscal", fr: "Avis d’imposition", tr: "Vergi bildirimi" } },
  { aliases: ["تذكير بالدفع", "payment reminder", "mahnung", "recordatorio de pago", "rappel de paiement", "ödeme hatırlatması"], labels: { ar: "تذكير بالدفع", en: "Payment reminder", de: "Mahnung", es: "Recordatorio de pago", fr: "Rappel de paiement", tr: "Ödeme hatırlatması" } },
  { aliases: ["عرض", "offer", "angebot", "oferta", "offre", "teklif"], labels: { ar: "عرض", en: "Offer", de: "Angebot", es: "Oferta", fr: "Offre", tr: "Teklif" } },
  { aliases: ["إيصال", "receipt", "quittung", "recibo", "reçu", "makbuz"], labels: { ar: "إيصال", en: "Receipt", de: "Quittung", es: "Recibo", fr: "Reçu", tr: "Makbuz" } },
  { aliases: ["المبلغ الإجمالي", "total amount", "gesamtbetrag", "importe total", "montant total", "toplam tutar"], labels: { ar: "المبلغ الإجمالي", en: "Total amount", de: "Gesamtbetrag", es: "Importe total", fr: "Montant total", tr: "Toplam tutar" } },
  { aliases: ["المبلغ الإجمالي المستحق", "total amount due", "gesamtbetrag fällig", "importe total a pagar", "montant total dû", "ödenecek toplam tutar"], labels: { ar: "المبلغ الإجمالي المستحق", en: "Total amount due", de: "Gesamtbetrag fällig", es: "Importe total a pagar", fr: "Montant total dû", tr: "Ödenecek toplam tutar" } },
  { aliases: ["مستحق", "due", "fällig", "a pagar", "dû", "vadesi gelen"], labels: { ar: "مستحق", en: "Due", de: "Fällig", es: "A pagar", fr: "Dû", tr: "Vadesi gelen" } },
  { aliases: ["رسوم قطع الخدمة", "disconnection fee", "sperrgebühr", "cargo por desconexión", "frais de coupure", "kesinti ücreti"], labels: { ar: "رسوم قطع الخدمة", en: "Disconnection fee", de: "Sperrgebühr", es: "Cargo por desconexión", fr: "Frais de coupure", tr: "Kesinti ücreti" } },
  { aliases: ["قطع الخدمة", "service disconnection", "anschlusssperrung", "desconexión del servicio", "coupure du service", "hizmet kesintisi"], labels: { ar: "قطع الخدمة", en: "Service disconnection", de: "Anschlusssperrung", es: "Desconexión del servicio", fr: "Coupure du service", tr: "Hizmet kesintisi" } },
  { aliases: ["فوائد التأخير", "default interest", "verzugszinsen", "intereses de demora", "intérêts de retard", "temerrüt faizi"], labels: { ar: "فوائد التأخير", en: "Default interest", de: "Verzugszinsen", es: "Intereses de demora", fr: "Intérêts de retard", tr: "Temerrüt faizi" } },
  { aliases: ["تحقق من الفاتورة", "verify invoice", "rechnung prüfen", "verificar factura", "vérifier la facture", "faturayı doğrulayın"], labels: { ar: "تحقق من الفاتورة", en: "Verify invoice", de: "Rechnung prüfen", es: "Verificar factura", fr: "Vérifier la facture", tr: "Faturayı doğrulayın" } },
  { aliases: ["تحقق من", "verify", "prüfen", "verificar", "vérifier", "doğrulayın"], labels: { ar: "تحقق من", en: "Verify", de: "Prüfen", es: "Verificar", fr: "Vérifier", tr: "Doğrulayın" } },
  { aliases: ["رسوم إعادة التوصيل", "reconnection fee", "entsperrgebühr", "cargo de reconexión", "frais de rétablissement", "yeniden bağlama ücreti"], labels: { ar: "رسوم إعادة التوصيل", en: "Reconnection fee", de: "Entsperrgebühr", es: "Cargo de reconexión", fr: "Frais de rétablissement", tr: "Yeniden bağlama ücreti" } },
  { aliases: ["المبلغ المطلوب", "amount due", "fälliger betrag", "importe a pagar", "montant dû", "ödenecek tutar"], labels: { ar: "المبلغ المطلوب", en: "Amount due", de: "Fälliger Betrag", es: "Importe a pagar", fr: "Montant dû", tr: "Ödenecek tutar" } },
  { aliases: ["آخر موعد للدفع", "payment deadline", "zahlungsfrist", "fecha límite de pago", "date limite de paiement", "ödeme son tarihi"], labels: { ar: "آخر موعد للدفع", en: "Payment deadline", de: "Zahlungsfrist", es: "Fecha límite de pago", fr: "Date limite de paiement", tr: "Ödeme son tarihi" } },
  { aliases: ["رقم الفاتورة", "invoice number", "rechnungsnummer", "número de factura", "numéro de facture", "fatura numarası"], labels: { ar: "رقم الفاتورة", en: "Invoice number", de: "Rechnungsnummer", es: "Número de factura", fr: "Numéro de facture", tr: "Fatura numarası" } },
  { aliases: ["رسوم التأخير", "late fee", "late fees", "verzugskosten", "cargo por retraso", "frais de retard", "gecikme ücreti"], labels: { ar: "رسوم التأخير", en: "Late fee", de: "Verzugskosten", es: "Cargo por retraso", fr: "Frais de retard", tr: "Gecikme ücreti" } },
  { aliases: ["المرسل", "sender", "absender", "remitente", "expéditeur", "gönderen"], labels: { ar: "المرسل", en: "Sender", de: "Absender", es: "Remitente", fr: "Expéditeur", tr: "Gönderen" } },
  { aliases: ["المستلم", "recipient", "empfänger", "destinatario", "destinataire", "alıcı"], labels: { ar: "المستلم", en: "Recipient", de: "Empfänger", es: "Destinatario", fr: "Destinataire", tr: "Alıcı" } },
  { aliases: ["رقم مرجعي", "reference number", "aktenzeichen", "número de referencia", "numéro de référence", "referans numarası"], labels: { ar: "رقم مرجعي", en: "Reference number", de: "Aktenzeichen", es: "Número de referencia", fr: "Numéro de référence", tr: "Referans numarası" } },
  { aliases: ["مهلة الإلغاء", "notice period", "kündigungsfrist", "plazo de preaviso", "délai de préavis", "ihbar süresi"], labels: { ar: "مهلة الإلغاء", en: "Notice period", de: "Kündigungsfrist", es: "Plazo de preaviso", fr: "Délai de préavis", tr: "İhbar süresi" } },
  { aliases: ["مستند", "document", "dokument", "documento", "belge"], labels: { ar: "مستند", en: "Document", de: "Dokument", es: "Documento", fr: "Document", tr: "Belge" } },
  { aliases: ["finance", "financial", "finance center", "financial findings", "المالية", "المركز المالي", "finanzen", "finanzzentrum", "finanzas", "centro financiero", "centre financier", "finans", "finans merkezi"], labels: { ar: "المركز المالي", en: "Finance Center", de: "Finanzzentrum", es: "Centro financiero", fr: "Centre financier", tr: "Finans Merkezi" } },
  { aliases: ["legal", "legal risk", "legal risks", "legal risk radar", "القانونية", "رادار المخاطر القانونية", "rechtlich", "rechtliches risiko radar", "legal risks radar", "radar de riesgos legales", "risques juridiques", "radar des risques juridiques", "hukuki", "hukuki risk radarı"], labels: { ar: "رادار المخاطر القانونية", en: "Legal Risk Radar", de: "Rechtliches Risiko-Radar", es: "Radar de riesgos legales", fr: "Radar des risques juridiques", tr: "Hukuki Risk Radarı" } },
  { aliases: ["actions", "action engine", "suggested actions", "الإجراءات", "محرك الإجراءات", "aktionen", "aktions engine", "acciones", "motor de acciones", "moteur d action", "eylemler", "eylem motoru"], labels: { ar: "محرك الإجراءات", en: "Action Engine", de: "Aktions-Engine", es: "Motor de acciones", fr: "Moteur d’action", tr: "Eylem Motoru" } },
  { aliases: ["summary", "plain language summary", "الملخص", "الملخص بلغة بسيطة", "zusammenfassung", "resumen", "résumé", "özet"], labels: { ar: "الملخص بلغة بسيطة", en: "Plain-language summary", de: "Zusammenfassung in einfacher Sprache", es: "Resumen en lenguaje sencillo", fr: "Résumé en langage simple", tr: "Sade dille özet" } },
  { aliases: ["key facts", "extracted facts", "الحقائق المستخرجة", "extrahierte fakten", "datos extraídos", "éléments extraits", "çıkarılan bilgiler"], labels: { ar: "الحقائق المستخرجة", en: "Extracted facts", de: "Extrahierte Fakten", es: "Datos extraídos", fr: "Éléments extraits", tr: "Çıkarılan bilgiler" } },
  { aliases: ["deadlines", "المهل", "fristen", "plazos", "échéances", "son tarihler"], labels: { ar: "المهل", en: "Deadlines", de: "Fristen", es: "Plazos", fr: "Échéances", tr: "Son tarihler" } },
  { aliases: ["low", "منخفضة", "منخفض", "niedrig", "bajo", "baja", "faible", "düşük"], labels: { ar: "منخفضة", en: "Low", de: "Niedrig", es: "Bajo", fr: "Faible", tr: "Düşük" } },
  { aliases: ["medium", "متوسطة", "متوسط", "mittel", "medio", "media", "moyen", "moyenne", "orta"], labels: { ar: "متوسطة", en: "Medium", de: "Mittel", es: "Medio", fr: "Moyen", tr: "Orta" } },
  { aliases: ["high", "عالية", "عالي", "hoch", "alto", "alta", "élevé", "élevée", "yüksek"], labels: { ar: "عالية", en: "High", de: "Hoch", es: "Alto", fr: "Élevé", tr: "Yüksek" } },
  { aliases: ["unknown", "undetermined", "غير محددة", "غير محدد", "unbestimmt", "desconocido", "indéterminé", "bilinmiyor"], labels: { ar: "غير محددة", en: "Undetermined", de: "Unbestimmt", es: "Indeterminado", fr: "Indéterminé", tr: "Belirsiz" } },
  { aliases: ["critical", "حرجة", "kritisch", "crítico", "critique", "kritik"], labels: { ar: "حرجة", en: "Critical", de: "Kritisch", es: "Crítico", fr: "Critique", tr: "Kritik" } },
  { aliases: ["open", "مفتوح", "offen", "abierto", "ouvert", "açık"], labels: { ar: "مفتوح", en: "Open", de: "Offen", es: "Abierto", fr: "Ouvert", tr: "Açık" } },
  { aliases: ["done", "completed", "منجز", "تم الإنجاز", "erledigt", "completado", "terminé", "tamamlandı"], labels: { ar: "منجز", en: "Done", de: "Erledigt", es: "Completado", fr: "Terminé", tr: "Tamamlandı" } },
  { aliases: ["snoozed", "مؤجل", "zurückgestellt", "pospuesto", "reporté", "ertelendi"], labels: { ar: "مؤجل", en: "Snoozed", de: "Zurückgestellt", es: "Pospuesto", fr: "Reporté", tr: "Ertelendi" } },
  { aliases: ["overdue", "متأخر", "überfällig", "vencido", "en retard", "gecikmiş"], labels: { ar: "متأخر", en: "Overdue", de: "Überfällig", es: "Vencido", fr: "En retard", tr: "Gecikmiş" } },
  { aliases: ["pending", "قيد الانتظار", "ausstehend", "pendiente", "en attente", "bekliyor"], labels: { ar: "قيد الانتظار", en: "Pending", de: "Ausstehend", es: "Pendiente", fr: "En attente", tr: "Bekliyor" } },
  { aliases: ["party", "طرف", "partei", "parte", "partie", "taraf"], labels: { ar: "طرف", en: "Party", de: "Partei", es: "Parte", fr: "Partie", tr: "Taraf" } },
  { aliases: ["amount", "مبلغ", "betrag", "importe", "montant", "tutar"], labels: { ar: "مبلغ", en: "Amount", de: "Betrag", es: "Importe", fr: "Montant", tr: "Tutar" } },
  { aliases: ["date", "تاريخ", "datum", "fecha", "tarih"], labels: { ar: "تاريخ", en: "Date", de: "Datum", es: "Fecha", fr: "Date", tr: "Tarih" } },
  { aliases: ["deadline", "مهلة", "frist", "plazo", "échéance", "son tarih"], labels: { ar: "مهلة", en: "Deadline", de: "Frist", es: "Plazo", fr: "Échéance", tr: "Son tarih" } },
  { aliases: ["reference", "مرجع", "referenz", "referencia", "référence", "referans"], labels: { ar: "مرجع", en: "Reference", de: "Referenz", es: "Referencia", fr: "Référence", tr: "Referans" } },
  { aliases: ["other", "أخرى", "andere", "otro", "autre", "diğer"], labels: { ar: "أخرى", en: "Other", de: "Andere", es: "Otro", fr: "Autre", tr: "Diğer" } },
  { aliases: ["auto", "auto detect", "اكتشاف تلقائي", "automatisch", "automático", "automatique", "otomatik"], labels: { ar: "اكتشاف تلقائي", en: "Auto-detect", de: "Automatisch", es: "Automático", fr: "Automatique", tr: "Otomatik" } },
  { aliases: ["full", "شامل", "umfassend", "completo", "complet", "kapsamlı"], labels: { ar: "شامل", en: "Full", de: "Umfassend", es: "Completo", fr: "Complet", tr: "Kapsamlı" } },
  { aliases: ["now", "الآن", "jetzt", "ahora", "maintenant", "şimdi"], labels: { ar: "الآن", en: "Now", de: "Jetzt", es: "Ahora", fr: "Maintenant", tr: "Şimdi" } },
  { aliases: ["soon", "قريبًا", "bald", "pronto", "bientôt", "yakında"], labels: { ar: "قريبًا", en: "Soon", de: "Bald", es: "Pronto", fr: "Bientôt", tr: "Yakında" } },
  { aliases: ["later", "لاحقًا", "später", "más tarde", "plus tard", "sonra"], labels: { ar: "لاحقًا", en: "Later", de: "Später", es: "Más tarde", fr: "Plus tard", tr: "Sonra" } },
  { aliases: ["تاريخ الاستحقاق", "due date", "fälligkeitsdatum", "fecha de vencimiento", "date d’échéance", "vade tarihi"], labels: { ar: "تاريخ الاستحقاق", en: "Due date", de: "Fälligkeitsdatum", es: "Fecha de vencimiento", fr: "Date d’échéance", tr: "Vade tarihi" } },
  { aliases: ["تاريخ الإصدار", "issue date", "ausstellungsdatum", "fecha de emisión", "date d’émission", "düzenleme tarihi"], labels: { ar: "تاريخ الإصدار", en: "Issue date", de: "Ausstellungsdatum", es: "Fecha de emisión", fr: "Date d’émission", tr: "Düzenleme tarihi" } },
  { aliases: ["رسوم تذكير", "reminder fee", "mahngebühr", "cargo de recordatorio", "frais de rappel", "hatırlatma ücreti"], labels: { ar: "رسوم تذكير", en: "Reminder fee", de: "Mahngebühr", es: "Cargo de recordatorio", fr: "Frais de rappel", tr: "Hatırlatma ücreti" } },
  { aliases: ["فائدة التأخير", "غرامة التأخير", "late interest", "verzugszinsen", "interés de demora", "intérêts de retard", "gecikme faizi"], labels: { ar: "فائدة التأخير", en: "Late interest", de: "Verzugszinsen", es: "Interés de demora", fr: "Intérêts de retard", tr: "Gecikme faizi" } },
  { aliases: ["رقم العميل", "customer number", "kundennummer", "número de cliente", "numéro de client", "müşteri numarası"], labels: { ar: "رقم العميل", en: "Customer number", de: "Kundennummer", es: "Número de cliente", fr: "Numéro de client", tr: "Müşteri numarası" } },
  { aliases: ["اسم العميل", "customer name", "kundenname", "nombre del cliente", "nom du client", "müşteri adı"], labels: { ar: "اسم العميل", en: "Customer name", de: "Kundenname", es: "Nombre del cliente", fr: "Nom du client", tr: "Müşteri adı" } },
  { aliases: ["رقم العقد", "contract number", "vertragsnummer", "número de contrato", "numéro de contrat", "sözleşme numarası"], labels: { ar: "رقم العقد", en: "Contract number", de: "Vertragsnummer", es: "Número de contrato", fr: "Numéro de contrat", tr: "Sözleşme numarası" } },
  { aliases: ["الشركة", "company", "unternehmen", "empresa", "entreprise", "şirket"], labels: { ar: "الشركة", en: "Company", de: "Unternehmen", es: "Empresa", fr: "Entreprise", tr: "Şirket" } },
  { aliases: ["العنوان", "address", "adresse", "dirección", "adres"], labels: { ar: "العنوان", en: "Address", de: "Adresse", es: "Dirección", fr: "Adresse", tr: "Adres" } },
  { aliases: ["الاشتراك", "subscription", "abonnement", "suscripción", "abonnement", "abonelik"], labels: { ar: "الاشتراك", en: "Subscription", de: "Abonnement", es: "Suscripción", fr: "Abonnement", tr: "Abonelik" } },
  { aliases: ["الإيجار", "rent", "miete", "alquiler", "loyer", "kira"], labels: { ar: "الإيجار", en: "Rent", de: "Miete", es: "Alquiler", fr: "Loyer", tr: "Kira" } },
  { aliases: ["الراتب", "salary", "gehalt", "salario", "salaire", "maaş"], labels: { ar: "الراتب", en: "Salary", de: "Gehalt", es: "Salario", fr: "Salaire", tr: "Maaş" } },
  { aliases: ["الضريبة", "tax", "steuer", "impuesto", "impôt", "vergi"], labels: { ar: "الضريبة", en: "Tax", de: "Steuer", es: "Impuesto", fr: "Impôt", tr: "Vergi" } },
  { aliases: ["الرصيد", "balance", "saldo", "solde", "bakiye"], labels: { ar: "الرصيد", en: "Balance", de: "Saldo", es: "Saldo", fr: "Solde", tr: "Bakiye" } },
  { aliases: ["القسط", "installment", "rate", "cuota", "mensualité", "taksit"], labels: { ar: "القسط", en: "Installment", de: "Rate", es: "Cuota", fr: "Mensualité", tr: "Taksit" } },
  { aliases: ["قطع الخدمة", "service cut-off", "sperrung", "corte del servicio", "coupure du service", "hizmet kesintisi"], labels: { ar: "قطع الخدمة", en: "Service cut-off", de: "Sperrung", es: "Corte del servicio", fr: "Coupure du service", tr: "Hizmet kesintisi" } },
  { aliases: ["المصدر داخل المستند", "source in the document", "quelle im dokument", "fuente en el documento", "source dans le document", "belgedeki kaynak"], labels: { ar: "المصدر داخل المستند", en: "Source in the document", de: "Quelle im Dokument", es: "Fuente en el documento", fr: "Source dans le document", tr: "Belgedeki kaynak" } },
  { aliases: ["المُصدر", "المصدر", "issuer", "source", "aussteller", "emisor", "émetteur", "düzenleyen"], labels: { ar: "المُصدر", en: "Issuer", de: "Aussteller", es: "Emisor", fr: "Émetteur", tr: "Düzenleyen" } },
  { aliases: ["العميل", "customer", "client", "kunde", "kundin", "cliente", "müşteri"], labels: { ar: "العميل", en: "Customer", de: "Kunde", es: "Cliente", fr: "Client", tr: "Müşteri" } },
  { aliases: ["المزود", "provider", "anbieter", "proveedor", "fournisseur", "sağlayıcı"], labels: { ar: "المزود", en: "Provider", de: "Anbieter", es: "Proveedor", fr: "Fournisseur", tr: "Sağlayıcı" } },
  { aliases: ["مبلغ الفاتورة الإجمالي", "total invoice amount", "gesamtbetrag der rechnung", "importe total de la factura", "montant total de la facture", "toplam fatura tutarı"], labels: { ar: "مبلغ الفاتورة الإجمالي", en: "Total invoice amount", de: "Gesamtbetrag der Rechnung", es: "Importe total de la factura", fr: "Montant total de la facture", tr: "Toplam fatura tutarı" } },
  { aliases: ["فائدة الدفع المتأخر", "late payment interest", "verzugszinsen bei verspäteter zahlung", "interés por pago tardío", "intérêts de retard de paiement", "geç ödeme faizi"], labels: { ar: "فائدة الدفع المتأخر", en: "Late payment interest", de: "Verzugszinsen", es: "Interés por pago tardío", fr: "Intérêts de retard de paiement", tr: "Geç ödeme faizi" } },
  { aliases: ["رسوم إعادة التوصيل", "reconnection fee", "entsperrgebühr", "cargo de reconexión", "frais de reconnexion", "yeniden bağlantı ücreti"], labels: { ar: "رسوم إعادة التوصيل", en: "Reconnection fee", de: "Entsperrgebühr", es: "Cargo de reconexión", fr: "Frais de reconnexion", tr: "Yeniden bağlantı ücreti" } },
  { aliases: ["قطع تلقائي", "automatic disconnection", "automatische sperrung", "desconexión automática", "coupure automatique", "otomatik kesinti"], labels: { ar: "قطع تلقائي", en: "Automatic disconnection", de: "Automatische Sperrung", es: "Desconexión automática", fr: "Coupure automatique", tr: "Otomatik kesinti" } },
  { aliases: ["رسوم تأخير عالية", "high late fees", "hohe verzugskosten", "cargos altos por retraso", "frais de retard élevés", "yüksek gecikme ücretleri"], labels: { ar: "رسوم تأخير عالية", en: "High late fees", de: "Hohe Verzugskosten", es: "Cargos altos por retraso", fr: "Frais de retard élevés", tr: "Yüksek gecikme ücretleri" } },
  { aliases: ["ادفع الفاتورة", "pay the invoice", "rechnung bezahlen", "pagar la factura", "payer la facture", "faturayı ödeyin"], labels: { ar: "ادفع الفاتورة", en: "Pay the invoice", de: "Rechnung bezahlen", es: "Pagar la factura", fr: "Payer la facture", tr: "Faturayı ödeyin" } },
  { aliases: ["موعد استحقاق الدفع", "payment due date", "fälligkeit der zahlung", "fecha de vencimiento del pago", "date d’échéance du paiement", "ödeme vade tarihi"], labels: { ar: "موعد استحقاق الدفع", en: "Payment due date", de: "Fälligkeit der Zahlung", es: "Fecha de vencimiento del pago", fr: "Date d’échéance du paiement", tr: "Ödeme vade tarihi" } },
  { aliases: ["مهلة القطع", "disconnection deadline", "sperrfrist", "plazo de desconexión", "délai avant coupure", "kesinti son tarihi"], labels: { ar: "مهلة القطع", en: "Disconnection deadline", de: "Sperrfrist", es: "Plazo de desconexión", fr: "Délai avant coupure", tr: "Kesinti son tarihi" } },
  { aliases: ["فاتورة تجريبية", "beispielrechnung", "sample invoice", "factura de ejemplo", "facture d’exemple", "örnek fatura"], labels: { ar: "فاتورة تجريبية", en: "Sample invoice", de: "Beispielrechnung", es: "Factura de ejemplo", fr: "Facture d’exemple", tr: "Örnek fatura" } },
  { aliases: ["عقد تجريبي", "beispielvertrag", "sample contract", "contrato de ejemplo", "contrat d’exemple", "örnek sözleşme"], labels: { ar: "عقد تجريبي", en: "Sample contract", de: "Beispielvertrag", es: "Contrato de ejemplo", fr: "Contrat d’exemple", tr: "Örnek sözleşme" } },
  { aliases: ["خطاب رسمي تجريبي", "beispiel behördenbrief", "sample official letter", "carta oficial de ejemplo", "lettre officielle d’exemple", "örnek resmi yazı"], labels: { ar: "خطاب رسمي تجريبي", en: "Sample official letter", de: "Beispiel Behördenbrief", es: "Carta oficial de ejemplo", fr: "Lettre officielle d’exemple", tr: "Örnek resmi yazı" } },
  { aliases: ["iban", "رقم iban", "رقم الحساب البنكي", "الحساب البنكي", "bank account", "iban number", "kontonummer", "número de cuenta", "numéro de compte", "hesap numarası"], labels: { ar: "IBAN", en: "IBAN", de: "IBAN", es: "IBAN", fr: "IBAN", tr: "IBAN" } },
  { aliases: ["حساب الدفع", "payment account", "zahlungskonto", "cuenta de pago", "compte de paiement", "ödeme hesabı"], labels: { ar: "حساب الدفع", en: "Payment account", de: "Zahlungskonto", es: "Cuenta de pago", fr: "Compte de paiement", tr: "Ödeme hesabı" } },
  { aliases: ["المبلغ المستحق", "المستحق للدفع", "amount payable", "payable amount", "zu zahlender betrag", "importe a pagar total", "montant à payer", "ödenecek toplam"], labels: { ar: "المبلغ المستحق", en: "Amount payable", de: "Zu zahlender Betrag", es: "Importe a pagar", fr: "Montant à payer", tr: "Ödenecek tutar" } },
  { aliases: ["إجمالي الفاتورة", "مبلغ الفاتورة", "invoice total", "invoice amount", "rechnungsbetrag", "importe de la factura", "montant de la facture", "fatura tutarı"], labels: { ar: "إجمالي الفاتورة", en: "Invoice total", de: "Rechnungsbetrag", es: "Importe de la factura", fr: "Montant de la facture", tr: "Fatura tutarı" } },
  { aliases: ["دفع الفاتورة", "pay invoice", "rechnung zahlen", "pagar factura", "payer la facture", "faturayı öde"], labels: { ar: "دفع الفاتورة", en: "Pay the invoice", de: "Rechnung bezahlen", es: "Pagar la factura", fr: "Payer la facture", tr: "Faturayı ödeyin" } },
  { aliases: ["الطرف", "the party", "contracting party", "vertragspartei", "la parte", "la partie", "tarafı"], labels: { ar: "الطرف", en: "Party", de: "Vertragspartei", es: "Parte", fr: "Partie", tr: "Taraf" } },
  { aliases: ["اسم المُصدر", "اسم المصدر", "issuer name", "name of issuer", "ausstellername", "name des ausstellers", "nombre del emisor", "nom de l’émetteur", "düzenleyen adı"], labels: { ar: "اسم المُصدر", en: "Issuer name", de: "Name des Ausstellers", es: "Nombre del emisor", fr: "Nom de l’émetteur", tr: "Düzenleyen adı" } },
  { aliases: ["اسم المستلم", "recipient name", "empfängername", "name des empfängers", "nombre del destinatario", "nom du destinataire", "alıcı adı"], labels: { ar: "اسم المستلم", en: "Recipient name", de: "Name des Empfängers", es: "Nombre del destinatario", fr: "Nom du destinataire", tr: "Alıcı adı" } },
  { aliases: ["تاريخ الفاتورة", "invoice date", "rechnungsdatum", "fecha de la factura", "date de la facture", "fatura tarihi"], labels: { ar: "تاريخ الفاتورة", en: "Invoice date", de: "Rechnungsdatum", es: "Fecha de la factura", fr: "Date de la facture", tr: "Fatura tarihi" } },
  { aliases: ["فترة الخدمة", "service period", "billing period", "leistungszeitraum", "abrechnungszeitraum", "periodo de servicio", "période de service", "hizmet dönemi"], labels: { ar: "فترة الخدمة", en: "Service period", de: "Leistungszeitraum", es: "Periodo de servicio", fr: "Période de service", tr: "Hizmet dönemi" } },
  { aliases: ["المبلغ الصافي", "net amount", "nettobetrag", "importe neto", "montant net", "net tutar"], labels: { ar: "المبلغ الصافي", en: "Net amount", de: "Nettobetrag", es: "Importe neto", fr: "Montant net", tr: "Net tutar" } },
  { aliases: ["ضريبة القيمة المضافة", "vat", "vat amount", "mehrwertsteuer", "mwst", "umsatzsteuer", "iva", "tva", "kdv"], labels: { ar: "ضريبة القيمة المضافة", en: "VAT", de: "Mehrwertsteuer", es: "IVA", fr: "TVA", tr: "KDV" } },
  { aliases: ["نسبة الضريبة", "vat rate", "tax rate", "steuersatz", "mehrwertsteuersatz", "tipo de iva", "taux de tva", "kdv oranı"], labels: { ar: "نسبة الضريبة", en: "VAT rate", de: "Mehrwertsteuersatz", es: "Tipo de IVA", fr: "Taux de TVA", tr: "KDV oranı" } },
  { aliases: ["المبلغ الإجمالي شامل الضريبة", "gross amount", "bruttobetrag", "importe bruto", "montant brut", "brüt tutar"], labels: { ar: "المبلغ الإجمالي شامل الضريبة", en: "Gross amount", de: "Bruttobetrag", es: "Importe bruto", fr: "Montant brut", tr: "Brüt tutar" } },
  { aliases: ["بيانات البنك", "bank details", "bankverbindung", "datos bancarios", "coordonnées bancaires", "banka bilgileri"], labels: { ar: "بيانات البنك", en: "Bank details", de: "Bankverbindung", es: "Datos bancarios", fr: "Coordonnées bancaires", tr: "Banka bilgileri" } },
  { aliases: ["طريقة الدفع", "payment method", "zahlungsart", "zahlungsweise", "método de pago", "mode de paiement", "ödeme yöntemi"], labels: { ar: "طريقة الدفع", en: "Payment method", de: "Zahlungsart", es: "Método de pago", fr: "Mode de paiement", tr: "Ödeme yöntemi" } },
  { aliases: ["صاحب الحساب", "account holder", "kontoinhaber", "titular de la cuenta", "titulaire du compte", "hesap sahibi"], labels: { ar: "صاحب الحساب", en: "Account holder", de: "Kontoinhaber", es: "Titular de la cuenta", fr: "Titulaire du compte", tr: "Hesap sahibi" } },
  { aliases: ["bic", "swift", "bank identifier code"], labels: { ar: "BIC", en: "BIC", de: "BIC", es: "BIC", fr: "BIC", tr: "BIC" } },
  { aliases: ["بداية العقد", "contract start", "start of contract", "vertragsbeginn", "inicio del contrato", "début du contrat", "sözleşme başlangıcı"], labels: { ar: "بداية العقد", en: "Contract start", de: "Vertragsbeginn", es: "Inicio del contrato", fr: "Début du contrat", tr: "Sözleşme başlangıcı" } },
  { aliases: ["نهاية العقد", "contract end", "end of contract", "vertragsende", "fin del contrato", "fin du contrat", "sözleşme bitişi"], labels: { ar: "نهاية العقد", en: "Contract end", de: "Vertragsende", es: "Fin del contrato", fr: "Fin du contrat", tr: "Sözleşme bitişi" } },
  { aliases: ["تاريخ الإنهاء", "termination date", "kündigungsdatum", "fecha de rescisión", "date de résiliation", "fesih tarihi"], labels: { ar: "تاريخ الإنهاء", en: "Termination date", de: "Kündigungsdatum", es: "Fecha de rescisión", fr: "Date de résiliation", tr: "Fesih tarihi" } },
  { aliases: ["تاريخ التجديد", "renewal date", "verlängerungsdatum", "fecha de renovación", "date de renouvellement", "yenileme tarihi"], labels: { ar: "تاريخ التجديد", en: "Renewal date", de: "Verlängerungsdatum", es: "Fecha de renovación", fr: "Date de renouvellement", tr: "Yenileme tarihi" } },
  { aliases: ["الرسم الشهري", "monthly fee", "monatliche gebühr", "monatsgebühr", "cuota mensual", "frais mensuels", "aylık ücret"], labels: { ar: "الرسم الشهري", en: "Monthly fee", de: "Monatliche Gebühr", es: "Cuota mensual", fr: "Frais mensuels", tr: "Aylık ücret" } },
  { aliases: ["رسم لمرة واحدة", "one-time fee", "one time fee", "einmalige gebühr", "cargo único", "frais uniques", "tek seferlik ücret"], labels: { ar: "رسم لمرة واحدة", en: "One-time fee", de: "Einmalige Gebühr", es: "Cargo único", fr: "Frais uniques", tr: "Tek seferlik ücret" } },
  { aliases: ["الخصم", "discount", "rabatt", "descuento", "remise", "indirim"], labels: { ar: "الخصم", en: "Discount", de: "Rabatt", es: "Descuento", fr: "Remise", tr: "İndirim" } },
  { aliases: ["مرجع الدفع", "payment reference", "verwendungszweck", "referencia de pago", "référence de paiement", "ödeme referansı"], labels: { ar: "مرجع الدفع", en: "Payment reference", de: "Verwendungszweck", es: "Referencia de pago", fr: "Référence de paiement", tr: "Ödeme referansı" } },
  { aliases: ["الخصم المباشر", "direct debit", "lastschrift", "domiciliación", "prélèvement automatique", "otomatik ödeme"], labels: { ar: "الخصم المباشر", en: "Direct debit", de: "Lastschrift", es: "Domiciliación", fr: "Prélèvement automatique", tr: "Otomatik ödeme" } },
  { aliases: ["الحد الأدنى لمدة العقد", "minimum term", "mindestlaufzeit", "plazo mínimo", "durée minimale", "asgari süre"], labels: { ar: "الحد الأدنى لمدة العقد", en: "Minimum term", de: "Mindestlaufzeit", es: "Plazo mínimo", fr: "Durée minimale", tr: "Asgari süre" } },
  { aliases: ["التجديد التلقائي", "automatic renewal", "automatische verlängerung", "renovación automática", "renouvellement automatique", "otomatik yenileme"], labels: { ar: "التجديد التلقائي", en: "Automatic renewal", de: "Automatische Verlängerung", es: "Renovación automática", fr: "Renouvellement automatique", tr: "Otomatik yenileme" } },
  { aliases: ["زيادة السعر", "price increase", "preiserhöhung", "aumento de precio", "augmentation de prix", "fiyat artışı"], labels: { ar: "زيادة السعر", en: "Price increase", de: "Preiserhöhung", es: "Aumento de precio", fr: "Augmentation de prix", tr: "Fiyat artışı" } },
  { aliases: ["سعر الفائدة", "interest rate", "zinssatz", "tipo de interés", "taux d’intérêt", "faiz oranı"], labels: { ar: "سعر الفائدة", en: "Interest rate", de: "Zinssatz", es: "Tipo de interés", fr: "Taux d’intérêt", tr: "Faiz oranı" } },
  { aliases: ["الرصيد المتبقي", "remaining balance", "restbetrag", "saldo restante", "solde restant", "kalan bakiye"], labels: { ar: "الرصيد المتبقي", en: "Remaining balance", de: "Restbetrag", es: "Saldo restante", fr: "Solde restant", tr: "Kalan bakiye" } },
  { aliases: ["عنوان المرسل", "sender address", "absenderadresse", "dirección del remitente", "adresse de l’expéditeur", "gönderen adresi"], labels: { ar: "عنوان المرسل", en: "Sender address", de: "Absenderadresse", es: "Dirección del remitente", fr: "Adresse de l’expéditeur", tr: "Gönderen adresi" } },
  { aliases: ["عنوان المستلم", "recipient address", "empfängeradresse", "dirección del destinatario", "adresse du destinataire", "alıcı adresi"], labels: { ar: "عنوان المستلم", en: "Recipient address", de: "Empfängeradresse", es: "Dirección del destinatario", fr: "Adresse du destinataire", tr: "Alıcı adresi" } },
  { aliases: ["اسم الشركة", "company name", "firmenname", "nombre de la empresa", "nom de l’entreprise", "şirket adı"], labels: { ar: "اسم الشركة", en: "Company name", de: "Firmenname", es: "Nombre de la empresa", fr: "Nom de l’entreprise", tr: "Şirket adı" } },
  { aliases: ["الرقم الضريبي", "tax number", "steuernummer", "número fiscal", "numéro fiscal", "vergi numarası"], labels: { ar: "الرقم الضريبي", en: "Tax number", de: "Steuernummer", es: "Número fiscal", fr: "Numéro fiscal", tr: "Vergi numarası" } },
  { aliases: ["رقم ضريبة القيمة المضافة", "vat id", "vat number", "ust-idnr", "umsatzsteuer-identifikationsnummer", "número de iva", "numéro de tva", "kdv numarası"], labels: { ar: "رقم ضريبة القيمة المضافة", en: "VAT ID", de: "USt-IdNr.", es: "Número de IVA", fr: "Numéro de TVA", tr: "KDV numarası" } },
  { aliases: ["رقم الطلب", "order number", "bestellnummer", "número de pedido", "numéro de commande", "sipariş numarası"], labels: { ar: "رقم الطلب", en: "Order number", de: "Bestellnummer", es: "Número de pedido", fr: "Numéro de commande", tr: "Sipariş numarası" } },
  { aliases: ["تاريخ التسليم", "delivery date", "lieferdatum", "fecha de entrega", "date de livraison", "teslim tarihi"], labels: { ar: "تاريخ التسليم", en: "Delivery date", de: "Lieferdatum", es: "Fecha de entrega", fr: "Date de livraison", tr: "Teslim tarihi" } },
  { aliases: ["فترة الضمان", "warranty period", "garantiezeit", "periodo de garantía", "période de garantie", "garanti süresi"], labels: { ar: "فترة الضمان", en: "Warranty period", de: "Garantiezeit", es: "Periodo de garantía", fr: "Période de garantie", tr: "Garanti süresi" } },
];

function normalizeResultLabel(value: string): string {
  return value.toLocaleLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

function localizeKnownResultValue(value: string, lang: Lang): string {
  const normalized = normalizeResultLabel(value);
  if (!normalized) return value;
  const exact = RESULT_LABELS.find((entry) =>
    entry.aliases.some((alias) => normalizeResultLabel(alias) === normalized),
  );
  return exact ? exact.labels[lang] : value.trim();
}

function localizeResultLabel(value: string, lang: Lang): string {
  if (!normalizeResultLabel(value)) return value;
  const exact = localizeKnownResultValue(value, lang);
  if (exact !== value.trim()) return exact;
  // Headings only (short titles): translate known label phrases inside a
  // compound heading, longest alias first, leaving the rest untouched —
  // so "Finance Center — Payment account" follows the interface language
  // instead of mixing Arabic and English in one heading.
  if (value.trim().length > 90) return value.trim();
  let out = value.trim();
  const aliases = RESULT_LABELS.flatMap((entry) =>
    entry.aliases.filter((a) => a.length >= 3).map((a) => ({ a, label: entry.labels[lang] })),
  ).sort((x, y) => y.a.length - x.a.length);
  for (const { a, label } of aliases) {
    const esc = a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    out = out.replace(new RegExp(`(?<![\\p{L}\\p{N}])${esc}(?![\\p{L}\\p{N}])`, "giu"), label);
  }
  return out;
}



const SAVE_TEXT: Record<Lang, { ownerOnly: string; savedOk: string; saveFailed: string; letterGen: string; negGen: string }> = {
  ar: { ownerOnly: "الحفظ في القبو خاص بمالك المشروع فقط، لذلك خيار الحفظ معطّل لك. التحليل والأدوات المجانية تعمل دون حفظ، ومولّدا الرسائل والتفاوض يحتاجان تحليلًا محفوظًا.", savedOk: "حُفظ التحليل في القبو. مولّد الرسائل ومساعد التفاوض مفتوحان الآن أسفل النتيجة.", saveFailed: "طلبت الحفظ لكنه لم يتم: القبو خاص بمالك المشروع. النتيجة أمامك ولم تُحفظ.", letterGen: "مولّد الرسائل", negGen: "مساعد التفاوض" },
  en: { ownerOnly: "Saving to the Vault is owner-only, so the save option is disabled for you. Analysis and the free tools work without saving; the letter and negotiation generators need a saved analysis.", savedOk: "Analysis saved to the Vault. The letter generator and negotiation helper are now open below the result.", saveFailed: "You asked to save, but it did not happen: the Vault is owner-only. Your result is shown and was not saved.", letterGen: "Letter generator", negGen: "Negotiation helper" },
  de: { ownerOnly: "Speichern im Tresor ist nur für den Eigentümer, daher ist die Option für Sie deaktiviert. Analyse und kostenlose Tools funktionieren ohne Speichern; Brief- und Verhandlungsgenerator brauchen eine gespeicherte Analyse.", savedOk: "Analyse im Tresor gespeichert. Briefgenerator und Verhandlungshelfer sind jetzt unter dem Ergebnis geöffnet.", saveFailed: "Speichern wurde angefordert, aber nicht ausgeführt: Der Tresor ist nur für den Eigentümer. Ihr Ergebnis wird gezeigt und wurde nicht gespeichert.", letterGen: "Briefgenerator", negGen: "Verhandlungshelfer" },
  es: { ownerOnly: "Guardar en la bóveda es solo para el propietario, por eso la opción está desactivada para ti. El análisis y las herramientas gratuitas funcionan sin guardar; los generadores de cartas y negociación necesitan un análisis guardado.", savedOk: "Análisis guardado en la bóveda. El generador de cartas y el asistente de negociación están abiertos bajo el resultado.", saveFailed: "Pediste guardar, pero no se guardó: la bóveda es solo para el propietario. Tu resultado se muestra y no se guardó.", letterGen: "Generador de cartas", negGen: "Asistente de negociación" },
  fr: { ownerOnly: "L’enregistrement dans le coffre-fort est réservé au propriétaire, l’option est donc désactivée pour vous. L’analyse et les outils gratuits fonctionnent sans enregistrement ; les générateurs de lettre et de négociation exigent une analyse enregistrée.", savedOk: "Analyse enregistrée dans le coffre-fort. Le générateur de lettre et l’assistant de négociation sont ouverts sous le résultat.", saveFailed: "Vous avez demandé l’enregistrement, mais il n’a pas eu lieu : le coffre-fort est réservé au propriétaire. Votre résultat est affiché et n’a pas été enregistré.", letterGen: "Générateur de lettre", negGen: "Assistant de négociation" },
  tr: { ownerOnly: "Kasaya kaydetmek yalnızca proje sahibine özeldir, bu yüzden kaydetme seçeneği sizin için kapalıdır. Analiz ve ücretsiz araçlar kaydetmeden çalışır; mektup ve pazarlık üreticileri kaydedilmiş analiz ister.", savedOk: "Analiz kasaya kaydedildi. Mektup oluşturucu ve pazarlık yardımcısı sonucun altında açıldı.", saveFailed: "Kaydetmek istediniz ancak olmadı: kasa yalnızca sahibine özeldir. Sonucunuz gösteriliyor ve kaydedilmedi.", letterGen: "Mektup oluşturucu", negGen: "Pazarlık yardımcısı" },
};

/* Deep links: every view has one canonical shareable path (/shield,
   /tools, /vault…). Legacy hash view links (#shield) are still honoured
   on arrival, then replace-redirected to the canonical path so the same
   page never exists as both /shield and /shield#shield. In-page anchors
   such as #bv-letter-generator are not view links and stay untouched. */
const VIEW_SLUG: Record<BvView, string> = {
  analyze: "analyze", history: "vault", tools: "tools", shield: "shield",
  about: "about", developers: "developers", control: "control", money: "money",
  legal: "legal", family: "family", business: "business",
  operations: "operations", sentinel: "sentinel", trust: "trust",
};
function viewFromHash(): BvView | null {
  try {
    const h = window.location.hash.replace(/^#\/?/, "").toLowerCase();
    if (!h) return null;
    if (h === "history") return "history";
    const hit = (Object.entries(VIEW_SLUG) as [BvView, string][]).find(([, v]) => v === h);
    return hit ? hit[0] : null;
  } catch { return null; }
}
/* Path deep links (/tools, /shield, /vault…) are rewritten to the app by
   vercel.json; read the path so the right view opens, not the homepage. */
function canonicalViewPath(view: BvView): string {
  return view === "analyze" ? "/" : `/${VIEW_SLUG[view]}`;
}
function viewFromPath(): BvView | null {
  try {
    const seg = window.location.pathname.replace(/^\/+|\/+$/g, "").split("/")[0]?.toLowerCase() ?? "";
    if (!seg) return null;
    if (seg === "history") return "history";
    const hit = (Object.entries(VIEW_SLUG) as [BvView, string][]).find(([, v]) => v === seg);
    return hit ? hit[0] : null;
  } catch { return null; }
}
const VIEW_TITLES: Record<Lang, Partial<Record<BvView, string>>> = {
  ar: { shield: "الدرع", developers: "المطورون", control: "مركز التحكم والكبح", money: "المال", legal: "القانون والإدارة", family: "العائلة", business: "الأعمال", operations: "العمليات", sentinel: "الحارس", trust: "شبكة الثقة" },
  en: { shield: "Shield", developers: "Developers", control: "Control & Brake Center", money: "Money", legal: "Law & Administration", family: "Family", business: "Business", operations: "Operations", sentinel: "Sentinel", trust: "Trust Network" },
  de: { shield: "Schild", developers: "Entwickler", control: "Kontroll- & Bremszentrum", money: "Geld", legal: "Recht & Verwaltung", family: "Familie", business: "Geschäft", operations: "Abläufe", sentinel: "Wächter", trust: "Vertrauensnetz" },
  es: { shield: "Escudo", developers: "Desarrolladores", control: "Centro de control y freno", money: "Dinero", legal: "Derecho y administración", family: "Familia", business: "Negocios", operations: "Operaciones", sentinel: "Centinela", trust: "Red de confianza" },
  fr: { shield: "Bouclier", developers: "Développeurs", control: "Centre de contrôle et de frein", money: "Argent", legal: "Droit et administration", family: "Famille", business: "Entreprise", operations: "Opérations", sentinel: "Sentinelle", trust: "Réseau de confiance" },
  tr: { shield: "Kalkan", developers: "Geliştiriciler", control: "Kontrol ve Fren Merkezi", money: "Para", legal: "Hukuk ve Yönetim", family: "Aile", business: "İş", operations: "Operasyonlar", sentinel: "Nöbetçi", trust: "Güven Ağı" },
};

const PER_MONTH_TEXT: Record<Lang, string> = {
  ar: "كل شهر", en: "per month", de: "pro Monat", es: "al mes", fr: "par mois", tr: "ayda",
};
const PER_YEAR_TEXT: Record<Lang, string> = {
  ar: "سنويًا", en: "per year", de: "pro Jahr", es: "al año", fr: "par an", tr: "yılda",
};

/* One display convention everywhere a result is shown: amounts are
   "450,00 €" (number, space, € — never €450, 450€, 450 EUR or
   450 يورو mixed into the same result), percentages are "5%" with no
   space and one % sign, and dates are DD.MM.YYYY. Source quotes are
   NOT passed through this — they stay verbatim. */
const MONTH_NAMES: Record<string, number> = {
  january: 1, jan: 1, february: 2, feb: 2, march: 3, mar: 3, april: 4, apr: 4,
  may: 5, june: 6, jun: 6, july: 7, jul: 7, august: 8, aug: 8, september: 9,
  sep: 9, sept: 9, october: 10, oct: 10, november: 11, nov: 11, december: 12, dec: 12,
  januar: 1, februar: 2, märz: 3, mai: 5, juni: 6, juli: 7, oktober: 10, dezember: 12,
  enero: 1, febrero: 2, marzo: 3, abril: 4, mayo: 5, junio: 6, julio: 7,
  agosto: 8, septiembre: 9, octubre: 10, noviembre: 11, diciembre: 12,
  janvier: 1, février: 2, mars: 3, avril: 4, juin: 6, juillet: 7, août: 8,
  septembre: 9, octobre: 10, novembre: 11, décembre: 12,
  ocak: 1, şubat: 2, mart: 3, nisan: 4, mayıs: 5, haziran: 6, temmuz: 7,
  ağustos: 8, eylül: 9, ekim: 10, kasım: 11, aralık: 12,
  "يناير": 1, "فبراير": 2, "مارس": 3, "أبريل": 4, "مايو": 5, "يونيو": 6,
  "يوليو": 7, "أغسطس": 8, "سبتمبر": 9, "أكتوبر": 10, "نوفمبر": 11, "ديسمبر": 12,
};
function groupThousands(intPart: string): string {
  return intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}
function normalizeAmountToken(raw: string): string {
  const t = raw.replace(/\s/g, "");
  // 1,234.56 or 1.234,56 or 1234.56 or 1234,56 or 1234
  let intPart = t, frac = "00";
  const m = t.match(/^([\d.,]+)[.,](\d{2})$/);
  if (m) {
    intPart = (m[1] ?? "").replace(/[.,]/g, "");
    frac = m[2] ?? "00";
  } else {
    intPart = t.replace(/[.,]/g, "");
  }
  if (!/^\d+$/.test(intPart)) return raw;
  return `${groupThousands(intPart)},${frac}`;
}
function groupIbanToken(raw: string): string {
  const compact = raw.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  if (compact.length < 15 || compact.length > 34) return raw;
  return compact.replace(/(.{4})/g, "$1 ").trim();
}
function normalizeDisplayText(value: string, lang: Lang): string {
  if (!value) return value;
  const protectedParts: string[] = [];
  let out = value.replace(/\u00a0/g, " ").replace(
    /https?:\/\/[^\s]+|www\.[^\s]+|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}|\b(?:[a-z0-9-]+\.)+(?:com|de|org|net|top|io|eu|info|xyz|online|site|app|dev|co|me|gov|edu)\b|\b(?:Node\.js|e\.g\.|i\.e\.|z\.B\.|u\.a\.|etc\.)/gi,
    (m) => { protectedParts.push(m); return `\uE000${protectedParts.length - 1}\uE001`; },
  );
  // IBANs always grouped in fours, whether the model returned them
  // compact, hyphenated, lower-case or irregularly spaced.
  out = out.replace(/\b[A-Za-z]{2}\d{2}(?:[\s-]?[A-Za-z0-9]{4}){2,7}(?:[\s-]?[A-Za-z0-9]{1,3})?\b/g,
    (m) => groupIbanToken(m));
  // Arabic-Indic digits in narrative percents/dates read as Western digits.
  out = out.replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x660))
    .replace(/(\d)\u066b(\d)/g, "$1.$2").replace(/(\d)\u066c(?=\d)/g, "$1,");
  out = out
    .replace(/BismarkVaultAI/g, "BismarkVault AI")
    .replace(/([\p{L}\p{N}]):(?=\d)/gu, "$1: ")
    .replace(/\s*·\s*/g, " · ")
    .replace(/(€)(?=[\p{L}])/gu, "$1 ")
    .replace(/(%)\/(?=[\p{L}])/gu, "$1 / ")
    .replace(/([\p{L}])(\d{1,2}\.\d{1,2}\.)/gu, "$1 $2")
    .replace(/([\p{Ll}])(\d+\.(?=[A-ZÄÖÜ]))/gu, "$1 $2");
  out = out.replace(/(\d+(?:[.,]\d+)?)\s*%\s*(?:pro\s+Monat|per\s+month|al\s+mes|par\s+mois|ayda|كل\s+شهر|شهريًا)/gi, `$1% ${PER_MONTH_TEXT[lang]}`);
  out = out.replace(/(\d+(?:[.,]\d+)?)\s*%\s*(?:pro\s+Jahr|per\s+year|al\s+año|par\s+an|yılda|سنويًا)/gi, `$1% ${PER_YEAR_TEXT[lang]}`);
  out = out.replace(/€\s*(\d[\d.,]*)/g, "$1 €");
  out = out.replace(/(\d[\d.,]*)\s*(?:EUR|يورو)\b/g, "$1 €");
  out = out.replace(/\b(?:EUR|يورو)\s*(\d[\d.,]*)/g, "$1 €");
  // One amount shape everywhere: 1.234,56 € (also 450,00 €).
  out = out.replace(/(\d[\d.,]*\d|\d)\s*€/g, (_m, n: string) => `${normalizeAmountToken(n)} €`);
  out = out.replace(/(\d+(?:[.,]\d+)?)\s*(?:٪|percent|per\s*cent|prozent|por\s*ciento|pour\s*cent|yüzde|بالمئة|بالمائة)/gi, "$1%");
  out = out.replace(/(?:٪|%)\s*(\d+(?:[.,]\d+)?)/g, "$1%");
  out = out.replace(/(\d[\d.]*),(\d+)\s*%/g, (_m, intPart: string, frac: string) => `${intPart.replace(/\./g, "")}.${frac}%`).replace(/(%)(?=['’][\p{L}])/gu, "$1 ");
  out = out.replace(/(\d+(?:\.\d+)?)\s+%/g, "$1%");
  // Never glue a percent to neighbouring words: "of 60.8% per", not
  // "of60,8%per". Punctuation stays attached: "60.8%." not "60.8% .".
  out = out.replace(/([\p{L}])(\d+(?:\.\d+)?%)/gu, "$1 $2");
  out = out.replace(/(\d+(?:\.\d+)?%)([\p{L}])/gu, "$1 $2");
  out = out.replace(/(\d+(?:\.\d+)?%)\s+([،؛.:!?؟])/g, "$1$2");
  out = out.replace(/([,;])(?=[\p{L}])/gu, "$1 ");
  // Dates: one shape DD.MM.YYYY (ISO, slashes, month names in six languages).
  out = out.replace(/\b(20\d{2})[-\/](\d{1,2})[-\/](\d{1,2})\b/g,
    (_m, y: string, mo: string, d: string) => `${d.padStart(2, "0")}.${mo.padStart(2, "0")}.${y}`);
  out = out.replace(/\b(\d{1,2})[-\/](\d{1,2})[-\/](20\d{2}|\d{2})\b/g,
    (_m, d: string, mo: string, y: string) => `${d.padStart(2, "0")}.${mo.padStart(2, "0")}.${y.length === 2 ? `20${y}` : y}`);
  out = out.replace(/\b(\d{1,2})\.(\d{1,2})\.(\d{2})\b/g,
    (_m, d: string, mo: string, y: string) => `${d.padStart(2, "0")}.${mo.padStart(2, "0")}.20${y}`);
  const monthAlt = Object.keys(MONTH_NAMES).sort((a, b) => b.length - a.length).join("|");
  out = out.replace(new RegExp(`\\b(\\d{1,2})\\.?\\s+(?:de\\s+)?(${monthAlt})\\s+(?:de\\s+)?(20\\d{2})\\b`, "gi"),
    (_m, d: string, mon: string, y: string) => `${d.padStart(2, "0")}.${String(MONTH_NAMES[mon.toLocaleLowerCase()] ?? 0).padStart(2, "0")}.${y}`);
  out = out.replace(new RegExp(`\\b(${monthAlt})\\s+(\\d{1,2}),?\\s+(20\\d{2})\\b`, "gi"),
    (_m, mon: string, d: string, y: string) => `${d.padStart(2, "0")}.${String(MONTH_NAMES[mon.toLocaleLowerCase()] ?? 0).padStart(2, "0")}.${y}`);
  out = out.replace(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?(${monthAlt})\\.?\\s+(20\\d{2})\\b`, "gi"),
    (_m, d: string, mon: string, y: string) => `${d.padStart(2, "0")}.${String(MONTH_NAMES[mon.toLocaleLowerCase()] ?? 0).padStart(2, "0")}.${y}`);
  out = out.replace(new RegExp(`\\b(${monthAlt})\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(20\\d{2})\\b`, "gi"),
    (_m, mon: string, d: string, y: string) => `${d.padStart(2, "0")}.${String(MONTH_NAMES[mon.toLocaleLowerCase()] ?? 0).padStart(2, "0")}.${y}`);
  out = out.replace(/\b(\d)\.(\d{2})\.(20\d{2})\b/g, "0$1.$2.$3");
  out = out.replace(/\b(\d{2})\.(\d)\.(20\d{2})\b/g, "$1.0$2.$3");
  // Arabic/Latin/digit glue and missing space after punctuation:
  // "المبلغ450" / "450يورو" / "النوع:فاتورة" must read with spaces.
  // Times (12:00), URLs (https://) and decimals stay untouched.
  out = out.replace(/([\u0600-\u06FF])([A-Za-z])/g, "$1 $2");
  out = out.replace(/([A-Za-z])([\u0600-\u06FF])/g, "$1 $2");
  out = out.replace(/([\u0600-\u06FF])(\d)/g, "$1 $2");
  out = out.replace(/(\d)([\u0600-\u06FF])/g, "$1 $2");
  out = out.replace(/(?<=[\p{L}]):(?=[\p{L}])/gu, ": ");
  out = out.replace(/([،؛])(?=\S)/g, "$1 ");
  out = out.replace(/\s+([،؛.:!?؟])/g, "$1");
  out = out.replace(/([.!?؟])(?=[\p{L}])/gu, "$1 ");
  out = out.replace(/([\p{L}\d])\(/gu, "$1 (");
  out = out.replace(/\)([\p{L}\d])/gu, ") $1");
  out = out.replace(/\(\s+/g, "(").replace(/\s+\)/g, ")");
  out = out.replace(/([\u0600-\u06FF])\/(?=[\u0600-\u06FF])/g, "$1 / ");
  out = out.replace(/([\u0600-\u06FF])\/(?=[A-Za-z0-9])/g, "$1 / ");
  out = out.replace(/([A-Za-z0-9])\/(?=[\u0600-\u06FF])/g, "$1 / ");
  out = out.replace(/([\p{L}\d])—(?=[\p{L}\d])/gu, "$1 — ");
  out = out.replace(/([\p{L}\d])–(?=[\p{L}])/gu, "$1 – ");
  out = out.replace(/(بـ)(?=[A-Za-z0-9])/g, "$1 ");
  out = out.replace(/(?<=[\p{L}]);(?=[\p{L}])/gu, "; ");
  out = out.replace(/([\p{L}])(\d{2}\.\d{2}\.20\d{2})/gu, "$1 $2");
  out = out.replace(/(\d{2}\.\d{2}\.20\d{2})([\p{L}])/gu, "$1 $2");
  out = out.replace(/[ \t]{2,}/g, " ");
  out = out.replace(/\uE000(\d+)\uE001/g, (_m, i: string) => protectedParts[Number(i)] ?? "");
  // Free text stays in its original language: no single-word swaps
  // (e.g. High -> عالية) inside a sentence. Headings and known values
  // are localized separately, with the result-language note shown.
  return out;
}

function normalizeMoneyAmount(value: string, lang: Lang): string {
  const trimmed = value.trim();
  if (/^\d[\d.,]*$/.test(trimmed)) return `${normalizeAmountToken(trimmed)} €`;
  return normalizeDisplayText(value, lang);
}

/* German quotations and IBANs inside an Arabic (or any RTL) result stay
   LTR-isolated, and an IBAN never breaks across lines. */
function renderIsolatedText(value: string, lang: Lang) {
  const normalized = normalizeDisplayText(value, lang);
  const parts = normalized.split(/(„[^“]*“|"[^"\n]*"|\b[A-Z]{2}\d{2}(?:[ \u00a0]\d{4}){2,7}(?:[ \u00a0]\d{1,3})?\b)/g);
  return parts.map((part, i) => {
    if (!part) return null;
    const isIban = /^[A-Z]{2}\d{2}/.test(part);
    const isQuote = part.startsWith("„") || part.startsWith('"');
    if (isIban) return <span key={i} dir="ltr" className="bv-iban">{part.replace(/ /g, "\u00a0")}</span>;
    if (isQuote) return <bdi key={i} dir="ltr" className="bv-german-quote">{part}</bdi>;
    return <span key={i}>{part}</span>;
  });
}

function LegalText({ text, lang }: { text: string; lang: Lang }) {
  const dir = lang === "ar" ? "rtl" : "ltr";
  return (
    <div lang={lang} dir={dir}>
      {text.split(/\n\n+/).map((para, i) => (
        <p key={i} className="bv-legal-p mt-2 whitespace-pre-line leading-relaxed text-[var(--dim)]">
          {para.split(/(contact@bismarkvault\.org|https?:\/\/[^\s]+|Malek Alsirreih|BismarkVault AI|OpenRouter|Turso \(EU West\)|EU West|EEA|EWR|AGPL-3\.0|\(Impressum\)|\(AGB\)|\b\d{1,3}(?:[.,]\d{3})*(?:[.,]\d+)?\b)/g).map((part, j) =>
            /^(contact@|https?:|Malek |BismarkVault|OpenRouter|Turso|EU |EEA|EWR|AGPL|\(|\d)/.test(part)
              ? <bdi key={j} dir="ltr">{part}</bdi>
              : <span key={j}>{part}</span>)}
        </p>
      ))}
    </div>
  );
}

function characterCountText(t: (typeof T)[Lang], count: number, lang: Lang): string {
  const locale = { ar: "ar-EG-u-nu-latn", en: "en-US", de: "de-DE", es: "es-ES", fr: "fr-FR", tr: "tr-TR" }[lang];
  const formatted = new Intl.NumberFormat(locale).format(count);
  let noun: string = count === 1 || (lang === "fr" && count === 0) ? t.charOne : t.charOther;
  if (lang === "ar") {
    if (count <= 2) noun = "حرف";
    else if (count <= 10) noun = "أحرف";
    else if (count <= 99) noun = "حرفًا";
    else noun = "حرف";
  }
  return `${formatted} ${noun}`;
}

// Punctuation spacing: build label/value and dot-joined lines as ONE string.
// JSX text between expressions (": ", " · ") can lose its spaces when
// rendered/extracted, gluing e.g. "النوع المكتشف:فاتورة" or "2027·بعد".
function labeledText(label: string, value: string | number): string {
  return `${label.trim()}: ${String(value).trim()}`;
}

function dotJoinedText(parts: (string | number | null | undefined)[]): string {
  return parts
    .map((part) => (part == null ? "" : String(part).trim()))
    .filter(Boolean)
    .join(" · ");
}

function deadlineChipText(t: (typeof T)[Lang], lang: Lang, iso: string): string {
  return dotJoinedText([fmtDate(lang, iso), dueLabel(t, iso, lang)]);
}

function ratingSummaryText(t: (typeof T)[Lang], average: number, count: number): string {
  const label = count === 1 ? t.feedbackCountOne : t.feedbackCountLabel;
  return dotJoinedText([
    labeledText(t.feedbackAverage, `${average.toFixed(1)} / 5`),
    `${count} ${label}`,
  ]);
}

function shareCardText(t: (typeof T)[Lang], title: string, r: Result, lang: Lang = "en"): string {
  const lines = [
    `BismarkVault AI — ${title}`,
    labeledText(t.detected, localizeResultLabel(r.detectedType, lang)),
    labeledText(t.riskScore, t.riskLevels[r.overallRisk]),
    "",
    normalizeDisplayText(r.summary, lang),
  ];
  if (r.suggestedActions.length > 0) {
    lines.push("", `${t.actions}:`);
    for (const a of r.suggestedActions.slice(0, 3)) lines.push(`- ${localizeKnownResultValue(a.title, lang)}`);
  }
  const dated = r.deadlines.filter((d) => d.dueDate);
  if (dated.length > 0) {
    lines.push("", `${t.resultDeadlines}:`);
    for (const d of dated) lines.push(`- ${labeledText(localizeKnownResultValue(d.title, lang), d.dueDate ? fmtDate(lang, d.dueDate) : "")}`);
  }
  lines.push("", t.disclaimer);
  return lines.join("\n");
}

function riskColor(level: string): string {
  if (level === "high") return "var(--danger)";
  if (level === "medium") return "var(--warn)";
  if (level === "low") return "var(--ok)";
  return "var(--dim)";
}

function daysUntil(iso: string): number {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const due = new Date(`${iso}T00:00:00`);
  return Math.round((due.getTime() - today.getTime()) / 86400000);
}

function arabicDayCount(n: number): string {
  if (n === 2) return "يومين";
  if (n >= 3 && n <= 10) return `${n} أيام`;
  if (n >= 11 && n <= 99) return `${n} يومًا`;
  return `${n} يوم`;
}

function dueLabel(t: (typeof T)[Lang], iso: string, lang?: Lang): string {
  const d = daysUntil(iso);
  if (d === 0) return t.dueToday;
  if (d === 1) return t.dueTomorrow;
  if (lang === "ar" && d > 1) return `بعد ${arabicDayCount(d)}`;
  if (lang === "ar" && d < 0) return `متأخر منذ ${arabicDayCount(-d)}`;
  if (d > 1) return t.dueInDays.replace("{n}", String(d));
  return t.overdueDays.replace("{n}", String(-d));
}

const LOCALES: Record<Lang, string> = {
  ar: "ar", en: "en-GB", de: "de-DE", es: "es-ES", fr: "fr-FR", tr: "tr-TR",
};

function fmtDate(_lang: Lang, iso: string): string {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return normalizeDisplayText(iso, _lang);
  return `${m[3]}.${m[2]}.${m[1]}`;
}

function downloadIcs(d: Deadline) {
  const esc = (x: string) => x.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
  const start = d.dueDate.replace(/-/g, "");
  const endDate = new Date(`${d.dueDate}T00:00:00Z`);
  endDate.setUTCDate(endDate.getUTCDate() + 1);
  const end = endDate.toISOString().slice(0, 10).replace(/-/g, "");
  const stamp = new Date().toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
  const ics = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//BismarkVault AI//Fristen//DE",
    "BEGIN:VEVENT", `UID:bismarkvault-deadline-${d.id}@bismarkvault.org`, `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${start}`, `DTEND;VALUE=DATE:${end}`,
    `SUMMARY:${esc(d.title)}`,
    `DESCRIPTION:${esc([d.note ?? "", d.analysisTitle ?? "", "BismarkVault AI"].filter(Boolean).join(" — "))}`,
    "BEGIN:VALARM", "TRIGGER:-P7D", "ACTION:DISPLAY", `DESCRIPTION:${esc(d.title)}`, "END:VALARM",
    "BEGIN:VALARM", "TRIGGER:-P1D", "ACTION:DISPLAY", `DESCRIPTION:${esc(d.title)}`, "END:VALARM",
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `bismarkvault-frist-${d.dueDate}.ics`;
  a.click();
  URL.revokeObjectURL(url);
}

function downloadText(filename: string, content: string) {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function reportText(t: (typeof T)[Lang], title: string, r: Result, lang: Lang = "en"): string {
  const lines: string[] = [
    `BismarkVault AI — ${t.resultTitle}`,
    title,
    `${labeledText(t.detected, localizeResultLabel(r.detectedType, lang))} | ${labeledText(t.riskScore, t.riskLevels[r.overallRisk])}`,
    "",
    `## ${t.summary}`,
    normalizeDisplayText(r.summary, lang),
    "",
    `## ${t.keyFacts}`,
    ...r.keyFacts.map((f) => `- ${labeledText(localizeResultLabel(f.label, lang), normalizeDisplayText(localizeKnownResultValue(f.value, lang), lang))}`),
    "",
    `## ${t.finance}`,
    ...r.financialFindings.map((f) => `- ${localizeResultLabel(f.title, lang)}${f.amount ? ` (${normalizeMoneyAmount(f.amount, lang)})` : ""}: ${normalizeDisplayText(f.detail, lang)}`),
    "",
    `## ${t.legal}`,
    ...r.legalRisks.map(
      (x) => `- [${t.severity[x.severity]}] ${localizeResultLabel(x.title, lang)}: ${normalizeDisplayText(x.detail, lang)}${x.clauseQuote ? `\n  "${x.clauseQuote}"` : ""}`,
    ),
    "",
    `## ${t.actions}`,
    ...r.suggestedActions.map(
      (a) => `- [${t.priority[a.priority]}] ${localizeResultLabel(a.title, lang)}: ${normalizeDisplayText(a.detail, lang)}${a.dueHint ? ` (${normalizeDisplayText(localizeKnownResultValue(a.dueHint, lang), lang)})` : ""}`,
    ),
    "",
    `## ${t.resultDeadlines}`,
    ...r.deadlines.map((d) => `- ${localizeResultLabel(d.title, lang)}: ${d.dueDate ? fmtDate(lang, d.dueDate) : ""} — ${normalizeDisplayText(d.detail, lang)}`),
    "",
    `## ${t.openQ}`,
    ...r.openQuestions.map((q) => `- ${normalizeDisplayText(q, lang)}`),
    "",
    t.disclaimer,
  ];
  return lines.join("\n");
}

// Local, non-tracking dedupe: remember on this device only that this
// analysis was rated (saved id, or a short hash of title + source text).
function ratedKey(current: { id: number | null; title: string; sourceText: string } | null): string {
  if (!current) return "bv-rated:none";
  if (current.id != null) return `bv-rated:${current.id}`;
  let h = 0;
  const seed = `${current.title}\n${current.sourceText.slice(0, 2000)}`;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return `bv-rated:h${h.toString(36)}`;
}


const VIEW_LOADING: Record<Lang, string> = {
  ar: "جارٍ تحميل هذه الصفحة…", en: "Loading this page…", de: "Diese Seite wird geladen…",
  es: "Cargando esta página…", fr: "Chargement de cette page…", tr: "Bu sayfa yükleniyor…",
};
function ViewLoading({ lang }: { lang: Lang }) {
  return (
    <section className="bv-view-loading" role="status" aria-busy="true" aria-live="polite">
      <p className="bv-view-loading-label">{VIEW_LOADING[lang]}</p>
      <div className="bv-view-skeleton" aria-hidden>
        <span className="bv-skeleton-line is-title" />
        <span className="bv-skeleton-line" />
        <span className="bv-skeleton-card" />
        <span className="bv-skeleton-card" />
      </div>
    </section>
  );
}
const VIEW_PRELOAD: Partial<Record<BvView, () => Promise<unknown>>> = {
  shield: () => import("./Shield"),
  developers: () => import("./Developers"),
  control: () => import("./ControlCenter"),
  money: () => import("./Phase2"),
  legal: () => import("./Phase2"),
  family: () => import("./Phase2"),
  business: () => import("./Phase3"),
  operations: () => import("./Phase3"),
  sentinel: () => import("./Phase4"),
  trust: () => import("./Phase4"),
};
function preloadView(view: BvView) {
  const load = VIEW_PRELOAD[view];
  if (load) void load().catch(() => { /* navigation will retry */ });
}

function ModeToggle({ lang, animeMode, setAnimeMode }: { lang: Lang; animeMode: boolean; setAnimeMode: (v: boolean) => void }) {
  return (
    <div className="bv-mode-toggle" role="group" aria-label={ANIME_TEXT[lang].label}>
      <span className="bv-mode-label">{ANIME_TEXT[lang].label}</span>
      <button type="button" aria-pressed={!animeMode} className={!animeMode ? "is-active" : ""} onClick={() => setAnimeMode(false)}>{ANIME_TEXT[lang].formal}</button>
      <button type="button" aria-pressed={animeMode} className={animeMode ? "is-active" : ""} onClick={() => setAnimeMode(true)}>{ANIME_TEXT[lang].anime}</button>
    </div>
  );
}

const SHIELD_LOADING: Record<Lang, string> = {
  ar: "جارٍ تحميل الدرع…", en: "Loading the Shield…", de: "Schild wird geladen…",
  es: "Cargando el escudo…", fr: "Chargement du bouclier…", tr: "Kalkan yükleniyor…",
};

export function App() {
  const queryClient = useQueryClient();
  // Vault access is enforced server-side; the flag arrives with the list.
  // null = access not known yet: never flash the full Vault (or an enabled
  // save option) to a non-owner while the server answer is in flight.
  const [vaultAccess, setVaultAccess] = useState<boolean | null>(null);
  const vaultBlocked = vaultAccess !== true;
  const [lang, setLang] = useState<Lang>(() => {
    try {
      const saved = window.localStorage.getItem("bv-lang");
      return saved === "en" || saved === "de" || saved === "es" || saved === "fr" || saved === "tr" || saved === "ar" ? saved : "en";
    } catch { return "en"; }
  });
  const t = T[lang];
  const [country, setCountry] = useState<Country>(() => {
    try {
      const saved = window.localStorage.getItem("bv-country");
      return saved === "gulf" || saved === "eu" || saved === "us" || saved === "uk" || saved === "de" ? saved : "de";
    } catch { return "de"; }
  });
  useEffect(() => { try { window.localStorage.setItem("bv-lang", lang); } catch { /* private mode */ } }, [lang]);
  useEffect(() => { try { window.localStorage.setItem("bv-country", country); } catch { /* private mode */ } }, [country]);
  // Storm Dragon is the adopted Preview direction and opens by default;
  // Formal remains one tap away and ?anime=0 forces it.
  const [animeMode, setAnimeMode] = useState<boolean>(() => {
    try {
      const q = new URLSearchParams(window.location.search).get("anime");
      if (q === "1") return true;
      if (q === "0") return false;
      return window.localStorage.getItem("bv-storm-dragon-preview") !== "0";
    } catch { return true; }
  });
  useEffect(() => { try { window.localStorage.setItem("bv-storm-dragon-preview", animeMode ? "1" : "0"); } catch { /* private mode */ } }, [animeMode]);
  // Load only the hero artwork for this viewport, in its own chunk, so the
  // main bundle carries neither the desktop nor the mobile image as text.
  const [stormSrc, setStormSrc] = useState<string | null>(null);
  useEffect(() => {
    if (!animeMode) return;
    let live = true;
    const load = () => {
      const mobile = window.matchMedia("(max-width: 760px)").matches;
      const pending = mobile
        ? import("./assets/storm-dragon-mobile").then((m) => m.stormDragonMobile)
        : import("./assets/storm-dragon-desktop").then((m) => m.stormDragonDesktop);
      void pending.then((src) => { if (live) setStormSrc(src); }).catch(() => { /* dark hero surface remains */ });
    };
    load();
    const mq = window.matchMedia("(max-width: 760px)");
    mq.addEventListener("change", load);
    return () => { live = false; mq.removeEventListener("change", load); };
  }, [animeMode]);
  // The guided tour never opens on its own; it starts only from its button.
  const [tourStep, setTourStep] = useState<number | null>(null);
  function closeTour() {
    setTourStep(null);
    try { window.localStorage.setItem("bv-tour-done", "1"); } catch { /* private mode */ }
  }
  // Hero seals are real buttons: each opens the matching proof finding
  // (amount / deadline / delay cost) so the example explains itself.
  function goToProofFinding(index: number) {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById("bv-proof")?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    window.setTimeout(() => {
      document.querySelectorAll<HTMLButtonElement>(".bv-proof-finding")[index]?.click();
    }, reduced ? 0 : 650);
  }
  const [fbAlready, setFbAlready] = useState(false);
  const [fbRating, setFbRating] = useState(0);
  const [fbComment, setFbComment] = useState("");
  const [fbSent, setFbSent] = useState(false);
  const [fbError, setFbError] = useState("");
  const [view, setView] = useState<BvView>(() => viewFromPath() ?? viewFromHash() ?? "analyze");
  const [saveNotice, setSaveNotice] = useState<"" | "saved" | "failed">("");

  // Deep links: keep the canonical path in sync with the view. A pasted
  // legacy #shield / #tools / #vault link opens that view, then this
  // effect rewrites it to /shield, /tools or /vault without a hash.
  useEffect(() => {
    try {
      const anchor = window.location.hash.startsWith("#bv-") && view === "analyze"
        ? window.location.hash
        : "";
      const target = `${canonicalViewPath(view)}${window.location.search}${anchor}`;
      const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
      if (current !== target) {
        window.history.replaceState(null, "", target);
      }
    } catch { /* private mode */ }
  }, [view]);
  // Tab title and document language follow the interface language and
  // view (the English ticker stays English by design; the title does not).
  useEffect(() => {
    try {
      const name = view === "analyze" ? t.navAnalyze
        : view === "tools" ? t.navTools
        : view === "history" ? t.navHistory
        : view === "about" ? t.navAbout
        : VIEW_TITLES[lang][view] ?? "BismarkVault AI";
      document.title = view === "analyze" ? `BismarkVault AI — ${t.heroTitle}` : `${name} — BismarkVault AI`;
      document.documentElement.lang = lang;
      document.documentElement.dir = t.dir;
    } catch { /* private mode */ }
  }, [lang, view, t]);
  useEffect(() => {
    const onHash = () => {
      const v = viewFromHash();
      if (v) {
        setView(v);
        return;
      }
      // In-page result anchors stay in place; any other unknown hash is
      // removed by canonicalising to the current view's path.
      if (!window.location.hash.startsWith("#bv-")) {
        try {
          window.history.replaceState(null, "", `${canonicalViewPath(view)}${window.location.search}`);
        } catch { /* private mode */ }
      }
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [view]);

  // Scene transition: every section starts at its top, except the Analyze
  // nav entry, which must land on the analysis (intake) section itself.
  const firstViewRef = useRef(true);
  const pendingIntakeRef = useRef(false);
  useEffect(() => {
    if (firstViewRef.current) {
      firstViewRef.current = false;
      return;
    }
    pendingIntakeRef.current = false;
    const toTop = () => window.scrollTo({ top: 0, behavior: "auto" });
    toTop();
    const raf = requestAnimationFrame(() => requestAnimationFrame(toTop));
    // Lazy views (Developers from the Vault footer) mount after the first
    // frames; keep landing at the top until the page height settles,
    // unless the reader starts scrolling themselves.
    let cancelled = false;
    const cancel = () => { cancelled = true; };
    window.addEventListener("wheel", cancel, { passive: true, once: true });
    window.addEventListener("touchmove", cancel, { passive: true, once: true });
    window.addEventListener("keydown", cancel, { once: true });
    window.addEventListener("pointerdown", cancel, { passive: true, once: true });
    const timers = [120, 380, 900, 1600].map((ms) =>
      window.setTimeout(() => { if (!cancelled) toTop(); }, ms));
    return () => {
      cancelAnimationFrame(raf);
      timers.forEach((timer) => window.clearTimeout(timer));
      window.removeEventListener("wheel", cancel);
      window.removeEventListener("touchmove", cancel);
      window.removeEventListener("keydown", cancel);
      window.removeEventListener("pointerdown", cancel);
    };
  }, [view]);
  function goAnalyze() {
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    if (view === "analyze") {
      window.scrollTo({ top: 0, behavior });
    } else {
      pendingIntakeRef.current = false;
      setView("analyze");
      requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: "auto" }));
    }
  }
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => {
    const timers: number[] = [];
    timers.push(window.setTimeout(() => preloadView("shield"), 600));
    (["control", "developers", "money", "business", "sentinel"] as BvView[])
      .forEach((v, i) => timers.push(window.setTimeout(() => preloadView(v), 2400 + i * 250)));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, []);
  // Glass top bar condenses into an icon rail once the reader scrolls.
  const [barCompact, setBarCompact] = useState(false);
  useEffect(() => {
    // The shell may scroll an inner container rather than the window, so
    // watch the hero leave the viewport instead of scrollY.
    const strip = document.querySelector(".bv-hero");
    if (!strip || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry) setBarCompact(!entry.isIntersecting && entry.boundingClientRect.top < 0);
      },
      { threshold: 0 },
    );
    io.observe(strip);
    return () => io.disconnect();
  }, []);
  const [title, setTitle] = useState("");
  const [docType, setDocType] = useState<DocType>("auto");
  const [focus, setFocus] = useState<Focus>("full");
  const [text, setText] = useState("");
  const [save, setSave] = useState(false); // Privacy first: saving is opt-in.
  const aiConsent = useAiConsent(); // one session consent for every AI surface
  // Language is presentation only: switching it in either direction must
  // not grant or withdraw consent. The single session consent covers the
  // analysis, result council/assistant and tools until withdrawn.
  function changeLanguage(next: Lang) {
    const translateError = (prev: string) => {
      if (!prev) return prev;
      if (Object.values(RATE_LIMIT_TEXT).includes(prev)) return RATE_LIMIT_TEXT[next];
      const generic = (Object.keys(T) as Lang[]).find((l) => T[l].errorGeneric === prev || prev.startsWith(`${T[l].errorGeneric} (`));
      if (generic) return prev.includes("(") ? `${T[next].errorGeneric} ${prev.slice(prev.indexOf("("))}` : T[next].errorGeneric;
      if (Object.values(AI_CONSENT).some((c) => c.required === prev)) return AI_CONSENT[next].required;
      if (Object.values(ASSISTANT_TEXT).some((c) => c.consentRequired === prev)) return ASSISTANT_TEXT[next].consentRequired;
      return prev;
    };
    setFormError(translateError);
    setToolsError(translateError);
    setAssistantError(translateError);
    setLang(next);
  }
  const [image, setImage] = useState<{ dataBase64: string; mimeType: string; preview: string; name: string } | null>(null);
  const [formError, setFormError] = useState("");
  const [cameraMsg, setCameraMsg] = useState<"" | "opening" | "cancelled" | "failed">("");
  useEffect(() => { setCameraMsg(""); }, [lang, animeMode, view]);
  const cameraTimerRef = useRef<number | null>(null);
  const [current, setCurrent] = useState<{ id: number | null; title: string; result: Result; sourceText: string; resultLanguage: Lang } | null>(null);
  useEffect(() => {
    if (!current) return;
    try {
      if (window.localStorage.getItem(ratedKey(current))) { setFbSent(true); setFbAlready(true); }
    } catch { /* private mode */ }
  }, [current]);
  const [step, setStep] = useState(0);
  const [search, setSearch] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [question, setQuestion] = useState("");
  useEffect(() => {
    setQuestion((prev) => {
      for (const copy of Object.values(ASSISTANT_TEXT)) {
        const idx = copy.suggestions.indexOf(prev as never);
        if (idx >= 0) return ASSISTANT_TEXT[lang].suggestions[idx] ?? prev;
      }
      return prev;
    });
    setTitle((prev) => {
      const key = sampleKeyForTitle(prev);
      return key ? SAMPLE_TITLES[lang][key] : prev;
    });
    setCurrent((prev) => {
      if (!prev) return prev;
      const key = sampleKeyForTitle(prev.title);
      return key ? { ...prev, title: SAMPLE_TITLES[lang][key] } : prev;
    });
  }, [lang]);
  const assistantConsent = aiConsent;
  const [assistantError, setAssistantError] = useState("");
  // Granting the unified session consent at any surface clears stale
  // consent-required errors shown at the other surfaces.
  useEffect(() => {
    if (!aiConsent) return;
    setFormError((prev) => (Object.values(AI_CONSENT).some((c) => c.required === prev) ? "" : prev));
    setAssistantError((prev) => (Object.values(ASSISTANT_TEXT).some((c) => c.consentRequired === prev) ? "" : prev));
  }, [aiConsent]);
  const [assistantMessages, setAssistantMessages] = useState<{ question: string; answer: string; sourceQuote: string | null }[]>([]);
  const [archivedAssistantMessages, setArchivedAssistantMessages] = useState<{ question: string; answer: string; sourceQuote: string | null }[]>([]);
  const [archiveConfirm, setArchiveConfirm] = useState<{ question: string; answer: string; sourceQuote: string | null }[] | null>(null);
  useEffect(() => {
    setAssistantError("");
    setAssistantMessages([]);
    setQuestion("");
  }, [current?.id, current?.title, current?.sourceText]);
  const [sourceKind, setSourceKind] = useState<"text" | "pdf">("text");
  const [pdfInfo, setPdfInfo] = useState<{ name: string; pages: number } | null>(null);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [letterKind, setLetterKind] = useState<LetterKind>("kuendigung");
  const [senderName, setSenderName] = useState("");
  const [senderAddress, setSenderAddress] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [recipientAddress, setRecipientAddress] = useState("");
  const [letterNote, setLetterNote] = useState("");
  const [currentLetter, setCurrentLetter] = useState<Letter | null>(null);
  const [letterCopied, setLetterCopied] = useState(false);
  const [newDeadlineTitle, setNewDeadlineTitle] = useState("");
  const [newDeadlineDate, setNewDeadlineDate] = useState("");
  const [toolsError, setToolsError] = useState("");
  const [scamText, setScamText] = useState("");
  const [scamResult, setScamResult] = useState<ScamResult | null>(null);
  const [scamTooShort, setScamTooShort] = useState(false);
  const [cmpOld, setCmpOld] = useState("");
  const [cmpNew, setCmpNew] = useState("");
  const [cmpResult, setCmpResult] = useState<CompareResult | null>(null);
  const [expText, setExpText] = useState("");
  const [expResult, setExpResult] = useState<ExplainResult | null>(null);
  const [redactInput, setRedactInput] = useState("");
  const [maskedCopied, setMaskedCopied] = useState(false);
  const [subsResult, setSubsResult] = useState<SubsResult | null>(null);
  const [caseTitle, setCaseTitle] = useState("");
  const [selectedCaseId, setSelectedCaseId] = useState<number | null>(null);
  const [negGoal, setNegGoal] = useState<NegGoal>("reduce_price");
  const [negNote, setNegNote] = useState("");
  const [negResult, setNegResult] = useState<NegResult | null>(null);
  const [negCopied, setNegCopied] = useState<"script" | "email" | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const txtInputRef = useRef<HTMLInputElement>(null);
  const imgInputRef = useRef<HTMLInputElement>(null);
  const camInputRef = useRef<HTMLInputElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);

  const history = useQuery({
    queryKey: ["analyses"],
    queryFn: () => api.listAnalyses({ limit: 100 }),
  });
  useEffect(() => {
    if (history.data) setVaultAccess(history.data.vaultAccess);
  }, [history.data]);
  const deadlinesQuery = useQuery({
    queryKey: ["deadlines"],
    queryFn: () => api.listDeadlines({}),
    enabled: !vaultBlocked,
  });
  const lettersQuery = useQuery({
    queryKey: ["letters", current?.id],
    queryFn: () => api.listLetters({ analysisId: current?.id ?? 0 }),
    enabled: current?.id != null && !vaultBlocked,
  });
  const currentDetail = useQuery({
    queryKey: ["analysis", current?.id],
    queryFn: () => api.getAnalysis({ id: current?.id ?? 0 }),
    enabled: current?.id != null && !vaultBlocked,
  });
  const casesQuery = useQuery({
    queryKey: ["cases"],
    queryFn: () => api.listCases({}),
    enabled: !vaultBlocked,
  });
  const feedbackQuery = useQuery({
    queryKey: ["feedback"],
    queryFn: () => api.listFeedback({ limit: 100 }),
    enabled: view === "about",
  });
  const ratingSummaryQuery = useQuery({
    queryKey: ["rating-summary"],
    queryFn: () => api.getRatingSummary({}),
    enabled: current != null,
  });
  const feedbackMut = useMutation({
    mutationFn: () =>
      api.submitFeedback({
        analysisId: current?.id ?? null,
        rating: fbRating,
        comment: fbComment.trim(),
        language: lang,
        country,
      }),
    onSuccess: (data) => {
      setFbSent(true);
      setFbAlready(data.alreadyRated);
      setFbError("");
      try { window.localStorage.setItem(ratedKey(current), "1"); } catch { /* private mode */ }
      queryClient.invalidateQueries({ queryKey: ["feedback"] });
      queryClient.invalidateQueries({ queryKey: ["rating-summary"] });
    },
    onError: () => setFbError(t.errorGeneric),
  });
  const delFeedbackMut = useMutation({
    mutationFn: (id: number) => api.deleteFeedback({ id }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["feedback"] }),
    onError: () => setFormError(t.errorGeneric),
  });
  const timelineQuery = useQuery({
    queryKey: ["timeline", selectedCaseId],
    queryFn: () => api.getCaseTimeline({ caseId: selectedCaseId ?? 0 }),
    enabled: selectedCaseId != null && !vaultBlocked,
  });

  // Server limit rejections carry the 10,000-character marker in every
  // language; show the localized limit message instead of a generic error.
  const limitOrGeneric = (e: unknown) => {
    if (e instanceof Error && /RATE_LIMIT/.test(e.message)) return RATE_LIMIT_TEXT[lang];
    if (e instanceof Error && /10[.,\s]000/.test(e.message)) return documentTooLongMessage(lang);
    const code = e instanceof Error ? e.message.match(/\(([A-Z][A-Z0-9_]+)\)$/)?.[1] : undefined;
    return code ? `${t.errorGeneric} (${code})` : t.errorGeneric;
  };

  const analyze = useMutation({
    onMutate: () => { setCurrent(null); setFormError(""); setSaveNotice(""); },
    mutationFn: (analysisLanguage: Lang) =>
      api.analyzeDocument({
        title: title.trim(),
        docType,
        language: analysisLanguage,
        country,
        focus,
        text,
        image: image ? { dataBase64: image.dataBase64, mimeType: image.mimeType } : null,
        save,
        aiConsent,
        sourceKind: image && text.trim().length < 20 ? "image" : sourceKind,
        pageCount: sourceKind === "pdf" ? pdfInfo?.pages ?? null : null,
      }),
    onSuccess: (data, analysisLanguage) => {
      // Never fail silently: if saving was requested but the Vault is
      // owner-only, say so; if it saved, the generators below are open.
      setSaveNotice(save ? (data.saved ? "saved" : "failed") : "");
      setCurrent({
        id: data.analysis?.id ?? null,
        title: data.analysis?.title ?? (title.trim() || data.result.detectedType),
        result: data.result,
        sourceText: data.analysis?.sourceText ?? text,
        resultLanguage: data.analysis?.language ?? analysisLanguage,
      });
      setCurrentLetter(null);
      setNegResult(null);
      setFbRating(0); setFbComment(""); setFbSent(false); setFbAlready(false); setFbError("");
      queryClient.invalidateQueries({ queryKey: ["analyses"] });
      queryClient.invalidateQueries({ queryKey: ["deadlines"] });
      setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
    },
    onError: (e) => setFormError(limitOrGeneric(e)),
  });

  const genLetter = useMutation({
    mutationFn: () =>
      api.generateLetter({
        analysisId: current?.id ?? 0,
        kind: letterKind,
        language: lang,
        country,
        senderName: senderName.trim(),
        senderAddress: senderAddress.trim(),
        recipientName: recipientName.trim(),
        recipientAddress: recipientAddress.trim(),
        note: letterNote.trim(),
        aiConsent: hasAiConsent(),
      }),
    onSuccess: (data) => {
      setCurrentLetter(data.letter);
      queryClient.invalidateQueries({ queryKey: ["letters", current?.id] });
    },
    onError: () => setFormError(t.errorGeneric),
  });

  const delLetter = useMutation({
    mutationFn: (id: number) => api.deleteLetter({ id }),
    onSuccess: (_d, id) => {
      if (currentLetter?.id === id) setCurrentLetter(null);
      queryClient.invalidateQueries({ queryKey: ["letters", current?.id] });
    },
    onError: () => setFormError(t.errorGeneric),
  });

  const addDeadlineMut = useMutation({
    mutationFn: () =>
      api.addDeadline({ title: newDeadlineTitle.trim(), dueDate: newDeadlineDate, note: "", analysisId: null }),
    onSuccess: () => {
      setNewDeadlineTitle("");
      setNewDeadlineDate("");
      queryClient.invalidateQueries({ queryKey: ["deadlines"] });
    },
    onError: () => setFormError(t.errorGeneric),
  });

  const updateDeadlineMut = useMutation({
    mutationFn: (args: { id: number; status: "open" | "done" | "snoozed" }) =>
      api.updateDeadline({ id: args.id, status: args.status, snoozeDays: 7 }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["deadlines"] }),
    onError: () => setFormError(t.errorGeneric),
  });

  const delDeadlineMut = useMutation({
    mutationFn: (id: number) => api.deleteDeadline({ id }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["deadlines"] }),
    onError: () => setFormError(t.errorGeneric),
  });

  const scamMut = useMutation({
    onMutate: () => setToolsError(""),
    mutationFn: () => api.checkScam({ text: scamText.trim(), language: lang, aiConsent: hasAiConsent() }),
    onSuccess: (data) => setScamResult(data),
    onError: (e) => setToolsError(limitOrGeneric(e)),
  });

  const compareMut = useMutation({
    onMutate: () => setToolsError(""),
    mutationFn: () =>
      api.compareDocuments({
        oldTitle: "",
        newTitle: "",
        oldText: cmpOld.trim(),
        newText: cmpNew.trim(),
        language: lang,
        aiConsent: hasAiConsent(),
      }),
    onSuccess: (data) => setCmpResult(data),
    onError: (e) => setToolsError(limitOrGeneric(e)),
  });

  const explainMut = useMutation({
    onMutate: () => setToolsError(""),
    mutationFn: () => api.explainLetter({ text: expText.trim(), language: lang, aiConsent: hasAiConsent() }),
    onSuccess: (data) => setExpResult(data),
    onError: (e) => setToolsError(limitOrGeneric(e)),
  });

  const subsMut = useMutation({
    onMutate: () => setToolsError(""),
    mutationFn: () => api.findSubscriptions({ language: lang, aiConsent: hasAiConsent() }),
    onSuccess: (data) => setSubsResult(data),
    onError: (e) => setToolsError(limitOrGeneric(e)),
  });

  const negMut = useMutation({
    onMutate: () => setToolsError(""),
    mutationFn: () =>
      api.negotiate({
        analysisId: current?.id ?? 0,
        goal: negGoal,
        language: lang,
        country,
        note: negNote.trim(),
        senderName: senderName.trim(),
        aiConsent: hasAiConsent(),
      }),
    onSuccess: (data) => {
      setNegResult(data);
      queryClient.invalidateQueries({ queryKey: ["letters", current?.id] });
    },
    onError: (e) => setToolsError(limitOrGeneric(e)),
  });

  const createCaseMut = useMutation({
    mutationFn: () => api.createCase({ title: caseTitle.trim() }),
    onSuccess: (data) => {
      setCaseTitle("");
      setSelectedCaseId(data.id);
      queryClient.invalidateQueries({ queryKey: ["cases"] });
    },
    onError: (e) => setToolsError(limitOrGeneric(e)),
  });

  const assignMut = useMutation({
    mutationFn: (args: { analysisId: number; caseId: number | null }) => api.assignAnalysis(args),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cases"] });
      queryClient.invalidateQueries({ queryKey: ["analyses"] });
      queryClient.invalidateQueries({ queryKey: ["timeline", selectedCaseId] });
    },
    onError: (e) => setToolsError(limitOrGeneric(e)),
  });

  const deleteCaseMut = useMutation({
    mutationFn: (id: number) => api.deleteCase({ id }),
    onSuccess: (_d, id) => {
      if (selectedCaseId === id) setSelectedCaseId(null);
      queryClient.invalidateQueries({ queryKey: ["cases"] });
      queryClient.invalidateQueries({ queryKey: ["analyses"] });
    },
    onError: (e) => setToolsError(limitOrGeneric(e)),
  });

  useEffect(() => {
    if (!analyze.isPending) return;
    setStep(0);
    const iv = setInterval(() => setStep((s) => Math.min(s + 1, t.pipeline.length - 1)), 2600);
    return () => clearInterval(iv);
  }, [analyze.isPending, t.pipeline.length]);

  const ask = useMutation({
    onMutate: () => setAssistantError(""),
    mutationFn: (override?: string) => {
      const sendCurrent = current?.id == null || vaultBlocked;
      const history = [
        ...(currentDetail.data?.analysis?.followups ?? []).map((f) => ({ question: f.question.slice(0, 500), answer: f.answer.slice(0, 1500) })),
        ...assistantMessages.map((m) => ({ question: m.question.slice(0, 500), answer: m.answer.slice(0, 1500) })),
      ].slice(-6);
      return api.askDocumentAssistant({
        analysisId: current?.id ?? null,
        question: (override ?? question).trim(),
        language: lang,
        country,
        aiConsent: assistantConsent,
        currentText: sendCurrent ? (current?.sourceText ?? "").slice(0, MAX_FREE_TEXT_CHARS) : "",
        currentResult: sendCurrent ? current?.result ?? null : null,
        history,
      });
    },
    onSuccess: (data, override) => {
      const asked = (override ?? question).trim();
      setQuestion("");
      // Consent persists for this document session only; it resets when the
      // document changes (effect above) and can be withdrawn any time.
      setAssistantError("");
      if (!data.saved) {
        setAssistantMessages((prev) => [...prev, { question: asked, answer: data.answer, sourceQuote: data.sourceQuote }].slice(-12));
      }
      queryClient.invalidateQueries({ queryKey: ["analysis", current?.id] });
    },
    onError: (e) => setAssistantError(limitOrGeneric(e)),
  });

  const del = useMutation({
    mutationFn: (id: number) => api.deleteAnalysis({ id }),
    onSuccess: (_d, id) => {
      setConfirmDeleteId(null);
      if (current?.id === id) { setCurrent(null); setCurrentLetter(null); }
      queryClient.invalidateQueries({ queryKey: ["analyses"] });
      queryClient.invalidateQueries({ queryKey: ["deadlines"] });
    },
    onError: () => setFormError(t.errorGeneric),
  });

  const clear = useMutation({
    mutationFn: () => api.clearHistory({}),
    onSuccess: () => {
      setConfirmClear(false);
      setCurrent(null);
      setCurrentLetter(null);
      setNegResult(null);
      setSelectedCaseId(null);
      queryClient.invalidateQueries({ queryKey: ["cases"] });
      setNegResult(null);
      queryClient.invalidateQueries({ queryKey: ["analyses"] });
      queryClient.invalidateQueries({ queryKey: ["deadlines"] });
    },
    onError: () => setFormError(t.errorGeneric),
  });

  const openSaved = useMutation({
    mutationFn: (id: number) => api.getAnalysis({ id }),
    onSuccess: (data) => {
      const a: Analysis | null = data.analysis;
      if (!a) return;
      setCurrent({ id: a.id, title: a.title, result: a.result, sourceText: a.sourceText ?? "", resultLanguage: a.language });
      setCountry(a.country);
      setFbRating(0); setFbComment(""); setFbSent(false); setFbAlready(false); setFbError("");
      setCurrentLetter(null);
      setNegResult(null);
      setView("analyze");
      setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
    },
    onError: () => setFormError(t.errorGeneric),
  });

  async function onTextFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const content = await file.text();
    if (content.trim().length > MAX_FREE_TEXT_CHARS) {
      setFormError(documentTooLongMessage(lang));
      return;
    }
    setText(content);
        setSourceKind("text");
    setPdfInfo(null);
    if (!title.trim()) setTitle(file.name.replace(/\.[^.]+$/, ""));
    setFormError("");
  }

  useEffect(() => {
    const input = camInputRef.current;
    if (!input) return;
    const onCancel = () => { if (cameraTimerRef.current) window.clearTimeout(cameraTimerRef.current); setCameraMsg("cancelled"); };
    input.addEventListener("cancel", onCancel);
    return () => input.removeEventListener("cancel", onCancel);
  }, [lang]);

  function openCamera() {
    setCameraMsg("opening");
    const input = camInputRef.current;
    if (!input) { setCameraMsg("cancelled"); return; }
    if (cameraTimerRef.current) window.clearTimeout(cameraTimerRef.current);
    cameraTimerRef.current = window.setTimeout(() => {
      setCameraMsg((current) => (current === "opening" ? "cancelled" : current));
    }, 12000);
    try { input.click(); } catch { window.clearTimeout(cameraTimerRef.current); setCameraMsg("cancelled"); }
  }

  async function onImageFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      let dataBase64: string;
      let mimeType: string;
      {
        // Every image is downscaled to a 2,000px longest side: one
        // photographed document within the free two-page limit.
        const url = URL.createObjectURL(file);
        const img = new Image();
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () => reject(new Error("image"));
          img.src = url;
        });
        const scale = Math.min(1, 2000 / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx2d = canvas.getContext("2d");
        if (!ctx2d) throw new Error("canvas");
        ctx2d.fillStyle = "#ffffff";
        ctx2d.fillRect(0, 0, canvas.width, canvas.height);
        ctx2d.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.88);
        dataBase64 = dataUrl.split(",")[1] ?? "";
        mimeType = "image/jpeg";
        URL.revokeObjectURL(url);
      }
      setImage({ dataBase64, mimeType, preview: URL.createObjectURL(file), name: file.name });
      setCameraMsg("");
            setFormError("");
    } catch {
      setCameraMsg("failed");
    }
  }

  async function onPdfFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setPdfBusy(true);
    setFormError("");
    try {
      const { extractText } = await import("unpdf");
      const bytes = new Uint8Array(await file.arrayBuffer());
      const { totalPages, text: extracted } = await extractText(bytes, { mergePages: true });
      if (totalPages > MAX_FREE_PAGES) {
        setFormError(documentTooLongMessage(lang));
        return;
      }
      const cleaned = extracted.replace(/\n{3,}/g, "\n\n").trim();
      if (cleaned.length < 20) {
        setFormError(t.pdfNoText);
        return;
      }
      if (cleaned.length > MAX_FREE_TEXT_CHARS) {
        setFormError(documentTooLongMessage(lang));
        return;
      }
      setText(cleaned);
            setSourceKind("pdf");
      setPdfInfo({ name: file.name, pages: totalPages });
      setImage(null);
      if (!title.trim()) setTitle(file.name.replace(/\.pdf$/i, ""));
    } catch {
      setFormError(t.pdfNoText);
    } finally {
      setPdfBusy(false);
    }
  }

  function startAnalyze() {
    setFormError("");
    if (text.trim().length < 20 && !image) {
      setFormError(t.tooShort);
      return;
    }
    if (!aiConsent) {
      setFormError(AI_CONSENT[lang].required);
      return;
    }
    if (
      text.trim().length > MAX_FREE_TEXT_CHARS ||
      (sourceKind === "pdf" && (pdfInfo?.pages ?? 0) > MAX_FREE_PAGES)
    ) {
      setFormError(documentTooLongMessage(lang));
      return;
    }
    const previousConversation = [
      ...(currentDetail.data?.analysis?.followups ?? []).map((f) => {
        // Saved follow-ups append the verified quote to the answer text;
        // split it back out so the archive shows the full answer and the
        // full source quote, never a truncated or quote-less copy.
        const match = f.answer.match(/\n\nSource: “([\s\S]+)”\s*$/);
        return match
          ? { question: f.question, answer: f.answer.slice(0, match.index).trimEnd(), sourceQuote: match[1] ?? null }
          : { question: f.question, answer: f.answer, sourceQuote: null };
      }),
      ...assistantMessages,
    ];
    if (current && previousConversation.length > 0) {
      // In-page dialog (not window.confirm): testable, styled, localized.
      setArchiveConfirm(previousConversation);
      return;
    }
    analyze.mutate(lang);
  }

  function loadSample(key: keyof typeof SAMPLES) {
    const s = SAMPLES[key];
    setTitle(SAMPLE_TITLES[lang][key]);
    setText(s.text);
        setImage(null);
    setSourceKind("text");
    setPdfInfo(null);
    setFormError("");
  }

  const items = history.data?.items ?? [];
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) => i.title.toLowerCase().includes(q) || i.summary.toLowerCase().includes(q),
    );
  }, [items, search]);
  const stats = useMemo(
    () => ({
      total: items.length,
      high: items.filter((i) => i.overallRisk === "high").length,
      actions: items.reduce((sum, i) => sum + i.actionCount, 0),
    }),
    [items],
  );

  const followups = currentDetail.data?.analysis?.followups ?? [];
  const deadlines = deadlinesQuery.data?.deadlines ?? [];
  const openDeadlineCount = deadlines.filter((d) => d.status === "open").length;
  // In-site deadline alerts: open deadlines due within 7 days (incl. today
  // and tomorrow). No email/push exists — the .ics file carries phone alarms.
  const deadlineAlerts = deadlines.filter(
    (d) => d.status === "open" && daysUntil(d.dueDate) >= 0 && daysUntil(d.dueDate) <= 7,
  );
  const savedLetters = lettersQuery.data?.letters ?? [];
  const cases = casesQuery.data?.cases ?? [];
  const timeline = timelineQuery.data ?? null;
  const redacted = useMemo(() => redactText(redactInput), [redactInput]);

  // Staggered reveal-on-scroll for every module box (transform/opacity only).
  useEffect(() => {
    const els = Array.from(
      document.querySelectorAll<HTMLElement>(
        ".bv-main section[aria-label], .bv-main .bv-module, .bv-main .bv-hero, .bv-main .bv-dash-cell, .bv-main article[class*='border']",
      ),
    );
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || typeof IntersectionObserver === "undefined") {
      els.forEach((el) => el.classList.add("bv-revealed"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("bv-revealed");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.05, rootMargin: "0px 0px -4% 0px" },
    );
    els.forEach((el, i) => {
      if (!el.classList.contains("bv-revealed")) {
        el.classList.add("bv-reveal");
        el.style.animationDelay = `${(i % 5) * 45}ms`;
        io.observe(el);
      }
    });
    return () => io.disconnect();
  }, [view, lang, current?.id]);

  // Guided highlight tour: switch view if needed, scroll box to box, glow it.
  useEffect(() => {
    document.querySelectorAll(".bv-guide-highlight").forEach((el) => el.classList.remove("bv-guide-highlight"));
    if (tourStep === null) return;
    const step = GUIDE_STEPS[tourStep];
    if (!step) return;
    if (view !== step.view) {
      setView(step.view);
      return;
    }
    const timer = window.setTimeout(() => {
      const el = document.querySelector<HTMLElement>(`[data-guide="${step.target}"]`);
      if (!el) return;
      el.classList.add("bv-revealed", "bv-guide-highlight");
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    }, 110);
    return () => window.clearTimeout(timer);
  }, [tourStep, view]);

  return (
    <div dir={t.dir} className={`bv-app min-h-screen text-[var(--text)]${animeMode ? " bv-anime" : ""}`}>
      <SafeAreaTopScrim backgroundColor="var(--bg)" />
      {archiveConfirm !== null && (
        <div className="bv-archive-overlay" data-testid="bv-archive-confirm">
          <div className="bv-archive-dialog" role="alertdialog" aria-modal="true" aria-label={ASSISTANT_ARCHIVE_TEXT[lang].title}>
            <p className="bv-archive-dialog-text">{ASSISTANT_ARCHIVE_TEXT[lang].confirm}</p>
            <div className="bv-archive-dialog-actions">
              <button
                type="button"
                data-testid="bv-archive-continue"
                className="bv-archive-continue"
                onClick={() => {
                  setArchivedAssistantMessages(archiveConfirm);
                  setArchiveConfirm(null);
                  analyze.mutate(lang);
                }}
              >
                {ASSISTANT_ARCHIVE_TEXT[lang].continueBtn}
              </button>
              <button
                type="button"
                data-testid="bv-archive-cancel"
                className="bv-archive-cancel"
                onClick={() => setArchiveConfirm(null)}
              >
                {ASSISTANT_ARCHIVE_TEXT[lang].cancelBtn}
              </button>
            </div>
          </div>
        </div>
      )}

      <header className={`bv-topbar${barCompact ? " is-compact" : ""}`}>
        <div className="bv-topbar-inner">
          <MenuButton lang={lang} open={menuOpen} onClick={() => setMenuOpen(true)} />
          <button type="button" dir="ltr" onClick={() => { setView("analyze"); window.scrollTo({ top: 0, behavior: "smooth" }); }} aria-label="BismarkVault AI" className="bv-brand">
            <span className="bv-brand-mark bv-brand-logo">
              <img src={bismarkVaultLogo} alt="" width={38} height={38} />
            </span>
            <span className="font-display bv-wordmark" dir="ltr">
              {"BismarkVault "}<span className="bv-wordmark-ai text-[var(--accent)]">AI</span>
            </span>
          </button>
          <nav className="bv-nav" aria-label="Main">
            {(
              [
                ["analyze", t.navAnalyze, FileSearch],
                ["shield", { ar: "الدرع", en: "Shield", de: "Schild", es: "Escudo", fr: "Bouclier", tr: "Kalkan" }[lang], ShieldCheck],
                ["tools", t.navTools, Wrench],
                ["history", `${t.navHistory}${openDeadlineCount ? ` · ${openDeadlineCount}` : stats.total ? ` (${stats.total})` : ""}`, History],
                ["developers", { ar: "المطورون", en: "Developers", de: "Entwickler", es: "Desarrolladores", fr: "Développeurs", tr: "Geliştiriciler" }[lang], Code2],
                ["about", { ar: "الثقة", en: "Trust", de: "Vertrauen", es: "Confianza", fr: "Confiance", tr: "Güven" }[lang], Landmark],
              ] as const
            ).map(([v, label, NavIcon]) => (
              <a
                key={v}
                href={canonicalViewPath(v)}
                aria-label={label}
                aria-current={view === v ? "page" : undefined}
                onClick={(e) => { e.preventDefault(); if (v === "analyze") goAnalyze(); else setView(v); }}
                onMouseEnter={() => preloadView(v)}
                onFocus={() => preloadView(v)}
                onTouchStart={() => preloadView(v)}
                className={`bv-nav-link${view === v ? " is-active" : ""}`}
              >
                <NavIcon size={17} aria-hidden className="bv-nav-icon" />
                <span className="bv-nav-label">{label}</span>
              </a>
            ))}
          </nav>
          <div className="bv-lang" role="group" aria-label="Language">
            {(["ar", "en", "de", "es", "fr", "tr"] as Lang[]).map((l) => (
              <button
                key={l}
                type="button"
                aria-label={LANG_NAMES[l]}
                aria-pressed={lang === l}
                onClick={() => changeLanguage(l)}
                className={lang === l ? "is-active" : ""}
              >
                <span className="bv-lang-flag" aria-hidden><LangFlag lang={l} /></span>
                <span>{LANG_NAMES[l]}</span>
              </button>
            ))}
          </div>
        </div>
      </header>
      {menuOpen && (
        <MenuDrawer
          lang={lang}
          view={view}
          historyBadge={openDeadlineCount ? String(openDeadlineCount) : stats.total ? String(stats.total) : ""}
          onClose={() => setMenuOpen(false)}
          onNavigate={(v) => (v === "analyze" ? goAnalyze() : setView(v))}
          onPreload={preloadView}
          onLang={changeLanguage}
          onTour={() => setTourStep(0)}
        />
      )}

      <main className={`bv-main${view === "history" || view === "developers" ? " bv-main-wide" : ""}`}>
        {!vaultBlocked && deadlineAlerts.length > 0 && view !== "history" && (
          <div role="alert" className="bv-deadline-alert">
            <BellRing size={20} color="var(--warn)" aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="font-bold">{DEADLINE_ALERT[lang].title}</p>
              <ul className="mt-1 space-y-0.5 text-sm">
                {deadlineAlerts.slice(0, 3).map((d) => (
                  <li key={d.id}>
                    <bdi>{dotJoinedText([
                      `${d.title} — ${daysUntil(d.dueDate) === 0 ? DEADLINE_ALERT[lang].today : daysUntil(d.dueDate) === 1 ? DEADLINE_ALERT[lang].tomorrow : DEADLINE_ALERT[lang].in7}`,
                      fmtDate(lang, d.dueDate),
                    ])}</bdi>
                  </li>
                ))}
              </ul>
              <p className="mt-1 text-xs leading-relaxed text-[var(--dim)]">{DEADLINE_ALERT[lang].honest}</p>
            </div>
            <button type="button" onClick={() => setView("history")} className="shrink-0 rounded-full border border-[var(--accent)] px-3.5 py-2 text-sm font-bold text-[var(--accent)]">
              {DEADLINE_ALERT[lang].open}
            </button>
          </div>
        )}
        {view === "analyze" && (
          <>
            <NewsTicker />
            <ModeToggle lang={lang} animeMode={animeMode} setAnimeMode={setAnimeMode} />
            <section data-guide="hero" aria-label={t.heroTitle} className="bv-hero bv-scene">
              {animeMode ? (
                <picture className="bv-storm-dragon" aria-hidden>
                  {stormSrc && <img src={stormSrc} alt="" width={1600} height={900} decoding="async" fetchPriority="high" />}
                </picture>
              ) : (
                <img className="bv-hero-watermark" src={bismarkVaultLogo} alt="" aria-hidden width={172} height={254} decoding="async" />
              )}
              <div className="bv-hero-grid">
                <div className="bv-hero-copy">
                  <p className="bv-hero-eyebrow"><span className="bv-hero-eyebrow-dot" aria-hidden /> {t.freeBadge}</p>
                  <p className="bv-free-note">{FREE_NOTE[lang]}</p>
                  <h1>{t.heroTitle}<span className="bv-hero-dot" aria-hidden>.</span></h1>
                  <p className="bv-hero-sub">{t.heroSub}</p>
                  <div className="bv-hero-actions">
                    <button
                      type="button"
                      className="bv-capsule"
                      onClick={() => {
                        const intake = document.querySelector<HTMLElement>('[data-guide="intake"]');
                        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
                        intake?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
                        window.setTimeout(() => intake?.querySelector<HTMLTextAreaElement>("textarea")?.focus({ preventScroll: true }), reduced ? 0 : 650);
                      }}
                    >
                      <span>{t.intakeTitle}</span>
                      <span className="bv-capsule-disc" aria-hidden>{t.dir === "rtl" ? "←" : "→"}</span>
                    </button>
                    <button type="button" className="bv-quiet-link" onClick={() => document.getElementById("bv-proof")?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" })}>
                      <span className="bv-quiet-link-text">{PROOF[lang].see}</span>
                      <span className="bv-quiet-link-arrow" aria-hidden>{t.dir === "rtl" ? "‹" : "›"}</span>
                    </button>
                  </div>
                  <p className="bv-hero-limit"><Info size={15} aria-hidden /> {HERO_LIMIT[lang]}</p>
                </div>
                {animeMode && (
                  <div className="bv-storm-seals" role="group" aria-label={ANIME_TEXT[lang].guardian}>
                    {[
                      { label: PROOF[lang].items[0]?.[0], value: <strong dir="ltr">450,00 €</strong>, action: () => goToProofFinding(0) },
                      { label: PROOF[lang].items[1]?.[0], value: <strong dir="ltr">15.01.2027</strong>, action: () => goToProofFinding(1) },
                      { label: PROOF[lang].items[2]?.[0], value: <strong><bdi dir="ltr">{`+5% ${ANIME_TEXT[lang].perMonth}`}</bdi></strong>, action: () => goToProofFinding(2) },
                      { label: ANIME_TEXT[lang].control, value: <strong>{ANIME_TEXT[lang].yours}</strong>, action: () => setView("control") },
                    ].map((seal) => (
                      <button key={seal.label} type="button" className="bv-storm-seal" onClick={seal.action} aria-label={`${seal.label} — ${PROOF[lang].see}`}>
                        <small>{seal.label}</small>{seal.value}
                      </button>
                    ))}
                    <span className="bv-anime-chip"><ShieldCheck size={15} aria-hidden /> {ANIME_TEXT[lang].protectedDoc}</span>
                    <span className="bv-anime-name">{ANIME_TEXT[lang].guardian}</span>
                  </div>
                )}
                <div
                  className="bv-hero-stage"
                  aria-hidden
                  onPointerMove={(e) => {
                    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
                    const r = e.currentTarget.getBoundingClientRect();
                    e.currentTarget.style.setProperty("--bv-tilt-x", (((e.clientX - r.left) / r.width) - 0.5).toFixed(3));
                    e.currentTarget.style.setProperty("--bv-tilt-y", (((e.clientY - r.top) / r.height) - 0.5).toFixed(3));
                  }}
                  onPointerLeave={(e) => {
                    e.currentTarget.style.setProperty("--bv-tilt-x", "0");
                    e.currentTarget.style.setProperty("--bv-tilt-y", "0");
                  }}
                >
                  <span className="bv-hero-orbit" />
                  <span className="bv-hero-orbit bv-hero-orbit-b" />
                  <div className="bv-hero-doc" dir="ltr">
                    <div className="bv-hero-doc-head">
                      <img src={bismarkVaultLogo} alt="" width={26} height={34} />
                      <span>BismarkVault AI</span>
                      <i />
                    </div>
                    {PROOF_LINES.map((line, i) => (
                      <p key={line} className={`bv-hero-doc-line${i === 0 ? " is-title" : ""}${i === 3 ? " is-hot" : ""}`}>{line}</p>
                    ))}
                    <span className="bv-hero-scan" />
                    <span className="bv-hero-doc-seal"><ShieldCheck size={17} aria-hidden /></span>
                  </div>
                  <div className="bv-hero-chip bv-hero-chip-a">
                    <small>{PROOF[lang].items[0]?.[0]}</small>
                    <strong dir="ltr">450,00 €</strong>
                  </div>
                  <div className="bv-hero-chip bv-hero-chip-b">
                    <small>{PROOF[lang].items[1]?.[0]}</small>
                    <strong dir="ltr">15.01.2027</strong>
                  </div>
                  <div className="bv-hero-chip bv-hero-chip-c">
                    <small>{PROOF[lang].items[2]?.[0]}</small>
                    <strong><bdi dir="ltr">{`+5% ${ANIME_TEXT[lang].perMonth}`}</bdi></strong>
                  </div>
                </div>
              </div>
              <div className="bv-scene-index" aria-hidden><span>01</span><i /><span>04</span></div>
            </section>
            {animeMode && (
              <div className="bv-anime-stop">
                <span className="bv-anime-stop-icon" aria-hidden><Ban size={22} /></span>
                <div className="min-w-0 flex-1">
                  <p className="bv-anime-stop-title">{ANIME_TEXT[lang].emergency}</p>
                  <p className="bv-anime-stop-sub">{ANIME_TEXT[lang].emergencySub}</p>
                </div>
                <button type="button" onMouseEnter={() => preloadView("control")} onFocus={() => preloadView("control")} onTouchStart={() => preloadView("control")} onClick={() => setView("control")}>{ANIME_TEXT[lang].stop}</button>
              </div>
            )}
            <div data-guide="proof" className="bv-scene bv-scene-proof">
              <div className="bv-scene-index" aria-hidden><span>02</span><i /><span>04</span></div>
              <ProofExample lang={lang} onUse={() => {
                loadSample("invoice");
                document.querySelector<HTMLElement>('[data-guide="intake"]')?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
              }} />
            </div>
            <div className="bv-scene bv-scene-gray">
            <div className="bv-scene-index" aria-hidden><span>03</span><i /><span>04</span></div>
            <section data-guide="intake" aria-label={t.intakeTitle} className="bv-composer">
              <h2 className="flex items-center gap-2 text-lg font-bold">
                <FileText size={20} color="var(--accent)" aria-hidden /> {t.intakeTitle}
              </h2>
              <ModuleNote id="intake" lang={lang} />

              <label className="mt-4 block text-sm font-semibold">
                {t.pasteLabel}
                <textarea
                  dir="auto"
                  aria-label={t.pasteLabel}
                  value={text}
                  {...FIELDS.analyzeDocument.text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={t.pastePh}
                  rows={9}
                  className="bv-doc-text mt-1.5 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 font-normal leading-relaxed"
                />
              </label>
              <p className="mt-1 text-end text-xs tabular-nums text-[var(--dim)]">
                <bdi>{characterCountText(t, text.length, lang)}</bdi>
              </p>

              {image && (
                <div className="mt-2 flex items-center gap-3 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-2.5">
                  <img src={image.preview} alt={image.name} className="h-24 w-24 shrink-0 rounded-md object-cover" />
                  <p className="min-w-0 flex-1 truncate text-sm">{image.name}</p>
                  <button
                    type="button"
                    aria-label={t.retakePhoto}
                    onClick={openCamera}
                    className="flex min-h-11 items-center gap-2 rounded-full border border-[var(--accent)] px-3.5 py-2 text-sm font-bold text-[var(--accent)]"
                  >
                    <Camera size={16} aria-hidden /> {t.retakePhoto}
                  </button>
                  <button
                    type="button"
                    aria-label={t.removeImg}
                    onClick={() => setImage(null)}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--border)]"
                  >
                    <X size={16} aria-hidden />
                  </button>
                </div>
              )}

              <div className="bv-upload-actions mt-3 grid gap-2 min-[480px]:grid-cols-2">
                <button
                  type="button"
                  onClick={() => txtInputRef.current?.click()}
                  className="flex min-h-11 justify-center text-center leading-snug items-center gap-2 rounded-full border border-[var(--border)] px-3.5 py-2 text-sm font-semibold"
                >
                  <Upload size={16} aria-hidden /> {t.uploadTxt}
                </button>
                <button
                  type="button"
                  disabled={pdfBusy}
                  onClick={() => pdfInputRef.current?.click()}
                  className="flex min-h-11 justify-center text-center leading-snug items-center gap-2 rounded-full border border-[var(--accent)] px-3.5 py-2 text-sm font-bold text-[var(--accent)] disabled:opacity-60"
                >
                  <FileUp size={16} aria-hidden /> {pdfBusy ? t.pdfReading : t.uploadPdf}
                </button>
                <button
                  type="button"
                  onClick={openCamera}
                  className="flex min-h-11 justify-center text-center leading-snug items-center gap-2 rounded-full border border-[var(--accent)] bg-[var(--accent)] px-4 py-2 text-sm font-bold text-[var(--on-accent)]"
                >
                  <Camera size={18} aria-hidden /> {t.cameraDoc}
                </button>
                <button
                  type="button"
                  onClick={() => imgInputRef.current?.click()}
                  className="flex min-h-11 justify-center text-center leading-snug items-center gap-2 rounded-full border border-[var(--border)] px-3.5 py-2 text-sm font-semibold"
                >
                  <Upload size={16} aria-hidden /> {t.uploadImg}
                </button>
                <input ref={txtInputRef} type="file" accept=".txt,.md,text/plain" className="hidden" aria-label={t.uploadTxt} onChange={onTextFile} />
                <input ref={imgInputRef} type="file" accept="image/*" className="hidden" aria-label={t.uploadImg} onChange={onImageFile} />
                <input ref={camInputRef} type="file" accept="image/*" capture="environment" className="hidden" aria-label={t.cameraDoc} onChange={onImageFile} />
                <input ref={pdfInputRef} type="file" accept=".pdf,application/pdf" className="hidden" aria-label={t.uploadPdf} onChange={onPdfFile} />
              </div>

              {cameraMsg && <p role="status" aria-live="polite" className="bv-camera-msg mt-2 rounded-lg border border-[var(--accent)] p-3 text-sm font-semibold"><bdi>{CAMERA_MSG[lang][cameraMsg]}</bdi></p>}
              <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-[var(--dim)]">
                <ShieldCheck size={14} aria-hidden /> {RESULT_UI_TEXT[lang].saveOptional}
              </p>

              {pdfInfo && (
                <p className="mt-3 flex items-center gap-2 rounded-lg border border-[var(--ok)] p-3 text-sm font-semibold text-[var(--ok)]">
                  <Check size={16} aria-hidden />
                  <span className="min-w-0 truncate">{pdfInfo.name}</span>
                  <span className="shrink-0 font-normal">{t.pdfLoaded.replace("{pages}", String(pdfInfo.pages))}</span>
                </p>
              )}

              <details className="bv-options">
                <summary>{OPTIONS_LABEL[lang]}</summary>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <label className="block text-sm font-semibold">
                  {t.titleLabel}
                  <input
                    aria-label={t.titleLabel}
                    value={title}
                    {...FIELDS.analyzeDocument.title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={t.titlePh}
                    className="mt-1.5 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 font-normal"
                  />
                </label>
                <label className="block text-sm font-semibold">
                  {t.docType}
                  <select
                    aria-label={t.docType}
                    value={docType}
                    onChange={(e) => setDocType(e.target.value as DocType)}
                    className="mt-1.5 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 font-normal"
                  >
                    {(Object.keys(t.types) as DocType[]).map((k) => (
                      <option key={k} value={k}>{t.types[k]}</option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="mt-4">
                <p className="bv-country-head text-sm font-semibold">
                  <Globe size={16} color="var(--accent)" aria-hidden /> <span className="bv-country-title">{t.countryLabel}</span>
                  <span className="bv-country-hint font-normal text-[var(--dim)]">{`— ${t.countryHint}`}</span>
                </p>
                <div className="mt-2 grid gap-2 sm:grid-cols-2" role="group" aria-label={t.countryLabel}>
                  {(Object.keys(t.countries) as Country[]).map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-pressed={country === c}
                      aria-label={`${t.countries[c]} — ${t.countryDesc[c]}`}
                      onClick={() => setCountry(c)}
                      className={`rounded-lg border px-3 py-2 text-start ${
                        country === c
                          ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                          : "border-[var(--border)]"
                      }`}
                    >
                      <span className={`block text-sm font-bold ${country === c ? "text-[var(--accent)]" : ""}`}>{t.countries[c]}</span>
                      <span className="block text-xs text-[var(--dim)]">{t.countryDesc[c]}</span>
                    </button>
                  ))}
                </div>
                <p className="mt-2 flex items-start gap-1.5 text-xs leading-relaxed text-[var(--dim)]">
                  <Info size={14} className="mt-0.5 shrink-0" aria-hidden /> {t.countryNote}
                </p>
              </div>

              <div className="mt-4">
                <p className="text-sm font-semibold">{t.focus}</p>
                <div className="mt-1.5 flex flex-wrap gap-2" role="group" aria-label={t.focus}>
                  {(Object.keys(t.focuses) as Focus[]).map((k) => (
                    <button
                      key={k}
                      type="button"
                      aria-pressed={focus === k}
                      onClick={() => setFocus(k)}
                      className={`rounded-full border px-3.5 py-1.5 text-sm font-semibold ${
                        focus === k
                          ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]"
                          : "border-[var(--border)] text-[var(--dim)]"
                      }`}
                    >
                      {t.focuses[k]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 rounded-lg bg-[var(--accent-soft)] p-3">
                <p className="flex items-center gap-2 text-sm font-semibold">
                  <FlaskConical size={16} color="var(--accent)" aria-hidden /> {t.sample}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {(Object.keys(t.samples) as (keyof typeof SAMPLES)[]).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => loadSample(k)}
                      className="rounded-full border border-[var(--accent)] px-3 py-1.5 text-sm font-semibold text-[var(--accent)]"
                    >
                      {t.samples[k]}
                    </button>
                  ))}
                </div>
              </div>

              <label className={`mt-4 flex items-start gap-3 rounded-lg border border-[var(--border)] p-3 ${vaultBlocked ? "cursor-not-allowed opacity-80" : "cursor-pointer"}`}>
                <input
                  type="checkbox"
                  checked={save && !vaultBlocked}
                  disabled={vaultBlocked}
                  onChange={(e) => setSave(e.target.checked)}
                  aria-label={t.saveLabel}
                  data-testid="bv-save-toggle"
                  className="mt-1 h-5 w-5 accent-[#c9a227] disabled:cursor-not-allowed"
                />
                <span>
                  <span className="block text-sm font-bold">{t.saveLabel}</span>
                  <span className="block text-sm text-[var(--dim)]">{vaultBlocked ? SAVE_TEXT[lang].ownerOnly : t.saveHint}</span>
                </span>
              </label>
              </details>

              {formError && (
                <p role="alert" className="mt-3 rounded-lg border border-[var(--danger)] p-3 text-sm font-semibold text-[var(--danger)]">
                  {formError}
                </p>
              )}

              <AiConsentGate lang={lang} />

              <ul className="bv-trust-near" aria-label={t.privacyTitle}>
                {TRUST_NEAR[lang].map((line, i) => (
                  <li key={line}>{i === 0 ? <ShieldCheck size={17} aria-hidden /> : i === 1 ? <Trash2 size={17} aria-hidden /> : <Scale size={17} aria-hidden />}<bdi>{line}</bdi></li>
                ))}
              </ul>
              <button
                type="button"
                onClick={startAnalyze}
                disabled={analyze.isPending || !aiConsent || (!text.trim() && !image)}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-3.5 text-base font-bold text-[var(--on-accent)] disabled:opacity-60"
              >
                <Sparkles size={20} aria-hidden />
                {analyze.isPending ? t.analyzing : t.analyze}
              </button>

              {analyze.isPending && (
                <ol className="bv-pipeline mt-4 space-y-2" aria-label={t.analyzing} aria-live="polite">
                  {t.pipeline.map((label, i) => (
                    <li
                      key={label}
                      className={`flex items-center gap-2.5 text-sm ${
                        i < step ? "text-[var(--ok)]" : i === step ? "font-bold text-[var(--accent)]" : "text-[var(--dim)]"
                      }`}
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-current text-xs font-bold">
                        {i < step ? <Check size={13} aria-hidden /> : i + 1}
                      </span>
                      {label}
                    </li>
                  ))}
                </ol>
              )}
            </section>

            </div>

            {current && (
              <div ref={resultRef} className="bv-result-anchor">
                <ResultView
                  t={t}
                  lang={lang}
                  country={country}
                  saved={current.id != null}
                  title={current.title}
                  result={current.result}
                  resultLanguage={current.resultLanguage}
                  sourceText={current.sourceText}
                  copied={copied}
                  onCopy={async () => {
                    try {
                      await navigator.clipboard.writeText(reportText(t, current.title, current.result, lang));
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2000);
                    } catch {
                      setFormError(t.errorGeneric);
                    }
                  }}
                  onDownload={() => {
                    const blob = new Blob([reportText(t, current.title, current.result, lang)], {
                      type: "text/plain;charset=utf-8",
                    });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = `bismarkvault-${current.title.replace(/[^\p{L}\p{N}]+/gu, "-").slice(0, 60) || "report"}.txt`;
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                />

                <CouncilPanel
                  key={`${current.id ?? "unsaved"}-${current.title}`}
                  t={t}
                  lang={lang}
                  country={country}
                  analysisId={current.id}
                  title={current.title}
                  result={current.result}
                  sourceText={current.sourceText}
                  resultLanguage={current.resultLanguage}
                />


                <section aria-label={t.feedbackTitle} className="bv-rating mt-4 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-6">
                  <h3 className="flex items-center gap-2 text-base font-bold">
                    <Star size={19} color="var(--accent)" aria-hidden /> {t.feedbackTitle}
                  </h3>
                  <p className="mt-1 text-sm text-[var(--dim)]">{t.feedbackSub}</p>
                  {ratingSummaryQuery.data && ratingSummaryQuery.data.count > 0 && ratingSummaryQuery.data.average !== null && (
                    <p className="mt-2 flex items-center gap-1.5 text-sm font-bold text-[var(--accent)]">
                      <Star size={16} fill="var(--accent)" color="var(--accent)" aria-hidden />
                      <span>{ratingSummaryText(t, ratingSummaryQuery.data.average, ratingSummaryQuery.data.count)}</span>
                    </p>
                  )}
              <ModuleNote id="feedback" lang={lang} />
                  {fbSent ? (
                    <p className="mt-3 flex items-center gap-2 rounded-lg border border-[var(--ok)] p-3 text-sm font-semibold text-[var(--ok)]">
                      <Check size={16} aria-hidden /> {fbAlready ? t.feedbackAlready : t.feedbackThanks}
                    </p>
                  ) : (
                    <>
                      <div className="mt-3 flex gap-1" role="radiogroup" aria-label={t.starsLabel}>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button
                            key={n}
                            type="button"
                            role="radio"
                            aria-checked={fbRating === n}
                            aria-label={`${n} / 5`}
                            onClick={() => { setFbRating(n); setFbError(""); }}
                            className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border)]"
                          >
                            <Star
                              size={22}
                              aria-hidden
                              color={n <= fbRating ? "var(--accent)" : "var(--dim)"}
                              fill={n <= fbRating ? "var(--accent)" : "none"}
                            />
                          </button>
                        ))}
                      </div>
                      <label className="mt-3 block text-sm font-semibold">
                        {t.feedbackComment}
                        <textarea
                          aria-label={t.feedbackPh}
                          value={fbComment}
                          {...FIELDS.submitFeedback.comment}
                          onChange={(e) => setFbComment(e.target.value)}
                          placeholder={t.feedbackPh}
                          rows={3}
                          className="mt-1.5 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 font-normal leading-relaxed"
                        />
                      </label>
                      {fbError && (
                        <p role="alert" className="mt-2 text-sm font-semibold text-[var(--danger)]">{fbError}</p>
                      )}
                      <button
                        type="button"
                        disabled={feedbackMut.isPending}
                        onClick={() => {
                          if (fbRating < 1) { setFbError(t.feedbackNeedRating); return; }
                          feedbackMut.mutate();
                        }}
                        className="mt-3 flex items-center gap-2 rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-bold text-[var(--on-accent)] disabled:opacity-60"
                      >
                        <Send size={16} aria-hidden /> {feedbackMut.isPending ? t.feedbackSending : t.feedbackSend}
                      </button>
                    </>
                  )}
                </section>

                <section id="bv-assistant" aria-label={ASSISTANT_TEXT[lang].title} className="bv-assistant mt-4 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-6">
                  <h3 className="flex items-center gap-2 text-base font-bold">
                    <MessageCircleQuestion size={19} color="var(--accent)" aria-hidden /> {ASSISTANT_TEXT[lang].title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--dim)]">{ASSISTANT_TEXT[lang].scope}</p>
                  <p className="mt-1 text-xs font-semibold text-[var(--dim)]">
                    {current.id != null && !vaultBlocked ? ASSISTANT_TEXT[lang].savedNote : ASSISTANT_TEXT[lang].currentNote}
                  </p>
                  {(followups.length > 0 || assistantMessages.length > 0) && current.resultLanguage !== lang && (
                    <p className="mt-2 rounded-lg bg-[var(--accent-soft)] px-3 py-2 text-xs font-semibold leading-relaxed text-[var(--dim)]">{RESULT_UI_TEXT[lang].resultLanguageNote}</p>
                  )}
                  <ModuleNote id="followup" lang={lang} />
                  {(followups.length > 0 || assistantMessages.length > 0) && (
                    <div className="mt-3 space-y-3" aria-live="polite">
                      {followups.map((f) => (
                        <div key={f.id}>
                          <p className="bv-assistant-q rounded-lg bg-[var(--accent-soft)] p-3 text-sm font-semibold"><bdi>{f.question}</bdi></p>
                          <p className="bv-assistant-a mt-1.5 whitespace-pre-wrap p-1 text-sm leading-relaxed"><bdi>{renderIsolatedText(f.answer, lang)}</bdi></p>
                        </div>
                      ))}
                      {assistantMessages.map((m, i) => (
                        <div key={`${m.question}-${i}`}>
                          <p className="bv-assistant-q rounded-lg bg-[var(--accent-soft)] p-3 text-sm font-semibold"><bdi>{m.question}</bdi></p>
                          <p className="bv-assistant-a mt-1.5 whitespace-pre-wrap p-1 text-sm leading-relaxed"><bdi>{renderIsolatedText(m.answer, lang)}</bdi></p>
                          {m.sourceQuote ? (
                            <blockquote className="mt-2 rounded-lg border-s-4 border-[var(--accent)] bg-[var(--bg)] p-3 text-sm leading-relaxed">
                              <span className="mb-1 block text-xs font-bold text-[var(--dim)]">{ASSISTANT_TEXT[lang].source}</span>
                              <bdi dir="ltr" className="bv-german-quote">{`“${m.sourceQuote}”`}</bdi>
                            </blockquote>
                          ) : (
                            <p className="mt-2 text-xs font-semibold text-[var(--warn)]">{ASSISTANT_TEXT[lang].noSource}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                  {archivedAssistantMessages.length > 0 && (
                    <div className="bv-assistant-archive mt-4 rounded-lg border border-dashed border-[var(--border)] p-3">
                      <h4 className="text-sm font-bold">{ASSISTANT_ARCHIVE_TEXT[lang].title}</h4>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--dim)]">{ASSISTANT_ARCHIVE_TEXT[lang].note}</p>
                      <div className="mt-3 space-y-3">
                        {archivedAssistantMessages.map((m, i) => (
                          <div key={`${m.question}-${i}`} className="bv-archive-message">
                            <p className="bv-assistant-q rounded-lg bg-[var(--accent-soft)] p-3 text-sm font-semibold"><bdi>{m.question}</bdi></p>
                            <p className="bv-assistant-a mt-1.5 whitespace-pre-wrap p-1 text-sm leading-relaxed"><bdi>{renderIsolatedText(m.answer, lang)}</bdi></p>
                            {m.sourceQuote ? (
                              <blockquote className="bv-archive-source mt-2 rounded-lg border-s-4 border-[var(--accent)] bg-[var(--bg)] p-3 text-sm leading-relaxed">
                                <span className="mb-1 block text-xs font-bold text-[var(--dim)]">{ASSISTANT_TEXT[lang].source}</span>
                                <bdi dir="ltr" className="bv-german-quote">{`“${m.sourceQuote}”`}</bdi>
                              </blockquote>
                            ) : (
                              <p className="mt-2 text-xs font-semibold text-[var(--warn)]">{ASSISTANT_TEXT[lang].noSource}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="mt-3 flex flex-wrap gap-2">
                    {ASSISTANT_TEXT[lang].suggestions.map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        disabled={ask.isPending || !assistantConsent}
                        aria-disabled={ask.isPending || !assistantConsent}
                        onClick={() => {
                          setQuestion(suggestion);
                          if (!assistantConsent) { setAssistantError(ASSISTANT_TEXT[lang].consentRequired); return; }
                          setAssistantError("");
                          ask.mutate(suggestion);
                        }}
                        className="bv-assistant-suggestion min-h-11 rounded-full border border-[var(--border)] px-3.5 py-2 text-sm font-semibold disabled:cursor-not-allowed"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                  <form
                    className="mt-3"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (question.trim().length < 2 || ask.isPending) return;
                      if (!assistantConsent) { setAssistantError(ASSISTANT_TEXT[lang].consentRequired); return; }
                      setAssistantError("");
                      ask.mutate(undefined);
                    }}
                  >
                    <AiConsentGate lang={lang} />
                    <div className="mt-2 flex gap-2">
                      <input
                        aria-label={ASSISTANT_TEXT[lang].title}
                        value={question}
                        maxLength={500}
                        {...FIELDS.askDocumentAssistant.question}
                        disabled={ask.isPending || !assistantConsent}
                        onChange={(e) => setQuestion(e.target.value)}
                        placeholder={ASSISTANT_TEXT[lang].placeholder}
                        className="bv-assistant-input min-h-11 min-w-0 flex-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5"
                      />
                      <button
                        type="submit"
                        disabled={ask.isPending || !assistantConsent || question.trim().length < 2}
                        className="bv-assistant-submit flex min-h-11 items-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2.5 font-bold text-[var(--on-accent)] disabled:opacity-50"
                      >
                        <Send size={16} aria-hidden /> {ask.isPending ? ASSISTANT_TEXT[lang].asking : ASSISTANT_TEXT[lang].ask}
                      </button>
                    </div>
                    <p className="mt-1 text-end text-xs text-[var(--dim)]"><bdi dir="ltr" className="bv-char-count">{`${question.length} / 500`}</bdi></p>
                    {assistantError && <p role="alert" className="mt-2 text-sm font-semibold text-[var(--danger)]">{assistantError}</p>}
                  </form>
                </section>

                {saveNotice && (
                  <div role="status" data-testid="bv-save-notice" className={`mt-4 rounded-[var(--radius)] border p-4 text-sm font-semibold leading-relaxed ${saveNotice === "saved" ? "border-[var(--ok)] text-[var(--ok)]" : "border-[var(--warn)] text-[var(--warn)]"}`}>
                    <p>{saveNotice === "saved" ? SAVE_TEXT[lang].savedOk : SAVE_TEXT[lang].saveFailed}</p>
                    {saveNotice === "saved" && (
                      <p className="mt-2 flex flex-wrap gap-2">
                        <a href="#bv-letter-generator" className="rounded-full border border-current px-3.5 py-1.5 font-bold">{SAVE_TEXT[lang].letterGen}</a>
                        <a href="#bv-negotiation-generator" className="rounded-full border border-current px-3.5 py-1.5 font-bold">{SAVE_TEXT[lang].negGen}</a>
                      </p>
                    )}
                  </div>
                )}
                <section id="bv-letter-generator" data-testid="bv-letter-generator" aria-label={t.letterTitle} className="mt-4 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-6">
                  <h3 className="flex items-center gap-2 text-base font-bold">
                    <Mail size={19} color="var(--accent)" aria-hidden /> {t.letterTitle}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--dim)]">{t.letterSub}</p>
              <ModuleNote id="letter" lang={lang} />
                  {current.id == null ? (
                    <p className="mt-2 text-sm text-[var(--dim)]">{vaultBlocked ? SAVE_TEXT[lang].ownerOnly : t.letterNeedSave}</p>
                  ) : (
                    <>
                      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={t.letterTitle}>
                        {(Object.keys(t.letterKinds) as LetterKind[]).filter((k) => k !== "verhandlung").map((k) => (
                          <button
                            key={k}
                            type="button"
                            aria-pressed={letterKind === k}
                            onClick={() => setLetterKind(k)}
                            className={`rounded-full border px-3.5 py-1.5 text-sm font-semibold ${
                              letterKind === k
                                ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]"
                                : "border-[var(--border)] text-[var(--dim)]"
                            }`}
                          >
                            {t.letterKinds[k]}
                          </button>
                        ))}
                      </div>
                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        <label className="block text-sm font-semibold">
                          {t.senderName}
                          <input dir="ltr" aria-label={t.senderName} value={senderName} {...FIELDS.generateLetter.senderName} onChange={(e) => setSenderName(e.target.value)} className="mt-1.5 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 font-normal" />
                        </label>
                        <label className="block text-sm font-semibold">
                          {t.senderAddress}
                          <input dir="ltr" aria-label={t.senderAddress} value={senderAddress} {...FIELDS.generateLetter.senderAddress} onChange={(e) => setSenderAddress(e.target.value)} className="mt-1.5 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 font-normal" />
                        </label>
                        <label className="block text-sm font-semibold">
                          {t.recipientName}
                          <input dir="ltr" aria-label={t.recipientName} value={recipientName} {...FIELDS.generateLetter.recipientName} onChange={(e) => setRecipientName(e.target.value)} className="mt-1.5 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 font-normal" />
                        </label>
                        <label className="block text-sm font-semibold">
                          {t.recipientAddress}
                          <input dir="ltr" aria-label={t.recipientAddress} value={recipientAddress} {...FIELDS.generateLetter.recipientAddress} onChange={(e) => setRecipientAddress(e.target.value)} className="mt-1.5 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 font-normal" />
                        </label>
                      </div>
                      <label className="mt-3 block text-sm font-semibold">
                        {t.letterNote}
                        <textarea dir="ltr" aria-label={t.letterNote} value={letterNote} {...FIELDS.generateLetter.note} onChange={(e) => setLetterNote(e.target.value)} placeholder={t.letterNotePh} rows={2} className="mt-1.5 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 font-normal leading-relaxed" />
                      </label>
                      <button
                        type="button"
                        disabled={genLetter.isPending || !aiConsent}
                        onClick={() => { setFormError(""); genLetter.mutate(); }}
                        className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-3 text-base font-bold text-[var(--on-accent)] disabled:opacity-60"
                      >
                        <Mail size={18} aria-hidden />
                        {genLetter.isPending ? t.generatingLetter : t.generateLetterBtn}
                      </button>

                      {currentLetter && (
                        <div className="mt-4">
                          <p className="rounded-lg border border-[var(--warn)] p-3 text-sm font-semibold leading-relaxed text-[var(--warn)]">
                            {t.letterReview}
                          </p>
                          <pre dir="ltr" className="mt-3 max-h-[32rem] overflow-auto whitespace-pre-wrap rounded-lg border border-[var(--border)] bg-[var(--bg)] p-4 text-start font-sans text-sm leading-relaxed">
                            {currentLetter.body}
                          </pre>
                          <div className="mt-3 flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await navigator.clipboard.writeText(currentLetter.body);
                                  setLetterCopied(true);
                                  setTimeout(() => setLetterCopied(false), 2000);
                                } catch { setFormError(t.errorGeneric); }
                              }}
                              className="flex items-center gap-2 rounded-full border border-[var(--border)] px-3.5 py-2 text-sm font-semibold"
                            >
                              {letterCopied ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />}
                              {letterCopied ? t.copied : t.copyLetter}
                            </button>
                            <button
                              type="button"
                              onClick={() => downloadText(`bismarkvault-${currentLetter.kind}.txt`, currentLetter.body)}
                              className="flex items-center gap-2 rounded-full border border-[var(--border)] px-3.5 py-2 text-sm font-semibold"
                            >
                              <Download size={15} aria-hidden /> {t.downloadLetter}
                            </button>
                          </div>
                          <h4 className="mt-4 font-bold text-[var(--accent)]">{t.letterExplanation}</h4>
                          <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed">{currentLetter.explanation}</p>
                          {currentLetter.checklist.length > 0 && (
                            <>
                              <h4 className="mt-3 font-bold text-[var(--accent)]">{t.letterChecklist}</h4>
                              <ul className="mt-1 list-disc space-y-1 ps-5 text-sm leading-relaxed text-[var(--dim)]">
                                {currentLetter.checklist.map((c, i) => <li key={i}>{c}</li>)}
                              </ul>
                            </>
                          )}
                        </div>
                      )}

                      {savedLetters.length > 0 && (
                        <div className="mt-5">
                          <h4 className="text-sm font-bold text-[var(--dim)]">{t.savedLetters}</h4>
                          <ul className="mt-2 space-y-2">
                            {savedLetters.map((l) => (
                              <li key={l.id} className="flex items-center gap-2 rounded-lg border border-[var(--border)] p-2.5">
                                <button
                                  type="button"
                                  aria-label={`${t.letterKinds[l.kind]}: ${l.subject}`}
                                  onClick={() => setCurrentLetter(l)}
                                  className="min-w-0 flex-1 text-start"
                                >
                                  <span className="block truncate text-sm font-bold">{t.letterKinds[l.kind]}</span>
                                  <span className="block truncate text-xs text-[var(--dim)]" dir="ltr">{l.subject}</span>
                                </button>
                                <button
                                  type="button"
                                  aria-label={`${t.del}: ${l.subject}`}
                                  onClick={() => delLetter.mutate(l.id)}
                                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border)] text-[var(--dim)]"
                                >
                                  <Trash2 size={15} aria-hidden />
                                </button>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </>
                  )}
                </section>
                <section id="bv-negotiation-generator" data-testid="bv-negotiation-generator" aria-label={t.negTitle} className="mt-4 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-6">
                  <h3 className="flex items-center gap-2 text-base font-bold">
                    <Handshake size={19} color="var(--accent)" aria-hidden /> {t.negTitle}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--dim)]">{t.negSub}</p>
              <ModuleNote id="negotiation" lang={lang} />
                  {current.id == null ? (
                    <p className="mt-2 text-sm text-[var(--dim)]">{vaultBlocked ? SAVE_TEXT[lang].ownerOnly : t.negNeedSave}</p>
                  ) : (
                    <>
                      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={t.negTitle}>
                        {(Object.keys(t.negGoals) as NegGoal[]).map((k) => (
                          <button
                            key={k}
                            type="button"
                            aria-pressed={negGoal === k}
                            onClick={() => setNegGoal(k)}
                            className={`rounded-full border px-3.5 py-1.5 text-sm font-semibold ${
                              negGoal === k
                                ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]"
                                : "border-[var(--border)] text-[var(--dim)]"
                            }`}
                          >
                            {t.negGoals[k]}
                          </button>
                        ))}
                      </div>
                      <label className="mt-3 block text-sm font-semibold">
                        {t.negNote}
                        <textarea
                          aria-label={t.negNote}
                          value={negNote}
                          {...FIELDS.negotiate.note}
                          onChange={(e) => setNegNote(e.target.value)}
                          placeholder={t.negNotePh}
                          rows={2}
                          className="mt-1.5 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 font-normal leading-relaxed"
                        />
                      </label>
                      {toolsError && (
                        <p role="alert" className="mt-3 rounded-lg border border-[var(--danger)] p-3 text-sm font-semibold text-[var(--danger)]">
                          {toolsError}
                        </p>
                      )}
                      <button
                        type="button"
                        disabled={negMut.isPending || !aiConsent}
                        onClick={() => { setToolsError(""); negMut.mutate(); }}
                        className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-3 text-base font-bold text-[var(--on-accent)] disabled:opacity-60"
                      >
                        <Handshake size={18} aria-hidden />
                        {negMut.isPending ? t.negBusy : t.negBtn}
                      </button>
                      {negResult && (
                        <div className="mt-4">
                          <h4 className="font-bold text-[var(--accent)]">{t.talkingPoints}</h4>
                          <ul className="mt-1.5 list-disc space-y-1 ps-5 text-sm leading-relaxed">
                            {negResult.talkingPoints.map((p, i) => <li key={i}>{p}</li>)}
                          </ul>
                          <h4 className="mt-4 font-bold text-[var(--accent)]">{t.phoneScript}</h4>
                          <pre dir="ltr" className="mt-1.5 max-h-96 overflow-auto whitespace-pre-wrap rounded-lg border border-[var(--border)] bg-[var(--bg)] p-4 text-start font-sans text-sm leading-relaxed">
                            {negResult.phoneScript}
                          </pre>
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await navigator.clipboard.writeText(negResult.phoneScript);
                                setNegCopied("script");
                                setTimeout(() => setNegCopied(null), 2000);
                              } catch { setToolsError(t.errorGeneric); }
                            }}
                            className="mt-2 flex items-center gap-2 rounded-full border border-[var(--border)] px-3.5 py-2 text-sm font-semibold"
                          >
                            {negCopied === "script" ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />}
                            {negCopied === "script" ? t.copied : t.copyScript}
                          </button>
                          <h4 className="mt-4 font-bold text-[var(--accent)]">{t.negEmail}</h4>
                          <p className="mt-1 text-sm font-semibold" dir="ltr">{negResult.emailSubject}</p>
                          <pre dir="ltr" className="mt-1.5 max-h-96 overflow-auto whitespace-pre-wrap rounded-lg border border-[var(--border)] bg-[var(--bg)] p-4 text-start font-sans text-sm leading-relaxed">
                            {negResult.emailBody}
                          </pre>
                          <div className="mt-2 flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await navigator.clipboard.writeText(`${negResult.emailSubject}\n\n${negResult.emailBody}`);
                                  setNegCopied("email");
                                  setTimeout(() => setNegCopied(null), 2000);
                                } catch { setToolsError(t.errorGeneric); }
                              }}
                              className="flex items-center gap-2 rounded-full border border-[var(--border)] px-3.5 py-2 text-sm font-semibold"
                            >
                              {negCopied === "email" ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />}
                              {negCopied === "email" ? t.copied : t.copyEmail}
                            </button>
                            <button
                              type="button"
                              onClick={() => downloadText("bismarkvault-verhandlung.txt", `${negResult.emailSubject}\n\n${negResult.emailBody}`)}
                              className="flex items-center gap-2 rounded-full border border-[var(--border)] px-3.5 py-2 text-sm font-semibold"
                            >
                              <Download size={15} aria-hidden /> {t.downloadLetter}
                            </button>
                          </div>
                          <h4 className="mt-4 font-bold text-[var(--accent)]">{t.letterExplanation}</h4>
                          <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed">{negResult.explanation}</p>
                          <h4 className="mt-3 font-bold text-[var(--warn)]">{t.fallbackPlan}</h4>
                          <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-[var(--dim)]">{negResult.fallbackPlan}</p>
                        </div>
                      )}
                    </>
                  )}
                </section>
              </div>
            )}
            <section aria-label={DARK_SCENE[lang].title} className="bv-scene bv-scene-dark">
              <div className="bv-scene-index is-dark" aria-hidden><span>04</span><i /><span>04</span></div>
              <div className="bv-dark-inner">
                <div className="bv-dark-core" aria-hidden>
                  <span className="bv-dark-ring bv-dark-ring-a" />
                  <span className="bv-dark-ring bv-dark-ring-b" />
                  <span className="bv-dark-ring bv-dark-ring-c" />
                  <span className="bv-dark-orbit bv-dark-orbit-a"><i /></span>
                  <span className="bv-dark-orbit bv-dark-orbit-b"><i /></span>
                  <span className="bv-dark-core-center">
                    <ShieldCheck size={54} strokeWidth={1.5} aria-hidden />
                  </span>
                </div>
                <div className="bv-dark-copy">
                  <p className="bv-dark-eyebrow" dir="ltr">BismarkShield</p>
                  <h2>{DARK_SCENE[lang].title}</h2>
                  <p className="bv-dark-sub">{DARK_SCENE[lang].sub}</p>
                  <ul className="bv-dark-principles">
                    {DARK_SCENE[lang].items.map(([name, line]) => (
                      <li key={name}>
                        <strong>{name}</strong>
                        <bdi>{line}</bdi>
                      </li>
                    ))}
                  </ul>
                  <button type="button" className="bv-capsule" onClick={() => setView("control")}>
                    <span>{DARK_SCENE[lang].cta}</span>
                    <span className="bv-capsule-disc" aria-hidden>{t.dir === "rtl" ? "←" : "→"}</span>
                  </button>
                </div>
              </div>
            </section>


          </>
        )}

        {view === "tools" && (
          <section className="bv-tools-page py-6" aria-label={t.toolsTitle}>
            <ModeToggle lang={lang} animeMode={animeMode} setAnimeMode={setAnimeMode} />
            <h2 className="flex items-center gap-2 text-2xl font-bold">
              <Wrench size={24} color="var(--accent)" aria-hidden /> {t.toolsTitle}
            </h2>
            <p className="mt-2 leading-relaxed text-[var(--dim)]">{t.toolsSub}</p>
            <AiConsentGate lang={lang} />
              <ModuleNote id="tools" lang={lang} />
            {toolsError && (
              <p role="alert" className="mt-3 rounded-lg border border-[var(--danger)] p-3 text-sm font-semibold text-[var(--danger)]">
                {toolsError}
              </p>
            )}

            <section data-guide="scam" aria-label={t.scamTitle} className="mt-6 rounded-[var(--radius)] border border-[var(--danger)] bg-[var(--surface)] p-4 sm:p-6">
              <h3 className="flex items-center gap-2 text-lg font-bold">
                <ShieldAlert size={20} color="var(--danger)" aria-hidden /> {t.scamTitle}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--dim)]">{t.scamSub}</p>
              <ModuleNote id="scam" lang={lang} />
              <textarea
                aria-label={t.scamTitle}
                value={scamText}
                {...FIELDS.checkScam.text}
                dir="auto"
                onChange={(e) => { setScamText(e.target.value); setScamTooShort(false); }}
                placeholder={t.scamPh}
                rows={6}
                className="bv-scam-text mt-3 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 leading-relaxed"
              />
              {scamTooShort && (
                <p role="alert" className="mt-2 rounded-lg border border-[var(--danger)] p-3 text-sm font-semibold text-[var(--danger)]">
                  {SCAM_TOO_SHORT_TEXT[lang]}
                </p>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={scamMut.isPending || !scamText.trim() || !aiConsent}
                  onClick={() => {
                    if (scamText.trim().length < 10) { setScamTooShort(true); return; }
                    setScamTooShort(false); setToolsError(""); scamMut.mutate();
                  }}
                  className="flex items-center gap-2 rounded-xl bg-[var(--danger)] px-5 py-3 font-bold text-white disabled:opacity-50"
                >
                  <ShieldAlert size={18} aria-hidden /> {scamMut.isPending ? t.scamBusy : t.scamBtn}
                </button>
                <button
                  type="button"
                  onClick={() => { setScamText(SCAM_SAMPLE); setScamResult(null); setScamTooShort(false); }}
                  className="flex items-center gap-2 rounded-full border border-[var(--border)] px-4 py-2.5 text-sm font-semibold"
                >
                  <FlaskConical size={15} aria-hidden /> {t.scamSample}
                </button>
              </div>
              {scamResult && (
                <div className="mt-4">
                  <div
                    className="rounded-lg border p-4"
                    style={{
                      borderColor:
                        scamResult.verdict === "likely_scam" ? "var(--danger)"
                        : scamResult.verdict === "suspicious" ? "var(--warn)"
                        : scamResult.verdict === "likely_legit" ? "var(--ok)" : "var(--dim)",
                    }}
                  >
                    <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <span
                        className="text-xl font-bold"
                        style={{
                          color:
                            scamResult.verdict === "likely_scam" ? "var(--danger)"
                            : scamResult.verdict === "suspicious" ? "var(--warn)"
                            : scamResult.verdict === "likely_legit" ? "var(--ok)" : "var(--dim)",
                        }}
                      >
                        {t.scamVerdicts[scamResult.verdict]}
                      </span>
                      <span className="text-sm font-semibold tabular-nums text-[var(--dim)]">
                        <bdi>{t.scamScore}: <span dir="ltr" className="bv-percent">{scamResult.score}%</span></bdi>
                      </span>
                    </p>
                    <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[var(--accent-soft)]" role="img" aria-label={`${t.scamScore}: ${scamResult.score}%`}>
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${scamResult.score}%`,
                          background:
                            scamResult.score >= 70 ? "var(--danger)" : scamResult.score >= 40 ? "var(--warn)" : "var(--ok)",
                        }}
                      />
                    </div>
                    <p className="mt-2.5 whitespace-pre-wrap leading-relaxed">{renderIsolatedText(scamResult.summary, lang)}</p>
                  </div>
                  {scamResult.signals.length > 0 && (
                    <>
                      <h4 className="mt-4 font-bold text-[var(--danger)]">{t.scamSignals}</h4>
                      <ul className="mt-2 space-y-2.5">
                        {scamResult.signals.map((s, i) => (
                          <li key={i} className="rounded-lg border p-3" style={{ borderColor: riskColor(s.severity) }}>
                            <p className="flex flex-wrap items-baseline gap-2 font-bold">
                              <AlertTriangle size={15} color={riskColor(s.severity)} aria-hidden />
                              {s.title}
                              <span className="ms-auto rounded-full px-2 py-0.5 text-xs font-bold" style={{ color: riskColor(s.severity), border: `1px solid ${riskColor(s.severity)}` }}>
                                {t.severity[s.severity]}
                              </span>
                            </p>
                            <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{renderIsolatedText(s.detail, lang)}</p>
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                  {scamResult.legitSignals.length > 0 && (
                    <>
                      <h4 className="mt-4 font-bold text-[var(--ok)]">{t.scamLegit}</h4>
                      <ul className="mt-1.5 list-disc space-y-1 ps-5 text-sm leading-relaxed text-[var(--dim)]">
                        {scamResult.legitSignals.map((s, i) => <li key={i}>{renderIsolatedText(s, lang)}</li>)}
                      </ul>
                    </>
                  )}
                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    {(
                      [
                        [t.doNow, scamResult.doNow, "var(--ok)", Check],
                        [t.doNot, scamResult.doNot, "var(--danger)", Ban],
                        [t.verifySteps, scamResult.verifySteps, "var(--accent)", ShieldCheck],
                      ] as const
                    ).map(([label, list, color, Icon]) => (
                      <div key={label} className="rounded-lg border border-[var(--border)] p-3">
                        <p className="flex items-center gap-1.5 font-bold" style={{ color }}>
                          <Icon size={16} aria-hidden /> {label}
                        </p>
                        <ol className="mt-2 list-decimal space-y-1.5 ps-5 text-sm leading-relaxed text-[var(--dim)]">
                          {list.map((x, i) => <li key={i}>{x}</li>)}
                        </ol>
                      </div>
                    ))}
                  </div>
                  <p className="mt-4 rounded-lg border border-[var(--warn)] p-3 text-sm font-semibold leading-relaxed text-[var(--warn)]">
                    {t.scamDisclaimer}
                  </p>
                </div>
              )}
            </section>

            <section aria-label={t.explainTitle} className="mt-4 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-6">
              <h3 className="flex items-center gap-2 text-lg font-bold">
                <Languages size={20} color="var(--accent)" aria-hidden /> {t.explainTitle}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--dim)]">{t.explainSub}</p>
              <ModuleNote id="explain" lang={lang} />
              <textarea
                aria-label={t.explainTitle}
                value={expText}
                {...FIELDS.explainLetter.text}
                onChange={(e) => setExpText(e.target.value)}
                placeholder={t.explainPh}
                rows={6}
                className="mt-3 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 leading-relaxed"
              />
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={explainMut.isPending || expText.trim().length < 20 || !aiConsent}
                  onClick={() => { setToolsError(""); explainMut.mutate(); }}
                  className="flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-3 font-bold text-[var(--on-accent)] disabled:opacity-50"
                >
                  <Languages size={18} aria-hidden /> {explainMut.isPending ? t.explainBusy : t.explainBtn}
                </button>
                <button
                  type="button"
                  onClick={() => { setExpText(SAMPLES.letter.text); setExpResult(null); }}
                  className="flex items-center gap-2 rounded-full border border-[var(--border)] px-4 py-2.5 text-sm font-semibold"
                >
                  <FlaskConical size={15} aria-hidden /> {t.explainSample}
                </button>
              </div>
              {expResult && (
                <div className="mt-4">
                  <p
                    className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-base font-bold"
                    style={{
                      color:
                        expResult.triage === "act_now" ? "var(--danger)"
                        : expResult.triage === "this_week" ? "var(--warn)" : "var(--ok)",
                      border: `2px solid ${
                        expResult.triage === "act_now" ? "var(--danger)"
                        : expResult.triage === "this_week" ? "var(--warn)" : "var(--ok)"
                      }`,
                    }}
                  >
                    <BellRing size={17} aria-hidden /> {t.triage[expResult.triage]}
                  </p>
                  <p className="mt-3 whitespace-pre-wrap text-lg leading-relaxed"><bdi>{renderIsolatedText(expResult.simpleSummary, lang)}</bdi></p>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <div className="rounded-lg border border-[var(--border)] p-3">
                      <p className="text-sm font-bold text-[var(--accent)]">{t.whoFrom}</p>
                      <p className="mt-1 leading-relaxed"><bdi>{renderIsolatedText(expResult.whoFrom, lang)}</bdi></p>
                    </div>
                    <div className="rounded-lg border border-[var(--border)] p-3">
                      <p className="text-sm font-bold text-[var(--accent)]">{t.whatTheyWant}</p>
                      <p className="mt-1 leading-relaxed"><bdi>{renderIsolatedText(expResult.whatTheyWant, lang)}</bdi></p>
                    </div>
                    {expResult.amountDue && (
                      <div className="rounded-lg border border-[var(--border)] p-3">
                        <p className="text-sm font-bold text-[var(--accent)]">{t.amountDue}</p>
                        <p className="mt-1 text-lg font-bold tabular-nums">{expResult.amountDue}</p>
                      </div>
                    )}
                    <div className="rounded-lg border border-[var(--border)] p-3">
                      <p className="text-sm font-bold text-[var(--accent)]">{t.deadlineLabel}</p>
                      {expResult.deadline && (
                        <p className="mt-1 font-bold tabular-nums">
                          <bdi>{deadlineChipText(t, lang, expResult.deadline)}</bdi>
                        </p>
                      )}
                      <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]"><bdi>{renderIsolatedText(expResult.deadlineDetail, lang)}</bdi></p>
                    </div>
                  </div>
                  <h4 className="mt-4 font-bold text-[var(--warn)]">{t.consequences}</h4>
                  <p className="mt-1 whitespace-pre-wrap leading-relaxed text-[var(--dim)]"><bdi>{renderIsolatedText(expResult.consequences, lang)}</bdi></p>
                  <h4 className="mt-4 font-bold text-[var(--accent)]">{t.stepsLabel}</h4>
                  <ol className="mt-2 space-y-2">
                    {expResult.steps.map((s, i) => (
                      <li key={i} className="flex gap-3">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-sm font-bold text-[var(--on-accent)]">
                          {i + 1}
                        </span>
                        <span className="leading-relaxed">{s}</span>
                      </li>
                    ))}
                  </ol>
                  {expResult.germanTerms.length > 0 && (
                    <>
                      <h4 className="mt-4 font-bold text-[var(--accent)]">{t.germanTerms}</h4>
                      <div className="mt-2 overflow-hidden rounded-lg border border-[var(--border)]">
                        {expResult.germanTerms.map((g, i) => (
                          <div key={i} className={`flex flex-wrap items-baseline gap-x-3 px-3 py-2.5 ${i % 2 ? "bg-[var(--accent-soft)]" : ""}`}>
                            <span className="font-bold" dir="ltr">{g.term}</span>
                            <span className="text-sm text-[var(--dim)]">{g.meaning}</span>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}
            </section>

            <section aria-label={t.compareTitle} className="mt-4 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-6">
              <h3 className="flex items-center gap-2 text-lg font-bold">
                <ArrowLeftRight size={20} color="var(--accent)" aria-hidden /> {t.compareTitle}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--dim)]">{t.compareSub}</p>
              <ModuleNote id="compare" lang={lang} />
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <label className="block text-sm font-semibold">
                  {t.oldDoc}
                  <textarea
                    aria-label={t.oldDoc}
                    value={cmpOld}
                    {...FIELDS.compareDocuments.oldText}
                    onChange={(e) => setCmpOld(e.target.value)}
                    placeholder={t.oldPh}
                    rows={7}
                    className="mt-1.5 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 font-normal leading-relaxed"
                  />
                </label>
                <label className="block text-sm font-semibold">
                  {t.newDoc}
                  <textarea
                    aria-label={t.newDoc}
                    value={cmpNew}
                    {...FIELDS.compareDocuments.newText}
                    onChange={(e) => setCmpNew(e.target.value)}
                    placeholder={t.newPh}
                    rows={7}
                    className="mt-1.5 w-full rounded-lg border border-[var(--accent)] bg-[var(--bg)] px-3 py-2.5 font-normal leading-relaxed"
                  />
                </label>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={compareMut.isPending || cmpOld.trim().length < 20 || cmpNew.trim().length < 20 || !aiConsent}
                  onClick={() => { setToolsError(""); compareMut.mutate(); }}
                  className="flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-3 font-bold text-[var(--on-accent)] disabled:opacity-50"
                >
                  <ArrowLeftRight size={18} aria-hidden /> {compareMut.isPending ? t.compareBusy : t.compareBtn}
                </button>
                <button
                  type="button"
                  onClick={() => { setCmpOld(COMPARE_OLD); setCmpNew(COMPARE_NEW); setCmpResult(null); }}
                  className="flex items-center gap-2 rounded-full border border-[var(--border)] px-4 py-2.5 text-sm font-semibold"
                >
                  <FlaskConical size={15} aria-hidden /> {t.compareSample}
                </button>
              </div>
              {cmpResult && (
                <div className="mt-4">
                  <p
                    className="inline-block rounded-full px-4 py-1.5 text-base font-bold"
                    style={{
                      color:
                        cmpResult.verdict === "worse" ? "var(--danger)"
                        : cmpResult.verdict === "better" ? "var(--ok)"
                        : cmpResult.verdict === "mixed" ? "var(--warn)" : "var(--dim)",
                      border: `2px solid ${
                        cmpResult.verdict === "worse" ? "var(--danger)"
                        : cmpResult.verdict === "better" ? "var(--ok)"
                        : cmpResult.verdict === "mixed" ? "var(--warn)" : "var(--dim)"
                      }`,
                    }}
                  >
                    {t.compareVerdicts[cmpResult.verdict]}
                  </p>
                  <p className="mt-3 whitespace-pre-wrap leading-relaxed"><bdi>{renderIsolatedText(cmpResult.summary, lang)}</bdi></p>
                  {cmpResult.changes.length > 0 && (
                    <>
                      <h4 className="mt-4 font-bold text-[var(--accent)]">{t.changes}</h4>
                      <ul className="mt-2 space-y-2.5">
                        {cmpResult.changes.map((c, i) => (
                          <li
                            key={i}
                            className="rounded-lg border p-3"
                            style={{
                              borderColor:
                                c.impact === "worse" ? "var(--danger)"
                                : c.impact === "better" ? "var(--ok)"
                                : "var(--border)",
                            }}
                          >
                            <p className="flex flex-wrap items-baseline gap-2 font-bold">
                              {c.topic}
                              <span
                                className="ms-auto rounded-full px-2 py-0.5 text-xs font-bold"
                                style={{
                                  color:
                                    c.impact === "worse" ? "var(--danger)"
                                    : c.impact === "better" ? "var(--ok)"
                                    : "var(--dim)",
                                  border: `1px solid ${
                                    c.impact === "worse" ? "var(--danger)"
                                    : c.impact === "better" ? "var(--ok)"
                                    : "var(--border)"
                                  }`,
                                }}
                              >
                                {t.impact[c.impact]}
                              </span>
                            </p>
                            <div className="mt-2 grid gap-2 sm:grid-cols-2">
                              <p className="rounded-md bg-[var(--accent-soft)] p-2.5 text-sm leading-relaxed">
                                <span className="mb-0.5 block text-xs font-bold text-[var(--dim)]">{t.before}</span>
                                {c.before}
                              </p>
                              <p className="rounded-md bg-[var(--accent-soft)] p-2.5 text-sm leading-relaxed">
                                <span className="mb-0.5 block text-xs font-bold text-[var(--dim)]">{t.after}</span>
                                {c.after}
                              </p>
                            </div>
                            <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">{c.detail}</p>
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                  {cmpResult.watchOut.length > 0 && (
                    <>
                      <h4 className="mt-4 font-bold text-[var(--warn)]">{t.watchOut}</h4>
                      <ul className="mt-1.5 list-disc space-y-1 ps-5 text-sm leading-relaxed text-[var(--dim)]">
                        {cmpResult.watchOut.map((w, i) => <li key={i}>{w}</li>)}
                      </ul>
                    </>
                  )}
                  <h4 className="mt-4 font-bold text-[var(--accent)]">{t.recommendation}</h4>
                  <p className="mt-1 whitespace-pre-wrap leading-relaxed"><bdi>{renderIsolatedText(cmpResult.recommendation, lang)}</bdi></p>
                </div>
              )}
            </section>

            <section aria-label={t.redactTitle} className="mt-4 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-6">
              <h3 className="flex items-center gap-2 text-lg font-bold">
                <EyeOff size={20} color="var(--accent)" aria-hidden /> {t.redactTitle}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--dim)]">{t.redactSub}</p>
              <ModuleNote id="redact" lang={lang} />
              <textarea
                aria-label={t.redactTitle}
                value={redactInput}
                onChange={(e) => setRedactInput(e.target.value)}
                placeholder={t.redactPh}
                rows={6}
                className="mt-3 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 leading-relaxed"
              />
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={text.trim().length === 0}
                  onClick={() => setRedactInput(text)}
                  className="flex items-center gap-2 rounded-full border border-[var(--border)] px-4 py-2.5 text-sm font-semibold disabled:opacity-50"
                >
                  <FileText size={15} aria-hidden /> {t.redactFromAnalyzer}
                </button>
                <button
                  type="button"
                  onClick={() => setRedactInput(SAMPLES.invoice.text)}
                  className="flex items-center gap-2 rounded-full border border-[var(--border)] px-4 py-2.5 text-sm font-semibold"
                >
                  <FlaskConical size={15} aria-hidden /> {t.sample}
                </button>
              </div>
              {redactInput.trim().length > 0 && (
                <div className="mt-4">
                  {redacted.total === 0 ? (
                    <p className="rounded-lg border border-dashed border-[var(--border)] p-4 text-center text-sm text-[var(--dim)]">
                      {t.redactNone}
                    </p>
                  ) : (
                    <>
                      <p className="flex flex-wrap items-center gap-2 font-bold text-[var(--ok)]">
                        <EyeOff size={16} aria-hidden />
                        {t.redactFound.replace("{n}", String(redacted.total))}
                        {(Object.keys(redacted.counts) as RedactKind[])
                          .filter((k) => redacted.counts[k] > 0)
                          .map((k) => (
                            <span key={k} className="rounded-full border border-[var(--ok)] px-2 py-0.5 text-xs font-bold tabular-nums">
                              {t.redactTypes[k]} × {redacted.counts[k]}
                            </span>
                          ))}
                      </p>
                      <p className="mt-3 text-sm font-bold text-[var(--dim)]">{t.maskedPreview}</p>
                      <pre className="mt-1.5 max-h-80 overflow-auto whitespace-pre-wrap rounded-lg border border-[var(--border)] bg-[var(--bg)] p-4 font-sans text-sm leading-relaxed">
                        {redacted.masked}
                      </pre>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await navigator.clipboard.writeText(redacted.masked);
                              setMaskedCopied(true);
                              setTimeout(() => setMaskedCopied(false), 2000);
                            } catch {
                              setToolsError(t.errorGeneric);
                            }
                          }}
                          className="flex items-center gap-2 rounded-full border border-[var(--border)] px-4 py-2.5 text-sm font-semibold"
                        >
                          {maskedCopied ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />}
                          {maskedCopied ? t.copied : t.copyMasked}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setText(redacted.masked.slice(0, MAX_FREE_TEXT_CHARS));
                            setSourceKind("text");
                            setPdfInfo(null);
                            setView("analyze");
                          }}
                          className="flex items-center gap-2 rounded-full bg-[var(--accent)] px-4 py-2.5 text-sm font-bold text-[var(--on-accent)]"
                        >
                          <Sparkles size={15} aria-hidden /> {t.useMasked}
                        </button>
                      </div>
                    </>
                  )}
                  <p className="mt-3 rounded-lg border border-[var(--warn)] p-3 text-sm font-semibold leading-relaxed text-[var(--warn)]">
                    {t.redactWarn}
                  </p>
                </div>
              )}
            </section>

            <section aria-label={t.subsTitle} className="mt-4 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-6">
              <h3 className="flex items-center gap-2 text-lg font-bold">
                <PiggyBank size={20} color="var(--accent)" aria-hidden /> {t.subsTitle}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--dim)]">{t.subsSub}</p>
              <ModuleNote id="subscriptions" lang={lang} />
              {vaultBlocked && (
                <p className="mt-2 text-sm font-semibold text-[var(--dim)]">{t.vaultPrivate}</p>
              )}
              <button
                type="button"
                disabled={subsMut.isPending || vaultBlocked || !aiConsent}
                onClick={() => { setToolsError(""); subsMut.mutate(); }}
                className="mt-3 flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-3 font-bold text-[var(--on-accent)] disabled:opacity-50"
              >
                <PiggyBank size={18} aria-hidden /> {subsMut.isPending ? t.subsBusy : t.subsBtn}
              </button>
              {subsResult && (
                <div className="mt-4">
                  {subsResult.items.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-[var(--border)] p-4 text-center text-sm leading-relaxed text-[var(--dim)]">
                      {subsResult.summary || t.subsEmpty}
                    </p>
                  ) : (
                    <>
                      {subsResult.summary && (
                        <p className="whitespace-pre-wrap leading-relaxed"><bdi>{renderIsolatedText(subsResult.summary, lang)}</bdi></p>
                      )}
                      {subsResult.totalMonthly && (
                        <p className="mt-3 rounded-lg border border-[var(--accent)] p-3 text-center">
                          <span className="block text-xs font-bold text-[var(--dim)]">{t.subsTotal}</span>
                          <span className="font-display text-2xl font-bold tabular-nums text-[var(--accent)]">
                            {subsResult.totalMonthly}
                          </span>
                        </p>
                      )}
                      <ul className="mt-3 space-y-2.5">
                        {subsResult.items.map((item, i) => (
                          <li key={i} className="rounded-lg border border-[var(--border)] p-3">
                            <p className="flex flex-wrap items-baseline gap-2 font-bold">
                              {item.name}
                              <span className="rounded-full border border-[var(--border)] px-2 py-0.5 text-xs font-semibold text-[var(--dim)]">
                                {t.confidence[item.confidence]}
                              </span>
                              <span className="ms-auto tabular-nums text-[var(--accent)]">
                                <bdi>{dotJoinedText([item.amount, item.period])}</bdi>
                              </span>
                            </p>
                            <p className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-sm text-[var(--dim)]">
                              {item.yearlyCost && (
                                <span className="tabular-nums"><bdi>{`${item.yearlyCost} ${t.perYear}`}</bdi></span>
                              )}
                              {item.renewalDate && (
                                <span><bdi>{labeledText(t.renewal, item.renewalDate)}</bdi></span>
                              )}
                              <span><bdi>{labeledText(t.sourceDoc, item.sourceTitle)}</bdi></span>
                            </p>
                            <p className="mt-1.5 text-sm leading-relaxed">
                              <span className="font-bold text-[var(--ok)]">{`${t.savingsAction}: `}</span>
                              {item.savingsAction}
                            </p>
                          </li>
                        ))}
                      </ul>
                      {subsResult.savingsIdeas.length > 0 && (
                        <>
                          <h4 className="mt-4 font-bold text-[var(--ok)]">{t.savingsIdeas}</h4>
                          <ul className="mt-1.5 list-disc space-y-1 ps-5 text-sm leading-relaxed text-[var(--dim)]">
                            {subsResult.savingsIdeas.map((s, i) => <li key={i}>{s}</li>)}
                          </ul>
                        </>
                      )}
                    </>
                  )}
                </div>
              )}
            </section>
          </section>
        )}

        {view === "control" && (<><ModeToggle lang={lang} animeMode={animeMode} setAnimeMode={setAnimeMode} /><Suspense fallback={<ViewLoading lang={lang} />}><ControlCenter lang={lang} onNavigate={setView} /></Suspense></>)}

        {view === "shield" && (
          <>
            <ModeToggle lang={lang} animeMode={animeMode} setAnimeMode={setAnimeMode} />
            <Suspense fallback={(
              <section className="bv-shield-loading" aria-busy="true" aria-live="polite">
                <ShieldCheck size={34} color="var(--accent)" aria-hidden />
                <p>{SHIELD_LOADING[lang]}</p>
                <span className="bv-shield-loading-bar" aria-hidden />
              </section>
            )}>
              <Shield lang={lang} />
            </Suspense>
          </>
        )}

        {view === "money" && (<><ModeToggle lang={lang} animeMode={animeMode} setAnimeMode={setAnimeMode} /><Suspense fallback={<ViewLoading lang={lang} />}><Money lang={lang} onNavigate={setView} /></Suspense></>)}

        {view === "legal" && (<><ModeToggle lang={lang} animeMode={animeMode} setAnimeMode={setAnimeMode} /><Suspense fallback={<ViewLoading lang={lang} />}><Legal lang={lang} onNavigate={setView} /></Suspense></>)}

        {view === "family" && (<><ModeToggle lang={lang} animeMode={animeMode} setAnimeMode={setAnimeMode} /><Suspense fallback={<ViewLoading lang={lang} />}><Family lang={lang} onNavigate={setView} /></Suspense></>)}

        {view === "business" && (<><ModeToggle lang={lang} animeMode={animeMode} setAnimeMode={setAnimeMode} /><Suspense fallback={<ViewLoading lang={lang} />}><Business lang={lang} onNavigate={setView} /></Suspense></>)}

        {view === "operations" && (<><ModeToggle lang={lang} animeMode={animeMode} setAnimeMode={setAnimeMode} /><Suspense fallback={<ViewLoading lang={lang} />}><Operations lang={lang} onNavigate={setView} /></Suspense></>)}
        {view === "sentinel" && (<><ModeToggle lang={lang} animeMode={animeMode} setAnimeMode={setAnimeMode} /><Suspense fallback={<ViewLoading lang={lang} />}><Sentinel lang={lang} onNavigate={setView} /></Suspense></>)}
        {view === "trust" && (<><ModeToggle lang={lang} animeMode={animeMode} setAnimeMode={setAnimeMode} /><Suspense fallback={<ViewLoading lang={lang} />}><TrustNetwork lang={lang} onNavigate={setView} /></Suspense></>)}

        {view === "history" && (
          <section data-guide="vault" className="bv-vault-page py-6" aria-label={t.historyTitle}>
            <ModeToggle lang={lang} animeMode={animeMode} setAnimeMode={setAnimeMode} />
            <Dashboard lang={lang} deadlines={deadlines} />
            <h2 className="flex items-center gap-2 text-2xl font-bold">
              <Vault size={24} className="bv-page-heading-icon" color="var(--accent)" aria-hidden /> {t.historyTitle}
            </h2>
            <ModuleNote id="vault" lang={lang} />
            {vaultAccess === null ? (
              <p className="mt-4 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-5 text-center leading-relaxed" role="status">
                <ShieldCheck size={22} color="var(--accent)" aria-hidden className="mx-auto mb-2" />
                {t.vaultPrivate}
              </p>
            ) : vaultBlocked ? (
              <p className="mt-4 rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--surface)] p-5 text-center leading-relaxed">
                <ShieldCheck size={22} color="var(--accent)" aria-hidden className="mx-auto mb-2" />
                {t.vaultPrivate}
              </p>
            ) : (
              <>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              {[
                [stats.total, t.statsAnalyses],
                [stats.high, t.statsHigh],
                [stats.actions, t.statsActions],
              ].map(([n, label]) => (
                <div key={label as string} className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-3">
                  <p className="font-display text-2xl font-bold tabular-nums text-[var(--accent)]">{n}</p>
                  <p className="text-xs text-[var(--dim)]">{label}</p>
                </div>
              ))}
            </div>

            <div className="bv-module mt-6 rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--surface)] p-4">
              <h3 className="flex items-center gap-2 text-lg font-bold">
                <BellRing size={20} color="var(--accent)" aria-hidden /> {t.deadlinesTitle}
                {openDeadlineCount > 0 && (
                  <span className="rounded-full bg-[var(--accent)] px-2 py-0.5 text-xs font-bold text-[var(--on-accent)]">
                    {openDeadlineCount}
                  </span>
                )}
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{t.deadlinesSub}</p>
              <p className="mt-1 text-xs leading-relaxed text-[var(--dim)]">{DEADLINE_ALERT[lang].honest}</p>
              <ModuleNote id="deadlines" lang={lang} />
              {deadlines.length === 0 ? (
                <p className="mt-3 rounded-lg border border-dashed border-[var(--border)] p-4 text-center text-sm text-[var(--dim)]">
                  {t.noDeadlines}
                </p>
              ) : (
                <ul className="mt-3 space-y-2.5">
                  {deadlines.map((d) => {
                    const days = daysUntil(d.dueDate);
                    const color = d.status === "done" ? "var(--dim)" : days < 0 ? "var(--danger)" : days <= 7 ? "var(--warn)" : "var(--ok)";
                    return (
                      <li key={d.id} className={`rounded-lg border border-[var(--border)] p-3 ${d.status === "done" ? "opacity-60" : ""}`}>
                        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                          <span className={`font-bold ${d.status === "done" ? "line-through" : ""}`}>{d.title}</span>
                          <span className="rounded-full px-2 py-0.5 text-xs font-bold tabular-nums" style={{ color, border: `1px solid ${color}` }}>
                            <bdi>{deadlineChipText(t, lang, d.dueDate)}</bdi>
                          </span>
                          {d.status === "snoozed" && d.snoozedUntil && (
                            <span className="text-xs font-semibold text-[var(--dim)]">
                              {t.snoozedUntil.replace("{date}", fmtDate(lang, d.snoozedUntil))}
                            </span>
                          )}
                        </div>
                        {(d.note || d.analysisTitle) && (
                          <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
                            {d.analysisTitle ? `${d.analysisTitle} — ` : ""}{d.note ?? ""}
                          </p>
                        )}
                        <div className="mt-2 flex flex-wrap gap-2">
                          {d.status !== "done" ? (
                            <button type="button" onClick={() => updateDeadlineMut.mutate({ id: d.id, status: "done" })} className="flex items-center gap-1.5 rounded-full border border-[var(--ok)] px-3 py-1.5 text-xs font-bold text-[var(--ok)]">
                              <Check size={13} aria-hidden /> {t.markDone}
                            </button>
                          ) : (
                            <button type="button" onClick={() => updateDeadlineMut.mutate({ id: d.id, status: "open" })} className="flex items-center gap-1.5 rounded-full border border-[var(--border)] px-3 py-1.5 text-xs font-bold">
                              <RotateCcw size={13} aria-hidden /> {t.reopen}
                            </button>
                          )}
                          {d.status === "open" && (
                            <button type="button" onClick={() => updateDeadlineMut.mutate({ id: d.id, status: "snoozed" })} className="flex items-center gap-1.5 rounded-full border border-[var(--border)] px-3 py-1.5 text-xs font-bold text-[var(--dim)]">
                              <Clock size={13} aria-hidden /> {t.snooze7}
                            </button>
                          )}
                          <button type="button" aria-label={`${t.icsBtn}: ${d.title}`} onClick={() => downloadIcs(d)} className="flex items-center gap-1.5 rounded-full border border-[var(--accent)] px-3 py-1.5 text-xs font-bold text-[var(--accent)]">
                            <CalendarPlus size={13} aria-hidden /> {t.icsBtn}
                          </button>
                          <button type="button" aria-label={`${t.del}: ${d.title}`} onClick={() => delDeadlineMut.mutate(d.id)} className="flex items-center gap-1.5 rounded-full border border-[var(--border)] px-3 py-1.5 text-xs font-bold text-[var(--dim)]">
                            <Trash2 size={13} aria-hidden /> {t.del}
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
              <form
                className="mt-4 border-t border-[var(--border)] pt-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (newDeadlineTitle.trim() && newDeadlineDate && !addDeadlineMut.isPending) addDeadlineMut.mutate();
                }}
              >
                <p className="text-sm font-bold">{t.addDeadlineTitle}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <input
                    aria-label={t.addDeadlineTitle}
                    value={newDeadlineTitle}
                    {...FIELDS.addDeadline.title}
                    onChange={(e) => setNewDeadlineTitle(e.target.value)}
                    placeholder={t.deadlineTitlePh}
                    className="min-w-0 flex-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5"
                  />
                  <input
                    aria-label={t.deadlinesTitle}
                    type="date"
                    value={newDeadlineDate}
                    onChange={(e) => setNewDeadlineDate(e.target.value)}
                    className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 tabular-nums"
                  />
                  <button
                    type="submit"
                    disabled={!newDeadlineTitle.trim() || !newDeadlineDate || addDeadlineMut.isPending}
                    className="rounded-lg bg-[var(--accent)] px-4 py-2.5 font-bold text-[var(--on-accent)] disabled:opacity-50"
                  >
                    {t.addBtn}
                  </button>
                </div>
              </form>
            </div>

            <div className="bv-module mt-6 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4">
              <h3 className="flex items-center gap-2 text-lg font-bold">
                <Route size={20} color="var(--accent)" aria-hidden /> {t.casesTitle}
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{t.casesSub}</p>
              <ModuleNote id="cases" lang={lang} />
              {toolsError && (
                <p role="alert" className="mt-3 rounded-lg border border-[var(--danger)] p-3 text-sm font-semibold text-[var(--danger)]">
                  {toolsError}
                </p>
              )}
              <form
                className="mt-3 flex flex-wrap gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (caseTitle.trim() && !createCaseMut.isPending) createCaseMut.mutate();
                }}
              >
                <input
                  aria-label={t.createCase}
                  value={caseTitle}
                  {...FIELDS.createCase.title}
                  onChange={(e) => setCaseTitle(e.target.value)}
                  placeholder={t.caseNamePh}
                  className="min-w-0 flex-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5"
                />
                <button
                  type="submit"
                  disabled={!caseTitle.trim() || createCaseMut.isPending}
                  className="rounded-lg bg-[var(--accent)] px-4 py-2.5 font-bold text-[var(--on-accent)] disabled:opacity-50"
                >
                  {t.createCase}
                </button>
              </form>
              {cases.length === 0 ? (
                <p className="mt-3 rounded-lg border border-dashed border-[var(--border)] p-4 text-center text-sm text-[var(--dim)]">
                  {t.noCases}
                </p>
              ) : (
                <>
                  <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={t.casesTitle}>
                    {cases.map((c) => (
                      <span key={c.id} className="flex items-center overflow-hidden rounded-full border border-[var(--border)]">
                        <button
                          type="button"
                          aria-pressed={selectedCaseId === c.id}
                          onClick={() => setSelectedCaseId(selectedCaseId === c.id ? null : c.id)}
                          className={`px-3.5 py-1.5 text-sm font-semibold ${
                            selectedCaseId === c.id
                              ? "bg-[var(--accent)] text-[var(--on-accent)]"
                              : "text-[var(--dim)]"
                          }`}
                        >
                          {c.title} ({c.documentCount})
                        </button>
                        <button
                          type="button"
                          aria-label={`${t.deleteCase}: ${c.title}`}
                          onClick={() => deleteCaseMut.mutate(c.id)}
                          className="flex h-9 w-8 items-center justify-center text-[var(--dim)]"
                        >
                          <Trash2 size={14} aria-hidden />
                        </button>
                      </span>
                    ))}
                  </div>
                  {selectedCaseId != null && timeline?.case && (
                    <div className="mt-4">
                      <p className="flex flex-wrap gap-2 text-xs font-semibold">
                        <span className="rounded-full border border-[var(--border)] px-2 py-0.5 tabular-nums">
                          {timeline.documents.length} {t.caseDocs}
                        </span>
                        <span className="rounded-full border border-[var(--warn)] px-2 py-0.5 tabular-nums text-[var(--warn)]">
                          {timeline.openDeadlines} {t.openDeadlinesLabel}
                        </span>
                        {timeline.overdueDeadlines > 0 && (
                          <span className="rounded-full border border-[var(--danger)] px-2 py-0.5 tabular-nums text-[var(--danger)]">
                            {timeline.overdueDeadlines} {t.overdueLabel}
                          </span>
                        )}
                      </p>
                      <h4 className="mt-3 font-bold text-[var(--accent)]">{t.timeline}</h4>
                      {timeline.events.length === 0 ? (
                        <p className="mt-2 rounded-lg border border-dashed border-[var(--border)] p-4 text-center text-sm text-[var(--dim)]">
                          {t.caseEmpty}
                        </p>
                      ) : (
                        <ol className="relative mt-3 space-y-3 border-s-2 border-[var(--accent-soft)] ps-5">
                          {timeline.events.map((ev, i) => (
                            <li key={i} className="relative">
                              <span
                                className="absolute -start-[1.65rem] top-1 flex h-4 w-4 items-center justify-center rounded-full border-2"
                                style={{
                                  borderColor:
                                    ev.kind === "deadline"
                                      ? ev.status === "done"
                                        ? "var(--dim)"
                                        : daysUntil(ev.date) < 0
                                          ? "var(--danger)"
                                          : "var(--warn)"
                                      : ev.kind === "amount"
                                        ? "var(--ok)"
                                        : "var(--accent)",
                                  background: "var(--surface)",
                                }}
                                aria-hidden
                              />
                              <p className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                                <span className="text-xs font-bold tabular-nums text-[var(--dim)]">
                                  {fmtDate(lang, ev.date)}
                                </span>
                                <span className="rounded-full border border-[var(--border)] px-2 py-0.5 text-xs font-semibold text-[var(--dim)]">
                                  {t.eventKinds[ev.kind]}
                                </span>
                                <span className={`font-bold ${ev.kind === "deadline" && ev.status === "done" ? "line-through opacity-60" : ""}`}>
                                  {ev.title}
                                </span>
                                {ev.amount && (
                                  <span className="font-bold tabular-nums text-[var(--accent)]">{ev.amount}</span>
                                )}
                                {ev.kind === "deadline" && ev.status !== "done" && (
                                  <span
                                    className="text-xs font-bold tabular-nums"
                                    style={{ color: daysUntil(ev.date) < 0 ? "var(--danger)" : daysUntil(ev.date) <= 7 ? "var(--warn)" : "var(--ok)" }}
                                  >
                                    {dueLabel(t, ev.date, lang)}
                                  </span>
                                )}
                              </p>
                              {(ev.detail || ev.analysisTitle) && (
                                <p className="mt-0.5 line-clamp-2 text-sm leading-relaxed text-[var(--dim)]">
                                  {ev.kind !== "document" && ev.analysisTitle ? `${ev.analysisTitle} — ` : ""}
                                  {ev.detail}
                                </p>
                              )}
                            </li>
                          ))}
                        </ol>
                      )}
                    </div>
                  )}
                  {items.length > 0 && (
                    <div className="mt-4 border-t border-[var(--border)] pt-3">
                      <p className="text-sm font-bold text-[var(--dim)]">{t.assignCase}</p>
                      <ul className="mt-2 space-y-2">
                        {items.map((item) => (
                          <li key={item.id} className="flex items-center gap-2">
                            <span className="bv-doc-title min-w-0 flex-1 text-sm font-semibold" title={item.title}><bdi>{localizeResultLabel(item.title, lang)}</bdi></span>
                            <select
                              aria-label={`${t.assignCase}: ${item.title}`}
                              value={item.caseId ?? ""}
                              onChange={(e) =>
                                assignMut.mutate({
                                  analysisId: item.id,
                                  caseId: e.target.value === "" ? null : Number(e.target.value),
                                })
                              }
                              className="max-w-[45%] shrink-0 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 py-2 text-sm"
                            >
                              <option value="">{t.noCase}</option>
                              {cases.map((c) => (
                                <option key={c.id} value={c.id}>{c.title}</option>
                              ))}
                            </select>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="mt-8">
              <ModuleNote id="saved" lang={lang} />
            </div>
            <label className="mt-4 flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3">
              <Search size={17} color="var(--dim)" aria-hidden />
              <input
                aria-label={t.searchPh}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.searchPh}
                className="w-full bg-transparent py-2.5 outline-none"
              />
            </label>

            {history.isPending ? (
              <p className="mt-6 text-[var(--dim)]">…</p>
            ) : filtered.length === 0 ? (
              <p className="mt-6 rounded-[var(--radius)] border border-dashed border-[var(--border)] p-6 text-center text-[var(--dim)]">
                {t.emptyHistory}
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {filtered.map((item) => (
                  <li key={item.id} className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4">
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        aria-label={`${t.openAnalysis}: ${item.title}`}
                        onClick={() => openSaved.mutate(item.id)}
                        className="min-w-0 flex-1 text-start"
                      >
                        <span className="bv-doc-title block font-bold" title={item.title}><bdi>{localizeResultLabel(item.title, lang)}</bdi></span>
                        <span className="mt-1 line-clamp-2 block text-sm leading-relaxed text-[var(--dim)]">{renderIsolatedText(item.summary, lang)}</span>
                        <span className="mt-2 flex flex-wrap gap-2 text-xs">
                          <span className="rounded-full px-2 py-0.5 font-bold" style={{ color: riskColor(item.overallRisk), border: `1px solid ${riskColor(item.overallRisk)}` }}>
                            <bdi>{labeledText(t.riskScore, t.riskLevels[item.overallRisk])}</bdi>
                          </span>
                          <span className="rounded-full border border-[var(--border)] px-2 py-0.5 text-[var(--dim)]">
                            <bdi>{dotJoinedText([`${item.riskCount} ${t.risks}`, `${item.actionCount} ${t.steps}`])}</bdi>
                          </span>
                          <span className="rounded-full border border-[var(--border)] px-2 py-0.5 text-[var(--dim)]">
                            {item.sourceKind === "image" ? t.imageDoc : item.sourceKind === "pdf" ? t.pdfDoc : t.textDoc}
                          </span>
                          <span className="px-1 py-0.5 tabular-nums text-[var(--dim)]">
                            <span dir="ltr">{fmtDate(lang, item.createdAt.slice(0, 10))}</span>
                          </span>
                        </span>
                      </button>
                      {confirmDeleteId === item.id ? (
                        <span className="flex shrink-0 flex-col gap-1.5">
                          <span className="text-xs font-bold text-[var(--danger)]">{t.confirmDel}</span>
                          <button type="button" onClick={() => del.mutate(item.id)} className="rounded-lg bg-[var(--danger)] px-2.5 py-1.5 text-xs font-bold text-white">
                            {t.yes}
                          </button>
                          <button type="button" onClick={() => setConfirmDeleteId(null)} className="rounded-lg border border-[var(--border)] px-2.5 py-1.5 text-xs font-semibold">
                            {t.cancel}
                          </button>
                        </span>
                      ) : (
                        <button
                          type="button"
                          aria-label={`${t.del}: ${item.title}`}
                          onClick={() => setConfirmDeleteId(item.id)}
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border)] text-[var(--dim)]"
                        >
                          <Trash2 size={16} aria-hidden />
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {items.length > 0 &&
              (confirmClear ? (
                <div className="mt-5 flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-[var(--danger)]">{t.confirmDel}</span>
                  <button type="button" onClick={() => clear.mutate()} className="rounded-lg bg-[var(--danger)] px-3 py-2 text-sm font-bold text-white">
                    {t.yes}
                  </button>
                  <button type="button" onClick={() => setConfirmClear(false)} className="rounded-lg border border-[var(--border)] px-3 py-2 text-sm font-semibold">
                    {t.cancel}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="mt-5 flex items-center gap-2 rounded-full border border-[var(--danger)] px-3.5 py-2 text-sm font-semibold text-[var(--danger)]"
                >
                  <Trash2 size={15} aria-hidden /> {t.clearAll}
                </button>
              ))}
              </>
            )}
          </section>
        )}

        {view === "developers" && (<><ModeToggle lang={lang} animeMode={animeMode} setAnimeMode={setAnimeMode} /><Suspense fallback={<ViewLoading lang={lang} />}><Developers lang={lang} onNavigate={setView} /></Suspense></>)}

        {view === "about" && (
          <section data-guide="trust" className="bv-about-page py-6" aria-label={t.aboutTitle}>
            <ModeToggle lang={lang} animeMode={animeMode} setAnimeMode={setAnimeMode} />
            <h2 className="text-2xl font-bold">{t.aboutTitle}</h2>
            <p className="mt-3 leading-relaxed text-[var(--dim)]">{t.aboutBody}</p>
            <ModuleNote id="trust" lang={lang} />
            <p className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[var(--accent)] px-3 py-1 text-xs font-semibold text-[var(--accent)]">
              <ShieldCheck size={14} aria-hidden /> {t.freeBadge}
            </p>

            <div className="bv-module bv-trust-contact mt-4 rounded-[var(--radius)] border border-[var(--accent)] p-4">
              <p className="flex items-center gap-2 font-bold">
                <Mail size={18} color="var(--accent)" aria-hidden /> {t.contactTitle}
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--dim)]">{t.ownerLine}</p>
              <p className="mt-2 text-sm font-semibold">{t.addressLabel}</p>
              <address dir="ltr" className="mt-0.5 inline-block text-left text-sm not-italic leading-relaxed text-[var(--dim)]">
                {IMPRESSUM_ADDRESS.map((line) => (
                  <span key={line} className="block">{line}</span>
                ))}
              </address>
              <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{t.contactBody}</p>
              <ModuleNote id="contact" lang={lang} />
              <a
                href="mailto:contact@bismarkvault.org"
                dir="ltr"
                className="mt-2 inline-flex min-h-9 items-center gap-2 rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-bold text-[var(--on-accent)]"
              >
                <Mail size={15} aria-hidden /> contact@bismarkvault.org
              </a>
            </div>


            <p className="font-display mt-5 text-xl font-bold italic leading-relaxed text-[var(--accent)]">
              “{t.mission}”
            </p>

            <h3 className="mt-8 flex items-center gap-2 text-lg font-bold">
              <ShieldCheck size={20} color="var(--accent)" aria-hidden /> {t.trustTitle}
            </h3>
            <p className="mt-2 leading-relaxed text-[var(--dim)]">{t.trustIntro}</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {[
                [t.trustDataTitle, t.trustDataBody],
                [t.trustVaultTitle, t.trustVaultBody],
                [t.trustNoSellTitle, t.trustNoSellBody],
              ].map(([name, body]) => (
                <div key={name} className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4">
                  <p className="font-bold">{name}</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--dim)]">{body}</p>
                </div>
              ))}
              <div className="rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--accent-soft)] p-4">
                <p className="font-bold">{t.roadmapTitle}</p>
                <ol className="mt-1.5 list-decimal space-y-1.5 ps-5 text-sm leading-relaxed text-[var(--dim)]">
                  {t.roadmap.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setTourStep(0)}
              className="mt-4 flex items-center gap-2 rounded-full border border-[var(--accent)] px-4 py-2 text-sm font-bold text-[var(--accent)]"
            >
              <Compass size={16} aria-hidden /> {t.tourBtn}
            </button>

            {feedbackQuery.data?.vaultAccess && (
              <>
                <h3 className="mt-8 flex items-center gap-2 text-lg font-bold">
                  <Star size={20} color="var(--accent)" aria-hidden /> {t.feedbackInboxTitle}
                  {feedbackQuery.data.average !== null && (
                    <span className="text-sm font-semibold text-[var(--accent)]">
                      <span>{ratingSummaryText(t, feedbackQuery.data.average, feedbackQuery.data.items.length)}</span>
                    </span>
                  )}
                </h3>
                <ModuleNote id="feedbackInbox" lang={lang} />
                {feedbackQuery.data.items.length === 0 ? (
                  <p className="mt-2 text-sm text-[var(--dim)]">{t.feedbackEmpty}</p>
                ) : (
                  <div className="mt-3 space-y-2">
                    {feedbackQuery.data.items.map((f) => (
                      <div key={f.id} className="flex items-start gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3">
                        <span className="flex shrink-0 items-center gap-0.5" aria-label={`${f.rating} / 5`}>
                          {[1, 2, 3, 4, 5].map((n) => (
                            <Star key={n} size={14} aria-hidden color={n <= f.rating ? "var(--accent)" : "var(--dim)"} fill={n <= f.rating ? "var(--accent)" : "none"} />
                          ))}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block whitespace-pre-wrap text-sm leading-relaxed">{f.comment || "—"}</span>
                          <span className="mt-0.5 block text-xs text-[var(--dim)]">
                            <span aria-hidden><LangFlag lang={f.language} /></span>{" "}<bdi>{dotJoinedText([LANG_NAMES[f.language], t.countries[f.country], fmtDate(lang, f.createdAt.slice(0, 10))])}</bdi>
                          </span>
                        </span>
                        <button
                          type="button"
                          aria-label={t.del}
                          onClick={() => delFeedbackMut.mutate(f.id)}
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border)] text-[var(--dim)]"
                        >
                          <Trash2 size={15} aria-hidden />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}

            <h3 className="mt-8 text-lg font-bold">{t.howTitle}</h3>
            <ModuleNote id="how" lang={lang} />
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {t.how.map(([name, body], i) => {
                const icons = [FileText, Wallet, Scale, ListChecks, Wrench, Volume2];
                const Icon = icons[i] ?? FileText;
                return (
                  <div key={name} className="rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] p-4">
                    <p className="flex items-center gap-2 font-bold">
                      <Icon size={18} color="var(--accent)" aria-hidden /> {name}
                    </p>
                    <p className="mt-1.5 text-sm leading-relaxed text-[var(--dim)]">{body}</p>
                  </div>
                );
              })}
            </div>

            <h3 id="privacy" className="mt-8 text-lg font-bold">{t.privacyTitle}</h3>
            <ModuleNote id="privacy" lang={lang} />
            <LegalText text={LEGAL_TEXTS[lang].privacy} lang={lang} />

            <h3 id="impressum" className="mt-8 text-lg font-bold">{t.legalTitle}</h3>
            <ModuleNote id="legal" lang={lang} />
            <p className="mt-2 whitespace-pre-line leading-relaxed text-[var(--dim)]">{t.legalBody}</p>
            <h3 id="terms" className="mt-8 text-lg font-bold">{LEGAL_TEXTS[lang].termsTitle}</h3>
            <LegalText text={LEGAL_TEXTS[lang].terms} lang={lang} />
            <p className="mt-2 font-semibold">{t.ownerLine}</p>
            <p className="mt-2 font-semibold">{t.addressLabel}</p>
            <address dir="ltr" className="mt-0.5 inline-block text-left not-italic leading-relaxed text-[var(--dim)]">
              {IMPRESSUM_ADDRESS.map((line) => (
                <span key={line} className="block">{line}</span>
              ))}
            </address>
            <p className="mt-1 text-[var(--dim)]">
              {t.contactBody}{" "}
              <a href="mailto:contact@bismarkvault.org" dir="ltr" className="font-bold text-[var(--accent)] underline underline-offset-4">
                contact@bismarkvault.org
              </a>
            </p>
            <p className="mt-4 rounded-lg border border-[var(--warn)] p-3 text-sm font-semibold text-[var(--warn)]">
              {t.disclaimer}
            </p>
          </section>
        )}


      </main>
      <footer className="bv-footer">
        <div className="bv-footer-inner">
          <p className="font-display bv-footer-mission">{t.mission}</p>
          <div className="bv-footer-cols">
            <nav aria-label="Main" className="bv-footer-col">
              <button type="button" onClick={goAnalyze}>{t.navAnalyze}</button>
              <button type="button" onMouseEnter={() => preloadView("control")} onFocus={() => preloadView("control")} onTouchStart={() => preloadView("control")} onClick={() => setView("control")}>{{ ar: "مركز السيطرة والكبح", en: "Control & Brake Center", de: "Kontroll- & Bremszentrum", es: "Centro de control y freno", fr: "Centre de contrôle et de freinage", tr: "Kontrol ve Fren Merkezi" }[lang]}</button>
              <button type="button" onMouseEnter={() => preloadView("shield")} onFocus={() => preloadView("shield")} onTouchStart={() => preloadView("shield")} onClick={() => setView("shield")}>{{ ar: "الدرع", en: "Shield", de: "Schild", es: "Escudo", fr: "Bouclier", tr: "Kalkan" }[lang]}</button>
              <button type="button" onMouseEnter={() => preloadView("money")} onFocus={() => preloadView("money")} onTouchStart={() => preloadView("money")} onClick={() => setView("money")}>{{ ar: "المال", en: "Money", de: "Geld", es: "Dinero", fr: "Argent", tr: "Para" }[lang]}</button>
              <button type="button" onMouseEnter={() => preloadView("legal")} onFocus={() => preloadView("legal")} onTouchStart={() => preloadView("legal")} onClick={() => setView("legal")}>{{ ar: "القانون والإدارة", en: "Legal & Admin", de: "Recht & Verwaltung", es: "Legal y administración", fr: "Droit et administration", tr: "Hukuk ve İdare" }[lang]}</button>
              <button type="button" onMouseEnter={() => preloadView("family")} onFocus={() => preloadView("family")} onTouchStart={() => preloadView("family")} onClick={() => setView("family")}>{{ ar: "العائلة", en: "Family", de: "Familie", es: "Familia", fr: "Famille", tr: "Aile" }[lang]}</button>
              <button type="button" onMouseEnter={() => preloadView("business")} onFocus={() => preloadView("business")} onTouchStart={() => preloadView("business")} onClick={() => setView("business")}>{{ ar: "الأعمال", en: "Business", de: "Unternehmen", es: "Empresas", fr: "Entreprises", tr: "İşletme" }[lang]}</button>
              <button type="button" onMouseEnter={() => preloadView("operations")} onFocus={() => preloadView("operations")} onTouchStart={() => preloadView("operations")} onClick={() => setView("operations")}>{{ ar: "العمليات", en: "Operations", de: "Abläufe", es: "Operaciones", fr: "Opérations", tr: "Operasyonlar" }[lang]}</button>
              <button type="button" onMouseEnter={() => preloadView("tools")} onFocus={() => preloadView("tools")} onTouchStart={() => preloadView("tools")} onClick={() => setView("tools")}>{t.navTools}</button>
              <button type="button" onMouseEnter={() => preloadView("history")} onFocus={() => preloadView("history")} onTouchStart={() => preloadView("history")} onClick={() => setView("history")}>{t.navHistory}</button>
              <button type="button" onMouseEnter={() => preloadView("developers")} onFocus={() => preloadView("developers")} onTouchStart={() => preloadView("developers")} onClick={() => setView("developers")}>{{ ar: "المطورون", en: "Developers", de: "Entwickler", es: "Desarrolladores", fr: "Développeurs", tr: "Geliştiriciler" }[lang]}</button>
              <button type="button" onMouseEnter={() => preloadView("about")} onFocus={() => preloadView("about")} onTouchStart={() => preloadView("about")} onClick={() => setView("about")}>{{ ar: "الثقة", en: "Trust", de: "Vertrauen", es: "Confianza", fr: "Confiance", tr: "Güven" }[lang]}</button>
            </nav>
            <div className="bv-footer-col">
              <p className="bv-footer-head">{t.contactTitle}</p>
              <a href="mailto:contact@bismarkvault.org" dir="ltr" aria-label={t.contactTitle} className="bv-footer-mail">
                <Mail size={14} aria-hidden /> contact@bismarkvault.org
              </a>
              <a className="bv-footer-legal" href="/impressum">Impressum</a>
              <a className="bv-footer-legal" href="/datenschutz">Datenschutz</a>
              <a className="bv-footer-legal" href="/agb">AGB</a>
              <address dir="ltr" className="not-italic leading-relaxed">
                {IMPRESSUM_ADDRESS.map((line) => (
                  <span key={line} className="block">{line}</span>
                ))}
              </address>
            </div>
            <div className="bv-footer-col">
              <p className="bv-footer-head bv-footer-brand" dir="ltr"><img src={bismarkVaultLogo} alt="" width={20} height={30} />{"BismarkVault "}<span className="bv-wordmark-ai text-[var(--accent)]">AI</span></p>
              <p>{t.tagline}</p>
              <p>{t.freeBadge}</p>
              <p>Malek Alsirreih, Mettmann</p>
            </div>
          </div>
          <div className="bv-footer-bottom">
            <span dir="ltr">© 2026 BismarkVault AI</span>
            <span>{t.freeBadge}</span>
            <button type="button" className="underline underline-offset-4" onClick={async () => {
              const password = window.prompt({ ar: "كلمة مرور المالك", en: "Owner password", de: "Inhaber-Passwort", es: "Contraseña del propietario", fr: "Mot de passe du propriétaire", tr: "Sahip parolası" }[lang]);
              if (!password) return;
              const res = await fetch("/api/owner-login", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ password }) });
              if (res.ok) window.location.reload(); else window.alert("Login failed");
            }}>{{ ar: "دخول المالك", en: "Owner login", de: "Inhaber-Login", es: "Acceso del propietario", fr: "Connexion du propriétaire", tr: "Sahip girişi" }[lang]}</button>
          </div>
        </div>
      </footer>

      {tourStep !== null && GUIDE_TEXT[lang][tourStep] && (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center p-3 pb-safe sm:p-5" role="dialog" aria-label={t.tourBtn}>
          <div className="bv-guide-card pointer-events-auto w-full max-w-xl border border-[var(--accent)] p-5">
            <div className="flex items-center gap-3">
              <span className="bv-brand-mark flex h-11 w-11 items-center justify-center rounded-2xl border border-[var(--accent)]">
                <Compass size={20} color="var(--accent)" aria-hidden />
              </span>
              <p className="text-sm font-bold tabular-nums text-[var(--dim)]">{tourStep + 1} / {GUIDE_STEPS.length}</p>
              <button
                type="button"
                onClick={closeTour}
                className="ms-auto rounded-full border border-[var(--border)] px-3.5 py-1.5 text-sm font-semibold text-[var(--dim)]"
              >
                {t.tourSkip}
              </button>
            </div>
            <h2 className="mt-4 text-xl font-bold">{GUIDE_TEXT[lang][tourStep]?.title}</h2>
            <p className="mt-2 leading-relaxed text-[var(--dim)]">{GUIDE_TEXT[lang][tourStep]?.body}</p>
            <div className="mt-4 flex justify-center gap-1.5" aria-hidden>
              {GUIDE_STEPS.map((_, i) => (
                <span key={i} className={`h-2 rounded-full transition-all duration-300 ${i === tourStep ? "w-7 bg-[var(--accent)]" : "w-2 bg-[var(--border)]"}`} />
              ))}
            </div>
            <div className="mt-5 flex gap-2">
              {tourStep > 0 && (
                <button
                  type="button"
                  onClick={() => setTourStep(tourStep - 1)}
                  className="flex-1 rounded-full border border-[var(--border)] px-4 py-2.5 text-sm font-semibold"
                >
                  {t.tourBack}
                </button>
              )}
              <button
                type="button"
                onClick={() => (tourStep >= GUIDE_STEPS.length - 1 ? closeTour() : setTourStep(tourStep + 1))}
                className="flex-1 rounded-full bg-[var(--accent)] px-4 py-2.5 text-sm font-bold text-[var(--on-accent)]"
              >
                {tourStep >= GUIDE_STEPS.length - 1 ? t.tourDone : t.tourNext}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SourceLink({ lang, sourceText, candidates }: {
  lang: Lang;
  sourceText: string;
  candidates: (string | null | undefined)[];
}) {
  const [open, setOpen] = useState(false);
  const match = useMemo(
    () => (open ? findSourceExcerpt(sourceText, candidates) : null),
    [open, sourceText, candidates],
  );
  const label = SOURCE_LINK[lang];
  return (
    <span className="block">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="mt-1.5 inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[var(--border)] px-3 py-1.5 text-xs font-bold text-[var(--accent)]"
      >
        <FileSearch size={13} aria-hidden /> {open ? label.hide : label.show}
      </button>
      {open && (
        match ? (
          <blockquote className="bv-source-excerpt">
            <span className="mb-1 block text-xs font-bold text-[var(--dim)]">{label.title}</span>
            <mark>{match.line}</mark>
          </blockquote>
        ) : (
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--dim)]">{label.notFound}</p>
        )
      )}
    </span>
  );
}

function ResultView({
  t, lang, resultLanguage, country, saved, title, result: r, sourceText, copied, onCopy, onDownload,
}: {
  t: (typeof T)[Lang];
  lang: Lang;
  resultLanguage: Lang;
  country: Country;
  saved: boolean;
  title: string;
  result: Result;
  sourceText: string;
  copied: boolean;
  onCopy: () => void;
  onDownload: () => void;
}) {
  const aiConsent = useAiConsent();
  const [xray, setXray] = useState<{ index: number; data: XrayResult } | null>(null);
  const [xrayError, setXrayError] = useState(false);
  const [clauseCopied, setClauseCopied] = useState(false);
  const xrayMutation = useMutation({
    mutationFn: (args: { index: number; clause: string; clauseTitle: string }) =>
      api.clauseXray({ clause: args.clause, clauseTitle: args.clauseTitle, language: lang, country, contextText: sourceText, aiConsent: hasAiConsent() }),
    onSuccess: (data, args) => {
      setXray({ index: args.index, data });
      setXrayError(false);
    },
    onError: () => setXrayError(true),
  });
  const gaugePct = r.overallRisk === "high" ? 92 : r.overallRisk === "medium" ? 58 : r.overallRisk === "low" ? 22 : 8;
  const [speaking, setSpeaking] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  useEffect(() => {
    return () => {
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, []);
  function toggleSpeech() {
    if (!("speechSynthesis" in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const utter = new SpeechSynthesisUtterance(`${title}. ${r.summary}`);
    utter.lang = lang === "ar" ? "ar-SA" : LOCALES[lang];
    const voice = window.speechSynthesis
      .getVoices()
      .find((v) => v.lang.toLowerCase().startsWith(lang));
    if (voice) utter.voice = voice;
    utter.rate = 0.95;
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utter);
    setSpeaking(true);
  }
  return (
    <section aria-label={t.resultTitle} className="mt-4 rounded-[var(--radius)] border border-[var(--accent)] bg-[var(--surface)] p-4 sm:p-6">
      <AiConsentGate lang={lang} />
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-bold">{t.resultTitle}</h2>
          <p className="bv-result-doc-title bv-doc-title mt-0.5 font-semibold text-[var(--dim)]" title={title}><bdi>{localizeResultLabel(title, lang)}</bdi></p>
          <ModuleNote id="result" lang={lang} />
          {r.detectedType && (
            <p className="mt-1 text-sm text-[var(--dim)]">
              <bdi>{labeledText(t.detected, localizeResultLabel(r.detectedType, lang))}</bdi>
            </p>
          )}
        </div>
        <div className="w-36 shrink-0">
          <p className="flex items-center gap-1.5 text-xs font-bold text-[var(--dim)]">
            <Gauge size={14} aria-hidden /> {t.riskScore}
          </p>
          <p className="text-lg font-bold" style={{ color: riskColor(r.overallRisk) }}>
            {t.riskLevels[r.overallRisk]}
          </p>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-[var(--accent-soft)]" role="img" aria-label={`${t.riskScore}: ${t.riskLevels[r.overallRisk]}`}>
            <div className="h-full rounded-full" style={{ width: `${gaugePct}%`, background: riskColor(r.overallRisk) }} />
          </div>
        </div>
      </div>

      {resultLanguage !== lang && (
        <p className="mt-3 rounded-lg bg-[var(--accent-soft)] px-3 py-2 text-xs font-semibold leading-relaxed text-[var(--dim)]">
          {RESULT_UI_TEXT[lang].resultLanguageNote}
        </p>
      )}

      <h3 className="mt-5 font-bold text-[var(--accent)]">{t.summary}</h3>
      <p className="mt-1.5 whitespace-pre-wrap leading-relaxed"><bdi>{renderIsolatedText(r.summary, lang)}</bdi></p>

      {r.keyFacts.length > 0 && (
        <>
          <h3 className="mt-6 flex items-center gap-2 font-bold text-[var(--accent)]">
            <CalendarClock size={17} aria-hidden /> {t.keyFacts}
          </h3>
          <div className="mt-2 overflow-hidden rounded-lg border border-[var(--border)]">
            {r.keyFacts.map((f, i) => (
              <div
                key={`${f.label}-${i}`}
                className={`flex flex-wrap items-baseline gap-x-3 gap-y-0.5 px-3 py-2.5 ${i % 2 ? "bg-[var(--accent-soft)]" : ""}`}
              >
                <span className="rounded-full border border-[var(--border)] px-2 py-0.5 text-xs font-semibold text-[var(--dim)]">
                  {t.factKinds[f.kind]}
                </span>
                <bdi className="text-sm font-semibold">{localizeResultLabel(f.label, lang)}</bdi>
                <bdi dir="ltr" className="bv-money ms-auto text-sm font-bold tabular-nums">{normalizeDisplayText(localizeKnownResultValue(f.value, lang), lang)}</bdi>
                <span className="w-full">
                  <SourceLink lang={lang} sourceText={sourceText} candidates={[f.sourceQuote, f.value]} />
                </span>
              </div>
            ))}
          </div>
        </>
      )}

      <h3 className="mt-6 flex items-center gap-2 font-bold text-[var(--accent)]">
        <Wallet size={17} aria-hidden /> {t.finance}
      </h3>
      {r.financialFindings.length === 0 ? (
        <p className="mt-1.5 text-sm text-[var(--dim)]">{t.noneFound}</p>
      ) : (
        <ul className="mt-2 space-y-2.5">
          {r.financialFindings.map((f, i) => (
            <li key={i} className="rounded-lg border border-[var(--border)] p-3">
              <p className="flex flex-wrap items-baseline gap-2 font-bold">
                <bdi>{localizeResultLabel(f.title, lang)}</bdi>
                {f.amount && <bdi dir="ltr" className="bv-money ms-auto tabular-nums text-[var(--accent)]">{normalizeMoneyAmount(f.amount, lang)}</bdi>}
              </p>
              <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]"><bdi>{renderIsolatedText(f.detail, lang)}</bdi></p>
              <SourceLink lang={lang} sourceText={sourceText} candidates={[f.sourceQuote, f.amount]} />
            </li>
          ))}
        </ul>
      )}

      <h3 className="mt-6 flex items-center gap-2 font-bold text-[var(--accent)]">
        <Scale size={17} aria-hidden /> {t.legal}
      </h3>
      <ModuleNote id="clause" lang={lang} />
      {r.legalRisks.length === 0 ? (
        <p className="mt-1.5 text-sm text-[var(--dim)]">{t.noneFound}</p>
      ) : (
        <ul className="mt-2 space-y-2.5">
          {r.legalRisks.map((x, i) => (
            <li key={i} className="rounded-lg border p-3" style={{ borderColor: riskColor(x.severity) }}>
              <p className="flex flex-wrap items-baseline gap-2 font-bold">
                <AlertTriangle size={15} color={riskColor(x.severity)} aria-hidden />
                <bdi>{localizeResultLabel(x.title, lang)}</bdi>
                <span className="ms-auto rounded-full px-2 py-0.5 text-xs font-bold" style={{ color: riskColor(x.severity), border: `1px solid ${riskColor(x.severity)}` }}>
                  {t.severity[x.severity]}
                </span>
              </p>
              <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]"><bdi>{renderIsolatedText(x.detail, lang)}</bdi></p>
              {x.clauseQuote && (
                <blockquote className="mt-2 rounded-md bg-[var(--accent-soft)] p-2.5 text-sm italic leading-relaxed">
                  <span className="mb-1 block text-xs font-bold not-italic text-[var(--dim)]">{t.clause}</span>
                  <bdi dir="ltr" className="bv-german-quote">„{x.clauseQuote}“</bdi>
                </blockquote>
              )}
              <SourceLink lang={lang} sourceText={sourceText} candidates={[x.clauseQuote]} />
              <button
                type="button"
                disabled={xrayMutation.isPending || !aiConsent}
                onClick={() =>
                  xrayMutation.mutate({
                    index: i,
                    clause: x.clauseQuote ?? `${x.title}: ${x.detail}`,
                    clauseTitle: x.title,
                  })
                }
                className="mt-2.5 flex items-center gap-2 rounded-full border border-[var(--accent)] px-3.5 py-1.5 text-sm font-bold text-[var(--accent)] disabled:opacity-60"
              >
                <ScanSearch size={15} aria-hidden />
                {xrayMutation.isPending && xrayMutation.variables?.index === i ? t.xrayLoading : t.xrayBtn}
              </button>
              {xrayError && xrayMutation.variables?.index === i && (
                <p className="mt-2 text-sm font-semibold text-[var(--danger)]">{t.flagshipError}</p>
              )}
              {xray?.index === i && (
                <div className="mt-3 rounded-lg border border-[var(--accent)] bg-[var(--accent-soft)] p-3.5">
                  <p className="flex flex-wrap items-center gap-2 font-bold">
                    <ScanSearch size={16} color="var(--accent)" aria-hidden /> {t.xrayTitle}
                    <span className="ms-auto rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-xs font-bold">
                      {t.whoBenefits[xray.data.whoBenefits]}
                    </span>
                  </p>
                  <div className="mt-2.5">
                    <p className="flex items-baseline justify-between text-xs font-bold text-[var(--dim)]">
                      <span>{t.fairness}</span>
                      <span dir="ltr" className="bv-percent tabular-nums">{Math.round(xray.data.fairnessScore)}%</span>
                    </p>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-[var(--surface)]" role="img" aria-label={`${t.fairness}: ${Math.round(xray.data.fairnessScore)}%`}>
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.min(100, Math.max(0, xray.data.fairnessScore))}%`,
                          background: xray.data.fairnessScore >= 65 ? "var(--ok)" : xray.data.fairnessScore >= 40 ? "var(--warn)" : "var(--danger)",
                        }}
                      />
                    </div>
                  </div>
                  <p className="mt-3 text-sm font-bold text-[var(--accent)]">{t.plainMeaning}</p>
                  <p className="mt-0.5 text-sm leading-relaxed"><bdi>{renderIsolatedText(xray.data.plainMeaning, lang)}</bdi></p>
                  <p className="mt-3 text-sm font-bold text-[var(--danger)]">{t.worstCase}</p>
                  <p className="mt-0.5 text-sm leading-relaxed"><bdi>{renderIsolatedText(xray.data.worstCase, lang)}</bdi></p>
                  {xray.data.redFlags.length > 0 && (
                    <ul className="mt-2.5 space-y-1">
                      {xray.data.redFlags.map((f, fi) => (
                        <li key={fi} className="flex gap-2 text-sm leading-relaxed">
                          <AlertTriangle size={14} color="var(--danger)" className="mt-0.5 shrink-0" aria-hidden />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  <p className="mt-3 text-sm font-bold text-[var(--accent)]">{t.fairerClause}</p>
                  <blockquote dir="ltr" className="mt-1 rounded-md bg-[var(--surface)] p-3 text-left text-sm italic leading-relaxed">
                    {xray.data.fairerClauseDe}
                  </blockquote>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(xray.data.fairerClauseDe);
                        setClauseCopied(true);
                        setTimeout(() => setClauseCopied(false), 2000);
                      } catch {
                        /* clipboard unavailable */
                      }
                    }}
                    className="mt-2 flex items-center gap-2 rounded-full bg-[var(--accent)] px-3.5 py-1.5 text-sm font-bold text-[var(--on-accent)]"
                  >
                    {clauseCopied ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />}
                    {clauseCopied ? t.copied : t.copyClause}
                  </button>
                  <p className="mt-3 text-sm font-bold text-[var(--accent)]">{t.proposalNote}</p>
                  <p className="mt-0.5 text-sm leading-relaxed"><bdi>{renderIsolatedText(xray.data.proposalNote, lang)}</bdi></p>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <h3 className="mt-6 flex items-center gap-2 font-bold text-[var(--accent)]">
        <ListChecks size={17} aria-hidden /> {t.actions}
      </h3>
      {r.suggestedActions.length === 0 ? (
        <p className="mt-1.5 text-sm text-[var(--dim)]">{t.noneFound}</p>
      ) : (
        <ol className="mt-2 space-y-2.5">
          {r.suggestedActions.map((a, i) => (
            <li key={i} className="flex gap-3 rounded-lg border border-[var(--border)] p-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-sm font-bold text-[var(--on-accent)]">
                {i + 1}
              </span>
              <span className="min-w-0">
                <span className="flex flex-wrap items-baseline gap-2 font-bold">
                  <bdi>{localizeResultLabel(a.title, lang)}</bdi>
                  <span className="rounded-full border border-[var(--border)] px-2 py-0.5 text-xs font-semibold text-[var(--dim)]">
                    <bdi>{dotJoinedText([t.priority[a.priority], a.dueHint ? normalizeDisplayText(localizeKnownResultValue(a.dueHint, lang), lang) : null])}</bdi>
                  </span>
                </span>
                <span className="mt-0.5 block text-sm leading-relaxed text-[var(--dim)]"><bdi>{renderIsolatedText(a.detail, lang)}</bdi></span>
              </span>
            </li>
          ))}
        </ol>
      )}

      {r.openQuestions.length > 0 && (
        <>
          <h3 className="mt-6 font-bold text-[var(--accent)]">{t.openQ}</h3>
          <ul className="mt-1.5 list-disc space-y-1 ps-5 text-sm leading-relaxed text-[var(--dim)]">
            {r.openQuestions.map((q, i) => (
              <li key={i}><bdi>{renderIsolatedText(q, lang)}</bdi></li>
            ))}
          </ul>
        </>
      )}

      {r.deadlines.length > 0 && (
        <>
          <h3 className="mt-6 flex items-center gap-2 font-bold text-[var(--accent)]">
            <BellRing size={17} aria-hidden /> {t.resultDeadlines}
          </h3>
          <ul className="mt-2 space-y-2.5">
            {r.deadlines.map((d, i) => (
              <li key={i} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 rounded-lg border border-[var(--border)] p-3">
                <span className="font-bold"><bdi>{localizeResultLabel(d.title, lang)}</bdi></span>
                {d.dueDate && (
                  <span
                    className="rounded-full px-2 py-0.5 text-xs font-bold tabular-nums"
                    style={{
                      color: daysUntil(d.dueDate) < 0 ? "var(--danger)" : daysUntil(d.dueDate) <= 7 ? "var(--warn)" : "var(--ok)",
                      border: `1px solid ${daysUntil(d.dueDate) < 0 ? "var(--danger)" : daysUntil(d.dueDate) <= 7 ? "var(--warn)" : "var(--ok)"}`,
                    }}
                  >
                    <bdi>{deadlineChipText(t, lang, d.dueDate)}</bdi>
                  </span>
                )}
                <span className="w-full text-sm leading-relaxed text-[var(--dim)]"><bdi>{renderIsolatedText(d.detail, lang)}</bdi></span>
                <span className="w-full">
                  <SourceLink lang={lang} sourceText={sourceText} candidates={[d.sourceQuote, d.dueDate]} />
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-sm font-semibold text-[var(--dim)]">
            {saved ? t.savedToReminders : t.notSavedReminders}
          </p>
        </>
      )}

      <p className="mt-6 rounded-lg border border-[var(--warn)] p-3 text-sm font-semibold leading-relaxed text-[var(--warn)]">
        {t.disclaimer}
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={onCopy} className="flex items-center gap-2 rounded-full border border-[var(--border)] px-3.5 py-2 text-sm font-semibold">
          {copied ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />}
          {copied ? t.copied : t.copyReport}
        </button>
        <button type="button" onClick={onDownload} className="flex items-center gap-2 rounded-full border border-[var(--border)] px-3.5 py-2 text-sm font-semibold">
          <Download size={15} aria-hidden /> {t.downloadReport}
        </button>
        <button
          type="button"
          aria-pressed={speaking}
          onClick={toggleSpeech}
          className="flex items-center gap-2 rounded-full border border-[var(--accent)] px-3.5 py-2 text-sm font-bold text-[var(--accent)]"
        >
          {speaking ? <Square size={15} aria-hidden /> : <Volume2 size={15} aria-hidden />}
          {speaking ? t.stopReading : t.readAloud}
        </button>
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(shareCardText(t, title, r, lang));
              setShareCopied(true);
              setTimeout(() => setShareCopied(false), 2000);
            } catch {
              /* clipboard unavailable */
            }
          }}
          className="flex items-center gap-2 rounded-full border border-[var(--accent)] px-3.5 py-2 text-sm font-bold text-[var(--accent)]"
        >
          {shareCopied ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />}
          {shareCopied ? t.copied : t.shareCard}
        </button>
        {typeof navigator !== "undefined" && "share" in navigator && (
          <button
            type="button"
            onClick={() => {
              navigator.share({ title, text: shareCardText(t, title, r, lang) }).catch(() => undefined);
            }}
            className="flex items-center gap-2 rounded-full bg-[var(--accent)] px-3.5 py-2 text-sm font-bold text-[var(--on-accent)]"
          >
            <Share2 size={15} aria-hidden /> {t.shareBtn}
          </button>
        )}
      </div>
    </section>
  );
}

function analysisDigest(title: string, r: Result): string {
  return [
    `Title: ${title}. Type: ${r.detectedType}. Overall risk: ${r.overallRisk}.`,
    `Summary: ${r.summary}`,
    `Key facts: ${r.keyFacts.map((f) => `${f.label}: ${f.value}`).join("; ")}`,
    `Financial findings: ${r.financialFindings.map((f) => `${f.title} ${f.amount ?? ""} (${f.detail})`).join("; ")}`,
    `Legal risks: ${r.legalRisks.map((x) => `${x.title} [${x.severity}] ${x.detail}${x.clauseQuote ? ` Quote: „${x.clauseQuote}“` : ""}`).join("; ")}`,
    `Deadlines: ${r.deadlines.map((d) => `${d.title}: ${d.dueDate ?? "?"} (${d.detail})`).join("; ")}`,
    `Open questions: ${r.openQuestions.join("; ")}`,
  ].join("\n").slice(0, 11000);
}

function fmtMoney(lang: Lang, currency: string, value: number): string {
  const finish = (text: string) => currency === "EUR" ? normalizeDisplayText(text, lang) : text;
  const locale = currency === "EUR" ? "de-DE" : LOCALES[lang];
  if (/^[A-Z]{3}$/.test(currency)) {
    try {
      return finish(new Intl.NumberFormat(locale, {
        style: "currency",
        currency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(value));
    } catch {
      /* fall through */
    }
  }
  return finish(`${value.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`);
}

const ROLE_ICONS = {
  financial: Calculator,
  legal: Gavel,
  consumer: HeartHandshake,
  negotiator: Handshake,
  redteam: Swords,
} as const;

function stanceColor(stance: string): string {
  return stance === "sign"
    ? "var(--ok)"
    : stance === "negotiate"
      ? "var(--warn)"
      : stance === "walk_away"
        ? "var(--danger)"
        : "var(--dim)";
}

const SCENARIO_LABEL: Record<Lang, Record<string, string>> = {
  ar: { do_nothing: "لا تفعل شيئًا", cancel_first_chance: "الإلغاء عند أول فرصة", negotiate: "التفاوض", switch: "التبديل", act_now: "تصرّف الآن" },
  en: { do_nothing: "Do nothing", cancel_first_chance: "Cancel at first chance", negotiate: "Negotiate", switch: "Switch", act_now: "Act now" },
  de: { do_nothing: "Nichts tun", cancel_first_chance: "Bei erster Gelegenheit kündigen", negotiate: "Verhandeln", switch: "Wechseln", act_now: "Jetzt handeln" },
  es: { do_nothing: "No hacer nada", cancel_first_chance: "Cancelar en la primera oportunidad", negotiate: "Negociar", switch: "Cambiar", act_now: "Actuar ahora" },
  fr: { do_nothing: "Ne rien faire", cancel_first_chance: "Résilier à la première occasion", negotiate: "Négocier", switch: "Changer", act_now: "Agir maintenant" },
  tr: { do_nothing: "Hiçbir şey yapma", cancel_first_chance: "İlk fırsatta feshet", negotiate: "Pazarlık yap", switch: "Değiştir", act_now: "Şimdi harekete geç" },
};

function CouncilPanel({
  t, lang, country, analysisId, title, result, sourceText, resultLanguage,
}: {
  t: (typeof T)[Lang];
  lang: Lang;
  country: Country;
  analysisId: number | null;
  title: string;
  result: Result;
  sourceText: string;
  resultLanguage: Lang;
}) {
  const aiConsent = useAiConsent();
  const [tab, setTab] = useState<"council" | "sim">("council");
  const [council, setCouncil] = useState<CouncilResult | null>(null);
  const [sim, setSim] = useState<SimResult | null>(null);
  const [error, setError] = useState("");
  const payload = {
    analysisId,
    language: lang,
    country,
    text: sourceText,
    digest: analysisDigest(title, result),
    aiConsent: hasAiConsent(),
  };
  const convene = useMutation({
    mutationFn: () => api.conveneCouncil({ ...payload, aiConsent: hasAiConsent() }),
    onSuccess: (data) => {
      setCouncil(data);
      setError("");
    },
    onError: () => setError(t.flagshipError),
  });
  const simulate = useMutation({
    mutationFn: () => api.simulateFuture({ ...payload, aiConsent: hasAiConsent() }),
    onSuccess: (data) => {
      setSim(data);
      setError("");
    },
    onError: () => setError(t.flagshipError),
  });

  const horizons: { label: string; key: "total1y" | "total3y" | "total5y" }[] = [
    { label: t.after1y, key: "total1y" },
    { label: t.after3y, key: "total3y" },
    { label: t.after5y, key: "total5y" },
  ];
  const scenarioColor = (kind: string) =>
    kind === "do_nothing" ? "var(--danger)" : kind === "cancel_first_chance" ? "var(--ok)" : "var(--accent)";

  return (
    <section aria-label={t.councilTitle} className="mt-4 overflow-hidden rounded-[var(--radius)] border-2 border-[var(--accent)] bg-[var(--surface)]">
      <div className="bg-[var(--accent-soft)] p-4 sm:p-6">
        <h3 className="font-display flex items-center gap-2 text-xl font-bold">
          <Users size={22} color="var(--accent)" aria-hidden /> {t.councilTitle}
        </h3>
        <p className="mt-1.5 text-sm leading-relaxed text-[var(--dim)]">{t.councilSub}</p>
        {resultLanguage !== lang && (council || sim) && (
          <p className="mt-1.5 text-xs font-semibold text-[var(--dim)]">{RESULT_UI_TEXT[lang].resultLanguageNote}</p>
        )}
        <AiConsentGate lang={lang} />
              <ModuleNote id="council" lang={lang} />
        <div className="mt-4 grid grid-cols-2 gap-2" role="tablist" aria-label={t.councilTitle}>
          {(
            [
              ["council", t.tabCouncil, Users],
              ["sim", t.tabSim, Hourglass],
            ] as const
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              onClick={() => setTab(key)}
              className={`flex items-center justify-center gap-2 rounded-full px-3 py-2.5 text-sm font-bold ${
                tab === key
                  ? "bg-[var(--accent)] text-[var(--on-accent)]"
                  : "border border-[var(--border)] bg-[var(--surface)] text-[var(--dim)]"
              }`}
            >
              <Icon size={16} aria-hidden /> {label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4 sm:p-6">
        {error && <p className="mb-3 text-sm font-semibold text-[var(--danger)]">{error}</p>}

        {tab === "council" && (
          <>
            {!council && (
              <button
                type="button"
                disabled={convene.isPending || !aiConsent}
                onClick={() => convene.mutate()}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-5 py-3.5 text-base font-bold text-[var(--on-accent)] disabled:opacity-60"
              >
                <Gavel size={19} aria-hidden />
                {convene.isPending ? t.convening : t.conveneBtn}
              </button>
            )}
            {council && (
              <>
                <div className="space-y-3">
                  {council.members.map((m) => {
                    const Icon = ROLE_ICONS[m.role];
                    const isRed = m.role === "redteam";
                    return (
                      <article
                        key={m.role}
                        className="rounded-lg border p-3.5"
                        style={{
                          borderColor: isRed ? "var(--danger)" : "var(--border)",
                          borderWidth: isRed ? 2 : 1,
                          background: isRed ? "var(--accent-soft)" : undefined,
                        }}
                      >
                        <p className="flex flex-wrap items-center gap-2 font-bold">
                          <span
                            className="flex h-9 w-9 items-center justify-center rounded-full"
                            style={{
                              background: isRed ? "var(--danger)" : "var(--accent-soft)",
                              color: isRed ? "#fff" : "var(--accent)",
                            }}
                          >
                            <Icon size={18} aria-hidden />
                          </span>
                          <span style={isRed ? { color: "var(--danger)" } : undefined}>
                            {t.councilRoles[m.role]}
                          </span>
                          <span
                            className="ms-auto rounded-full px-2.5 py-0.5 text-xs font-bold"
                            style={{ color: stanceColor(m.stance), border: `1px solid ${stanceColor(m.stance)}` }}
                          >
                            {t.stance[m.stance]}
                          </span>
                        </p>
                        <div className="mt-2.5 flex items-center gap-2">
                          <span className="text-xs font-bold text-[var(--dim)]">{t.concern}</span>
                          <div
                            className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--accent-soft)]"
                            role="img"
                            aria-label={`${t.concern}: ${Math.round(m.concern)}%`}
                          >
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${Math.min(100, Math.max(0, m.concern))}%`,
                                background: m.concern >= 65 ? "var(--danger)" : m.concern >= 40 ? "var(--warn)" : "var(--ok)",
                              }}
                            />
                          </div>
                          <span dir="ltr" className="bv-percent text-xs font-bold tabular-nums">{Math.round(m.concern)}%</span>
                        </div>
                        <p className="mt-2 text-sm leading-relaxed"><bdi>{renderIsolatedText(m.verdict, lang)}</bdi></p>
                        {m.evidence.length > 0 && (
                          <div className="mt-2 space-y-1.5">
                            <p className="text-xs font-bold text-[var(--dim)]">{t.evidence}</p>
                            {m.evidence.map((q, qi) => (
                              <blockquote key={qi} className="rounded-md bg-[var(--accent-soft)] px-2.5 py-1.5 text-sm italic leading-relaxed">
                                „{q}“
                              </blockquote>
                            ))}
                          </div>
                        )}
                        <p className="mt-2.5 flex gap-2 text-sm leading-relaxed">
                          <AlertTriangle size={15} color={isRed ? "var(--danger)" : "var(--warn)"} className="mt-0.5 shrink-0" aria-hidden />
                          <span>
                            <strong>{t.watchOutLabel}: </strong>
                            {m.watchOut}
                          </span>
                        </p>
                      </article>
                    );
                  })}
                </div>

                <article className="mt-4 rounded-lg border-2 border-[var(--accent)] bg-[var(--accent-soft)] p-4">
                  <p className="flex items-center gap-2 text-sm font-bold text-[var(--accent)]">
                    <Crown size={18} aria-hidden /> {t.chiefTitle}
                  </p>
                  <p
                    className="font-display mt-2 text-2xl font-bold leading-snug"
                    style={{ color: stanceColor(council.chief.decision) }}
                  >
                    {t.decision[council.chief.decision]}
                  </p>
                  <p className="mt-1 font-semibold leading-relaxed">{council.chief.headline}</p>
                  <div className="mt-3 flex items-center gap-2">
                    <span className="text-xs font-bold text-[var(--dim)]">{t.chiefConfidence}</span>
                    <div
                      className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--surface)]"
                      role="img"
                      aria-label={`${t.chiefConfidence}: ${Math.round(council.chief.confidence)}%`}
                    >
                      <div
                        className="h-full rounded-full bg-[var(--accent)]"
                        style={{ width: `${Math.min(100, Math.max(0, council.chief.confidence))}%` }}
                      />
                    </div>
                    <span dir="ltr" className="bv-percent text-sm font-bold tabular-nums">{Math.round(council.chief.confidence)}%</span>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed"><bdi>{renderIsolatedText(council.chief.reasoning, lang)}</bdi></p>
                  <p className="mt-4 font-bold text-[var(--accent)]">{t.topMoves}</p>
                  <ol className="mt-2 space-y-2">
                    {council.chief.topMoves.map((move, i) => (
                      <li key={i} className="flex gap-2.5 text-sm leading-relaxed">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-xs font-bold text-[var(--on-accent)]">
                          {i + 1}
                        </span>
                        <span>{move}</span>
                      </li>
                    ))}
                  </ol>
                  <p className="mt-4 flex items-center gap-2 font-bold text-[var(--danger)]">
                    <Swords size={16} aria-hidden /> {t.redTeamAnswer}
                  </p>
                  <p className="mt-1 text-sm leading-relaxed"><bdi>{renderIsolatedText(council.chief.redTeamAnswer, lang)}</bdi></p>
                </article>
              </>
            )}
          </>
        )}

        {tab === "sim" && (
          <>
            <h4 className="flex items-center gap-2 font-bold">
              <Hourglass size={18} color="var(--accent)" aria-hidden /> {t.simTitle}
            </h4>
            <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{t.simSub}</p>
              <ModuleNote id="simulator" lang={lang} />
            {!sim && (
              <button
                type="button"
                disabled={simulate.isPending || !aiConsent}
                onClick={() => simulate.mutate()}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-5 py-3.5 text-base font-bold text-[var(--on-accent)] disabled:opacity-60"
              >
                <Hourglass size={19} aria-hidden />
                {simulate.isPending ? t.simulating : t.simulateBtn}
              </button>
            )}
            {sim && (
              <>
                {sim.maxSaving5y !== null && sim.maxSaving5y > 0 && (
                  <p className="mt-4 rounded-lg border border-[var(--ok)] bg-[var(--accent-soft)] p-3.5 text-center">
                    <span className="block text-xs font-bold text-[var(--dim)]">{t.maxSaving}</span>
                    <span className="font-display block text-3xl font-bold tabular-nums text-[var(--ok)]">
                      {fmtMoney(lang, sim.currency, sim.maxSaving5y)}
                    </span>
                    <span className="mt-1 block text-sm leading-relaxed">{sim.savingNote}</span>
                  </p>
                )}
                {horizons.map((h) => {
                  const values = sim.scenarios.map((s) => s[h.key]).filter((v): v is number => v !== null);
                  const max = values.length ? Math.max(...values, 1) : 1;
                  return (
                    <div key={h.key} className="mt-5">
                      <p className="font-bold text-[var(--accent)]">{h.label}</p>
                      <div className="mt-2 space-y-2.5">
                        {sim.scenarios.map((s) => {
                          const v = s[h.key];
                          return (
                            <div key={s.kind}>
                              <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
                                <span className="font-semibold">{SCENARIO_LABEL[lang][s.kind] ?? s.label}</span>
                                {sim.bestKind === s.kind && (
                                  <span className="rounded-full border border-[var(--ok)] px-2 py-0.5 text-xs font-bold text-[var(--ok)]">
                                    {t.bestScenario}
                                  </span>
                                )}
                                <span className="ms-auto font-bold tabular-nums" style={{ color: scenarioColor(s.kind) }}>
                                  {v !== null ? fmtMoney(lang, sim.currency, v) : "—"}
                                </span>
                              </p>
                              <div className="mt-1 h-3 overflow-hidden rounded-full bg-[var(--accent-soft)]">
                                {v !== null && (
                                  <div
                                    className="h-full rounded-full"
                                    style={{
                                      width: `${Math.max(2, Math.min(100, (v / max) * 100))}%`,
                                      background: scenarioColor(s.kind),
                                    }}
                                  />
                                )}
                              </div>
                              {v === null && <p className="mt-0.5 text-xs text-[var(--dim)]">{t.simNoNumbers}</p>}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
                <div className="mt-5 space-y-3">
                  {sim.scenarios.map((s) => (
                    <article key={s.kind} className="rounded-lg border border-[var(--border)] p-3.5">
                      <p className="flex flex-wrap items-center gap-2 font-bold">
                        <span className="h-3 w-3 rounded-full" style={{ background: scenarioColor(s.kind) }} aria-hidden />
                        {SCENARIO_LABEL[lang][s.kind] ?? s.label}
                        {sim.bestKind === s.kind && (
                          <span className="rounded-full border border-[var(--ok)] px-2 py-0.5 text-xs font-bold text-[var(--ok)]">
                            {t.bestScenario}
                          </span>
                        )}
                      </p>
                      <p className="mt-1.5 text-sm leading-relaxed">
                        <strong>{t.riskNoteLabel}: </strong>
                        {s.riskNote}
                      </p>
                      {s.keyDates.length > 0 && (
                        <>
                          <p className="mt-2 text-sm font-bold text-[var(--accent)]">{t.keyDates}</p>
                          <ul className="mt-1 list-disc space-y-0.5 ps-5 text-sm leading-relaxed text-[var(--dim)]">
                            {s.keyDates.map((d, di) => (
                              <li key={di}>{d}</li>
                            ))}
                          </ul>
                        </>
                      )}
                    </article>
                  ))}
                </div>
                {sim.assumptions.length > 0 && (
                  <>
                    <p className="mt-5 font-bold text-[var(--accent)]">{t.assumptions}</p>
                    <ul className="mt-1.5 list-disc space-y-1 ps-5 text-sm leading-relaxed text-[var(--dim)]">
                      {sim.assumptions.map((a, ai) => (
                        <li key={ai}>{a}</li>
                      ))}
                    </ul>
                  </>
                )}
                <p className="mt-4 rounded-lg bg-[var(--accent-soft)] p-3.5 text-sm font-semibold leading-relaxed">
                  {renderIsolatedText(sim.verdict, lang)}
                </p>
              </>
            )}
          </>
        )}

        <p className="mt-5 rounded-lg border border-[var(--warn)] p-3 text-sm font-semibold leading-relaxed text-[var(--warn)]">
          {t.flagshipDisclaimer}
        </p>
      </div>
    </section>
  );
}
