import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
Code2, Globe, KeyRound, Bot, ShieldCheck, Check, Trash2, Send, Rocket,
Network, Wallet, Clock, Lock,
} from "lucide-react";
import { actionFields } from "./runtime-client";
import type { Actions } from "../../server/src/actions";
import { api } from "./api";
import { ModuleNote } from "./ModuleExplainer";
import { DevConsole } from "./Phase3";
import { LangFlag, LANG_NAMES, type BvView } from "./MenuSlider";

const FIELDS = actionFields<typeof Actions>();
export type DevLang = "ar" | "en" | "de" | "es" | "fr" | "tr";
type Interest = "api" | "mcp" | "a2a" | "other";

interface DevStrings {
  title: string; subtitle: string; honestBadge: string; honestText: string;
  phases: { tag: string; title: string; body: string; points: string[] }[];
  apiTitle: string; apiSub: string; endpoints: { method: string; path: string; desc: string }[];
  exampleReq: string; exampleRes: string; rateTitle: string; rateBody: string;
  securityTitle: string; security: string[];
  tiersTitle: string; tiers: { name: string; price: string; body: string }[];
  formTitle: string; formSub: string; namePh: string; emailPh: string;
  interestLabel: string; interests: Record<Interest, string>; useCasePh: string;
  join: string; joining: string; joined: string; formError: string; emailError: string;
  privacyNote: string; inboxTitle: string; inboxEmpty: string; deleteLabel: string;
}

const S: Record<DevLang, DevStrings> = {
  ar: {
    title: "للمطورين ومزوّدي الوكلاء",
    subtitle: "BismarkVault خدمة ذكاء اصطناعي ومزوّد وكيل: اليوم وكيل ويب يفهم المستندات بست لغات، وغدًا واجهة برمجية تستدعيها تطبيقاتك ووكلاء آخرون — بأقل صلاحية وهويات قصيرة العمر.",
    honestBadge: "Sandbox ومفاتيح اختبار حية الآن — API العام وMCP وA2A خارطة طريق",
    honestText: "بصدق: لا توجد واجهة API عامة ولا خادم MCP حي اليوم، والمفاتيح هنا مفاتيح اختبار Sandbox مجانية لا تعمل خارج بيئة الاختبار في هذه الصفحة. ما هو حي: وكيل الويب، ووحدة تحكم المطورين بمفاتيح ونطاقات وحدود وسجل طلبات وتوثيق MCP وA2A بصيغتهما المستهدفة. قائمة الانتظار تخبرنا من يريد ماذا فنبني بالترتيب الصحيح.",
    phases: [
      { tag: "حي اليوم", title: "1) وكيل الويب", body: "تحليل مستندات وكشف احتيال وفحص روابط ورسائل رسمية ومهل، بست لغات وحزم دول، مجانًا وغير ربحي.", points: ["تحليل عقد/فاتورة/خطاب من نص أو PDF أو صورة", "كاشف احتيال وفاحص روابط وفاحص سطح هجوم", "مجلس وكلاء ومحاكاة مستقبل وأشعة بنود"] },
      { tag: "خارطة طريق", title: "2) REST API بمفاتيح", body: "نفس القدرات عبر HTTPS JSON لمطوري التطبيقات والمواقع، بمفاتيح محدودة النطاق وحدود معدل واضحة.", points: ["مفاتيح لكل مشروع بصلاحيات دقيقة", "حدود معدل ورسائل خطأ موحدة", "بيئة تجربة (sandbox) بمفاتيح اختبار"] },
      { tag: "خارطة طريق", title: "3) وكيل-لوكيل: MCP وA2A", body: "خادم MCP وأدوات A2A حتى يستدعي مساعدو الذكاء الاصطناعي الآخرون BismarkVault كأداة متخصصة في المستندات والاحتيال.", points: ["أدوات MCP: analyze_document، check_scam، check_link", "بطاقة وكيل A2A تصف القدرات والحدود", "موافقة بشرية قبل أي إجراء لا رجعة فيه"] },
    ],
    apiTitle: "الواجهة المخططة (REST)",
    apiSub: "تصميم مستهدف، قد تتغير التفاصيل قبل الإطلاق. كل الطلبات HTTPS وبترميز JSON، واللغة وحزمة الدولة في كل طلب.",
    endpoints: [
      { method: "POST", path: "/v1/analyze", desc: "تحليل مستند: ملخص ومخاطر ومبالغ ومهل وإجراءات" },
      { method: "POST", path: "/v1/scam-check", desc: "فحص رسالة مشبوهة: حكم وعلامات خطر وخطوات تحقق" },
      { method: "POST", path: "/v1/link-check", desc: "فحص رابط دون زيارته: درجة خطر وعلامات بنيوية" },
      { method: "POST", path: "/v1/letters", desc: "توليد رسالة رسمية بصيغة الدولة (إلغاء/اعتراض/طلب)" },
      { method: "GET", path: "/v1/usage", desc: "استهلاكك وحدود المعدل المتبقية" },
    ],
    exampleReq: "مثال طلب (مخطط)",
    exampleRes: "مثال استجابة (مخطط)",
    rateTitle: "حدود المعدل المخططة",
    rateBody: "البداية المجانية غير الربحية: حد معدل سخي للتجربة والمشاريع الصغيرة (تصميم مستهدف: 60 طلبًا/دقيقة و1000 طلب/يوم لكل مفتاح)، مع ترويسات X-RateLimit وRetry-After عند التجاوز. الأرقام النهائية تُعلن قبل الإطلاق، لا بعده.",
    securityTitle: "نموذج الأمان: أقل صلاحية، هويات قصيرة العمر",
    security: [
      "رموز وصول قصيرة العمر تُستبدل بمفاتيح مشروع محدودة النطاق (analyze فقط، أو scam فقط)، لا مفاتيح دائمة شاملة.",
      "كل وكيل خارجي هوية خاصة به وسجل إجراءات؛ الإلغاء فوري ولا يمس غيره.",
      "لا تُحفظ نصوص المستندات افتراضيًا في API؛ الحفظ خيار صريح لكل طلب.",
      "إجراءات لا رجعة فيها (إرسال رسالة، حذف) تتطلب موافقة بشرية، حتى لو طلبها وكيل.",
      "تشفير ما بعد الكم للاتصالات الحساسة حين تنضج المكتبات المفتوحة، بلا ادعاءات سحرية.",
    ],
    tiersTitle: "الأسعار: مجاني الآن، احترافي لاحقًا بشفافية",
    tiers: [
      { name: "المجتمع", price: "مجاني", body: "وكيل الويب كاملًا، والبداية غير الربحية لـ API بحدود معدل عادلة. هذا هو الوعد الحالي." },
      { name: "المطور", price: "يُعلن لاحقًا", body: "حدود أعلى ومفاتيح متعددة وبيئة تجربة موسعة، بسعر يغطي الكلفة لا يطارد الربح، إن أطلقناها." },
      { name: "الاحترافي", price: "يُعلن لاحقًا", body: "للمكاتب الصغيرة: دعم وأولوية واتفاقية مستوى خدمة. لا أسعار مخترعة اليوم؛ تُنشر قبل أي إطلاق مدفوع." },
    ],
    formTitle: "قائمة انتظار المطورين",
    formSub: "أخبرنا بما ستبنيه، وسنعلمك عند فتح التجربة. رأيك يرتب أولوياتنا: API أولًا أم MCP؟",
    namePh: "اسمك أو شركتك (اختياري)", emailPh: "بريدك الإلكتروني",
    interestLabel: "اهتمامك الرئيسي",
    interests: { api: "REST API", mcp: "MCP", a2a: "A2A وكيل-لوكيل", other: "أخرى" },
    useCasePh: "ماذا ستبني؟ (اختياري) مثال: تطبيق يساعد عملائي على فهم العقود",
    join: "انضم لقائمة الانتظار", joining: "جارٍ الحفظ…",
    joined: "تم! أنت في القائمة. سنراسلك عند فتح التجربة، ولن نرسل إزعاجًا.",
    formError: "تعذّر الحفظ الآن. حاول مجددًا بعد قليل.",
    emailError: "أدخل بريدًا إلكترونيًا صحيحًا.",
    privacyNote: "يُحفظ اسمك وبريدك واهتمامك لدى مالك المشروع فقط لغرض الإطلاق، ولا يُباع ولا يُشارك. اطلب الحذف في أي وقت.",
    inboxTitle: "قائمة الانتظار (للمالك)", inboxEmpty: "لا مسجلين بعد.", deleteLabel: "حذف",
  },
  en: {
    title: "For Developers & Agent Providers",
    subtitle: "BismarkVault is an AI service and agent provider: today a web agent that understands documents in six languages, tomorrow an API your apps and other agents can call — least-privilege, short-lived identities.",
    honestBadge: "Sandbox & test keys live now — public API, MCP and A2A are roadmap",
    honestText: "Honestly: there is no public API and no live MCP server today, and the keys here are free Sandbox test keys that do not work outside this page's tester. What is live: the web agent, and the developer console with scoped keys, limits, a request log, and MCP/A2A documentation in target format. The waitlist tells us who wants what so we build in the right order.",
    phases: [
      { tag: "Live today", title: "1) The web agent", body: "Document analysis, scam detection, link checks, formal letters, and deadlines, in six languages with country packs, free and non-profit.", points: ["Contract/invoice/letter analysis from text, PDF, or photo", "Scam detector, link checker, attack-surface scanner", "Agent council, future simulator, clause X-ray"] },
      { tag: "Roadmap", title: "2) REST API with keys", body: "The same capabilities over HTTPS JSON for app and website developers, with narrowly scoped keys and clear rate limits.", points: ["Per-project keys with fine-grained scopes", "Rate limits and uniform error messages", "Sandbox with test keys"] },
      { tag: "Roadmap", title: "3) Agent-to-agent: MCP & A2A", body: "An MCP server and A2A tools so other AI assistants can call BismarkVault as a specialist document and scam tool.", points: ["MCP tools: analyze_document, check_scam, check_link", "A2A agent card describing capabilities and limits", "Human approval before any irreversible action"] },
    ],
    apiTitle: "Planned interface (REST)",
    apiSub: "Target design; details may change before launch. All requests HTTPS JSON, language and country pack in every request.",
    endpoints: [
      { method: "POST", path: "/v1/analyze", desc: "Analyze a document: summary, risks, amounts, deadlines, actions" },
      { method: "POST", path: "/v1/scam-check", desc: "Check a suspicious message: verdict, red flags, verify steps" },
      { method: "POST", path: "/v1/link-check", desc: "Check a link without visiting it: risk score, structural signals" },
      { method: "POST", path: "/v1/letters", desc: "Generate a formal letter in the country's format" },
      { method: "GET", path: "/v1/usage", desc: "Your usage and remaining rate limits" },
    ],
    exampleReq: "Example request (planned)",
    exampleRes: "Example response (planned)",
    rateTitle: "Planned rate limits",
    rateBody: "Free non-profit start: a generous rate limit for experimentation and small projects (target design: 60 requests/minute and 1,000/day per key), with X-RateLimit and Retry-After headers. Final numbers are announced before launch, not after.",
    securityTitle: "Security model: least privilege, short-lived identities",
    security: [
      "Short-lived access tokens exchanged from narrowly scoped project keys (analyze-only, or scam-only) — no permanent all-powerful keys.",
      "Every external agent gets its own identity and action log; revocation is instant and affects no one else.",
      "Document texts are not stored by default via the API; storage is an explicit per-request opt-in.",
      "Irreversible actions (sending a letter, deleting) require human approval, even when an agent asks.",
      "Post-quantum encryption for sensitive connections once open libraries mature, with no magic claims.",
    ],
    tiersTitle: "Pricing: free now, professional later, transparently",
    tiers: [
      { name: "Community", price: "Free", body: "The full web agent, and the non-profit API start with fair rate limits. That is the current promise." },
      { name: "Developer", price: "Announced later", body: "Higher limits, multiple keys, larger sandbox, priced to cover cost rather than chase profit, if we launch it." },
      { name: "Professional", price: "Announced later", body: "For small offices: support, priority, and an SLA. No invented prices today; published before any paid launch." },
    ],
    formTitle: "Developer waitlist",
    formSub: "Tell us what you would build and we will notify you when the beta opens. Your vote orders our priorities: API first, or MCP?",
    namePh: "Your name or company (optional)", emailPh: "Your email",
    interestLabel: "Main interest",
    interests: { api: "REST API", mcp: "MCP", a2a: "A2A agent-to-agent", other: "Other" },
    useCasePh: "What would you build? (optional) e.g. an app helping my clients understand contracts",
    join: "Join the waitlist", joining: "Saving…",
    joined: "Done! You are on the list. We will email when the beta opens, no spam.",
    formError: "Saving failed just now. Try again in a moment.",
    emailError: "Enter a valid email address.",
    privacyNote: "Your name, email, and interest are stored only with the project owner for the launch, never sold or shared. Ask for deletion anytime.",
    inboxTitle: "Waitlist (owner)", inboxEmpty: "No sign-ups yet.", deleteLabel: "Delete",
  },
  de: {
    title: "Für Entwickler & Agenten-Anbieter",
    subtitle: "BismarkVault ist ein KI-Dienst und Agenten-Anbieter: heute ein Web-Agent, der Dokumente in sechs Sprachen versteht, morgen eine API für Ihre Apps und andere Agenten – Minimalrechte, kurzlebige Identitäten.",
    honestBadge: "API, MCP & A2A: Fahrplan, noch nicht live",
    honestText: "Ehrlich: Es gibt heute keine öffentliche API und keinen MCP-Server, und wir verkaufen keine Schlüssel für etwas Nichtexistentes. Live ist dieser Web-Agent. Diese Seite zeigt das geplante Design genau, und die Warteliste sagt uns, wer was will, damit wir in der richtigen Reihenfolge bauen.",
    phases: [
      { tag: "Heute live", title: "1) Der Web-Agent", body: "Dokumentenanalyse, Betrugserkennung, Link-Checks, formelle Briefe und Fristen, in sechs Sprachen mit Länderpaketen, kostenlos und gemeinnützig.", points: ["Vertrag/Rechnung/Brief aus Text, PDF oder Foto analysieren", "Betrugsdetektor, Link-Checker, Angriffsflächen-Scanner", "Agentenrat, Zukunftssimulator, Klausel-Röntgen"] },
      { tag: "Fahrplan", title: "2) REST-API mit Schlüsseln", body: "Dieselben Fähigkeiten über HTTPS-JSON für App- und Web-Entwickler, mit eng begrenzten Schlüsseln und klaren Ratenlimits.", points: ["Schlüssel je Projekt mit feinen Rechten", "Ratenlimits und einheitliche Fehler", "Sandbox mit Testschlüsseln"] },
      { tag: "Fahrplan", title: "3) Agent-zu-Agent: MCP & A2A", body: "Ein MCP-Server und A2A-Werkzeuge, damit andere KI-Assistenten BismarkVault als Spezialwerkzeug für Dokumente und Betrug aufrufen.", points: ["MCP-Werkzeuge: analyze_document, check_scam, check_link", "A2A-Agentenkarte mit Fähigkeiten und Grenzen", "Menschliche Zustimmung vor irreversiblen Aktionen"] },
    ],
    apiTitle: "Geplante Schnittstelle (REST)",
    apiSub: "Zieldesign; Details können sich vor dem Start ändern. Alle Anfragen HTTPS-JSON, Sprache und Länderpaket in jeder Anfrage.",
    endpoints: [
      { method: "POST", path: "/v1/analyze", desc: "Dokument analysieren: Zusammenfassung, Risiken, Beträge, Fristen, Aktionen" },
      { method: "POST", path: "/v1/scam-check", desc: "Verdächtige Nachricht prüfen: Urteil, Warnsignale, Prüfschritte" },
      { method: "POST", path: "/v1/link-check", desc: "Link ohne Besuch prüfen: Risikowert, Struktursignale" },
      { method: "POST", path: "/v1/letters", desc: "Formellen Brief im Landesformat erzeugen" },
      { method: "GET", path: "/v1/usage", desc: "Ihre Nutzung und verbleibende Ratenlimits" },
    ],
    exampleReq: "Beispiel-Anfrage (geplant)",
    exampleRes: "Beispiel-Antwort (geplant)",
    rateTitle: "Geplante Ratenlimits",
    rateBody: "Kostenloser gemeinnütziger Start: großzügiges Limit für Experimente und kleine Projekte (Zieldesign: 60 Anfragen/Minute und 1.000/Tag je Schlüssel), mit X-RateLimit- und Retry-After-Headern. Endgültige Zahlen werden vor dem Start angekündigt, nicht danach.",
    securityTitle: "Sicherheitsmodell: Minimalrechte, kurzlebige Identitäten",
    security: [
      "Kurzlebige Zugriffstokens aus eng begrenzten Projektschlüsseln (nur Analyse oder nur Betrug) – keine dauerhaften Allmacht-Schlüssel.",
      "Jeder externe Agent hat eigene Identität und Aktionsprotokoll; Widerruf sofort und ohne andere zu treffen.",
      "Dokumenttexte werden per API standardmäßig nicht gespeichert; Speicherung ist ausdrückliches Opt-in je Anfrage.",
      "Irreversible Aktionen (Brief senden, löschen) brauchen menschliche Zustimmung, auch wenn ein Agent fragt.",
      "Post-Quanten-Verschlüsselung für sensible Verbindungen, sobald offene Bibliotheken reif sind, ohne Magie-Behauptungen.",
    ],
    tiersTitle: "Preise: jetzt kostenlos, später professionell, transparent",
    tiers: [
      { name: "Community", price: "Kostenlos", body: "Der volle Web-Agent und der gemeinnützige API-Start mit fairen Limits. Das ist das aktuelle Versprechen." },
      { name: "Entwickler", price: "Später angekündigt", body: "Höhere Limits, mehrere Schlüssel, größere Sandbox, preislich kostendeckend statt gewinnjagend, falls wir starten." },
      { name: "Professionell", price: "Später angekündigt", body: "Für Kleinbüros: Support, Priorität, SLA. Keine erfundenen Preise heute; veröffentlicht vor jedem kostenpflichtigen Start." },
    ],
    formTitle: "Entwickler-Warteliste",
    formSub: "Sagen Sie uns, was Sie bauen würden; wir melden uns zur Beta. Ihre Stimme ordnet unsere Prioritäten: API zuerst oder MCP?",
    namePh: "Ihr Name oder Firma (optional)", emailPh: "Ihre E-Mail",
    interestLabel: "Hauptinteresse",
    interests: { api: "REST-API", mcp: "MCP", a2a: "A2A Agent-zu-Agent", other: "Sonstiges" },
    useCasePh: "Was würden Sie bauen? (optional) z. B. App, die Kunden Verträge erklärt",
    join: "Auf die Warteliste", joining: "Speichern…",
    joined: "Fertig! Sie sind auf der Liste. Wir schreiben zur Beta, kein Spam.",
    formError: "Speichern fehlgeschlagen. Gleich erneut versuchen.",
    emailError: "Gültige E-Mail eingeben.",
    privacyNote: "Name, E-Mail und Interesse nur beim Projekteigner für den Start gespeichert, nie verkauft oder geteilt. Löschung jederzeit auf Anfrage.",
    inboxTitle: "Warteliste (Eigner)", inboxEmpty: "Noch keine Einträge.", deleteLabel: "Löschen",
  },
  es: {
    title: "Para desarrolladores y proveedores de agentes",
    subtitle: "BismarkVault es un servicio de IA y proveedor de agentes: hoy un agente web que entiende documentos en seis idiomas, mañana una API para sus apps y otros agentes, con privilegio mínimo e identidades de corta vida.",
    honestBadge: "API, MCP y A2A: hoja de ruta, aún no en vivo",
    honestText: "Con honestidad: hoy no hay API pública ni servidor MCP, y no venderemos claves de algo inexistente. Lo vivo es este agente web. Esta página muestra el diseño planeado con precisión, y la lista de espera nos dice quién quiere qué para construir en el orden correcto.",
    phases: [
      { tag: "En vivo hoy", title: "1) El agente web", body: "Análisis de documentos, detección de estafas, comprobación de enlaces, cartas formales y plazos, en seis idiomas con paquetes de país, gratis y sin ánimo de lucro.", points: ["Contrato/factura/carta desde texto, PDF o foto", "Detector de estafas, comprobador de enlaces, escáner de superficie", "Consejo de agentes, simulador de futuro, rayos X de cláusulas"] },
      { tag: "Hoja de ruta", title: "2) API REST con claves", body: "Las mismas capacidades por HTTPS JSON para desarrolladores de apps y webs, con claves de alcance estrecho y límites claros.", points: ["Claves por proyecto con alcances finos", "Límites de ritmo y errores uniformes", "Sandbox con claves de prueba"] },
      { tag: "Hoja de ruta", title: "3) Agente a agente: MCP y A2A", body: "Un servidor MCP y herramientas A2A para que otros asistentes de IA llamen a BismarkVault como herramienta especializada en documentos y estafas.", points: ["Herramientas MCP: analyze_document, check_scam, check_link", "Tarjeta de agente A2A con capacidades y límites", "Aprobación humana antes de acciones irreversibles"] },
    ],
    apiTitle: "Interfaz planeada (REST)",
    apiSub: "Diseño objetivo; los detalles pueden cambiar antes del lanzamiento. Todo HTTPS JSON, idioma y paquete de país en cada petición.",
    endpoints: [
      { method: "POST", path: "/v1/analyze", desc: "Analizar documento: resumen, riesgos, importes, plazos, acciones" },
      { method: "POST", path: "/v1/scam-check", desc: "Comprobar mensaje sospechoso: veredicto, señales, verificación" },
      { method: "POST", path: "/v1/link-check", desc: "Comprobar enlace sin visitarlo: riesgo y señales estructurales" },
      { method: "POST", path: "/v1/letters", desc: "Generar carta formal en formato del país" },
      { method: "GET", path: "/v1/usage", desc: "Su uso y límites restantes" },
    ],
    exampleReq: "Petición de ejemplo (planeada)",
    exampleRes: "Respuesta de ejemplo (planeada)",
    rateTitle: "Límites de ritmo planeados",
    rateBody: "Inicio gratuito sin ánimo de lucro: límite generoso para experimentar y proyectos pequeños (diseño objetivo: 60 peticiones/minuto y 1.000/día por clave), con cabeceras X-RateLimit y Retry-After. Las cifras finales se anuncian antes del lanzamiento, no después.",
    securityTitle: "Modelo de seguridad: privilegio mínimo, identidades cortas",
    security: [
      "Tokens de acceso de corta vida desde claves de proyecto de alcance estrecho (solo análisis o solo estafas), sin claves permanentes todopoderosas.",
      "Cada agente externo tiene su identidad y registro; la revocación es instantánea y no afecta a otros.",
      "Los textos de documentos no se guardan por defecto vía API; guardar es opt-in explícito por petición.",
      "Acciones irreversibles (enviar carta, borrar) requieren aprobación humana, aunque lo pida un agente.",
      "Cifrado poscuántico para conexiones sensibles cuando las bibliotecas abiertas maduren, sin afirmaciones mágicas.",
    ],
    tiersTitle: "Precios: gratis ahora, profesional después, con transparencia",
    tiers: [
      { name: "Comunidad", price: "Gratis", body: "El agente web completo y el inicio API sin ánimo de lucro con límites justos. Esa es la promesa actual." },
      { name: "Desarrollador", price: "Se anunciará", body: "Límites mayores, varias claves, sandbox mayor, precio para cubrir costes y no perseguir beneficio, si lo lanzamos." },
      { name: "Profesional", price: "Se anunciará", body: "Para oficinas pequeñas: soporte, prioridad y SLA. Sin precios inventados hoy; publicados antes de todo lanzamiento de pago." },
    ],
    formTitle: "Lista de espera de desarrolladores",
    formSub: "Cuéntenos qué construiría y le avisaremos al abrir la beta. Su voto ordena prioridades: ¿API primero o MCP?",
    namePh: "Su nombre o empresa (opcional)", emailPh: "Su correo",
    interestLabel: "Interés principal",
    interests: { api: "API REST", mcp: "MCP", a2a: "A2A agente a agente", other: "Otro" },
    useCasePh: "¿Qué construiría? (opcional) p. ej. app que explica contratos a mis clientes",
    join: "Unirme a la lista", joining: "Guardando…",
    joined: "¡Hecho! Está en la lista. Escribiremos al abrir la beta, sin spam.",
    formError: "Guardar falló ahora. Inténtelo en un momento.",
    emailError: "Introduzca un correo válido.",
    privacyNote: "Nombre, correo e interés solo con el dueño del proyecto para el lanzamiento, nunca vendidos ni compartidos. Borrado cuando lo pida.",
    inboxTitle: "Lista de espera (dueño)", inboxEmpty: "Aún sin registros.", deleteLabel: "Borrar",
  },
  fr: {
    title: "Pour développeurs et fournisseurs d'agents",
    subtitle: "BismarkVault est un service IA et fournisseur d'agents : aujourd'hui un agent web qui comprend les documents en six langues, demain une API pour vos applications et d'autres agents — moindre privilège, identités éphémères.",
    honestBadge: "API, MCP et A2A : feuille de route, pas encore en ligne",
    honestText: "Honnêtement : pas d'API publique ni de serveur MCP aujourd'hui, et nous ne vendrons pas de clés pour du néant. Le vivant, c'est cet agent web. Cette page montre le design prévu précisément, et la liste d'attente nous dit qui veut quoi pour construire dans le bon ordre.",
    phases: [
      { tag: "En ligne aujourd'hui", title: "1) L'agent web", body: "Analyse de documents, détection d'escroqueries, vérification de liens, lettres formelles et délais, en six langues avec packs pays, gratuit et à but non lucratif.", points: ["Contrat/facture/lettre depuis texte, PDF ou photo", "Détecteur d'escroquerie, vérificateur de liens, scanner de surface", "Conseil d'agents, simulateur d'avenir, rayons X de clauses"] },
      { tag: "Feuille de route", title: "2) API REST avec clés", body: "Les mêmes capacités en HTTPS JSON pour développeurs d'applications et de sites, clés à portée étroite et limites claires.", points: ["Clés par projet à portées fines", "Limites de débit et erreurs uniformes", "Bac à sable avec clés de test"] },
      { tag: "Feuille de route", title: "3) Agent à agent : MCP et A2A", body: "Un serveur MCP et des outils A2A pour que d'autres assistants IA appellent BismarkVault comme outil spécialisé documents et escroqueries.", points: ["Outils MCP : analyze_document, check_scam, check_link", "Carte d'agent A2A : capacités et limites", "Accord humain avant toute action irréversible"] },
    ],
    apiTitle: "Interface prévue (REST)",
    apiSub: "Design cible ; les détails peuvent changer avant lancement. Tout en HTTPS JSON, langue et pack pays dans chaque requête.",
    endpoints: [
      { method: "POST", path: "/v1/analyze", desc: "Analyser un document : résumé, risques, montants, délais, actions" },
      { method: "POST", path: "/v1/scam-check", desc: "Vérifier un message suspect : verdict, signaux, vérification" },
      { method: "POST", path: "/v1/link-check", desc: "Vérifier un lien sans le visiter : risque et signaux structurels" },
      { method: "POST", path: "/v1/letters", desc: "Générer une lettre formelle au format du pays" },
      { method: "GET", path: "/v1/usage", desc: "Votre usage et limites restantes" },
    ],
    exampleReq: "Requête d'exemple (prévue)",
    exampleRes: "Réponse d'exemple (prévue)",
    rateTitle: "Limites de débit prévues",
    rateBody: "Début gratuit à but non lucratif : limite généreuse pour expérimenter et petits projets (design cible : 60 requêtes/minute et 1 000/jour par clé), en-têtes X-RateLimit et Retry-After. Chiffres finaux annoncés avant lancement, pas après.",
    securityTitle: "Modèle de sécurité : moindre privilège, identités éphémères",
    security: [
      "Jetons d'accès éphémères depuis des clés projet à portée étroite (analyse seule ou escroquerie seule), pas de clés permanentes tout-puissantes.",
      "Chaque agent externe a son identité et journal ; révocation instantanée sans toucher les autres.",
      "Textes de documents non conservés par défaut via l'API ; conservation en opt-in explicite par requête.",
      "Actions irréversibles (envoyer une lettre, supprimer) : accord humain requis, même si un agent demande.",
      "Chiffrement post-quantique pour connexions sensibles quand les bibliothèques ouvertes mûriront, sans promesses magiques.",
    ],
    tiersTitle: "Tarifs : gratuit maintenant, professionnel plus tard, en transparence",
    tiers: [
      { name: "Communauté", price: "Gratuit", body: "L'agent web complet et le début API à but non lucratif avec limites justes. C'est la promesse actuelle." },
      { name: "Développeur", price: "Annoncé plus tard", body: "Limites supérieures, clés multiples, bac à sable élargi, prix couvrant les coûts plutôt que chassant le profit, si nous lançons." },
      { name: "Professionnel", price: "Annoncé plus tard", body: "Pour petits bureaux : support, priorité, SLA. Aucun prix inventé aujourd'hui ; publiés avant tout lancement payant." },
    ],
    formTitle: "Liste d'attente développeurs",
    formSub: "Dites-nous ce que vous construiriez ; nous préviendrons à l'ouverture de la bêta. Votre vote ordonne nos priorités : API d'abord ou MCP ?",
    namePh: "Votre nom ou entreprise (optionnel)", emailPh: "Votre e-mail",
    interestLabel: "Intérêt principal",
    interests: { api: "API REST", mcp: "MCP", a2a: "A2A agent à agent", other: "Autre" },
    useCasePh: "Que construiriez-vous ? (optionnel) p. ex. application expliquant les contrats à mes clients",
    join: "Rejoindre la liste", joining: "Enregistrement…",
    joined: "Fait ! Vous êtes sur la liste. Nous écrirons à l'ouverture de la bêta, sans spam.",
    formError: "Enregistrement échoué. Réessayez dans un instant.",
    emailError: "Entrez un e-mail valide.",
    privacyNote: "Nom, e-mail et intérêt conservés uniquement chez le propriétaire du projet pour le lancement, jamais vendus ni partagés. Suppression sur demande.",
    inboxTitle: "Liste d'attente (propriétaire)", inboxEmpty: "Aucune inscription pour l'instant.", deleteLabel: "Supprimer",
  },
  tr: {
    title: "Geliştiriciler ve Ajan Sağlayıcıları İçin",
    subtitle: "BismarkVault bir yapay zekâ hizmeti ve ajan sağlayıcısıdır: bugün belgeleri altı dilde anlayan web ajanı, yarın uygulamalarınızın ve başka ajanların çağırabileceği API — en az yetki, kısa ömürlü kimlikler.",
    honestBadge: "API, MCP ve A2A: yol haritası, henüz canlı değil",
    honestText: "Dürüstçe: bugün herkese açık API ve MCP sunucusu yok; var olmayan şeye anahtar satmayız. Canlı olan bu web ajanı. Bu sayfa planlanan tasarımı tam gösterir, bekleme listesi kimin ne istediğini söyleyip doğru sırayla inşa etmemizi sağlar.",
    phases: [
      { tag: "Bugün canlı", title: "1) Web ajanı", body: "Belge analizi, dolandırıcılık tespiti, bağlantı kontrolü, resmi mektuplar ve süreler; ülke paketleriyle altı dilde, ücretsiz ve kâr amacı gütmeyen.", points: ["Metin, PDF veya fotoğraftan sözleşme/fatura/mektup analizi", "Dolandırıcılık dedektörü, bağlantı kontrolü, saldırı yüzeyi tarayıcı", "Ajan konseyi, gelecek simülatörü, madde röntgeni"] },
      { tag: "Yol haritası", title: "2) Anahtarlı REST API", body: "Aynı yetenekler uygulama ve web geliştiricileri için HTTPS JSON ile, dar kapsamlı anahtarlar ve net hız sınırlarıyla.", points: ["İnce kapsamlı proje anahtarları", "Hız sınırları ve tek tip hatalar", "Test anahtarlı sandbox"] },
      { tag: "Yol haritası", title: "3) Ajandan ajana: MCP ve A2A", body: "Başka yapay zekâ asistanlarının BismarkVault'u belge ve dolandırıcılık uzman aracı olarak çağırması için MCP sunucusu ve A2A araçları.", points: ["MCP araçları: analyze_document, check_scam, check_link", "Yetenek ve sınırları anlatan A2A ajan kartı", "Geri dönüşsüz eylemden önce insan onayı"] },
    ],
    apiTitle: "Planlanan arayüz (REST)",
    apiSub: "Hedef tasarım; ayrıntılar lansmandan önce değişebilir. Her şey HTTPS JSON, her istekte dil ve ülke paketi.",
    endpoints: [
      { method: "POST", path: "/v1/analyze", desc: "Belge analizi: özet, riskler, tutarlar, süreler, eylemler" },
      { method: "POST", path: "/v1/scam-check", desc: "Şüpheli mesaj kontrolü: hüküm, işaretler, doğrulama" },
      { method: "POST", path: "/v1/link-check", desc: "Bağlantıyı ziyaret etmeden kontrol: risk ve yapısal işaretler" },
      { method: "POST", path: "/v1/letters", desc: "Ülke biçiminde resmi mektup üretimi" },
      { method: "GET", path: "/v1/usage", desc: "Kullanımınız ve kalan hız sınırları" },
    ],
    exampleReq: "Örnek istek (planlanan)",
    exampleRes: "Örnek cevap (planlanan)",
    rateTitle: "Planlanan hız sınırları",
    rateBody: "Ücretsiz kâr amacı gütmeyen başlangıç: deneme ve küçük projeler için cömert sınır (hedef tasarım: anahtar başına 60 istek/dakika ve 1.000/gün), X-RateLimit ve Retry-After başlıklarıyla. Son sayılar lansmandan önce duyurulur, sonra değil.",
    securityTitle: "Güvenlik modeli: en az yetki, kısa ömürlü kimlikler",
    security: [
      "Dar kapsamlı proje anahtarlarından (yalnızca analiz veya yalnızca dolandırıcılık) kısa ömürlü erişim belirteçleri; kalıcı her şeye yetkili anahtar yok.",
      "Her dış ajanın kendi kimliği ve eylem günlüğü; iptal anında ve başkalarını etkilemez.",
      "Belge metinleri API'de varsayılan saklanmaz; saklama istek başına açık opt-in.",
      "Geri dönüşsüz eylemler (mektup gönderme, silme) ajan istese bile insan onayı gerektirir.",
      "Açık kütüphaneler olgunlaşınca hassas bağlantılarda kuantum sonrası şifreleme, sihir iddiasız.",
    ],
    tiersTitle: "Fiyat: şimdi ücretsiz, sonra profesyonel, şeffafça",
    tiers: [
      { name: "Topluluk", price: "Ücretsiz", body: "Tam web ajanı ve adil sınırlı kâr amacı gütmeyen API başlangıcı. Güncel söz bu." },
      { name: "Geliştirici", price: "Sonra duyurulacak", body: "Yüksek sınırlar, çok anahtar, geniş sandbox; başlatırsak kâr kovalamak yerine maliyeti karşılayan fiyat.", },
      { name: "Profesyonel", price: "Sonra duyurulacak", body: "Küçük ofislere: destek, öncelik, SLA. Bugün uydurma fiyat yok; ücretli lansmandan önce yayımlanır." },
    ],
    formTitle: "Geliştirici bekleme listesi",
    formSub: "Ne inşa edeceğinizi söyleyin, beta açılınca haber verelim. Oyunuz önceliği sıralar: önce API mi MCP mi?",
    namePh: "Adınız veya şirketiniz (isteğe bağlı)", emailPh: "E-postanız",
    interestLabel: "Ana ilgi",
    interests: { api: "REST API", mcp: "MCP", a2a: "A2A ajandan ajana", other: "Diğer" },
    useCasePh: "Ne inşa ederdiniz? (isteğe bağlı) örn. müşterilerime sözleşmeleri açıklayan uygulama",
    join: "Listeye katıl", joining: "Kaydediliyor…",
    joined: "Tamam! Listedeysiniz. Beta açılınca yazarız, spam yok.",
    formError: "Kaydetme başarısız. Birazdan tekrar deneyin.",
    emailError: "Geçerli e-posta girin.",
    privacyNote: "Ad, e-posta ve ilgi yalnızca lansman için proje sahibinde saklanır, asla satılmaz/paylaşılmaz. İstediğinizde silme.",
    inboxTitle: "Bekleme listesi (sahip)", inboxEmpty: "Henüz kayıt yok.", deleteLabel: "Sil",
  },
};

const EXAMPLE_REQ = `POST /v1/analyze
Authorization: Bearer bv_tok_…  (short-lived)
Content-Type: application/json

{
  "language": "ar",
  "country": "de",
  "focus": "full",
  "text": "Kündigung … Ihr Vertrag verlängert sich …",
  "store": false
}`;

const EXAMPLE_RES = `{
  "detectedType": "contract",
  "overallRisk": "high",
  "summary": "…",
  "keyFacts": [{ "label": "Monthly fee", "value": "49,90 €" }],
  "legalRisks": [{ "title": "Auto-renewal", "severity": "high" }],
  "deadlines": [{ "title": "Cancel by", "dueDate": "2027-09-30" }],
  "suggestedActions": [{ "title": "…", "priority": "now" }]
}`;

export function Developers({ lang, onNavigate }: { lang: DevLang; onNavigate: (v: BvView) => void }) {
  const t = S[lang];
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [interest, setInterest] = useState<Interest>("api");
  const [useCase, setUseCase] = useState("");
  const [joined, setJoined] = useState(false);
  const [error, setError] = useState("");

  const joinMut = useMutation({
    mutationFn: () => api.joinDevWaitlist({ name: name.trim(), email: email.trim(), interest, useCase: useCase.trim(), language: lang }),
    onSuccess: async () => {
      setJoined(true);
      setError("");
      await queryClient.invalidateQueries({ queryKey: ["dev-waitlist"] });
    },
    onError: () => setError(t.formError),
  });
  const inbox = useQuery({
    queryKey: ["dev-waitlist"],
    queryFn: () => api.listDevWaitlist({ limit: 200 }),
  });
  const deleteMut = useMutation({
    mutationFn: (id: number) => api.deleteDevWaitlist({ id }),
    onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: ["dev-waitlist"] }); },
  });

  function submit() {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setError(t.emailError); return; }
    setError("");
    joinMut.mutate();
  }

  const phaseIcons = [Globe, KeyRound, Bot];
  const inputCls = "w-full rounded-2xl border border-[var(--border)] bg-[var(--surface2)] px-4 py-2.5 text-base text-[var(--text)]";

  return (
    <section data-guide="developers" className="bv-developers-page py-6" aria-label={t.title}>
      <p className="inline-flex items-center gap-1.5 rounded-full border border-[var(--warn)] px-3 py-1 text-xs font-bold text-[var(--warn)]">
        <Rocket size={14} aria-hidden /> {t.honestBadge}
      </p>
      <h2 className="bv-page-heading font-display mt-3 flex items-center gap-2 text-3xl font-bold">
        <Code2 size={28} className="text-[var(--accent)]" aria-hidden /> {t.title}
      </h2>
      <div className="bv-dev-intro mt-2 grid items-start gap-3 lg:grid-cols-2">
        <div><p className="leading-relaxed text-[var(--dim)]">{t.subtitle}</p><ModuleNote id="developers" lang={lang} /></div>
        <p className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-sm leading-relaxed text-[var(--dim)]">{t.honestText}</p>
      </div>

      <div className="mt-6 grid gap-3 lg:grid-cols-3">
        {t.phases.map((phase, i) => {
          const Icon = phaseIcons[i] ?? Globe;
          return (
            <article key={phase.title} className={`rounded-3xl border p-4 sm:p-5 ${i === 0 ? "border-[var(--accent)] bg-[var(--surface)]" : "border-[var(--border)] bg-[var(--surface)]"}`}>
              <p className={`inline-block rounded-full px-2.5 py-1 text-[11px] font-bold ${i === 0 ? "bg-[var(--accent)] text-[var(--on-accent)]" : "bg-[var(--accent-soft)] text-[var(--accent)]"}`}>{phase.tag}</p>
              <h3 className="mt-3 flex items-center gap-2 text-lg font-bold">
                <Icon size={20} className="text-[var(--accent)]" aria-hidden /> {phase.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--dim)]">{phase.body}</p>
              <ul className="mt-3 space-y-1.5">
                {phase.points.map((p) => (
                  <li key={p} className="flex items-start gap-2 text-sm leading-relaxed">
                    <Check size={15} className="mt-0.5 shrink-0 text-[var(--ok)]" aria-hidden /> {p}
                  </li>
                ))}
              </ul>
            </article>
          );
        })}
      </div>

      <section aria-label={t.apiTitle} className="mt-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-6">
        <h3 className="flex items-center gap-2 text-lg font-bold">
          <Network size={20} className="text-[var(--accent)]" aria-hidden /> {t.apiTitle}
        </h3>
        <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{t.apiSub}</p>
        <ModuleNote id="api" lang={lang} />
        <ul className="mt-4 space-y-2">
          {t.endpoints.map((e) => (
            <li key={e.path} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-[var(--surface2)] p-3">
              <span className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-xs font-bold text-[var(--accent)]" dir="ltr">{e.method}</span>
              <code className="font-mono text-sm font-bold" dir="ltr">{e.path}</code>
              <span className="text-sm text-[var(--dim)]">{e.desc}</span>
            </li>
          ))}
        </ul>
        <div className="mt-4 grid gap-3 lg:grid-cols-2">
          {([[t.exampleReq, EXAMPLE_REQ], [t.exampleRes, EXAMPLE_RES]] as const).map(([label, code]) => (
            <figure key={label}>
              <figcaption className="text-xs font-bold text-[var(--dim)]">{label}</figcaption>
              <pre dir="ltr" className="mt-1.5 overflow-x-auto rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3 text-left font-mono text-xs leading-relaxed text-[var(--text)]">{code}</pre>
            </figure>
          ))}
        </div>
        <p className="mt-4 flex items-start gap-2 text-sm leading-relaxed text-[var(--dim)]">
          <Clock size={16} className="mt-0.5 shrink-0 text-[var(--accent)]" aria-hidden />
          <span><strong className="text-[var(--text)]">{t.rateTitle}:</strong> {t.rateBody}</span>
        </p>
      </section>

      <DevConsole lang={lang} onNavigate={onNavigate} />

      <div className="mt-6 grid gap-3 lg:grid-cols-2">
        <section aria-label={t.securityTitle} className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-6">
          <h3 className="flex items-center gap-2 text-lg font-bold">
            <Lock size={20} className="text-[var(--accent)]" aria-hidden /> {t.securityTitle}
          </h3>
          <ModuleNote id="security" lang={lang} />
          <ul className="mt-3 space-y-2.5">
            {t.security.map((s) => (
              <li key={s} className="flex items-start gap-2 text-sm leading-relaxed text-[var(--dim)]">
                <ShieldCheck size={16} className="mt-0.5 shrink-0 text-[var(--accent)]" aria-hidden /> {s}
              </li>
            ))}
          </ul>
        </section>
        <section aria-label={t.tiersTitle} className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-6">
          <h3 className="flex items-center gap-2 text-lg font-bold">
            <Wallet size={20} className="text-[var(--accent)]" aria-hidden /> {t.tiersTitle}
          </h3>
          <ModuleNote id="tiers" lang={lang} />
          <div className="mt-3 space-y-2.5">
            {t.tiers.map((tier) => (
              <div key={tier.name} className="rounded-2xl bg-[var(--surface2)] p-3">
                <p className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-bold">{tier.name}</span>
                  <span className="text-sm font-bold text-[var(--accent)]">{tier.price}</span>
                </p>
                <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{tier.body}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section aria-label={t.formTitle} className="mt-6 rounded-3xl border-2 border-[var(--accent)] bg-[var(--surface)] p-4 sm:p-6">
        <h3 className="text-lg font-bold">{t.formTitle}</h3>
        <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{t.formSub}</p>
        <ModuleNote id="waitlist" lang={lang} />
        <p className="mt-2 text-sm text-[var(--dim)]">
          {{ ar: "أو راسلنا مباشرة على:", en: "Or write to us directly at:", de: "Oder schreiben Sie uns direkt an:", es: "O escríbenos directamente a:", fr: "Ou écrivez-nous directement à :", tr: "Ya da bize doğrudan yazın:" }[lang]}{" "}
          <a href="mailto:contact@bismarkvault.org" dir="ltr" className="font-bold text-[var(--accent)] underline underline-offset-4">
            contact@bismarkvault.org
          </a>
        </p>
        {joined ? (
          <p className="mt-4 flex items-start gap-2 rounded-2xl border border-[var(--ok)] p-4 font-semibold text-[var(--ok)]">
            <Check size={18} className="mt-0.5 shrink-0" aria-hidden /> {t.joined}
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <input {...FIELDS.joinDevWaitlist.name} type="text" value={name} onChange={(e) => setName(e.target.value)}
                placeholder={t.namePh} aria-label={t.namePh} className={inputCls} />
              <input {...FIELDS.joinDevWaitlist.email} type="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder={t.emailPh} aria-label={t.emailPh} dir="ltr" className={inputCls} />
            </div>
            <div>
              <p className="text-xs font-bold text-[var(--dim)]">{t.interestLabel}</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5" role="group" aria-label={t.interestLabel}>
                {(Object.keys(t.interests) as Interest[]).map((key) => (
                  <button key={key} type="button" aria-pressed={interest === key} onClick={() => setInterest(key)}
                    className={`rounded-full border px-3.5 py-2 text-sm font-semibold ${
                      interest === key ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]" : "border-[var(--border)] text-[var(--dim)]"
                    }`}>
                    {t.interests[key]}
                  </button>
                ))}
              </div>
            </div>
            <textarea {...FIELDS.joinDevWaitlist.useCase} value={useCase} onChange={(e) => setUseCase(e.target.value)}
              placeholder={t.useCasePh} aria-label={t.useCasePh} rows={3} className={inputCls} />
            <button type="button" onClick={submit} disabled={joinMut.isPending}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-6 py-3 text-base font-bold text-[var(--on-accent)] disabled:opacity-60 sm:w-auto">
              <Send size={17} aria-hidden /> {joinMut.isPending ? t.joining : t.join}
            </button>
            {error && <p className="text-sm font-semibold text-[var(--danger)]">{error}</p>}
            <p className="text-xs leading-relaxed text-[var(--dim)]">{t.privacyNote}</p>
          </div>
        )}
        {inbox.data?.vaultAccess && (
          <div className="mt-6">
            <h4 className="text-base font-bold">{t.inboxTitle} ({inbox.data.items.length})</h4>
            {inbox.data.items.length === 0 ? (
              <p className="mt-2 text-sm text-[var(--dim)]">{t.inboxEmpty}</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {inbox.data.items.map((item) => (
                  <li key={item.id} className="flex items-start gap-3 rounded-2xl bg-[var(--surface2)] p-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold">{item.name || "—"} <span className="font-normal text-[var(--dim)]" dir="ltr">{item.email}</span></p>
                      <p className="mt-0.5 text-xs font-semibold text-[var(--accent)]">{t.interests[item.interest]} · <span aria-hidden><LangFlag lang={item.language} /></span> {LANG_NAMES[item.language]} · {item.createdAt.slice(0, 10)}</p>
                      {item.useCase && <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{item.useCase}</p>}
                    </div>
                    <button type="button" aria-label={`${t.deleteLabel}: ${item.email}`}
                      onClick={() => deleteMut.mutate(item.id)}
                      className="shrink-0 rounded-full border border-[var(--border)] p-2 text-[var(--danger)]">
                      <Trash2 size={15} aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>
    </section>
  );
}
