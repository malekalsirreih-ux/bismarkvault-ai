import { useEffect, useState } from "react";

// One session-scoped explicit AI consent for every AI surface (main
// analysis, result council/assistant, and the specialized tools), so the
// user is not asked again at each step. Consent lives only in this browser
// session (sessionStorage), never in the vault, and can be withdrawn at any
// surface. The server independently rejects every AI action that does not
// carry aiConsent=true.
const KEY = "bv-ai-consent-session";
// Cross-tab handshake keys carry only timestamps (events), never the
// consent itself: consent stays in sessionStorage of each tab, so it
// still dies with the browser session. A freshly opened tab asks the
// other tabs; a tab that already holds consent answers, and the new tab
// adopts it for its own session. Grant/revoke propagate the same way.
const EV_GRANT = "bv-ai-consent-granted-at";
const EV_REVOKE = "bv-ai-consent-revoked-at";
const EV_REQUEST = "bv-ai-consent-requested-at";
const EV_RESPONSE = "bv-ai-consent-responded-at";
function ping(key: string): void {
  try { localStorage.setItem(key, String(Date.now())); } catch { /* private mode */ }
}
let handshakeInstalled = false;
function installHandshake(): void {
  if (handshakeInstalled || typeof window === "undefined") return;
  handshakeInstalled = true;
  window.addEventListener("storage", (e) => {
    if (e.key === EV_REQUEST && hasAiConsent()) ping(EV_RESPONSE);
    else if (e.key === EV_RESPONSE && !hasAiConsent()) {
      try { sessionStorage.setItem(KEY, "1"); } catch { /* ignore */ }
      window.dispatchEvent(new Event("bv-ai-consent"));
    } else if (e.key === EV_GRANT && !hasAiConsent()) {
      try { sessionStorage.setItem(KEY, "1"); } catch { /* ignore */ }
      window.dispatchEvent(new Event("bv-ai-consent"));
    } else if (e.key === EV_REVOKE && hasAiConsent()) {
      try { sessionStorage.removeItem(KEY); } catch { /* ignore */ }
      window.dispatchEvent(new Event("bv-ai-consent"));
    }
  });
  // Ask sibling tabs whether this browser session already consented.
  if (!hasAiConsent()) ping(EV_REQUEST);
}

export function hasAiConsent(): boolean {
  try {
    return sessionStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export function setAiConsentSession(granted: boolean): void {
  try {
    if (granted) sessionStorage.setItem(KEY, "1");
    else sessionStorage.removeItem(KEY);
  } catch { /* session storage unavailable */ }
  ping(granted ? EV_GRANT : EV_REVOKE);
  window.dispatchEvent(new Event("bv-ai-consent"));
}

/** Reactive view of the single session consent, synced across surfaces. */
export function useAiConsent(): boolean {
  installHandshake();
  const [granted, setGranted] = useState<boolean>(() => hasAiConsent());
  useEffect(() => {
    const sync = () => setGranted(hasAiConsent());
    window.addEventListener("bv-ai-consent", sync);
    return () => window.removeEventListener("bv-ai-consent", sync);
  }, []);
  return granted;
}

const LABEL: Record<string, string> = {
  ar: "موافقة جلسة واحدة لكل أدوات الذكاء الاصطناعي:  أوافق على إرسال المحتوى الذي أدخله هنا إلى مزوّد ذكاء اصطناعي (OpenRouter ومزوّد النموذج، وقد تتم المعالجة خارج المنطقة الاقتصادية الأوروبية) لأدوات الذكاء الاصطناعي في هذه الجلسة فقط. لن أرسل كلمات مرور أو أرقامًا سرية.",
  en: "One session consent for all AI tools: I agree that the content I enter here is sent to an AI provider (OpenRouter and the model provider, possibly processed outside the EEA) for the AI tools in this session only. I will not send passwords or secret numbers.",
  de: "Eine Sitzungseinwilligung für alle KI-Werkzeuge: Ich stimme zu, dass der hier eingegebene Inhalt nur für die KI-Werkzeuge in dieser Sitzung an einen KI-Anbieter (OpenRouter und den Modellanbieter, ggf. Verarbeitung außerhalb des EWR) gesendet wird. Keine Passwörter oder Geheimnummern.",
  es: "Un único consentimiento de sesión para todas las herramientas de IA: Acepto que el contenido que introduzco aquí se envíe a un proveedor de IA (OpenRouter y el proveedor del modelo, posiblemente fuera del EEE) solo para las herramientas de IA de esta sesión. Sin contraseñas ni números secretos.",
  fr: "Un seul consentement de session pour tous les outils d’IA : J’accepte que le contenu saisi ici soit envoyé à un fournisseur d’IA (OpenRouter et le fournisseur du modèle, traitement possible hors EEE) uniquement pour les outils d’IA de cette session. Aucun mot de passe ni numéro secret.",
  tr: "Tüm yapay zekâ araçları için tek oturum onayı: Buraya girdiğim içeriğin yalnızca bu oturumdaki yapay zekâ araçları için bir yapay zekâ sağlayıcısına (OpenRouter ve model sağlayıcısı, AEA dışında işlenebilir) gönderilmesini kabul ediyorum. Parola veya gizli numara göndermeyeceğim.",
};

const GRANTED: Record<string, { active: string; revoke: string }> = {
  ar: { active: "موافقة الذكاء الاصطناعي مفعّلة لهذه الجلسة.", revoke: "إلغاء الموافقة" },
  en: { active: "AI consent is active for this session.", revoke: "Withdraw consent" },
  de: { active: "KI-Einwilligung für diese Sitzung aktiv.", revoke: "Einwilligung widerrufen" },
  es: { active: "Consentimiento de IA activo para esta sesión.", revoke: "Retirar el consentimiento" },
  fr: { active: "Consentement IA actif pour cette session.", revoke: "Retirer le consentement" },
  tr: { active: "Bu oturum için yapay zekâ onayı etkin.", revoke: "Onayı geri çek" },
};

const LOCAL_GATE: Record<string, { required: string; go: string }> = {
  ar: { required: "موافقة الذكاء الاصطناعي مطلوبة لهذه الأداة.", go: "الانتقال إلى الموافقة" },
  en: { required: "AI consent is required for this tool.", go: "Go to consent" },
  de: { required: "Für dieses Werkzeug ist die KI-Einwilligung erforderlich.", go: "Zur Einwilligung" },
  es: { required: "Se requiere el consentimiento de IA para esta herramienta.", go: "Ir al consentimiento" },
  fr: { required: "Le consentement IA est requis pour cet outil.", go: "Aller au consentement" },
  tr: { required: "Bu araç için yapay zekâ onayı gereklidir.", go: "Onaya git" },
};

/* Exactly one full gate is mounted at a time (the first surface claims
   it and releases on unmount). Every other surface still renders a compact
   local status beside its own tool: when consent is missing it is a scroll
   link to the full gate, and when consent is active it offers revocation
   in place. This keeps consent discoverable at the link checker and every
   other AI tool without repeating the long legal text. Revoking anywhere
   updates every strip immediately because all surfaces subscribe to the
   same session event. */
let primaryGate: symbol | null = null;
export function AiConsentGate({ lang }: { lang: string }) {
  const checked = useAiConsent();
  const [isPrimary, setIsPrimary] = useState(false);
  useEffect(() => {
    const mine = Symbol("bv-consent-gate");
    const claim = () => {
      if (primaryGate === null) { primaryGate = mine; setIsPrimary(true); }
      else if (primaryGate !== mine) setIsPrimary(false);
    };
    claim();
    window.addEventListener("bv-consent-gate", claim);
    return () => {
      window.removeEventListener("bv-consent-gate", claim);
      if (primaryGate === mine) {
        primaryGate = null;
        window.dispatchEvent(new Event("bv-consent-gate"));
      }
    };
  }, []);
  const g = GRANTED[lang] ?? GRANTED.en!;
  const local = LOCAL_GATE[lang] ?? LOCAL_GATE.en!;
  if (!isPrimary) {
    if (checked) {
      return (
        <div className="bv-ai-consent bv-ai-consent-local mt-3 flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm">
          <span className="font-semibold">{g.active}</span>
          <button
            type="button"
            onClick={() => setAiConsentSession(false)}
            className="min-h-11 font-bold text-[var(--danger)] underline underline-offset-2"
          >
            {g.revoke}
          </button>
        </div>
      );
    }
    return (
      <div className="bv-ai-consent bv-ai-consent-local mt-3 flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-[var(--accent)] bg-[var(--surface)] px-3 py-2 text-sm">
        <span className="font-semibold">{local.required}</span>
        <button
          type="button"
          onClick={() => {
            const gate = document.querySelector<HTMLElement>("[data-bv-ai-consent-primary]");
            gate?.scrollIntoView({ behavior: "smooth", block: "center" });
            window.setTimeout(() => gate?.querySelector<HTMLInputElement>('input[type="checkbox"]')?.focus(), 350);
          }}
          className="min-h-11 font-bold text-[var(--accent)] underline underline-offset-2"
        >
          {local.go}
        </button>
      </div>
    );
  }
  if (checked) {
    return (
      <div data-bv-ai-consent-primary className="bv-ai-consent mt-3 flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm">
        <span className="font-semibold">{g.active}</span>
        <button
          type="button"
          onClick={() => setAiConsentSession(false)}
          className="min-h-11 font-bold text-[var(--danger)] underline underline-offset-2"
        >
          {g.revoke}
        </button>
      </div>
    );
  }
  return (
    <label data-bv-ai-consent-primary className="bv-ai-consent mt-3 flex min-h-11 cursor-pointer items-start gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-sm leading-relaxed">
      <input
        type="checkbox"
        checked={checked}
        aria-label={LABEL[lang] ?? LABEL.en}
        onChange={(e) => setAiConsentSession(e.target.checked)}
        className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--accent)]"
      />
      <span>{LABEL[lang] ?? LABEL.en}</span>
    </label>
  );
}
