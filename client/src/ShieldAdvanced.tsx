import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
Radar, Fingerprint, Calculator, CloudLightning, Network, ShieldCheck,
Check, X, AlertTriangle, RefreshCw, ExternalLink, KeyRound,
Wallet, Wifi, Lock, DatabaseBackup, Users, Cpu, Globe, Info, Smartphone,
} from "lucide-react";
import { actionFields } from "./runtime-client";
import type { Actions } from "../../server/src/actions";
import { api, type ApiResponse } from "./api";
import { ModuleNote } from "./ModuleExplainer";
import { spacePercents } from "./display-text";

const FIELDS = actionFields<typeof Actions>();

export type AdvLang = "ar" | "en" | "de" | "es" | "fr" | "tr";
type ScanResult = ApiResponse<typeof api, "scanAttackSurface">;
type FindingId = ScanResult["findings"][number]["id"];
type ThreatPanel = NonNullable<ApiResponse<typeof api, "getThreatWeather">["panel"]>;

interface ThreatSeed {
  category: "phishing" | "ransomware" | "supply_chain";
  severity: "low" | "medium" | "high";
  title: string; summary: string; action: string;
  sourceName: string; sourceUrl: string; sourceDate: string;
}

interface AdvStrings {
  labTitle: string; labSub: string; principles: string[];
  scanTitle: string; scanSub: string; scanPlaceholder: string; consent: string;
  scanBtn: string; scanBusy: string; rescan: string; scanNote: string;
  scanNeedConsent: string; scanNeedDomain: string; scanError: string;
  scoreLabel: string; grades: [string, string, string, string];
  checkedAt: string; cachedNote: string; certExpires: string; evidence: string;
  status: Record<"pass" | "warn" | "fail" | "info", string>;
  findings: Record<FindingId, { title: string; fix: string }>;
  idTitle: string; idSub: string; idProgress: string; idRisk: string;
  idRiskLevels: [string, string, string]; idAreas: string[];
  idQuestions: { area: number; q: string; options: [string, string, string]; fix: string }[];
  idPlanTitle: string; idPlanEmpty: string; idReset: string; savedDevice: string;
  calcTitle: string; calcSub: string; calcExample: string;
  calcFields: [string, string, string, string, string, string, string];
  calcCurrent: string; calcPerIncident: string; calcProjected: string;
  calcSavings: string; calcNote: string; perYear: string;
  weatherTitle: string; weatherSub: string; weatherUpdated: string;
  weatherRefresh: string; weatherRefreshing: string; weatherError: string;
  weatherSnapshot: string; weatherStale: string; weatherStaleShort: string; weatherLoading: string; weatherOldestSource: string; weatherOwnerOnly: string;
  weatherAction: string; weatherSource: string;
  categories: Record<ThreatSeed["category"], string>;
  severity: Record<"low" | "medium" | "high", string>;
  seed: ThreatSeed[];
  bpTitle: string; bpSub: string; bpZones: { name: string; detail: string }[];
  bpInternet: string; bpRouter: string; bpChecklist: { title: string; detail: string }[];
  bpProgress: string; bpReset: string;
}

const S: Record<AdvLang, AdvStrings> = {
  ar: {
    labTitle: "مختبر الدفاع المتقدم",
    labSub: "المهاجم يحتاج ثغرة واحدة، والمدافع يجب أن يكون محقًا دائمًا. لذلك لا نطارد المهاجم بالسرعة، بل نعيد تصميم الدفاع: سطح هجوم أصغر، هويات قصيرة العمر، عزل، وتحقق مستمر. خمس أدوات عملية لهذه المخاوف، دفاعية فقط ولأصولك أنت.",
    principles: ["تقليص سطح الهجوم", "إلغاء كلمات المرور والمفاتيح الدائمة", "هويات قصيرة ومحدودة الصلاحية", "عزل الأنظمة", "تحقق مستمر", "أقل صلاحية للوكلاء"],
    scanTitle: "1) فاحص سطح الهجوم",
    scanSub: "افحص نطاقك أنت: سجلات DNS العامة (SPF و DMARC و DKIM)، شهادة HTTPS وتاريخ انتهائها، وترويسات الأمان. لا نمسح منافذ ولا نفحص أطرافًا ثالثة.",
    scanPlaceholder: "نطاقك، مثال: bismarkvault.org",
    consent: "هذا نطاقي أو لديّ إذن صريح بفحصه",
    scanBtn: "افحص نطاقي", scanBusy: "جارٍ الفحص…", rescan: "إعادة فحص فورية",
    scanNote: "نقرأ فقط ما هو منشور علنًا: DNS عبر DNS-over-HTTPS، سجلات الشهادات العامة، وصفحة HTTPS الرئيسية. النتيجة تُحفظ 6 ساعات لتخفيف الحمل.",
    scanNeedConsent: "علّم أولًا أن النطاق لك أو لديك إذن بفحصه.",
    scanNeedDomain: "أدخل نطاقًا صحيحًا تملكه مثل example.com — عنوان IP وحده لا يكفي لهذا الفحص.",
    scanError: "تعذّر الفحص الآن. تأكد من النطاق وحاول مجددًا.",
    scoreLabel: "نتيجة سطح الهجوم",
    grades: ["قوية", "جيدة مع ثغرات", "تحتاج عملًا", "مكشوفة"],
    checkedAt: "فُحص في", cachedNote: "نتيجة محفوظة من فحص قريب",
    certExpires: "انتهاء الشهادة", evidence: "الدليل",
    status: { pass: "سليم", warn: "يحتاج تحسينًا", fail: "مشكلة", info: "معلومة" },
    findings: {
      https: { title: "فحص HTTPS", fix: "فعّل شهادة TLS على الخادم واجعل الموقع يرد عبر HTTPS فقط." },
      cert: { title: "شهادة HTTPS وصلاحيتها", fix: "جدّد الشهادة قبل انتهائها وفعّل التجديد التلقائي (Let's Encrypt أو مزودك) مع تنبيه قبل 30 يومًا." },
      httpRedirect: { title: "تحويل HTTP إلى HTTPS", fix: "اجعل كل طلب HTTP يتحول فورًا إلى HTTPS (301) حتى لا تسافر البيانات مكشوفة." },
      hsts: { title: "HSTS — إجبار المتصفح على HTTPS", fix: "أضف ترويسة Strict-Transport-Security بقيمة max-age=31536000; includeSubDomains بعد التأكد أن كل النطاقات الفرعية تعمل بـHTTPS." },
      csp: { title: "CSP — سياسة محتوى ضد حقن السكربتات", fix: "أضف Content-Security-Policy تبدأ بـ default-src 'self' ثم وسّعها بحذر؛ تجنّب unsafe-inline للسكربتات." },
      contentType: { title: "منع تخمين نوع الملفات", fix: "أضف X-Content-Type-Options: nosniff." },
      frame: { title: "منع تضمين موقعك في إطارات خادعة", fix: "أضف X-Frame-Options: SAMEORIGIN أو frame-ancestors 'self' في CSP ضد هجمات النقر الخادع." },
      referrer: { title: "سياسة المُحيل (الخصوصية)", fix: "أضف Referrer-Policy: strict-origin-when-cross-origin حتى لا تتسرب روابط صفحاتك للمواقع الخارجية." },
      permissions: { title: "سياسة صلاحيات المتصفح", fix: "أضف Permissions-Policy لتعطيل الكاميرا والميكروفون والموقع ما لم تحتجها فعلًا." },
      spf: { title: "SPF — من يحق له إرسال بريد باسمك", fix: "انشر سجل SPF يضم مزودي بريدك فقط وينتهي بـ -all (الرفض الصارم) بدل ~all، حتى يصعب انتحال بريدك." },
      dmarc: { title: "DMARC — سياسة انتحال البريد", fix: "ارفع سياسة DMARC تدريجيًا من p=none إلى p=quarantine ثم p=reject، مع عنوان rua لتلقي التقارير ومراقبتها أولًا." },
      dkim: { title: "DKIM — توقيع بريدك رقميًا", fix: "فعّل DKIM عند مزود بريدك (IONOS/Google/Microsoft) وانشر المفتاح العام؛ إن كان مفعّلًا بمحدّد خاص فلن نراه هنا." },
      mx: { title: "خوادم البريد MX", fix: "إن كنت تستقبل بريدًا على هذا النطاق، تأكد من سجلات MX عند مزودك." },
      caa: { title: "CAA — من يصدر شهادات لنطاقك", fix: "أضف سجل CAA يسمح فقط بجهة الشهادات التي تستخدمها، فيصعب إصدار شهادة مزيفة باسمك." },
      dnssec: { title: "DNSSEC — توقيع سجلات DNS", fix: "فعّل DNSSEC عند مسجّل النطاق إن دعمه، حتى لا تُزوَّر إجابات DNS عن نطاقك." },
    },
    idTitle: "2) تدقيق الهوية وصلاحيات الوكلاء",
    idSub: "أجب بصدق عن كلمات المرور ومفاتيح API والحسابات المشتركة وصلاحيات وكلاء الذكاء الاصطناعي. ستحصل على خريطة خطر وخطة انتقال خطوة بخطوة إلى مفاتيح مرور (Passkeys) ورموز قصيرة العمر وأقل صلاحية. إجاباتك تبقى على هذا الجهاز.",
    idProgress: "أجبت عن {done} من {total}",
    idRisk: "خطر الهوية والصلاحيات",
    idRiskLevels: ["منخفض", "متوسط", "عالٍ"],
    idAreas: ["كلمات المرور", "التحقق والمفاتيح", "مفاتيح API والأسرار", "الحسابات المشتركة", "صلاحيات الوكلاء", "الاسترداد والجلسات"],
    idQuestions: [
      { area: 0, q: "هل تعيد استخدام كلمة المرور نفسها في أكثر من حساب؟", options: ["أبدًا، لكل حساب كلمة فريدة بمدير كلمات مرور", "أحيانًا في حسابات قليلة الأهمية", "نعم، كلمة واحدة أو اثنتان لمعظم الحسابات"], fix: "انقل كل حساب إلى مدير كلمات مرور بكلمة فريدة؛ ابدأ بالبريد والبنك، فهما مفتاحا كل شيء." },
      { area: 1, q: "التحقق بخطوتين (2FA) في البريد والبنك والحسابات المهمة؟", options: ["مفعّل بتطبيق مصادقة أو مفتاح أمان في كلها", "مفعّل في بعضها أو برسائل SMS فقط", "غير مفعّل"], fix: "فعّل 2FA بتطبيق مصادقة في البريد والبنك أولًا، واحفظ رموز الاسترداد مطبوعة في مكان آمن." },
      { area: 1, q: "هل تستخدم مفاتيح مرور Passkeys حيث تتوفر؟", options: ["نعم في الحسابات الرئيسية", "في حساب أو اثنين", "لا، كلمات مرور فقط"], fix: "فعّل Passkeys في Google/Apple/Microsoft والبنك إن توفرت؛ هي مقاومة للتصيد ولا تُسرق من قاعدة بيانات." },
      { area: 2, q: "مفاتيح API ورموز الوصول: كم تعيش وأين تُحفظ؟", options: ["قصيرة العمر ومحدودة الصلاحية، في خزنة أسرار", "طويلة العمر لكن محفوظة بأمان", "دائمة، في ملفات أو رسائل أو كود"], fix: "استبدل المفاتيح الدائمة برموز قصيرة العمر ومحدودة النطاق، واحفظها في خزنة أسرار لا في ملفات نصية، ودوّرها دوريًا." },
      { area: 3, q: "حسابات مشتركة يتقاسمها أكثر من شخص بكلمة واحدة؟", options: ["لا، لكل شخص حسابه", "حساب أو اثنان للعائلة/الفريق", "عدة حسابات مشتركة"], fix: "أعطِ كل شخص حسابه الخاص بصلاحياته؛ الحساب المشترك يعني أن تسريبًا واحدًا يفتح الباب للجميع ولا تعرف من فعل ماذا." },
      { area: 4, q: "وكلاء الذكاء الاصطناعي والأدوات المؤتمتة: ماذا تستطيع أن تفعل دون موافقتك؟", options: ["تقرأ وتقترح فقط؛ الإرسال والحذف والدفع بموافقتي", "بعض الإجراءات تلقائية، والخطرة بموافقة", "تتصرف بحرية كاملة بحساباتي"], fix: "قلّص صلاحيات كل وكيل إلى الحد الأدنى: قراءة افتراضيًا، وموافقة صريحة قبل الإرسال أو الحذف أو الدفع، وسجلّ بكل إجراء." },
      { area: 4, q: "حساب المدير (Admin) في حاسوبك وهاتفك: هل تستخدمه يوميًا؟", options: ["حساب عادي يوميًا، والمدير عند الحاجة فقط", "مدير غالبًا مع حذر", "مدير دائمًا وكل شيء مفتوح"], fix: "اعمل يوميًا بحساب عادي؛ أي برنامج خبيث يرث صلاحياتك، فاجعلها أقل ما يمكن." },
      { area: 5, q: "استرداد الحسابات: بريد/رقم الاسترداد ورموز الاحتياط؟", options: ["محدّثة، والرموز محفوظة بأمان خارج الجهاز", "موجودة لكن قديمة أو في الجهاز نفسه", "لا أعرف"], fix: "حدّث بريد ورقم الاسترداد، واطبع رموز الاسترداد واحفظها بعيدًا عن الجهاز؛ الاسترداد هو الباب الخلفي المفضل للمهاجمين." },
      { area: 5, q: "جلسات وأجهزة مسجلة الدخول في حساباتك: تراجعها؟", options: ["أراجعها وأغلق الغريب دوريًا", "راجعتها مرة", "أبدًا"], fix: "راجع «الأجهزة المسجلة» في بريدك وحساباتك الآن وأغلق كل جلسة لا تعرفها؛ الجلسة المسروقة تتجاوز كلمة المرور و2FA." },
      { area: 2, q: "أسرار في المحادثات أو البريد أو لقطات الشاشة؟", options: ["أبدًا، أستخدم خزنة/مشاركة آمنة", "حدث مرة أو مرتين", "غالبًا"], fix: "لا ترسل كلمات مرور أو مفاتيح في محادثة أو بريد؛ استخدم مشاركة مدير كلمات المرور، وغيّر أي سر سبق إرساله." },
    ],
    idPlanTitle: "خطة الانتقال خطوة بخطوة",
    idPlanEmpty: "أجب عن الأسئلة وستظهر خطتك مرتبة بالأولوية هنا.",
    idReset: "تصفير الإجابات", savedDevice: "تُحفظ على هذا الجهاز فقط.",
    calcTitle: "3) حاسبة كلفة الإصلاح الواحد",
    calcSub: "المقياس الجديد: كلفة إصلاح الثغرة كاملة من الاكتشاف حتى التحقق. أدخل أرقامك لترى كلفة الحوادث سنويًا وما توفره الأتمتة والعزل والمفاتيح قصيرة العمر.",
    calcExample: "الأرقام الافتراضية مثال لبيت/مكتب صغير؛ عدّلها لأرقامك.",
    calcFields: ["حوادث/إنذارات سنويًا", "ساعات عمل لكل حادث", "كلفة ساعة العمل (€)", "ساعات توقف لكل حادث", "كلفة ساعة التوقف (€)", "خفض الأتمتة للكلفة (%)", "كلفة الأتمتة سنويًا (€)"],
    calcCurrent: "كلفتك الحالية سنويًا", calcPerIncident: "كلفة الإصلاح الواحد",
    calcProjected: "بعد الأتمتة سنويًا", calcSavings: "توفير سنوي تقديري",
    calcNote: "تقدير بسيط: (ساعات العمل × كلفتها + ساعات التوقف × كلفتها) × عدد الحوادث. لا يشمل غرامات أو فقدان سمعة أو فدية؛ الهدف مقارنة الخيارات لا التنبؤ الدقيق.",
    perYear: "/سنة",
    weatherTitle: "4) طقس التهديدات",
    weatherSub: "لوحة تهديدات مؤرخة بمصدر لكل بند وإجراء وقائي. إذا تجاوز تاريخها سبعة أيام تظهر كنسخة قديمة، لا كتحديث حالي.",
    weatherUpdated: "آخر تحديث", weatherRefresh: "حدّث من المصادر الآن",
    weatherRefreshing: "جارٍ جمع المصادر…", weatherError: "تعذّر التحديث الآن؛ المعروض آخر نسخة موثقة.",
    weatherSnapshot: "أقدم مصدر في هذه النسخة المنسقة", weatherStale: "تنبيه: هذه النسخة قديمة وليست تحديثًا حيًا؛ تحقق من المصادر قبل الاعتماد عليها.", weatherStaleShort: "نسخة قديمة", weatherLoading: "جارٍ تحميل طقس التهديدات…", weatherOldestSource: "أقدم مصدر", weatherOwnerOnly: "التحديث من المصادر للمالك فقط؛ الزائر يرى آخر نسخة موثقة بتاريخها.",
    weatherAction: "افعل هذا الأسبوع", weatherSource: "المصدر",
    categories: { phishing: "تصيد بالذكاء الاصطناعي", ransomware: "برامج فدية", supply_chain: "هجمات سلسلة الإمداد" },
    severity: { low: "هادئ", medium: "متقلب", high: "عاصف" },
    seed: [
      {
        category: "phishing", severity: "high",
        title: "رسائل مكافآت ورواتب مزيفة في ذروتها",
        summary: "بلغ تصيد نهاية العام ذروته في الأسبوع الأول من ديسمبر 2026، وشكّلت رسائل الرواتب والمكافآت والمزايا المزيفة 60.8% منه بحسب KnowBe4. الذكاء الاصطناعي أزال الأخطاء الإملائية التي كانت تفضح الرسائل، وبعض الحيل تتجاوز تسجيل الدخول بخطوتين عبر صفحات وسيطة.",
        action: "أي رسالة عن راتب أو مكافأة أو تغيير حساب: تحقق من التطبيق الرسمي أو اسأل قسمك مباشرة، ولا تسجل الدخول من رابط الرسالة أبدًا. فعّل Passkeys حيث تتوفر.",
        sourceName: "KnowBe4 Threat Lab (عبر CyberTTak)",
        sourceUrl: "https://cyberttak.com/news/fake-bonus-emails-peak-in-december-how-to-spot-ai-phishing-7fd8982c",
        sourceDate: "2026-12-15",
      },
      {
        category: "ransomware", severity: "high",
        title: "ضربة أوروبية لعصابة Akira، والخطر لم ينتهِ",
        summary: "في 9 ديسمبر 2026 صادرت عملية Europol أكثر من 300 خادم لعصابة الفدية Akira المرتبطة بأكثر من 12,000 ضحية و355 مليون € ابتزاز منذ 2023. لم يُعتقل المشغّلون الرئيسيون، وطريق الدخول المعتاد ما زال يعمل: VPN وجداران نارية دون تحقق بخطوتين.",
        action: "فعّل التحقق بخطوتين على VPN والراوتر وأي دخول عن بُعد اليوم، وجرّب استعادة نسخة احتياطية واحدة منفصلة عن الشبكة.",
        sourceName: "Europol / Security Affairs",
        sourceUrl: "https://securityaffairs.com/205549/cyber-crime/akira-ransomware-gang-disrupted-one-arrest-and-eur-3-million-seized.html",
        sourceDate: "2026-12-14",
      },
      {
        category: "supply_chain", severity: "high",
        title: "تحديث برمجي رسمي سُرق وحقن سارق بيانات",
        summary: "وثّقت Microsoft في 14 ديسمبر 2026 هجوم سلسلة إمداد عبر محدّث برنامج DEUTZ SerDia الألماني في 2–3 ديسمبر: أكثر من 1,000 جهاز في مئات المنظمات، وسكربت سرقة بيانات اعتماد عُدّل وأُعيد إرساله سبع مرات في أقل من ساعتين بما يشبه أدوات وكلاء ذكاء اصطناعي.",
        action: "حدّث البرامج من موقع البائع الرسمي فقط، وقلّص صلاحيات أدوات الصيانة، ودوّر مفاتيح API وكلمات المرور إن مرّ جهازك بتحديث مشبوه.",
        sourceName: "Microsoft Threat Intelligence",
        sourceUrl: "https://www.microsoft.com/en-us/security/blog/2026/12/14/agentic-offensive-framework-used-software-supply-chain-attack-affecting-hundreds/",
        sourceDate: "2026-12-14",
      },
    ],
    bpTitle: "5) مخطط منزل Zero-Trust",
    bpSub: "لا تثق بأي جهاز لمجرد أنه داخل بيتك. قسّم الشبكة مناطق معزولة، فتحقق من كل اتصال، وإن اختُرق جهاز بقي وحده.",
    bpInternet: "الإنترنت", bpRouter: "الراوتر / الجدار الناري — يتحقق من كل اتصال",
    bpZones: [
      { name: "منطقة موثوقة", detail: "هاتفك وحاسوبك فقط" },
      { name: "منطقة العائلة", detail: "أجهزة الأولاد والضيوف الدائمين" },
      { name: "منطقة الضيوف", detail: "زوار، إنترنت فقط" },
      { name: "منطقة الأجهزة الذكية", detail: "تلفاز وكاميرات وطابعة معزولة" },
      { name: "منطقة العمل", detail: "حاسوب العمل وحده" },
    ],
    bpChecklist: [
      { title: "شبكة ضيوف منفصلة مفعّلة", detail: "الضيوف على Wi-Fi خاص لا يرى أجهزتك، بكلمة مرور مختلفة." },
      { title: "عزل الأجهزة الذكية (IoT)", detail: "التلفاز والكاميرات والطابعة في شبكة/ VLAN معزولة أو عزل عميل (Client Isolation)." },
      { title: "الراوتر محصّن", detail: "كلمة إدارة قوية فريدة، WPA3، إيقاف WPS وUPnP والإدارة عن بُعد." },
      { title: "فلترة DNS", detail: "DNS يحجب نطاقات التصيد والإعلانات (Pi-hole أو خدمة فلترة) لكل البيت." },
      { title: "Passkeys للعائلة", detail: "مفاتيح مرور للبريد والبنك والحسابات الرئيسية لكل فرد." },
      { title: "نسخ 3-2-1", detail: "3 نسخ، على وسيطين مختلفين، واحدة خارج البيت/غير متصلة، ومجرّبة الاستعادة." },
      { title: "تحديثات تلقائية", detail: "الراوتر والهواتف والحواسيب والأجهزة الذكية تحدّث نفسها." },
      { title: "جرد الأجهزة", detail: "قائمة بأجهزة بيتك، ومراجعة شهرية لأي جهاز غريب في الراوتر." },
      { title: "حسابات منفصلة لكل فرد", detail: "لا حسابات مشتركة؛ للأطفال حسابات بصلاحيات محدودة." },
      { title: "خطة استرداد مطبوعة", detail: "رموز الاسترداد وأرقام البنك وخطوات الطوارئ على ورق في مكان آمن." },
    ],
    bpProgress: "{done} من {total} منجزة", bpReset: "تصفير",
  },
  en: {
    labTitle: "Advanced Defense Lab",
    labSub: "The attacker needs one hole; the defender must always be right. So we do not chase the attacker with speed — we redesign the defense: smaller attack surface, short-lived identities, isolation, continuous verification. Five practical tools for exactly these fears, defensive only, for your own assets.",
    principles: ["Shrink the attack surface", "Kill passwords & permanent keys", "Short-lived scoped identities", "Isolate systems", "Continuous verification", "Least-privilege agents"],
    scanTitle: "1) Attack Surface Scanner",
    scanSub: "Check your own domain: public DNS records (SPF, DMARC, DKIM), HTTPS certificate and expiry, and security headers. We never scan ports or third parties.",
    scanPlaceholder: "Your domain, e.g. bismarkvault.org",
    consent: "This is my domain, or I have explicit permission to check it",
    scanBtn: "Scan my domain", scanBusy: "Scanning…", rescan: "Rescan now",
    scanNote: "We read only what is already public: DNS via DNS-over-HTTPS, public certificate logs, and the HTTPS homepage. Results are cached 6 hours to reduce load.",
    scanNeedConsent: "First confirm the domain is yours or you have permission.",
    scanNeedDomain: "Enter a valid domain you own, such as example.com — an IP address alone cannot be scanned here.",
    scanError: "The scan failed just now. Check the domain and try again.",
    scoreLabel: "Attack-surface score",
    grades: ["Strong", "Good with gaps", "Needs work", "Exposed"],
    checkedAt: "Checked", cachedNote: "Cached result from a recent scan",
    certExpires: "Certificate expires", evidence: "Evidence",
    status: { pass: "Good", warn: "Improve", fail: "Problem", info: "Info" },
    findings: {
      https: { title: "HTTPS check", fix: "Enable a TLS certificate and serve the site over HTTPS only." },
      cert: { title: "HTTPS certificate & validity", fix: "Renew before expiry and enable auto-renewal (Let's Encrypt or your provider) with a 30-day warning." },
      httpRedirect: { title: "HTTP redirects to HTTPS", fix: "Redirect every HTTP request to HTTPS (301) so data never travels exposed." },
      hsts: { title: "HSTS — force browsers to HTTPS", fix: "Add Strict-Transport-Security: max-age=31536000; includeSubDomains once every subdomain works over HTTPS." },
      csp: { title: "CSP — content policy vs script injection", fix: "Add a Content-Security-Policy starting with default-src 'self', widen carefully, avoid unsafe-inline for scripts." },
      contentType: { title: "Block file-type sniffing", fix: "Add X-Content-Type-Options: nosniff." },
      frame: { title: "Block deceptive framing of your site", fix: "Add X-Frame-Options: SAMEORIGIN or CSP frame-ancestors 'self' against clickjacking." },
      referrer: { title: "Referrer policy (privacy)", fix: "Add Referrer-Policy: strict-origin-when-cross-origin so page URLs do not leak to external sites." },
      permissions: { title: "Browser permissions policy", fix: "Add a Permissions-Policy disabling camera, microphone, and location unless truly needed." },
      spf: { title: "SPF — who may send mail as you", fix: "Publish an SPF record listing only your mail providers and ending in -all (hard fail) instead of ~all, making spoofing harder." },
      dmarc: { title: "DMARC — mail spoofing policy", fix: "Raise DMARC gradually from p=none to p=quarantine then p=reject, with an rua address to receive and review reports first." },
      dkim: { title: "DKIM — cryptographic mail signing", fix: "Enable DKIM at your mail provider (IONOS/Google/Microsoft) and publish the public key; a custom selector will not be visible here." },
      mx: { title: "Mail servers (MX)", fix: "If this domain receives mail, verify the MX records at your provider." },
      caa: { title: "CAA — who may issue certificates for you", fix: "Add a CAA record allowing only your certificate authority, making fake certificates harder." },
      dnssec: { title: "DNSSEC — signed DNS records", fix: "Enable DNSSEC at your registrar if supported, so DNS answers for your domain cannot be forged." },
    },
    idTitle: "2) Identity & Agent Permission Audit",
    idSub: "Answer honestly about passwords, API keys, shared accounts, and AI-agent permissions. You get a risk map and a step-by-step migration to passkeys, short-lived tokens, and least privilege. Answers stay on this device.",
    idProgress: "Answered {done} of {total}",
    idRisk: "Identity & permission risk",
    idRiskLevels: ["Low", "Medium", "High"],
    idAreas: ["Passwords", "Verification & passkeys", "API keys & secrets", "Shared accounts", "Agent permissions", "Recovery & sessions"],
    idQuestions: [
      { area: 0, q: "Do you reuse the same password across accounts?", options: ["Never — unique per account via a password manager", "Sometimes, on low-value accounts", "Yes, one or two passwords for most accounts"], fix: "Move every account into a password manager with a unique password; start with email and banking — the keys to everything." },
      { area: 1, q: "Two-factor authentication (2FA) on email, banking, key accounts?", options: ["On everywhere, authenticator app or security key", "On some, or SMS only", "Not enabled"], fix: "Enable authenticator-app 2FA on email and banking first; store recovery codes printed in a safe place." },
      { area: 1, q: "Do you use passkeys where available?", options: ["Yes, on the main accounts", "On one or two accounts", "No, passwords only"], fix: "Enable passkeys on Google/Apple/Microsoft and banking where offered; they resist phishing and cannot leak from a database." },
      { area: 2, q: "API keys and access tokens: how long do they live, where stored?", options: ["Short-lived, narrowly scoped, in a secrets vault", "Long-lived but stored safely", "Permanent, in files, chats, or code"], fix: "Replace permanent keys with short-lived, narrowly scoped tokens in a secrets vault — never plain files — and rotate them regularly." },
      { area: 3, q: "Shared accounts several people use with one password?", options: ["No, everyone has their own", "One or two for family/team", "Several shared accounts"], fix: "Give each person their own account and permissions; a shared account means one leak opens the door for all, with no accountability." },
      { area: 4, q: "AI agents and automations: what can they do without your approval?", options: ["Read and suggest only; send/delete/pay need my approval", "Some actions automatic, dangerous ones approved", "They act freely on my accounts"], fix: "Cut every agent to least privilege: read-only by default, explicit approval before sending, deleting, or paying, and a log of every action." },
      { area: 4, q: "Admin account on your computer/phone: used daily?", options: ["Normal account daily, admin only when needed", "Mostly admin, carefully", "Always admin, everything open"], fix: "Work daily as a normal user; malware inherits your permissions, so keep them minimal." },
      { area: 5, q: "Account recovery: recovery email/number and backup codes?", options: ["Up to date, codes stored safely off-device", "Exist but old, or on the device itself", "I don't know"], fix: "Update recovery email/number and print recovery codes stored away from the device; recovery is the attacker's favorite back door." },
      { area: 5, q: "Signed-in sessions and devices on your accounts: reviewed?", options: ["Reviewed regularly, strangers closed", "Reviewed once", "Never"], fix: "Review 'signed-in devices' on email and key accounts now and close anything unknown; a stolen session bypasses password and 2FA." },
      { area: 2, q: "Secrets in chats, email, or screenshots?", options: ["Never — vault/secure sharing", "Once or twice", "Often"], fix: "Never send passwords or keys in chat or email; use password-manager sharing, and change any secret you have sent before." },
    ],
    idPlanTitle: "Step-by-step migration plan",
    idPlanEmpty: "Answer the questions and your prioritized plan appears here.",
    idReset: "Reset answers", savedDevice: "Stored on this device only.",
    calcTitle: "3) Cost-per-Remediation Calculator",
    calcSub: "The new metric: the full cost of one fix, from detection to verification. Enter your numbers to see yearly incident cost and what automation, isolation, and short-lived keys save.",
    calcExample: "Defaults are an example for a home/small office; adjust to your numbers.",
    calcFields: ["Incidents/alerts per year", "Work hours per incident", "Hourly work cost (€)", "Downtime hours per incident", "Downtime cost per hour (€)", "Automation cost reduction (%)", "Automation cost per year (€)"],
    calcCurrent: "Your current yearly cost", calcPerIncident: "Cost per remediation",
    calcProjected: "After automation, yearly", calcSavings: "Estimated yearly saving",
    calcNote: "Simple estimate: (work hours × rate + downtime hours × rate) × incidents. Excludes fines, reputation loss, and ransom; it compares options, it does not predict precisely.",
    perYear: "/year",
    weatherTitle: "4) Threat Weather",
    weatherSub: "A dated threat panel with a source and a protective action per item. Older than seven days it is labelled old, never presented as current.",
    weatherUpdated: "Updated", weatherRefresh: "Refresh from sources now",
    weatherRefreshing: "Gathering sources…", weatherError: "Refresh failed just now; showing the last verified panel.",
    weatherSnapshot: "Oldest source in this curated panel", weatherStale: "Note: this panel is old and is not a live update; check the sources before relying on it.", weatherStaleShort: "Old panel", weatherLoading: "Loading threat weather…", weatherOldestSource: "Oldest source", weatherOwnerOnly: "Refreshing from sources is owner-only; visitors see the last verified panel with its date.",
    weatherAction: "Do this week", weatherSource: "Source",
    categories: { phishing: "AI phishing", ransomware: "Ransomware", supply_chain: "Supply-chain attacks" },
    severity: { low: "Calm", medium: "Unsettled", high: "Storm" },
    seed: [
      {
        category: "phishing", severity: "high",
        title: "Fake pay and bonus emails at their peak",
        summary: "Year-end phishing peaked in the first week of December 2026, and fake pay, bonus, and benefits notices made up 60.8% of it, according to KnowBe4. AI has removed the spelling mistakes that used to give these emails away, and some lures bypass two-step sign-in via relay pages.",
        action: "Any message about pay, bonuses, or account changes: verify in the official app or ask your department directly — never sign in from the message link. Enable passkeys where available.",
        sourceName: "KnowBe4 Threat Lab (via CyberTTak)",
        sourceUrl: "https://cyberttak.com/news/fake-bonus-emails-peak-in-december-how-to-spot-ai-phishing-7fd8982c",
        sourceDate: "2026-12-15",
      },
      {
        category: "ransomware", severity: "high",
        title: "European strike on the Akira gang — danger not over",
        summary: "On 9 December 2026 a Europol operation seized 300+ servers of the Akira ransomware gang, linked to 12,000+ victims and 355 million € extorted since 2023. Core operators were not arrested, and the usual way in still works: VPN and firewall logins without two-factor authentication.",
        action: "Turn on two-factor for VPN, router, and any remote access today, and test restoring one backup that is disconnected from the network.",
        sourceName: "Europol / Security Affairs",
        sourceUrl: "https://securityaffairs.com/205549/cyber-crime/akira-ransomware-gang-disrupted-one-arrest-and-eur-3-million-seized.html",
        sourceDate: "2026-12-14",
      },
      {
        category: "supply_chain", severity: "high",
        title: "A trusted software updater hijacked to steal credentials",
        summary: "Microsoft documented on 14 December 2026 a supply-chain attack through the updater of Germany's DEUTZ SerDia software on 2–3 December: 1,000+ devices across hundreds of organizations, with the credential-stealing script revised and redelivered seven times in under two hours, consistent with agentic AI tooling.",
        action: "Update software only from the vendor's official site, limit maintenance-tool permissions, and rotate API keys and passwords if a device took a suspicious update.",
        sourceName: "Microsoft Threat Intelligence",
        sourceUrl: "https://www.microsoft.com/en-us/security/blog/2026/12/14/agentic-offensive-framework-used-software-supply-chain-attack-affecting-hundreds/",
        sourceDate: "2026-12-14",
      },
    ],
    bpTitle: "5) Zero-Trust Home Blueprint",
    bpSub: "Trust no device just because it is inside your home. Split the network into isolated zones and verify every connection; if one device is compromised, it stays alone.",
    bpInternet: "Internet", bpRouter: "Router / firewall — verifies every connection",
    bpZones: [
      { name: "Trusted zone", detail: "Your phone and computer only" },
      { name: "Family zone", detail: "Kids' and regular devices" },
      { name: "Guest zone", detail: "Visitors, internet only" },
      { name: "Smart-device zone", detail: "TV, cameras, printer isolated" },
      { name: "Work zone", detail: "Work computer alone" },
    ],
    bpChecklist: [
      { title: "Separate guest Wi-Fi on", detail: "Guests on their own Wi-Fi that cannot see your devices, different password." },
      { title: "Smart devices isolated (IoT)", detail: "TV, cameras, printer on an isolated network/VLAN or client isolation." },
      { title: "Router hardened", detail: "Strong unique admin password, WPA3, WPS/UPnP/remote admin off." },
      { title: "DNS filtering", detail: "DNS that blocks phishing and ad domains (Pi-hole or filtering service) for the whole home." },
      { title: "Passkeys for the family", detail: "Passkeys for email, banking, and main accounts for each person." },
      { title: "3-2-1 backups", detail: "3 copies, 2 different media, 1 off-site/offline, restore tested." },
      { title: "Automatic updates", detail: "Router, phones, computers, and smart devices update themselves." },
      { title: "Device inventory", detail: "A list of your home devices; monthly check for strangers in the router." },
      { title: "Separate account per person", detail: "No shared accounts; kids get limited-permission accounts." },
      { title: "Printed recovery plan", detail: "Recovery codes, bank numbers, and emergency steps on paper in a safe place." },
    ],
    bpProgress: "{done} of {total} done", bpReset: "Reset",
  },
  de: {
    labTitle: "Fortgeschrittenes Verteidigungslabor",
    labSub: "Der Angreifer braucht ein Loch; der Verteidiger muss immer recht haben. Also jagen wir den Angreifer nicht mit Geschwindigkeit, sondern bauen die Verteidigung um: kleinere Angriffsfläche, kurzlebige Identitäten, Isolation, ständige Prüfung. Fünf praktische Werkzeuge für genau diese Sorgen – nur defensiv, nur für Ihre eigenen Werte.",
    principles: ["Angriffsfläche verkleinern", "Passwörter & Dauerschlüssel abschaffen", "Kurzlebige, begrenzte Identitäten", "Systeme isolieren", "Ständige Prüfung", "Agenten mit Minimalrechten"],
    scanTitle: "1) Angriffsflächen-Scanner",
    scanSub: "Prüfen Sie Ihre eigene Domain: öffentliche DNS-Einträge (SPF, DMARC, DKIM), HTTPS-Zertifikat und Ablauf, Sicherheits-Header. Wir scannen keine Ports und keine Dritten.",
    scanPlaceholder: "Ihre Domain, z. B. bismarkvault.org",
    consent: "Das ist meine Domain oder ich habe ausdrückliche Erlaubnis zur Prüfung",
    scanBtn: "Meine Domain prüfen", scanBusy: "Prüfung läuft…", rescan: "Jetzt erneut prüfen",
    scanNote: "Wir lesen nur Öffentliches: DNS über DNS-over-HTTPS, öffentliche Zertifikatsprotokolle und die HTTPS-Startseite. Ergebnisse werden 6 Stunden zwischengespeichert.",
    scanNeedConsent: "Bestätigen Sie zuerst, dass die Domain Ihre ist oder Sie Erlaubnis haben.",
    scanNeedDomain: "Geben Sie eine gültige eigene Domain ein, z. B. example.com — eine IP-Adresse allein kann hier nicht geprüft werden.",
    scanError: "Die Prüfung ist gerade fehlgeschlagen. Domain prüfen und erneut versuchen.",
    scoreLabel: "Angriffsflächen-Wert",
    grades: ["Stark", "Gut mit Lücken", "Braucht Arbeit", "Offen"],
    checkedAt: "Geprüft", cachedNote: "Zwischengespeichertes Ergebnis einer nahen Prüfung",
    certExpires: "Zertifikat läuft ab", evidence: "Beleg",
    status: { pass: "Gut", warn: "Verbessern", fail: "Problem", info: "Info" },
    findings: {
      https: { title: "HTTPS-Prüfung", fix: "TLS-Zertifikat aktivieren und die Seite nur über HTTPS ausliefern." },
      cert: { title: "HTTPS-Zertifikat & Gültigkeit", fix: "Vor Ablauf erneuern und Auto-Erneuerung aktivieren (Let's Encrypt oder Anbieter) mit Warnung 30 Tage vorher." },
      httpRedirect: { title: "HTTP leitet auf HTTPS um", fix: "Jede HTTP-Anfrage sofort auf HTTPS umleiten (301), damit Daten nie offen reisen." },
      hsts: { title: "HSTS – Browser zu HTTPS zwingen", fix: "Strict-Transport-Security: max-age=31536000; includeSubDomains setzen, sobald alle Subdomains per HTTPS laufen." },
      csp: { title: "CSP – Inhaltsregeln gegen Skript-Einschleusung", fix: "Content-Security-Policy mit default-src 'self' beginnen, vorsichtig erweitern, unsafe-inline für Skripte vermeiden." },
      contentType: { title: "Dateityp-Raten blockieren", fix: "X-Content-Type-Options: nosniff hinzufügen." },
      frame: { title: "Täuschendes Einbetten Ihrer Seite blockieren", fix: "X-Frame-Options: SAMEORIGIN oder CSP frame-ancestors 'self' gegen Clickjacking." },
      referrer: { title: "Referrer-Regel (Privatsphäre)", fix: "Referrer-Policy: strict-origin-when-cross-origin, damit Seiten-URLs nicht an externe Seiten lecken." },
      permissions: { title: "Browser-Berechtigungen", fix: "Permissions-Policy, die Kamera, Mikrofon und Standort abschaltet, außer sie werden wirklich gebraucht." },
      spf: { title: "SPF – wer in Ihrem Namen senden darf", fix: "SPF-Eintrag nur mit Ihren Mail-Anbietern und Ende -all (hart) statt ~all veröffentlichen; erschwert Fälschung." },
      dmarc: { title: "DMARC – Regel gegen Mail-Fälschung", fix: "DMARC schrittweise von p=none über p=quarantine zu p=reject anheben, mit rua-Adresse für Berichte zur vorherigen Prüfung." },
      dkim: { title: "DKIM – Mail kryptografisch signiert", fix: "DKIM beim Mail-Anbieter (IONOS/Google/Microsoft) aktivieren und öffentlichen Schlüssel veröffentlichen; ein eigener Selektor ist hier unsichtbar." },
      mx: { title: "Mailserver (MX)", fix: "Falls die Domain Mail empfängt, MX-Einträge beim Anbieter prüfen." },
      caa: { title: "CAA – wer Zertifikate für Sie ausstellen darf", fix: "CAA-Eintrag nur für Ihre Zertifizierungsstelle; erschwert falsche Zertifikate." },
      dnssec: { title: "DNSSEC – signierte DNS-Einträge", fix: "DNSSEC beim Registrar aktivieren, falls unterstützt, damit DNS-Antworten nicht gefälscht werden." },
    },
    idTitle: "2) Identitäts- & Agentenrechte-Audit",
    idSub: "Antworten Sie ehrlich zu Passwörtern, API-Schlüsseln, geteilten Konten und Rechten von KI-Agenten. Sie erhalten eine Risikokarte und einen Schritt-für-Schritt-Umstieg auf Passkeys, kurzlebige Tokens und Minimalrechte. Antworten bleiben auf diesem Gerät.",
    idProgress: "{done} von {total} beantwortet",
    idRisk: "Identitäts- & Rechte-Risiko",
    idRiskLevels: ["Niedrig", "Mittel", "Hoch"],
    idAreas: ["Passwörter", "Prüfung & Passkeys", "API-Schlüssel & Geheimnisse", "Geteilte Konten", "Agentenrechte", "Wiederherstellung & Sitzungen"],
    idQuestions: [
      { area: 0, q: "Verwenden Sie dasselbe Passwort für mehrere Konten?", options: ["Nie – je Konto einzigartig per Passwort-Manager", "Manchmal, bei unwichtigen Konten", "Ja, ein oder zwei Passwörter für fast alles"], fix: "Jedes Konto in einen Passwort-Manager mit einzigartigem Passwort; zuerst E-Mail und Bank – die Schlüssel zu allem." },
      { area: 1, q: "Zwei-Faktor (2FA) bei E-Mail, Bank, wichtigen Konten?", options: ["Überall an, Authenticator-App oder Sicherheitsschlüssel", "Bei manchen oder nur SMS", "Nicht aktiviert"], fix: "Authenticator-2FA zuerst bei E-Mail und Bank aktivieren; Wiederherstellungscodes gedruckt sicher aufbewahren." },
      { area: 1, q: "Nutzen Sie Passkeys, wo verfügbar?", options: ["Ja, bei den Hauptkonten", "Bei ein oder zwei Konten", "Nein, nur Passwörter"], fix: "Passkeys bei Google/Apple/Microsoft und Bank aktivieren, wo angeboten; sie widerstehen Phishing und lecken nicht aus Datenbanken." },
      { area: 2, q: "API-Schlüssel und Tokens: Lebensdauer und Aufbewahrung?", options: ["Kurzlebig, eng begrenzt, im Geheimnis-Tresor", "Langlebig, aber sicher aufbewahrt", "Dauerhaft, in Dateien, Chats oder Code"], fix: "Dauerschlüssel durch kurzlebige, eng begrenzte Tokens im Geheimnis-Tresor ersetzen – nie in Klartextdateien – und regelmäßig rotieren." },
      { area: 3, q: "Geteilte Konten mit einem Passwort für mehrere Personen?", options: ["Nein, jede Person hat ihr eigenes", "Ein oder zwei für Familie/Team", "Mehrere geteilte Konten"], fix: "Jede Person bekommt eigenes Konto und Rechte; ein geteiltes Konto heißt: ein Leck öffnet allen die Tür, ohne Verantwortung." },
      { area: 4, q: "KI-Agenten und Automationen: was dürfen sie ohne Ihre Zustimmung?", options: ["Nur lesen und vorschlagen; Senden/Löschen/Zahlen mit Zustimmung", "Manches automatisch, Gefährliches mit Zustimmung", "Sie handeln frei auf meinen Konten"], fix: "Jeden Agenten auf Minimalrechte kürzen: standardmäßig nur Lesen, ausdrückliche Zustimmung vor Senden, Löschen, Zahlen, plus Protokoll jeder Aktion." },
      { area: 4, q: "Admin-Konto auf Computer/Handy: täglich genutzt?", options: ["Normalkonto täglich, Admin nur bei Bedarf", "Meist Admin, vorsichtig", "Immer Admin, alles offen"], fix: "Täglich als Normalnutzer arbeiten; Schadsoftware erbt Ihre Rechte, also minimal halten." },
      { area: 5, q: "Kontowiederherstellung: Ersatz-E-Mail/Nummer und Backup-Codes?", options: ["Aktuell, Codes sicher außerhalb des Geräts", "Vorhanden, aber alt oder auf dem Gerät", "Weiß ich nicht"], fix: "Ersatz-E-Mail/Nummer aktualisieren und Wiederherstellungscodes gedruckt gerätefern aufbewahren; Wiederherstellung ist die Lieblings-Hintertür der Angreifer." },
      { area: 5, q: "Angemeldete Sitzungen und Geräte Ihrer Konten: geprüft?", options: ["Regelmäßig geprüft, Fremde geschlossen", "Einmal geprüft", "Nie"], fix: "Jetzt „angemeldete Geräte“ bei E-Mail und Hauptkonten prüfen und Unbekanntes schließen; eine gestohlene Sitzung umgeht Passwort und 2FA." },
      { area: 2, q: "Geheimnisse in Chats, E-Mails oder Screenshots?", options: ["Nie – Tresor/sicheres Teilen", "Ein- oder zweimal", "Oft"], fix: "Passwörter oder Schlüssel nie in Chat/E-Mail senden; Teilen per Passwort-Manager nutzen und jedes früher gesendete Geheimnis ändern." },
    ],
    idPlanTitle: "Schritt-für-Schritt-Umstiegsplan",
    idPlanEmpty: "Beantworten Sie die Fragen, Ihr priorisierter Plan erscheint hier.",
    idReset: "Antworten zurücksetzen", savedDevice: "Nur auf diesem Gerät gespeichert.",
    calcTitle: "3) Kosten-pro-Behebung-Rechner",
    calcSub: "Die neue Kennzahl: die vollen Kosten einer Behebung, von Entdeckung bis Prüfung. Ihre Zahlen zeigen Jahreskosten der Vorfälle und was Automatisierung, Isolation und kurzlebige Schlüssel sparen.",
    calcExample: "Vorgaben sind ein Beispiel für Zuhause/Kleinbüro; passen Sie sie an.",
    calcFields: ["Vorfälle/Alarme pro Jahr", "Arbeitsstunden pro Vorfall", "Kosten pro Arbeitsstunde (€)", "Ausfallstunden pro Vorfall", "Ausfallkosten pro Stunde (€)", "Kostensenkung durch Automatisierung (%)", "Automatisierungskosten pro Jahr (€)"],
    calcCurrent: "Ihre aktuellen Jahreskosten", calcPerIncident: "Kosten pro Behebung",
    calcProjected: "Nach Automatisierung, jährlich", calcSavings: "Geschätzte Jahresersparnis",
    calcNote: "Einfache Schätzung: (Arbeitsstunden × Satz + Ausfallstunden × Satz) × Vorfälle. Ohne Bußgelder, Rufschaden, Lösegeld; vergleicht Optionen, sagt nicht exakt voraus.",
    perYear: "/Jahr",
    weatherTitle: "4) Bedrohungswetter",
    weatherSub: "Eine datierte Bedrohungstafel mit Quelle und Schutzmaßnahme je Eintrag. Älter als sieben Tage wird sie als alt gekennzeichnet, nie als aktuell dargestellt.",
    weatherUpdated: "Aktualisiert", weatherRefresh: "Jetzt aus Quellen aktualisieren",
    weatherRefreshing: "Quellen werden gesammelt…", weatherError: "Aktualisierung fehlgeschlagen; letzte geprüfte Fassung wird gezeigt.",
    weatherSnapshot: "Älteste Quelle in dieser kuratierten Fassung", weatherStale: "Hinweis: Diese Fassung ist alt und kein Live-Update; prüfen Sie die Quellen, bevor Sie sich darauf verlassen.", weatherStaleShort: "Alte Fassung", weatherLoading: "Bedrohungswetter wird geladen…", weatherOldestSource: "Älteste Quelle", weatherOwnerOnly: "Aktualisieren aus Quellen ist nur für den Eigentümer; Besucher sehen die letzte geprüfte Fassung mit Datum.",
    weatherAction: "Diese Woche tun", weatherSource: "Quelle",
    categories: { phishing: "KI-Phishing", ransomware: "Ransomware", supply_chain: "Lieferketten-Angriffe" },
    severity: { low: "Ruhig", medium: "Unbeständig", high: "Sturm" },
    seed: [
      {
        category: "phishing", severity: "high",
        title: "Gefälschte Gehalts- und Bonus-Mails auf dem Höhepunkt",
        summary: "Jahresend-Phishing erreichte in der ersten Dezemberwoche 2026 seinen Höhepunkt; gefälschte Gehalts-, Bonus- und Leistungsnachrichten machten laut KnowBe4 60,8 % aus. KI hat die Rechtschreibfehler entfernt, die solche Mails früher verrieten, und manche Köder umgehen die Zwei-Schritt-Anmeldung über Relay-Seiten.",
        action: "Jede Nachricht zu Gehalt, Bonus oder Kontoänderung: in der offiziellen App prüfen oder Abteilung direkt fragen – nie über den Nachrichtenlink anmelden. Passkeys aktivieren, wo verfügbar.",
        sourceName: "KnowBe4 Threat Lab (via CyberTTak)",
        sourceUrl: "https://cyberttak.com/news/fake-bonus-emails-peak-in-december-how-to-spot-ai-phishing-7fd8982c",
        sourceDate: "2026-12-15",
      },
      {
        category: "ransomware", severity: "high",
        title: "Europäischer Schlag gegen Akira – Gefahr nicht vorbei",
        summary: "Am 9. Dezember 2026 beschlagnahmte eine Europol-Operation über 300 Server der Ransomware-Bande Akira, verbunden mit über 12.000 Opfern und 355 Mio. € Erpressung seit 2023. Die Kernbetreiber wurden nicht festgenommen, und der übliche Einstieg funktioniert weiter: VPN- und Firewall-Logins ohne Zwei-Faktor.",
        action: "Heute Zwei-Faktor für VPN, Router und jeden Fernzugriff einschalten und die Wiederherstellung eines vom Netz getrennten Backups testen.",
        sourceName: "Europol / Security Affairs",
        sourceUrl: "https://securityaffairs.com/205549/cyber-crime/akira-ransomware-gang-disrupted-one-arrest-and-eur-3-million-seized.html",
        sourceDate: "2026-12-14",
      },
      {
        category: "supply_chain", severity: "high",
        title: "Vertrauenswürdiger Software-Updater zum Datendiebstahl gekapert",
        summary: "Microsoft dokumentierte am 14. Dezember 2026 einen Lieferketten-Angriff über den Updater der deutschen DEUTZ-SerDia-Software am 2.–3. Dezember: über 1.000 Geräte in Hunderten Organisationen; das Skript zum Diebstahl von Zugangsdaten wurde in unter zwei Stunden siebenmal überarbeitet und erneut ausgeliefert – passend zu agentischer KI.",
        action: "Software nur von der offiziellen Herstellerseite aktualisieren, Rechte von Wartungswerkzeugen begrenzen und API-Schlüssel/Passwörter rotieren, falls ein Gerät ein verdächtiges Update erhielt.",
        sourceName: "Microsoft Threat Intelligence",
        sourceUrl: "https://www.microsoft.com/en-us/security/blog/2026/12/14/agentic-offensive-framework-used-software-supply-chain-attack-affecting-hundreds/",
        sourceDate: "2026-12-14",
      },
    ],
    bpTitle: "5) Zero-Trust-Bauplan fürs Zuhause",
    bpSub: "Vertrauen Sie keinem Gerät nur, weil es in Ihrem Haus ist. Teilen Sie das Netz in isolierte Zonen und prüfen Sie jede Verbindung; ist ein Gerät kompromittiert, bleibt es allein.",
    bpInternet: "Internet", bpRouter: "Router / Firewall – prüft jede Verbindung",
    bpZones: [
      { name: "Vertrauenszone", detail: "Nur Ihr Handy und Computer" },
      { name: "Familienzone", detail: "Kinder- und Stammgeräte" },
      { name: "Gästezone", detail: "Besucher, nur Internet" },
      { name: "Smart-Geräte-Zone", detail: "TV, Kameras, Drucker isoliert" },
      { name: "Arbeitszone", detail: "Arbeitscomputer allein" },
    ],
    bpChecklist: [
      { title: "Getrenntes Gäste-WLAN an", detail: "Gäste in eigenem WLAN ohne Sicht auf Ihre Geräte, anderes Passwort." },
      { title: "Smart-Geräte isoliert (IoT)", detail: "TV, Kameras, Drucker in isoliertem Netz/VLAN oder Client-Isolation." },
      { title: "Router gehärtet", detail: "Starkes einzigartiges Admin-Passwort, WPA3, WPS/UPnP/Fernwartung aus." },
      { title: "DNS-Filterung", detail: "DNS, das Phishing- und Werbedomains blockiert (Pi-hole oder Filterdienst) fürs ganze Haus." },
      { title: "Passkeys für die Familie", detail: "Passkeys für E-Mail, Bank und Hauptkonten jeder Person." },
      { title: "3-2-1-Backups", detail: "3 Kopien, 2 verschiedene Medien, 1 außer Haus/offline, Wiederherstellung getestet." },
      { title: "Automatische Updates", detail: "Router, Handys, Computer und Smart-Geräte aktualisieren sich selbst." },
      { title: "Geräteinventar", detail: "Liste Ihrer Hausgeräte; monatliche Prüfung auf Fremde im Router." },
      { title: "Eigenes Konto pro Person", detail: "Keine geteilten Konten; Kinder mit begrenzten Rechten." },
      { title: "Gedruckter Notfallplan", detail: "Wiederherstellungscodes, Banknummern und Notfallschritte auf Papier an sicherem Ort." },
    ],
    bpProgress: "{done} von {total} erledigt", bpReset: "Zurücksetzen",
  },
  es: {
    labTitle: "Laboratorio de defensa avanzada",
    labSub: "El atacante necesita un agujero; el defensor debe acertar siempre. Por eso no perseguimos al atacante con velocidad: rediseñamos la defensa: superficie de ataque menor, identidades de corta vida, aislamiento, verificación continua. Cinco herramientas prácticas para estos miedos, solo defensivas y para sus propios bienes.",
    principles: ["Reducir la superficie de ataque", "Eliminar contraseñas y claves permanentes", "Identidades cortas y limitadas", "Aislar sistemas", "Verificación continua", "Agentes con privilegio mínimo"],
    scanTitle: "1) Escáner de superficie de ataque",
    scanSub: "Compruebe su propio dominio: registros DNS públicos (SPF, DMARC, DKIM), certificado HTTPS y caducidad, y cabeceras de seguridad. Nunca escaneamos puertos ni terceros.",
    scanPlaceholder: "Su dominio, p. ej. bismarkvault.org",
    consent: "Es mi dominio o tengo permiso explícito para comprobarlo",
    scanBtn: "Escanear mi dominio", scanBusy: "Escaneando…", rescan: "Reescanear ahora",
    scanNote: "Solo leemos lo público: DNS vía DNS-over-HTTPS, registros públicos de certificados y la página principal HTTPS. Resultados en caché 6 horas.",
    scanNeedConsent: "Confirme primero que el dominio es suyo o tiene permiso.",
    scanNeedDomain: "Introduzca un dominio válido suyo, p. ej. example.com: una dirección IP sola no se puede analizar aquí.",
    scanError: "El escaneo falló ahora. Compruebe el dominio e inténtelo de nuevo.",
    scoreLabel: "Puntuación de superficie de ataque",
    grades: ["Fuerte", "Buena con huecos", "Necesita trabajo", "Expuesta"],
    checkedAt: "Comprobado", cachedNote: "Resultado en caché de un escaneo reciente",
    certExpires: "El certificado caduca", evidence: "Evidencia",
    status: { pass: "Bien", warn: "Mejorar", fail: "Problema", info: "Info" },
    findings: {
      https: { title: "Comprobación HTTPS", fix: "Active un certificado TLS y sirva el sitio solo por HTTPS." },
      cert: { title: "Certificado HTTPS y validez", fix: "Renuévelo antes de caducar y active la renovación automática (Let's Encrypt o su proveedor) con aviso de 30 días." },
      httpRedirect: { title: "HTTP redirige a HTTPS", fix: "Redirija toda petición HTTP a HTTPS (301) para que los datos nunca viajen expuestos." },
      hsts: { title: "HSTS — forzar HTTPS en navegadores", fix: "Añada Strict-Transport-Security: max-age=31536000; includeSubDomains cuando todo subdominio funcione por HTTPS." },
      csp: { title: "CSP — política contra inyección de scripts", fix: "Añada Content-Security-Policy empezando con default-src 'self', amplíe con cuidado, evite unsafe-inline en scripts." },
      contentType: { title: "Bloquear adivinar tipos de archivo", fix: "Añada X-Content-Type-Options: nosniff." },
      frame: { title: "Bloquear marcos engañosos de su sitio", fix: "Añada X-Frame-Options: SAMEORIGIN o frame-ancestors 'self' en CSP contra clickjacking." },
      referrer: { title: "Política de referencia (privacidad)", fix: "Añada Referrer-Policy: strict-origin-when-cross-origin para no filtrar URL a sitios externos." },
      permissions: { title: "Política de permisos del navegador", fix: "Añada Permissions-Policy desactivando cámara, micrófono y ubicación salvo necesidad real." },
      spf: { title: "SPF — quién puede enviar correo como usted", fix: "Publique SPF solo con sus proveedores y terminado en -all (duro) en vez de ~all; dificulta la suplantación." },
      dmarc: { title: "DMARC — política antis suplantación", fix: "Suba DMARC de p=none a p=quarantine y luego p=reject, con dirección rua para recibir y revisar informes antes." },
      dkim: { title: "DKIM — firma criptográfica del correo", fix: "Active DKIM en su proveedor (IONOS/Google/Microsoft) y publique la clave; un selector propio no se verá aquí." },
      mx: { title: "Servidores de correo (MX)", fix: "Si el dominio recibe correo, verifique los MX en su proveedor." },
      caa: { title: "CAA — quién puede emitir certificados", fix: "Añada CAA permitiendo solo su autoridad de certificación; dificulta certificados falsos." },
      dnssec: { title: "DNSSEC — registros DNS firmados", fix: "Active DNSSEC en su registrador si lo admite, para que las respuestas DNS no se falsifiquen." },
    },
    idTitle: "2) Auditoría de identidad y permisos de agentes",
    idSub: "Responda con honestidad sobre contraseñas, claves API, cuentas compartidas y permisos de agentes de IA. Obtendrá un mapa de riesgo y una migración paso a paso a passkeys, tokens de corta vida y privilegio mínimo. Las respuestas quedan en este dispositivo.",
    idProgress: "Respondidas {done} de {total}",
    idRisk: "Riesgo de identidad y permisos",
    idRiskLevels: ["Bajo", "Medio", "Alto"],
    idAreas: ["Contraseñas", "Verificación y passkeys", "Claves API y secretos", "Cuentas compartidas", "Permisos de agentes", "Recuperación y sesiones"],
    idQuestions: [
      { area: 0, q: "¿Reutiliza la misma contraseña en varias cuentas?", options: ["Nunca: única por cuenta con gestor", "A veces, en cuentas sin valor", "Sí, una o dos para casi todo"], fix: "Pase cada cuenta a un gestor con contraseña única; empiece por correo y banco, las llaves de todo." },
      { area: 1, q: "¿Doble factor (2FA) en correo, banco y cuentas clave?", options: ["En todas, app autenticadora o llave de seguridad", "En algunas, o solo SMS", "No activado"], fix: "Active 2FA con app autenticadora primero en correo y banco; guarde códigos de recuperación impresos en lugar seguro." },
      { area: 1, q: "¿Usa passkeys donde están disponibles?", options: ["Sí, en las cuentas principales", "En una o dos cuentas", "No, solo contraseñas"], fix: "Active passkeys en Google/Apple/Microsoft y banco donde se ofrezcan; resisten phishing y no se filtran de bases de datos." },
      { area: 2, q: "Claves API y tokens: ¿cuánto viven y dónde se guardan?", options: ["Corta vida, alcance estrecho, en bóveda de secretos", "Larga vida pero guardadas con seguridad", "Permanentes, en archivos, chats o código"], fix: "Sustituya claves permanentes por tokens de corta vida y alcance estrecho en bóveda de secretos, nunca en archivos planos, y rótelos." },
      { area: 3, q: "¿Cuentas compartidas con una contraseña para varias personas?", options: ["No, cada persona la suya", "Una o dos para familia/equipo", "Varias cuentas compartidas"], fix: "Dé a cada persona su cuenta y permisos; una cuenta compartida significa que una filtración abre la puerta a todos sin responsabilidad." },
      { area: 4, q: "Agentes de IA y automatizaciones: ¿qué pueden hacer sin su aprobación?", options: ["Solo leer y sugerir; enviar/borrar/pagar con mi aprobación", "Algo automático, lo peligroso con aprobación", "Actúan libremente en mis cuentas"], fix: "Reduzca cada agente al privilegio mínimo: solo lectura por defecto, aprobación explícita antes de enviar, borrar o pagar, y registro de cada acción." },
      { area: 4, q: "Cuenta de administrador en ordenador/teléfono: ¿uso diario?", options: ["Cuenta normal a diario, admin solo si hace falta", "Casi siempre admin, con cuidado", "Siempre admin, todo abierto"], fix: "Trabaje a diario como usuario normal; el malware hereda sus permisos, manténgalos mínimos." },
      { area: 5, q: "Recuperación: ¿correo/número de recuperación y códigos?", options: ["Actualizados, códigos seguros fuera del dispositivo", "Existen pero viejos, o en el propio dispositivo", "No lo sé"], fix: "Actualice correo/número de recuperación e imprima códigos guardados lejos del dispositivo; la recuperación es la puerta trasera favorita del atacante." },
      { area: 5, q: "Sesiones y dispositivos conectados: ¿revisados?", options: ["Revisados a menudo, extraños cerrados", "Revisados una vez", "Nunca"], fix: "Revise ahora «dispositivos conectados» en correo y cuentas clave y cierre lo desconocido; una sesión robada salta contraseña y 2FA." },
      { area: 2, q: "¿Secretos en chats, correo o capturas?", options: ["Nunca: bóveda/compartir seguro", "Una o dos veces", "A menudo"], fix: "Nunca envíe contraseñas o claves por chat o correo; use compartir del gestor y cambie todo secreto enviado antes." },
    ],
    idPlanTitle: "Plan de migración paso a paso",
    idPlanEmpty: "Responda las preguntas y su plan priorizado aparecerá aquí.",
    idReset: "Reiniciar respuestas", savedDevice: "Guardado solo en este dispositivo.",
    calcTitle: "3) Calculadora de coste por corrección",
    calcSub: "La nueva métrica: el coste completo de una corrección, de detección a verificación. Sus números muestran el coste anual de incidentes y lo que ahorran automatización, aislamiento y claves de corta vida.",
    calcExample: "Los valores son un ejemplo para hogar/oficina pequeña; ajústelos.",
    calcFields: ["Incidentes/alertas al año", "Horas de trabajo por incidente", "Coste por hora de trabajo (€)", "Horas de caída por incidente", "Coste por hora de caída (€)", "Reducción de coste por automatización (%)", "Coste de automatización al año (€)"],
    calcCurrent: "Su coste anual actual", calcPerIncident: "Coste por corrección",
    calcProjected: "Tras automatizar, anual", calcSavings: "Ahorro anual estimado",
    calcNote: "Estimación simple: (horas trabajo × tarifa + horas caída × tarifa) × incidentes. Sin multas, reputación ni rescate; compara opciones, no predice exacto.",
    perYear: "/año",
    weatherTitle: "4) Tiempo de amenazas",
    weatherSub: "Panel de amenazas fechado, con fuente y acción protectora por punto. Con más de siete días se marca como antiguo, nunca como actual.",
    weatherUpdated: "Actualizado", weatherRefresh: "Actualizar desde fuentes ahora",
    weatherRefreshing: "Recogiendo fuentes…", weatherError: "La actualización falló; se muestra el último panel verificado.",
    weatherSnapshot: "Fuente más antigua de este panel seleccionado", weatherStale: "Nota: este panel es antiguo y no es una actualización en vivo; compruebe las fuentes antes de confiar en él.", weatherStaleShort: "Panel antiguo", weatherLoading: "Cargando el clima de amenazas…", weatherOldestSource: "Fuente más antigua", weatherOwnerOnly: "Actualizar desde fuentes es solo para el propietario; los visitantes ven el último panel verificado con su fecha.",
    weatherAction: "Haga esta semana", weatherSource: "Fuente",
    categories: { phishing: "Phishing con IA", ransomware: "Ransomware", supply_chain: "Ataques a la cadena de suministro" },
    severity: { low: "Calma", medium: "Inestable", high: "Tormenta" },
    seed: [
      {
        category: "phishing", severity: "high",
        title: "Correos falsos de nómina y bonos en su pico",
        summary: "El phishing de fin de año alcanzó su pico en la primera semana de diciembre de 2026, y los avisos falsos de nómina, bonos y beneficios fueron el 60,8 %, según KnowBe4. La IA eliminó las faltas de ortografía que delataban estos correos, y algunos cebos saltan el inicio en dos pasos con páginas intermedias.",
        action: "Todo mensaje sobre nómina, bonos o cambios de cuenta: verifique en la app oficial o pregunte directamente a su departamento; nunca inicie sesión desde el enlace. Active passkeys donde existan.",
        sourceName: "KnowBe4 Threat Lab (vía CyberTTak)",
        sourceUrl: "https://cyberttak.com/news/fake-bonus-emails-peak-in-december-how-to-spot-ai-phishing-7fd8982c",
        sourceDate: "2026-12-15",
      },
      {
        category: "ransomware", severity: "high",
        title: "Golpe europeo a la banda Akira: el peligro sigue",
        summary: "El 9 de diciembre de 2026 una operación de Europol incautó más de 300 servidores de la banda de ransomware Akira, ligada a más de 12.000 víctimas y 355 millones de euros extorsionados desde 2023. Los operadores principales no fueron arrestados y la entrada habitual sigue funcionando: VPN y cortafuegos sin doble factor.",
        action: "Active hoy el doble factor en VPN, router y todo acceso remoto, y pruebe restaurar una copia desconectada de la red.",
        sourceName: "Europol / Security Affairs",
        sourceUrl: "https://securityaffairs.com/205549/cyber-crime/akira-ransomware-gang-disrupted-one-arrest-and-eur-3-million-seized.html",
        sourceDate: "2026-12-14",
      },
      {
        category: "supply_chain", severity: "high",
        title: "Un actualizador de confianza secuestrado para robar credenciales",
        summary: "Microsoft documentó el 14 de diciembre de 2026 un ataque a la cadena de suministro mediante el actualizador del software alemán DEUTZ SerDia el 2–3 de diciembre: más de 1.000 dispositivos en cientos de organizaciones, con el script ladrón de credenciales revisado y reenviado siete veces en menos de dos horas, acorde con herramientas de agentes de IA.",
        action: "Actualice software solo desde el sitio oficial del fabricante, limite permisos de herramientas de mantenimiento y rote claves API y contraseñas si un dispositivo recibió una actualización sospechosa.",
        sourceName: "Microsoft Threat Intelligence",
        sourceUrl: "https://www.microsoft.com/en-us/security/blog/2026/12/14/agentic-offensive-framework-used-software-supply-chain-attack-affecting-hundreds/",
        sourceDate: "2026-12-14",
      },
    ],
    bpTitle: "5) Plano de hogar Zero-Trust",
    bpSub: "No confíe en un dispositivo solo por estar en su casa. Divida la red en zonas aisladas y verifique cada conexión; si un dispositivo cae, queda solo.",
    bpInternet: "Internet", bpRouter: "Router / cortafuegos: verifica cada conexión",
    bpZones: [
      { name: "Zona de confianza", detail: "Solo su teléfono y ordenador" },
      { name: "Zona familiar", detail: "Dispositivos de niños y habituales" },
      { name: "Zona de invitados", detail: "Visitas, solo internet" },
      { name: "Zona de dispositivos inteligentes", detail: "TV, cámaras, impresora aislados" },
      { name: "Zona de trabajo", detail: "Ordenador de trabajo solo" },
    ],
    bpChecklist: [
      { title: "Wi-Fi de invitados separado activado", detail: "Invitados en su propio Wi-Fi sin ver sus dispositivos, otra contraseña." },
      { title: "Dispositivos inteligentes aislados (IoT)", detail: "TV, cámaras e impresora en red/VLAN aislada o aislamiento de cliente." },
      { title: "Router reforzado", detail: "Contraseña admin fuerte y única, WPA3, WPS/UPnP/gestión remota apagados." },
      { title: "Filtrado DNS", detail: "DNS que bloquea dominios de phishing y anuncios (Pi-hole o servicio de filtrado) para toda la casa." },
      { title: "Passkeys para la familia", detail: "Passkeys en correo, banco y cuentas principales de cada persona." },
      { title: "Copias 3-2-1", detail: "3 copias, 2 medios distintos, 1 fuera de casa/sin conexión, restauración probada." },
      { title: "Actualizaciones automáticas", detail: "Router, teléfonos, ordenadores y dispositivos inteligentes se actualizan solos." },
      { title: "Inventario de dispositivos", detail: "Lista de dispositivos del hogar; revisión mensual de extraños en el router." },
      { title: "Cuenta separada por persona", detail: "Sin cuentas compartidas; niños con permisos limitados." },
      { title: "Plan de recuperación impreso", detail: "Códigos de recuperación, números del banco y pasos de emergencia en papel en lugar seguro." },
    ],
    bpProgress: "{done} de {total} hechos", bpReset: "Reiniciar",
  },
  fr: {
    labTitle: "Laboratoire de défense avancée",
    labSub: "L'attaquant n'a besoin que d'un trou ; le défenseur doit toujours avoir raison. Nous ne courons donc pas après l'attaquant : nous repensons la défense — surface d'attaque réduite, identités éphémères, isolation, vérification continue. Cinq outils pratiques pour ces craintes, défensifs uniquement, pour vos propres biens.",
    principles: ["Réduire la surface d'attaque", "Éliminer mots de passe et clés permanentes", "Identités courtes et limitées", "Isoler les systèmes", "Vérification continue", "Agents au moindre privilège"],
    scanTitle: "1) Scanner de surface d'attaque",
    scanSub: "Vérifiez votre propre domaine : enregistrements DNS publics (SPF, DMARC, DKIM), certificat HTTPS et expiration, en-têtes de sécurité. Nous ne scannons ni ports ni tiers.",
    scanPlaceholder: "Votre domaine, p. ex. bismarkvault.org",
    consent: "C'est mon domaine ou j'ai l'autorisation explicite de le vérifier",
    scanBtn: "Scanner mon domaine", scanBusy: "Scan en cours…", rescan: "Rescanner maintenant",
    scanNote: "Nous ne lisons que le public : DNS via DNS-over-HTTPS, journaux publics de certificats et page d'accueil HTTPS. Résultats en cache 6 heures.",
    scanNeedConsent: "Confirmez d'abord que le domaine est le vôtre ou que vous avez l'autorisation.",
    scanNeedDomain: "Entrez un domaine valide vous appartenant, p. ex. example.com — une adresse IP seule ne peut pas être analysée ici.",
    scanError: "Le scan a échoué. Vérifiez le domaine et réessayez.",
    scoreLabel: "Score de surface d'attaque",
    grades: ["Solide", "Bon avec des failles", "À travailler", "Exposé"],
    checkedAt: "Vérifié", cachedNote: "Résultat en cache d'un scan récent",
    certExpires: "Expiration du certificat", evidence: "Preuve",
    status: { pass: "Bon", warn: "À améliorer", fail: "Problème", info: "Info" },
    findings: {
      https: { title: "Vérification HTTPS", fix: "Activez un certificat TLS et servez le site uniquement en HTTPS." },
      cert: { title: "Certificat HTTPS et validité", fix: "Renouvelez avant expiration et activez le renouvellement automatique (Let's Encrypt ou fournisseur) avec alerte à 30 jours." },
      httpRedirect: { title: "HTTP redirige vers HTTPS", fix: "Redirigez toute requête HTTP vers HTTPS (301) pour que les données ne voyagent jamais exposées." },
      hsts: { title: "HSTS — forcer HTTPS dans les navigateurs", fix: "Ajoutez Strict-Transport-Security: max-age=31536000; includeSubDomains quand chaque sous-domaine marche en HTTPS." },
      csp: { title: "CSP — politique contre l'injection de scripts", fix: "Ajoutez Content-Security-Policy commençant par default-src 'self', élargissez prudemment, évitez unsafe-inline pour les scripts." },
      contentType: { title: "Bloquer la devinette de type de fichier", fix: "Ajoutez X-Content-Type-Options: nosniff." },
      frame: { title: "Bloquer l'encadrement trompeur de votre site", fix: "Ajoutez X-Frame-Options: SAMEORIGIN ou frame-ancestors 'self' en CSP contre le clickjacking." },
      referrer: { title: "Politique de référent (vie privée)", fix: "Ajoutez Referrer-Policy: strict-origin-when-cross-origin pour ne pas fuiter les URL vers l'extérieur." },
      permissions: { title: "Politique de permissions du navigateur", fix: "Ajoutez Permissions-Policy désactivant caméra, micro et localisation sauf besoin réel." },
      spf: { title: "SPF — qui peut envoyer en votre nom", fix: "Publiez un SPF avec vos seuls fournisseurs, terminé par -all (strict) au lieu de ~all ; l'usurpation devient plus dure." },
      dmarc: { title: "DMARC — politique anti-usurpation", fix: "Montez DMARC de p=none à p=quarantine puis p=reject, avec adresse rua pour recevoir et relire les rapports d'abord." },
      dkim: { title: "DKIM — signature cryptographique du courrier", fix: "Activez DKIM chez votre fournisseur (IONOS/Google/Microsoft) et publiez la clé ; un sélecteur personnalisé ne se verra pas ici." },
      mx: { title: "Serveurs de courrier (MX)", fix: "Si le domaine reçoit du courrier, vérifiez les MX chez votre fournisseur." },
      caa: { title: "CAA — qui peut émettre vos certificats", fix: "Ajoutez un CAA n'autorisant que votre autorité de certification ; les faux certificats deviennent plus durs." },
      dnssec: { title: "DNSSEC — enregistrements DNS signés", fix: "Activez DNSSEC chez votre registrar si possible, pour que les réponses DNS ne soient pas falsifiées." },
    },
    idTitle: "2) Audit d'identité et de permissions des agents",
    idSub: "Répondez honnêtement sur mots de passe, clés API, comptes partagés et permissions des agents IA. Vous obtenez une carte de risque et une migration pas à pas vers passkeys, jetons éphémères et moindre privilège. Réponses conservées sur cet appareil.",
    idProgress: "{done} réponses sur {total}",
    idRisk: "Risque identité et permissions",
    idRiskLevels: ["Faible", "Moyen", "Élevé"],
    idAreas: ["Mots de passe", "Vérification et passkeys", "Clés API et secrets", "Comptes partagés", "Permissions des agents", "Récupération et sessions"],
    idQuestions: [
      { area: 0, q: "Réutilisez-vous le même mot de passe sur plusieurs comptes ?", options: ["Jamais : unique par compte via gestionnaire", "Parfois, sur des comptes sans valeur", "Oui, un ou deux pour presque tout"], fix: "Passez chaque compte dans un gestionnaire avec mot de passe unique ; commencez par courrier et banque, les clés de tout." },
      { area: 1, q: "Double facteur (2FA) sur courrier, banque, comptes clés ?", options: ["Partout, application d'authentification ou clé de sécurité", "Sur certains, ou SMS seulement", "Non activé"], fix: "Activez le 2FA par application d'abord sur courrier et banque ; codes de récupération imprimés en lieu sûr." },
      { area: 1, q: "Utilisez-vous des passkeys quand ils existent ?", options: ["Oui, sur les comptes principaux", "Sur un ou deux comptes", "Non, mots de passe seulement"], fix: "Activez les passkeys sur Google/Apple/Microsoft et banque quand proposés ; ils résistent au phishing et ne fuient pas d'une base." },
      { area: 2, q: "Clés API et jetons : durée de vie et stockage ?", options: ["Courte durée, portée étroite, coffre à secrets", "Longue durée mais stockés sûrement", "Permanents, en fichiers, chats ou code"], fix: "Remplacez les clés permanentes par des jetons éphémères à portée étroite en coffre à secrets, jamais en fichiers plats, et faites-les tourner." },
      { area: 3, q: "Comptes partagés avec un mot de passe pour plusieurs personnes ?", options: ["Non, chacun le sien", "Un ou deux pour famille/équipe", "Plusieurs comptes partagés"], fix: "Donnez à chacun son compte et ses droits ; un compte partagé, c'est une fuite qui ouvre la porte à tous sans responsabilité." },
      { area: 4, q: "Agents IA et automatisations : que peuvent-ils sans votre accord ?", options: ["Lire et suggérer seulement ; envoyer/supprimer/payer avec mon accord", "Un peu d'automatique, le dangereux avec accord", "Ils agissent librement sur mes comptes"], fix: "Réduisez chaque agent au moindre privilège : lecture par défaut, accord explicite avant envoi, suppression ou paiement, journal de chaque action." },
      { area: 4, q: "Compte administrateur sur ordinateur/téléphone : usage quotidien ?", options: ["Compte normal au quotidien, admin au besoin", "Surtout admin, prudemment", "Toujours admin, tout ouvert"], fix: "Travaillez au quotidien en utilisateur normal ; un malware hérite de vos droits, gardez-les minimaux." },
      { area: 5, q: "Récupération : courrier/numéro de récupération et codes ?", options: ["À jour, codes en sécurité hors appareil", "Existent mais vieux, ou sur l'appareil", "Je ne sais pas"], fix: "Mettez à jour courrier/numéro de récupération et imprimez les codes loin de l'appareil ; la récupération est la porte dérobée préférée des attaquants." },
      { area: 5, q: "Sessions et appareils connectés : vérifiés ?", options: ["Vérifiés souvent, inconnus fermés", "Vérifiés une fois", "Jamais"], fix: "Vérifiez maintenant « appareils connectés » sur courrier et comptes clés et fermez l'inconnu ; une session volée contourne mot de passe et 2FA." },
      { area: 2, q: "Secrets en chats, courriers ou captures ?", options: ["Jamais : coffre/partage sûr", "Une ou deux fois", "Souvent"], fix: "N'envoyez jamais mots de passe ou clés par chat ou courrier ; partage du gestionnaire, et changez tout secret déjà envoyé." },
    ],
    idPlanTitle: "Plan de migration pas à pas",
    idPlanEmpty: "Répondez aux questions et votre plan priorisé apparaîtra ici.",
    idReset: "Réinitialiser", savedDevice: "Conservé sur cet appareil uniquement.",
    calcTitle: "3) Calculateur de coût par correction",
    calcSub: "La nouvelle mesure : le coût complet d'une correction, de la détection à la vérification. Vos chiffres montrent le coût annuel des incidents et ce qu'économisent automatisation, isolation et clés éphémères.",
    calcExample: "Valeurs d'exemple pour maison/petit bureau ; ajustez-les.",
    calcFields: ["Incidents/alertes par an", "Heures de travail par incident", "Coût par heure de travail (€)", "Heures d'arrêt par incident", "Coût par heure d'arrêt (€)", "Réduction de coût par automatisation (%)", "Coût d'automatisation par an (€)"],
    calcCurrent: "Votre coût annuel actuel", calcPerIncident: "Coût par correction",
    calcProjected: "Après automatisation, annuel", calcSavings: "Économie annuelle estimée",
    calcNote: "Estimation simple : (heures travail × tarif + heures arrêt × tarif) × incidents. Hors amendes, réputation, rançon ; compare des options, ne prédit pas exactement.",
    perYear: "/an",
    weatherTitle: "4) Météo des menaces",
    weatherSub: "Panneau de menaces daté, avec source et action protectrice par point. Au-delà de sept jours, il est marqué ancien, jamais présenté comme actuel.",
    weatherUpdated: "Mis à jour", weatherRefresh: "Actualiser depuis les sources",
    weatherRefreshing: "Collecte des sources…", weatherError: "Actualisation échouée ; dernier panneau vérifié affiché.",
    weatherSnapshot: "Source la plus ancienne de ce panneau sélectionné", weatherStale: "Note : ce panneau est ancien et n’est pas une mise à jour en direct ; vérifiez les sources avant de vous y fier.", weatherStaleShort: "Ancien panneau", weatherLoading: "Chargement de la météo des menaces…", weatherOldestSource: "Source la plus ancienne", weatherOwnerOnly: "L’actualisation depuis les sources est réservée au propriétaire ; les visiteurs voient le dernier panneau vérifié avec sa date.",
    weatherAction: "À faire cette semaine", weatherSource: "Source",
    categories: { phishing: "Phishing par IA", ransomware: "Rançongiciels", supply_chain: "Attaques de chaîne d'approvisionnement" },
    severity: { low: "Calme", medium: "Instable", high: "Tempête" },
    seed: [
      {
        category: "phishing", severity: "high",
        title: "Faux courriers de paie et primes au sommet",
        summary: "Le phishing de fin d'année a culminé la première semaine de décembre 2026, et les faux avis de paie, primes et avantages en formaient 60,8 %, selon KnowBe4. L'IA a supprimé les fautes qui trahissaient ces courriers, et certains leurres contournent la connexion en deux étapes via des pages relais.",
        action: "Tout message sur paie, primes ou changement de compte : vérifiez dans l'application officielle ou demandez directement à votre service ; ne vous connectez jamais depuis le lien. Activez les passkeys quand ils existent.",
        sourceName: "KnowBe4 Threat Lab (via CyberTTak)",
        sourceUrl: "https://cyberttak.com/news/fake-bonus-emails-peak-in-december-how-to-spot-ai-phishing-7fd8982c",
        sourceDate: "2026-12-15",
      },
      {
        category: "ransomware", severity: "high",
        title: "Coup européen contre le gang Akira — danger persistant",
        summary: "Le 9 décembre 2026, une opération Europol a saisi plus de 300 serveurs du gang de rançongiciel Akira, lié à plus de 12 000 victimes et 355 millions d'euros extorqués depuis 2023. Les opérateurs principaux n'ont pas été arrêtés et l'entrée habituelle marche toujours : VPN et pare-feu sans double facteur.",
        action: "Activez aujourd'hui le double facteur sur VPN, routeur et tout accès distant, et testez la restauration d'une sauvegarde déconnectée du réseau.",
        sourceName: "Europol / Security Affairs",
        sourceUrl: "https://securityaffairs.com/205549/cyber-crime/akira-ransomware-gang-disrupted-one-arrest-and-eur-3-million-seized.html",
        sourceDate: "2026-12-14",
      },
      {
        category: "supply_chain", severity: "high",
        title: "Un outil de mise à jour de confiance détourné pour voler des identifiants",
        summary: "Microsoft a documenté le 14 décembre 2026 une attaque de chaîne d'approvisionnement via l'outil de mise à jour du logiciel allemand DEUTZ SerDia les 2–3 décembre : plus de 1 000 appareils dans des centaines d'organisations, script voleur d'identifiants révisé et renvoyé sept fois en moins de deux heures, cohérent avec des outils d'agents IA.",
        action: "Mettez à jour les logiciels uniquement depuis le site officiel du fabricant, limitez les droits des outils de maintenance et faites tourner clés API et mots de passe si un appareil a reçu une mise à jour suspecte.",
        sourceName: "Microsoft Threat Intelligence",
        sourceUrl: "https://www.microsoft.com/en-us/security/blog/2026/12/14/agentic-offensive-framework-used-software-supply-chain-attack-affecting-hundreds/",
        sourceDate: "2026-12-14",
      },
    ],
    bpTitle: "5) Plan de maison Zero-Trust",
    bpSub: "Ne faites confiance à aucun appareil parce qu'il est chez vous. Divisez le réseau en zones isolées et vérifiez chaque connexion ; un appareil compromis reste seul.",
    bpInternet: "Internet", bpRouter: "Routeur / pare-feu — vérifie chaque connexion",
    bpZones: [
      { name: "Zone de confiance", detail: "Votre téléphone et ordinateur seulement" },
      { name: "Zone familiale", detail: "Appareils des enfants et habituels" },
      { name: "Zone invités", detail: "Visiteurs, internet seulement" },
      { name: "Zone objets connectés", detail: "TV, caméras, imprimante isolées" },
      { name: "Zone travail", detail: "Ordinateur de travail seul" },
    ],
    bpChecklist: [
      { title: "Wi-Fi invités séparé activé", detail: "Invités sur leur Wi-Fi sans voir vos appareils, autre mot de passe." },
      { title: "Objets connectés isolés (IoT)", detail: "TV, caméras, imprimante en réseau/VLAN isolé ou isolation client." },
      { title: "Routeur durci", detail: "Mot de passe admin fort et unique, WPA3, WPS/UPnP/gestion distante éteints." },
      { title: "Filtrage DNS", detail: "DNS bloquant domaines de phishing et publicité (Pi-hole ou service de filtrage) pour toute la maison." },
      { title: "Passkeys pour la famille", detail: "Passkeys sur courrier, banque et comptes principaux de chacun." },
      { title: "Sauvegardes 3-2-1", detail: "3 copies, 2 supports différents, 1 hors site/hors ligne, restauration testée." },
      { title: "Mises à jour automatiques", detail: "Routeur, téléphones, ordinateurs et objets se mettent à jour seuls." },
      { title: "Inventaire des appareils", detail: "Liste des appareils de la maison ; contrôle mensuel des inconnus dans le routeur." },
      { title: "Compte séparé par personne", detail: "Pas de comptes partagés ; enfants en droits limités." },
      { title: "Plan de récupération imprimé", detail: "Codes de récupération, numéros de banque et étapes d'urgence sur papier en lieu sûr." },
    ],
    bpProgress: "{done} sur {total} faits", bpReset: "Réinitialiser",
  },
  tr: {
    labTitle: "Gelişmiş Savunma Laboratuvarı",
    labSub: "Saldırganın tek deliğe ihtiyacı var; savunan her zaman haklı olmalı. Bu yüzden saldırganı hızla kovalamıyoruz, savunmayı yeniden tasarlıyoruz: küçük saldırı yüzeyi, kısa ömürlü kimlikler, izolasyon, sürekli doğrulama. Tam bu korkular için beş pratik araç, yalnızca savunma, yalnızca kendi varlıklarınız için.",
    principles: ["Saldırı yüzeyini küçült", "Parolaları ve kalıcı anahtarları kaldır", "Kısa ömürlü sınırlı kimlikler", "Sistemleri izole et", "Sürekli doğrulama", "En az yetkili ajanlar"],
    scanTitle: "1) Saldırı Yüzeyi Tarayıcı",
    scanSub: "Kendi alanınızı kontrol edin: herkese açık DNS kayıtları (SPF, DMARC, DKIM), HTTPS sertifikası ve bitişi, güvenlik başlıkları. Port veya üçüncü taraf taramayız.",
    scanPlaceholder: "Alanınız, örn. bismarkvault.org",
    consent: "Bu benim alanım veya kontrol için açık iznim var",
    scanBtn: "Alanımı tara", scanBusy: "Taranıyor…", rescan: "Şimdi yeniden tara",
    scanNote: "Yalnızca herkese açık olanı okuruz: DNS-over-HTTPS ile DNS, herkese açık sertifika günlükleri ve HTTPS ana sayfası. Sonuçlar 6 saat önbellekte.",
    scanNeedConsent: "Önce alanın sizin olduğunu veya izniniz olduğunu onaylayın.",
    scanNeedDomain: "Size ait geçerli bir alan girin, örn. example.com — tek başına IP adresi burada taranamaz.",
    scanError: "Tarama şu an başarısız oldu. Alanı kontrol edip tekrar deneyin.",
    scoreLabel: "Saldırı yüzeyi puanı",
    grades: ["Güçlü", "Boşluklarla iyi", "Çalışma gerek", "Açıkta"],
    checkedAt: "Kontrol", cachedNote: "Yakın taramanın önbellek sonucu",
    certExpires: "Sertifika bitişi", evidence: "Kanıt",
    status: { pass: "İyi", warn: "İyileştir", fail: "Sorun", info: "Bilgi" },
    findings: {
      https: { title: "HTTPS kontrolü", fix: "TLS sertifikasını etkinleştirin ve siteyi yalnızca HTTPS ile sunun." },
      cert: { title: "HTTPS sertifikası ve geçerlilik", fix: "Bitmeden yenileyin, otomatik yenilemeyi (Let's Encrypt veya sağlayıcı) 30 gün uyarısıyla açın." },
      httpRedirect: { title: "HTTP, HTTPS'e yönlendiriyor", fix: "Her HTTP isteğini hemen HTTPS'e yönlendirin (301), veri asla açık yol almasın." },
      hsts: { title: "HSTS — tarayıcıları HTTPS'e zorla", fix: "Her alt alan HTTPS ile çalışınca Strict-Transport-Security: max-age=31536000; includeSubDomains ekleyin." },
      csp: { title: "CSP — betik enjeksiyonuna karşı içerik politikası", fix: "default-src 'self' ile başlayan Content-Security-Policy ekleyin, dikkatle genişletin, betiklerde unsafe-inline'dan kaçının." },
      contentType: { title: "Dosya türü tahminini engelle", fix: "X-Content-Type-Options: nosniff ekleyin." },
      frame: { title: "Sitenizin aldatıcı çerçevelenmesini engelle", fix: "Clickjacking'e karşı X-Frame-Options: SAMEORIGIN veya CSP frame-ancestors 'self' ekleyin." },
      referrer: { title: "Yönlendiren politikası (gizlilik)", fix: "Sayfa URL'leri dışa sızmasın diye Referrer-Policy: strict-origin-when-cross-origin ekleyin." },
      permissions: { title: "Tarayıcı izin politikası", fix: "Gerçekten gerekmedikçe kamera, mikrofon ve konumu kapatan Permissions-Policy ekleyin." },
      spf: { title: "SPF — sizin adınıza kim gönderebilir", fix: "Yalnızca posta sağlayıcılarınızla ve ~all yerine -all (sert) ile biten SPF yayımlayın; sahtecilik zorlaşır." },
      dmarc: { title: "DMARC — posta sahteciliği politikası", fix: "DMARC'yi p=none'dan p=quarantine ve p=reject'e adım adım yükseltin, önce raporlar için rua adresiyle." },
      dkim: { title: "DKIM — postanın kriptografik imzası", fix: "Sağlayıcınızda (IONOS/Google/Microsoft) DKIM açın ve açık anahtarı yayımlayın; özel seçici burada görünmez." },
      mx: { title: "Posta sunucuları (MX)", fix: "Alan posta alıyorsa MX kayıtlarını sağlayıcıda doğrulayın." },
      caa: { title: "CAA — sertifikanızı kim verebilir", fix: "Yalnızca sertifika otoritenize izin veren CAA ekleyin; sahte sertifika zorlaşır." },
      dnssec: { title: "DNSSEC — imzalı DNS kayıtları", fix: "Destekleniyorsa kayıtçıda DNSSEC açın, DNS cevapları sahteleştirilemesin." },
    },
    idTitle: "2) Kimlik ve Ajan Yetki Denetimi",
    idSub: "Parolalar, API anahtarları, paylaşılan hesaplar ve yapay zekâ ajan yetkileri hakkında dürüst cevap verin. Risk haritası ve passkey, kısa ömürlü belirteç ve en az yetkiye adım adım geçiş planı alırsınız. Cevaplar bu cihazda kalır.",
    idProgress: "{total} sorudan {done} cevaplandı",
    idRisk: "Kimlik ve yetki riski",
    idRiskLevels: ["Düşük", "Orta", "Yüksek"],
    idAreas: ["Parolalar", "Doğrulama ve passkey", "API anahtarları ve sırlar", "Paylaşılan hesaplar", "Ajan yetkileri", "Kurtarma ve oturumlar"],
    idQuestions: [
      { area: 0, q: "Aynı parolayı birden çok hesapta kullanıyor musunuz?", options: ["Asla: yöneticiyle her hesaba benzersiz", "Bazen, değersiz hesaplarda", "Evet, neredeyse her şeyde bir-iki parola"], fix: "Her hesabı benzersiz parolayla parola yöneticisine taşıyın; posta ve bankadan başlayın, her şeyin anahtarı onlar." },
      { area: 1, q: "Posta, banka, kritik hesaplarda iki faktör (2FA)?", options: ["Her yerde, doğrulayıcı uygulama veya güvenlik anahtarı", "Bazılarında veya yalnızca SMS", "Etkin değil"], fix: "Önce posta ve bankada doğrulayıcı uygulama 2FA açın; kurtarma kodlarını basılı güvenli yerde saklayın." },
      { area: 1, q: "Varsa passkey kullanıyor musunuz?", options: ["Evet, ana hesaplarda", "Bir-iki hesapta", "Hayır, yalnızca parola"], fix: "Google/Apple/Microsoft ve bankada sunuluyorsa passkey açın; kimlik avına direnir, veritabanından sızmaz." },
      { area: 2, q: "API anahtarları ve belirteçler: ömür ve saklama?", options: ["Kısa ömür, dar kapsam, sır kasasında", "Uzun ömür ama güvenli saklanıyor", "Kalıcı, dosya/sohbet/kodda"], fix: "Kalıcı anahtarları sır kasasında kısa ömürlü dar kapsamlı belirteçlerle değiştirin, düz dosyada asla, düzenli döndürün." },
      { area: 3, q: "Bir parolayla çok kişinin kullandığı paylaşılan hesaplar?", options: ["Hayır, herkesin kendi hesabı", "Aile/ekip için bir-iki tane", "Birçok paylaşılan hesap"], fix: "Herkese kendi hesabı ve yetkisi; paylaşılan hesap, bir sızıntının herkese kapı açması ve sorumluluksuzluk demek." },
      { area: 4, q: "Yapay zekâ ajanları ve otomasyonlar: onayınız olmadan ne yapabilir?", options: ["Yalnızca okur ve önerir; gönder/sil/öde onayımla", "Birazı otomatik, tehlikelisi onaylı", "Hesaplarımda özgürce davranırlar"], fix: "Her ajanı en az yetkiye indirin: varsayılan yalnızca okuma, gönderme/silme/ödemeden önce açık onay, her eylemin günlüğü." },
      { area: 4, q: "Bilgisayar/telefonda yönetici hesabı: günlük kullanım?", options: ["Günlük normal hesap, yönetici gerekince", "Çoğunlukla yönetici, dikkatle", "Her zaman yönetici, her şey açık"], fix: "Günlük normal kullanıcı çalışın; zararlı yazılım yetkilerinizi miras alır, en az tutun." },
      { area: 5, q: "Kurtarma: kurtarma postası/numarası ve kodlar?", options: ["Güncel, kodlar cihaz dışında güvenli", "Var ama eski veya cihazın kendisinde", "Bilmiyorum"], fix: "Kurtarma postası/numarasını güncelleyin, kodları basıp cihazdan uzakta saklayın; kurtarma saldırganın sevdiği arka kapıdır." },
      { area: 5, q: "Oturum açılmış cihazlar ve oturumlar: kontrol edildi mi?", options: ["Sık kontrol, yabancılar kapatılır", "Bir kez kontrol", "Asla"], fix: "Şimdi posta ve kritik hesaplarda «oturum açılmış cihazlar»a bakıp bilinmeyeni kapatın; çalınan oturum parola ve 2FA'yı atlar." },
      { area: 2, q: "Sohbet, posta veya ekran görüntüsünde sırlar?", options: ["Asla: kasa/güvenli paylaşım", "Bir-iki kez", "Sık sık"], fix: "Parola veya anahtarı sohbet/postayla asla göndermeyin; yönetici paylaşımı kullanın, önceden gönderilen her sırrı değiştirin." },
    ],
    idPlanTitle: "Adım adım geçiş planı",
    idPlanEmpty: "Soruları cevaplayın, öncelikli planınız burada görünsün.",
    idReset: "Cevapları sıfırla", savedDevice: "Yalnızca bu cihazda saklanır.",
    calcTitle: "3) Düzeltme Başına Maliyet Hesaplayıcı",
    calcSub: "Yeni ölçüt: bir düzeltmenin tespitten doğrulamaya tam maliyeti. Sayılarınız yıllık olay maliyetini ve otomasyon, izolasyon ve kısa ömürlü anahtarların tasarrufunu gösterir.",
    calcExample: "Değerler ev/küçük ofis örneğidir; kendinize uyarlayın.",
    calcFields: ["Yıllık olay/uyarı", "Olay başına çalışma saati", "Çalışma saati maliyeti (€)", "Olay başına kesinti saati", "Kesinti saati maliyeti (€)", "Otomasyonla maliyet düşüşü (%)", "Yıllık otomasyon maliyeti (€)"],
    calcCurrent: "Mevcut yıllık maliyetiniz", calcPerIncident: "Düzeltme başına maliyet",
    calcProjected: "Otomasyon sonrası yıllık", calcSavings: "Tahmini yıllık tasarruf",
    calcNote: "Basit tahmin: (çalışma saati × ücret + kesinti saati × ücret) × olay. Ceza, itibar, fidye hariç; seçenekleri karşılaştırır, kesin öngörmez.",
    perYear: "/yıl",
    weatherTitle: "4) Tehdit Havası",
    weatherSub: "Her madde için kaynak ve koruyucu eylem içeren tarihli tehdit paneli. Yedi günden eskiyse güncel gibi sunulmaz, eski olarak işaretlenir.",
    weatherUpdated: "Güncellendi", weatherRefresh: "Şimdi kaynaklardan güncelle",
    weatherRefreshing: "Kaynaklar toplanıyor…", weatherError: "Güncelleme başarısız; son doğrulanmış panel gösteriliyor.",
    weatherSnapshot: "Bu seçilmiş paneldeki en eski kaynak", weatherStale: "Not: Bu panel eskidir ve canlı güncelleme değildir; güvenmeden önce kaynakları kontrol edin.", weatherStaleShort: "Eski panel", weatherLoading: "Tehdit havası yükleniyor…", weatherOldestSource: "En eski kaynak", weatherOwnerOnly: "Kaynaklardan güncelleme yalnızca sahibine özeldir; ziyaretçiler tarihiyle son doğrulanmış paneli görür.",
    weatherAction: "Bu hafta yapın", weatherSource: "Kaynak",
    categories: { phishing: "Yapay zekâ kimlik avı", ransomware: "Fidye yazılımı", supply_chain: "Tedarik zinciri saldırıları" },
    severity: { low: "Sakin", medium: "Değişken", high: "Fırtına" },
    seed: [
      {
        category: "phishing", severity: "high",
        title: "Sahte maaş ve ikramiye postaları zirvede",
        summary: "Yıl sonu kimlik avı Aralık 2026'nın ilk haftasında zirve yaptı; sahte maaş, ikramiye ve yan hak bildirimleri KnowBe4'e göre %60,8'ini oluşturdu. Yapay zekâ bu postaları ele veren yazım hatalarını kaldırdı, bazı yemler ara sayfalarla iki adımlı girişi atlıyor.",
        action: "Maaş, ikramiye veya hesap değişikliği mesajı: resmi uygulamada doğrulayın veya biriminize doğrudan sorun; mesaj bağlantısından asla giriş yapmayın. Varsa passkey açın.",
        sourceName: "KnowBe4 Threat Lab (CyberTTak üzerinden)",
        sourceUrl: "https://cyberttak.com/news/fake-bonus-emails-peak-in-december-how-to-spot-ai-phishing-7fd8982c",
        sourceDate: "2026-12-15",
      },
      {
        category: "ransomware", severity: "high",
        title: "Akira çetesine Avrupa darbesi — tehlike bitmedi",
        summary: "9 Aralık 2026'da Europol operasyonu, 12.000'den çok mağdur ve 2023'ten beri 355 milyon avro gaspla bağlantılı Akira fidye çetesinin 300'den çok sunucusuna el koydu. Ana işletmeciler tutuklanmadı ve alışılmış giriş hâlâ çalışıyor: iki faktörsüz VPN ve güvenlik duvarı girişleri.",
        action: "Bugün VPN, yönlendirici ve her uzaktan erişimde iki faktör açın, ağdan kopuk bir yedeği geri yüklemeyi deneyin.",
        sourceName: "Europol / Security Affairs",
        sourceUrl: "https://securityaffairs.com/205549/cyber-crime/akira-ransomware-gang-disrupted-one-arrest-and-eur-3-million-seized.html",
        sourceDate: "2026-12-14",
      },
      {
        category: "supply_chain", severity: "high",
        title: "Güvenilen güncelleyici kimlik çalmak için ele geçirildi",
        summary: "Microsoft 14 Aralık 2026'da, Alman DEUTZ SerDia yazılımının güncelleyicisi üzerinden 2–3 Aralık'ta tedarik zinciri saldırısını belgeledi: yüzlerce kuruluşta 1.000'den çok cihaz, kimlik çalan betik iki saatten kısa sürede yedi kez gözden geçirilip yeniden gönderildi; ajan yapay zekâ araçlarıyla uyumlu.",
        action: "Yazılımı yalnızca üreticinin resmi sitesinden güncelleyin, bakım aracı yetkilerini sınırlayın, cihaz şüpheli güncelleme aldıysa API anahtarları ve parolaları döndürün.",
        sourceName: "Microsoft Threat Intelligence",
        sourceUrl: "https://www.microsoft.com/en-us/security/blog/2026/12/14/agentic-offensive-framework-used-software-supply-chain-attack-affecting-hundreds/",
        sourceDate: "2026-12-14",
      },
    ],
    bpTitle: "5) Zero-Trust Ev Planı",
    bpSub: "Bir cihaza evinizde diye güvenmeyin. Ağı izole bölgelere ayırın, her bağlantıyı doğrulayın; ele geçirilen cihaz yalnız kalır.",
    bpInternet: "İnternet", bpRouter: "Yönlendirici / güvenlik duvarı — her bağlantıyı doğrular",
    bpZones: [
      { name: "Güven bölgesi", detail: "Yalnızca telefonunuz ve bilgisayarınız" },
      { name: "Aile bölgesi", detail: "Çocuk ve düzenli cihazlar" },
      { name: "Misafir bölgesi", detail: "Ziyaretçiler, yalnızca internet" },
      { name: "Akıllı cihaz bölgesi", detail: "TV, kameralar, yazıcı izole" },
      { name: "İş bölgesi", detail: "İş bilgisayarı yalnız" },
    ],
    bpChecklist: [
      { title: "Ayrı misafir Wi-Fi açık", detail: "Misafirler cihazlarınızı göremeyen kendi Wi-Fi'larında, farklı parola." },
      { title: "Akıllı cihazlar izole (IoT)", detail: "TV, kameralar, yazıcı izole ağ/VLAN veya istemci izolasyonunda." },
      { title: "Yönlendirici sertleştirildi", detail: "Güçlü benzersiz yönetici parolası, WPA3, WPS/UPnP/uzaktan yönetim kapalı." },
      { title: "DNS filtreleme", detail: "Tüm ev için kimlik avı ve reklam alanlarını engelleyen DNS (Pi-hole veya filtre hizmeti)." },
      { title: "Aileye passkey", detail: "Herkesin posta, banka ve ana hesaplarında passkey." },
      { title: "3-2-1 yedekler", detail: "3 kopya, 2 farklı ortam, 1 ev dışı/çevrimdışı, geri yükleme denendi." },
      { title: "Otomatik güncellemeler", detail: "Yönlendirici, telefonlar, bilgisayarlar ve akıllı cihazlar kendini günceller." },
      { title: "Cihaz envanteri", detail: "Ev cihazları listesi; yönlendiricide aylık yabancı kontrolü." },
      { title: "Kişi başına ayrı hesap", detail: "Paylaşılan hesap yok; çocuklar sınırlı yetkide." },
      { title: "Basılı kurtarma planı", detail: "Kurtarma kodları, banka numaraları ve acil adımlar güvenli yerde kağıtta." },
    ],
    bpProgress: "{total} maddeden {done} tamam", bpReset: "Sıfırla",
  },
};

function fmt(template: string, vars: Record<string, number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ""));
}

function useLocalList(key: string, length: number, fill: boolean | number) {
  const [value, setValue] = useState<(boolean | number)[]>(() => {
    try {
      const raw = window.localStorage.getItem(key);
      const parsed: unknown = raw ? JSON.parse(raw) : null;
      if (Array.isArray(parsed)) {
        return Array.from({ length }, (_, i) => {
          const v = parsed[i];
          return typeof fill === "boolean" ? v === true : typeof v === "number" ? v : fill;
        });
      }
    } catch { /* private mode */ }
    return Array.from({ length }, () => fill);
  });
  useEffect(() => {
    try { window.localStorage.setItem(key, JSON.stringify(value)); } catch { /* ignore */ }
  }, [key, value]);
  return [value, setValue] as const;
}

const STATUS_STYLE: Record<string, string> = {
  pass: "text-[var(--ok)] border-[var(--ok)]",
  warn: "text-[var(--warn)] border-[var(--warn)]",
  fail: "text-[var(--danger)] border-[var(--danger)]",
  info: "text-[var(--dim)] border-[var(--border)]",
};
const SEV_STYLE: Record<string, string> = {
  low: "text-[var(--ok)] border-[var(--ok)]",
  medium: "text-[var(--warn)] border-[var(--warn)]",
  high: "text-[var(--danger)] border-[var(--danger)]",
};
const ZONE_ICONS = [Smartphone, Users, Wifi, Cpu, Lock];


/* Host-only normalization, mirroring the server: a pasted URL such as
   https://user@sub.example.co.uk:8443/path?x=1 scans sub.example.co.uk.
   Raw IPs, localhost/internal names, underscores and bare email addresses
   are rejected before the permission checkbox is consulted. */
function normalizeScanHost(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed || /\s/.test(trimmed)) return null;
  const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed);
  if (!hasScheme && !trimmed.startsWith("//")) {
    const authority = trimmed.split(/[/?#]/)[0] ?? "";
    if (authority.includes("@")) return null;
  }
  let hostname = "";
  try {
    const url = new URL(hasScheme ? trimmed : trimmed.startsWith("//") ? `https:${trimmed}` : `https://${trimmed}`);
    hostname = url.hostname.toLowerCase().replace(/\.$/, "");
  } catch {
    return null;
  }
  // www stays: it is the host the user asked to scan.
  if (hostname.length < 4 || hostname.length > 253) return null;
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(hostname) || hostname.includes(":") || hostname.includes("_")) return null;
  const labels = hostname.split(".");
  if (labels.length < 2) return null;
  if (!labels.every((l) => /^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/.test(l) && l.length <= 63)) return null;
  const tld = labels[labels.length - 1] ?? "";
  if (!/^[a-z]{2,}$/.test(tld) && !tld.startsWith("xn--")) return null;
  if (["local", "internal", "lan", "home", "corp", "intranet", "invalid", "test", "example"].includes(tld)) return null;
  if (hostname === "localhost" || hostname.endsWith(".localhost")) return null;
  return hostname;
}

type EvidenceText = {
  inherited: string; noSpf: string; noDmarc: string; noCaa: string; noMx: string;
  mayNotReceive: string; noDs: string; noSelector: string; customSelector: string;
  selectors: string; noAddress: string; noPublicDns: string; certNoResolve: string; httpsUnreachable: string; expires: string;
  days: string; validTls: string; noCert: string; notChecked: string; noHttps: string;
  servedNoRedirect: string; httpUnreachable: string; missing: string;
  framePresent: string; noFrame: string; dnssecPresent: string;
};
const EVIDENCE_TEXT: Record<AdvLang, EvidenceText> = {
  ar: { inherited: "موروث من", noSpf: "لا يوجد سجل SPF عند", noDmarc: "لا يوجد سجل DMARC عند", noCaa: "لا يوجد سجل CAA عند", noMx: "لا يوجد سجل MX عند", mayNotReceive: "قد لا يستقبل النطاق بريدًا", noDs: "لا يوجد سجل DS عند", noSelector: "لا يوجد محدّد DKIM شائع عند", customSelector: "قد يوجد محدّد خاص", selectors: "المحدّدات", noAddress: "لا يوجد سجل A/AAAA", noPublicDns: "لم تُرجع DNS العامة سجل A/AAAA لهذا المضيف", certNoResolve: "المضيف لا يُحلّ في DNS العامة، فلا شهادة يمكن تقديمها", httpsUnreachable: "تعذّر الوصول عبر HTTPS", expires: "تنتهي في", days: "يومًا", validTls: "شهادة TLS صالحة، وتاريخ الانتهاء غير موجود في سجل الشهادات", noCert: "لم يُعثر على شهادة صالحة", notChecked: "لم يُفحص", noHttps: "لا توجد استجابة HTTPS", servedNoRedirect: "يُقدَّم دون تحويل", httpUnreachable: "تعذّر الوصول عبر HTTP", missing: "مفقودة", framePresent: "توجيه frame-ancestors في CSP موجود", noFrame: "لا يوجد X-Frame-Options ولا frame-ancestors", dnssecPresent: "سجل DS / علم AD موجود" },
  en: { inherited: "Inherited from", noSpf: "No SPF record at", noDmarc: "No DMARC record at", noCaa: "No CAA record at", noMx: "No MX record at", mayNotReceive: "domain may not receive mail", noDs: "No DS record found at", noSelector: "No common DKIM selector found at", customSelector: "custom selector possible", selectors: "Selectors", noAddress: "No A/AAAA record", noPublicDns: "Public DNS returned no A/AAAA record for this host", certNoResolve: "Host does not resolve in public DNS, so no certificate can be presented", httpsUnreachable: "HTTPS unreachable", expires: "Expires", days: "days", validTls: "Valid TLS, expiry not in CT log", noCert: "No valid certificate found", notChecked: "Not checked", noHttps: "no HTTPS response", servedNoRedirect: "served without redirect", httpUnreachable: "HTTP unreachable", missing: "missing", framePresent: "CSP frame-ancestors present", noFrame: "No X-Frame-Options / frame-ancestors", dnssecPresent: "DS record / AD flag present" },
  de: { inherited: "Geerbt von", noSpf: "Kein SPF-Eintrag bei", noDmarc: "Kein DMARC-Eintrag bei", noCaa: "Kein CAA-Eintrag bei", noMx: "Kein MX-Eintrag bei", mayNotReceive: "Domain empfängt möglicherweise keine E-Mail", noDs: "Kein DS-Eintrag gefunden bei", noSelector: "Kein üblicher DKIM-Selektor gefunden bei", customSelector: "eigener Selektor möglich", selectors: "Selektoren", noAddress: "Kein A/AAAA-Eintrag", noPublicDns: "Öffentliches DNS lieferte keinen A/AAAA-Eintrag für diesen Host", certNoResolve: "Host löst im öffentlichen DNS nicht auf, daher kann kein Zertifikat vorgelegt werden", httpsUnreachable: "HTTPS nicht erreichbar", expires: "Läuft ab", days: "Tage", validTls: "Gültiges TLS, Ablauf nicht im CT-Protokoll", noCert: "Kein gültiges Zertifikat gefunden", notChecked: "Nicht geprüft", noHttps: "keine HTTPS-Antwort", servedNoRedirect: "ohne Weiterleitung ausgeliefert", httpUnreachable: "HTTP nicht erreichbar", missing: "fehlt", framePresent: "CSP frame-ancestors vorhanden", noFrame: "Kein X-Frame-Options / frame-ancestors", dnssecPresent: "DS-Eintrag / AD-Flag vorhanden" },
  es: { inherited: "Heredado de", noSpf: "Sin registro SPF en", noDmarc: "Sin registro DMARC en", noCaa: "Sin registro CAA en", noMx: "Sin registro MX en", mayNotReceive: "el dominio puede no recibir correo", noDs: "Sin registro DS en", noSelector: "Sin selector DKIM común en", customSelector: "selector personalizado posible", selectors: "Selectores", noAddress: "Sin registro A/AAAA", noPublicDns: "El DNS público no devolvió registro A/AAAA para este host", certNoResolve: "El host no se resuelve en el DNS público, así que no puede presentarse certificado", httpsUnreachable: "HTTPS no alcanzable", expires: "Caduca", days: "días", validTls: "TLS válido, caducidad no consta en el registro CT", noCert: "Sin certificado válido", notChecked: "No comprobado", noHttps: "sin respuesta HTTPS", servedNoRedirect: "servido sin redirección", httpUnreachable: "HTTP no alcanzable", missing: "ausente", framePresent: "frame-ancestors de CSP presente", noFrame: "Sin X-Frame-Options / frame-ancestors", dnssecPresent: "Registro DS / indicador AD presente" },
  fr: { inherited: "Hérité de", noSpf: "Aucun enregistrement SPF chez", noDmarc: "Aucun enregistrement DMARC chez", noCaa: "Aucun enregistrement CAA chez", noMx: "Aucun enregistrement MX chez", mayNotReceive: "le domaine ne reçoit peut-être pas d’e-mail", noDs: "Aucun enregistrement DS chez", noSelector: "Aucun sélecteur DKIM courant chez", customSelector: "sélecteur personnalisé possible", selectors: "Sélecteurs", noAddress: "Aucun enregistrement A/AAAA", noPublicDns: "Le DNS public n’a renvoyé aucun enregistrement A/AAAA pour cet hôte", certNoResolve: "L’hôte ne se résout pas dans le DNS public, aucun certificat ne peut être présenté", httpsUnreachable: "HTTPS inaccessible", expires: "Expire", days: "jours", validTls: "TLS valide, expiration absente du journal CT", noCert: "Aucun certificat valide", notChecked: "Non vérifié", noHttps: "aucune réponse HTTPS", servedNoRedirect: "servi sans redirection", httpUnreachable: "HTTP inaccessible", missing: "absent", framePresent: "frame-ancestors CSP présent", noFrame: "Aucun X-Frame-Options / frame-ancestors", dnssecPresent: "Enregistrement DS / indicateur AD présent" },
  tr: { inherited: "Şuradan miras", noSpf: "SPF kaydı yok:", noDmarc: "DMARC kaydı yok:", noCaa: "CAA kaydı yok:", noMx: "MX kaydı yok:", mayNotReceive: "alan e-posta almıyor olabilir", noDs: "DS kaydı bulunamadı:", noSelector: "Yaygın DKIM seçicisi bulunamadı:", customSelector: "özel seçici olabilir", selectors: "Seçiciler", noAddress: "A/AAAA kaydı yok", noPublicDns: "Genel DNS bu ana bilgisayar için A/AAAA kaydı döndürmedi", certNoResolve: "Ana bilgisayar genel DNS’te çözülmüyor, bu yüzden sertifika sunulamaz", httpsUnreachable: "HTTPS erişilemiyor", expires: "Bitiş", days: "gün", validTls: "Geçerli TLS, bitiş CT günlüğünde yok", noCert: "Geçerli sertifika bulunamadı", notChecked: "Kontrol edilmedi", noHttps: "HTTPS yanıtı yok", servedNoRedirect: "yönlendirmeden sunuluyor", httpUnreachable: "HTTP erişilemiyor", missing: "eksik", framePresent: "CSP frame-ancestors var", noFrame: "X-Frame-Options / frame-ancestors yok", dnssecPresent: "DS kaydı / AD bayrağı var" },
};

/* Server evidence templates are localized here; literal DNS records and
   header values stay verbatim. */
function localizeEvidence(evidence: string, lang: AdvLang): string {
  const t = EVIDENCE_TEXT[lang];
  const inherited = evidence.match(/^inherited from ([^·]+) · (.+)$/);
  if (inherited) return `${t.inherited} ${inherited[1]?.trim()} · ${localizeEvidence(inherited[2] ?? "", lang)}`;
  let m: RegExpMatchArray | null;
  if ((m = evidence.match(/^no SPF record at (.+)$/))) return `${t.noSpf} ${m[1]}`;
  if ((m = evidence.match(/^no DMARC record at (.+)$/))) return `${t.noDmarc} ${m[1]}`;
  if ((m = evidence.match(/^no CAA record at (.+)$/))) return `${t.noCaa} ${m[1]}`;
  if ((m = evidence.match(/^no MX record at (.+) \(domain may not receive mail\)$/))) return `${t.noMx} ${m[1]} (${t.mayNotReceive})`;
  if ((m = evidence.match(/^no DS record found at (.+)$/))) return `${t.noDs} ${m[1]}`;
  if ((m = evidence.match(/^no common selector found at (.+) \(custom selector possible\)$/))) return `${t.noSelector} ${m[1]} (${t.customSelector})`;
  if ((m = evidence.match(/^selectors: (.+)$/))) return `${t.selectors}: ${m[1]}`;
  if (evidence === "no A/AAAA record") return t.noAddress;
  if (evidence === "public DNS returned no A/AAAA record for this host") return t.noPublicDns;
  if (evidence === "host does not resolve in public DNS, so no certificate can be presented") return t.certNoResolve;
  if (evidence === "HTTPS unreachable") return t.httpsUnreachable;
  if ((m = evidence.match(/^expires (\d{4}-\d{2}-\d{2}) \((\d+)d\)$/))) return `${t.expires} ${m[1]} (${m[2]} ${t.days})`;
  if (evidence === "valid TLS, expiry not in CT log") return t.validTls;
  if (evidence === "no valid certificate found") return t.noCert;
  if (evidence === "not checked") return t.notChecked;
  if (evidence === "not checked (no HTTPS response)") return `${t.notChecked} (${t.noHttps})`;
  if ((m = evidence.match(/^HTTP (\d+) served without redirect$/))) return `HTTP ${m[1]} ${t.servedNoRedirect}`;
  if (evidence === "HTTP unreachable") return t.httpUnreachable;
  if ((m = evidence.match(/^([a-z-]+) missing$/))) return `${m[1]} ${t.missing}`;
  if (evidence === "CSP frame-ancestors present") return t.framePresent;
  if (evidence === "no X-Frame-Options / frame-ancestors") return t.noFrame;
  if (evidence === "DS record / AD flag present") return t.dnssecPresent;
  return evidence;
}

export function ShieldAdvanced({ lang }: { lang: AdvLang }) {
  const t = S[lang];
  const queryClient = useQueryClient();
  const money = useMemo(() => ({
    // One amount shape in every language: 1.480,00 € (regular space).
    format: (value: number) => new Intl.NumberFormat("de-DE", {
      style: "currency", currency: "EUR", minimumFractionDigits: 2, maximumFractionDigits: 2,
    }).format(value).replace(/\u00a0/g, " "),
  }), [lang]);
  const dateFmt = useMemo(() => ({
    format: (value: Date) => {
      const pad = (n: number) => String(n).padStart(2, "0");
      return `${pad(value.getUTCDate())}.${pad(value.getUTCMonth() + 1)}.${value.getUTCFullYear()}`;
    },
  }), []);

  // 1) Attack surface scanner
  const [domain, setDomain] = useState("");
  const [consent, setConsent] = useState(false);
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [scanError, setScanError] = useState("");
  const scanMut = useMutation({
    mutationFn: (args: { refresh: boolean; host: string }) =>
      api.scanAttackSurface({ domain: args.host, consent: true, refresh: args.refresh }),
    onSuccess: (data) => { setScanResult(data); setScanError(""); },
    onError: (e) => { setScanResult(null); setScanError(e instanceof Error && /valid domain|نطاقًا صحيحًا/.test(e.message) ? t.scanNeedDomain : t.scanError); },
  });
  function submitScan(refresh: boolean) {
    // Validate the host first: a raw IP or invalid domain must produce the
    // domain error even before the permission checkbox is ticked.
    const host = normalizeScanHost(domain);
    if (!host) { setScanError(t.scanNeedDomain); return; }
    if (!consent) { setScanError(t.scanNeedConsent); return; }
    setDomain(host);
    setScanError("");
    scanMut.mutate({ refresh, host });
  }
  const grade = scanResult
    ? scanResult.score >= 85 ? t.grades[0] : scanResult.score >= 65 ? t.grades[1] : scanResult.score >= 40 ? t.grades[2] : t.grades[3]
    : "";

  // 2) Identity & agent audit (answers: -1 unanswered, 0 good, 1 mixed, 2 bad)
  const [answers, setAnswers] = useLocalList("bv-shield-identity", 10, -1);
  const answered = answers.filter((a) => a !== -1).length;
  const riskScore = answered === 0 ? 0 : Math.round(
    (answers.reduce<number>((sum, a) => sum + (a === -1 ? 0 : Number(a)), 0) / (answered * 2)) * 100,
  );
  const areaRisk = t.idAreas.map((_, area) => {
    const qs = t.idQuestions.map((q, i) => ({ q, i })).filter(({ q }) => q.area === area);
    const done = qs.filter(({ i }) => answers[i] !== -1);
    if (done.length === 0) return null;
    return Math.round((done.reduce((s, { i }) => s + Number(answers[i] ?? 0), 0) / (done.length * 2)) * 100);
  });
  const plan = t.idQuestions
    .map((q, i) => ({ q, a: Number(answers[i] ?? -1) }))
    .filter(({ a }) => a > 0)
    .sort((x, y) => y.a - x.a);

  // 3) Cost-per-remediation calculator
  const [calc, setCalc] = useState([6, 8, 60, 4, 250, 60, 1200]);
  const [incidents = 0, workHours = 0, workRate = 0, downHours = 0, downRate = 0, reduction = 0, autoCost = 0] = calc;
  const perIncident = workHours * workRate + downHours * downRate;
  const currentYear = perIncident * incidents;
  const projectedYear = currentYear * (1 - Math.min(95, Math.max(0, reduction)) / 100) + autoCost;
  const savings = currentYear - projectedYear;

  // 4) Threat weather (curated seed, refreshable from live sources)
  const weatherQuery = useQuery({
    queryKey: ["threat-weather", lang],
    queryFn: () => api.getThreatWeather({ language: lang }),
  });
  const [weatherError, setWeatherError] = useState("");
  const weatherMut = useMutation({
    mutationFn: () => api.refreshThreatWeather({ language: lang }),
    onSuccess: async () => {
      setWeatherError("");
      await queryClient.invalidateQueries({ queryKey: ["threat-weather", lang] });
    },
    onError: () => setWeatherError(t.weatherError),
  });
  const livePanel: ThreatPanel | null = weatherQuery.data?.panel ?? null;
  const canRefreshWeather = weatherQuery.data?.canRefresh === true;
  const rawWeatherItems = livePanel ? livePanel.items : t.seed;
  const seenWeather = new Set<string>();
  const weatherItems = rawWeatherItems.filter((item) => {
    const key = `${item.category}|${item.title.trim().toLowerCase()}|${item.summary.trim().toLowerCase()}`;
    if (seenWeather.has(key) || [...seenWeather].some((k) => k.startsWith(`${item.category}|`))) return false;
    seenWeather.add(key); return true;
  });
  const validSourceDates = weatherItems.map((item) => item.sourceDate).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && Number.isFinite(Date.parse(`${d}T00:00:00Z`))).sort();
  const oldestSource = validSourceDates[0] ?? "";
  const weatherDate = oldestSource ? `${oldestSource}T00:00:00.000Z` : (livePanel?.updatedAt ?? "2026-12-15T00:00:00.000Z");
  const weatherIsStale = !oldestSource || validSourceDates.length < weatherItems.length || !Number.isFinite(Date.parse(weatherDate)) || Date.now() - Date.parse(weatherDate) > 7 * 86400000 || validSourceDates.some((d) => Date.parse(`${d}T00:00:00Z`) > Date.now() + 86400000);

  // 5) Zero-trust blueprint checklist
  const [bpChecks, setBpChecks] = useLocalList("bv-shield-zerotrust", 10, false);
  const bpDone = bpChecks.filter((c) => c === true).length;

  const sectionCls = "mt-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-6";
  const h3Cls = "flex items-center gap-2 text-lg font-bold";
  const subCls = "mt-1 text-sm leading-relaxed text-[var(--dim)]";

  return (
    <div>
      {/* Lab intro */}
      <section data-guide="shield-lab" aria-label={t.labTitle} className="mt-8 rounded-3xl border-2 border-[var(--accent)] bg-[var(--surface)] p-4 sm:p-6">
        <h3 className="font-display flex items-center gap-2 text-2xl font-bold">
          <Radar size={24} className="text-[var(--accent)]" aria-hidden /> {t.labTitle}
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">{t.labSub}</p>
        <ModuleNote id="shieldLab" lang={lang} />
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {t.principles.map((p) => (
            <li key={p} className="rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--accent)]">{p}</li>
          ))}
        </ul>
      </section>

      {/* 1) Attack surface scanner */}
      <section aria-label={t.scanTitle} className={sectionCls}>
        <h3 className={h3Cls}><Globe size={20} className="text-[var(--accent)]" aria-hidden /> {t.scanTitle}</h3>
        <p className={subCls}>{t.scanSub}</p>
        <ModuleNote id="scan" lang={lang} />
        <div className="mt-4 space-y-3">
          <input
            {...FIELDS.scanAttackSurface.domain}
            type="text" inputMode="url" value={domain}
            onChange={(e) => { setDomain(e.target.value); setScanResult(null); setScanError(""); }} onKeyDown={(e) => { if (e.key === "Enter") submitScan(false); }}
            placeholder={t.scanPlaceholder} aria-label={t.scanTitle}
            autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} dir="ltr"
            className="w-full rounded-full border border-[var(--border)] bg-[var(--surface2)] px-4 py-2.5 text-base text-[var(--text)]"
          />
          <label className="flex cursor-pointer items-start gap-2.5 text-sm font-semibold">
            <input type="checkbox" checked={consent} onChange={(e) => { setConsent(e.target.checked); if (!e.target.checked) setScanResult(null); }}
              aria-label={t.consent} className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--accent)]" />
            {t.consent}
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => submitScan(Boolean(scanResult))} disabled={scanMut.isPending} data-testid="bv-scan-domain"
              className="flex items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-6 py-3 text-base font-bold text-[var(--on-accent)] disabled:opacity-60">
              {scanResult ? <RefreshCw size={18} aria-hidden /> : <Radar size={18} aria-hidden />} {scanMut.isPending ? t.scanBusy : scanResult ? t.rescan : t.scanBtn}
            </button>
          </div>
          <p className="text-xs leading-relaxed text-[var(--dim)]">{t.scanNote}</p>
          {scanError && <p role="alert" className="text-sm font-semibold text-[var(--danger)]">{scanError}</p>}
        </div>
        {scanResult && (
          <div className="mt-5" aria-live="polite">
            <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-[var(--surface2)] p-4">
              <div className="relative h-20 w-20 shrink-0" role="img" aria-label={`${t.scoreLabel}: ${scanResult.score}`}>
                <svg viewBox="0 0 80 80" className="h-20 w-20 -rotate-90">
                  <circle cx="40" cy="40" r="34" fill="none" stroke="var(--border)" strokeWidth="8" />
                  <circle cx="40" cy="40" r="34" fill="none"
                    stroke={scanResult.score >= 65 ? "var(--ok)" : scanResult.score >= 40 ? "var(--warn)" : "var(--danger)"}
                    strokeWidth="8" strokeLinecap="round"
                    strokeDasharray={`${(scanResult.score / 100) * 213.6} 213.6`} />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-lg font-bold" dir="ltr">{scanResult.score}</span>
              </div>
              <div className="min-w-0">
                <p className="text-base font-bold">{t.scoreLabel}: {grade}</p>
                <p className="text-sm text-[var(--dim)]" dir="ltr">{scanResult.domain}{scanResult.organizationalDomain !== scanResult.domain ? ` · ${scanResult.organizationalDomain}` : ""}</p>
                <p className="mt-1 text-xs text-[var(--dim)]">
                  {t.checkedAt} {dateFmt.format(new Date(scanResult.checkedAt))}
                  {scanResult.cached ? ` · ${t.cachedNote}` : ""}
                  {scanResult.certExpiresAt ? ` · ${t.certExpires} ${dateFmt.format(new Date(scanResult.certExpiresAt))}` : ""}
                </p>
              </div>
            </div>
            <ul className="mt-4 space-y-2">
              {scanResult.findings.map((f) => {
                const copy = t.findings[f.id];
                return (
                  <li key={f.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface2)] p-3">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-bold">
                      {f.status === "pass" ? <Check size={15} className="text-[var(--ok)]" aria-hidden />
                        : f.status === "info" ? <Info size={15} className="text-[var(--dim)]" aria-hidden />
                        : f.status === "warn" ? <AlertTriangle size={15} className="text-[var(--warn)]" aria-hidden />
                        : <X size={15} className="text-[var(--danger)]" aria-hidden />}
                      {copy.title}
                      <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${STATUS_STYLE[f.status]}`}>{t.status[f.status]}</span>
                    </p>
                    <p className="mt-1 text-xs text-[var(--dim)]"><span>{t.evidence}: </span><bdi className="break-all">{localizeEvidence(f.evidence, lang)}</bdi></p>
                    {(f.status === "warn" || f.status === "fail") && (
                      <p className="mt-1.5 text-sm leading-relaxed">{copy.fix}</p>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </section>

      {/* 2) Identity & agent permission audit */}
      <section aria-label={t.idTitle} className={sectionCls}>
        <h3 className={h3Cls}><Fingerprint size={20} className="text-[var(--accent)]" aria-hidden /> {t.idTitle}</h3>
        <p className={subCls}>{t.idSub}</p>
        <ModuleNote id="identity" lang={lang} />
        <div className="bv-identity-summary mt-4 flex flex-wrap items-center gap-4 rounded-2xl bg-[var(--surface2)] p-4">
          <div>
            <p className="text-3xl font-bold" dir="ltr">{answered === 0 ? "—" : `${riskScore}%`}</p>
            <p className="text-xs text-[var(--dim)]">{t.idRisk}</p>
          </div>
          <div className="min-w-40 flex-1">
            <p className="text-sm font-semibold">
              {fmt(t.idProgress, { done: answered, total: 10 })}
              {answered > 0 && <> · {riskScore >= 60 ? t.idRiskLevels[2] : riskScore >= 30 ? t.idRiskLevels[1] : t.idRiskLevels[0]}</>}
            </p>
            <ul className="mt-2 space-y-1.5">
              {t.idAreas.map((area, i) => (
                <li key={area} className="bv-identity-area flex items-center gap-2 text-xs">
                  <span className="bv-area-label font-semibold">{area}</span>
                  <span className={`bv-risk-track h-2.5 flex-1 overflow-hidden rounded-full${(areaRisk[i] ?? 0) === 0 ? " is-empty" : ""}`} dir="ltr" role="img" aria-label={`${area}: ${areaRisk[i] ?? 0}%`}>
                    <span className={`bv-risk-fill block h-full rounded-full ${(areaRisk[i] ?? 0) >= 60 ? "is-high" : (areaRisk[i] ?? 0) >= 30 ? "is-medium" : "is-low"}`}
                      style={{ width: `${Math.min(100, Math.max(0, areaRisk[i] ?? 0))}%` }} />
                  </span>
                  <span className="w-10 shrink-0 text-[var(--dim)]" dir="ltr">{areaRisk[i] === null || areaRisk[i] === undefined ? "—" : `${areaRisk[i]}%`}</span>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-[11px] text-[var(--dim)]">{t.savedDevice}</p>
          </div>
          <button type="button" onClick={() => setAnswers(Array.from({ length: 10 }, () => -1))}
            className="rounded-full border border-[var(--border)] px-3 py-1.5 text-xs font-semibold text-[var(--dim)]">
            {t.idReset}
          </button>
        </div>
        <ol className="mt-4 space-y-4">
          {t.idQuestions.map((q, i) => (
            <li key={q.q}>
              <p className="text-sm font-bold"><span dir="ltr">{i + 1}.</span> {q.q}</p>
              <div className="mt-2 grid gap-1.5 sm:grid-cols-3" role="group" aria-label={q.q}>
                {q.options.map((opt, oi) => (
                  <button key={opt} type="button" aria-pressed={answers[i] === oi}
                    onClick={() => setAnswers((prev) => prev.map((a, j) => (j === i ? oi : a)))}
                    className={`rounded-2xl border p-2.5 text-start text-xs leading-relaxed ${
                      answers[i] === oi
                        ? oi === 0 ? "border-[var(--ok)] bg-[var(--accent-soft)] font-bold"
                          : oi === 1 ? "border-[var(--warn)] bg-[var(--accent-soft)] font-bold"
                          : "border-[var(--danger)] bg-[var(--accent-soft)] font-bold"
                        : "border-[var(--border)] bg-[var(--surface2)]"
                    }`}>
                    {answers[i] === oi ? "✓ " : ""}{opt}
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ol>
        <h4 className="mt-6 flex items-center gap-2 text-base font-bold">
          <KeyRound size={17} className="text-[var(--accent)]" aria-hidden /> {t.idPlanTitle}
        </h4>
        {plan.length === 0 ? (
          <p className="mt-2 text-sm text-[var(--dim)]">{answered === 10 ? "✓" : t.idPlanEmpty}</p>
        ) : (
          <ol className="mt-3 space-y-2">
            {plan.map(({ q }, i) => (
              <li key={q.q} className="flex items-start gap-3 rounded-2xl bg-[var(--surface2)] p-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-xs font-bold text-[var(--on-accent)]" dir="ltr">{i + 1}</span>
                <p className="text-sm leading-relaxed">{q.fix}</p>
              </li>
            ))}
          </ol>
        )}
      </section>

      {/* 3) Cost-per-remediation calculator */}
      <section aria-label={t.calcTitle} className={sectionCls}>
        <h3 className={h3Cls}><Calculator size={20} className="text-[var(--accent)]" aria-hidden /> {t.calcTitle}</h3>
        <p className={subCls}>{t.calcSub}</p>
        <ModuleNote id="calculator" lang={lang} />
        <p className="mt-1 text-xs text-[var(--dim)]">{t.calcExample}</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {t.calcFields.map((label, i) => (
            <label key={label} className="block">
              <span className="text-xs font-semibold text-[var(--dim)]">{label}</span>
              <input type="number" inputMode="decimal" min={0} max={i === 5 ? 95 : 1000000}
                value={calc[i] ?? 0} aria-label={label}
                onChange={(e) => {
                  const v = Math.max(0, Number(e.target.value) || 0);
                  setCalc((prev) => prev.map((c, j) => (j === i ? v : c)));
                }}
                dir="ltr"
                className="mt-1 w-full rounded-2xl border border-[var(--border)] bg-[var(--surface2)] px-3 py-2.5 text-base text-[var(--text)]" />
            </label>
          ))}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {([
            [t.calcPerIncident, perIncident, ""],
            [t.calcCurrent, currentYear, t.perYear],
            [t.calcProjected, projectedYear, t.perYear],
            [t.calcSavings, savings, t.perYear],
          ] as const).map(([label, value, suffix], i) => (
            <div key={label} className={`rounded-2xl p-3 text-center ${i === 3 ? "border border-[var(--accent)] bg-[var(--accent-soft)]" : "bg-[var(--surface2)]"}`}>
              <p className={`text-lg font-bold sm:text-xl ${i === 3 && value < 0 ? "text-[var(--danger)]" : ""}`} dir="ltr">
                <bdi dir="ltr" className="bv-money">{money.format(value)}</bdi><span className="text-xs font-normal text-[var(--dim)]">{suffix}</span>
              </p>
              <p className="mt-0.5 text-xs text-[var(--dim)]">{label}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-[var(--dim)]">
          <Wallet size={14} className="mt-0.5 shrink-0 text-[var(--accent)]" aria-hidden /> {t.calcNote}
        </p>
      </section>

      {/* 4) Threat weather */}
      <section aria-label={t.weatherTitle} className={sectionCls}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className={h3Cls}><CloudLightning size={20} className="text-[var(--accent)]" aria-hidden /> {t.weatherTitle}</h3>
          {!weatherQuery.isPending && weatherIsStale && <span className="rounded-full border border-[var(--warn)] px-2.5 py-1 text-[11px] font-bold text-[var(--warn)]">{t.weatherStaleShort}</span>}
          {canRefreshWeather && (
            <button type="button" onClick={() => weatherMut.mutate()} disabled={weatherMut.isPending}
              className="flex items-center gap-1.5 rounded-full border border-[var(--accent)] px-3 py-1.5 text-xs font-bold text-[var(--accent)] disabled:opacity-60">
              <RefreshCw size={13} aria-hidden /> {weatherMut.isPending ? t.weatherRefreshing : t.weatherRefresh}
            </button>
          )}
        </div>
        <p className={subCls}>{t.weatherSub}</p>
        <ModuleNote id="threatWeather" lang={lang} />
        {weatherQuery.isPending ? (
          <p role="status" aria-busy="true" className="bv-weather-loading mt-3 rounded-xl border border-[var(--border)] p-3 text-sm font-semibold text-[var(--dim)]">{t.weatherLoading}</p>
        ) : (
          <>
        <p className="mt-1 text-xs text-[var(--dim)]">{livePanel ? <>{t.weatherUpdated}: <span dir="ltr">{dateFmt.format(new Date(livePanel.updatedAt))}</span> · {t.weatherOldestSource}: <span dir="ltr">{oldestSource ? dateFmt.format(new Date(weatherDate)) : "—"}</span></> : <>{t.weatherSnapshot}: <span dir="ltr">{dateFmt.format(new Date(weatherDate))}</span></>}</p>
        {weatherIsStale && <p role="alert" className="mt-2 rounded-xl border-2 border-[var(--warn)] p-3 text-sm font-bold text-[var(--warn)]">{t.weatherStale}</p>}
        {!canRefreshWeather && <p className="mt-2 text-xs leading-relaxed text-[var(--dim)]">{t.weatherOwnerOnly}</p>}
        {(weatherError || weatherQuery.isError) && <p className="mt-2 text-sm font-semibold text-[var(--warn)]">{weatherError || t.weatherError}</p>}
        {weatherIsStale ? (
          <details className="bv-threat-stale-details mt-3">
            <summary className="min-h-11 cursor-pointer rounded-xl border border-[var(--warn)] px-3 py-2 text-sm font-bold text-[var(--warn)]">{t.weatherStaleShort} · {oldestSource ? dateFmt.format(new Date(weatherDate)) : "—"}</summary>
            <div className="mt-4 grid gap-3 lg:grid-cols-3">
          {weatherItems.map((item) => (
            <article key={item.category} className="flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface2)] p-4">
              <p className="flex flex-wrap items-center gap-2">
                <span className="bv-threat-category text-xs font-bold uppercase tracking-wide">{t.categories[item.category]}</span>
                <span className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${SEV_STYLE[item.severity]}`}>{t.severity[item.severity]}</span>
              </p>
              <h4 className="mt-2 text-base font-bold leading-snug">{spacePercents(item.title)}</h4>
              <p className="mt-1.5 flex-1 text-sm leading-relaxed text-[var(--dim)]">{spacePercents(item.summary.replace(/\u00a0/g, " ").replace(/€\s*([\d.,]+)/g, "$1 €").replace(/(\d[\d.,]*)€/g, "$1 €").replace(/([\d.,]+)\s*(?:EUR|يورو)\b/g, "$1 €"))}</p>
              <p className="mt-3 rounded-xl bg-[var(--surface)] p-2.5 text-sm leading-relaxed">
                <strong>{t.weatherAction}:</strong> {spacePercents(item.action)}
              </p>
              <p className="mt-3 text-xs text-[var(--dim)]">
                {t.weatherSource}:{" "}
                {item.sourceUrl ? (
                  <a href={item.sourceUrl} target="_blank" rel="noreferrer" className="font-semibold text-[var(--accent)] underline">
                    <bdi>{item.sourceName}</bdi> <ExternalLink size={11} className="inline" aria-hidden />
                  </a>
                ) : <bdi>{item.sourceName}</bdi>}
                {/^\d{4}-\d{2}-\d{2}$/.test(item.sourceDate) && Number.isFinite(Date.parse(`${item.sourceDate}T00:00:00Z`)) ? <> · <span dir="ltr">{dateFmt.format(new Date(`${item.sourceDate}T00:00:00Z`))}</span></> : null}
              </p>
            </article>
          ))}
            </div>
          </details>
        ) : (
          <div className="mt-4 grid gap-3 lg:grid-cols-3">
            {weatherItems.map((item) => (
              <article key={item.category} className="flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface2)] p-4">
                <p className="flex flex-wrap items-center gap-2">
                  <span className="bv-threat-category text-xs font-bold uppercase tracking-wide">{t.categories[item.category]}</span>
                  <span className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${SEV_STYLE[item.severity]}`}>{t.severity[item.severity]}</span>
                </p>
                <h4 className="mt-2 text-base font-bold leading-snug">{spacePercents(item.title)}</h4>
                <p className="mt-1.5 flex-1 text-sm leading-relaxed text-[var(--dim)]">{spacePercents(item.summary)}</p>
                <p className="mt-3 rounded-xl bg-[var(--surface)] p-2.5 text-sm leading-relaxed"><strong>{t.weatherAction}:</strong> {spacePercents(item.action)}</p>
                <p className="mt-3 text-xs text-[var(--dim)]">{t.weatherSource}: {item.sourceUrl ? <a href={item.sourceUrl} target="_blank" rel="noreferrer" className="font-semibold text-[var(--accent)] underline"><bdi>{item.sourceName}</bdi> <ExternalLink size={11} className="inline" aria-hidden /></a> : <bdi>{item.sourceName}</bdi>}{/^\d{4}-\d{2}-\d{2}$/.test(item.sourceDate) ? <> · <span dir="ltr">{dateFmt.format(new Date(`${item.sourceDate}T00:00:00Z`))}</span></> : null}</p>
              </article>
            ))}
          </div>
        )}
          </>
        )}
      </section>

      {/* 5) Zero-trust home blueprint */}
      <section aria-label={t.bpTitle} className={sectionCls}>
        <h3 className={h3Cls}><Network size={20} className="text-[var(--accent)]" aria-hidden /> {t.bpTitle}</h3>
        <p className={subCls}>{t.bpSub}</p>
        <ModuleNote id="blueprint" lang={lang} />
        <div className="mt-4">
          <div className="mx-auto w-fit rounded-full border border-[var(--border)] bg-[var(--surface2)] px-4 py-1.5 text-sm font-bold">
            <Globe size={14} className="me-1.5 inline text-[var(--accent)]" aria-hidden /> {t.bpInternet}
          </div>
          <div className="mx-auto h-5 w-0.5 bg-[var(--accent)]" aria-hidden />
          <div className="mx-auto w-fit max-w-full rounded-2xl border-2 border-[var(--accent)] bg-[var(--accent-soft)] px-4 py-2 text-center text-sm font-bold text-[var(--accent)]">
            <ShieldCheck size={15} className="me-1.5 inline" aria-hidden /> {t.bpRouter}
          </div>
          <div className="mx-auto h-5 w-0.5 bg-[var(--accent)]" aria-hidden />
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {t.bpZones.map((zone, i) => {
              const Icon = ZONE_ICONS[i] ?? Wifi;
              return (
                <li key={zone.name} className="rounded-2xl border border-[var(--border)] bg-[var(--surface2)] p-3 text-center">
                  <Icon size={20} className="mx-auto text-[var(--accent)]" />
                  <p className="mt-1.5 text-xs font-bold leading-snug">{zone.name}</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-[var(--dim)]">{zone.detail}</p>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-bold">{fmt(t.bpProgress, { done: bpDone, total: 10 })}</p>
          <button type="button" onClick={() => setBpChecks(Array.from({ length: 10 }, () => false))}
            className="rounded-full border border-[var(--border)] px-3 py-1.5 text-xs font-semibold text-[var(--dim)]">
            {t.bpReset}
          </button>
        </div>
        <div className="bv-risk-track mt-2 h-2.5 overflow-hidden rounded-full" dir="ltr" role="img" aria-label={fmt(t.bpProgress, { done: bpDone, total: 10 })}>
          <div className="bv-risk-fill is-progress h-full rounded-full" style={{ width: `${bpDone * 10}%` }} />
        </div>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {t.bpChecklist.map((item, i) => (
            <li key={item.title}>
              <label className={`flex h-full cursor-pointer items-start gap-3 rounded-2xl border p-3 ${
                bpChecks[i] === true ? "border-[var(--accent)] bg-[var(--accent-soft)]" : "border-[var(--border)] bg-[var(--surface2)]"
              }`}>
                <input type="checkbox" aria-label={item.title} checked={bpChecks[i] === true}
                  onChange={(e) => setBpChecks((prev) => prev.map((c, j) => (j === i ? e.target.checked : c)))}
                  className="mt-1 h-5 w-5 shrink-0 accent-[var(--accent)]" />
                <span>
                  <span className="block text-sm font-bold">{item.title}</span>
                  <span className="mt-0.5 block text-sm leading-relaxed text-[var(--dim)]">{spacePercents(item.detail)}</span>
                </span>
              </label>
            </li>
          ))}
        </ul>
        <p className="mt-3 flex items-center gap-2 text-xs text-[var(--dim)]">
          <DatabaseBackup size={14} className="text-[var(--accent)]" aria-hidden /> {t.savedDevice}
        </p>
      </section>
    </div>
  );
}
