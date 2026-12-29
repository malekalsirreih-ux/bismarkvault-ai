import { useEffect, useRef } from "react";
import {
  ArrowLeftRight, CalendarClock, ChevronRight, Code2, Compass,
  FileSearch, History, Landmark, Languages, Mail, Menu, PiggyBank,
  Briefcase, Gauge, ListChecks, Network, Radar, Scale, ShieldAlert, ShieldCheck, Users, Wallet, Wrench, X,
} from "lucide-react";
import { bismarkVaultLogo } from "./assets/bismarkvault-logo";

export type BvView = "analyze" | "history" | "tools" | "shield" | "about" | "developers" | "control" | "money" | "legal" | "family" | "business" | "operations" | "sentinel" | "trust";
type Lang = "ar" | "en" | "de" | "es" | "fr" | "tr";

const S = {
  ar: {
    menu: "القائمة", close: "إغلاق القائمة", sections: "أقسام الموقع", quick: "أدوات سريعة",
    language: "اللغة", tour: "الجولة الإرشادية", free: "مشروع مجاني غير ربحي",
    nav: { control: ["مركز السيطرة والكبح", "صلاحيات الوكلاء والموافقة والإيقاف الطارئ"], analyze: ["التحليل", "حلّل عقدًا أو فاتورة أو خطابًا رسميًا"], shield: ["الدرع", "كشف الاختراق وحماية الحسابات"], money: ["المال", "فواتير واشتراكات وديون وميزانية شهرية"], legal: ["القانون والإدارة", "رسائل رسمية ومهل واعتراض وخطوة تالية"], family: ["العائلة", "مساحات أفراد خاصة برمز وموافقة صريحة"], business: ["الأعمال", "عقود وفواتير وموظفون ومخاطر وامتثال وتقارير"], operations: ["العمليات", "مهام وعملاء ومسودات بموافقة بشرية وتقرير يومي"], tools: ["الأدوات", "احتيال، مقارنة، شرح مبسط وتوفير"], history: ["القبو", "قبو المالك فقط: تحليلات ومواعيد محفوظة"], developers: ["المطورون", "واجهة برمجية ووكلاء — خارطة الطريق"], sentinel: ["BismarkShield Sentinel", "فحص محلي للروابط والملفات وقائمة حماية وحالة الإصدارات"], trust: ["شبكة الثقة", "تحقق من شركة ورابط وفاتورة وبلاغات مجهولة"], about: ["الثقة", "المشروع والخصوصية والبيانات القانونية"] },
    quickItems: ["كاشف الاحتيال والتصيد", "مقارنة عقد قديم بجديد", "شرح الخطابات بلغة بسيطة", "صيّاد الاشتراكات والتوفير", "مركز كشف الاختراق"],
    sliderLabel: "قدرات BismarkVault AI", prev: "الشريحة السابقة", next: "الشريحة التالية",
    slideOf: (a: number, b: number) => `شريحة ${a} من ${b}`, goSlide: (a: number) => `الانتقال إلى الشريحة ${a}`,
    slides: [
      ["حلّل أي مستند قبل أن توقّع", "عقود وفواتير وخطابات رسمية بالنص أو PDF أو الصورة: مبالغ ومهل ومخاطر قانونية بلغة بسيطة وبست لغات.", "ابدأ التحليل"],
      ["مركز كشف الاختراق", "للجوالات والبنوك والدوائر الحكومية: أعراض موزونة، مسح أدلة على جهازك، وخطة احتواء أول 60 دقيقة.", "افتح الدرع"],
      ["كاشف الاحتيال والتصيد", "الصق أي رسالة مشبوهة واعرف علامات الاحتيال وما تفعله وما لا تفعله أبدًا — قبل أن تضغط أي رابط.", "افحص رسالة"],
      ["رسائل رسمية وتنبيهات مهل", "إلغاء واعتراض وتمديد مهلة بصيغة دولتك، ومواعيد نهائية مرتبة مع ملف تقويم يذكّرك قبل انتهائها.", "قبو المالك"],
      ["مجلس الوكلاء ومحاكاة المستقبل", "خمسة وكلاء متخصصين وفريق أحمر يعارضك، وتكلفة قرارك بعد سنة وثلاث وخمس سنوات بالأرقام.", "جرّب الأدوات"],
      ["مجاني وغير ربحي، بلا بيع لبياناتك", "لا أسعار ولا إعلانات. قبو خاص بالمالك، وحذف كامل بيدك، وخارطة طريق مفتوحة المصدر للمطورين.", "اعرف المشروع"],
    ],
  },
  en: {
    menu: "Menu", close: "Close menu", sections: "Site sections", quick: "Quick tools",
    language: "Language", tour: "Guided tour", free: "Free non-profit project",
    nav: { control: ["Control & Brake Center", "Agent permissions, approvals, emergency stop"], analyze: ["Analyze", "Analyze a contract, invoice or official letter"], shield: ["Shield", "Breach detection and account protection"], money: ["Money", "Invoices, subscriptions, debts, monthly budget"], legal: ["Legal & Admin", "Official letters, deadlines, objection, next step"], family: ["Family", "Private member spaces with code and consent"], business: ["Business", "Contracts, invoices, employees, risks, compliance, reports"], operations: ["Operations", "Tasks, clients, approval-gated drafts, daily report"], tools: ["Tools", "Scams, comparison, plain language, savings"], history: ["Vault", "Owner-only vault: saved analyses and deadlines"], developers: ["Developers", "API and agents — the roadmap"], sentinel: ["BismarkShield Sentinel", "Local link/file scanning, protection checklist, release status"], trust: ["Trust Network", "Check companies, links, invoices; anonymous reports"], about: ["Trust", "Project, privacy and legal details"] },
    quickItems: ["Scam & phishing detector", "Compare old vs new contract", "Letters in plain language", "Subscription & savings finder", "Breach Detection Center"],
    sliderLabel: "What BismarkVault AI can do", prev: "Previous slide", next: "Next slide",
    slideOf: (a: number, b: number) => `Slide ${a} of ${b}`, goSlide: (a: number) => `Go to slide ${a}`,
    slides: [
      ["Understand any document before you sign", "Contracts, invoices and official letters as text, PDF or photo: amounts, deadlines and legal risks in plain language, in six languages.", "Start analyzing"],
      ["Breach Detection Center", "For phones, banks and government agencies: weighted symptoms, on-device evidence scan, and a first-60-minutes containment plan.", "Open the Shield"],
      ["Scam & phishing detector", "Paste any suspicious message and learn the red flags, what to do and what never to do — before you tap any link.", "Check a message"],
      ["Official letters & deadline alerts", "Cancellation, objection and extension letters in your country's format, plus sorted deadlines with calendar reminders.", "Owner Vault"],
      ["Agent Council & Future Simulator", "Five specialist agents and a Red Team arguing against you, plus what your decision costs after 1, 3 and 5 years.", "Try the tools"],
      ["Free and non-profit, your data is not for sale", "No pricing, no ads. An owner-only vault, full deletion in your hands, and an open-source roadmap for developers.", "About the project"],
    ],
  },
  de: {
    menu: "Menü", close: "Menü schließen", sections: "Bereiche der Seite", quick: "Schnellwerkzeuge",
    language: "Sprache", tour: "Geführte Tour", free: "Kostenloses gemeinnütziges Projekt",
    nav: { control: ["Kontroll- & Bremszentrum", "Agentenberechtigungen, Zustimmung, Notstopp"], analyze: ["Analyse", "Vertrag, Rechnung oder Behördenbrief analysieren"], shield: ["Schild", "Einbruchserkennung und Kontoschutz"], money: ["Geld", "Rechnungen, Abos, Schulden, Monatsbudget"], legal: ["Recht & Verwaltung", "Behördenbriefe, Fristen, Widerspruch, nächster Schritt"], family: ["Familie", "Private Bereiche mit Code und Zustimmung"], business: ["Unternehmen", "Verträge, Rechnungen, Mitarbeiter, Risiken, Berichte"], operations: ["Abläufe", "Aufgaben, Kunden, Entwürfe mit Zustimmung, Tagesbericht"], tools: ["Werkzeuge", "Betrug, Vergleich, einfache Sprache, Sparen"], history: ["Tresor", "Tresor nur für Eigentümer: gespeicherte Analysen und Fristen"], developers: ["Entwickler", "API und Agenten — die Roadmap"], sentinel: ["BismarkShield Sentinel", "Lokaler Link-/Datei-Scan, Schutz-Checkliste, Release-Status"], trust: ["Vertrauensnetzwerk", "Unternehmen, Links, Rechnungen prüfen; anonyme Meldungen"], about: ["Vertrauen", "Projekt, Datenschutz und Rechtliches"] },
    quickItems: ["Betrugs- und Phishing-Erkennung", "Alten und neuen Vertrag vergleichen", "Briefe in einfacher Sprache", "Abo- und Sparfinder", "Zentrum zur Einbruchserkennung"],
    sliderLabel: "Was BismarkVault AI kann", prev: "Vorherige Folie", next: "Nächste Folie",
    slideOf: (a: number, b: number) => `Folie ${a} von ${b}`, goSlide: (a: number) => `Zu Folie ${a}`,
    slides: [
      ["Jedes Dokument verstehen, bevor Sie unterschreiben", "Verträge, Rechnungen und Behördenbriefe als Text, PDF oder Foto: Beträge, Fristen und rechtliche Risiken in einfacher Sprache, in sechs Sprachen.", "Analyse starten"],
      ["Zentrum zur Einbruchserkennung", "Für Handys, Banken und Behörden: gewichtete Symptome, Beweis-Scan auf Ihrem Gerät und ein Eindämmungsplan für die ersten 60 Minuten.", "Schild öffnen"],
      ["Betrugs- und Phishing-Erkennung", "Fügen Sie eine verdächtige Nachricht ein und erfahren Sie Warnzeichen, was zu tun ist und was nie — bevor Sie einen Link antippen.", "Nachricht prüfen"],
      ["Offizielle Briefe & Fristenwarnungen", "Kündigung, Widerspruch und Fristverlängerung im Format Ihres Landes, plus sortierte Fristen mit Kalender-Erinnerungen.", "Eigentümer-Tresor"],
      ["Agentenrat & Zukunftssimulator", "Fünf Spezialagenten und ein Red Team gegen Sie, plus die Kosten Ihrer Entscheidung nach 1, 3 und 5 Jahren.", "Werkzeuge testen"],
      ["Kostenlos und gemeinnützig, Ihre Daten stehen nicht zum Verkauf", "Keine Preise, keine Werbung. Ein Tresor nur für den Inhaber, vollständiges Löschen in Ihrer Hand und eine Open-Source-Roadmap für Entwickler.", "Über das Projekt"],
    ],
  },
  es: {
    menu: "Menú", close: "Cerrar menú", sections: "Secciones del sitio", quick: "Herramientas rápidas",
    language: "Idioma", tour: "Visita guiada", free: "Proyecto gratuito sin fines de lucro",
    nav: { control: ["Centro de control y freno", "Permisos, aprobaciones y parada de emergencia"], analyze: ["Análisis", "Analiza un contrato, factura o carta oficial"], shield: ["Escudo", "Detección de intrusiones y protección de cuentas"], money: ["Dinero", "Facturas, suscripciones, deudas, presupuesto mensual"], legal: ["Legal y administración", "Cartas oficiales, plazos, objeción, siguiente paso"], family: ["Familia", "Espacios privados con código y consentimiento"], business: ["Empresas", "Contratos, facturas, empleados, riesgos e informes"], operations: ["Operaciones", "Tareas, clientes, borradores con aprobación e informe diario"], tools: ["Herramientas", "Estafas, comparación, lenguaje simple, ahorro"], history: ["Bóveda", "Bóveda solo para el propietario: análisis y plazos guardados"], developers: ["Desarrolladores", "API y agentes: la hoja de ruta"], sentinel: ["BismarkShield Sentinel", "Escaneo local de enlaces/archivos y lista de protección"], trust: ["Red de confianza", "Comprueba empresas, enlaces y facturas; informes anónimos"], about: ["Confianza", "Proyecto, privacidad y datos legales"] },
    quickItems: ["Detector de estafas y phishing", "Comparar contrato antiguo y nuevo", "Cartas en lenguaje simple", "Buscador de suscripciones y ahorro", "Centro de detección de intrusiones"],
    sliderLabel: "Lo que puede hacer BismarkVault AI", prev: "Diapositiva anterior", next: "Diapositiva siguiente",
    slideOf: (a: number, b: number) => `Diapositiva ${a} de ${b}`, goSlide: (a: number) => `Ir a la diapositiva ${a}`,
    slides: [
      ["Entiende cualquier documento antes de firmar", "Contratos, facturas y cartas oficiales en texto, PDF o foto: importes, plazos y riesgos legales en lenguaje simple, en seis idiomas.", "Empezar el análisis"],
      ["Centro de detección de intrusiones", "Para móviles, bancos y organismos públicos: síntomas ponderados, escaneo de pruebas en tu dispositivo y plan de contención de los primeros 60 minutos.", "Abrir el Escudo"],
      ["Detector de estafas y phishing", "Pega cualquier mensaje sospechoso y conoce las señales, qué hacer y qué no hacer nunca, antes de tocar un enlace.", "Revisar un mensaje"],
      ["Cartas oficiales y avisos de plazos", "Cancelación, objeción y prórroga en el formato de tu país, además de plazos ordenados con recordatorios de calendario.", "Bóveda del propietario"],
      ["Consejo de agentes y simulador de futuro", "Cinco agentes especialistas y un equipo rojo en tu contra, más el coste de tu decisión tras 1, 3 y 5 años.", "Probar las herramientas"],
      ["Gratuito y sin fines de lucro; tus datos no se venden", "Sin precios ni anuncios. Bóveda solo para el propietario, borrado total en tus manos y hoja de ruta de código abierto para desarrolladores.", "Conocer el proyecto"],
    ],
  },
  fr: {
    menu: "Menu", close: "Fermer le menu", sections: "Sections du site", quick: "Outils rapides",
    language: "Langue", tour: "Visite guidée", free: "Projet gratuit à but non lucratif",
    nav: { control: ["Centre de contrôle et de freinage", "Permissions, approbations, arrêt d'urgence"], analyze: ["Analyse", "Analyser un contrat, une facture ou un courrier officiel"], shield: ["Bouclier", "Détection d'intrusion et protection des comptes"], money: ["Argent", "Factures, abonnements, dettes, budget mensuel"], legal: ["Droit et administration", "Courriers officiels, délais, opposition, prochaine étape"], family: ["Famille", "Espaces privés avec code et consentement"], business: ["Entreprises", "Contrats, factures, employés, risques et rapports"], operations: ["Opérations", "Tâches, clients, brouillons approuvés, rapport quotidien"], tools: ["Outils", "Arnaques, comparaison, langage simple, économies"], history: ["Coffre", "Coffre réservé au propriétaire : analyses et délais enregistrés"], developers: ["Développeurs", "API et agents : la feuille de route"], sentinel: ["BismarkShield Sentinel", "Analyse locale de liens/fichiers et liste de protection"], trust: ["Réseau de confiance", "Vérifiez entreprises, liens, factures ; signalements anonymes"], about: ["Confiance", "Projet, confidentialité et mentions légales"] },
    quickItems: ["Détecteur d'arnaques et de phishing", "Comparer ancien et nouveau contrat", "Courriers en langage simple", "Chasseur d'abonnements et d'économies", "Centre de détection d'intrusion"],
    sliderLabel: "Ce que BismarkVault AI peut faire", prev: "Diapositive précédente", next: "Diapositive suivante",
    slideOf: (a: number, b: number) => `Diapositive ${a} sur ${b}`, goSlide: (a: number) => `Aller à la diapositive ${a}`,
    slides: [
      ["Comprenez tout document avant de signer", "Contrats, factures et courriers officiels en texte, PDF ou photo : montants, délais et risques juridiques en langage simple, en six langues.", "Commencer l'analyse"],
      ["Centre de détection d'intrusion", "Pour téléphones, banques et administrations : symptômes pondérés, analyse des preuves sur votre appareil et plan de confinement des 60 premières minutes.", "Ouvrir le Bouclier"],
      ["Détecteur d'arnaques et de phishing", "Collez un message suspect et découvrez les signaux d'alerte, quoi faire et ne jamais faire, avant de toucher un lien.", "Vérifier un message"],
      ["Courriers officiels et alertes de délais", "Résiliation, opposition et prolongation au format de votre pays, plus des délais triés avec rappels calendrier.", "Coffre du propriétaire"],
      ["Conseil d'agents et simulateur d'avenir", "Cinq agents spécialistes et une équipe rouge contre vous, plus le coût de votre décision après 1, 3 et 5 ans.", "Essayer les outils"],
      ["Gratuit et non lucratif, vos données ne sont pas à vendre", "Aucun prix, aucune publicité. Coffre réservé au propriétaire, suppression totale entre vos mains et feuille de route open source pour développeurs.", "Découvrir le projet"],
    ],
  },
  tr: {
    menu: "Menü", close: "Menüyü kapat", sections: "Site bölümleri", quick: "Hızlı araçlar",
    language: "Dil", tour: "Rehberli tur", free: "Ücretsiz kâr amacı gütmeyen proje",
    nav: { control: ["Kontrol ve Fren Merkezi", "Ajan izinleri, onaylar, acil durdurma"], analyze: ["Analiz", "Sözleşme, fatura veya resmi yazıyı analiz et"], shield: ["Kalkan", "İhlal tespiti ve hesap koruması"], money: ["Para", "Faturalar, abonelikler, borçlar, aylık bütçe"], legal: ["Hukuk ve İdare", "Resmi yazılar, süreler, itiraz, sonraki adım"], family: ["Aile", "Kod ve onayla özel üye alanları"], business: ["İşletme", "Sözleşmeler, faturalar, çalışanlar, riskler, raporlar"], operations: ["Operasyonlar", "Görevler, müşteriler, onaylı taslaklar, günlük rapor"], tools: ["Araçlar", "Dolandırıcılık, karşılaştırma, sade dil, tasarruf"], history: ["Kasa", "Yalnızca sahibe ait kasa: kayıtlı analizler ve süreler"], developers: ["Geliştiriciler", "API ve ajanlar — yol haritası"], sentinel: ["BismarkShield Sentinel", "Yerel bağlantı/dosya taraması ve koruma listesi"], trust: ["Güven Ağı", "Şirket, bağlantı, fatura kontrolü; anonim bildirimler"], about: ["Güven", "Proje, gizlilik ve yasal bilgiler"] },
    quickItems: ["Dolandırıcılık ve kimlik avı dedektörü", "Eski ve yeni sözleşmeyi karşılaştır", "Sade dille resmi yazılar", "Abonelik ve tasarruf bulucu", "İhlal Tespit Merkezi"],
    sliderLabel: "BismarkVault AI neler yapabilir", prev: "Önceki slayt", next: "Sonraki slayt",
    slideOf: (a: number, b: number) => `${b} slayttan ${a}. slayt`, goSlide: (a: number) => `${a}. slayta git`,
    slides: [
      ["İmzalamadan önce her belgeyi anlayın", "Metin, PDF veya fotoğraf olarak sözleşmeler, faturalar ve resmi yazılar: tutarlar, süreler ve hukuki riskler sade dille, altı dilde.", "Analize başla"],
      ["İhlal Tespit Merkezi", "Telefonlar, bankalar ve kamu kurumları için: ağırlıklı belirtiler, cihazınızda kanıt taraması ve ilk 60 dakika sınırlama planı.", "Kalkanı aç"],
      ["Dolandırıcılık ve kimlik avı dedektörü", "Şüpheli mesajı yapıştırın; bir bağlantıya dokunmadan önce işaretleri, ne yapacağınızı ve asla yapmayacağınızı öğrenin.", "Mesajı kontrol et"],
      ["Resmi yazılar ve süre uyarıları", "Ülkenizin biçiminde fesih, itiraz ve süre uzatma; ayrıca takvim hatırlatmalı sıralı süreler.", "Sahibin Kasası"],
      ["Ajan Konseyi ve Gelecek Simülatörü", "Beş uzman ajan ve size karşı çıkan bir Kırmızı Takım; ayrıca kararınızın 1, 3 ve 5 yıl sonraki maliyeti.", "Araçları dene"],
      ["Ücretsiz ve kâr amacı gütmez; verileriniz satılık değil", "Fiyat yok, reklam yok. Yalnızca sahibine özel kasa, tamamen silme sizin elinizde ve geliştiriciler için açık kaynak yol haritası.", "Projeyi tanı"],
    ],
  },
} as const;

const NAV_ICONS: Record<BvView, typeof FileSearch> = {
  analyze: FileSearch, shield: ShieldCheck, tools: Wrench,
  history: History, developers: Code2, about: Landmark, control: Gauge,
  money: Wallet, legal: Scale, family: Users, business: Briefcase, operations: ListChecks, sentinel: Radar, trust: Network,
};
const NAV_ORDER: BvView[] = ["analyze", "control", "shield", "money", "legal", "family", "business", "operations", "sentinel", "trust", "tools", "history", "developers", "about"];
const QUICK: { icon: typeof ShieldAlert; view: BvView }[] = [
  { icon: ShieldAlert, view: "tools" },
  { icon: ArrowLeftRight, view: "tools" },
  { icon: Languages, view: "tools" },
  { icon: PiggyBank, view: "tools" },
  { icon: ShieldCheck, view: "shield" },
];
const SLIDE_META: { icon: typeof FileSearch; view: BvView }[] = [
  { icon: FileSearch, view: "analyze" },
  { icon: ShieldCheck, view: "shield" },
  { icon: ShieldAlert, view: "tools" },
  { icon: CalendarClock, view: "history" },
  { icon: Users, view: "tools" },
  { icon: Landmark, view: "about" },
];
// Flag beside each language name (owner request, 26 Dec 2026): Arabic
// carries the current Syrian flag. It is drawn as a custom SVG — green,
// white and black horizontal stripes with THREE red five-pointed stars on
// the white stripe — because device emoji may still render the old
// two-star flag (owner correction, 26 Dec 2026). Names stay visible for
// clarity/accessibility.
const LANG_FLAGS: Record<Exclude<Lang, "ar">, string> = {
  en: "🇬🇧", de: "🇩🇪", es: "🇪🇸", fr: "🇫🇷", tr: "🇹🇷",
};
const SYRIA_STAR =
  "0,-2.7 0.63,-0.87 2.57,-0.83 1.03,0.33 1.59,2.18 0,1.08 -1.59,2.18 -1.03,0.33 -2.57,-0.83 -0.63,-0.87";

export function SyriaFlag() {
  return (
    <svg className="bv-syria-flag" viewBox="0 0 30 20" role="img" aria-label="Syria — green, white and black with three red stars" data-flag="syria-three-red-stars" focusable="false">
      <rect width="30" height="20" fill="#ffffff" />
      <rect width="30" height="6.67" fill="#007a3d" />
      <rect y="13.33" width="30" height="6.67" fill="#000000" />
      {[7.5, 15, 22.5].map((cx) => (
        <polygon key={cx} points={SYRIA_STAR} fill="#ce1126" transform={`translate(${cx} 10)`} />
      ))}
    </svg>
  );
}

export function LangFlag({ lang }: { lang: Lang }) {
  if (lang === "ar") return <SyriaFlag />;
  return <>{LANG_FLAGS[lang]}</>;
}

export const LANG_NAMES: Record<Lang, string> = {
  ar: "العربية", en: "English", de: "Deutsch", es: "Español", fr: "Français", tr: "Türkçe",
};
const LANGS: { code: Lang; name: string }[] = (
  ["ar", "en", "de", "es", "fr", "tr"] as Lang[]
).map((code) => ({ code, name: LANG_NAMES[code] }));

export function MenuButton({ lang, open, onClick }: { lang: Lang; open: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      className="bv-menu-btn"
      aria-label={S[lang].menu}
      aria-expanded={open}
      aria-haspopup="dialog"
      onClick={onClick}
    >
      <Menu size={20} aria-hidden />
      <span>{S[lang].menu}</span>
    </button>
  );
}

export function MenuDrawer({
  lang, view, historyBadge, onClose, onNavigate, onPreload, onLang, onTour,
}: {
  lang: Lang;
  view: BvView;
  historyBadge: string;
  onClose: () => void;
  onNavigate: (v: BvView) => void;
  onPreload?: (v: BvView) => void;
  onLang: (l: Lang) => void;
  onTour: () => void;
}) {
  const s = S[lang];
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const go = (v: BvView) => { onNavigate(v); onClose(); };

  return (
    <div className="bv-drawer-root">
      <button type="button" className="bv-drawer-overlay" aria-label={s.close} onClick={onClose} />
      <aside className="bv-drawer" role="dialog" aria-modal="true" aria-label={s.menu}>
        <div className="bv-drawer-head">
          <span className="bv-brand-mark bv-brand-logo"><img src={bismarkVaultLogo} alt="" width={38} height={38} /></span>
          <span className="font-display bv-wordmark" dir="ltr">
            {"BismarkVault "}<span className="bv-wordmark-ai text-[var(--accent)]">AI</span>
          </span>
          <button ref={closeRef} type="button" className="bv-drawer-close" aria-label={s.close} onClick={onClose}>
            <X size={20} aria-hidden />
          </button>
        </div>
        <p className="bv-drawer-free"><ShieldCheck size={14} aria-hidden /> {s.free}</p>

        <nav aria-label={s.sections} className="bv-drawer-nav">
          <p className="bv-drawer-label">{s.sections}</p>
          {NAV_ORDER.map((v) => {
            const Icon = NAV_ICONS[v];
            const [label, desc] = s.nav[v];
            return (
              <button
                key={v}
                type="button"
                aria-pressed={view === v}
                onMouseEnter={() => onPreload?.(v)}
                onFocus={() => onPreload?.(v)}
                onTouchStart={() => onPreload?.(v)}
                onClick={() => go(v)}
                className={`bv-drawer-item${view === v ? " is-active" : ""}`}
              >
                <span className="bv-drawer-icon"><Icon size={19} aria-hidden /></span>
                <span className="bv-drawer-text">
                  <span className="bv-drawer-item-title">
                    {label}
                    {v === "history" && historyBadge ? <span className="bv-drawer-badge">{historyBadge}</span> : null}
                  </span>
                  <span className="bv-drawer-item-desc">{desc}</span>
                </span>
                <ChevronRight size={16} aria-hidden className="bv-drawer-chev" />
              </button>
            );
          })}
        </nav>

        <div className="bv-drawer-nav">
          <p className="bv-drawer-label">{s.quick}</p>
          {QUICK.map((q, i) => {
            const Icon = q.icon;
            return (
              <button key={i} type="button" onMouseEnter={() => onPreload?.(q.view)} onFocus={() => onPreload?.(q.view)} onTouchStart={() => onPreload?.(q.view)} onClick={() => go(q.view)} className="bv-drawer-quick">
                <Icon size={16} aria-hidden /> {s.quickItems[i]}
              </button>
            );
          })}
        </div>

        <div className="bv-drawer-nav">
          <p className="bv-drawer-label">{s.language}</p>
          <div className="bv-drawer-langs" role="group" aria-label={s.language}>
            {LANGS.map((l) => (
              <button
                key={l.code}
                type="button"
                aria-label={l.name}
                aria-pressed={lang === l.code}
                onClick={() => onLang(l.code)}
                className={lang === l.code ? "is-active" : ""}
              >
                <span className="bv-lang-flag" aria-hidden><LangFlag lang={l.code} /></span>
                <span>{l.name}</span>
              </button>
            ))}
          </div>
        </div>

        <button type="button" className="bv-drawer-tour" onClick={() => { onClose(); onTour(); }}>
          <Compass size={17} aria-hidden /> {s.tour}
        </button>
        <a className="bv-drawer-mail" href="mailto:contact@bismarkvault.org" dir="ltr">
          <Mail size={15} aria-hidden /> contact@bismarkvault.org
        </a>
      </aside>
    </div>
  );
}

export function HeroSlider({ lang, onNavigate }: { lang: Lang; onNavigate: (v: BvView) => void }) {
  const s = S[lang];
  const rtl = lang === "ar";
  return (
    <section className="bv-capabilities bv-scene" aria-label={s.sliderLabel}>
      <h2 className="bv-scene-title">{s.sliderLabel}</h2>
      <div className="bv-capability-grid">
        {s.slides.map(([title, desc, cta], i) => {
          const meta = SLIDE_META[i] ?? SLIDE_META[0]!;
          const Icon = meta.icon;
          return (
            <article key={title} className="bv-capability-card">
              <span className="bv-slide-icon"><Icon size={24} aria-hidden /></span>
              <h3>{title}</h3>
              <p>{desc}</p>
              <button type="button" className="bv-capability-cta" onClick={() => onNavigate(meta.view)}>
                {cta}
                <span aria-hidden>{rtl ? "←" : "→"}</span>
              </button>
            </article>
          );
        })}
      </div>
    </section>
  );
}
