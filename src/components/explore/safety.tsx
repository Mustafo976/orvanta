"use client";

import { useState, useSyncExternalStore } from "react";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { BAG, EMERGENCY, HAZARDS, HAZARD_ICON, hazardOf, type Hazard } from "@/lib/emergency";
import { distanceKm } from "@/lib/journal";
import type { Shown } from "./MapView";

const BAG_STORE = "orvanta-bag-v1";
const listeners = new Set<() => void>();
const readBag = () => { try { return localStorage.getItem(BAG_STORE) ?? ""; } catch { return ""; } };
const watchBag = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };

/** Which way to look from here: an arrow on an eight-point compass. */
function arrow(lat: number, lon: number, toLat: number, toLon: number) {
  const r = Math.PI / 180;
  const y = Math.sin((toLon - lon) * r) * Math.cos(toLat * r);
  const x = Math.cos(lat * r) * Math.sin(toLat * r) - Math.sin(lat * r) * Math.cos(toLat * r) * Math.cos((toLon - lon) * r);
  return ["⬆️", "↗️", "➡️", "↘️", "⬇️", "↙️", "⬅️", "↖️"][Math.round((Math.atan2(y, x) / r + 360) / 45) % 8];
}

export function SafetyPanel({ lat, lon, place, country, events, onEvent }: {
  lat: number; lon: number; place: string; country: string | null; events: Shown[]; onEvent: (e: Shown) => void;
}) {
  const { t, locale, formatNumber } = useI18n();
  const [tab, setTab] = useState<"numbers" | "around" | "guide" | "bag">("numbers");
  const [picked, setPicked] = useState<string | null>(null);
  const [hazard, setHazard] = useState<Hazard>("quake");
  const bag = useSyncExternalStore(watchBag, readBag, () => "").split(",").filter(Boolean);

  const code = picked ?? (country && EMERGENCY[country] ? country : null);
  const name = (c: string) => {
    try { return new Intl.DisplayNames([locale], { type: "region" }).of(c) ?? c; } catch { return c; }
  };
  const numbers = code ? EMERGENCY[code] : null;
  const near = events
    .map((e) => ({ e, km: distanceKm(lat, lon, e.lat, e.lon) }))
    .filter((x) => x.km <= 1000 && hazardOf(x.e.kind))
    .sort((a, b) => a.km - b.km)
    .slice(0, 15);
  const tick = (item: string) => {
    const next = bag.includes(item) ? bag.filter((x) => x !== item) : [...bag, item];
    try { localStorage.setItem(BAG_STORE, next.join(",")); } catch { return; }
    listeners.forEach((f) => f());
  };

  return (
    <>
      <div className="ov-chips">
        {(["numbers", "around", "guide", "bag"] as const).map((id) => (
          <button key={id} className={tab === id ? "is-on" : ""} onClick={() => setTab(id)}>{t(`h.tab.${id}`)}</button>
        ))}
      </div>

      {tab === "numbers" && (
        <>
          <select className="ov-select" value={code ?? ""} onChange={(e) => setPicked(e.target.value || null)} aria-label={t("h.country")}>
            <option value="">{t("h.country")}</option>
            {Object.keys(EMERGENCY).map((c) => [c, name(c)]).sort((a, b) => a[1].localeCompare(b[1], locale)).map(([c, n]) => <option key={c} value={c}>{n}</option>)}
          </select>
          {!numbers && <p className="ov-muted">{t("h.noCountry")}</p>}
          <div className="ov-calls">
            {(numbers ?? ["112", "", "", "", ""]).map((n, i) => n && (
              <a key={i} href={`tel:${n}`}>
                <span>{t(["h.any", "h.police", "h.ambulance", "h.firefighters", "h.gas"][i])}</span>
                <b dir="ltr">📞 {n}</b>
              </a>
            ))}
          </div>
          <p className="ov-source">{t("h.numbersNote")} Wikipedia (CC BY-SA 4.0).</p>
        </>
      )}

      {tab === "around" && (
        <>
          <p className="ov-muted" dir="auto">{place}</p>
          {!near.length && <p className="ov-muted">{t("h.nothing")}</p>}
          <ul className="ov-list">
            {near.map(({ e, km }) => (
              <li key={e.id}>
                <button onClick={() => onEvent(e)}>
                  <i style={{ background: e.color }} />
                  <span>
                    <b dir="auto">{e.heading}</b>
                    <small>{arrow(lat, lon, e.lat, e.lon)} {formatNumber(Math.round(km))} km · {[e.info, e.date].filter(Boolean).join(" · ")}</small>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <p className="ov-source">{t("h.aroundNote")}</p>
        </>
      )}

      {tab === "guide" && (
        <>
          <div className="ov-hazards">
            {HAZARDS.map((h) => (
              <button key={h} className={hazard === h ? "is-on" : ""} onClick={() => setHazard(h)}>
                <i>{HAZARD_ICON[h]}</i><span>{t(`h.${h}`)}</span>
              </button>
            ))}
          </div>
          {(["before", "during", "after"] as const).map((when, i) => (
            <div key={when} className={`ov-advice is-${when}`}>
              <h4>{t(`h.${when}`)}</h4>
              <p>{t(`h.${hazard}.${i + 1}`)}</p>
            </div>
          ))}
          <p className="ov-source">⚠️ {t("x.emergency")}</p>
        </>
      )}

      {tab === "bag" && (
        <>
          <p className="ov-muted">{t("h.bagNote")}</p>
          <progress className="ov-progress" max={BAG.length} value={bag.length} aria-label={t("h.tab.bag")} />
          {BAG.map((item) => (
            <label key={item} className="ov-check">
              <input type="checkbox" checked={bag.includes(item)} onChange={() => tick(item)} />
              {t(`h.bag.${item}`)}
            </label>
          ))}
        </>
      )}
    </>
  );
}
