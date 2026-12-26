import { useEffect, useState } from "react";
import { Ban, Gauge, Landmark, ListChecks, ShieldCheck } from "lucide-react";

type Lang = "ar" | "en" | "de" | "es" | "fr" | "tr";

/* Orbital AI core: a black sphere in dotted, pulsing gold rings with cycling
   status capsules — the visual statement of human control and braking.
   Pure CSS motion (transform/opacity), still under prefers-reduced-motion. */
const CORE = {
  ar: {
    label: "نواة ذكاء اصطناعي مدارية: السيطرة بيد الإنسان، والكبح جاهز، والتدقيق كامل، والإيقاف الطارئ متاح",
    states: ["السيطرة بيد الإنسان", "الكبح جاهز", "تدقيق كامل لكل خطوة", "إيقاف طارئ بضغطة"],
  },
  en: {
    label: "Orbital AI core: human in control, brake ready, full audit trail, emergency stop available",
    states: ["Human in control", "Brake ready", "Every step audited", "One-tap emergency stop"],
  },
  de: {
    label: "Orbitale KI-Kern: Mensch behält die Kontrolle, Bremse bereit, vollständiges Protokoll, Notstopp verfügbar",
    states: ["Mensch behält Kontrolle", "Bremse bereit", "Jeder Schritt protokolliert", "Notstopp per Fingertipp"],
  },
  es: {
    label: "Núcleo orbital de IA: control humano, freno listo, auditoría completa, parada de emergencia disponible",
    states: ["Control humano", "Freno listo", "Cada paso auditado", "Parada de emergencia"],
  },
  fr: {
    label: "Noyau orbital d'IA : contrôle humain, frein prêt, audit complet, arrêt d'urgence disponible",
    states: ["Contrôle humain", "Frein prêt", "Chaque étape auditée", "Arrêt d'urgence"],
  },
  tr: {
    label: "Yörüngesel yapay zekâ çekirdeği: kontrol insanda, fren hazır, tam denetim, acil durdurma mevcut",
    states: ["Kontrol insanda", "Fren hazır", "Her adım denetlenir", "Tek dokunuşla acil durdurma"],
  },
} as const;

const STATE_ICONS = [ShieldCheck, Gauge, ListChecks, Ban];

export function OrbitalCore({ lang }: { lang: Lang }) {
  const core = CORE[lang];
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(
      () => setIndex((i) => (i + 1) % core.states.length),
      3000,
    );
    return () => window.clearInterval(id);
  }, [core.states.length]);

  return (
    <figure className="bv-core" role="img" aria-label={core.label}>
      <div className="bv-core-stage" aria-hidden>
        <span className="bv-core-ring bv-core-ring--outer" />
        <span className="bv-core-ring bv-core-ring--mid" />
        <span className="bv-core-ring bv-core-ring--inner" />
        <span className="bv-core-orbit bv-core-orbit--a"><i /></span>
        <span className="bv-core-orbit bv-core-orbit--b"><i /></span>
        <span className="bv-core-sphere">
          <Landmark size={30} aria-hidden />
        </span>
      </div>
      <div className="bv-core-capsules" aria-hidden>
        {core.states.map((state, i) => {
          const Icon = STATE_ICONS[i] ?? ShieldCheck;
          return (
            <span key={state} className={`bv-core-capsule${i === index ? " is-on" : ""}`}>
              <Icon size={14} aria-hidden /> {state}
            </span>
          );
        })}
      </div>
      <div className="bv-core-dots" aria-hidden>
        {core.states.map((state, i) => (
          <span key={state} className={i === index ? "is-on" : ""} />
        ))}
      </div>
    </figure>
  );
}
