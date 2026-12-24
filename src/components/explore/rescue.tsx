"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { distanceKm } from "@/lib/journal";
import { FIRST_AID_TEXT } from "@/lib/config";
import { noPlaces, readPlaces, watchPlaces, weekWarnings, writePlaces, type Place } from "@/lib/places";
import { fetchPointWeather, formatDegrees, todayISO, type PointWeather } from "@/lib/weather";
import { nearby, RADII, type Found, type Help } from "@/lib/nearby";

/** Found places handed to the map. */
export type HelpMap = { list: Help[]; kind: string; origin: [number, number] };
import { useLoad } from "./more-panels";
import { useCard } from "./medcard";
import { arrow } from "./safety";
import type { Shown } from "./MapView";

type Point = { lat: number; lon: number; place: string };

/** Short beeps made on the device, so that they work without a network. */
function beeper() {
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const audio = new Ctx();
  return {
    beep(frequency: number, seconds: number, delay = 0) {
      const tone = audio.createOscillator(), gain = audio.createGain();
      tone.frequency.value = frequency;
      tone.type = "square";
      gain.gain.value = 0.5;
      tone.connect(gain);
      gain.connect(audio.destination);
      tone.start(audio.currentTime + delay);
      tone.stop(audio.currentTime + delay + seconds);
    },
    close: () => void audio.close(),
  };
}

/** Repeats a sound while `on` is true. */
function useRepeat(on: boolean, every: number, play: (b: ReturnType<typeof beeper>) => void) {
  const action = useRef(play);
  useEffect(() => { action.current = play; });
  useEffect(() => {
    if (!on) return;
    const sound = beeper();
    action.current(sound);
    const id = setInterval(() => action.current(sound), every);
    return () => { clearInterval(id); sound.close(); };
  }, [on, every]);
}

// Three short, three long, three short: the distress signal, in units of 0.3 s (1 is light).
const SOS = "101010001110111011100010101000000";

export function SosView({ lat, lon }: Point) {
  const { t } = useI18n();
  const card = useCard();
  const [withCard, setWithCard] = useState(false);
  const [own, setOwn] = useState<{ lat: number; lon: number; accuracy: number } | null>(null);
  const [state, setState] = useState<"seeking" | "found" | "failed">("seeking");
  const [whistle, setWhistle] = useState(false);
  const [light, setLight] = useState<"off" | "on" | "sos">("off");
  const [step, setStep] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const fail = () => setState("failed");
    if (!navigator.geolocation) { const id = setTimeout(fail, 0); return () => clearTimeout(id); }
    const watch = navigator.geolocation.watchPosition(
      (p) => { setOwn({ lat: p.coords.latitude, lon: p.coords.longitude, accuracy: p.coords.accuracy }); setState("found"); },
      fail, { enableHighAccuracy: true, timeout: 20000 });
    return () => navigator.geolocation.clearWatch(watch);
  }, []);
  useRepeat(whistle, 1500, (s) => [0, 0.35, 0.7].forEach((d) => s.beep(3100, 0.25, d)));
  useEffect(() => {
    if (light !== "sos") return;
    const id = setInterval(() => setStep((v) => (v + 1) % SOS.length), 300);
    return () => clearInterval(id);
  }, [light]);

  const at = own ?? { lat, lon };
  const where = `${at.lat.toFixed(5)}, ${at.lon.toFixed(5)}`;
  const link = `https://www.openstreetmap.org/?mlat=${at.lat.toFixed(5)}&mlon=${at.lon.toFixed(5)}#map=17/${at.lat.toFixed(5)}/${at.lon.toFixed(5)}`;
  const facts = [card.name, card.blood, ...(["allergies", "medicines", "conditions"] as const).map((k) => card[k] && `${t(`o.c.${k}`)}: ${card[k]}`)].filter(Boolean).join("; ");
  const message = `${t("s.helpMe")} ${where} ${link}${withCard && facts ? `\n${facts}` : ""}`;
  const send = async (text: string) => {
    if (navigator.share) { await navigator.share({ text }).catch(() => {}); return; }
    await navigator.clipboard?.writeText(text).then(() => setCopied(true)).catch(() => {});
  };
  const sms = (number: string) => `sms:${number.replace(/[^+\d]/g, "")}?&body=${encodeURIComponent(message)}`;

  return (
    <>
      <div className="ov-where">
        <span>{state === "found" ? t("s.youAre") : state === "seeking" ? t("s.seeking") : t("s.noGps")}</span>
        <b dir="ltr">{where}</b>
        {own && <small>± {Math.round(own.accuracy)} m</small>}
      </div>
      {facts && <label className="ov-check"><input type="checkbox" checked={withCard} onChange={(e) => setWithCard(e.target.checked)} />{t("o.withCard")}</label>}
      <button className="ov-big is-red" onClick={() => send(message)}>📤 {t("s.share")}</button>
      <a className="ov-big" href={sms("")}>💬 SMS</a>
      {/* One press to the people named in the medical card. */}
      {([["contact1", "phone1"], ["contact2", "phone2"]] as const).map(([who, phone]) => card[phone] && <a key={phone} className="ov-big" href={sms(card[phone])}>💬 SMS → <bdi>{card[who] || card[phone]}</bdi></a>)}
      <button className="ov-big is-ok" onClick={() => send(`${t("o.safeText")} ${where} ${link}`)}>✅ {t("o.safe")}</button>
      {copied && <p className="ov-muted">{t("s.copied")}</p>}
      <button className={`ov-big ${whistle ? "is-on" : ""}`} onClick={() => setWhistle((v) => !v)}>🔊 {whistle ? t("s.stop") : t("s.whistle")}</button>
      <button className="ov-big" onClick={() => setLight("on")}>🔦 {t("s.light")}</button>
      <button className="ov-big" onClick={() => { setStep(0); setLight("sos"); }}>🆘 {t("s.signal")}</button>
      <p className="ov-source">{t("s.sosNote")}</p>
      {light !== "off" && (
        <button className="ov-flash" style={{ background: light === "on" || SOS[step] === "1" ? "#fff" : "#000" }} onClick={() => setLight("off")}>
          <span>{t("s.stop")}</span>
        </button>
      )}
    </>
  );
}

const NEARBY = [["hospital", "🏥"], ["pharmacy", "💊"], ["police", "👮"], ["fire", "🚒"], ["water", "🚰"], ["shelter", "⛺"]] as const;

export function NearbyView({ lat, lon, place, onMap }: Point & { onMap: (found: HelpMap) => void }) {
  const { t, locale, formatNumber } = useI18n();
  const [type, setType] = useState<(typeof NEARBY)[number][0]>("hospital");
  const [km, setKm] = useState<number>(RADII[0]);
  const [shown, setShown] = useState(30);
  const [own, setOwn] = useState<{ lat: number; lon: number; accuracy: number } | null>(null);
  const [locating, setLocating] = useState<"no" | "busy" | "failed">("no");
  const at = own ?? { lat, lon };

  // The position is asked for only when the visitor presses the button.
  const locate = () => {
    if (!navigator.geolocation) { setLocating("failed"); return; }
    setLocating("busy");
    navigator.geolocation.getCurrentPosition(
      (p) => { setOwn({ lat: p.coords.latitude, lon: p.coords.longitude, accuracy: p.coords.accuracy }); setLocating("no"); setShown(30); },
      () => setLocating("failed"), { enableHighAccuracy: true, timeout: 20000, maximumAge: 60000 });
  };

  const { data, loading, error } = useLoad<Found>(`near|${type}|${km}|${at.lat.toFixed(3)}|${at.lon.toFixed(3)}`, (signal) => nearby(type, at.lat, at.lon, km, locale, signal));
  const list = (data?.places ?? []).map((p) => ({ ...p, km: distanceKm(at.lat, at.lon, p.lat, p.lon) })).sort((a, b) => a.km - b.km);
  const pick = (next: () => void) => { next(); setShown(30); };

  return (
    <>
      <button className="ov-big is-red" onClick={locate} disabled={locating === "busy"}>📍 {locating === "busy" ? t("s.seeking") : t("s.nearMe")}</button>
      {locating === "failed" && <p className="ov-error">{t("s.noLocation")}</p>}
      {own ? (
        <p className="ov-ok">✅ {t("s.aroundYou")} <bdi dir="ltr">(± {Math.round(own.accuracy)} m)</bdi> <button className="ov-textbutton" onClick={() => setOwn(null)}>{t("s.useMap")}</button></p>
      ) : (
        <p className="ov-muted" dir="auto">{place}</p>
      )}
      <div className="ov-hazards is-three">
        {NEARBY.map(([id, icon]) => (
          <button key={id} className={type === id ? "is-on" : ""} onClick={() => pick(() => setType(id))}><i>{icon}</i><span>{t(`s.${id}`)}</span></button>
        ))}
      </div>
      <div className="ov-chips">
        {RADII.map((r) => <button key={r} className={km === r ? "is-on" : ""} onClick={() => pick(() => setKm(r))} dir="ltr">{r} km</button>)}
      </div>
      {loading && <p className="ov-muted">{t("common.loading")}</p>}
      {error && (
        <>
          <p className="ov-error">{t("s.mapBusy")}</p>
          {/* The same search on OpenStreetMap's own site still works when the data services do not. */}
          <a className="ov-big" href={`https://www.openstreetmap.org/search?query=${type === "water" ? "drinking+water" : type === "fire" ? "fire+station" : type === "shelter" ? "assembly+point" : type}#map=14/${at.lat.toFixed(4)}/${at.lon.toFixed(4)}`} target="_blank" rel="noreferrer">🗺️ OpenStreetMap</a>
        </>
      )}
      {data && !list.length && <p className="ov-muted">{t("s.noneNear", { n: km })}</p>}
      {!!list.length && (
        <>
          <p><b>{t("s.found", { n: list.length })}</b>{data?.partial ? ` · ${t("s.partial")}` : ""}</p>
          <button className="ov-big" onClick={() => onMap({ list: list.slice(0, 300), kind: type, origin: [at.lat, at.lon] })}>🗺️ {t("s.onMap")}</button>
        </>
      )}
      <ul className="ov-news">
        {list.slice(0, shown).map((p) => (
          <li key={p.id}>
            <b dir="auto">{p.name || t(`s.${type}`)}</b>
            <small>{arrow(at.lat, at.lon, p.lat, p.lon)} {p.km < 1 ? `${formatNumber(Math.round(p.km * 1000))} m` : `${formatNumber(Math.round(p.km * 10) / 10)} km`}{p.address ? ` · ${p.address}` : ""}</small>
            {p.hours && <small dir="ltr">🕒 {p.hours}</small>}
            <span className="ov-links">
              <a href={`https://www.openstreetmap.org/directions?route=%3B${p.lat}%2C${p.lon}`} target="_blank" rel="noreferrer">🧭 {t("s.route")}</a>
              {p.phone && <a href={`tel:${p.phone.replace(/[^+\d]/g, "")}`} dir="ltr">📞 {p.phone}</a>}
            </span>
          </li>
        ))}
      </ul>
      {list.length > shown && <button className="ov-big" onClick={() => setShown((v) => v + 30)}>⬇ {t("s.showMore")}</button>}
      <p className="ov-source">{t("s.osmNote")} {t("s.sendNote")} © OpenStreetMap contributors (ODbL).</p>
    </>
  );
}

const WARNING_ICON = { heat: "🥵", frost: "🥶", freeze: "🧊", rain: "🌧️", snow: "❄️", thunder: "⛈️" };

function Watched({ item, events, onEvent }: { item: Place; events: Shown[]; onEvent: (e: Shown) => void }) {
  const { t, formatDate } = useI18n();
  const today = todayISO();
  const { data: w, loading, error } = useLoad<PointWeather>(`watch|${item.lat.toFixed(2)}|${item.lon.toFixed(2)}`, (s) => fetchPointWeather(item.lat, item.lon, today, s));
  const warnings = weekWarnings(w?.days ?? []);
  const near = events.map((e) => ({ e, km: distanceKm(item.lat, item.lon, e.lat, e.lon) })).filter((x) => x.km <= 500).sort((a, b) => a.km - b.km).slice(0, 4);
  return (
    <div className="ov-watch">
      <header>
        <b dir="auto">{item.name}</b>
        <strong dir="ltr">{formatDegrees(w?.temp)}</strong>
        <button onClick={() => writePlaces(readPlaces().filter((p) => p.id !== item.id))} aria-label={t("s.remove")}>✕</button>
      </header>
      {loading && <p className="ov-muted">{t("common.loading")}</p>}
      {error && <p className="ov-error">{t("app.someFailed")}</p>}
      {w && !warnings.length && <p className="ov-ok">✅ {t("s.calmWeek")}</p>}
      {/* One line for each kind of trouble, with the days it falls on. */}
      <ul className="ov-tips">
        {Array.from(new Set(warnings.map((x) => x.kind))).map((kind) => (
          <li key={kind}>
            <i>{WARNING_ICON[kind]}</i>
            <span><b>{t(`s.w.${kind}`)}</b><br />{warnings.filter((x) => x.kind === kind).map((x) => formatDate(new Date(`${x.date}T12:00:00Z`), { weekday: "short", day: "numeric", timeZone: "UTC" })).join(", ")}</span>
          </li>
        ))}
      </ul>
      {near.map(({ e, km }) => (
        <button key={e.id} className="ov-hit" onClick={() => onEvent(e)}><i className="ov-swatch" style={{ background: e.color }} /><bdi>{e.heading}</bdi> · <bdi dir="ltr">{Math.round(km)} km</bdi></button>
      ))}
    </div>
  );
}

export function PlacesView({ lat, lon, place, events, onEvent }: Point & { events: Shown[]; onEvent: (e: Shown) => void }) {
  const { t } = useI18n();
  const places = useSyncExternalStore(watchPlaces, readPlaces, noPlaces);
  const [name, setName] = useState("");
  const add = (e: React.FormEvent) => {
    e.preventDefault();
    writePlaces([...readPlaces(), { id: `${lat},${lon},${places.length}`, name: name.trim() || place.split(",")[0], lat, lon }]);
    setName("");
  };
  return (
    <>
      <form className="ov-form" onSubmit={add}>
        <p className="ov-muted" dir="auto">{place}</p>
        <input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder={t("s.placeName")} aria-label={t("s.placeName")} />
        <button type="submit" disabled={places.length >= 8}>＋ {t("s.addPlace")}</button>
      </form>
      {!places.length && <p className="ov-muted">{t("s.noPlaces")}</p>}
      {places.map((p) => <Watched key={p.id} item={p} events={events} onEvent={onEvent} />)}
      <p className="ov-source">{t("s.warnNote")}</p>
    </>
  );
}

export const AID = ["cpr", "choking", "bleeding", "burn", "stroke", "heart", "seizure", "fracture", "heatstroke", "hypothermia", "poisoning", "electric"] as const;
const AID_ICON: Record<(typeof AID)[number], string> = { cpr: "❤️", choking: "😮", bleeding: "🩸", burn: "🔥", stroke: "🧠", heart: "💔", seizure: "⚡", fracture: "🦴", heatstroke: "🥵", hypothermia: "🥶", poisoning: "☠️", electric: "🔌" };

const NHS = "https://www.nhs.uk/";
const RC = "https://www.redcross.org.uk/first-aid/learn-first-aid/";
const AID_SOURCE: Record<(typeof AID)[number], string> = {
  cpr: `${NHS}tests-and-treatments/first-aid/cpr/`, choking: `${RC}choking`, bleeding: `${RC}bleeding-heavily`,
  burn: `${NHS}conditions/burns-and-scalds/treatment/`, stroke: `${NHS}conditions/stroke/symptoms/`, heart: `${NHS}conditions/heart-attack/`,
  seizure: `${NHS}conditions/what-to-do-if-someone-has-a-seizure-fit/`, fracture: `${RC}broken-bone`, heatstroke: `${NHS}conditions/heat-exhaustion-heatstroke/`,
  hypothermia: `${NHS}conditions/hypothermia/`, poisoning: `${NHS}conditions/poisoning/`, electric: "https://www.betterhealth.vic.gov.au/health/healthyliving/electric-shock",
};

export function AidView({ onNumbers }: { onNumbers: () => void }) {
  const { t } = useI18n();
  const [topic, setTopic] = useState<(typeof AID)[number]>("cpr");
  const [beating, setBeating] = useState(false);
  // 110 presses a minute, the middle of the advised 100–120.
  useRepeat(beating && topic === "cpr", 545, (s) => s.beep(880, 0.08));
  if (!FIRST_AID_TEXT) return (
    <>
      <button className="ov-btn-main" onClick={onNumbers}>📞 {t("s.v.numbers")}</button>
      <ul className="ov-do">{AID.map((id) => <li key={id}>{AID_ICON[id]} <a href={AID_SOURCE[id]} target="_blank" rel="noreferrer">{t(`s.aid.${id}`)} · {new URL(AID_SOURCE[id]).hostname} ↗</a></li>)}</ul>
    </>
  );

  return (
    <>
      <button className="ov-big is-red" onClick={onNumbers}>📞 {t("s.callFirst")}</button>
      <div className="ov-hazards is-three">
        {AID.map((id) => (
          <button key={id} className={topic === id ? "is-on" : ""} onClick={() => { setTopic(id); setBeating(false); }}><i>{AID_ICON[id]}</i><span>{t(`s.aid.${id}`)}</span></button>
        ))}
      </div>
      {topic === "cpr" && (
        <div className="ov-pulse">
          <button className={beating ? "is-on" : ""} onClick={() => setBeating((v) => !v)}>{beating ? t("s.stop") : t("s.rhythm")}</button>
          <small dir="ltr">110 / min</small>
        </div>
      )}
      <ol className="ov-do">{t(`s.aid.${topic}.do`).split("|").map((line) => <li key={line}>{line}</li>)}</ol>
      {/* The heatstroke caution could not be traced to the source, so it is not shown. */}
      {topic !== "heatstroke" && <p className="ov-dont">⛔ {t(`s.aid.${topic}.dont`)}</p>}
      <p className="ov-source">{t("s.aidNote")} <a href={AID_SOURCE[topic]} target="_blank" rel="noreferrer">{t("g.aidChecked", { source: new URL(AID_SOURCE[topic]).hostname })}</a></p>
    </>
  );
}
