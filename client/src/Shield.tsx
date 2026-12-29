import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import {
Shield as ShieldIcon, ShieldCheck, ShieldAlert, Wifi, Smartphone, Laptop, Tv, Camera,
Printer, KeyRound, Link2, Atom, Play, Pause, Check, X, AlertTriangle,
Eye, EyeOff, RotateCcw, Lock, Bug, Radar, Mail, HardDrive, RefreshCw,
Server, Ban, Activity, ListChecks, Gauge, Router, Globe, Fingerprint,
} from "lucide-react";
import { actionFields } from "./runtime-client";
import type { Actions } from "../../server/src/actions";
import { api, type ApiResponse } from "./api";
import { AiConsentGate, hasAiConsent, useAiConsent } from "./AiConsent";
import { ShieldAdvanced } from "./ShieldAdvanced";
import { BreachCenter } from "./BreachCenter";
import { ModuleNote } from "./ModuleExplainer";
import { spacePercents } from "./display-text";

const FIELDS = actionFields<typeof Actions>();

export type ShieldLang = "ar" | "en" | "de" | "es" | "fr" | "tr";
type Severity = "low" | "medium" | "high";
type ScenarioId = "phishing" | "portscan" | "ransomware" | "device";
type LinkResult = ApiResponse<typeof api, "checkLink">;

interface ShieldStrings {
  title: string; subtitle: string; honestBadge: string; honestText: string;
  dashTitle: string; simLabel: string; blockedLabel: string; devicesTitle: string;
  devicesNote: string; feedTitle: string; pause: string; resume: string;
  protectedLabel: string; watchLabel: string;
  severity: Record<Severity, string>;
  justNow: string; secAgo: string; minAgo: string;
  devices: string[];
  events: { title: string; detail: string; severity: Severity }[];
  simTitle: string; simSub: string; runSim: string; running: string;
  scenarios: Record<ScenarioId, { name: string; desc: string; steps: string[]; verdict: string }>;
  scoreTitle: string; scoreSub: string; scoreOf: string; resetScore: string;
  savedNote: string; scoreGreat: string; scoreMid: string; scoreLow: string;
  checklist: { title: string; detail: string }[];
  pwTitle: string; pwSub: string; pwWarning: string; pwPlaceholder: string;
  pwShow: string; pwHide: string; pwClear: string; pwStrength: string[];
  pwBits: string; pwCriteria: string[]; pwTip: string; pwEmpty: string;
  linkTitle: string; linkSub: string; linkPlaceholder: string; linkSenderPh: string;
  linkCheck: string; linkChecking: string; linkNote: string; linkError: string; linkNeedConsent: string;
  linkTooShort: string; verdicts: Record<LinkResult["verdict"], string>;
  riskScore: string; signalsTitle: string; legitTitle: string; doNowTitle: string;
  doNotTitle: string; verifyTitle: string; realHost: string;
  quantumTitle: string; quantumBody: string[];
  roadmapTitle: string; roadmap: { title: string; detail: string }[];
}

const S: Record<ShieldLang, ShieldStrings> = {
  ar: {
    title: "BismarkShield — الدرع",
    subtitle: "مركز حماية ذكي لبيتك وأجهزتك، ونموذج أولي لجدار الحماية المنزلي الذي نبنيه معًا.",
    honestBadge: "نموذج أولي ومحاكاة",
    honestText: "بصدق: المتصفح لا يستطيع أن يكون جدار حماية لشبكتك. ما تراه هنا لوحة محاكاة تعليمية وأدوات حقيقية تعمل الآن (فحص كلمة المرور محليًا، فحص الروابط، ونقاط حمايتك)، وخارطة طريق لجهاز حقيقي في بيتك لاحقًا. لن ندّعي حماية لا نملكها.",
    dashTitle: "لوحة الدرع الحية",
    simLabel: "محاكاة — بيانات مثال لشبكة منزلية",
    blockedLabel: "تهديدات صُدّت اليوم (محاكاة)",
    devicesTitle: "الأجهزة المحمية",
    devicesNote: "قائمة مثال لتوضيح الفكرة؛ في الجهاز الحقيقي ستظهر أجهزة بيتك الفعلية.",
    feedTitle: "سجل التهديدات",
    pause: "إيقاف مؤقت", resume: "استئناف",
    protectedLabel: "محمي", watchLabel: "تحت المراقبة",
    severity: { low: "منخفضة", medium: "متوسطة", high: "عالية" },
    justNow: "الآن", secAgo: "قبل {n} ثانية", minAgo: "قبل {n} دقيقة",
    devices: ["الراوتر الرئيسي", "هاتفك", "الحاسوب المحمول", "التلفاز الذكي", "كاميرا الباب", "الطابعة"],
    events: [
      { title: "حُجب نطاق تصيّد", detail: "حاول جهاز الاتصال بموقع يقلّد بنكًا. حجب الدرع الاتصال قبل أن يفتح الصفحة.", severity: "high" },
      { title: "صدّ مسح منافذ", detail: "جهة خارجية جرّبت أبواب شبكتك واحدًا واحدًا بحثًا عن مدخل مفتوح. أُغلقت كلها في وجهها.", severity: "medium" },
      { title: "تتبّع من التلفاز الذكي", detail: "التلفاز يرسل بيانات مشاهدة لخادم إعلانات. حدّ الدرع من الاتصال دون قطع البث.", severity: "low" },
      { title: "محاولات دخول على الراوتر", detail: "محاولات متكررة لتخمين كلمة مرور الراوتر من الخارج. حُظرت الجهة مؤقتًا.", severity: "high" },
      { title: "تنزيل خبيث أُوقف", detail: "ملف مشبوه على الحاسوب حاول الاتصال بخادم تحكم. قُطع الاتصال وعُزل الملف.", severity: "high" },
      { title: "جهاز غريب في الحجر", detail: "جهاز جديد غير معروف انضم للشبكة. وُضع في شبكة معزولة حتى تؤكد أنه لك.", severity: "medium" },
    ],
    simTitle: "محاكاة هجوم",
    simSub: "اختر سيناريو وشاهد خطوة بخطوة كيف يكتشف الدرع الهجوم ويصده. كلها محاكاة آمنة، لا شيء حقيقي يحدث لجهازك.",
    runSim: "شغّل المحاكاة", running: "المحاكاة جارية…",
    scenarios: {
      phishing: {
        name: "موجة تصيّد", desc: "رسائل تنتحل بنكك وتدفعك لرابط مزيف",
        steps: [
          "تصل رسالة: «حسابك سيُجمّد اليوم، أكّد بياناتك الآن» مع رابط يشبه موقع البنك.",
          "الدرع يقارن النطاق بقائمة النطاقات الخبيثة وبنطاق بنكك الحقيقي، فيجد اختلافًا بحرف واحد.",
          "يُحجب الرابط على كل أجهزة البيت، وتظهر لك تنبيهًا بلغة بسيطة: هذه ليست رسالة بنكك.",
          "يُقترح عليك فتح تطبيق البنك الرسمي بنفسك للتحقق، لا عبر الرسالة.",
        ],
        verdict: "صُدّ الهجوم: لم تصل إلى الصفحة المزيفة أصلًا.",
      },
      portscan: {
        name: "مسح منافذ", desc: "مهاجم يجرّب أبواب شبكتك بحثًا عن ثغرة",
        steps: [
          "خادم مجهول في بلد آخر يطرق مئات المنافذ على عنوان بيتك خلال ثوانٍ.",
          "الدرع يلاحظ النمط: طرق سريع متتابع لا يشبه تصفحًا طبيعيًا.",
          "تُسقط كل الطلبات بصمت، ويُحظر عنوان المهاجم، فتبدو شبكتك غير موجودة.",
          "يُسجَّل الحدث في السجل مع شرح بسيط، دون إزعاجك بتنبيه عاجل.",
        ],
        verdict: "صُدّ الهجوم: شبكتك لم تُظهر أي باب مفتوح.",
      },
      ransomware: {
        name: "محاولة فدية", desc: "برنامج خبيث يحاول تشفير ملفاتك وطلب مال",
        steps: [
          "مرفق بريدي يبدو فاتورة، لكنه يثبّت برنامجًا يبدأ بتشفير الصور والمستندات.",
          "الدرع يرصد سلوكًا غير طبيعي: آلاف الملفات تُعدّل بسرعة واتصال بخادم غريب.",
          "يُعزل الجهاز فورًا عن بقية الشبكة حتى لا ينتشر التشفير لأجهزتك الأخرى.",
          "تظهر لك خطوات الاسترداد من النسخة الاحتياطية، وتنبيه بعدم دفع أي فدية.",
        ],
        verdict: "احتواء ناجح: جهاز واحد تأثر، وبقية البيت سالم، والنسخة الاحتياطية تنقذك.",
      },
      device: {
        name: "جهاز مشبوه", desc: "كاميرا رخيصة تتصل بخوادم مجهولة ليلًا",
        steps: [
          "كاميرا جديدة تبدأ بإرسال بيانات كثيرة لخوادم في بلد آخر في الثالثة فجرًا.",
          "الدرع يقارن بسلوك الكاميرات الطبيعي فيجد الإرسال أضعاف المعتاد.",
          "تُنقل الكاميرا لشبكة معزولة: تعمل داخل البيت ولا تصل للإنترنت إلا بإذنك.",
          "يصلك سؤال واضح: هل تعرف هذا الجهاز؟ مع خياري السماح أو الحظر الدائم.",
        ],
        verdict: "تم التحييد: الجهاز يعمل محليًا فقط حتى تقرر أنت.",
      },
    },
    scoreTitle: "نقاط حمايتك الشخصية",
    scoreSub: "علّم ما أنجزته فعلًا، وستحصل على نتيجتك وخطوتك التالية. تقدّمك محفوظ على هذا الجهاز.",
    scoreOf: "{done} من {total} منجزة",
    resetScore: "تصفير",
    savedNote: "تُحفظ إجاباتك في متصفح هذا الجهاز فقط.",
    scoreGreat: "حماية قوية. حافظ عليها وراجعها كل بضعة أشهر.",
    scoreMid: "بداية جيدة. أكمل البنود المتبقية، فأضعف حلقة هي ما يهاجمه المحتال.",
    scoreLow: "ابدأ الآن بأول بندين: كلمات مرور فريدة وتحقق بخطوتين؛ هما أكبر قفزة.",
    checklist: [
      { title: "كلمات مرور فريدة لكل حساب", detail: "مدير كلمات مرور يولّدها ويحفظها؛ أنت تحفظ كلمة رئيسية واحدة قوية فقط." },
      { title: "التحقق بخطوتين مفعّل", detail: "في البريد والبنك والحسابات المهمة، بتطبيق مصادقة لا برسائل SMS إن أمكن." },
      { title: "التحديثات التلقائية تعمل", detail: "الهاتف والحاسوب والراوتر والتطبيقات؛ معظم الاختراقات تستغل ثغرات أُصلحت أصلًا." },
      { title: "نسخ احتياطية مجرّبة", detail: "نسخة خارج الجهاز (سحابة أو قرص منفصل) وجرّبت استعادتها مرة على الأقل." },
      { title: "الراوتر مؤمّن", detail: "كلمة مرور إدارة قوية، تشفير WPA3 أو WPA2، وإيقاف WPS والإدارة عن بُعد." },
      { title: "قفل الهاتف والعثور عليه", detail: "قفل ببصمة أو رقم طويل، وتفعيل «العثور على الجهاز» ومسحه عن بُعد." },
      { title: "البريد الإلكتروني محصّن", detail: "بريدك مفتاح استعادة كل حساباتك؛ كلمة فريدة وتحقق بخطوتين ومراجعة قواعد التحويل." },
      { title: "مراجعة كشوف البنك", detail: "نظرة أسبوعية على الحركات، وتنبيهات فورية لأي عملية، وحدّ للمدفوعات عبر الإنترنت." },
    ],
    pwTitle: "فحص قوة كلمة المرور",
    pwSub: "جرّب قوة كلمة مرور تفكر فيها، أو تدرّب على صنع عبارة قوية.",
    pwWarning: "تحذير صريح: الفحص يعمل على جهازك فقط. كلمة المرور لا تُرسل ولا تُحفظ ولا تغادر هذه الصفحة أبدًا. ومع ذلك لا تلصق كلمة مرورك الحقيقية الحالية في أي موقع، حتى هذا؛ جرّب كلمة مشابهة في الطول والتركيب.",
    pwPlaceholder: "اكتب كلمة للتجربة…",
    pwShow: "إظهار", pwHide: "إخفاء", pwClear: "مسح",
    pwStrength: ["ضعيفة جدًا", "ضعيفة", "مقبولة", "قوية", "قوية جدًا"],
    pwBits: "تقدير العشوائية: {n} بت",
    pwCriteria: ["12 حرفًا على الأقل", "حرف كبير", "حرف صغير", "رقم", "رمز خاص", "ليست كلمة شائعة أو نمطًا معروفًا"],
    pwTip: "الأقوى والأسهل تذكّرًا: عبارة من 4–5 كلمات عشوائية مع رقم ورمز، مثل: نهر-قمر-مفتاح-سفر7!",
    pwEmpty: "اكتب كلمة لترى تقييمها فورًا.",
    linkTitle: "فحص رابط مشبوه",
    linkSub: "الصق الرابط قبل أن تضغطه، وسنحلّل بنيته وعلامات الخطر دون زيارته أبدًا.",
    linkPlaceholder: "الصق الرابط هنا… مثال: https://example.com/login",
    linkSenderPh: "من يدّعي أنه أرسله؟ (اختياري) مثال: البنك، DHL، Finanzamt",
    linkCheck: "افحص الرابط", linkChecking: "جارٍ الفحص…",
    linkNeedConsent: "زر الفحص معطّل حتى توافق على إرسال الرابط للتحليل بالذكاء الاصطناعي أعلاه.",
    linkNote: "لا نفتح الرابط ولا نزوره؛ نحلّل شكله ونطاقه فقط. النتيجة تقدير خطر، لا حكم نهائي.",
    linkError: "تعذّر الفحص الآن. لا تضغط الرابط، وحاول مجددًا بعد قليل.",
    linkTooShort: "الصق رابطًا كاملًا أولًا.",
    verdicts: { likely_scam: "غالبًا احتيالي", suspicious: "مشبوه", likely_legit: "يبدو سليمًا", unclear: "غير واضح" },
    riskScore: "درجة الخطر",
    signalsTitle: "علامات الخطر", legitTitle: "ما يبدو سليمًا",
    doNowTitle: "افعل الآن", doNotTitle: "لا تفعل أبدًا", verifyTitle: "تحقق بأمان",
    realHost: "النطاق الحقيقي",
    quantumTitle: "ما «الجدار الكمي» حقًا؟",
    quantumBody: [
      "لا يوجد جدار ناري يعمل بقوة الكم. ما يوجد ثلاث تقنيات حقيقية: التشفير ما بعد الكمي، وتوزيع المفاتيح الكمي، ومولدات العشوائية الكمية. أي شركة تبيعك «جدارًا كميًا» للأفراد اليوم تبيعك دعاية.",
      "الخطر الحقيقي اسمه «اجمع الآن وفكّ لاحقًا»: مهاجمون يخزّنون بيانات مشفرة اليوم على أمل فكها بحواسيب كمية مستقبلًا. لذلك تنتقل الحكومات والبنوك الآن إلى خوارزميات ما بعد الكم التي صمّمها المعهد الأمريكي NIST واعتمدها عام 2024.",
      "في BismarkShield سنستخدم تشفير ما بعد الكم لاتصالات الجهاز الحساسة حين تنضج المكتبات المفتوحة، وسنقول ذلك بصدق كميزة واحدة ضمن منظومة، لا كسحر يحمي من كل شيء. الحماية الحقيقية تبقى: تحديثات، كلمات قوية، تحقق بخطوتين، ونسخ احتياطية.",
    ],
    roadmapTitle: "خارطة الطريق إلى جهاز حقيقي في بيتك",
    roadmap: [
      { title: "الآن: هذا المركز", detail: "أدوات تعمل اليوم في المتصفح: فحص روابط وكلمات مرور ونقاط حماية ومحاكاة تعليمية." },
      { title: "الخطوة 1: جهاز صغير", detail: "حاسوب مصغّر مستعمل بمنفذي شبكة بنحو 100–200 € يوضع بين الراوتر وشبكتك." },
      { title: "الخطوة 2: برمجيات مفتوحة مجرّبة", detail: "OPNsense جدارًا ناريًا، وPi-hole لحجب الإعلانات والنطاقات الخبيثة، وSuricata لكشف التسلل." },
      { title: "الخطوة 3: طبقة الذكاء", detail: "الوكيل يقرأ سجلات الشبكة ويشرحها بلغتك: «هاتف ابنك يتصل بخادم مشبوه، هل أحجبه؟» مع تنبيهات للهاتف." },
      { title: "الخطوة 4: تشفير ما بعد الكم", detail: "حماية الاتصالات الحساسة من فكّ مستقبلي، ومفتوح المصدر وغير ربحي كأخيه BismarkVault." },
    ],
  },
  en: {
    title: "BismarkShield",
    subtitle: "An AI security center for your home and devices, and the prototype of the home firewall we are building together.",
    honestBadge: "Prototype & simulation",
    honestText: "Honestly: a browser cannot be your network firewall. What you see here is an educational simulation dashboard plus real tools that work today (local password check, link check, your security score), and a roadmap to a real device in your home. We will not claim protection we do not have.",
    dashTitle: "Live shield dashboard",
    simLabel: "Simulation — example home network data",
    blockedLabel: "Threats blocked today (simulation)",
    devicesTitle: "Protected devices",
    devicesNote: "Example list to show the idea; the real device will show your actual home devices.",
    feedTitle: "Threat feed",
    pause: "Pause", resume: "Resume",
    protectedLabel: "Protected", watchLabel: "Watching",
    severity: { low: "Low", medium: "Medium", high: "High" },
    justNow: "now", secAgo: "{n}s ago", minAgo: "{n}m ago",
    devices: ["Main router", "Your phone", "Laptop", "Smart TV", "Door camera", "Printer"],
    events: [
      { title: "Phishing domain blocked", detail: "A device tried to reach a site imitating a bank. The shield blocked it before the page opened.", severity: "high" },
      { title: "Port scan turned away", detail: "An outside party tried your network's doors one by one. All stayed shut.", severity: "medium" },
      { title: "Smart TV tracking limited", detail: "The TV sends viewing data to an ad server. The shield limited it without breaking streaming.", severity: "low" },
      { title: "Router login attempts", detail: "Repeated guesses at the router password from outside. The source was temporarily banned.", severity: "high" },
      { title: "Malicious download stopped", detail: "A suspicious file on the laptop tried to contact a control server. Connection cut, file isolated.", severity: "high" },
      { title: "Unknown device quarantined", detail: "A new unknown device joined the network. It sits in an isolated network until you confirm it is yours.", severity: "medium" },
    ],
    simTitle: "Attack simulation",
    simSub: "Pick a scenario and watch step by step how the shield detects and blocks it. All simulation — nothing real happens to your device.",
    runSim: "Run simulation", running: "Simulation running…",
    scenarios: {
      phishing: {
        name: "Phishing wave", desc: "Messages impersonating your bank pushing a fake link",
        steps: [
          "A message arrives: “Your account will be frozen today, confirm your details now” with a link that looks like your bank.",
          "The shield compares the domain with known-bad lists and your bank's real domain, and finds a one-letter difference.",
          "The link is blocked on every device at home, with a plain-language alert: this is not your bank.",
          "You are advised to open the official banking app yourself to check — never via the message.",
        ],
        verdict: "Attack blocked: you never reached the fake page.",
      },
      portscan: {
        name: "Port scan", desc: "An attacker tries your network's doors looking for a way in",
        steps: [
          "An unknown server abroad knocks on hundreds of ports at your home address within seconds.",
          "The shield spots the pattern: rapid, sequential knocking unlike normal browsing.",
          "All requests are silently dropped and the attacker's address banned, so your network looks nonexistent.",
          "The event is logged with a plain explanation, without an urgent alarm.",
        ],
        verdict: "Attack blocked: your network showed no open door.",
      },
      ransomware: {
        name: "Ransomware attempt", desc: "Malware tries to encrypt your files and demand money",
        steps: [
          "An email attachment looks like an invoice but installs a program that starts encrypting photos and documents.",
          "The shield sees abnormal behavior: thousands of files changed rapidly plus contact with a strange server.",
          "The device is isolated from the rest of the network immediately so encryption cannot spread.",
          "You get recovery steps from your backup and a clear warning: do not pay any ransom.",
        ],
        verdict: "Contained: one device affected, the rest of the home safe, your backup saves you.",
      },
      device: {
        name: "Suspicious device", desc: "A cheap camera talks to unknown servers at night",
        steps: [
          "A new camera starts sending lots of data to servers in another country at 3 a.m.",
          "The shield compares with normal camera behavior and finds many times the usual traffic.",
          "The camera moves to an isolated network: it works inside the home, no internet without your permission.",
          "You get a clear question — do you know this device? — with allow or permanently block.",
        ],
        verdict: "Neutralized: the device works locally only until you decide.",
      },
    },
    scoreTitle: "Your personal security score",
    scoreSub: "Tick what you have truly done and get your score and next step. Progress is saved on this device.",
    scoreOf: "{done} of {total} done",
    resetScore: "Reset",
    savedNote: "Your answers are stored only in this device's browser.",
    scoreGreat: "Strong protection. Keep it up and review every few months.",
    scoreMid: "Good start. Finish the rest — attackers go for the weakest link.",
    scoreLow: "Start with the first two: unique passwords and two-factor. They are the biggest jump.",
    checklist: [
      { title: "Unique password for every account", detail: "A password manager generates and stores them; you remember one strong master password." },
      { title: "Two-factor authentication on", detail: "For email, banking, and important accounts — authenticator app rather than SMS where possible." },
      { title: "Automatic updates running", detail: "Phone, computer, router, and apps; most break-ins exploit holes that are already fixed." },
      { title: "Tested backups", detail: "A copy outside the device (cloud or separate drive) and you have restored it at least once." },
      { title: "Router secured", detail: "Strong admin password, WPA3 or WPA2 encryption, WPS and remote management off." },
      { title: "Phone lock & find-my-device", detail: "Biometric or long PIN lock, find-my-device and remote wipe enabled." },
      { title: "Email hardened", detail: "Your inbox is the master key to every account: unique password, two-factor, check forwarding rules." },
      { title: "Bank statements reviewed", detail: "A weekly glance at transactions, instant alerts, and a limit for online payments." },
    ],
    pwTitle: "Password strength checker",
    pwSub: "Test a password you are considering, or practice building a strong passphrase.",
    pwWarning: "Explicit warning: this check runs only on your device. The password is never sent, stored, or leaves this page. Even so, never paste your real current password into any website, including this one — test something similar in length and makeup.",
    pwPlaceholder: "Type a password to test…",
    pwShow: "Show", pwHide: "Hide", pwClear: "Clear",
    pwStrength: ["Very weak", "Weak", "Fair", "Strong", "Very strong"],
    pwBits: "Estimated randomness: {n} bits",
    pwCriteria: ["At least 12 characters", "Uppercase letter", "Lowercase letter", "Digit", "Special symbol", "Not a common word or known pattern"],
    pwTip: "Strongest and easiest to remember: a passphrase of 4–5 random words plus a digit and symbol, e.g. river-moon-key-travel7!",
    pwEmpty: "Type a password to see its rating instantly.",
    linkTitle: "Suspicious link checker",
    linkSub: "Paste the link before you tap it; we analyze its structure and danger signals without ever visiting it.",
    linkPlaceholder: "Paste the link here… e.g. https://example.com/login",
    linkSenderPh: "Who claims to have sent it? (optional) e.g. bank, DHL, tax office",
    linkCheck: "Check link", linkChecking: "Checking…",
    linkNeedConsent: "The check button stays disabled until you consent above to sending the link for AI analysis.",
    linkNote: "We never open or visit the link; we analyze its shape and domain only. The result is a risk estimate, not a final verdict.",
    linkError: "The check failed just now. Do not tap the link; try again in a moment.",
    linkTooShort: "Paste a full link first.",
    verdicts: { likely_scam: "Likely scam", suspicious: "Suspicious", likely_legit: "Looks legitimate", unclear: "Unclear" },
    riskScore: "Risk score",
    signalsTitle: "Danger signals", legitTitle: "What looks legitimate",
    doNowTitle: "Do now", doNotTitle: "Never do", verifyTitle: "Verify safely",
    realHost: "Real domain",
    quantumTitle: "What is the “quantum wall”, really?",
    quantumBody: [
      "There is no firewall powered by quantum magic. There are three real technologies: post-quantum encryption, quantum key distribution, and quantum random-number generators. Any company selling individuals a “quantum firewall” today is selling marketing.",
      "The real threat is called “harvest now, decrypt later”: attackers store encrypted data today hoping future quantum computers will open it. That is why governments and banks are moving now to the post-quantum algorithms NIST standardized in 2024.",
      "In BismarkShield we will use post-quantum encryption for the device's sensitive connections once open libraries mature, and we will say so honestly as one feature in a system, not magic that stops everything. Real protection remains: updates, strong passwords, two-factor, and backups.",
    ],
    roadmapTitle: "Roadmap to a real device in your home",
    roadmap: [
      { title: "Now: this center", detail: "Tools that work today in the browser: link and password checks, security score, educational simulations." },
      { title: "Step 1: a small device", detail: "A used mini-PC with two network ports, about 100–200 €, placed between your router and your network." },
      { title: "Step 2: proven open-source software", detail: "OPNsense as the firewall, Pi-hole to block ads and malicious domains, Suricata for intrusion detection." },
      { title: "Step 3: the AI layer", detail: "The agent reads network logs and explains them in your language: “Your son's phone is contacting a suspicious server — shall I block it?” with phone alerts." },
      { title: "Step 4: post-quantum encryption", detail: "Protecting sensitive connections from future decryption; open-source and non-profit like its sibling BismarkVault." },
    ],
  },
  de: {
    title: "BismarkShield",
    subtitle: "Ein KI-Sicherheitszentrum für Ihr Zuhause und Ihre Geräte – und der Prototyp der Heim-Firewall, die wir gemeinsam bauen.",
    honestBadge: "Prototyp & Simulation",
    honestText: "Ehrlich gesagt: Ein Browser kann keine Netzwerk-Firewall sein. Sie sehen hier ein lehrreiches Simulations-Dashboard plus echte Werkzeuge, die heute funktionieren (lokaler Passwort-Check, Link-Check, Ihr Sicherheitsstand), und einen Fahrplan zu einem echten Gerät bei Ihnen zu Hause. Wir behaupten keinen Schutz, den wir nicht haben.",
    dashTitle: "Live-Schild-Dashboard",
    simLabel: "Simulation – Beispiel-Heimnetz",
    blockedLabel: "Heute abgewehrte Bedrohungen (Simulation)",
    devicesTitle: "Geschützte Geräte",
    devicesNote: "Beispielliste zur Veranschaulichung; das echte Gerät zeigt Ihre tatsächlichen Geräte.",
    feedTitle: "Bedrohungsprotokoll",
    pause: "Pause", resume: "Weiter",
    protectedLabel: "Geschützt", watchLabel: "Beobachtet",
    severity: { low: "Niedrig", medium: "Mittel", high: "Hoch" },
    justNow: "jetzt", secAgo: "vor {n} s", minAgo: "vor {n} Min.",
    devices: ["Haupt-Router", "Ihr Handy", "Laptop", "Smart-TV", "Türkamera", "Drucker"],
    events: [
      { title: "Phishing-Domain blockiert", detail: "Ein Gerät wollte eine Seite erreichen, die eine Bank nachahmt. Der Schild blockierte sie, bevor sie sich öffnete.", severity: "high" },
      { title: "Portscan abgewiesen", detail: "Eine fremde Stelle klopfte die Türen Ihres Netzwerks einzeln ab. Alle blieben zu.", severity: "medium" },
      { title: "Smart-TV-Tracking begrenzt", detail: "Der Fernseher sendet Sehdaten an einen Werbeserver. Der Schild begrenzte das, ohne das Streaming zu stören.", severity: "low" },
      { title: "Anmeldeversuche am Router", detail: "Wiederholte Passwort-Rateversuche von außen. Die Quelle wurde vorübergehend gesperrt.", severity: "high" },
      { title: "Schädlicher Download gestoppt", detail: "Eine verdächtige Datei auf dem Laptop wollte einen Steuerungsserver kontaktieren. Verbindung gekappt, Datei isoliert.", severity: "high" },
      { title: "Unbekanntes Gerät in Quarantäne", detail: "Ein neues, unbekanntes Gerät kam ins Netzwerk. Es bleibt isoliert, bis Sie bestätigen, dass es Ihres ist.", severity: "medium" },
    ],
    simTitle: "Angriffs-Simulation",
    simSub: "Wählen Sie ein Szenario und sehen Sie Schritt für Schritt, wie der Schild den Angriff erkennt und abwehrt. Alles Simulation – Ihrem Gerät geschieht nichts.",
    runSim: "Simulation starten", running: "Simulation läuft…",
    scenarios: {
      phishing: {
        name: "Phishing-Welle", desc: "Nachrichten geben sich als Ihre Bank aus und drängen auf einen falschen Link",
        steps: [
          "Eine Nachricht kommt: „Ihr Konto wird heute gesperrt, bestätigen Sie jetzt Ihre Daten“ – mit einem Link, der wie Ihre Bank aussieht.",
          "Der Schild vergleicht die Domain mit Schadlisten und der echten Domain Ihrer Bank und findet einen Buchstaben Unterschied.",
          "Der Link wird auf allen Geräten zu Hause blockiert, mit klarer Warnung: Das ist nicht Ihre Bank.",
          "Empfehlung: Öffnen Sie die offizielle Banking-App selbst zur Prüfung – nie über die Nachricht.",
        ],
        verdict: "Angriff abgewehrt: Sie erreichten die falsche Seite nie.",
      },
      portscan: {
        name: "Portscan", desc: "Ein Angreifer klopft die Türen Ihres Netzwerks ab",
        steps: [
          "Ein unbekannter Server im Ausland klopft binnen Sekunden an Hunderte Ports Ihrer Heimadresse.",
          "Der Schild erkennt das Muster: schnelles, der Reihe nach – kein normales Surfen.",
          "Alle Anfragen werden still verworfen, die Adresse des Angreifers gesperrt; Ihr Netzwerk wirkt nicht existent.",
          "Das Ereignis wird mit einfacher Erklärung protokolliert, ohne dringenden Alarm.",
        ],
        verdict: "Angriff abgewehrt: Ihr Netzwerk zeigte keine offene Tür.",
      },
      ransomware: {
        name: "Erpressungsversuch", desc: "Schadsoftware will Ihre Dateien verschlüsseln und Geld fordern",
        steps: [
          "Ein E-Mail-Anhang sieht aus wie eine Rechnung, installiert aber ein Programm, das Fotos und Dokumente verschlüsselt.",
          "Der Schild sieht unnormales Verhalten: Tausende Dateien rasch verändert, Kontakt zu einem fremden Server.",
          "Das Gerät wird sofort vom restlichen Netzwerk getrennt, damit sich die Verschlüsselung nicht ausbreitet.",
          "Sie erhalten Schritte zur Wiederherstellung aus dem Backup und eine klare Warnung: Kein Lösegeld zahlen.",
        ],
        verdict: "Eingedämmt: Ein Gerät betroffen, der Rest des Hauses sicher, Ihr Backup rettet Sie.",
      },
      device: {
        name: "Verdächtiges Gerät", desc: "Eine billige Kamera funkt nachts an unbekannte Server",
        steps: [
          "Eine neue Kamera sendet um 3 Uhr nachts viele Daten an Server in einem anderen Land.",
          "Der Schild vergleicht mit normalem Kamera-Verhalten und findet ein Vielfaches des Üblichen.",
          "Die Kamera kommt in ein isoliertes Netz: Sie läuft zu Hause, aber ohne Internet, bis Sie es erlauben.",
          "Sie erhalten eine klare Frage – kennen Sie dieses Gerät? – mit Erlauben oder dauerhaft Blockieren.",
        ],
        verdict: "Neutralisiert: Das Gerät läuft nur lokal, bis Sie entscheiden.",
      },
    },
    scoreTitle: "Ihr persönlicher Sicherheitsstand",
    scoreSub: "Haken Sie ab, was Sie wirklich erledigt haben, und erhalten Sie Ihren Stand und den nächsten Schritt. Fortschritt wird auf diesem Gerät gespeichert.",
    scoreOf: "{done} von {total} erledigt",
    resetScore: "Zurücksetzen",
    savedNote: "Ihre Antworten bleiben nur im Browser dieses Geräts.",
    scoreGreat: "Starker Schutz. Halten Sie ihn und prüfen Sie alle paar Monate.",
    scoreMid: "Guter Anfang. Erledigen Sie den Rest – Angreifer nehmen das schwächste Glied.",
    scoreLow: "Beginnen Sie mit den ersten zwei: einzigartige Passwörter und Zwei-Faktor. Der größte Sprung.",
    checklist: [
      { title: "Einzigartiges Passwort für jedes Konto", detail: "Ein Passwort-Manager erzeugt und speichert sie; Sie merken sich ein starkes Hauptpasswort." },
      { title: "Zwei-Faktor-Authentifizierung an", detail: "Für E-Mail, Bank und wichtige Konten – wenn möglich per Authenticator-App statt SMS." },
      { title: "Automatische Updates laufen", detail: "Handy, Computer, Router und Apps; die meisten Einbrüche nutzen längst behobene Lücken." },
      { title: "Getestete Backups", detail: "Eine Kopie außerhalb des Geräts (Cloud oder separate Platte), mindestens einmal wiederhergestellt." },
      { title: "Router abgesichert", detail: "Starkes Admin-Passwort, WPA3- oder WPA2-Verschlüsselung, WPS und Fernwartung aus." },
      { title: "Handysperre & Ortung", detail: "Biometrie oder lange PIN, Geräteortung und Fernlöschung aktiviert." },
      { title: "E-Mail gehärtet", detail: "Ihr Postfach ist der Hauptschlüssel zu allen Konten: einzigartiges Passwort, Zwei-Faktor, Weiterleitungsregeln prüfen." },
      { title: "Kontoauszüge geprüft", detail: "Wöchentlicher Blick auf Umsätze, sofortige Benachrichtigungen, Limit für Online-Zahlungen." },
    ],
    pwTitle: "Passwortstärke prüfen",
    pwSub: "Testen Sie ein Passwort, das Sie erwägen, oder üben Sie eine starke Passphrase.",
    pwWarning: "Ausdrückliche Warnung: Die Prüfung läuft nur auf Ihrem Gerät. Das Passwort wird nie gesendet, gespeichert oder verlässt diese Seite. Fügen Sie trotzdem nie Ihr echtes aktuelles Passwort auf irgendeiner Website ein, auch nicht hier – testen Sie etwas Ähnliches in Länge und Aufbau.",
    pwPlaceholder: "Passwort zum Testen eingeben…",
    pwShow: "Anzeigen", pwHide: "Verbergen", pwClear: "Löschen",
    pwStrength: ["Sehr schwach", "Schwach", "Okay", "Stark", "Sehr stark"],
    pwBits: "Geschätzte Zufälligkeit: {n} Bit",
    pwCriteria: ["Mindestens 12 Zeichen", "Großbuchstabe", "Kleinbuchstabe", "Ziffer", "Sonderzeichen", "Kein gängiges Wort oder bekanntes Muster"],
    pwTip: "Am stärksten und leicht zu merken: eine Passphrase aus 4–5 zufälligen Wörtern plus Ziffer und Zeichen, z. B. fluss-mond-schluessel-reise7!",
    pwEmpty: "Geben Sie ein Passwort ein, um die Bewertung sofort zu sehen.",
    linkTitle: "Verdächtigen Link prüfen",
    linkSub: "Fügen Sie den Link ein, bevor Sie tippen; wir analysieren Aufbau und Gefahrensignale, ohne ihn je zu besuchen.",
    linkPlaceholder: "Link hier einfügen… z. B. https://example.com/login",
    linkSenderPh: "Wer gibt vor, ihn gesendet zu haben? (optional) z. B. Bank, DHL, Finanzamt",
    linkCheck: "Link prüfen", linkChecking: "Prüfung läuft…",
    linkNeedConsent: "Die Prüftaste bleibt deaktiviert, bis Sie oben der KI-Analyse des Links zustimmen.",
    linkNote: "Wir öffnen oder besuchen den Link nie; wir analysieren nur Form und Domain. Das Ergebnis ist eine Risikoeinschätzung, kein endgültiges Urteil.",
    linkError: "Die Prüfung ist gerade fehlgeschlagen. Tippen Sie den Link nicht an; versuchen Sie es gleich erneut.",
    linkTooShort: "Fügen Sie zuerst einen vollständigen Link ein.",
    verdicts: { likely_scam: "Wahrscheinlich Betrug", suspicious: "Verdächtig", likely_legit: "Wirkt echt", unclear: "Unklar" },
    riskScore: "Risikowert",
    signalsTitle: "Gefahrensignale", legitTitle: "Was echt wirkt",
    doNowTitle: "Jetzt tun", doNotTitle: "Niemals tun", verifyTitle: "Sicher prüfen",
    realHost: "Echte Domain",
    quantumTitle: "Was ist die „Quantenmauer“ wirklich?",
    quantumBody: [
      "Es gibt keine Firewall mit Quantenmagie. Es gibt drei echte Technologien: Post-Quanten-Verschlüsselung, Quanten-Schlüsselverteilung und Quanten-Zufallsgeneratoren. Wer Privatleuten heute eine „Quanten-Firewall“ verkauft, verkauft Marketing.",
      "Die echte Bedrohung heißt „jetzt sammeln, später entschlüsseln“: Angreifer speichern verschlüsselte Daten heute in der Hoffnung, künftige Quantencomputer öffnen sie. Darum wechseln Regierungen und Banken jetzt zu den Post-Quanten-Algorithmen, die NIST 2024 standardisiert hat.",
      "In BismarkShield nutzen wir Post-Quanten-Verschlüsselung für die sensiblen Verbindungen des Geräts, sobald offene Bibliotheken reif sind – ehrlich als ein Baustein im System, nicht als Magie gegen alles. Echter Schutz bleibt: Updates, starke Passwörter, Zwei-Faktor und Backups.",
    ],
    roadmapTitle: "Fahrplan zu einem echten Gerät bei Ihnen zu Hause",
    roadmap: [
      { title: "Jetzt: dieses Zentrum", detail: "Werkzeuge, die heute im Browser laufen: Link- und Passwort-Checks, Sicherheitsstand, lehrreiche Simulationen." },
      { title: "Schritt 1: ein kleines Gerät", detail: "Ein gebrauchter Mini-PC mit zwei Netzwerkanschlüssen, etwa 100–200 €, zwischen Router und Ihrem Netzwerk." },
      { title: "Schritt 2: bewährte Open-Source-Software", detail: "OPNsense als Firewall, Pi-hole gegen Werbung und Schad-Domains, Suricata zur Einbruchserkennung." },
      { title: "Schritt 3: die KI-Schicht", detail: "Der Agent liest Netzwerkprotokolle und erklärt sie in Ihrer Sprache: „Das Handy Ihres Sohnes kontaktiert einen verdächtigen Server – soll ich blockieren?“ mit Handy-Warnungen." },
      { title: "Schritt 4: Post-Quanten-Verschlüsselung", detail: "Sensible Verbindungen vor künftiger Entschlüsselung schützen; Open Source und gemeinnützig wie der Bruder BismarkVault." },
    ],
  },
  es: {
    title: "BismarkShield",
    subtitle: "Un centro de seguridad con IA para su hogar y sus dispositivos, y el prototipo del cortafuegos doméstico que construimos juntos.",
    honestBadge: "Prototipo y simulación",
    honestText: "Con honestidad: un navegador no puede ser el cortafuegos de su red. Esto es un panel de simulación educativo más herramientas reales que funcionan hoy (comprobación local de contraseñas, comprobación de enlaces, su puntuación de seguridad) y una hoja de ruta hacia un dispositivo real en su casa. No afirmaremos una protección que no tenemos.",
    dashTitle: "Panel del escudo en vivo",
    simLabel: "Simulación — datos de una red doméstica de ejemplo",
    blockedLabel: "Amenazas bloqueadas hoy (simulación)",
    devicesTitle: "Dispositivos protegidos",
    devicesNote: "Lista de ejemplo para mostrar la idea; el dispositivo real mostrará sus aparatos de verdad.",
    feedTitle: "Registro de amenazas",
    pause: "Pausar", resume: "Continuar",
    protectedLabel: "Protegido", watchLabel: "En observación",
    severity: { low: "Baja", medium: "Media", high: "Alta" },
    justNow: "ahora", secAgo: "hace {n} s", minAgo: "hace {n} min",
    devices: ["Router principal", "Su teléfono", "Portátil", "TV inteligente", "Cámara de la puerta", "Impresora"],
    events: [
      { title: "Dominio de phishing bloqueado", detail: "Un dispositivo intentó llegar a un sitio que imita a un banco. El escudo lo bloqueó antes de que se abriera.", severity: "high" },
      { title: "Escaneo de puertos rechazado", detail: "Un desconocido probó las puertas de su red una a una. Todas permanecieron cerradas.", severity: "medium" },
      { title: "Rastreo del TV limitado", detail: "El televisor envía datos de visualización a un servidor de anuncios. El escudo lo limitó sin cortar la reproducción.", severity: "low" },
      { title: "Intentos de acceso al router", detail: "Intentos repetidos de adivinar la contraseña del router desde fuera. La fuente fue bloqueada temporalmente.", severity: "high" },
      { title: "Descarga maliciosa detenida", detail: "Un archivo sospechoso en el portátil intentó contactar un servidor de control. Conexión cortada, archivo aislado.", severity: "high" },
      { title: "Dispositivo desconocido en cuarentena", detail: "Un dispositivo nuevo y desconocido entró en la red. Queda aislado hasta que confirme que es suyo.", severity: "medium" },
    ],
    simTitle: "Simulación de ataque",
    simSub: "Elija un escenario y vea paso a paso cómo el escudo lo detecta y lo bloquea. Todo es simulación: nada real ocurre en su dispositivo.",
    runSim: "Iniciar simulación", running: "Simulación en curso…",
    scenarios: {
      phishing: {
        name: "Ola de phishing", desc: "Mensajes que suplantan a su banco y empujan un enlace falso",
        steps: [
          "Llega un mensaje: «Su cuenta se congelará hoy, confirme sus datos ahora», con un enlace parecido a su banco.",
          "El escudo compara el dominio con listas de dominios maliciosos y con el dominio real de su banco, y encuentra una letra de diferencia.",
          "El enlace se bloquea en todos los dispositivos de casa, con un aviso claro: esto no es su banco.",
          "Se le aconseja abrir usted mismo la app oficial del banco para comprobarlo, nunca desde el mensaje.",
        ],
        verdict: "Ataque bloqueado: nunca llegó a la página falsa.",
      },
      portscan: {
        name: "Escaneo de puertos", desc: "Un atacante prueba las puertas de su red buscando una entrada",
        steps: [
          "Un servidor desconocido en otro país llama a cientos de puertos de su dirección en segundos.",
          "El escudo detecta el patrón: llamadas rápidas y seguidas, nada parecido a navegar normal.",
          "Todas las peticiones se descartan en silencio y la dirección del atacante se bloquea; su red parece no existir.",
          "El evento se registra con una explicación sencilla, sin alarma urgente.",
        ],
        verdict: "Ataque bloqueado: su red no mostró ninguna puerta abierta.",
      },
      ransomware: {
        name: "Intento de ransomware", desc: "Un malware intenta cifrar sus archivos y pedir dinero",
        steps: [
          "Un adjunto parece una factura, pero instala un programa que empieza a cifrar fotos y documentos.",
          "El escudo ve un comportamiento anormal: miles de archivos cambiados rápidamente y contacto con un servidor extraño.",
          "El dispositivo se aísla al instante del resto de la red para que el cifrado no se propague.",
          "Recibe los pasos de recuperación desde su copia de seguridad y un aviso claro: no pague ningún rescate.",
        ],
        verdict: "Contenido: un dispositivo afectado, el resto de la casa a salvo, su copia le rescata.",
      },
      device: {
        name: "Dispositivo sospechoso", desc: "Una cámara barata habla con servidores desconocidos de noche",
        steps: [
          "Una cámara nueva empieza a enviar muchos datos a servidores de otro país a las 3 de la madrugada.",
          "El escudo lo compara con el comportamiento normal de una cámara y encuentra muchas veces lo habitual.",
          "La cámara pasa a una red aislada: funciona en casa, sin internet salvo que usted lo permita.",
          "Recibe una pregunta clara —¿conoce este dispositivo?— con permitir o bloquear para siempre.",
        ],
        verdict: "Neutralizado: el dispositivo solo funciona en local hasta que usted decida.",
      },
    },
    scoreTitle: "Su puntuación personal de seguridad",
    scoreSub: "Marque lo que de verdad ha hecho y obtenga su puntuación y el siguiente paso. El progreso se guarda en este dispositivo.",
    scoreOf: "{done} de {total} hechos",
    resetScore: "Reiniciar",
    savedNote: "Sus respuestas se guardan solo en el navegador de este dispositivo.",
    scoreGreat: "Protección fuerte. Manténgala y revísela cada pocos meses.",
    scoreMid: "Buen comienzo. Complete el resto: los atacantes van al eslabón más débil.",
    scoreLow: "Empiece por los dos primeros: contraseñas únicas y doble factor. Son el mayor salto.",
    checklist: [
      { title: "Contraseña única para cada cuenta", detail: "Un gestor de contraseñas las genera y guarda; usted recuerda una contraseña maestra fuerte." },
      { title: "Doble factor activado", detail: "En correo, banco y cuentas importantes, con app de autenticación en vez de SMS si es posible." },
      { title: "Actualizaciones automáticas activas", detail: "Teléfono, ordenador, router y apps; la mayoría de intrusiones explotan fallos ya corregidos." },
      { title: "Copias de seguridad probadas", detail: "Una copia fuera del dispositivo (nube o disco aparte) y restaurada al menos una vez." },
      { title: "Router asegurado", detail: "Contraseña de administración fuerte, cifrado WPA3 o WPA2, WPS y gestión remota apagados." },
      { title: "Bloqueo del teléfono y localización", detail: "Biometría o PIN largo, localización del dispositivo y borrado remoto activados." },
      { title: "Correo reforzado", detail: "Su correo es la llave maestra de todas sus cuentas: contraseña única, doble factor y revisar reglas de reenvío." },
      { title: "Extractos bancarios revisados", detail: "Un vistazo semanal a los movimientos, alertas instantáneas y límite para pagos en línea." },
    ],
    pwTitle: "Comprobador de contraseñas",
    pwSub: "Pruebe una contraseña que esté considerando o practique una frase de paso fuerte.",
    pwWarning: "Advertencia explícita: la comprobación funciona solo en su dispositivo. La contraseña nunca se envía, se guarda ni sale de esta página. Aun así, nunca pegue su contraseña real actual en ningún sitio, tampoco en este: pruebe algo parecido en longitud y composición.",
    pwPlaceholder: "Escriba una contraseña para probar…",
    pwShow: "Mostrar", pwHide: "Ocultar", pwClear: "Borrar",
    pwStrength: ["Muy débil", "Débil", "Aceptable", "Fuerte", "Muy fuerte"],
    pwBits: "Aleatoriedad estimada: {n} bits",
    pwCriteria: ["Al menos 12 caracteres", "Letra mayúscula", "Letra minúscula", "Número", "Símbolo especial", "No es una palabra común ni un patrón conocido"],
    pwTip: "Lo más fuerte y fácil de recordar: una frase de 4–5 palabras aleatorias con un número y un símbolo, p. ej. rio-luna-llave-viaje7!",
    pwEmpty: "Escriba una contraseña para ver su valoración al instante.",
    linkTitle: "Comprobador de enlaces sospechosos",
    linkSub: "Pegue el enlace antes de tocarlo; analizamos su estructura y señales de peligro sin visitarlo jamás.",
    linkPlaceholder: "Pegue el enlace aquí… p. ej. https://example.com/login",
    linkSenderPh: "¿Quién dice haberlo enviado? (opcional) p. ej. banco, DHL, Hacienda",
    linkCheck: "Comprobar enlace", linkChecking: "Comprobando…",
    linkNeedConsent: "El botón permanece desactivado hasta que aceptes arriba enviar el enlace para su análisis con IA.",
    linkNote: "Nunca abrimos ni visitamos el enlace; solo analizamos su forma y dominio. El resultado es una estimación de riesgo, no un veredicto final.",
    linkError: "La comprobación falló ahora mismo. No toque el enlace; inténtelo de nuevo en un momento.",
    linkTooShort: "Pegue primero un enlace completo.",
    verdicts: { likely_scam: "Probable estafa", suspicious: "Sospechoso", likely_legit: "Parece legítimo", unclear: "No está claro" },
    riskScore: "Puntuación de riesgo",
    signalsTitle: "Señales de peligro", legitTitle: "Lo que parece legítimo",
    doNowTitle: "Haga ahora", doNotTitle: "Nunca haga", verifyTitle: "Verifique con seguridad",
    realHost: "Dominio real",
    quantumTitle: "¿Qué es el «muro cuántico» en realidad?",
    quantumBody: [
      "No existe un cortafuegos con magia cuántica. Existen tres tecnologías reales: cifrado poscuántico, distribución cuántica de claves y generadores cuánticos de aleatoriedad. Quien hoy vende a particulares un «cortafuegos cuántico» vende marketing.",
      "La amenaza real se llama «recoger ahora, descifrar después»: los atacantes guardan datos cifrados hoy esperando que futuros ordenadores cuánticos los abran. Por eso gobiernos y bancos se pasan ahora a los algoritmos poscuánticos que NIST estandarizó en 2024.",
      "En BismarkShield usaremos cifrado poscuántico para las conexiones sensibles del dispositivo cuando las bibliotecas abiertas maduren, y lo diremos con honestidad como una pieza del sistema, no como magia contra todo. La protección real sigue siendo: actualizaciones, contraseñas fuertes, doble factor y copias de seguridad.",
    ],
    roadmapTitle: "Hoja de ruta hacia un dispositivo real en su casa",
    roadmap: [
      { title: "Ahora: este centro", detail: "Herramientas que funcionan hoy en el navegador: comprobación de enlaces y contraseñas, puntuación de seguridad, simulaciones educativas." },
      { title: "Paso 1: un dispositivo pequeño", detail: "Un mini-PC usado con dos puertos de red, unos 100–200 €, entre su router y su red." },
      { title: "Paso 2: software libre probado", detail: "OPNsense como cortafuegos, Pi-hole contra anuncios y dominios maliciosos, Suricata para detectar intrusiones." },
      { title: "Paso 3: la capa de IA", detail: "El agente lee los registros de red y los explica en su idioma: «El teléfono de su hijo contacta un servidor sospechoso, ¿lo bloqueo?», con alertas al móvil." },
      { title: "Paso 4: cifrado poscuántico", detail: "Proteger las conexiones sensibles de un descifrado futuro; código abierto y sin ánimo de lucro, como su hermano BismarkVault." },
    ],
  },
  fr: {
    title: "BismarkShield",
    subtitle: "Un centre de sécurité IA pour votre foyer et vos appareils, et le prototype du pare-feu domestique que nous construisons ensemble.",
    honestBadge: "Prototype et simulation",
    honestText: "Honnêtement : un navigateur ne peut pas être le pare-feu de votre réseau. Voici un tableau de bord de simulation pédagogique, des outils réels qui fonctionnent aujourd'hui (vérification locale de mot de passe, vérification de lien, votre score de sécurité) et une feuille de route vers un vrai appareil chez vous. Nous ne prétendrons pas à une protection que nous n'avons pas.",
    dashTitle: "Tableau de bord du bouclier en direct",
    simLabel: "Simulation — données d'un réseau domestique d'exemple",
    blockedLabel: "Menaces bloquées aujourd'hui (simulation)",
    devicesTitle: "Appareils protégés",
    devicesNote: "Liste d'exemple pour illustrer l'idée ; le vrai appareil montrera vos appareils réels.",
    feedTitle: "Journal des menaces",
    pause: "Pause", resume: "Reprendre",
    protectedLabel: "Protégé", watchLabel: "Sous surveillance",
    severity: { low: "Faible", medium: "Moyenne", high: "Élevée" },
    justNow: "maintenant", secAgo: "il y a {n} s", minAgo: "il y a {n} min",
    devices: ["Routeur principal", "Votre téléphone", "Ordinateur portable", "TV connectée", "Caméra de porte", "Imprimante"],
    events: [
      { title: "Domaine de phishing bloqué", detail: "Un appareil a tenté d'atteindre un site imitant une banque. Le bouclier l'a bloqué avant l'ouverture.", severity: "high" },
      { title: "Scan de ports repoussé", detail: "Un inconnu a essayé les portes de votre réseau une à une. Toutes sont restées fermées.", severity: "medium" },
      { title: "Pistage de la TV limité", detail: "Le téléviseur envoie des données de visionnage à un serveur publicitaire. Le bouclier l'a limité sans couper la diffusion.", severity: "low" },
      { title: "Tentatives de connexion au routeur", detail: "Essais répétés de deviner le mot de passe du routeur depuis l'extérieur. La source a été bannie temporairement.", severity: "high" },
      { title: "Téléchargement malveillant arrêté", detail: "Un fichier suspect sur le portable a tenté de contacter un serveur de contrôle. Connexion coupée, fichier isolé.", severity: "high" },
      { title: "Appareil inconnu en quarantaine", detail: "Un nouvel appareil inconnu a rejoint le réseau. Il reste isolé jusqu'à ce que vous confirmiez qu'il est à vous.", severity: "medium" },
    ],
    simTitle: "Simulation d'attaque",
    simSub: "Choisissez un scénario et regardez pas à pas comment le bouclier le détecte et le bloque. Tout est simulation : rien de réel n'arrive à votre appareil.",
    runSim: "Lancer la simulation", running: "Simulation en cours…",
    scenarios: {
      phishing: {
        name: "Vague de phishing", desc: "Des messages se font passer pour votre banque avec un faux lien",
        steps: [
          "Un message arrive : « Votre compte sera gelé aujourd'hui, confirmez vos données maintenant », avec un lien qui ressemble à votre banque.",
          "Le bouclier compare le domaine aux listes de domaines malveillants et au vrai domaine de votre banque, et trouve une lettre de différence.",
          "Le lien est bloqué sur tous les appareils de la maison, avec une alerte claire : ce n'est pas votre banque.",
          "On vous conseille d'ouvrir vous-même l'application officielle de la banque pour vérifier, jamais via le message.",
        ],
        verdict: "Attaque bloquée : vous n'avez jamais atteint la fausse page.",
      },
      portscan: {
        name: "Scan de ports", desc: "Un attaquant essaie les portes de votre réseau",
        steps: [
          "Un serveur inconnu à l'étranger frappe des centaines de ports de votre adresse en quelques secondes.",
          "Le bouclier repère le motif : des frappes rapides et successives, rien d'une navigation normale.",
          "Toutes les requêtes sont abandonnées en silence et l'adresse de l'attaquant bannie ; votre réseau semble inexistant.",
          "L'événement est journalisé avec une explication simple, sans alarme urgente.",
        ],
        verdict: "Attaque bloquée : votre réseau n'a montré aucune porte ouverte.",
      },
      ransomware: {
        name: "Tentative de rançongiciel", desc: "Un logiciel malveillant veut chiffrer vos fichiers et demander de l'argent",
        steps: [
          "Une pièce jointe ressemble à une facture mais installe un programme qui commence à chiffrer photos et documents.",
          "Le bouclier voit un comportement anormal : des milliers de fichiers modifiés rapidement et un contact avec un serveur étrange.",
          "L'appareil est isolé immédiatement du reste du réseau pour empêcher la propagation du chiffrement.",
          "Vous recevez les étapes de récupération depuis votre sauvegarde et un avertissement clair : ne payez aucune rançon.",
        ],
        verdict: "Contenu : un appareil touché, le reste de la maison sauf, votre sauvegarde vous sauve.",
      },
      device: {
        name: "Appareil suspect", desc: "Une caméra bon marché parle à des serveurs inconnus la nuit",
        steps: [
          "Une nouvelle caméra envoie beaucoup de données à des serveurs d'un autre pays à 3 h du matin.",
          "Le bouclier compare au comportement normal d'une caméra et trouve plusieurs fois le trafic habituel.",
          "La caméra passe sur un réseau isolé : elle fonctionne à la maison, sans internet sauf si vous l'autorisez.",
          "Vous recevez une question claire — connaissez-vous cet appareil ? — avec autoriser ou bloquer définitivement.",
        ],
        verdict: "Neutralisé : l'appareil ne fonctionne qu'en local jusqu'à votre décision.",
      },
    },
    scoreTitle: "Votre score personnel de sécurité",
    scoreSub: "Cochez ce que vous avez vraiment fait et obtenez votre score et la prochaine étape. La progression est enregistrée sur cet appareil.",
    scoreOf: "{done} sur {total} faits",
    resetScore: "Réinitialiser",
    savedNote: "Vos réponses restent uniquement dans le navigateur de cet appareil.",
    scoreGreat: "Protection forte. Gardez-la et revoyez-la tous les quelques mois.",
    scoreMid: "Bon début. Terminez le reste : les attaquants visent le maillon le plus faible.",
    scoreLow: "Commencez par les deux premiers : mots de passe uniques et double facteur. C'est le plus grand saut.",
    checklist: [
      { title: "Mot de passe unique pour chaque compte", detail: "Un gestionnaire de mots de passe les génère et les stocke ; vous retenez un mot de passe maître fort." },
      { title: "Double authentification activée", detail: "Pour l'e-mail, la banque et les comptes importants, par application d'authentification plutôt que SMS si possible." },
      { title: "Mises à jour automatiques actives", detail: "Téléphone, ordinateur, routeur et applications ; la plupart des intrusions exploitent des failles déjà corrigées." },
      { title: "Sauvegardes testées", detail: "Une copie hors de l'appareil (cloud ou disque séparé), restaurée au moins une fois." },
      { title: "Routeur sécurisé", detail: "Mot de passe d'administration fort, chiffrement WPA3 ou WPA2, WPS et gestion à distance désactivés." },
      { title: "Verrouillage du téléphone et localisation", detail: "Biométrie ou code long, localisation de l'appareil et effacement à distance activés." },
      { title: "E-mail renforcé", detail: "Votre boîte mail est la clé maîtresse de tous vos comptes : mot de passe unique, double facteur, vérifier les règles de transfert." },
      { title: "Relevés bancaires vérifiés", detail: "Un coup d'œil hebdomadaire aux opérations, alertes instantanées et limite pour les paiements en ligne." },
    ],
    pwTitle: "Vérificateur de mot de passe",
    pwSub: "Testez un mot de passe que vous envisagez, ou entraînez-vous à créer une phrase de passe forte.",
    pwWarning: "Avertissement explicite : la vérification fonctionne uniquement sur votre appareil. Le mot de passe n'est jamais envoyé, stocké ni ne quitte cette page. Malgré tout, ne collez jamais votre vrai mot de passe actuel sur aucun site, y compris celui-ci : testez quelque chose de semblable en longueur et en composition.",
    pwPlaceholder: "Tapez un mot de passe à tester…",
    pwShow: "Afficher", pwHide: "Masquer", pwClear: "Effacer",
    pwStrength: ["Très faible", "Faible", "Correct", "Fort", "Très fort"],
    pwBits: "Aléatoire estimé : {n} bits",
    pwCriteria: ["Au moins 12 caractères", "Lettre majuscule", "Lettre minuscule", "Chiffre", "Symbole spécial", "Pas un mot courant ni un motif connu"],
    pwTip: "Le plus fort et le plus facile à retenir : une phrase de 4–5 mots aléatoires avec un chiffre et un symbole, p. ex. riviere-lune-cle-voyage7 !",
    pwEmpty: "Tapez un mot de passe pour voir son évaluation instantanément.",
    linkTitle: "Vérificateur de lien suspect",
    linkSub: "Collez le lien avant de le toucher ; nous analysons sa structure et ses signaux de danger sans jamais le visiter.",
    linkPlaceholder: "Collez le lien ici… p. ex. https://example.com/login",
    linkSenderPh: "Qui prétend l'avoir envoyé ? (optionnel) p. ex. banque, DHL, impôts",
    linkCheck: "Vérifier le lien", linkChecking: "Vérification…",
    linkNeedConsent: "Le bouton reste désactivé jusqu’à votre consentement ci-dessus à l’analyse du lien par IA.",
    linkNote: "Nous n'ouvrons ni ne visitons jamais le lien ; nous analysons seulement sa forme et son domaine. Le résultat est une estimation du risque, pas un verdict final.",
    linkError: "La vérification vient d'échouer. Ne touchez pas au lien ; réessayez dans un instant.",
    linkTooShort: "Collez d'abord un lien complet.",
    verdicts: { likely_scam: "Probablement une arnaque", suspicious: "Suspect", likely_legit: "Semble légitime", unclear: "Incertain" },
    riskScore: "Score de risque",
    signalsTitle: "Signaux de danger", legitTitle: "Ce qui semble légitime",
    doNowTitle: "À faire maintenant", doNotTitle: "À ne jamais faire", verifyTitle: "Vérifier en sécurité",
    realHost: "Domaine réel",
    quantumTitle: "Qu'est-ce que le « mur quantique », vraiment ?",
    quantumBody: [
      "Il n'existe pas de pare-feu à magie quantique. Il existe trois vraies technologies : le chiffrement post-quantique, la distribution quantique de clés et les générateurs quantiques d'aléatoire. Qui vend aujourd'hui un « pare-feu quantique » aux particuliers vend du marketing.",
      "La vraie menace s'appelle « collecter maintenant, déchiffrer plus tard » : des attaquants stockent des données chiffrées aujourd'hui en espérant que de futurs ordinateurs quantiques les ouvriront. C'est pourquoi gouvernements et banques passent maintenant aux algorithmes post-quantiques normalisés par le NIST en 2024.",
      "Dans BismarkShield, nous utiliserons le chiffrement post-quantique pour les connexions sensibles de l'appareil quand les bibliothèques ouvertes seront mûres, et nous le dirons honnêtement comme une pièce du système, pas comme une magie contre tout. La vraie protection reste : mises à jour, mots de passe forts, double facteur et sauvegardes.",
    ],
    roadmapTitle: "Feuille de route vers un vrai appareil chez vous",
    roadmap: [
      { title: "Maintenant : ce centre", detail: "Des outils qui fonctionnent aujourd'hui dans le navigateur : vérification de liens et de mots de passe, score de sécurité, simulations pédagogiques." },
      { title: "Étape 1 : un petit appareil", detail: "Un mini-PC d'occasion à deux ports réseau, environ 100–200 €, entre votre routeur et votre réseau." },
      { title: "Étape 2 : logiciel libre éprouvé", detail: "OPNsense comme pare-feu, Pi-hole contre les publicités et domaines malveillants, Suricata pour détecter les intrusions." },
      { title: "Étape 3 : la couche IA", detail: "L'agent lit les journaux réseau et les explique dans votre langue : « Le téléphone de votre fils contacte un serveur suspect, je bloque ? », avec alertes sur le téléphone." },
      { title: "Étape 4 : chiffrement post-quantique", detail: "Protéger les connexions sensibles d'un déchiffrement futur ; open source et à but non lucratif, comme son frère BismarkVault." },
    ],
  },
  tr: {
    title: "BismarkShield",
    subtitle: "Eviniz ve cihazlarınız için yapay zekâ güvenlik merkezi ve birlikte inşa ettiğimiz ev güvenlik duvarının prototipi.",
    honestBadge: "Prototip ve simülasyon",
    honestText: "Dürüst olalım: bir tarayıcı ağınızın güvenlik duvarı olamaz. Burada eğitici bir simülasyon paneli, bugün çalışan gerçek araçlar (yerel parola kontrolü, bağlantı kontrolü, güvenlik puanınız) ve evinize gerçek bir cihaza giden yol haritası var. Sahip olmadığımız bir korumayı iddia etmeyeceğiz.",
    dashTitle: "Canlı kalkan paneli",
    simLabel: "Simülasyon — örnek ev ağı verisi",
    blockedLabel: "Bugün engellenen tehditler (simülasyon)",
    devicesTitle: "Korunan cihazlar",
    devicesNote: "Fikri göstermek için örnek liste; gerçek cihaz evinizdeki asıl cihazları gösterecek.",
    feedTitle: "Tehdit günlüğü",
    pause: "Duraklat", resume: "Devam et",
    protectedLabel: "Korunuyor", watchLabel: "İzleniyor",
    severity: { low: "Düşük", medium: "Orta", high: "Yüksek" },
    justNow: "şimdi", secAgo: "{n} sn önce", minAgo: "{n} dk önce",
    devices: ["Ana yönlendirici", "Telefonunuz", "Dizüstü bilgisayar", "Akıllı TV", "Kapı kamerası", "Yazıcı"],
    events: [
      { title: "Oltalama alanı engellendi", detail: "Bir cihaz bankayı taklit eden bir siteye ulaşmaya çalıştı. Kalkan sayfa açılmadan engelledi.", severity: "high" },
      { title: "Port taraması geri çevrildi", detail: "Dışarıdan biri ağınızın kapılarını tek tek denedi. Hepsi kapalı kaldı.", severity: "medium" },
      { title: "Akıllı TV takibi sınırlandırıldı", detail: "Televizyon izleme verilerini bir reklam sunucusuna gönderiyor. Kalkan yayını kesmeden sınırlandırdı.", severity: "low" },
      { title: "Yönlendiriciye giriş denemeleri", detail: "Dışarıdan yönlendirici parolasını tahmin etme denemeleri tekrarlandı. Kaynak geçici olarak yasaklandı.", severity: "high" },
      { title: "Zararlı indirme durduruldu", detail: "Dizüstü bilgisayardaki şüpheli bir dosya kontrol sunucusuna bağlanmaya çalıştı. Bağlantı kesildi, dosya yalıtıldı.", severity: "high" },
      { title: "Bilinmeyen cihaz karantinada", detail: "Yeni ve bilinmeyen bir cihaz ağa katıldı. Sizin olduğunu onaylayana kadar yalıtılmış ağda kalıyor.", severity: "medium" },
    ],
    simTitle: "Saldırı simülasyonu",
    simSub: "Bir senaryo seçin ve kalkanın saldırıyı adım adım nasıl tespit edip engellediğini izleyin. Hepsi simülasyon; cihazınıza gerçek bir şey olmaz.",
    runSim: "Simülasyonu başlat", running: "Simülasyon çalışıyor…",
    scenarios: {
      phishing: {
        name: "Oltalama dalgası", desc: "Bankanız gibi davranan mesajlar sahte bağlantıya iter",
        steps: [
          "Bir mesaj gelir: «Hesabınız bugün dondurulacak, bilgilerinizi şimdi onaylayın» ve bankanıza benzeyen bir bağlantı.",
          "Kalkan alanı zararlı listelerle ve bankanızın gerçek alanıyla karşılaştırır, bir harf farkı bulur.",
          "Bağlantı evdeki tüm cihazlarda engellenir, net bir uyarıyla: bu bankanız değil.",
          "Kontrol için resmi banka uygulamasını kendiniz açmanız önerilir, asla mesaj üzerinden değil.",
        ],
        verdict: "Saldırı engellendi: sahte sayfaya hiç ulaşmadınız.",
      },
      portscan: {
        name: "Port taraması", desc: "Saldırgan ağınızın kapılarını giriş aramak için dener",
        steps: [
          "Yurt dışındaki bilinmeyen bir sunucu saniyeler içinde ev adresinizin yüzlerce portunu çalar.",
          "Kalkan örüntüyü fark eder: hızlı, ardışık çalmalar normal gezinmeye benzemez.",
          "Tüm istekler sessizce düşürülür, saldırganın adresi yasaklanır; ağınız yokmuş gibi görünür.",
          "Olay basit bir açıklamayla günlüğe yazılır, acil alarm olmadan.",
        ],
        verdict: "Saldırı engellendi: ağınız açık kapı göstermedi.",
      },
      ransomware: {
        name: "Fidye yazılımı denemesi", desc: "Zararlı yazılım dosyalarınızı şifreleyip para ister",
        steps: [
          "Bir e-posta eki fatura gibi görünür ama fotoğraf ve belgeleri şifrelemeye başlayan bir program kurar.",
          "Kalkan anormal davranış görür: binlerce dosya hızla değişiyor ve yabancı bir sunucuyla temas var.",
          "Cihaz şifrelemenin yayılmasını önlemek için ağın geri kalanından hemen yalıtılır.",
          "Yedeğinizden kurtarma adımlarını ve net bir uyarıyı alırsınız: fidye ödemeyin.",
        ],
        verdict: "İçerildi: bir cihaz etkilendi, evin geri kalanı güvende, yedeğiniz sizi kurtarır.",
      },
      device: {
        name: "Şüpheli cihaz", desc: "Ucuz bir kamera gece bilinmeyen sunucularla konuşur",
        steps: [
          "Yeni bir kamera sabah 3'te başka bir ülkedeki sunuculara çok veri göndermeye başlar.",
          "Kalkan normal kamera davranışıyla karşılaştırır ve olağanın kat kat fazlasını bulur.",
          "Kamera yalıtılmış ağa taşınır: evde çalışır, siz izin vermeden internete çıkamaz.",
          "Net bir soru alırsınız — bu cihazı tanıyor musunuz? — izin ver veya kalıcı engelle seçenekleriyle.",
        ],
        verdict: "Etkisizleştirildi: siz karar verene kadar cihaz yalnızca yerel çalışır.",
      },
    },
    scoreTitle: "Kişisel güvenlik puanınız",
    scoreSub: "Gerçekten yaptıklarınızı işaretleyin, puanınızı ve sonraki adımı alın. İlerleme bu cihazda saklanır.",
    scoreOf: "{total} içinden {done} tamam",
    resetScore: "Sıfırla",
    savedNote: "Yanıtlarınız yalnızca bu cihazın tarayıcısında saklanır.",
    scoreGreat: "Güçlü koruma. Sürdürün ve birkaç ayda bir gözden geçirin.",
    scoreMid: "İyi başlangıç. Geri kalanını tamamlayın; saldırganlar en zayıf halkaya gider.",
    scoreLow: "İlk ikisiyle başlayın: benzersiz parolalar ve iki faktör. En büyük sıçrama onlar.",
    checklist: [
      { title: "Her hesap için benzersiz parola", detail: "Parola yöneticisi üretir ve saklar; siz tek güçlü ana parolayı hatırlarsınız." },
      { title: "İki faktörlü kimlik doğrulama açık", detail: "E-posta, banka ve önemli hesaplarda, mümkünse SMS yerine doğrulama uygulamasıyla." },
      { title: "Otomatik güncellemeler çalışıyor", detail: "Telefon, bilgisayar, yönlendirici ve uygulamalar; çoğu sızma çoktan kapatılmış açıkları kullanır." },
      { title: "Test edilmiş yedekler", detail: "Cihaz dışında bir kopya (bulut veya ayrı disk) ve en az bir kez geri yüklenmiş." },
      { title: "Yönlendirici güvenceye alınmış", detail: "Güçlü yönetici parolası, WPA3 veya WPA2 şifreleme, WPS ve uzaktan yönetim kapalı." },
      { title: "Telefon kilidi ve cihazı bulma", detail: "Biyometri veya uzun PIN, cihazı bulma ve uzaktan silme etkin." },
      { title: "E-posta güçlendirilmiş", detail: "Posta kutunuz tüm hesaplarınızın ana anahtarıdır: benzersiz parola, iki faktör, yönlendirme kurallarını kontrol edin." },
      { title: "Banka ekstreleri gözden geçiriliyor", detail: "Haftada bir işlemlere bakış, anlık uyarılar ve çevrimiçi ödemeler için limit." },
    ],
    pwTitle: "Parola gücü kontrolü",
    pwSub: "Düşündüğünüz bir parolayı test edin veya güçlü bir parola cümlesi oluşturmayı deneyin.",
    pwWarning: "Açık uyarı: kontrol yalnızca cihazınızda çalışır. Parola asla gönderilmez, saklanmaz ve bu sayfadan çıkmaz. Yine de gerçek güncel parolanızı hiçbir siteye, buraya bile yapıştırmayın; uzunluk ve yapı bakımından benzer bir şey test edin.",
    pwPlaceholder: "Test etmek için parola yazın…",
    pwShow: "Göster", pwHide: "Gizle", pwClear: "Temizle",
    pwStrength: ["Çok zayıf", "Zayıf", "İdare eder", "Güçlü", "Çok güçlü"],
    pwBits: "Tahmini rastgelelik: {n} bit",
    pwCriteria: ["En az 12 karakter", "Büyük harf", "Küçük harf", "Rakam", "Özel simge", "Yaygın bir kelime veya bilinen örüntü değil"],
    pwTip: "En güçlü ve hatırlaması en kolay: 4–5 rastgele kelimeden oluşan bir cümle, artı rakam ve simge, örn. nehir-ay-anahtar-seyahat7!",
    pwEmpty: "Değerlendirmeyi anında görmek için parola yazın.",
    linkTitle: "Şüpheli bağlantı kontrolü",
    linkSub: "Dokunmadan önce bağlantıyı yapıştırın; yapısını ve tehlike sinyallerini hiç ziyaret etmeden analiz ederiz.",
    linkPlaceholder: "Bağlantıyı buraya yapıştırın… örn. https://example.com/login",
    linkSenderPh: "Kim gönderdiğini iddia ediyor? (isteğe bağlı) örn. banka, DHL, vergi dairesi",
    linkCheck: "Bağlantıyı kontrol et", linkChecking: "Kontrol ediliyor…",
    linkNeedConsent: "Kontrol düğmesi, yukarıda bağlantının yapay zekâ ile analizine onay verene kadar devre dışıdır.",
    linkNote: "Bağlantıyı asla açmayız veya ziyaret etmeyiz; yalnızca biçimini ve alanını analiz ederiz. Sonuç bir risk tahminidir, nihai hüküm değil.",
    linkError: "Kontrol şu an başarısız oldu. Bağlantıya dokunmayın; birazdan tekrar deneyin.",
    linkTooShort: "Önce tam bir bağlantı yapıştırın.",
    verdicts: { likely_scam: "Muhtemelen dolandırıcılık", suspicious: "Şüpheli", likely_legit: "Meşru görünüyor", unclear: "Belirsiz" },
    riskScore: "Risk puanı",
    signalsTitle: "Tehlike sinyalleri", legitTitle: "Meşru görünenler",
    doNowTitle: "Şimdi yapın", doNotTitle: "Asla yapmayın", verifyTitle: "Güvenle doğrulayın",
    realHost: "Gerçek alan",
    quantumTitle: "«Kuantum duvarı» gerçekte nedir?",
    quantumBody: [
      "Kuantum büyüsüyle çalışan bir güvenlik duvarı yok. Üç gerçek teknoloji var: kuantum sonrası şifreleme, kuantum anahtar dağıtımı ve kuantum rastgele sayı üreteçleri. Bugün bireylere «kuantum güvenlik duvarı» satan, pazarlama satıyordur.",
      "Gerçek tehdit «şimdi topla, sonra çöz» diye anılır: saldırganlar şifreli verileri bugün saklar, gelecekteki kuantum bilgisayarların açacağını umar. Bu yüzden hükümetler ve bankalar şimdi NIST'in 2024'te standartlaştırdığı kuantum sonrası algoritmalara geçiyor.",
      "BismarkShield'da, açık kütüphaneler olgunlaştığında cihazın hassas bağlantıları için kuantum sonrası şifreleme kullanacağız ve bunu dürüstçe sistemin bir parçası olarak söyleyeceğiz, her şeye karşı büyü olarak değil. Gerçek koruma hâlâ şunlar: güncellemeler, güçlü parolalar, iki faktör ve yedekler.",
    ],
    roadmapTitle: "Evinize gerçek bir cihaza giden yol haritası",
    roadmap: [
      { title: "Şimdi: bu merkez", detail: "Bugün tarayıcıda çalışan araçlar: bağlantı ve parola kontrolleri, güvenlik puanı, eğitici simülasyonlar." },
      { title: "Adım 1: küçük bir cihaz", detail: "İki ağ bağlantılı kullanılmış bir mini-PC, yaklaşık 100–200 €, yönlendiricinizle ağınız arasında." },
      { title: "Adım 2: kanıtlanmış açık kaynak yazılım", detail: "Güvenlik duvarı olarak OPNsense, reklam ve zararlı alanlara karşı Pi-hole, sızma tespiti için Suricata." },
      { title: "Adım 3: yapay zekâ katmanı", detail: "Ajan ağ günlüklerini okur ve dilinizde açıklar: «Oğlunuzun telefonu şüpheli bir sunucuya bağlanıyor, engelleyeyim mi?» telefon uyarılarıyla." },
      { title: "Adım 4: kuantum sonrası şifreleme", detail: "Hassas bağlantıları gelecekteki çözülmeden korumak; kardeşi BismarkVault gibi açık kaynak ve kâr amacı gütmeyen." },
    ],
  },
};

const DEVICE_ICONS = [Router, Smartphone, Laptop, Tv, Camera, Printer];
const SCENARIO_ICONS: Record<ScenarioId, typeof Mail> = {
  phishing: Mail, portscan: Radar, ransomware: Bug, device: Camera,
};
const SEV_STYLE: Record<Severity, string> = {
  low: "text-[var(--ok)] border-[var(--ok)]",
  medium: "text-[var(--warn)] border-[var(--warn)]",
  high: "text-[var(--danger)] border-[var(--danger)]",
};

interface FeedItem { id: number; tpl: number; at: number }

function fmt(template: string, vars: Record<string, number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ""));
}

const COMMON = [
  "password", "passwort", "123456", "12345678", "123456789", "qwerty", "qwertz",
  "letmein", "admin", "welcome", "iloveyou", "football", "monkey", "dragon",
  "sunshine", "princess", "superman", "hallo", "schatz", "liebe", "fussball",
  "contrasena", "motdepasse", "sifre", "12345", "111111", "abc123", "password1",
  "bismark", "vault", "shield",
];

function assessPassword(pw: string): { bits: number; score: number; criteria: boolean[] } {
  const hasUpper = /[A-ZÄÖÜÀ-Þ]/.test(pw);
  const hasLower = /[a-zäöüà-ÿ]/.test(pw);
  const hasDigit = /\d/.test(pw);
  const hasSymbol = /[^A-Za-zÄÖÜäöüÀ-ÿ0-9\s]/.test(pw);
  const lower = pw.toLowerCase();
  const common = COMMON.some((c) => lower.includes(c)) ||
    /(.)\1{3,}/.test(pw) ||
    /(0123|1234|2345|3456|4567|5678|6789|abcd|qwer|asdf|yxcv)/i.test(pw) ||
    /^(19|20)\d{2}/.test(pw);
  let pool = 0;
  if (hasLower) pool += 26;
  if (hasUpper) pool += 26;
  if (hasDigit) pool += 10;
  if (hasSymbol) pool += 33;
  if (/\s/.test(pw)) pool += 1;
  let bits = pool > 0 ? Math.round(pw.length * Math.log2(pool)) : 0;
  if (common) bits = Math.min(bits, 28);
  if (/(.)\1{2,}/.test(pw)) bits = Math.max(0, bits - 8);
  const score = bits < 30 ? 0 : bits < 45 ? 1 : bits < 65 ? 2 : bits < 90 ? 3 : 4;
  return {
    bits,
    score,
    criteria: [pw.length >= 12, hasUpper, hasLower, hasDigit, hasSymbol, !common && pw.length > 0],
  };
}

export function Shield({ lang }: { lang: ShieldLang }) {
  const aiConsent = useAiConsent();
  const t = S[lang];
  const dir = lang === "ar" ? "rtl" : "ltr";

  // --- Simulated live dashboard (clearly labeled) ---
  const [paused, setPaused] = useState(false);
  const [blocked, setBlocked] = useState(37);
  const [feed, setFeed] = useState<FeedItem[]>([
    { id: 3, tpl: 2, at: Date.now() - 4 * 60000 },
    { id: 2, tpl: 1, at: Date.now() - 11 * 60000 },
    { id: 1, tpl: 0, at: Date.now() - 26 * 60000 },
  ]);
  const seqRef = useRef(3);
  const [, setTick] = useState(0);
  useEffect(() => {
    const clock = window.setInterval(() => setTick((n) => n + 1), 15000);
    return () => window.clearInterval(clock);
  }, []);
  useEffect(() => {
    if (paused) return;
    const iv = window.setInterval(() => {
      seqRef.current += 1;
      const id = seqRef.current;
      setFeed((prev) => [{ id, tpl: id % 6, at: Date.now() }, ...prev].slice(0, 8));
      setBlocked((b) => b + 1 + (id % 3));
    }, 9000);
    return () => window.clearInterval(iv);
  }, [paused]);

  function ago(at: number): string {
    const sec = Math.max(0, Math.floor((Date.now() - at) / 1000));
    if (sec < 20) return t.justNow;
    if (sec < 60) return fmt(t.secAgo, { n: sec });
    return fmt(t.minAgo, { n: Math.floor(sec / 60) });
  }

  // --- Attack simulation ---
  const [scenario, setScenario] = useState<ScenarioId>("phishing");
  const [simStep, setSimStep] = useState(0); // 0 idle, 1..steps, steps+1 verdict
  const simTimer = useRef<number | null>(null);
  function runSimulation(id: ScenarioId) {
    setScenario(id);
    if (simTimer.current) window.clearInterval(simTimer.current);
    setSimStep(1);
    const total = S[lang].scenarios[id].steps.length + 1;
    let step = 1;
    simTimer.current = window.setInterval(() => {
      step += 1;
      setSimStep(step);
      if (step >= total && simTimer.current) window.clearInterval(simTimer.current);
    }, 1400);
  }
  useEffect(() => () => { if (simTimer.current) window.clearInterval(simTimer.current); }, []);
  const sc = t.scenarios[scenario];
  const simRunning = simStep > 0 && simStep <= sc.steps.length;

  // --- Security score checklist (saved on this device) ---
  const [checks, setChecks] = useState<boolean[]>(() => {
    try {
      const raw = window.localStorage.getItem("bv-shield-checks");
      const parsed: unknown = raw ? JSON.parse(raw) : null;
      if (Array.isArray(parsed)) return Array.from({ length: 8 }, (_, i) => parsed[i] === true);
    } catch { /* private mode */ }
    return Array.from({ length: 8 }, () => false);
  });
  useEffect(() => {
    try { window.localStorage.setItem("bv-shield-checks", JSON.stringify(checks)); } catch { /* ignore */ }
  }, [checks]);
  const doneCount = checks.filter(Boolean).length;
  const scorePct = Math.round((doneCount / 8) * 100);

  // --- Password checker (local only, never sent or stored) ---
  const [pw, setPw] = useState("");
  const [pwVisible, setPwVisible] = useState(false);
  const pwResult = useMemo(() => assessPassword(pw), [pw]);

  // --- Link checker (server assesses structure; never visits the URL) ---
  const [linkUrl, setLinkUrl] = useState("");
  const [linkSender, setLinkSender] = useState("");
  const [linkResult, setLinkResult] = useState<LinkResult | null>(null);
  const [linkError, setLinkError] = useState("");
  const linkMut = useMutation({
    mutationFn: () => api.checkLink({ url: linkUrl.trim(), claimedSender: linkSender.trim(), language: lang, aiConsent: hasAiConsent() }),
    onSuccess: (data) => { setLinkResult(data); setLinkError(""); },
    onError: () => { setLinkResult(null); setLinkError(t.linkError); },
  });
  function submitLink() {
    if (linkUrl.trim().length < 4) { setLinkError(t.linkTooShort); return; }
    setLinkError("");
    linkMut.mutate();
  }

  const verdictStyle: Record<LinkResult["verdict"], string> = {
    likely_scam: "border-[var(--danger)] text-[var(--danger)]",
    suspicious: "border-[var(--warn)] text-[var(--warn)]",
    likely_legit: "border-[var(--ok)] text-[var(--ok)]",
    unclear: "border-[var(--border)] text-[var(--dim)]",
  };

  return (
    <div dir={dir} className="bv-shield-page py-6">
      {/* Header */}
      <section className="bv-hero bv-shield-hero text-center">
        <p className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent)] px-3 py-1 text-xs font-semibold text-[var(--accent)]">
          <ShieldIcon size={14} aria-hidden /> {t.honestBadge}
        </p>
        <h2 className="font-display mt-3 text-3xl font-bold leading-snug sm:text-4xl">{t.title}</h2>
        <p className="mx-auto mt-2 max-w-2xl text-base leading-relaxed text-[var(--dim)]">{t.subtitle}</p>
        <p className="mx-auto mt-4 max-w-2xl rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-start text-sm leading-relaxed text-[var(--dim)]">
          {t.honestText}
        </p>
      </section>

      {/* Breach Detection Center: phones, banks, government agencies */}
      <BreachCenter lang={lang} />

      {/* Advanced Defense Lab: attack surface, identity, cost, threat weather, zero-trust */}
      <ShieldAdvanced lang={lang} />

      {/* Simulated live dashboard */}
      <section aria-label={t.dashTitle} className="mt-8 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-lg font-bold">
            <Activity size={20} className="text-[var(--accent)]" aria-hidden /> {t.dashTitle}
          </h3>
          <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--accent)]">{t.simLabel}</span>
        </div>
        <ModuleNote id="shieldLive" lang={lang} />

        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl bg-[var(--surface2)] p-4 text-center">
            <ShieldCheck size={28} className="mx-auto text-[var(--accent)]" aria-hidden />
            <p className="mt-1 text-3xl font-bold" dir="ltr">{blocked}</p>
            <p className="text-xs text-[var(--dim)]">{t.blockedLabel}</p>
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-pressed={paused}
              className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] px-3 py-1.5 text-xs font-semibold text-[var(--dim)]"
            >
              {paused ? <Play size={13} aria-hidden /> : <Pause size={13} aria-hidden />}
              {paused ? t.resume : t.pause}
            </button>
          </div>

          <div className="rounded-2xl bg-[var(--surface2)] p-4 sm:col-span-2">
            <h4 className="flex items-center gap-2 text-sm font-bold">
              <Wifi size={16} className="text-[var(--accent)]" aria-hidden /> {t.devicesTitle}
            </h4>
            <ul className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-3">
              {t.devices.map((name, i) => {
                const Icon = DEVICE_ICONS[i] ?? Wifi;
                const watching = i === 3 || i === 4;
                return (
                  <li key={name} className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2">
                    <Icon size={18} className="shrink-0 text-[var(--accent)]" aria-hidden />
                    <span className="min-w-0">
                      <span className="block truncate text-xs font-semibold">{name}</span>
                      <span className={`block text-[11px] ${watching ? "text-[var(--warn)]" : "text-[var(--ok)]"}`}>
                        {watching ? t.watchLabel : t.protectedLabel}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>
            <p className="mt-2 text-[11px] text-[var(--dim)]">{t.devicesNote}</p>
          </div>
        </div>

        <h4 className="mt-5 text-sm font-bold">{t.feedTitle}</h4>
        <ul className="mt-2 space-y-2">
          {feed.map((item) => {
            const ev = t.events[item.tpl % t.events.length] ?? { title: "", detail: "", severity: "low" as Severity };
            return (
              <li key={item.id} className="flex items-start gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface2)] p-3">
                <Ban size={18} className="mt-0.5 shrink-0 text-[var(--accent)]" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{ev.title}</p>
                  <p className="mt-0.5 text-sm leading-relaxed text-[var(--dim)]">{ev.detail}</p>
                </div>
                <div className="shrink-0 text-end">
                  <span className={`inline-block rounded-full border px-2 py-0.5 text-[11px] font-semibold ${SEV_STYLE[ev.severity]}`}>
                    {t.severity[ev.severity]}
                  </span>
                  <p className="mt-1 text-[11px] text-[var(--dim)]">{ago(item.at)}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Attack simulation */}
      <section aria-label={t.simTitle} className="mt-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-6">
        <h3 className="flex items-center gap-2 text-lg font-bold">
          <Radar size={20} className="text-[var(--accent)]" aria-hidden /> {t.simTitle}
        </h3>
        <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{t.simSub}</p>
        <ModuleNote id="simulation" lang={lang} />
        <div className="mt-4 grid grid-cols-2 gap-2 lg:grid-cols-4">
          {(Object.keys(t.scenarios) as ScenarioId[]).map((id) => {
            const Icon = SCENARIO_ICONS[id];
            const s = t.scenarios[id];
            return (
              <button
                key={id}
                type="button"
                onClick={() => runSimulation(id)}
                aria-pressed={scenario === id && simStep > 0}
                className={`rounded-2xl border p-3 text-start ${
                  scenario === id && simStep > 0
                    ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                    : "border-[var(--border)] bg-[var(--surface2)]"
                }`}
              >
                <Icon size={20} className="text-[var(--accent)]" aria-hidden />
                <span className="mt-1.5 block text-sm font-bold">{s.name}</span>
                <span className="mt-0.5 block text-xs leading-relaxed text-[var(--dim)]">{s.desc}</span>
                <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)]">
                  <Play size={12} aria-hidden /> {t.runSim}
                </span>
              </button>
            );
          })}
        </div>
        {simStep > 0 && (
          <div className="mt-4">
            <ol className="space-y-2">
              {sc.steps.slice(0, Math.min(simStep, sc.steps.length)).map((step, i) => (
                <li key={i} className="flex items-start gap-3 rounded-2xl bg-[var(--surface2)] p-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-xs font-bold text-[var(--on-accent)]" dir="ltr">
                    {i + 1}
                  </span>
                  <p className="text-sm leading-relaxed">{step}</p>
                </li>
              ))}
            </ol>
            {simRunning && <p className="mt-3 text-sm font-semibold text-[var(--accent)]">{t.running}</p>}
            {simStep > sc.steps.length && (
              <p className="mt-3 flex items-start gap-2 rounded-2xl border border-[var(--ok)] p-3 text-sm font-semibold text-[var(--ok)]">
                <ShieldCheck size={18} className="mt-0.5 shrink-0" aria-hidden /> {sc.verdict}
              </p>
            )}
          </div>
        )}
      </section>

      {/* Security score */}
      <section aria-label={t.scoreTitle} className="mt-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-lg font-bold">
            <Gauge size={20} className="text-[var(--accent)]" aria-hidden /> {t.scoreTitle}
          </h3>
          <button
            type="button"
            onClick={() => setChecks(Array.from({ length: 8 }, () => false))}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] px-3 py-1.5 text-xs font-semibold text-[var(--dim)]"
          >
            <RotateCcw size={13} aria-hidden /> {t.resetScore}
          </button>
        </div>
        <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{t.scoreSub}</p>
        <ModuleNote id="score" lang={lang} />
        <div className="mt-4 flex items-center gap-4">
          <div className="relative h-20 w-20 shrink-0" role="img" aria-label={`${scorePct}%`}>
            <svg viewBox="0 0 80 80" className="h-20 w-20 -rotate-90">
              <circle cx="40" cy="40" r="34" fill="none" stroke="var(--border)" strokeWidth="8" />
              <circle
                cx="40" cy="40" r="34" fill="none" stroke="var(--accent)" strokeWidth="8"
                strokeLinecap="round" strokeDasharray={`${(scorePct / 100) * 213.6} 213.6`}
              />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-lg font-bold" dir="ltr">{scorePct}%</span>
          </div>
          <div>
            <p className="text-sm font-semibold">{fmt(t.scoreOf, { done: doneCount, total: 8 })}</p>
            <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">
              {scorePct >= 75 ? t.scoreGreat : scorePct >= 38 ? t.scoreMid : t.scoreLow}
            </p>
            <p className="mt-1 text-[11px] text-[var(--dim)]">{t.savedNote}</p>
          </div>
        </div>
        <ul className="mt-4 space-y-2">
          {t.checklist.map((item, i) => (
            <li key={item.title}>
              <label className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3 ${
                checks[i] ? "border-[var(--accent)] bg-[var(--accent-soft)]" : "border-[var(--border)] bg-[var(--surface2)]"
              }`}>
                <input
                  type="checkbox"
                  aria-label={item.title}
                  checked={checks[i] ?? false}
                  onChange={(e) => setChecks((prev) => prev.map((c, j) => (j === i ? e.target.checked : c)))}
                  className="mt-1 h-5 w-5 shrink-0 accent-[var(--accent)]"
                />
                <span>
                  <span className="block text-sm font-bold">{item.title}</span>
                  <span className="mt-0.5 block text-sm leading-relaxed text-[var(--dim)]">{spacePercents(item.detail)}</span>
                </span>
              </label>
            </li>
          ))}
        </ul>
      </section>

      {/* Password checker — local only */}
      <section aria-label={t.pwTitle} className="mt-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-6">
        <h3 className="flex items-center gap-2 text-lg font-bold">
          <KeyRound size={20} className="text-[var(--accent)]" aria-hidden /> {t.pwTitle}
        </h3>
        <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{t.pwSub}</p>
        <ModuleNote id="password" lang={lang} />
        <p className="mt-3 flex items-start gap-2 rounded-2xl border border-[var(--warn)] p-3 text-sm leading-relaxed text-[var(--warn)]">
          <AlertTriangle size={18} className="mt-0.5 shrink-0" aria-hidden /> {t.pwWarning}
        </p>
        <div className="mt-4 flex gap-2">
          <input
            type={pwVisible ? "text" : "password"}
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            placeholder={t.pwPlaceholder}
            aria-label={t.pwTitle}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            dir="ltr"
            className="min-w-0 flex-1 rounded-full border border-[var(--border)] bg-[var(--surface2)] px-4 py-2.5 text-base text-[var(--text)]"
          />
          <button
            type="button"
            onClick={() => setPwVisible((v) => !v)}
            aria-label={pwVisible ? t.pwHide : t.pwShow}
            className="flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--border)] px-3 py-2 text-sm font-semibold text-[var(--dim)]"
          >
            {pwVisible ? <EyeOff size={16} aria-hidden /> : <Eye size={16} aria-hidden />}
            <span className="hidden sm:inline">{pwVisible ? t.pwHide : t.pwShow}</span>
          </button>
          <button
            type="button"
            onClick={() => { setPw(""); setPwVisible(false); }}
            aria-label={t.pwClear}
            className="flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--border)] px-3 py-2 text-sm font-semibold text-[var(--dim)]"
          >
            <X size={16} aria-hidden />
            <span className="hidden sm:inline">{t.pwClear}</span>
          </button>
        </div>
        {pw.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--dim)]">{t.pwEmpty}</p>
        ) : (
          <div className="mt-4">
            <div className="flex gap-1.5" role="img" aria-label={t.pwStrength[pwResult.score]}>
              {[0, 1, 2, 3, 4].map((i) => (
                <span
                  key={i}
                  className={`h-2.5 flex-1 rounded-full ${
                    i <= pwResult.score
                      ? pwResult.score <= 1 ? "bg-[var(--danger)]" : pwResult.score === 2 ? "bg-[var(--warn)]" : "bg-[var(--ok)]"
                      : "bg-[var(--border)]"
                  }`}
                />
              ))}
            </div>
            <p className="mt-2 text-sm font-bold">
              {t.pwStrength[pwResult.score]}
              <span className="ms-2 font-normal text-[var(--dim)]">{fmt(t.pwBits, { n: pwResult.bits })}</span>
            </p>
            <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
              {t.pwCriteria.map((label, i) => (
                <li key={label} className={`flex items-center gap-2 text-sm ${pwResult.criteria[i] ? "text-[var(--ok)]" : "text-[var(--dim)]"}`}>
                  {pwResult.criteria[i] ? <Check size={15} aria-hidden /> : <X size={15} aria-hidden />}
                  {label}
                </li>
              ))}
            </ul>
          </div>
        )}
        <p className="mt-4 flex items-start gap-2 text-sm leading-relaxed text-[var(--dim)]">
          <Fingerprint size={16} className="mt-0.5 shrink-0 text-[var(--accent)]" aria-hidden /> {t.pwTip}
        </p>
      </section>

      {/* Link checker */}
      <section aria-label={t.linkTitle} className="mt-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-6">
        <h3 className="flex items-center gap-2 text-lg font-bold">
          <Link2 size={20} className="text-[var(--accent)]" aria-hidden /> {t.linkTitle}
        </h3>
        <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{t.linkSub}</p>
        <AiConsentGate lang={lang} />
        <ModuleNote id="link" lang={lang} />
        <div className="mt-4 space-y-2">
          <input
            {...FIELDS.checkLink.url}
            type="text"
            inputMode="url"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder={t.linkPlaceholder}
            aria-label={t.linkTitle}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            dir="ltr"
            className="w-full rounded-full border border-[var(--border)] bg-[var(--surface2)] px-4 py-2.5 text-base text-[var(--text)]"
          />
          <input
            {...FIELDS.checkLink.claimedSender}
            type="text"
            value={linkSender}
            onChange={(e) => setLinkSender(e.target.value)}
            placeholder={t.linkSenderPh}
            aria-label={t.linkSenderPh}
            className="w-full rounded-full border border-[var(--border)] bg-[var(--surface2)] px-4 py-2.5 text-base text-[var(--text)]"
          />
          <button
            type="button"
            onClick={submitLink}
            disabled={linkMut.isPending || !aiConsent}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-4 py-3 text-base font-bold text-[var(--on-accent)] disabled:opacity-60 sm:w-auto sm:px-8"
          >
            <ShieldAlert size={18} aria-hidden />
            {linkMut.isPending ? t.linkChecking : t.linkCheck}
          </button>
          {!aiConsent && <p className="text-sm font-semibold text-[var(--warn)]">{t.linkNeedConsent}</p>}
          <p className="text-xs leading-relaxed text-[var(--dim)]">{t.linkNote}</p>
          {linkError && <p className="text-sm font-semibold text-[var(--danger)]">{linkError}</p>}
        </div>
        {linkResult && (
          <div className="mt-5 space-y-4">
            <div className={`rounded-2xl border-2 p-4 ${verdictStyle[linkResult.verdict]}`}>
              <p className="text-xl font-bold">{t.verdicts[linkResult.verdict]}</p>
              <p className="mt-1 text-sm text-[var(--text)]">
                {t.riskScore}: <span dir="ltr" className="font-bold">{linkResult.score}%</span>
                <span className="ms-3 text-[var(--dim)]">{t.realHost}: <span dir="ltr" className="font-semibold text-[var(--text)]">{linkResult.host}</span></span>
              </p>
              <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[var(--border)]" dir="ltr">
                <div
                  className={`h-full rounded-full ${linkResult.score >= 70 ? "bg-[var(--danger)]" : linkResult.score >= 40 ? "bg-[var(--warn)]" : "bg-[var(--ok)]"}`}
                  style={{ width: `${linkResult.score}%` }}
                />
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[var(--text)]">{spacePercents(linkResult.summary)}</p>
            </div>
            {linkResult.signals.length > 0 && (
              <div>
                <h4 className="text-sm font-bold">{t.signalsTitle}</h4>
                <ul className="mt-2 space-y-2">
                  {linkResult.signals.map((s, i) => (
                    <li key={i} className="rounded-2xl bg-[var(--surface2)] p-3">
                      <p className="flex flex-wrap items-center gap-2 text-sm font-bold">
                        {spacePercents(s.title)}
                        <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${SEV_STYLE[s.severity]}`}>{t.severity[s.severity]}</span>
                      </p>
                      <p className="mt-0.5 text-sm leading-relaxed text-[var(--dim)]">{spacePercents(s.detail)}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {linkResult.legitSignals.length > 0 && (
              <div>
                <h4 className="text-sm font-bold">{t.legitTitle}</h4>
                <ul className="mt-2 space-y-1.5">
                  {linkResult.legitSignals.map((s, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm leading-relaxed text-[var(--dim)]">
                      <Check size={15} className="mt-0.5 shrink-0 text-[var(--ok)]" aria-hidden /> {s}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-3">
              {([
                [t.doNowTitle, linkResult.doNow, ShieldCheck, "text-[var(--ok)]"],
                [t.doNotTitle, linkResult.doNot, Ban, "text-[var(--danger)]"],
                [t.verifyTitle, linkResult.verifySteps, Globe, "text-[var(--accent)]"],
              ] as const).map(([title, items, Icon, cls]) => (
                <div key={title} className="rounded-2xl bg-[var(--surface2)] p-3">
                  <h4 className={`flex items-center gap-1.5 text-sm font-bold ${cls}`}>
                    <Icon size={15} aria-hidden /> {title}
                  </h4>
                  <ul className="mt-2 space-y-1.5">
                    {items.map((s, i) => (
                      <li key={i} className="text-sm leading-relaxed text-[var(--dim)]">{s}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Quantum explainer + roadmap */}
      <section aria-label={t.quantumTitle} className="mt-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-6">
        <h3 className="flex items-center gap-2 text-lg font-bold">
          <Atom size={20} className="text-[var(--accent)]" aria-hidden /> {t.quantumTitle}
        </h3>
        <ModuleNote id="quantum" lang={lang} />
        {t.quantumBody.map((p, i) => (
          <p key={i} className="mt-3 text-sm leading-relaxed text-[var(--dim)]">{p}</p>
        ))}
        <h4 className="mt-6 flex items-center gap-2 text-base font-bold">
          <Server size={18} className="text-[var(--accent)]" aria-hidden /> {t.roadmapTitle}
        </h4>
        <ol className="mt-3 space-y-2">
          {t.roadmap.map((step, i) => (
            <li key={spacePercents(step.title)} className="flex items-start gap-3 rounded-2xl bg-[var(--surface2)] p-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--accent)] text-[var(--accent)]">
                {i === 0 ? <ShieldIcon size={14} aria-hidden /> : i === 1 ? <HardDrive size={14} aria-hidden /> : i === 2 ? <RefreshCw size={14} aria-hidden /> : i === 3 ? <ListChecks size={14} aria-hidden /> : <Lock size={14} aria-hidden />}
              </span>
              <span>
                <span className="block text-sm font-bold">{step.title}</span>
                <span className="mt-0.5 block text-sm leading-relaxed text-[var(--dim)]">{spacePercents(step.detail)}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
