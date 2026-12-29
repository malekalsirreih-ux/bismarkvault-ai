import { useEffect, useMemo, useState } from "react";
import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import {
Sun, Moon, Cloud, CloudSun, CloudMoon, CloudRain, CloudDrizzle, CloudSnow,
CloudLightning, CloudFog, MapPin, Search, LocateFixed, Wind, Droplets,
Thermometer, ChevronLeft, ChevronRight, CalendarDays, RefreshCw, Umbrella,
} from "lucide-react";
import { actionFields } from "./runtime-client";
import type { Actions } from "../../server/src/actions";
import { api, type ApiResponse } from "./api";
import { ModuleNote } from "./ModuleExplainer";

const FIELDS = actionFields<typeof Actions>();

export type DashLang = "ar" | "en" | "de" | "es" | "fr" | "tr";
type Condition = NonNullable<ApiResponse<typeof api, "getWeather">["weather"]>["current"]["condition"];
type Place = ApiResponse<typeof api, "searchCity">["places"][number];

export interface DashDeadline {
  id: number;
  title: string;
  dueDate: string;
  status: "open" | "done" | "snoozed";
  analysisTitle: string | null;
}

const LOCALE: Record<DashLang, string> = {
  ar: "ar-u-nu-latn", en: "en-GB", de: "de-DE", es: "es-ES", fr: "fr-FR", tr: "tr-TR",
};

interface DashStrings {
  clockLabel: string; weatherLabel: string; calendarLabel: string;
  useLocation: string; locating: string; denied: string; searchCityPh: string;
  search: string; searching: string; noCity: string; changeCity: string;
  weatherError: string; retry: string; feelsLike: string; humidity: string;
  wind: string; updated: string; staleNote: string; yourLocation: string;
  today: string; prevMonth: string; nextMonth: string; goToday: string;
  deadlinesOn: string; noDeadlinesDay: string; refresh: string;
  conditions: Record<Condition, string>;
}

const DASH: Record<DashLang, DashStrings> = {
  ar: {
    clockLabel: "الساعة الآن", weatherLabel: "الطقس", calendarLabel: "التقويم والمواعيد",
    useLocation: "استخدم موقعي", locating: "جارٍ تحديد الموقع…",
    denied: "لم يُسمح بالموقع. ابحث عن مدينتك يدويًا لعرض الطقس.",
    searchCityPh: "ابحث عن مدينة… مثال: دوسلدورف", search: "بحث", searching: "جارٍ البحث…",
    noCity: "لم نجد مدينة بهذا الاسم. جرّب اسمًا آخر.",
    changeCity: "تغيير المدينة", weatherError: "تعذّر جلب الطقس الآن.",
    retry: "حاول مجددًا", feelsLike: "يُحسّ كأنه", humidity: "الرطوبة", wind: "الرياح",
    updated: "آخر تحديث", staleNote: "بيانات محفوظة — تعذّر التحديث الآن",
    yourLocation: "موقعك", today: "اليوم", prevMonth: "الشهر السابق", nextMonth: "الشهر التالي",
    goToday: "العودة إلى اليوم", deadlinesOn: "مواعيد هذا اليوم",
    noDeadlinesDay: "لا مواعيد نهائية في هذا اليوم.", refresh: "تحديث الطقس",
    conditions: { clear: "صافٍ", partly: "غائم جزئيًا", cloudy: "غائم", fog: "ضباب", drizzle: "رذاذ", rain: "مطر", heavyRain: "مطر غزير", snow: "ثلج", thunderstorm: "عواصف رعدية", unknown: "—" },
  },
  en: {
    clockLabel: "Local time", weatherLabel: "Weather", calendarLabel: "Calendar & deadlines",
    useLocation: "Use my location", locating: "Locating…",
    denied: "Location was not allowed. Search for your city to see the weather.",
    searchCityPh: "Search a city… e.g. Düsseldorf", search: "Search", searching: "Searching…",
    noCity: "No city found with that name. Try another spelling.",
    changeCity: "Change city", weatherError: "Weather could not be loaded right now.",
    retry: "Try again", feelsLike: "Feels like", humidity: "Humidity", wind: "Wind",
    updated: "Updated", staleNote: "Saved data — refresh unavailable right now",
    yourLocation: "Your location", today: "Today", prevMonth: "Previous month", nextMonth: "Next month",
    goToday: "Back to today", deadlinesOn: "Deadlines on this day",
    noDeadlinesDay: "No deadlines on this day.", refresh: "Refresh weather",
    conditions: { clear: "Clear", partly: "Partly cloudy", cloudy: "Cloudy", fog: "Fog", drizzle: "Drizzle", rain: "Rain", heavyRain: "Heavy rain", snow: "Snow", thunderstorm: "Thunderstorms", unknown: "—" },
  },
  de: {
    clockLabel: "Ortszeit", weatherLabel: "Wetter", calendarLabel: "Kalender & Fristen",
    useLocation: "Meinen Standort nutzen", locating: "Standort wird ermittelt…",
    denied: "Standort wurde nicht erlaubt. Suchen Sie Ihre Stadt für das Wetter.",
    searchCityPh: "Stadt suchen… z. B. Düsseldorf", search: "Suchen", searching: "Suche läuft…",
    noCity: "Keine Stadt mit diesem Namen gefunden. Bitte andere Schreibweise versuchen.",
    changeCity: "Stadt ändern", weatherError: "Das Wetter konnte gerade nicht geladen werden.",
    retry: "Erneut versuchen", feelsLike: "Gefühlt", humidity: "Luftfeuchte", wind: "Wind",
    updated: "Aktualisiert", staleNote: "Gespeicherte Daten — Aktualisierung gerade nicht möglich",
    yourLocation: "Ihr Standort", today: "Heute", prevMonth: "Voriger Monat", nextMonth: "Nächster Monat",
    goToday: "Zurück zu heute", deadlinesOn: "Fristen an diesem Tag",
    noDeadlinesDay: "Keine Fristen an diesem Tag.", refresh: "Wetter aktualisieren",
    conditions: { clear: "Klar", partly: "Teils bewölkt", cloudy: "Bewölkt", fog: "Nebel", drizzle: "Nieselregen", rain: "Regen", heavyRain: "Starkregen", snow: "Schnee", thunderstorm: "Gewitter", unknown: "—" },
  },
  es: {
    clockLabel: "Hora local", weatherLabel: "El tiempo", calendarLabel: "Calendario y plazos",
    useLocation: "Usar mi ubicación", locating: "Localizando…",
    denied: "No se permitió la ubicación. Busca tu ciudad para ver el tiempo.",
    searchCityPh: "Busca una ciudad… ej. Düsseldorf", search: "Buscar", searching: "Buscando…",
    noCity: "No se encontró ninguna ciudad con ese nombre. Prueba otra ortografía.",
    changeCity: "Cambiar ciudad", weatherError: "No se pudo cargar el tiempo ahora.",
    retry: "Intentar de nuevo", feelsLike: "Sensación", humidity: "Humedad", wind: "Viento",
    updated: "Actualizado", staleNote: "Datos guardados — actualización no disponible ahora",
    yourLocation: "Tu ubicación", today: "Hoy", prevMonth: "Mes anterior", nextMonth: "Mes siguiente",
    goToday: "Volver a hoy", deadlinesOn: "Plazos de este día",
    noDeadlinesDay: "Sin plazos este día.", refresh: "Actualizar el tiempo",
    conditions: { clear: "Despejado", partly: "Parcialmente nublado", cloudy: "Nublado", fog: "Niebla", drizzle: "Llovizna", rain: "Lluvia", heavyRain: "Lluvia intensa", snow: "Nieve", thunderstorm: "Tormentas", unknown: "—" },
  },
  fr: {
    clockLabel: "Heure locale", weatherLabel: "Météo", calendarLabel: "Calendrier et échéances",
    useLocation: "Utiliser ma position", locating: "Localisation…",
    denied: "La position n'a pas été autorisée. Recherchez votre ville pour la météo.",
    searchCityPh: "Rechercher une ville… ex. Düsseldorf", search: "Rechercher", searching: "Recherche…",
    noCity: "Aucune ville trouvée avec ce nom. Essayez une autre orthographe.",
    changeCity: "Changer de ville", weatherError: "La météo n'a pas pu être chargée.",
    retry: "Réessayer", feelsLike: "Ressenti", humidity: "Humidité", wind: "Vent",
    updated: "Mis à jour", staleNote: "Données enregistrées — actualisation indisponible",
    yourLocation: "Votre position", today: "Aujourd'hui", prevMonth: "Mois précédent", nextMonth: "Mois suivant",
    goToday: "Revenir à aujourd'hui", deadlinesOn: "Échéances de ce jour",
    noDeadlinesDay: "Aucune échéance ce jour-là.", refresh: "Actualiser la météo",
    conditions: { clear: "Dégagé", partly: "Partiellement nuageux", cloudy: "Nuageux", fog: "Brouillard", drizzle: "Bruine", rain: "Pluie", heavyRain: "Forte pluie", snow: "Neige", thunderstorm: "Orages", unknown: "—" },
  },
  tr: {
    clockLabel: "Yerel saat", weatherLabel: "Hava durumu", calendarLabel: "Takvim ve son tarihler",
    useLocation: "Konumumu kullan", locating: "Konum bulunuyor…",
    denied: "Konuma izin verilmedi. Hava durumu için şehrinizi arayın.",
    searchCityPh: "Şehir arayın… örn. Düsseldorf", search: "Ara", searching: "Aranıyor…",
    noCity: "Bu isimde şehir bulunamadı. Farklı bir yazım deneyin.",
    changeCity: "Şehri değiştir", weatherError: "Hava durumu şu an yüklenemedi.",
    retry: "Tekrar dene", feelsLike: "Hissedilen", humidity: "Nem", wind: "Rüzgâr",
    updated: "Güncellendi", staleNote: "Kayıtlı veri — güncelleme şu an yapılamıyor",
    yourLocation: "Konumunuz", today: "Bugün", prevMonth: "Önceki ay", nextMonth: "Sonraki ay",
    goToday: "Bugüne dön", deadlinesOn: "Bu günün son tarihleri",
    noDeadlinesDay: "Bu günde son tarih yok.", refresh: "Hava durumunu yenile",
    conditions: { clear: "Açık", partly: "Parçalı bulutlu", cloudy: "Bulutlu", fog: "Sis", drizzle: "Çisenti", rain: "Yağmur", heavyRain: "Şiddetli yağmur", snow: "Kar", thunderstorm: "Gök gürültülü fırtına", unknown: "—" },
  },
};

function ConditionIcon({ condition, isDay, size = 40 }: { condition: Condition; isDay: boolean; size?: number }) {
  const cls = "text-[var(--accent)]";
  switch (condition) {
    case "clear": return isDay ? <Sun size={size} className={cls} aria-hidden /> : <Moon size={size} className={cls} aria-hidden />;
    case "partly": return isDay ? <CloudSun size={size} className={cls} aria-hidden /> : <CloudMoon size={size} className={cls} aria-hidden />;
    case "cloudy": return <Cloud size={size} className={cls} aria-hidden />;
    case "fog": return <CloudFog size={size} className={cls} aria-hidden />;
    case "drizzle": return <CloudDrizzle size={size} className={cls} aria-hidden />;
    case "rain": case "heavyRain": return <CloudRain size={size} className={cls} aria-hidden />;
    case "snow": return <CloudSnow size={size} className={cls} aria-hidden />;
    case "thunderstorm": return <CloudLightning size={size} className={cls} aria-hidden />;
    default: return <Cloud size={size} className={cls} aria-hidden />;
  }
}

function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

function AnalogClock({ now }: { now: Date }) {
  const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const s = reduced ? now.getSeconds() : now.getSeconds() + now.getMilliseconds() / 1000;
  const m = now.getMinutes() + s / 60;
  const h = (now.getHours() % 12) + m / 60;
  const point = (angle: number, len: number) => {
    const rad = ((angle - 90) * Math.PI) / 180;
    return { x: 50 + len * Math.cos(rad), y: 50 + len * Math.sin(rad) };
  };
  const hp = point(h * 30, 23);
  const mp = point(m * 6, 33);
  const sp = point(s * 6, 38);
  const tail = point(s * 6 + 180, 10);
  return (
    <svg viewBox="0 0 100 100" className="bv-analog-clock" role="img" aria-label={now.toLocaleTimeString("en-GB")}>
      <circle className="bv-clock-face" cx="50" cy="50" r="47" />
      <circle className="bv-clock-ring" cx="50" cy="50" r="46.2" />
      <circle className="bv-clock-inner-ring" cx="50" cy="50" r="41.5" />
      {Array.from({ length: 60 }, (_, i) => {
        const major = i % 5 === 0;
        const a = point(i * 6, major ? 37.5 : 39.5);
        const b = point(i * 6, 41.5);
        return <line key={i} className={major ? "bv-clock-tick is-major" : "bv-clock-tick"} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />;
      })}
      <text className="bv-clock-numeral" x="50" y="18.5">12</text>
      <text className="bv-clock-numeral" x="83" y="53">3</text>
      <text className="bv-clock-numeral" x="50" y="88">6</text>
      <text className="bv-clock-numeral" x="17" y="53">9</text>
      <line className="bv-clock-hand is-hour" x1="50" y1="50" x2={hp.x} y2={hp.y} />
      <line className="bv-clock-hand is-minute" x1="50" y1="50" x2={mp.x} y2={mp.y} />
      {!reduced && <line className="bv-clock-hand is-second" x1={tail.x} y1={tail.y} x2={sp.x} y2={sp.y} />}
      <circle className="bv-clock-center" cx="50" cy="50" r="2.7" />
      <circle className="bv-clock-center-dot" cx="50" cy="50" r="1" />
    </svg>
  );
}

interface SavedLoc { lat: number; lon: number; city: string | null }

function loadSavedLoc(): SavedLoc | null {
  try {
    const raw = window.localStorage.getItem("bv-weather-loc");
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedLoc>;
    if (typeof parsed.lat === "number" && typeof parsed.lon === "number") {
      return { lat: parsed.lat, lon: parsed.lon, city: typeof parsed.city === "string" ? parsed.city : null };
    }
    return null;
  } catch { return null; }
}


export function NewsTicker() {
  const now = useNow();
  const [loc] = useState<SavedLoc | null>(() => loadSavedLoc());
  const tz = useMemo(() => {
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return "UTC"; }
  }, []);
  const weatherQuery = useQuery({
    queryKey: ["weather", loc?.lat, loc?.lon, "en"],
    queryFn: () => api.getWeather({
      lat: loc?.lat ?? 0, lon: loc?.lon ?? 0, language: "en",
      timezone: tz, cityName: loc?.city ?? null,
    }),
    enabled: loc !== null,
    staleTime: 30 * 60 * 1000,
    placeholderData: keepPreviousData,
  });
  const weather = weatherQuery.data?.weather ?? null;
  const time = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false,
  }).format(now);
  const date = new Intl.DateTimeFormat("en-GB", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
  }).format(now);
  const weatherText = !loc
    ? "Weather · Choose a city in the Vault"
    : weather
      ? `Weather · ${weather.city ?? loc.city ?? "Your location"} · ${weather.current.temp}° · ${DASH.en.conditions[weather.current.condition]}`
      : weatherQuery.isPending
        ? `Weather · ${loc.city ?? "Your location"} · Loading…`
        : "Weather · Unavailable right now";
  const items = [
    { icon: <ClockIcon />, label: "Local time", value: time },
    { icon: <CalendarDays size={16} aria-hidden />, label: "Date", value: date },
    { icon: <CloudSun size={16} aria-hidden />, label: "", value: weatherText },
  ];
  const group = (hidden: boolean) => (
    <div className="bv-ticker-group" aria-hidden={hidden || undefined}>
      {items.map((item, itemIndex) => (
        <span className="bv-ticker-item" key={`${item.label}-${item.value}`}>
          <span className="bv-ticker-icon">{item.icon}</span>
          {item.label && <strong>{item.label}</strong>}
          <span className="bv-ticker-value">{item.value}</span>
          {itemIndex < items.length - 1 && <span className="bv-ticker-dot" aria-hidden />}
        </span>
      ))}
    </div>
  );
  return (
    <div className="bv-news-ticker" dir="ltr" lang="en" aria-label={`Local time ${time}. ${date}. ${weatherText}.`}>
      <div className="bv-ticker-track">{group(false)}{group(true)}</div>
    </div>
  );
}

function ClockIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" />
    </svg>
  );
}

export function Dashboard({ lang, deadlines }: { lang: DashLang; deadlines: DashDeadline[] }) {
  const d = DASH[lang];
  const locale = LOCALE[lang];
  const now = useNow();
  const tz = useMemo(() => {
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return "UTC"; }
  }, []);
  const offset = useMemo(() => {
    try {
      const parts = new Intl.DateTimeFormat("en-GB", { timeZoneName: "shortOffset" }).formatToParts(now);
      return parts.find((p) => p.type === "timeZoneName")?.value ?? "";
    } catch { return ""; }
    // offset only changes with DST; recompute hourly is plenty
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [Math.floor(now.getTime() / 3600000)]);

  // ---- weather state ----
  const [loc, setLoc] = useState<SavedLoc | null>(() => loadSavedLoc());
  const [locating, setLocating] = useState(false);
  const [denied, setDenied] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [cityQuery, setCityQuery] = useState("");
  const [places, setPlaces] = useState<Place[] | null>(null);
  const [searchError, setSearchError] = useState("");

  const weatherQuery = useQuery({
    queryKey: ["weather", loc?.lat, loc?.lon, "en"],
    queryFn: () => api.getWeather({
      lat: loc?.lat ?? 0, lon: loc?.lon ?? 0, language: "en",
      timezone: tz, cityName: loc?.city ?? null,
    }),
    enabled: loc !== null,
    staleTime: 30 * 60 * 1000,
    placeholderData: keepPreviousData,
  });
  const weather = weatherQuery.data?.weather ?? null;

  const searchMut = useMutation({
    mutationFn: (query: string) => api.searchCity({ query, language: "en" }),
    onSuccess: (data) => { setPlaces(data.places); setSearchError(""); },
    onError: () => { setPlaces([]); setSearchError(DASH.en.noCity); },
  });

  function saveLoc(next: SavedLoc) {
    setLoc(next);
    setDenied(false);
    setShowSearch(false);
    setPlaces(null);
    setCityQuery("");
    try { window.localStorage.setItem("bv-weather-loc", JSON.stringify(next)); } catch { /* private mode */ }
  }

  function useMyLocation() {
    if (!("geolocation" in navigator)) { setDenied(true); setShowSearch(true); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        saveLoc({ lat: pos.coords.latitude, lon: pos.coords.longitude, city: null });
      },
      () => {
        setLocating(false);
        setDenied(true);
        setShowSearch(true);
      },
      { timeout: 12000, maximumAge: 10 * 60 * 1000 },
    );
  }

  function submitSearch() {
    const q = cityQuery.trim();
    if (q.length < 2) { setSearchError(d.noCity); return; }
    setSearchError("");
    searchMut.mutate(q);
  }

  // ---- calendar state ----
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const [viewY, setViewY] = useState(now.getFullYear());
  const [viewM, setViewM] = useState(now.getMonth());
  const [selected, setSelected] = useState<string>(todayIso);

  const byDate = useMemo(() => {
    const map = new Map<string, DashDeadline[]>();
    for (const dl of deadlines) {
      if (dl.status === "done") continue;
      const list = map.get(dl.dueDate) ?? [];
      list.push(dl);
      map.set(dl.dueDate, list);
    }
    return map;
  }, [deadlines]);

  const weekdayNames = useMemo(() => {
    // Arabic "short" weekday names are full words that wrap in a 7-column
    // grid; the narrow forms are the standard single-letter calendar labels.
    const fmt = new Intl.DateTimeFormat(locale, { weekday: lang === "ar" ? "narrow" : "short" });
    // 2024-01-01 was a Monday
    return Array.from({ length: 7 }, (_, i) => fmt.format(new Date(2024, 0, 1 + i)));
  }, [locale, lang]);

  const monthTitle = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" })
    .format(new Date(viewY, viewM, 1));
  const firstOffset = (new Date(viewY, viewM, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(viewY, viewM + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array.from({ length: firstOffset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  const selectedDeadlines = byDate.get(selected) ?? [];
  const selectedLabel = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long" })
    .format(new Date(`${selected}T00:00:00`));

  function moveMonth(delta: number) {
    const next = new Date(viewY, viewM + delta, 1);
    setViewY(next.getFullYear());
    setViewM(next.getMonth());
  }

  const timeText = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false,
  }).format(now);
  const dateText = new Intl.DateTimeFormat("en-GB", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
  }).format(now);

  const sectionTitle = "flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[var(--dim)]";
  const goldBtn = "flex items-center justify-center gap-1.5 rounded-full bg-[var(--accent)] px-3.5 py-2 text-sm font-bold text-[var(--on-accent)] disabled:opacity-60";
  const ghostBtn = "flex items-center justify-center gap-1.5 rounded-full border border-[var(--border)] px-3.5 py-2 text-sm font-semibold text-[var(--dim)]";

  return (
    <section
      data-guide="dashboard"
      aria-label={`${d.clockLabel} · ${d.weatherLabel} · ${d.calendarLabel}`}
      className="bv-dashboard mt-5"
    >
      <div className="bv-dashboard-grid grid lg:grid-cols-[1.05fr_1.15fr_1fr]">
        {/* ---- Clock ---- */}
        <div className="bv-dash-cell" dir="ltr" lang="en">
          <p className={sectionTitle}>{DASH.en.clockLabel}</p>
          <ModuleNote id="clock" lang="en" />
          <div className="bv-clock-wrap">
            <AnalogClock now={now} />
            <div className="bv-clock-copy min-w-0">
              <p dir="ltr" className="bv-clock-digital font-display">
                {timeText}
              </p>
              <p className="mt-2 text-sm font-semibold capitalize leading-snug">{dateText}</p>
              <p dir="ltr" className="mt-1 text-xs text-[var(--dim)]">
                {`${tz.replace(/_/g, " ")}${offset ? ` · ${offset}` : ""}`}
              </p>
            </div>
          </div>
        </div>

        {/* ---- Weather ---- */}
        <div className="bv-dash-cell" dir="ltr" lang="en">
          <div className="flex items-center justify-between gap-2">
            <p className={sectionTitle}>{DASH.en.weatherLabel}</p>
            {loc && weather && (
              <button type="button" aria-label={DASH.en.refresh} onClick={() => weatherQuery.refetch()}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border)] text-[var(--dim)]">
                <RefreshCw size={14} className={weatherQuery.isFetching ? "animate-spin" : ""} aria-hidden />
              </button>
            )}
          </div>
          <ModuleNote id="weather" lang="en" />

          {loc && weatherQuery.isPending && !weather && (
            <div role="status" aria-busy="true" className="bv-weather-skeleton mt-4" aria-label={`Loading weather${loc.city ? ` for ${loc.city}` : ""}`}>
              <p className="text-sm font-semibold text-[var(--dim)]">Loading weather{loc.city ? ` · ${loc.city}` : ""}…</p>
              <div className="mt-3 h-12 w-32 rounded-xl bg-[var(--accent-soft)]" aria-hidden />
              <div className="mt-2 h-4 w-48 rounded bg-[var(--accent-soft)]" aria-hidden />
            </div>
          )}

          {loc && weather && (
            <div className="mt-2">
              <div className="flex items-center gap-3">
                <ConditionIcon condition={weather.current.condition} isDay={weather.current.isDay} size={46} />
                <p dir="ltr" className="font-display text-5xl font-bold leading-none tabular-nums">
                  {weather.current.temp}°
                </p>
                <div className="min-w-0">
                  <p className="flex items-center gap-1 truncate text-sm font-bold">
                    <MapPin size={14} className="shrink-0 text-[var(--accent)]" aria-hidden />
                    {weather.city ?? DASH.en.yourLocation}
                  </p>
                  <p className="text-sm text-[var(--dim)]">{DASH.en.conditions[weather.current.condition]}</p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--dim)]">
                {weather.current.feelsLike !== null && (
                  <span className="flex items-center gap-1">
                    <Thermometer size={13} aria-hidden /> {DASH.en.feelsLike} <span dir="ltr" className="tabular-nums">{weather.current.feelsLike}°</span>
                  </span>
                )}
                {weather.current.humidity !== null && (
                  <span className="flex items-center gap-1">
                    <Droplets size={13} aria-hidden /> {DASH.en.humidity} <span dir="ltr" className="tabular-nums">{weather.current.humidity}%</span>
                  </span>
                )}
                {weather.current.windKmh !== null && (
                  <span className="flex items-center gap-1">
                    <Wind size={13} aria-hidden /> {DASH.en.wind} <span dir="ltr" className="tabular-nums">{weather.current.windKmh} km/h</span>
                  </span>
                )}
              </div>
              {weather.days.length > 0 && (
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {weather.days.map((day) => (
                    <div key={day.date} className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 py-2 text-center">
                      <p className="text-xs font-bold capitalize">
                        {day.date === todayIso
                          ? DASH.en.today
                          : new Intl.DateTimeFormat("en-GB", { weekday: "short" }).format(new Date(`${day.date}T00:00:00`))}
                      </p>
                      <div className="my-1 flex justify-center">
                        <ConditionIcon condition={day.condition} isDay size={22} />
                      </div>
                      <p dir="ltr" className="text-sm font-bold tabular-nums">
                        {day.max}° <span className="font-normal text-[var(--dim)]">/ {day.min}°</span>
                      </p>
                      {day.precipProb !== null && (
                        <p className="mt-0.5 flex items-center justify-center gap-0.5 text-[11px] text-[var(--dim)]">
                          <Umbrella size={11} aria-hidden /> <span dir="ltr" className="tabular-nums">{day.precipProb}%</span>
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
              <p className="mt-2.5 text-[11px] leading-relaxed text-[var(--dim)]">
                {weather.stale
                  ? DASH.en.staleNote
                  : `${DASH.en.updated} ${new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(weather.observedAt))}`}
                {" · "}{weather.source === "open-meteo" ? "Open-Meteo" : "MET Norway"}
              </p>
              {!showSearch && (
                <button type="button" onClick={() => setShowSearch(true)}
                  className="mt-1 text-xs font-semibold text-[var(--accent)] underline underline-offset-2">
                  {DASH.en.changeCity}
                </button>
              )}
            </div>
          )}

          {loc && !weatherQuery.isPending && !weather && (
            <div className="mt-3">
              <p className="text-sm text-[var(--dim)]">{DASH.en.weatherError}</p>
              <button type="button" onClick={() => weatherQuery.refetch()} className={`${goldBtn} mt-2`}>
                <RefreshCw size={15} aria-hidden /> {DASH.en.retry}
              </button>
            </div>
          )}

          {(!loc || showSearch) && (
            <div className="mt-3">
              {denied && <p className="mb-2.5 text-sm leading-relaxed text-[var(--dim)]">{DASH.en.denied}</p>}
              {!loc && (
                <button type="button" onClick={useMyLocation} disabled={locating} className={`${goldBtn} w-full`}>
                  <LocateFixed size={16} aria-hidden /> {locating ? DASH.en.locating : DASH.en.useLocation}
                </button>
              )}
              <div className="bv-city-search mt-2.5 flex gap-2">
                <input
                  aria-label={DASH.en.searchCityPh}
                  value={cityQuery}
                  {...FIELDS.searchCity.query}
                  onChange={(e) => setCityQuery(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") submitSearch(); }}
                  placeholder={DASH.en.searchCityPh}
                  className="min-w-0 flex-1 rounded-full border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-sm"
                />
                <button type="button" onClick={submitSearch} disabled={searchMut.isPending} className={`${ghostBtn} bv-city-search-btn`}>
                  <Search size={15} aria-hidden className="shrink-0" /> <span>{searchMut.isPending ? DASH.en.searching : DASH.en.search}</span>
                </button>
              </div>
              {searchError && <p className="mt-2 text-sm text-[var(--danger)]">{searchError}</p>}
              {places !== null && places.length === 0 && !searchError && (
                <p className="mt-2 text-sm text-[var(--dim)]">{DASH.en.noCity}</p>
              )}
              {places !== null && places.length > 0 && (
                <ul className="mt-2 divide-y divide-[var(--border)] rounded-lg border border-[var(--border)]">
                  {places.map((place, i) => (
                    <li key={`${place.lat},${place.lon},${i}`}>
                      <button
                        type="button"
                        onClick={() => saveLoc({ lat: place.lat, lon: place.lon, city: place.name })}
                        className="flex w-full items-center gap-2 px-3 py-2.5 text-start text-sm"
                      >
                        <MapPin size={14} className="shrink-0 text-[var(--accent)]" aria-hidden />
                        <span className="font-semibold">{place.name}</span>
                        <span className="truncate text-xs text-[var(--dim)]">
                          {[place.region, place.country].filter(Boolean).join(" · ")}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {loc && showSearch && (
                <button type="button" onClick={() => { setShowSearch(false); setPlaces(null); }}
                  className="mt-2 text-xs font-semibold text-[var(--dim)] underline underline-offset-2">
                  {DASH.en.changeCity} ✕
                </button>
              )}
            </div>
          )}
        </div>

        {/* ---- Calendar ---- */}
        <div className="bv-dash-cell">
          <div className="flex items-center justify-between gap-2">
            <p className={sectionTitle}>
              <CalendarDays size={14} className="text-[var(--accent)]" aria-hidden /> {d.calendarLabel}
            </p>
            {(viewY !== now.getFullYear() || viewM !== now.getMonth() || selected !== todayIso) && (
              <button type="button" aria-label={d.goToday}
                onClick={() => { setViewY(now.getFullYear()); setViewM(now.getMonth()); setSelected(todayIso); }}
                className="rounded-full border border-[var(--border)] px-2.5 py-1 text-[11px] font-semibold text-[var(--dim)]">
                {d.today}
              </button>
            )}
          </div>
          <ModuleNote id="calendar" lang={lang} />
          <div className="mt-2.5 flex items-center justify-between">
            <button type="button" aria-label={d.prevMonth} onClick={() => moveMonth(-1)}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border)] text-[var(--dim)]">
              <ChevronLeft size={16} className="rtl:rotate-180" aria-hidden />
            </button>
            <p className="text-sm font-bold capitalize">{monthTitle}</p>
            <button type="button" aria-label={d.nextMonth} onClick={() => moveMonth(1)}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border)] text-[var(--dim)]">
              <ChevronRight size={16} className="rtl:rotate-180" aria-hidden />
            </button>
          </div>
          <div className="mt-2 grid grid-cols-7 text-center">
            {weekdayNames.map((name, i) => (
              <span key={i} className="whitespace-nowrap py-1 text-[11px] font-bold capitalize text-[var(--dim)]">{name}</span>
            ))}
            {cells.map((day, i) => {
              if (day === null) return <span key={`empty-${i}`} />;
              const iso = `${viewY}-${String(viewM + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
              const isToday = iso === todayIso;
              const isSelected = iso === selected;
              const hasDeadlines = byDate.has(iso);
              return (
                <button
                  key={iso}
                  type="button"
                  aria-label={`${new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric" }).format(new Date(viewY, viewM, day))}${hasDeadlines ? ` — ${d.deadlinesOn}: ${byDate.get(iso)?.length}` : ""}`}
                  aria-pressed={isSelected}
                  onClick={() => setSelected(iso)}
                  className="relative flex h-9 items-center justify-center"
                >
                  <span className={`flex h-8 w-8 items-center justify-center rounded-full text-sm tabular-nums ${
                    isToday
                      ? "bg-[var(--accent)] font-bold text-[var(--on-accent)]"
                      : isSelected
                        ? "border border-[var(--accent)] font-bold text-[var(--accent)]"
                        : "text-[var(--text)]"
                  }`}>
                    {day}
                  </span>
                  {hasDeadlines && (
                    <span className={`absolute bottom-0.5 h-1.5 w-1.5 rounded-full ${isToday ? "bg-[var(--on-accent)]" : "bg-[var(--accent)]"}`} aria-hidden />
                  )}
                </button>
              );
            })}
          </div>
          <div className="mt-2 border-t border-[var(--border)] pt-2.5">
            <p className="text-xs font-bold capitalize text-[var(--dim)]">
              {selected === todayIso ? `${d.today} · ${selectedLabel}` : selectedLabel}
            </p>
            {selectedDeadlines.length === 0 ? (
              <p className="mt-1 text-sm text-[var(--dim)]">{d.noDeadlinesDay}</p>
            ) : (
              <ul className="mt-1.5 space-y-1.5">
                {selectedDeadlines.map((dl) => (
                  <li key={dl.id} className="flex items-start gap-2 text-sm">
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[var(--accent)]" aria-hidden />
                    <span>
                      <span className="font-semibold">{dl.title}</span>
                      {dl.analysisTitle && (
                        <span className="block text-xs text-[var(--dim)]">{dl.analysisTitle}</span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
