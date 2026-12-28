import { useEffect, useState } from "react";

// Session-scoped explicit AI consent for the specialized agent tools.
// One clear checkbox per tool surface; consent lives only in this browser
// session (sessionStorage), never in the vault, and can be withdrawn by
// unchecking. The server independently rejects every AI action that does
// not carry aiConsent=true.
const KEY = "bv-ai-consent-session";

export function hasAiConsent(): boolean {
  try {
    return sessionStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

const LABEL: Record<string, string> = {
  ar: "أوافق على إرسال المحتوى الذي أدخله هنا إلى مزوّد ذكاء اصطناعي (OpenRouter ومزوّد النموذج، وقد تتم المعالجة خارج المنطقة الاقتصادية الأوروبية) لهذه الأداة فقط خلال هذه الجلسة. لن أرسل كلمات مرور أو أرقامًا سرية.",
  en: "I agree that the content I enter here is sent to an AI provider (OpenRouter and the model provider, possibly processed outside the EEA) for this tool only during this session. I will not send passwords or secret numbers.",
  de: "Ich stimme zu, dass der hier eingegebene Inhalt nur für dieses Werkzeug in dieser Sitzung an einen KI-Anbieter (OpenRouter und den Modellanbieter, ggf. Verarbeitung außerhalb des EWR) gesendet wird. Keine Passwörter oder Geheimnummern.",
  es: "Acepto que el contenido que introduzco aquí se envíe a un proveedor de IA (OpenRouter y el proveedor del modelo, posiblemente fuera del EEE) solo para esta herramienta durante esta sesión. Sin contraseñas ni números secretos.",
  fr: "J’accepte que le contenu saisi ici soit envoyé à un fournisseur d’IA (OpenRouter et le fournisseur du modèle, traitement possible hors EEE) uniquement pour cet outil pendant cette session. Aucun mot de passe ni numéro secret.",
  tr: "Buraya girdiğim içeriğin yalnızca bu araç için bu oturumda bir yapay zekâ sağlayıcısına (OpenRouter ve model sağlayıcısı, AEA dışında işlenebilir) gönderilmesini kabul ediyorum. Parola veya gizli numara göndermeyeceğim.",
};

export function AiConsentGate({ lang }: { lang: string }) {
  const [checked, setChecked] = useState<boolean>(() => hasAiConsent());
  useEffect(() => {
    const sync = () => setChecked(hasAiConsent());
    window.addEventListener("bv-ai-consent", sync);
    return () => window.removeEventListener("bv-ai-consent", sync);
  }, []);
  return (
    <label className="mt-3 flex min-h-11 cursor-pointer items-start gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-sm leading-relaxed">
      <input
        type="checkbox"
        checked={checked}
        aria-label={LABEL[lang] ?? LABEL.en}
        onChange={(e) => {
          setChecked(e.target.checked);
          try {
            if (e.target.checked) sessionStorage.setItem(KEY, "1");
            else sessionStorage.removeItem(KEY);
          } catch { /* session storage unavailable */ }
          window.dispatchEvent(new Event("bv-ai-consent"));
        }}
        className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--accent)]"
      />
      <span>{LABEL[lang] ?? LABEL.en}</span>
    </label>
  );
}
