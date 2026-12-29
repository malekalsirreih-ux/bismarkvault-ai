import { useEffect, useMemo, useState } from "react";
import { spacePercents } from "./display-text";
import { useMutation } from "@tanstack/react-query";
import {
Radar, Smartphone, Landmark, Building2, ShieldAlert, ShieldCheck, Ban,
Check, Copy, Siren, Search, FileWarning, ListChecks, EyeOff, PhoneCall,
FlaskConical, Scale, Archive, BellRing, Wrench,
} from "lucide-react";
import { actionFields } from "./runtime-client";
import type { Actions } from "../../server/src/actions";
import { api, type ApiResponse } from "./api";
import { AiConsentGate, hasAiConsent, useAiConsent } from "./AiConsent";
import { ModuleNote } from "./ModuleExplainer";

const FIELDS = actionFields<typeof Actions>();

export type BreachLang = "ar" | "en" | "de" | "es" | "fr" | "tr";
type Sector = "mobile" | "bank" | "gov";
type BreachResult = ApiResponse<typeof api, "analyzeBreach">;
type PatternId =
  | "failedLogin" | "loginSuccess" | "passwordReset" | "mfaChange" | "newDevice"
  | "forwarding" | "privilege" | "simChange" | "transfer" | "remoteAccess"
  | "malware" | "exfil" | "avDisabled" | "locationAnomaly";

interface BreachStrings {
  title: string; badge: string; sub: string; honest: string;
  sectors: Record<Sector, { name: string; desc: string }>;
  symptomsTitle: string; symptomsSub: string;
  symptoms: Record<Sector, string[]>;
  scoreLabel: string; scoreLevels: [string, string, string, string];
  scoreAdvice: [string, string, string, string];
  reset: string; savedNote: string;
  evidenceTitle: string; evidenceSub: string; evidencePh: string; contextPh: string;
  maskLabel: string; maskNote: string;
  localTitle: string; localNone: string; localLines: string; linesUnit: string;
  patterns: Record<PatternId, string>;
  analyzeBtn: string; analyzing: string; needInput: string; analyzeError: string;
  verdicts: Record<BreachResult["verdict"], string>;
  confidence: string; severityLabel: string;
  severities: Record<BreachResult["severity"], string>;
  likelyAttack: string; indicatorsTitle: string; benignTitle: string;
  containmentTitle: string; investigateTitle: string; preserveTitle: string;
  notifyTitle: string; doNotTitle: string; recoveryTitle: string;
  playbookTitle: string; playbookSub: string;
  playbook: Record<Sector, string[]>;
  emergency: Record<Sector, string>;
  progress: string; copyReport: string; copied: string;
  reportTitle: string; reportSector: string; reportSymptoms: string;
  reportLocal: string; reportVerdict: string; reportNone: string;
}

const S: Record<BreachLang, BreachStrings> = {
  ar: {
    title: "مركز كشف الاختراق",
    badge: "أداة دفاعية — لأصولك أو بإذن صريح فقط",
    sub: "هل جوالك أو حسابك البنكي أو نظام دائرتك مخترق؟ علّم الأعراض، الصق الأدلة التي تملكها، واحصل على درجة اشتباه وفرز ذكي وخطة احتواء وإبلاغ خطوة بخطوة.",
    honest: "بصدق: لا يستطيع متصفح فحص أنظمة بنك أو دائرة حكومية من الداخل، ولا يجوز ذلك دون إذن. هذه الأداة تكشف علامات الاختراق في جهازك وحسابك وسجلات تملكها أو أُذن لك بفحصها، وترشدك للاحتواء والإبلاغ الصحيح. في العمل: اتبع خطة الاستجابة للحوادث في جهتك أولًا، ولا تلصق بيانات أشخاص آخرين.",
    sectors: {
      mobile: { name: "الجوالات", desc: "هاتفك وحساباته وشريحته" },
      bank: { name: "البنوك", desc: "حسابك وبطاقاتك وتحويلاتك" },
      gov: { name: "الدوائر الحكومية", desc: "نظام جهة أنت مأذون بفحصه" },
    },
    symptomsTitle: "1) الأعراض — علّم ما لاحظته فعلًا",
    symptomsSub: "كل عرض له وزن بحسب خطورته. عرض ضعيف وحده غالبًا بريء؛ اجتماع علامات مستقلة هو ما يرفع الاشتباه.",
    symptoms: {
      mobile: [
        "جهاز أو جلسة دخول غريبة في حساب Apple/Google",
        "كلمة المرور أو التحقق بخطوتين أو بيانات الاسترداد تغيّرت دون علمي",
        "الشريحة فقدت الخدمة فجأة أو تغيّرت eSIM أو وصلتني رسائل من شركة الاتصالات",
        "تطبيقات أو ملفات تعريف (Profile/VPN/إدارة جهاز) لم أثبّتها، أو صلاحيات وصول غريبة",
        "رسائل أو مكالمات أُرسلت من هاتفي لم أجرِها، أو أصدقاء تلقوا رسائل غريبة مني",
        "مؤشر الكاميرا/الميكروفون يعمل وحده أو الشاشة تتحرك دون لمس",
        "بطارية تنفد وحرارة واستهلاك بيانات مرتفع دون تفسير",
        "نوافذ منبثقة وتحويلات لمواقع غريبة وتحذيرات فيروسات مزيفة",
        "شخص يعرف أمورًا خاصة موجودة في هاتفي فقط، أو يعرف مكاني دائمًا",
      ],
      bank: [
        "تحويلات أو مستفيدون جدد لم أجرِهم",
        "تنبيهات دخول/جهاز جديد/إعادة تعيين كلمة مرور لم أطلبها",
        "بيانات التواصل أو حدود التحويل أو الأوامر الدائمة تغيّرت دون علمي",
        "مدفوعات بطاقة مجهولة أو مبالغ تجريبية صغيرة غريبة",
        "طلبات تأكيد/TAN تصلني لعمليات لم أبدأها",
        "تطبيق البنك مقفل أو بيانات دخولي أصبحت فجأة غير صحيحة",
        "مكالمات/رسائل من «البنك» تطلب TAN أو تثبيت برنامج تحكم عن بُعد",
        "فقدت خدمة الشريحة ثم وصلتني تنبيهات بنكية غريبة",
        "كشوف أو خطابات بنكية لا تصلني، أو عنواني لدى البنك تغيّر",
      ],
      gov: [
        "دخول ناجح بعد محاولات فاشلة كثيرة، أو دخول من بلد/مكان مستحيل",
        "حساب مدير جديد أو صلاحيات واسعة مُنحت دون علم الإدارة",
        "قواعد تحويل بريد أو تفويض صندوق بريد لا يعرفها صاحب الحساب",
        "التحقق بخطوتين عُطّل/أُعيد تعيينه أو جلسات ورموز دخول شاذة",
        "مضاد الفيروسات/EDR عُطّل أو سجلات حُذفت أو فيها فجوات",
        "تنزيلات/رفع ضخم أو نقل بيانات لخارج الشبكة دون تفسير",
        "رسالة فدية أو ملفات أُعيدت تسميتها/شُفّرت",
        "دخول VPN في أوقات/بلدان غريبة أو حساب خامل عاد للنشاط",
        "مواطنون/زملاء يبلّغون عن رسائل تصيد من عناوين جهتنا",
      ],
    },
    scoreLabel: "درجة الاشتباه من الأعراض",
    scoreLevels: ["منخفضة", "تستحق المراقبة", "اشتباه عالٍ", "تصرّف الآن"],
    scoreAdvice: [
      "لا علامات قوية. حافظ على التحديثات والتحقق بخطوتين وراقب.",
      "علامات تستحق فحصًا هادئًا: راجع الجلسات والأجهزة والتنبيهات اليوم.",
      "اجتماع علامات خطرة: ابدأ الاحتواء في الأسفل واجمع الأدلة الآن.",
      "احتمال اختراق/احتيال جارٍ: نفّذ خطوات الطوارئ فورًا قبل أي تحليل.",
    ],
    reset: "تصفير", savedNote: "اختياراتك محفوظة على هذا الجهاز فقط.",
    evidenceTitle: "2) الأدلة — سجلات وتنبيهات وحركات",
    evidenceSub: "الصق ما تملكه: سجل دخول، تنبيهات أمان، رسائل مشبوهة، حركات بنكية، أو سجل نظام مأذون لك به. المسح الأول يعمل على جهازك فورًا دون إرسال.",
    evidencePh: "الصق الأدلة هنا… مثال: سطور سجل الدخول، نص تنبيه البنك، الحركات المشبوهة بأوقاتها",
    contextPh: "السياق: متى بدأ؟ ما الذي تغيّر قبلها (رابط ضغطته، مكالمة، تحديث، سفر)؟",
    maskLabel: "إخفاء البيانات الحساسة تلقائيًا قبل الإرسال للفرز الذكي",
    maskNote: "يُخفى IBAN والبريد والهاتف والأرقام الطويلة. راجع بنفسك أيضًا: لا تلصق كلمات مرور أو PIN أو TAN أبدًا، ولا بيانات أشخاص آخرين.",
    localTitle: "المسح المحلي الفوري (على جهازك)",
    localNone: "لم تُرصد أنماط معروفة في النص بعد. الصق أدلة أو أكمل بالأعراض فقط.",
    localLines: "سطرًا مطابقًا", linesUnit: "مرة",
    patterns: {
      failedLogin: "محاولات دخول فاشلة", loginSuccess: "دخول ناجح",
      passwordReset: "إعادة تعيين/تغيير كلمة مرور", mfaChange: "تغيير/تعطيل التحقق بخطوتين",
      newDevice: "جهاز/جلسة جديدة", forwarding: "تحويل/تفويض بريد",
      privilege: "صلاحيات مدير/حساب جديد", simChange: "تغيير شريحة/eSIM",
      transfer: "تحويل/دفع", remoteAccess: "تحكم عن بُعد",
      malware: "برمجيات خبيثة/فدية", exfil: "نقل/تنزيل بيانات ضخم",
      avDisabled: "تعطيل حماية/حذف سجلات", locationAnomaly: "موقع/بلد غريب",
    },
    analyzeBtn: "افرز الأدلة بالذكاء الاصطناعي", analyzing: "جارٍ الفرز…",
    needInput: "علّم عرضًا واحدًا على الأقل أو الصق أدلة أولًا.",
    analyzeError: "تعذّر الفرز الآن. نفّذ خطوات الطوارئ في الأسفل وحاول مجددًا بعد قليل.",
    verdicts: {
      likely_compromised: "غالبًا مخترق / احتيال جارٍ", suspicious: "مشبوه — يحتاج احتواءً وفحصًا",
      likely_benign: "غالبًا سليم", unclear: "غير واضح — أدلة غير كافية",
    },
    confidence: "احتمال الاختراق/الاحتيال", severityLabel: "الخطورة",
    severities: { low: "منخفضة", medium: "متوسطة", high: "عالية", critical: "حرجة" },
    likelyAttack: "الهجوم الأرجح", indicatorsTitle: "مؤشرات الاختراق",
    benignTitle: "تفسيرات بريئة محتملة",
    containmentTitle: "الاحتواء — أول 60 دقيقة", investigateTitle: "افحص بعدها",
    preserveTitle: "حفظ الأدلة", notifyTitle: "من تُبلّغ وبأي ترتيب",
    doNotTitle: "لا تفعل أبدًا", recoveryTitle: "الاسترداد والتحصين",
    playbookTitle: "3) خطة الطوارئ لهذا القطاع",
    playbookSub: "نفّذ بالترتيب وعلّم ما أنجزته. عند تعارضها مع تعليمات بنكك أو جهتك الرسمية، قدّم الرسمية.",
    playbook: {
      mobile: [
        "من جهاز نظيف آخر: غيّر كلمة مرور Apple/Google والبريد، وأغلق كل الجلسات والأجهزة الغريبة.",
        "اتصل بشركة الاتصالات: اسأل عن أي تغيير شريحة/eSIM، وجمّد تبديل الشريحة، وضع رقمًا سريًا للخط.",
        "وثّق قبل الحذف: لقطات شاشة للأجهزة والجلسات والملفات التعريفية والتطبيقات والصلاحيات الغريبة بأوقاتها.",
        "حدّث نظام الهاتف والتطبيقات؛ أزل الملف التعريفي/التطبيق الغريب بعد توثيقه — وإن اشتبهت بمراقبة من شخص معروف، اطلب مساعدة مختصة قبل الحذف حفاظًا على سلامتك والأدلة.",
        "أعد تسجيل الدخول لتطبيقات البنك من الجهاز النظيف، راجع المستفيدين، وفعّل Passkeys والتحقق بتطبيق مصادقة.",
        "بلّغ الشرطة عند جريمة/مراقبة/ابتزاز، واحتفظ بالهاتف كما هو؛ لا تعيد ضبط المصنع قبل حفظ الأدلة.",
      ],
      bank: [
        "اتصل بالبنك فورًا من التطبيق الرسمي أو الرقم على بطاقتك/كشفك — لا رقم في الرسالة المشبوهة. في ألمانيا: خط حظر البطاقات والخدمات المصرفية 116 116 (من الخارج ‎+49 116 116).",
        "جمّد البطاقات والخدمات المصرفية عبر الإنترنت، واعترض على الحركات غير المصرح بها، واسأل عن الاسترداد/مهل الاعتراض، وخذ رقم القضية.",
        "من جهاز نظيف: غيّر كلمات مرور البنك والبريد، وأغلق الأجهزة والجلسات المسجلة الغريبة.",
        "راجع مع البنك: المستفيدين، الأوامر الدائمة، حدود التحويل، وتغييرات بيانات التواصل والعنوان.",
        "تحقق من شريحتك لدى شركة الاتصالات (تبديل SIM)، واستبدلها عند الحاجة، وغيّر وسيلة TAN إلى تطبيق/جهاز آمن.",
        "بلّغ الشرطة، وراجع تقريرك الائتماني (Schufa في ألمانيا) بحثًا عن سرقة هوية، واحفظ الكشوف ولقطات الشاشة.",
      ],
      gov: [
        "صعّد فورًا لأمن المعلومات/المسؤول الأمني ومسؤول حماية البيانات، واتبع خطة الاستجابة للحوادث في جهتك — لا تحقق وحدك خارج صلاحيتك.",
        "اعزل الأجهزة/الحسابات المصابة وعطّل الحسابات المخترقة وألغِ الجلسات والرموز — دون مسح أو إعادة تشغيل تُضيّع الأدلة.",
        "احفظ السجلات وصور الأنظمة والأوقات الدقيقة وسلسلة الحيازة؛ وثّق من لاحظ ماذا ومتى.",
        "حدّد النطاق: أي حسابات وأنظمة وقواعد بريد وبيانات وصلها المهاجم أو نقلها للخارج.",
        "الإبلاغات (توجيه لا استشارة قانونية): الجهات الخاضعة NIS2 تبلّغ BSI/BBK بمراحل 24/72 ساعة وشهر، وخرق البيانات الشخصية يُبلّغ لسلطة حماية البيانات غالبًا خلال 72 ساعة، وبلاغ شرطة عبر ZAC في ولايتك — أكّد الواجب الدقيق مع مسؤول حماية البيانات والإدارة القانونية.",
        "أعد البناء من نسخ نظيفة، ودوّر كل الأسرار والمفاتيح، وراجع الصلاحيات، ووثّق الدروس المستفادة.",
      ],
    },
    emergency: {
      mobile: "طوارئ ألمانيا: الشرطة 110 عند خطر/جريمة جارية. شركة اتصالاتك لتبديل الشريحة، ومن جهاز نظيف غيّر حساباتك أولًا.",
      bank: "في ألمانيا: حظر البطاقات والخدمات المصرفية 116 116 (من الخارج ‎+49 116 116) — ثم بنكك من التطبيق الرسمي، والشرطة 110 عند جريمة جارية.",
      gov: "أمن معلومات جهتك ومسؤول حماية البيانات أولًا. في ألمانيا: إبلاغات NIS2 إلى BSI/BBK، وبلاغ الشرطة عبر Zentrale Ansprechstelle Cybercrime (ZAC) في ولايتك.",
    },
    progress: "{done} من {total} منجزة",
    copyReport: "نسخ تقرير حادث جاهز", copied: "نُسخ التقرير ✓",
    reportTitle: "تقرير اشتباه اختراق — BismarkShield",
    reportSector: "القطاع", reportSymptoms: "الأعراض الملاحظة",
    reportLocal: "أنماط رصدها المسح المحلي", reportVerdict: "نتيجة الفرز",
    reportNone: "لا شيء محدد بعد",
  },
  en: {
    title: "Breach Detection Center",
    badge: "Defensive tool — your assets, or explicit permission only",
    sub: "Is your phone, bank account, or agency system compromised? Tick the symptoms, paste evidence you own, and get a suspicion score, an AI triage, and a step-by-step containment and reporting plan.",
    honest: "Honestly: a browser cannot inspect a bank's or government agency's systems from inside, and doing so without permission would be unlawful. This tool detects compromise signs in your device, your account, and logs you own or are authorized to assess, and guides correct containment and reporting. At work: follow your organization's incident-response plan first, and never paste other people's data.",
    sectors: {
      mobile: { name: "Mobile phones", desc: "Your phone, accounts, and SIM" },
      bank: { name: "Banks", desc: "Your account, cards, and transfers" },
      gov: { name: "Government agencies", desc: "A system you are authorized to assess" },
    },
    symptomsTitle: "1) Symptoms — tick only what you actually noticed",
    symptomsSub: "Each symptom is weighted by danger. One weak sign alone is usually benign; converging independent signs raise the suspicion.",
    symptoms: {
      mobile: [
        "Unknown device or sign-in session in my Apple/Google account",
        "Password, two-step verification, or recovery details changed without me",
        "SIM suddenly lost service, eSIM changed, or carrier messages I did not request",
        "Apps or profiles (Profile/VPN/device management) I did not install, or odd accessibility permissions",
        "Messages or calls sent from my phone that I did not make, or friends got strange messages from me",
        "Camera/microphone indicator on by itself, or the screen moves untouched",
        "Battery drain, heat, and data use spiking without explanation",
        "Pop-ups, redirects to strange sites, fake virus warnings",
        "Someone knows private things only on my phone, or always knows my location",
      ],
      bank: [
        "Transfers or new payees I did not make",
        "Sign-in / new-device / password-reset alerts I did not request",
        "Contact details, transfer limits, or standing orders changed without me",
        "Unknown card payments or strange small test charges",
        "Confirmation/TAN requests arriving for operations I did not start",
        "Banking app locked, or my credentials suddenly invalid",
        "Calls/messages from “the bank” asking for a TAN or remote-access software",
        "SIM lost service, then strange banking alerts followed",
        "Bank statements/letters not arriving, or my address at the bank changed",
      ],
      gov: [
        "Successful sign-in after many failures, or sign-in from an impossible place/country",
        "New admin account or broad privileges granted without management knowledge",
        "Mailbox forwarding/delegate rules the account owner does not recognize",
        "Two-step verification disabled/reset, or anomalous sessions/tokens",
        "Antivirus/EDR disabled, or logs deleted or gapped",
        "Huge downloads/uploads or data moved outside the network unexplained",
        "Ransom note, or files renamed/encrypted",
        "VPN sign-ins at odd hours/countries, or a dormant account active again",
        "Citizens/colleagues report phishing from our organization's addresses",
      ],
    },
    scoreLabel: "Symptom suspicion score",
    scoreLevels: ["Low", "Worth watching", "High suspicion", "Act now"],
    scoreAdvice: [
      "No strong signs. Keep updates and two-step verification on, and monitor.",
      "Signs worth a calm check: review sessions, devices, and alerts today.",
      "Dangerous signs converging: start containment below and collect evidence now.",
      "Possible compromise/fraud in progress: run the emergency steps immediately, before any analysis.",
    ],
    reset: "Reset", savedNote: "Your choices are saved on this device only.",
    evidenceTitle: "2) Evidence — logs, alerts, transactions",
    evidenceSub: "Paste what you own: sign-in logs, security alerts, suspicious messages, bank transactions, or an authorized system log. The first scan runs on your device instantly, nothing sent.",
    evidencePh: "Paste evidence here… e.g. sign-in log lines, the bank alert text, suspicious transactions with times",
    contextPh: "Context: when did it start? What changed before (a link tapped, a call, an update, travel)?",
    maskLabel: "Auto-mask sensitive data before sending to AI triage",
    maskNote: "IBANs, emails, phone and long numbers are masked. Still review yourself: never paste passwords, PINs or TANs, or other people's data.",
    localTitle: "Instant local scan (on your device)",
    localNone: "No known patterns in the text yet. Paste evidence, or continue with symptoms only.",
    localLines: "matching lines", linesUnit: "×",
    patterns: {
      failedLogin: "Failed sign-ins", loginSuccess: "Successful sign-in",
      passwordReset: "Password reset/change", mfaChange: "Two-step verification changed/disabled",
      newDevice: "New device/session", forwarding: "Mail forwarding/delegate",
      privilege: "Admin rights/new account", simChange: "SIM/eSIM change",
      transfer: "Transfer/payment", remoteAccess: "Remote access",
      malware: "Malware/ransomware", exfil: "Large data transfer/download",
      avDisabled: "Protection disabled/logs deleted", locationAnomaly: "Strange place/country",
    },
    analyzeBtn: "Triage evidence with AI", analyzing: "Triaging…",
    needInput: "Tick at least one symptom or paste evidence first.",
    analyzeError: "Triage failed just now. Run the emergency steps below and try again shortly.",
    verdicts: {
      likely_compromised: "Likely compromised / fraud in progress", suspicious: "Suspicious — contain and investigate",
      likely_benign: "Likely benign", unclear: "Unclear — not enough evidence",
    },
    confidence: "Compromise/fraud probability", severityLabel: "Severity",
    severities: { low: "Low", medium: "Medium", high: "High", critical: "Critical" },
    likelyAttack: "Most likely attack", indicatorsTitle: "Compromise indicators",
    benignTitle: "Possible benign explanations",
    containmentTitle: "Containment — first 60 minutes", investigateTitle: "Investigate next",
    preserveTitle: "Preserve evidence", notifyTitle: "Who to notify, in order",
    doNotTitle: "Never do", recoveryTitle: "Recovery & hardening",
    playbookTitle: "3) Emergency playbook for this sector",
    playbookSub: "Work in order and tick what you have done. Where your bank's or organization's official instructions differ, theirs win.",
    playbook: {
      mobile: [
        "From a separate clean device: change your Apple/Google and email passwords, and close every unknown session and device.",
        "Call your carrier: ask about any SIM/eSIM change, freeze SIM swaps, and set a line PIN.",
        "Document before deleting: screenshots of unknown devices, sessions, profiles, apps, and permissions, with times.",
        "Update the phone OS and apps; remove the unknown profile/app after documenting it — if stalking by someone known is possible, get specialist help before deleting, for your safety and the evidence.",
        "Sign back into banking apps from the clean device, review payees, and enable passkeys and authenticator-app verification.",
        "Report to police if a crime/stalking/extortion is involved, and keep the phone as-is; no factory reset before evidence is preserved.",
      ],
      bank: [
        "Call the bank now via the official app or the number on your card/statement — never a number in the suspicious message. In Germany: central card/online-banking blocking hotline 116 116 (from abroad +49 116 116).",
        "Freeze cards and online banking, dispute unauthorized transactions, ask about refunds/chargeback deadlines, and get the case number.",
        "From a clean device: change banking and email passwords, and close unknown registered devices and sessions.",
        "Review with the bank: payees, standing orders, transfer limits, and contact/address changes.",
        "Check your SIM with the carrier (SIM swap), replace it if needed, and move TANs to a secure app/device.",
        "File a police report, check your credit report (Schufa in Germany) for identity theft, and keep statements and screenshots.",
      ],
      gov: [
        "Escalate immediately to IT security/CISO and the data-protection officer, and follow your organization's incident-response plan — do not investigate alone beyond your authority.",
        "Isolate affected hosts/accounts, disable compromised accounts, revoke sessions and tokens — without wiping or rebooting away evidence.",
        "Preserve logs, system images, exact timestamps, and chain of custody; document who noticed what, when.",
        "Scope it: which accounts, systems, mailbox rules, and data the attacker reached or moved out.",
        "Notifications (orientation, not legal advice): NIS2 entities report to BSI/BBK in 24h/72h/one-month stages, personal-data breaches generally go to the data-protection authority within 72 hours, and a police report goes via your state's Zentrale Ansprechstelle Cybercrime (ZAC) — confirm exact duties with the DPO and legal team.",
        "Rebuild from clean copies, rotate all secrets and keys, review privileges, and document lessons learned.",
      ],
    },
    emergency: {
      mobile: "Germany emergency: police 110 for danger/ongoing crime. Your carrier for SIM swaps; change accounts first from a clean device.",
      bank: "In Germany: block cards/online banking on 116 116 (from abroad +49 116 116) — then your bank via the official app, and police 110 for ongoing crime.",
      gov: "Your organization's IT security and data-protection officer first. In Germany: NIS2 reports to BSI/BBK, police report via your state's Zentrale Ansprechstelle Cybercrime (ZAC).",
    },
    progress: "{done} of {total} done",
    copyReport: "Copy a ready incident report", copied: "Report copied ✓",
    reportTitle: "Suspected-compromise report — BismarkShield",
    reportSector: "Sector", reportSymptoms: "Observed symptoms",
    reportLocal: "Patterns found by the local scan", reportVerdict: "Triage result",
    reportNone: "Nothing specified yet",
  },
  de: {
    title: "Zentrum zur Erkennung von Einbrüchen",
    badge: "Defensives Werkzeug — nur eigene Assets oder ausdrückliche Erlaubnis",
    sub: "Ist Ihr Handy, Bankkonto oder Behördensystem kompromittiert? Symptome ankreuzen, eigene Beweise einfügen und Verdachtswert, KI-Triage sowie Eindämmungs- und Meldeplan Schritt für Schritt erhalten.",
    honest: "Ehrlich: Ein Browser kann Bank- oder Behördensysteme nicht von innen prüfen, und ohne Erlaubnis wäre das rechtswidrig. Dieses Werkzeug erkennt Einbruchsspuren auf Ihrem Gerät, Ihrem Konto und in Protokollen, die Ihnen gehören oder die Sie prüfen dürfen, und führt zu korrekter Eindämmung und Meldung. Im Dienst: zuerst den Notfallplan Ihrer Behörde befolgen und niemals Daten anderer Personen einfügen.",
    sectors: {
      mobile: { name: "Handys", desc: "Ihr Handy, Konten und SIM" },
      bank: { name: "Banken", desc: "Ihr Konto, Karten und Überweisungen" },
      gov: { name: "Behörden", desc: "Ein System mit Ihrer Prüfberechtigung" },
    },
    symptomsTitle: "1) Symptome — nur wirklich Beobachtetes ankreuzen",
    symptomsSub: "Jedes Symptom ist nach Gefahr gewichtet. Ein schwaches Zeichen allein ist meist harmlos; unabhängige Zeichen zusammen erhöhen den Verdacht.",
    symptoms: {
      mobile: [
        "Unbekanntes Gerät oder unbekannte Sitzung im Apple-/Google-Konto",
        "Passwort, Zwei-Schritt-Verifizierung oder Wiederherstellungsdaten ohne mich geändert",
        "SIM plötzlich ohne Netz, eSIM geändert oder Anbieter-Nachrichten ohne mein Zutun",
        "Apps oder Profile (Profil/VPN/Geräteverwaltung), die ich nicht installiert habe, oder seltsame Bedienungshilfen-Rechte",
        "Nachrichten/Anrufe von meinem Handy, die ich nicht gemacht habe, oder Freunde erhielten seltsame Nachrichten von mir",
        "Kamera-/Mikrofon-Anzeige von selbst an, oder der Bildschirm bewegt sich unberührt",
        "Akkuverbrauch, Hitze und Datenverbrauch unerklärt stark gestiegen",
        "Pop-ups, Weiterleitungen auf seltsame Seiten, gefälschte Virenwarnungen",
        "Jemand kennt private Dinge nur auf meinem Handy oder immer meinen Standort",
      ],
      bank: [
        "Überweisungen oder neue Empfänger, die ich nicht angelegt habe",
        "Anmelde-/Neugerät-/Passwort-zurücksetzen-Warnungen ohne mein Zutun",
        "Kontaktdaten, Überweisungslimits oder Daueraufträge ohne mich geändert",
        "Unbekannte Kartenzahlungen oder seltsame kleine Testbeträge",
        "Bestätigungs-/TAN-Anfragen für Vorgänge, die ich nicht gestartet habe",
        "Banking-App gesperrt oder Zugangsdaten plötzlich ungültig",
        "Anrufe/Nachrichten von „der Bank“ mit TAN-Forderung oder Fernwartungssoftware",
        "SIM ohne Netz, danach seltsame Bankwarnungen",
        "Kontoauszüge/Briefe kommen nicht an oder meine Adresse bei der Bank wurde geändert",
      ],
      gov: [
        "Erfolgreiche Anmeldung nach vielen Fehlversuchen oder Anmeldung von unmöglichem Ort/Land",
        "Neues Admin-Konto oder weitreichende Rechte ohne Wissen der Leitung vergeben",
        "Postfach-Weiterleitungs-/Stellvertreterregeln, die der Kontoinhaber nicht kennt",
        "Zwei-Schritt-Verifizierung deaktiviert/zurückgesetzt oder anomale Sitzungen/Token",
        "Antivirus/EDR deaktiviert oder Protokolle gelöscht/lückenhaft",
        "Riesige Downloads/Uploads oder Daten unerklärt aus dem Netz bewegt",
        "Lösegeldnotiz oder Dateien umbenannt/verschlüsselt",
        "VPN-Anmeldungen zu seltsamen Zeiten/Ländern oder ruhendes Konto wieder aktiv",
        "Bürger/Kollegen melden Phishing von Adressen unserer Behörde",
      ],
    },
    scoreLabel: "Verdachtswert aus Symptomen",
    scoreLevels: ["Niedrig", "Beobachten", "Hoher Verdacht", "Jetzt handeln"],
    scoreAdvice: [
      "Keine starken Zeichen. Updates und Zwei-Schritt-Verifizierung anlassen, beobachten.",
      "Zeichen für ruhige Prüfung: heute Sitzungen, Geräte und Warnungen durchsehen.",
      "Gefährliche Zeichen häufen sich: Eindämmung unten beginnen, Beweise jetzt sichern.",
      "Möglicher Einbruch/Betrug läuft: Notfallschritte sofort ausführen, vor jeder Analyse.",
    ],
    reset: "Zurücksetzen", savedNote: "Ihre Auswahl wird nur auf diesem Gerät gespeichert.",
    evidenceTitle: "2) Beweise — Protokolle, Warnungen, Umsätze",
    evidenceSub: "Eigenes einfügen: Anmeldeprotokolle, Sicherheitswarnungen, verdächtige Nachrichten, Bankumsätze oder ein berechtigtes Systemprotokoll. Der erste Scan läuft sofort auf Ihrem Gerät, nichts wird gesendet.",
    evidencePh: "Beweise hier einfügen… z. B. Anmeldeprotokoll-Zeilen, Text der Bankwarnung, verdächtige Umsätze mit Zeiten",
    contextPh: "Kontext: Wann begann es? Was änderte sich davor (Link angetippt, Anruf, Update, Reise)?",
    maskLabel: "Sensible Daten vor dem Senden an die KI-Triage automatisch schwärzen",
    maskNote: "IBAN, E-Mail, Telefon und lange Nummern werden geschwärzt. Trotzdem selbst prüfen: niemals Passwörter, PINs oder TANs einfügen, keine Daten anderer Personen.",
    localTitle: "Sofortiger lokaler Scan (auf Ihrem Gerät)",
    localNone: "Noch keine bekannten Muster im Text. Beweise einfügen oder nur mit Symptomen weiter.",
    localLines: "passende Zeilen", linesUnit: "×",
    patterns: {
      failedLogin: "Fehlgeschlagene Anmeldungen", loginSuccess: "Erfolgreiche Anmeldung",
      passwordReset: "Passwort zurückgesetzt/geändert", mfaChange: "Zwei-Schritt-Verifizierung geändert/deaktiviert",
      newDevice: "Neues Gerät/neue Sitzung", forwarding: "Mail-Weiterleitung/Stellvertreter",
      privilege: "Admin-Rechte/neues Konto", simChange: "SIM-/eSIM-Wechsel",
      transfer: "Überweisung/Zahlung", remoteAccess: "Fernzugriff",
      malware: "Schadsoftware/Ransomware", exfil: "Großer Datentransfer/Download",
      avDisabled: "Schutz deaktiviert/Protokolle gelöscht", locationAnomaly: "Seltsamer Ort/seltsames Land",
    },
    analyzeBtn: "Beweise mit KI triagieren", analyzing: "Triage läuft…",
    needInput: "Mindestens ein Symptom ankreuzen oder Beweise einfügen.",
    analyzeError: "Triage gerade fehlgeschlagen. Notfallschritte unten ausführen und gleich erneut versuchen.",
    verdicts: {
      likely_compromised: "Wahrscheinlich kompromittiert / Betrug läuft", suspicious: "Verdächtig — eindämmen und prüfen",
      likely_benign: "Wahrscheinlich harmlos", unclear: "Unklar — zu wenige Beweise",
    },
    confidence: "Wahrscheinlichkeit Einbruch/Betrug", severityLabel: "Schwere",
    severities: { low: "Niedrig", medium: "Mittel", high: "Hoch", critical: "Kritisch" },
    likelyAttack: "Wahrscheinlichster Angriff", indicatorsTitle: "Einbruchsindikatoren",
    benignTitle: "Mögliche harmlose Erklärungen",
    containmentTitle: "Eindämmung — erste 60 Minuten", investigateTitle: "Danach prüfen",
    preserveTitle: "Beweise sichern", notifyTitle: "Wen melden, in Reihenfolge",
    doNotTitle: "Niemals tun", recoveryTitle: "Wiederherstellung & Härtung",
    playbookTitle: "3) Notfallplan für diesen Bereich",
    playbookSub: "In Reihenfolge arbeiten und Erledigtes abhaken. Abweichende offizielle Anweisungen Ihrer Bank/Behörde gehen vor.",
    playbook: {
      mobile: [
        "Von einem separaten sauberen Gerät: Apple-/Google- und E-Mail-Passwörter ändern, jede unbekannte Sitzung und jedes unbekannte Gerät schließen.",
        "Anbieter anrufen: nach SIM-/eSIM-Wechsel fragen, SIM-Tausch einfrieren, Leitungs-PIN setzen.",
        "Vor dem Löschen dokumentieren: Screenshots unbekannter Geräte, Sitzungen, Profile, Apps und Rechte, mit Zeiten.",
        "Handy-System und Apps aktualisieren; unbekanntes Profil/unbekannte App nach Dokumentation entfernen — bei möglicher Überwachung durch Bekannte vorher Fachhilfe holen, für Ihre Sicherheit und die Beweise.",
        "Banking-Apps vom sauberen Gerät neu anmelden, Empfänger prüfen, Passkeys und Authenticator-Verifizierung aktivieren.",
        "Bei Straftat/Überwachung/Erpressung Anzeige erstatten und Handy unverändert aufbewahren; kein Werksreset vor Beweissicherung.",
      ],
      bank: [
        "Bank jetzt über die offizielle App oder Nummer auf Karte/Auszug anrufen — niemals eine Nummer aus der verdächtigen Nachricht. In Deutschland: zentraler Sperr-Notruf 116 116 (aus dem Ausland +49 116 116).",
        "Karten und Online-Banking sperren, unberechtigte Umsätze reklamieren, nach Erstattung/Reklamationsfristen fragen, Vorgangsnummer notieren.",
        "Von sauberem Gerät: Bank- und E-Mail-Passwörter ändern, unbekannte registrierte Geräte und Sitzungen schließen.",
        "Mit der Bank prüfen: Empfänger, Daueraufträge, Überweisungslimits, Kontakt-/Adressänderungen.",
        "SIM beim Anbieter prüfen (SIM-Tausch), bei Bedarf ersetzen, TAN auf sichere App/sicheres Gerät umstellen.",
        "Anzeige erstatten, Bonitätsauskunft (Schufa) auf Identitätsdiebstahl prüfen, Auszüge und Screenshots aufbewahren.",
      ],
      gov: [
        "Sofort an IT-Sicherheit/CISO und Datenschutzbeauftragten eskalieren und den Notfallplan Ihrer Behörde befolgen — nicht allein über Ihre Befugnis hinaus ermitteln.",
        "Betroffene Systeme/Konten isolieren, kompromittierte Konten deaktivieren, Sitzungen und Token widerrufen — ohne Beweise zu löschen oder wegzustarten.",
        "Protokolle, Systemabbilder, genaue Zeitstempel und Beweiskette sichern; dokumentieren, wer was wann bemerkte.",
        "Umfang bestimmen: welche Konten, Systeme, Postfachregeln und Daten der Angreifer erreichte oder abzog.",
        "Meldungen (Orientierung, keine Rechtsberatung): NIS2-Einrichtungen melden BSI/BBK in Stufen 24 Std./72 Std./ein Monat, Datenschutzverletzungen meist binnen 72 Stunden an die Aufsichtsbehörde, Strafanzeige über die Zentrale Ansprechstelle Cybercrime (ZAC) Ihres Landes — genaue Pflichten mit DSB und Rechtsabteilung bestätigen.",
        "Aus sauberen Kopien neu aufbauen, alle Geheimnisse und Schlüssel rotieren, Rechte prüfen, Lehren dokumentieren.",
      ],
    },
    emergency: {
      mobile: "Notruf Deutschland: Polizei 110 bei Gefahr/laufender Straftat. Anbieter für SIM-Tausch; Konten zuerst von sauberem Gerät ändern.",
      bank: "In Deutschland: Karten/Online-Banking unter 116 116 sperren (aus dem Ausland +49 116 116) — dann Bank über offizielle App, Polizei 110 bei laufender Straftat.",
      gov: "Zuerst IT-Sicherheit und Datenschutzbeauftragter Ihrer Behörde. In Deutschland: NIS2-Meldungen an BSI/BBK, Strafanzeige über die Zentrale Ansprechstelle Cybercrime (ZAC) Ihres Landes.",
    },
    progress: "{done} von {total} erledigt",
    copyReport: "Fertigen Vorfallsbericht kopieren", copied: "Bericht kopiert ✓",
    reportTitle: "Bericht Verdacht auf Kompromittierung — BismarkShield",
    reportSector: "Bereich", reportSymptoms: "Beobachtete Symptome",
    reportLocal: "Muster des lokalen Scans", reportVerdict: "Triage-Ergebnis",
    reportNone: "Noch nichts angegeben",
  },
  es: {
    title: "Centro de detección de intrusiones",
    badge: "Herramienta defensiva — solo tus activos o permiso explícito",
    sub: "¿Tu móvil, cuenta bancaria o sistema administrativo está comprometido? Marca los síntomas, pega pruebas tuyas y recibe puntuación de sospecha, triaje con IA y plan de contención e informe paso a paso.",
    honest: "Con honestidad: un navegador no puede inspeccionar por dentro los sistemas de un banco o una administración, y hacerlo sin permiso sería ilícito. Esta herramienta detecta señales de intrusión en tu dispositivo, tu cuenta y registros tuyos o autorizados, y guía la contención y el informe correctos. En el trabajo: sigue primero el plan de respuesta de tu organización y nunca pegues datos de otras personas.",
    sectors: {
      mobile: { name: "Móviles", desc: "Tu móvil, cuentas y SIM" },
      bank: { name: "Bancos", desc: "Tu cuenta, tarjetas y transferencias" },
      gov: { name: "Administraciones", desc: "Un sistema que estás autorizado a evaluar" },
    },
    symptomsTitle: "1) Síntomas — marca solo lo que realmente notaste",
    symptomsSub: "Cada síntoma pesa según su peligro. Una señal débil sola suele ser benigna; señales independientes juntas elevan la sospecha.",
    symptoms: {
      mobile: [
        "Dispositivo o sesión desconocida en mi cuenta Apple/Google",
        "Contraseña, verificación en dos pasos o datos de recuperación cambiados sin mí",
        "SIM sin servicio de repente, eSIM cambiada o mensajes del operador no solicitados",
        "Apps o perfiles (perfil/VPN/gestión de dispositivo) que no instalé, o permisos de accesibilidad raros",
        "Mensajes o llamadas enviados desde mi móvil que no hice, o amigos recibieron mensajes raros míos",
        "Indicador de cámara/micrófono encendido solo, o la pantalla se mueve sin tocarla",
        "Batería, calor y datos disparados sin explicación",
        "Ventanas emergentes, redirecciones a sitios raros, avisos falsos de virus",
        "Alguien sabe cosas privadas solo en mi móvil, o siempre sabe mi ubicación",
      ],
      bank: [
        "Transferencias o nuevos beneficiarios que no hice",
        "Alertas de acceso/dispositivo nuevo/restablecer contraseña no solicitadas",
        "Datos de contacto, límites o domiciliaciones cambiados sin mí",
        "Pagos con tarjeta desconocidos o pequeños cargos de prueba raros",
        "Solicitudes de confirmación/TAN para operaciones que no inicié",
        "App bancaria bloqueada o credenciales de repente inválidas",
        "Llamadas/mensajes de «el banco» pidiendo TAN o software de acceso remoto",
        "SIM sin servicio y luego alertas bancarias raras",
        "Extractos/cartas que no llegan, o mi dirección en el banco cambió",
      ],
      gov: [
        "Acceso correcto tras muchos fallos, o acceso desde lugar/país imposible",
        "Nueva cuenta admin o privilegios amplios concedidos sin conocimiento de la dirección",
        "Reglas de reenvío/delegación de correo que el titular no reconoce",
        "Verificación en dos pasos desactivada/restablecida, o sesiones/tokens anómalos",
        "Antivirus/EDR desactivado, o registros borrados o con huecos",
        "Descargas/subidas enormes o datos movidos fuera de la red sin explicación",
        "Nota de rescate, o archivos renombrados/cifrados",
        "Accesos VPN a horas/países raros, o cuenta inactiva activa de nuevo",
        "Ciudadanos/compañeros reportan phishing desde direcciones de nuestra organización",
      ],
    },
    scoreLabel: "Puntuación de sospecha por síntomas",
    scoreLevels: ["Baja", "Vigilar", "Sospecha alta", "Actúa ahora"],
    scoreAdvice: [
      "Sin señales fuertes. Mantén actualizaciones y verificación en dos pasos, y vigila.",
      "Señales para revisión tranquila: revisa hoy sesiones, dispositivos y alertas.",
      "Señales peligrosas convergen: empieza la contención abajo y recoge pruebas ahora.",
      "Posible intrusión/fraude en curso: ejecuta los pasos de emergencia ya, antes de analizar.",
    ],
    reset: "Restablecer", savedNote: "Tus elecciones se guardan solo en este dispositivo.",
    evidenceTitle: "2) Pruebas — registros, alertas, movimientos",
    evidenceSub: "Pega lo tuyo: registros de acceso, alertas de seguridad, mensajes sospechosos, movimientos bancarios o un registro autorizado. El primer escaneo corre en tu dispositivo al instante, sin enviar nada.",
    evidencePh: "Pega pruebas aquí… p. ej. líneas de registro de acceso, texto de la alerta bancaria, movimientos sospechosos con horas",
    contextPh: "Contexto: ¿cuándo empezó? ¿Qué cambió antes (enlace tocado, llamada, actualización, viaje)?",
    maskLabel: "Enmascarar datos sensibles automáticamente antes de enviar al triaje IA",
    maskNote: "Se enmascaran IBAN, correos, teléfono y números largos. Revisa igualmente: nunca pegues contraseñas, PIN o TAN, ni datos de otras personas.",
    localTitle: "Escaneo local instantáneo (en tu dispositivo)",
    localNone: "Aún sin patrones conocidos en el texto. Pega pruebas o sigue solo con síntomas.",
    localLines: "líneas coincidentes", linesUnit: "×",
    patterns: {
      failedLogin: "Accesos fallidos", loginSuccess: "Acceso correcto",
      passwordReset: "Contraseña restablecida/cambiada", mfaChange: "Verificación en dos pasos cambiada/desactivada",
      newDevice: "Dispositivo/sesión nueva", forwarding: "Reenvío/delegación de correo",
      privilege: "Derechos admin/cuenta nueva", simChange: "Cambio SIM/eSIM",
      transfer: "Transferencia/pago", remoteAccess: "Acceso remoto",
      malware: "Malware/ransomware", exfil: "Transferencia/descarga grande de datos",
      avDisabled: "Protección desactivada/registros borrados", locationAnomaly: "Lugar/país raro",
    },
    analyzeBtn: "Triaje de pruebas con IA", analyzing: "Triaje en curso…",
    needInput: "Marca al menos un síntoma o pega pruebas primero.",
    analyzeError: "El triaje falló ahora. Ejecuta los pasos de emergencia abajo e inténtalo en breve.",
    verdicts: {
      likely_compromised: "Probablemente comprometido / fraude en curso", suspicious: "Sospechoso — contener e investigar",
      likely_benign: "Probablemente benigno", unclear: "No claro — pruebas insuficientes",
    },
    confidence: "Probabilidad de intrusión/fraude", severityLabel: "Gravedad",
    severities: { low: "Baja", medium: "Media", high: "Alta", critical: "Crítica" },
    likelyAttack: "Ataque más probable", indicatorsTitle: "Indicadores de intrusión",
    benignTitle: "Posibles explicaciones benignas",
    containmentTitle: "Contención — primeros 60 minutos", investigateTitle: "Investigar después",
    preserveTitle: "Preservar pruebas", notifyTitle: "A quién avisar, en orden",
    doNotTitle: "Nunca hagas", recoveryTitle: "Recuperación y refuerzo",
    playbookTitle: "3) Plan de emergencia de este sector",
    playbookSub: "Trabaja en orden y marca lo hecho. Si las instrucciones oficiales de tu banco/organización difieren, mandan las suyas.",
    playbook: {
      mobile: [
        "Desde un dispositivo limpio aparte: cambia contraseñas Apple/Google y correo, y cierra toda sesión y dispositivo desconocido.",
        "Llama a tu operador: pregunta por cambios SIM/eSIM, congela cambios de SIM y pon un PIN de línea.",
        "Documenta antes de borrar: capturas de dispositivos, sesiones, perfiles, apps y permisos desconocidos, con horas.",
        "Actualiza sistema y apps; retira el perfil/app desconocido tras documentarlo — si puede haber vigilancia de alguien conocido, busca ayuda especializada antes de borrar, por tu seguridad y las pruebas.",
        "Vuelve a entrar en apps bancarias desde el dispositivo limpio, revisa beneficiarios y activa passkeys y verificación con app autenticadora.",
        "Denuncia a la policía si hay delito/vigilancia/extorsión y guarda el móvil tal cual; sin restablecer de fábrica antes de preservar pruebas.",
      ],
      bank: [
        "Llama al banco ya desde la app oficial o el número de tu tarjeta/extracto — nunca un número del mensaje sospechoso. En Alemania: bloqueo central de tarjetas/banca en línea 116 116 (desde fuera +49 116 116).",
        "Congela tarjetas y banca en línea, impugna movimientos no autorizados, pregunta por reembolsos/plazos y guarda el número de caso.",
        "Desde un dispositivo limpio: cambia contraseñas bancarias y de correo, y cierra dispositivos y sesiones desconocidas.",
        "Revisa con el banco: beneficiarios, domiciliaciones, límites y cambios de contacto/dirección.",
        "Comprueba tu SIM con el operador (cambio de SIM), sustitúyela si hace falta y pasa los TAN a app/dispositivo seguro.",
        "Denuncia a la policía, revisa tu informe crediticio (Schufa en Alemania) por robo de identidad y guarda extractos y capturas.",
      ],
      gov: [
        "Escala de inmediato a seguridad IT/CISO y delegado de protección de datos, y sigue el plan de respuesta de tu organización — no investigues solo más allá de tu autoridad.",
        "Aísla equipos/cuentas afectados, desactiva cuentas comprometidas, revoca sesiones y tokens — sin borrar ni reiniciar perdiendo pruebas.",
        "Preserva registros, imágenes del sistema, marcas de tiempo exactas y cadena de custodia; documenta quién notó qué y cuándo.",
        "Delimita el alcance: qué cuentas, sistemas, reglas de correo y datos alcanzó o sacó el atacante.",
        "Notificaciones (orientación, no asesoría legal): entidades NIS2 informan a BSI/BBK en fases 24 h/72 h/un mes, brechas de datos personales suelen ir a la autoridad de protección en 72 horas, y denuncia policial vía Zentrale Ansprechstelle Cybercrime (ZAC) de tu estado — confirma deberes exactos con DPO y equipo legal.",
        "Reconstruye desde copias limpias, rota todos los secretos y claves, revisa privilegios y documenta lecciones.",
      ],
    },
    emergency: {
      mobile: "Emergencia Alemania: policía 110 ante peligro/delito en curso. Tu operador para cambios de SIM; cambia cuentas primero desde un dispositivo limpio.",
      bank: "En Alemania: bloquea tarjetas/banca en línea en el 116 116 (desde fuera +49 116 116) — luego tu banco desde la app oficial, y policía 110 ante delito en curso.",
      gov: "Primero seguridad IT y delegado de protección de datos de tu organización. En Alemania: informes NIS2 a BSI/BBK, denuncia vía Zentrale Ansprechstelle Cybercrime (ZAC) de tu estado.",
    },
    progress: "{done} de {total} hechos",
    copyReport: "Copiar informe de incidente listo", copied: "Informe copiado ✓",
    reportTitle: "Informe de sospecha de intrusión — BismarkShield",
    reportSector: "Sector", reportSymptoms: "Síntomas observados",
    reportLocal: "Patrones del escaneo local", reportVerdict: "Resultado del triaje",
    reportNone: "Nada especificado aún",
  },
  fr: {
    title: "Centre de détection d’intrusion",
    badge: "Outil défensif — vos actifs, ou permission explicite uniquement",
    sub: "Votre mobile, compte bancaire ou système administratif est-il compromis ? Cochez les symptômes, collez vos preuves et obtenez un score de suspicion, un triage IA et un plan de confinement et de signalement pas à pas.",
    honest: "Honnêtement : un navigateur ne peut pas inspecter de l’intérieur les systèmes d’une banque ou d’une administration, et sans permission ce serait illicite. Cet outil détecte les signes d’intrusion sur votre appareil, votre compte et des journaux à vous ou autorisés, et guide confinement et signalement corrects. Au travail : suivez d’abord le plan de réponse de votre organisation, ne collez jamais les données d’autres personnes.",
    sectors: {
      mobile: { name: "Mobiles", desc: "Votre mobile, comptes et SIM" },
      bank: { name: "Banques", desc: "Votre compte, cartes et virements" },
      gov: { name: "Administrations", desc: "Un système que vous êtes autorisé à évaluer" },
    },
    symptomsTitle: "1) Symptômes — cochez seulement ce que vous avez vraiment remarqué",
    symptomsSub: "Chaque symptôme est pondéré selon son danger. Un signe faible seul est souvent bénin ; des signes indépendants convergents élèvent le soupçon.",
    symptoms: {
      mobile: [
        "Appareil ou session inconnue dans mon compte Apple/Google",
        "Mot de passe, vérification en deux étapes ou données de récupération modifiés sans moi",
        "SIM soudain sans réseau, eSIM modifiée ou messages de l’opérateur non demandés",
        "Applications ou profils (profil/VPN/gestion d’appareil) non installés par moi, ou permissions d’accessibilité étranges",
        "Messages ou appels envoyés de mon mobile sans moi, ou des amis ont reçu des messages étranges de moi",
        "Indicateur caméra/micro allumé seul, ou l’écran bouge sans contact",
        "Batterie, chaleur et données en forte hausse inexpliquée",
        "Fenêtres surgissantes, redirections vers des sites étranges, fausses alertes virus",
        "Quelqu’un connaît des choses privées seulement sur mon mobile, ou toujours ma position",
      ],
      bank: [
        "Virements ou nouveaux bénéficiaires que je n’ai pas créés",
        "Alertes connexion/nouvel appareil/réinitialisation non demandées",
        "Coordonnées, limites de virement ou prélèvements modifiés sans moi",
        "Paiements par carte inconnus ou petits montants tests étranges",
        "Demandes de confirmation/TAN pour des opérations non commencées par moi",
        "Application bancaire bloquée ou identifiants soudain invalides",
        "Appels/messages de « la banque » demandant un TAN ou un logiciel d’accès à distance",
        "SIM sans réseau puis alertes bancaires étranges",
        "Relevés/courriers qui n’arrivent pas, ou mon adresse à la banque modifiée",
      ],
      gov: [
        "Connexion réussie après de nombreux échecs, ou connexion depuis un lieu/pays impossible",
        "Nouveau compte admin ou privilèges larges accordés sans la direction",
        "Règles de transfert/délégation de boîte mail inconnues du titulaire",
        "Vérification en deux étapes désactivée/réinitialisée, ou sessions/jetons anormaux",
        "Antivirus/EDR désactivé, ou journaux supprimés ou troués",
        "Téléchargements/envois énormes ou données sorties du réseau sans explication",
        "Note de rançon, ou fichiers renommés/chiffrés",
        "Connexions VPN à des heures/pays étranges, ou compte dormant réactivé",
        "Citoyens/collègues signalent du phishing depuis nos adresses",
      ],
    },
    scoreLabel: "Score de suspicion des symptômes",
    scoreLevels: ["Faible", "À surveiller", "Soupçon élevé", "Agir maintenant"],
    scoreAdvice: [
      "Aucun signe fort. Gardez mises à jour et vérification en deux étapes, surveillez.",
      "Signes à vérifier calmement : revoyez aujourd’hui sessions, appareils et alertes.",
      "Signes dangereux convergents : commencez le confinement ci-dessous, recueillez les preuves maintenant.",
      "Intrusion/fraude possible en cours : exécutez les étapes d’urgence immédiatement, avant toute analyse.",
    ],
    reset: "Réinitialiser", savedNote: "Vos choix sont gardés sur cet appareil uniquement.",
    evidenceTitle: "2) Preuves — journaux, alertes, opérations",
    evidenceSub: "Collez ce qui est à vous : journaux de connexion, alertes de sécurité, messages suspects, opérations bancaires ou journal autorisé. Le premier scan tourne sur votre appareil instantanément, rien n’est envoyé.",
    evidencePh: "Collez les preuves ici… p. ex. lignes de journal de connexion, texte de l’alerte bancaire, opérations suspectes avec heures",
    contextPh: "Contexte : quand cela a-t-il commencé ? Qu’est-ce qui a changé avant (lien touché, appel, mise à jour, voyage) ?",
    maskLabel: "Masquer automatiquement les données sensibles avant l’envoi au triage IA",
    maskNote: "IBAN, e-mails, téléphone et longs numéros sont masqués. Vérifiez quand même : ne collez jamais mots de passe, PIN ou TAN, ni les données d’autres personnes.",
    localTitle: "Scan local instantané (sur votre appareil)",
    localNone: "Aucun motif connu dans le texte pour l’instant. Collez des preuves ou continuez avec les symptômes seuls.",
    localLines: "lignes correspondantes", linesUnit: "×",
    patterns: {
      failedLogin: "Connexions échouées", loginSuccess: "Connexion réussie",
      passwordReset: "Mot de passe réinitialisé/modifié", mfaChange: "Vérification en deux étapes modifiée/désactivée",
      newDevice: "Nouvel appareil/nouvelle session", forwarding: "Transfert/délégation de courrier",
      privilege: "Droits admin/nouveau compte", simChange: "Changement SIM/eSIM",
      transfer: "Virement/paiement", remoteAccess: "Accès à distance",
      malware: "Logiciel malveillant/ransomware", exfil: "Gros transfert/téléchargement de données",
      avDisabled: "Protection désactivée/journaux supprimés", locationAnomaly: "Lieu/pays étrange",
    },
    analyzeBtn: "Trier les preuves avec l’IA", analyzing: "Triage en cours…",
    needInput: "Cochez au moins un symptôme ou collez des preuves d’abord.",
    analyzeError: "Triage échoué à l’instant. Exécutez les étapes d’urgence ci-dessous et réessayez bientôt.",
    verdicts: {
      likely_compromised: "Probablement compromis / fraude en cours", suspicious: "Suspect — confiner et enquêter",
      likely_benign: "Probablement bénin", unclear: "Incertain — preuves insuffisantes",
    },
    confidence: "Probabilité d’intrusion/fraude", severityLabel: "Gravité",
    severities: { low: "Faible", medium: "Moyenne", high: "Élevée", critical: "Critique" },
    likelyAttack: "Attaque la plus probable", indicatorsTitle: "Indicateurs d’intrusion",
    benignTitle: "Explications bénignes possibles",
    containmentTitle: "Confinement — premières 60 minutes", investigateTitle: "Enquêter ensuite",
    preserveTitle: "Préserver les preuves", notifyTitle: "Qui avertir, dans l’ordre",
    doNotTitle: "Ne jamais faire", recoveryTitle: "Récupération et durcissement",
    playbookTitle: "3) Plan d’urgence de ce secteur",
    playbookSub: "Travaillez dans l’ordre et cochez ce qui est fait. Si les instructions officielles de votre banque/organisation diffèrent, les leurs priment.",
    playbook: {
      mobile: [
        "Depuis un appareil propre séparé : changez les mots de passe Apple/Google et e-mail, fermez toute session et tout appareil inconnu.",
        "Appelez votre opérateur : demandez tout changement SIM/eSIM, gelez les changements de SIM, mettez un PIN de ligne.",
        "Documentez avant de supprimer : captures des appareils, sessions, profils, applications et permissions inconnus, avec heures.",
        "Mettez à jour système et applications ; retirez le profil/application inconnu après documentation — si une surveillance par un proche est possible, cherchez une aide spécialisée avant de supprimer, pour votre sécurité et les preuves.",
        "Reconnectez les applications bancaires depuis l’appareil propre, revoyez les bénéficiaires, activez passkeys et vérification par application d’authentification.",
        "Signalez à la police en cas d’infraction/surveillance/extorsion et gardez le mobile tel quel ; pas de réinitialisation d’usine avant préservation des preuves.",
      ],
      bank: [
        "Appelez la banque maintenant via l’application officielle ou le numéro sur votre carte/relevé — jamais un numéro du message suspect. En Allemagne : blocage central cartes/banque en ligne 116 116 (de l’étranger +49 116 116).",
        "Gelez cartes et banque en ligne, contestez les opérations non autorisées, demandez remboursements/délais et notez le numéro de dossier.",
        "Depuis un appareil propre : changez les mots de passe banque et e-mail, fermez appareils et sessions inconnus.",
        "Revoyez avec la banque : bénéficiaires, prélèvements, limites et changements de coordonnées/adresse.",
        "Vérifiez votre SIM chez l’opérateur (changement de SIM), remplacez-la si besoin, passez les TAN sur application/appareil sûr.",
        "Déposez plainte, vérifiez votre rapport de crédit (Schufa en Allemagne) pour vol d’identité, gardez relevés et captures.",
      ],
      gov: [
        "Escaladez immédiatement vers la sécurité IT/CISO et le délégué à la protection des données, suivez le plan de réponse de votre organisation — n’enquêtez pas seul au-delà de votre autorité.",
        "Isolez machines/comptes touchés, désactivez les comptes compromis, révoquez sessions et jetons — sans effacer ni redémarrer en perdant les preuves.",
        "Préservez journaux, images système, horodatages exacts et chaîne de conservation ; documentez qui a remarqué quoi, quand.",
        "Délimitez le périmètre : quels comptes, systèmes, règles de courrier et données l’attaquant a atteints ou sortis.",
        "Notifications (orientation, pas un avis juridique) : les entités NIS2 signalent à BSI/BBK en étapes 24 h/72 h/un mois, les violations de données personnelles vont en général à l’autorité de protection sous 72 heures, plainte via la Zentrale Ansprechstelle Cybercrime (ZAC) de votre Land — confirmez les devoirs exacts avec DPO et équipe juridique.",
        "Reconstruisez depuis des copies propres, faites tourner tous secrets et clés, revoyez les privilèges, documentez les leçons.",
      ],
    },
    emergency: {
      mobile: "Urgence Allemagne : police 110 en cas de danger/infraction en cours. Votre opérateur pour les changements de SIM ; changez les comptes d’abord depuis un appareil propre.",
      bank: "En Allemagne : bloquez cartes/banque en ligne au 116 116 (de l’étranger +49 116 116) — puis votre banque via l’application officielle, police 110 en cas d’infraction en cours.",
      gov: "D’abord sécurité IT et délégué à la protection des données de votre organisation. En Allemagne : signalements NIS2 à BSI/BBK, plainte via la Zentrale Ansprechstelle Cybercrime (ZAC) de votre Land.",
    },
    progress: "{done} sur {total} faits",
    copyReport: "Copier un rapport d’incident prêt", copied: "Rapport copié ✓",
    reportTitle: "Rapport de suspicion d’intrusion — BismarkShield",
    reportSector: "Secteur", reportSymptoms: "Symptômes observés",
    reportLocal: "Motifs du scan local", reportVerdict: "Résultat du triage",
    reportNone: "Rien de précisé encore",
  },
  tr: {
    title: "İhlal Tespit Merkezi",
    badge: "Savunma aracı — yalnızca kendi varlıklarınız veya açık izin",
    sub: "Telefonunuz, banka hesabınız veya kurum sisteminiz ele mi geçirildi? Belirtileri işaretleyin, kendi kanıtlarınızı yapıştırın; şüphe puanı, yapay zekâ triyajı ve adım adım müdahale ve bildirim planı alın.",
    honest: "Dürüstçe: Bir tarayıcı, banka veya devlet kurumu sistemlerini içeriden inceleyemez; izinsiz yapmak hukuka aykırı olur. Bu araç, cihazınızda, hesabınızda ve size ait ya da inceleme yetkiniz olan kayıtlarda ihlal işaretlerini tespit eder, doğru müdahale ve bildirime yönlendirir. İşte: önce kurumunuzun olay müdahale planını izleyin, başkalarının verilerini asla yapıştırmayın.",
    sectors: {
      mobile: { name: "Telefonlar", desc: "Telefonunuz, hesaplarınız ve SIM" },
      bank: { name: "Bankalar", desc: "Hesabınız, kartlarınız ve transferler" },
      gov: { name: "Devlet kurumları", desc: "Değerlendirme yetkiniz olan bir sistem" },
    },
    symptomsTitle: "1) Belirtiler — yalnızca gerçekten fark ettiklerinizi işaretleyin",
    symptomsSub: "Her belirti tehlikesine göre ağırlıklıdır. Tek zayıf işaret genelde zararsızdır; bağımsız işaretlerin birleşmesi şüpheyi artırır.",
    symptoms: {
      mobile: [
        "Apple/Google hesabımda bilinmeyen cihaz veya oturum",
        "Parola, iki adımlı doğrulama veya kurtarma bilgileri benden habersiz değişti",
        "SIM aniden hizmet dışı, eSIM değişti veya operatörden istemediğim mesajlar",
        "Kurmadığım uygulamalar/profiller (profil/VPN/cihaz yönetimi) veya garip erişilebilirlik izinleri",
        "Telefonumdan göndermediğim mesaj/arama, ya da arkadaşlara benden garip mesajlar gitti",
        "Kamera/mikrofon göstergesi kendiliğinden açık veya ekran dokunmadan hareket ediyor",
        "Açıklanamayan pil, ısınma ve veri kullanımı artışı",
        "Açılır pencereler, garip sitelere yönlendirme, sahte virüs uyarıları",
        "Biri yalnızca telefonumdaki özel şeyleri biliyor veya her zaman konumumu biliyor",
      ],
      bank: [
        "Yapmadığım transferler veya yeni alıcılar",
        "İstemediğim giriş/yeni cihaz/parola sıfırlama uyarıları",
        "İletişim bilgileri, transfer limitleri veya düzenli ödemeler habersiz değişti",
        "Bilinmeyen kart ödemeleri veya garip küçük deneme tutarları",
        "Başlatmadığım işlemler için onay/TAN istekleri geliyor",
        "Banka uygulaması kilitli veya giriş bilgilerim aniden geçersiz",
        "“Bankadan” TAN veya uzaktan erişim yazılımı isteyen arama/mesajlar",
        "SIM hizmet dışı kaldı, ardından garip banka uyarıları geldi",
        "Ekstre/mektuplar gelmiyor veya bankadaki adresim değişmiş",
      ],
      gov: [
        "Çok sayıda başarısızlıktan sonra başarılı giriş veya imkânsız yer/ülkeden giriş",
        "Yönetimin bilgisi olmadan yeni admin hesabı veya geniş yetkiler verildi",
        "Hesap sahibinin tanımadığı posta yönlendirme/vekil kuralları",
        "İki adımlı doğrulama kapatıldı/sıfırlandı veya anormal oturum/token",
        "Antivirüs/EDR kapatıldı veya kayıtlar silindi/boşluklu",
        "Açıklanamayan dev indirme/yükleme veya ağ dışına veri taşıma",
        "Fidye notu veya dosyalar yeniden adlandırıldı/şifrelendi",
        "Garip saat/ülkelerden VPN girişi veya uyuyan hesap yeniden aktif",
        "Vatandaşlar/meslektaşlar adreslerimizden phishing bildiriyor",
      ],
    },
    scoreLabel: "Belirti şüphe puanı",
    scoreLevels: ["Düşük", "İzlemeye değer", "Yüksek şüphe", "Şimdi harekete geç"],
    scoreAdvice: [
      "Güçlü işaret yok. Güncellemeler ve iki adımlı doğrulama açık kalsın, izleyin.",
      "Sakin kontrol gerektiren işaretler: bugün oturum, cihaz ve uyarıları gözden geçirin.",
      "Tehlikeli işaretler birleşiyor: aşağıdaki müdahaleye başlayın, kanıtları şimdi toplayın.",
      "Devam eden ihlal/dolandırıcılık olabilir: acil adımları analizden önce hemen uygulayın.",
    ],
    reset: "Sıfırla", savedNote: "Seçimleriniz yalnızca bu cihazda saklanır.",
    evidenceTitle: "2) Kanıtlar — kayıtlar, uyarılar, işlemler",
    evidenceSub: "Size ait olanı yapıştırın: giriş kayıtları, güvenlik uyarıları, şüpheli mesajlar, banka işlemleri veya yetkili sistem kaydı. İlk tarama cihazınızda anında çalışır, hiçbir şey gönderilmez.",
    evidencePh: "Kanıtları buraya yapıştırın… örn. giriş kaydı satırları, banka uyarısı metni, saatleriyle şüpheli işlemler",
    contextPh: "Bağlam: ne zaman başladı? Öncesinde ne değişti (dokunulan bağlantı, arama, güncelleme, seyahat)?",
    maskLabel: "Yapay zekâ triyajına göndermeden önce hassas verileri otomatik gizle",
    maskNote: "IBAN, e-posta, telefon ve uzun numaralar gizlenir. Yine de kendiniz kontrol edin: parola, PIN veya TAN, başkalarının verilerini asla yapıştırmayın.",
    localTitle: "Anında yerel tarama (cihazınızda)",
    localNone: "Metinde henüz bilinen desen yok. Kanıt yapıştırın veya yalnızca belirtilerle devam edin.",
    localLines: "eşleşen satır", linesUnit: "×",
    patterns: {
      failedLogin: "Başarısız girişler", loginSuccess: "Başarılı giriş",
      passwordReset: "Parola sıfırlama/değiştirme", mfaChange: "İki adımlı doğrulama değişti/kapatıldı",
      newDevice: "Yeni cihaz/oturum", forwarding: "Posta yönlendirme/vekil",
      privilege: "Admin hakkı/yeni hesap", simChange: "SIM/eSIM değişimi",
      transfer: "Transfer/ödeme", remoteAccess: "Uzaktan erişim",
      malware: "Kötü amaçlı yazılım/fidye", exfil: "Büyük veri aktarımı/indirme",
      avDisabled: "Koruma kapatıldı/kayıtlar silindi", locationAnomaly: "Garip yer/ülke",
    },
    analyzeBtn: "Kanıtları yapay zekâ ile triyaj et", analyzing: "Triyaj sürüyor…",
    needInput: "Önce en az bir belirti işaretleyin veya kanıt yapıştırın.",
    analyzeError: "Triyaj şu an başarısız. Aşağıdaki acil adımları uygulayıp birazdan tekrar deneyin.",
    verdicts: {
      likely_compromised: "Muhtemelen ele geçirilmiş / dolandırıcılık sürüyor", suspicious: "Şüpheli — müdahale et ve araştır",
      likely_benign: "Muhtemelen zararsız", unclear: "Belirsiz — yetersiz kanıt",
    },
    confidence: "İhlal/dolandırıcılık olasılığı", severityLabel: "Şiddet",
    severities: { low: "Düşük", medium: "Orta", high: "Yüksek", critical: "Kritik" },
    likelyAttack: "En olası saldırı", indicatorsTitle: "İhlal göstergeleri",
    benignTitle: "Olası zararsız açıklamalar",
    containmentTitle: "Müdahale — ilk 60 dakika", investigateTitle: "Sonra araştır",
    preserveTitle: "Kanıtları koru", notifyTitle: "Kime, hangi sırayla bildir",
    doNotTitle: "Asla yapma", recoveryTitle: "Kurtarma ve sertleştirme",
    playbookTitle: "3) Bu sektör için acil plan",
    playbookSub: "Sırayla çalışın, yaptıklarınızı işaretleyin. Bankanızın/kurumunuzun resmi talimatları farklıysa onlar geçerlidir.",
    playbook: {
      mobile: [
        "Ayrı temiz bir cihazdan: Apple/Google ve e-posta parolalarını değiştirin, bilinmeyen her oturum ve cihazı kapatın.",
        "Operatörünüzü arayın: SIM/eSIM değişimi sorun, SIM değişimini dondurun, hat PIN'i koyun.",
        "Silmeden önce belgeleyin: bilinmeyen cihaz, oturum, profil, uygulama ve izinlerin saatli ekran görüntüleri.",
        "Telefon sistemini ve uygulamaları güncelleyin; bilinmeyen profil/uygulamayı belgeledikten sonra kaldırın — tanıdık birinin gözetimi mümkünse, güvenliğiniz ve kanıtlar için silmeden önce uzman yardımı alın.",
        "Banka uygulamalarına temiz cihazdan yeniden girin, alıcıları gözden geçirin, passkey ve doğrulama uygulaması açın.",
        "Suç/gözetim/şantaj varsa polise bildirin, telefonu olduğu gibi saklayın; kanıtlar korunmadan fabrika sıfırlaması yapmayın.",
      ],
      bank: [
        "Bankayı şimdi resmi uygulamadan veya kart/ekstrenizdeki numaradan arayın — şüpheli mesajdaki numaradan asla. Almanya'da: merkezi kart/çevrimiçi bankacılık engelleme 116 116 (yurt dışından +49 116 116).",
        "Kartları ve çevrimiçi bankacılığı dondurun, yetkisiz işlemlere itiraz edin, iade/itiraz sürelerini sorun, dosya numarasını alın.",
        "Temiz cihazdan: banka ve e-posta parolalarını değiştirin, bilinmeyen kayıtlı cihaz ve oturumları kapatın.",
        "Bankayla gözden geçirin: alıcılar, düzenli ödemeler, transfer limitleri, iletişim/adres değişiklikleri.",
        "SIM'inizi operatörde kontrol edin (SIM değişimi), gerekirse değiştirin, TAN'ı güvenli uygulama/cihaza taşıyın.",
        "Polise bildirin, kimlik hırsızlığı için kredi raporunuzu (Almanya'da Schufa) kontrol edin, ekstre ve ekran görüntülerini saklayın.",
      ],
      gov: [
        "Hemen IT güvenliği/CISO ve veri koruma görevlisine yükseltin, kurumunuzun olay müdahale planını izleyin — yetkiniz dışında tek başınıza araştırmayın.",
        "Etkilenen sistem/hesapları izole edin, ele geçirilmiş hesapları kapatın, oturum ve tokenları iptal edin — kanıtları silmeden veya yeniden başlatıp kaybetmeden.",
        "Kayıtları, sistem görüntülerini, kesin zaman damgalarını ve gözetim zincirini koruyun; kimin neyi ne zaman fark ettiğini belgeleyin.",
        "Kapsamı belirleyin: saldırgan hangi hesap, sistem, posta kuralı ve veriye ulaştı veya dışarı taşıdı.",
        "Bildirimler (yönlendirme, hukuki tavsiye değil): NIS2 kuruluşları BSI/BBK'ya 24 saat/72 saat/bir ay aşamalarıyla bildirir, kişisel veri ihlalleri genelde 72 saat içinde veri koruma makamına gider, polis bildirimi eyaletinizin Zentrale Ansprechstelle Cybercrime (ZAC) birimi üzerinden — kesin yükümlülükleri DPO ve hukuk ekibiyle doğrulayın.",
        "Temiz kopyalardan yeniden kurun, tüm sır ve anahtarları döndürün, yetkileri gözden geçirin, dersleri belgeleyin.",
      ],
    },
    emergency: {
      mobile: "Almanya acil: tehlike/süren suçta polis 110. SIM değişimi için operatörünüz; hesapları önce temiz cihazdan değiştirin.",
      bank: "Almanya'da: kart/çevrimiçi bankacılığı 116 116 ile engelleyin (yurt dışından +49 116 116) — sonra resmi uygulamadan bankanız, süren suçta polis 110.",
      gov: "Önce kurumunuzun IT güvenliği ve veri koruma görevlisi. Almanya'da: NIS2 bildirimleri BSI/BBK'ya, polis bildirimi eyaletinizin Zentrale Ansprechstelle Cybercrime (ZAC) birimi üzerinden.",
    },
    progress: "{done}/{total} tamamlandı",
    copyReport: "Hazır olay raporunu kopyala", copied: "Rapor kopyalandı ✓",
    reportTitle: "Şüpheli ihlal raporu — BismarkShield",
    reportSector: "Sektör", reportSymptoms: "Gözlenen belirtiler",
    reportLocal: "Yerel taramanın bulduğu desenler", reportVerdict: "Triyaj sonucu",
    reportNone: "Henüz belirtilmedi",
  },
};

const WEIGHTS: Record<Sector, number[]> = {
  mobile: [25, 25, 25, 20, 20, 15, 8, 10, 18],
  bank: [30, 25, 25, 20, 25, 15, 18, 25, 12],
  gov: [25, 30, 25, 25, 25, 20, 35, 20, 18],
};

const PATTERNS: { id: PatternId; re: RegExp; severity: "low" | "medium" | "high" }[] = [
  { id: "failedLogin", severity: "medium", re: /failed (login|sign[- ]?in|logon)|login failed|invalid (password|credentials)|authentication failure|fehlgeschlagene anmeldung|anmeldung fehlgeschlagen|falsches passwort|فشل تسجيل الدخول|محاولة دخول فاشلة|كلمة مرور خاطئة|4625|event ?id[: ]?4625/i },
  { id: "loginSuccess", severity: "low", re: /successful (login|sign[- ]?in)|login success|signed in|erfolgreiche anmeldung|erfolgreich angemeldet|تسجيل دخول ناجح|دخول ناجح|4624/i },
  { id: "passwordReset", severity: "high", re: /password (reset|changed|change)|reset your password|passwort (zurückgesetzt|geändert|änderung)|kennwort geändert|إعادة تعيين كلمة المرور|تغيير كلمة المرور|4723|4724/i },
  { id: "mfaChange", severity: "high", re: /(2fa|mfa|two[- ]factor|two[- ]step|authenticator).{0,40}(disabled|removed|reset|changed|deaktiviert|zurückgesetzt|geändert|تعطيل|إلغاء|تغيير)|تعطيل التحقق|zwei[- ]schritt.{0,30}deaktiviert/i },
  { id: "newDevice", severity: "high", re: /new (device|sign[- ]?in|session|login)|unknown device|unrecognized device|neues gerät|neue anmeldung|unbekanntes gerät|جهاز جديد|جلسة جديدة|جهاز غريب|تسجيل دخول جديد/i },
  { id: "forwarding", severity: "high", re: /forwarding (rule|address)|mail(box)? (forward|delegate)|inbox rule|weiterleitungsregel|postfach.{0,20}weiterleitung|stellvertreter|قاعدة تحويل|تحويل البريد|تفويض صندوق/i },
  { id: "privilege", severity: "high", re: /added to (the )?(administrators|domain admins|admin)|new (admin|administrator) account|privilege (escalation|granted)|admin[- ]rechte (vergeben|erteilt)|neues admin|صلاحيات مدير|حساب مدير جديد|منح صلاحيات|4720|4732|4728/i },
  { id: "simChange", severity: "high", re: /sim (swap|changed|change|replaced)|esim (activated|changed|transfer)|neue sim|sim[- ]karte (gewechselt|aktiviert)|تغيير الشريحة|شريحة جديدة|تبديل الشريحة/i },
  { id: "transfer", severity: "medium", re: /transfer|überweisung|zahlung|lastschrift|abbuchung|تحويل|حوالة|خصم|دفع|sepa|wire|payment (sent|to)/i },
  { id: "remoteAccess", severity: "high", re: /anydesk|teamviewer|rustdesk|screenconnect|remote (access|desktop|control)|fernwartung|fernzugriff|تحكم عن بُعد|برنامج تحكم/i },
  { id: "malware", severity: "high", re: /ransomware|ransom note|files? (have been )?encrypted|malware|trojan|backdoor|schadsoftware|dateien verschlüsselt|lösegeld|برنامج فدية|تشفير الملفات|برمجيات خبيثة|\.locked\b|\.encrypted\b/i },
  { id: "exfil", severity: "high", re: /data (exfiltration|transfer|download)|large (download|upload|transfer)|downloaded \d+ ?(gb|mb)|großer download|datenabfluss|تنزيل ضخم|نقل بيانات|تسريب بيانات|rclone|megasync|anonfiles/i },
  { id: "avDisabled", severity: "high", re: /(antivirus|defender|edr|endpoint protection).{0,40}(disabled|stopped|turned off|deaktiviert|gestoppt|تعطيل)|logs? (deleted|cleared)|protokolle gelöscht|حذف السجلات|تعطيل مضاد|1102/i },
  { id: "locationAnomaly", severity: "medium", re: /impossible travel|unusual (location|country)|new country|unbekannter standort|ungewöhnlicher ort|موقع غريب|بلد غريب|دخول من بلد/i },
];

function maskSensitive(text: string): string {
  return text
    .replace(/\b[A-Z]{2}\d{2}(?:[ ]?\d{4}){2,7}(?:[ ]?\d{1,3})?\b/g, "[IBAN]")
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "[email]")
    .replace(/\+?\d[\d\s/-]{7,}\d/g, (m) => (m.replace(/\D/g, "").length >= 8 ? "[number]" : m));
}

function fmt(template: string, vars: Record<string, number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ""));
}

interface LocalFinding { id: PatternId; count: number; severity: "low" | "medium" | "high"; lines: string[] }

function scanEvidence(text: string): LocalFinding[] {
  if (!text.trim()) return [];
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const out: LocalFinding[] = [];
  for (const p of PATTERNS) {
    const matched = lines.filter((l) => p.re.test(l));
    const globalCount = (text.match(new RegExp(p.re.source, "gi")) ?? []).length;
    const count = Math.max(matched.length, Math.min(globalCount, 999));
    if (count > 0) {
      out.push({
        id: p.id, count, severity: p.severity,
        lines: matched.slice(0, 3).map((l) => maskSensitive(l.trim()).slice(0, 180)),
      });
    }
  }
  const sevRank = { high: 0, medium: 1, low: 2 } as const;
  return out.sort((a, b) => sevRank[a.severity] - sevRank[b.severity] || b.count - a.count);
}

type BoolMap = Record<Sector, boolean[]>;

function emptyMap(len: number): BoolMap {
  return {
    mobile: Array.from({ length: len }, () => false),
    bank: Array.from({ length: len }, () => false),
    gov: Array.from({ length: len }, () => false),
  };
}

function loadMap(key: string, len: number): BoolMap {
  try {
    const raw = window.localStorage.getItem(key);
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (parsed && typeof parsed === "object") {
      const rec = parsed as Record<string, unknown>;
      const pick = (s: Sector) => {
        const arr = rec[s];
        return Array.from({ length: len }, (_, i) => Array.isArray(arr) && arr[i] === true);
      };
      return { mobile: pick("mobile"), bank: pick("bank"), gov: pick("gov") };
    }
  } catch { /* private mode */ }
  return emptyMap(len);
}

const SEV_STYLE: Record<string, string> = {
  low: "border-[var(--ok)] text-[var(--ok)]",
  medium: "border-[var(--warn)] text-[var(--warn)]",
  high: "border-[var(--danger)] text-[var(--danger)]",
  critical: "border-[var(--danger)] text-[var(--danger)]",
};

export function BreachCenter({ lang }: { lang: BreachLang }) {
  const aiConsent = useAiConsent();
  const t = S[lang];
  const [sector, setSector] = useState<Sector>("mobile");
  const [symptoms, setSymptoms] = useState<BoolMap>(() => loadMap("bv-breach-symptoms", 9));
  const [playbook, setPlaybook] = useState<BoolMap>(() => loadMap("bv-breach-playbook", 6));
  const [evidence, setEvidence] = useState("");
  const [context, setContext] = useState("");
  const [mask, setMask] = useState(true);
  const [result, setResult] = useState<BreachResult | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try { window.localStorage.setItem("bv-breach-symptoms", JSON.stringify(symptoms)); } catch { /* ignore */ }
  }, [symptoms]);
  useEffect(() => {
    try { window.localStorage.setItem("bv-breach-playbook", JSON.stringify(playbook)); } catch { /* ignore */ }
  }, [playbook]);

  const checked = symptoms[sector];
  const score = Math.min(100, checked.reduce((sum, on, i) => sum + (on ? (WEIGHTS[sector][i] ?? 0) : 0), 0));
  const level = score >= 70 ? 3 : score >= 45 ? 2 : score >= 20 ? 1 : 0;
  const findings = useMemo(() => scanEvidence(evidence), [evidence]);
  const selectedLabels = t.symptoms[sector].filter((_, i) => checked[i]);

  const mut = useMutation({
    mutationFn: () =>
      api.analyzeBreach({
        sector,
        symptoms: selectedLabels,
        evidence: (mask ? maskSensitive(evidence) : evidence).trim(),
        context: (mask ? maskSensitive(context) : context).trim(),
        localFindings: findings.map((f) => `${t.patterns[f.id]}: ${f.count}`),
        language: lang,
        aiConsent: hasAiConsent(),
      }),
    onSuccess: (data) => { setResult(data); setError(""); },
    onError: () => { setResult(null); setError(t.analyzeError); },
  });

  function submit() {
    if (selectedLabels.length === 0 && !evidence.trim()) { setError(t.needInput); return; }
    setError("");
    mut.mutate();
  }

  function toggle(map: BoolMap, setMap: (m: BoolMap) => void, i: number) {
    const next = { ...map, [sector]: map[sector].map((v, j) => (j === i ? !v : v)) };
    setMap(next);
  }

  const playDone = playbook[sector].filter(Boolean).length;

  async function copyReport() {
    const lines = [
      t.reportTitle,
      `${t.reportSector}: ${t.sectors[sector].name}`,
      (() => { const d = new Date(); const pad = (n: number) => String(n).padStart(2, "0"); return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`; })(),
      "",
      `${t.reportSymptoms} (${score}%):`,
      ...(selectedLabels.length ? selectedLabels.map((s) => `- ${s}`) : [`- ${t.reportNone}`]),
      "",
      `${t.reportLocal}:`,
      ...(findings.length ? findings.map((f) => `- ${t.patterns[f.id]}: ${f.count}`) : [`- ${t.reportNone}`]),
    ];
    if (result) {
      lines.push("", `${t.reportVerdict}: ${t.verdicts[result.verdict]} (${result.confidence}%)`, result.summary, "",
        `${t.containmentTitle}:`, ...result.containmentNow.map((s, i) => `${i + 1}. ${s}`));
    }
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch { /* clipboard unavailable */ }
  }

  const sectorIcons: Record<Sector, typeof Smartphone> = { mobile: Smartphone, bank: Landmark, gov: Building2 };
  const verdictStyle: Record<BreachResult["verdict"], string> = {
    likely_compromised: "border-[var(--danger)] text-[var(--danger)]",
    suspicious: "border-[var(--warn)] text-[var(--warn)]",
    likely_benign: "border-[var(--ok)] text-[var(--ok)]",
    unclear: "border-[var(--border)] text-[var(--dim)]",
  };
  const listBlocks = result
    ? ([
        [t.containmentTitle, result.containmentNow, Siren, "text-[var(--danger)]"],
        [t.investigateTitle, result.investigateNext, Search, "text-[var(--accent)]"],
        [t.preserveTitle, result.preserveEvidence, Archive, "text-[var(--accent)]"],
        [t.notifyTitle, result.notifyWho, BellRing, "text-[var(--warn)]"],
        [t.doNotTitle, result.doNot, Ban, "text-[var(--danger)]"],
        [t.recoveryTitle, result.recovery, Wrench, "text-[var(--ok)]"],
      ] as const).filter(([, items]) => items.length > 0)
    : [];

  return (
    <section data-guide="breach-center" aria-label={t.title} className="mt-8 rounded-3xl border-2 border-[var(--accent)] bg-[var(--surface)] p-4 sm:p-6">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="flex items-center gap-2 text-lg font-bold">
          <Radar size={20} className="text-[var(--accent)]" aria-hidden /> {t.title}
        </h3>
        <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--accent)]">{t.badge}</span>
      </div>
      <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{t.sub}</p>
      <ModuleNote id="breach" lang={lang} />
      <p className="mt-3 rounded-2xl border border-[var(--border)] bg-[var(--surface2)] p-3 text-sm leading-relaxed text-[var(--dim)]">{t.honest}</p>

      {/* Sector tabs */}
      <div className="mt-4 grid grid-cols-3 gap-2" role="group" aria-label={t.title}>
        {(Object.keys(t.sectors) as Sector[]).map((s) => {
          const Icon = sectorIcons[s];
          const active = sector === s;
          return (
            <button
              key={s}
              type="button"
              aria-pressed={active}
              onClick={() => { setSector(s); setResult(null); setError(""); }}
              className={`rounded-2xl border p-3 text-start ${active ? "border-[var(--accent)] bg-[var(--accent-soft)]" : "border-[var(--border)] bg-[var(--surface2)]"}`}
            >
              <Icon size={22} className="text-[var(--accent)]" aria-hidden />
              <span className="mt-1 block text-sm font-bold leading-snug">{t.sectors[s].name}</span>
              <span className="mt-0.5 hidden text-xs leading-snug text-[var(--dim)] sm:block">{t.sectors[s].desc}</span>
            </button>
          );
        })}
      </div>

      {/* Symptoms */}
      <div className="mt-5">
        <h4 className="flex items-center gap-2 text-base font-bold">
          <FileWarning size={18} className="text-[var(--accent)]" aria-hidden /> {t.symptomsTitle}
        </h4>
        <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{t.symptomsSub}</p>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {t.symptoms[sector].map((label, i) => (
            <li key={label}>
              <label className={`flex cursor-pointer items-start gap-2.5 rounded-2xl border p-3 text-sm leading-relaxed ${checked[i] ? "border-[var(--accent)] bg-[var(--accent-soft)]" : "border-[var(--border)] bg-[var(--surface2)]"}`}>
                <input
                  type="checkbox"
                  aria-label={label}
                  checked={checked[i] ?? false}
                  onChange={() => toggle(symptoms, setSymptoms, i)}
                  className="mt-0.5 shrink-0"
                />
                <span>{label}</span>
                <span className="ms-auto shrink-0 rounded-full border border-[var(--border)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--dim)]" dir="ltr">
                  +{WEIGHTS[sector][i] ?? 0}
                </span>
              </label>
            </li>
          ))}
        </ul>
        <div className="mt-3 rounded-2xl bg-[var(--surface2)] p-3">
          <p className="flex flex-wrap items-baseline gap-2 text-sm">
            <span className="font-bold">{t.scoreLabel}:</span>
            <span dir="ltr" className="text-2xl font-bold">{score}%</span>
            <span className={`font-bold ${level >= 3 ? "text-[var(--danger)]" : level === 2 ? "text-[var(--warn)]" : level === 1 ? "text-[var(--accent)]" : "text-[var(--ok)]"}`}>
              {t.scoreLevels[level]}
            </span>
            <button
              type="button"
              onClick={() => setSymptoms({ ...symptoms, [sector]: Array.from({ length: 9 }, () => false) })}
              className="ms-auto rounded-full border border-[var(--border)] px-2.5 py-1 text-xs font-semibold text-[var(--dim)]"
            >
              {t.reset}
            </button>
          </p>
          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[var(--border)]" dir="ltr">
            <div
              className={`h-full rounded-full transition-all ${score >= 70 ? "bg-[var(--danger)]" : score >= 45 ? "bg-[var(--warn)]" : score >= 20 ? "bg-[var(--accent)]" : "bg-[var(--ok)]"}`}
              style={{ width: `${score}%` }}
            />
          </div>
          <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">{t.scoreAdvice[level]}</p>
          <p className="mt-1 text-xs text-[var(--dim)]">{t.savedNote}</p>
        </div>
      </div>

      {/* Evidence */}
      <div className="mt-6">
        <h4 className="flex items-center gap-2 text-base font-bold">
          <FlaskConical size={18} className="text-[var(--accent)]" aria-hidden /> {t.evidenceTitle}
        </h4>
        <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{t.evidenceSub}</p>
        <AiConsentGate lang={lang} />
        <ModuleNote id="breachEvidence" lang={lang} />
        <textarea
          {...FIELDS.analyzeBreach.evidence}
          value={evidence}
          onChange={(e) => setEvidence(e.target.value)}
          placeholder={t.evidencePh}
          aria-label={t.evidenceTitle}
          rows={6}
          dir="auto"
          className="mt-3 w-full rounded-2xl border border-[var(--border)] bg-[var(--surface2)] p-3 text-sm leading-relaxed text-[var(--text)]"
        />
        <input
          {...FIELDS.analyzeBreach.context}
          type="text"
          value={context}
          onChange={(e) => setContext(e.target.value)}
          placeholder={t.contextPh}
          aria-label={t.contextPh}
          className="mt-2 w-full rounded-full border border-[var(--border)] bg-[var(--surface2)] px-4 py-2.5 text-sm text-[var(--text)]"
        />
        <label className="mt-3 flex cursor-pointer items-start gap-2.5 text-sm leading-relaxed">
          <input type="checkbox" aria-label={t.maskLabel} checked={mask} onChange={(e) => setMask(e.target.checked)} className="mt-0.5 shrink-0" />
          <span>
            <span className="flex items-center gap-1.5 font-semibold"><EyeOff size={15} className="text-[var(--accent)]" aria-hidden /> {t.maskLabel}</span>
            <span className="mt-0.5 block text-xs leading-relaxed text-[var(--dim)]">{t.maskNote}</span>
          </span>
        </label>

        <div className="mt-3 rounded-2xl bg-[var(--surface2)] p-3">
          <h5 className="text-sm font-bold">{t.localTitle}</h5>
          {findings.length === 0 ? (
            <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{t.localNone}</p>
          ) : (
            <ul className="mt-2 space-y-2">
              {findings.map((f) => (
                <li key={f.id} className="rounded-xl border border-[var(--border)] p-2.5">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-bold">
                    {t.patterns[f.id]}
                    <span dir="ltr" className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-xs font-bold text-[var(--accent)]">
                      {f.count}{t.linesUnit === "×" ? "×" : ` ${t.linesUnit}`}
                    </span>
                    <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${SEV_STYLE[f.severity]}`}>
                      {t.severities[f.severity]}
                    </span>
                  </p>
                  {f.lines.length > 0 && (
                    <ul className="mt-1.5 space-y-1">
                      {f.lines.map((line, i) => (
                        <li key={i} dir="auto" className="truncate font-mono text-xs text-[var(--dim)]">{line}</li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        <button
          type="button"
          onClick={submit}
          disabled={mut.isPending || !aiConsent}
          aria-busy={mut.isPending}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-4 py-3 text-base font-bold text-[var(--on-accent)] disabled:opacity-60 sm:w-auto sm:px-8"
        >
          <ShieldAlert size={18} aria-hidden />
          {mut.isPending ? t.analyzing : t.analyzeBtn}
        </button>
        {error && <p className="mt-2 text-sm font-semibold text-[var(--danger)]">{error}</p>}
      </div>

      {/* AI triage result */}
      {result && (
        <div className="mt-5 space-y-4">
          <div className={`rounded-2xl border-2 p-4 ${verdictStyle[result.verdict]}`}>
            <p className="text-xl font-bold">{t.verdicts[result.verdict]}</p>
            <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-[var(--text)]">
              <span>{t.confidence}: <span dir="ltr" className="font-bold">{result.confidence}%</span></span>
              <span>{t.severityLabel}: <span className="font-bold">{t.severities[result.severity]}</span></span>
            </p>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[var(--border)]" dir="ltr">
              <div
                className={`h-full rounded-full ${result.confidence >= 70 ? "bg-[var(--danger)]" : result.confidence >= 40 ? "bg-[var(--warn)]" : "bg-[var(--ok)]"}`}
                style={{ width: `${result.confidence}%` }}
              />
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[var(--text)]">{spacePercents(result.summary)}</p>
            {result.likelyAttack && (
              <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">
                <span className="font-bold text-[var(--text)]">{t.likelyAttack}:</span> {result.likelyAttack}
              </p>
            )}
          </div>

          {result.indicators.length > 0 && (
            <div>
              <h5 className="text-sm font-bold">{t.indicatorsTitle}</h5>
              <ul className="mt-2 space-y-2">
                {result.indicators.map((ind, i) => (
                  <li key={i} className="rounded-2xl bg-[var(--surface2)] p-3">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-bold">
                      {spacePercents(ind.title)}
                      <span className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${SEV_STYLE[ind.severity]}`}>
                        {t.severities[ind.severity]}
                      </span>
                    </p>
                    <p className="mt-0.5 text-sm leading-relaxed text-[var(--dim)]">{spacePercents(ind.detail)}</p>
                    {ind.evidenceQuote && (
                      <blockquote dir="auto" className="mt-1.5 rounded-xl border border-[var(--border)] p-2 font-mono text-xs leading-relaxed text-[var(--dim)]">
                        {ind.evidenceQuote}
                      </blockquote>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {result.benignExplanations.length > 0 && (
            <div className="rounded-2xl bg-[var(--surface2)] p-3">
              <h5 className="flex items-center gap-1.5 text-sm font-bold text-[var(--ok)]">
                <Scale size={15} aria-hidden /> {t.benignTitle}
              </h5>
              <ul className="mt-2 space-y-1.5">
                {result.benignExplanations.map((s, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm leading-relaxed text-[var(--dim)]">
                    <Check size={15} className="mt-0.5 shrink-0 text-[var(--ok)]" aria-hidden /> {s}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            {listBlocks.map(([title, items, Icon, cls]) => (
              <div key={title} className="rounded-2xl bg-[var(--surface2)] p-3">
                <h5 className={`flex items-center gap-1.5 text-sm font-bold ${cls}`}>
                  <Icon size={15} aria-hidden /> {title}
                </h5>
                <ol className="mt-2 list-decimal space-y-1.5 ps-5">
                  {items.map((s, i) => (
                    <li key={i} className="text-sm leading-relaxed text-[var(--dim)]">{s}</li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Emergency playbook */}
      <div className="mt-6">
        <h4 className="flex items-center gap-2 text-base font-bold">
          <ListChecks size={18} className="text-[var(--accent)]" aria-hidden /> {t.playbookTitle}
        </h4>
        <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{t.playbookSub}</p>
        <ModuleNote id="breachPlaybook" lang={lang} />
        <p className="mt-3 flex items-start gap-2 rounded-2xl border border-[var(--danger)] p-3 text-sm font-semibold leading-relaxed">
          <PhoneCall size={17} className="mt-0.5 shrink-0 text-[var(--danger)]" aria-hidden />
          <span>{t.emergency[sector]}</span>
        </p>
        <ol className="mt-3 space-y-2">
          {t.playbook[sector].map((step, i) => (
            <li key={step}>
              <label className={`flex cursor-pointer items-start gap-2.5 rounded-2xl border p-3 text-sm leading-relaxed ${playbook[sector][i] ? "border-[var(--ok)] bg-[var(--surface2)] opacity-80" : "border-[var(--border)] bg-[var(--surface2)]"}`}>
                <input
                  type="checkbox"
                  aria-label={step}
                  checked={playbook[sector][i] ?? false}
                  onChange={() => toggle(playbook, setPlaybook, i)}
                  className="mt-0.5 shrink-0"
                />
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[var(--accent)] text-xs font-bold text-[var(--accent)]" dir="ltr">
                  {i + 1}
                </span>
                <span className={playbook[sector][i] ? "line-through" : ""}>{step}</span>
              </label>
            </li>
          ))}
        </ol>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <span className="flex items-center gap-1.5 text-sm font-semibold text-[var(--dim)]">
            <ShieldCheck size={16} className="text-[var(--accent)]" aria-hidden />
            {fmt(t.progress, { done: playDone, total: 6 })}
          </span>
          <button
            type="button"
            onClick={() => setPlaybook({ ...playbook, [sector]: Array.from({ length: 6 }, () => false) })}
            className="rounded-full border border-[var(--border)] px-2.5 py-1 text-xs font-semibold text-[var(--dim)]"
          >
            {t.reset}
          </button>
          <button
            type="button"
            onClick={copyReport}
            className="ms-auto flex items-center gap-2 rounded-full border border-[var(--accent)] px-4 py-2 text-sm font-bold text-[var(--accent)]"
          >
            <Copy size={15} aria-hidden /> {copied ? t.copied : t.copyReport}
          </button>
        </div>
      </div>
    </section>
  );
}
