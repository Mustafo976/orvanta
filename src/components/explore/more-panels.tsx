"use client";

import { useEffect, useState } from "react";
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { NEWS_TOPICS, newsUrl, parseNews, type Article, type NewsTopic } from "@/lib/news";
import { fetchRetry, todayISO } from "@/lib/weather";
import { Translate } from "./translate";
import { localizePlace } from "@/lib/localize";

async function read(url: string, signal: AbortSignal) {
  const res = await fetchRetry(url, signal, url.startsWith("/") ? 30000 : 12000);
  const data = JSON.parse(res.text);
  if (!res.ok) throw new Error(data.error || data.reason || String(res.status));
  return data;
}

/** One request per key; the previous answer is never shown for a new key. */
export function useLoad<T>(key: string, load: (signal: AbortSignal) => Promise<T>) {
  const [state, setState] = useState<{ key: string; data: T | null; error: boolean }>({ key: "", data: null, error: false });
  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal)
      .then((data) => setState({ key, data, error: false }))
      .catch(() => { if (!controller.signal.aborted) setState({ key, data: null, error: true }); });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const fresh = state.key === key;
  return { data: fresh ? state.data : null, error: fresh && state.error, loading: !fresh };
}

const LANGUAGE_CODES: Record<string, string> = { English: "en", Russian: "ru", Uzbek: "uz", Chinese: "zh", Spanish: "es", Arabic: "ar", French: "fr", Portuguese: "pt", Hindi: "hi", Vietnamese: "vi" };
function languageName(english: string, locale: string) {
  const code = LANGUAGE_CODES[english];
  if (!code) return english;
  try { return new Intl.DisplayNames([locale], { type: "language" }).of(code) ?? english; } catch { return english; }
}

type News = { articles: Article[]; source: "gdelt" | "wikipedia"; saved?: string };

/** Fresh headlines if anyone can get them, else the last ones this browser saw, else Wikipedia. */
async function loadNews(topic: NewsTopic, place: string, locale: string, signal: AbortSignal): Promise<News> {
  const key = `orvanta:news:${topic}|${place}|${locale}`;
  const keep = (articles: Article[]): News => {
    try { localStorage.setItem(key, JSON.stringify({ at: new Date().toISOString(), articles })); } catch { /* storage full or blocked */ }
    return { articles, source: "gdelt" };
  };
  let backup: News | null = null;
  try {
    const answer: News = await read(`/api/news?topic=${topic}&place=${encodeURIComponent(place)}&lang=${locale}`, signal);
    if (answer.source !== "wikipedia") return keep(answer.articles);
    backup = answer;
  } catch { /* try from the browser */ }
  // The shared server address is often rate limited; the visitor's own connection may not be.
  const direct = new AbortController();
  const stop = () => direct.abort();
  signal.addEventListener("abort", stop);
  const timer = setTimeout(stop, 6000);
  try {
    const res = await fetch(newsUrl(topic, place, locale), { signal: direct.signal });
    return keep(parseNews(await res.text()));
  } catch {
    try {
      const old = JSON.parse(localStorage.getItem(key) || "null");
      if (old?.articles?.length && Date.now() - Date.parse(old.at) < 7 * 86400000) return { articles: old.articles, source: "gdelt", saved: old.at };
    } catch { /* nothing usable stored */ }
    if (backup) return backup;
    throw new Error("News source is busy.");
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", stop);
  }
}

export function NewsPanel({ country }: { country: string }) {
  const { t, locale, formatDate } = useI18n();
  const [attempt, setAttempt] = useState(0);
  const [topic, setTopic] = useState<NewsTopic>("power");
  const [local, setLocal] = useState(Boolean(country));
  const place = local ? country : "";
  const { data: news, error, loading } = useLoad<News>(`${topic}|${place}|${locale}|${attempt}`, (signal) => loadNews(topic, place, locale, signal));
  const data = news?.articles;
  return (
    <>
      <div className="ov-chips">
        {(Object.keys(NEWS_TOPICS) as NewsTopic[]).map((k) => (
          <button key={k} className={topic === k ? "is-on" : ""} onClick={() => setTopic(k)}>{t(`x.n_${k}`)}</button>
        ))}
      </div>
      {country && (
        <div className="ov-chips">
          <button className={local ? "is-on" : ""} onClick={() => setLocal(true)}>{localizePlace(country, locale, t)}</button>
          <button className={!local ? "is-on" : ""} onClick={() => setLocal(false)}>{t("x.world")}</button>
        </div>
      )}
      <p className="ov-source">{t("x.newsNote")}</p>
      {loading && <p className="ov-muted">{t("common.loading")}</p>}
      {error && (
        <>
          <p className="ov-error">{t("x.newsBusy")}</p>
          <div className="ov-chips"><button onClick={() => setAttempt((v) => v + 1)}>↻</button></div>
        </>
      )}
      {news?.source === "wikipedia" && <p className="ov-source">{t("y.newsFallback")}</p>}
      {news?.saved && <p className="ov-source">{t("y.newsSaved", { date: formatDate(news.saved, { dateStyle: "medium", timeStyle: "short" }) })}</p>}
      {data && !data.length && <p className="ov-muted">{t("workspace.noResults")}</p>}
      <ul className="ov-news">
        {data?.map((a) => (
          <li key={a.url + a.title}>
            <a href={a.url} target="_blank" rel="noreferrer nofollow">
              <b dir="auto">{a.title}</b>
              <small>{a.domain} · {formatDate(a.date, { day: "numeric", month: "short", timeZone: "UTC" })} · {languageName(a.language, locale)}</small>
            </a>
            <Translate text={a.title} from={LANGUAGE_CODES[a.language] ?? ""} />
          </li>
        ))}
      </ul>
      <p className="ov-source">
        {news?.source === "wikipedia"
          ? <a href="https://en.wikipedia.org/wiki/Portal:Current_events" target="_blank" rel="noreferrer">Wikipedia, CC BY-SA 4.0 ↗</a>
          : <a href="https://www.gdeltproject.org/" target="_blank" rel="noreferrer">GDELT Project ↗</a>}
        {" · "}
        <a href="https://ioda.inetintel.cc.gatech.edu/" target="_blank" rel="noreferrer">{t("x.outagesLink")} ↗</a>
      </p>
    </>
  );
}

type Item = { section: string; text: string; url: string | null };

function sectionName(section: string, t: (key: string) => string) {
  if (/disaster|accident/i.test(section)) return t("y.s_disasters");
  if (/health|environment/i.test(section)) return t("y.s_health");
  if (/science|technology/i.test(section)) return t("y.s_science");
  return section;
}

export function ChroniclePanel({ date }: { date: string }) {
  const { t, formatDate } = useI18n();
  const yesterday = new Date(Date.parse(todayISO()) - 86400000).toISOString().slice(0, 10);
  // Today's page is still being written, so "now" opens yesterday.
  const [day, setDay] = useState(date >= todayISO() ? yesterday : date < "2000-01-01" ? yesterday : date);
  const { data, error, loading } = useLoad<{ items: Item[]; page: string }>(day, (signal) => read(`/api/chronicle?date=${day}`, signal));
  return (
    <>
      <input className="ov-date" type="date" value={day} min="2000-01-01" max={todayISO()} aria-label={t("app.timeHint")}
        onChange={(e) => e.target.value >= "2000-01-01" && e.target.value <= todayISO() && setDay(e.target.value)} />
      <p className="ov-muted">{formatDate(day, { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" })}</p>
      <p className="ov-source">{t("x.chronicleNote")}</p>
      {loading && <p className="ov-muted">{t("common.loading")}</p>}
      {error && <p className="ov-error">{t("app.someFailed")}</p>}
      {data && !data.items.length && <p className="ov-muted">{t("app.noEvents")}</p>}
      <ul className="ov-news">
        {data?.items.map((i, n) => (
          <li key={n}>
            <p lang="en" dir="ltr">{i.text}</p>
            <Translate text={i.text} />
            <small>{sectionName(i.section, t)}{i.url && <> · <a href={i.url} target="_blank" rel="noreferrer nofollow">{t("common.source")} ↗</a></>}</small>
          </li>
        ))}
      </ul>
      {data && <p className="ov-source"><a href={data.page} target="_blank" rel="noreferrer">Wikipedia, CC BY-SA 4.0 ↗</a></p>}
    </>
  );
}

type Sea = {
  current: { wave_height: number | null; wave_period: number | null; swell_wave_height: number | null; sea_surface_temperature: number | null };
  hourly: { time: string[]; sea_level_height_msl: (number | null)[] };
};
type Sky = { daily: { sunrise: string[]; sunset: string[]; uv_index_max: (number | null)[]; daylight_duration: number[] } };

export function OceanPanel({ lat, lon, place }: { lat: number; lon: number; place: string }) {
  const { t, formatDate } = useI18n();
  const at = `latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}&timezone=auto`;
  const sea = useLoad<Sea>(`sea|${at}`, (s) => read(`https://marine-api.open-meteo.com/v1/marine?${at}&current=wave_height,wave_period,swell_wave_height,sea_surface_temperature&hourly=sea_level_height_msl&forecast_days=3`, s));
  const sky = useLoad<Sky>(`sky|${at}`, (s) => read(`https://api.open-meteo.com/v1/forecast?${at}&daily=sunrise,sunset,uv_index_max,daylight_duration&forecast_days=1`, s));
  const kp = useLoad<{ time: string; kp: number }[]>("kp", async (s) =>
    ((await read("https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json", s)) as { time_tag: string; Kp: number }[])
      .slice(-24).map((r) => ({ time: r.time_tag.slice(5, 13).replace("T", " "), kp: r.Kp })));
  const stat = (label: string, value: string) => <div className="ov-stat"><span>{label}</span><b>{value}</b></div>;
  const coastal = sea.data && sea.data.current.wave_height !== null;
  const tide = coastal ? sea.data!.hourly.time.map((time, i) => ({ time, m: sea.data!.hourly.sea_level_height_msl[i] })) : [];
  const day = sky.data?.daily;
  const lastKp = kp.data?.[kp.data.length - 1]?.kp;
  return (
    <>
      <p className="ov-muted">{place}</p>
      <h3>🌊 {t("x.sea")}</h3>
      {sea.loading && <p className="ov-muted">{t("common.loading")}</p>}
      {sea.error && <p className="ov-error">{t("app.someFailed")}</p>}
      {sea.data && !coastal && <p className="ov-muted">{t("x.inland")}</p>}
      {coastal && (
        <>
          <div className="ov-stats">
            {stat(t("x.waves"), `${sea.data!.current.wave_height} m`)}
            {stat(t("x.wavePeriod"), `${sea.data!.current.wave_period ?? "—"} s`)}
            {stat(t("x.swell"), `${sea.data!.current.swell_wave_height ?? "—"} m`)}
            {stat(t("x.seaTemp"), `${sea.data!.current.sea_surface_temperature ?? "—"} °C`)}
          </div>
          <h3>{t("x.tide")}</h3>
          <div className="ov-chart" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={tide} margin={{ top: 6, right: 6, left: -24, bottom: 0 }}>
                <XAxis dataKey="time" tickFormatter={(v: string) => v.slice(11, 13)} interval={11} tick={{ fontSize: 10 }} />
                <YAxis domain={["auto", "auto"]} tick={{ fontSize: 10 }} />
                <Tooltip formatter={(v) => [`${v} m`, t("x.tide")]} labelFormatter={(v) => String(v).replace("T", " ")} />
                <Line dataKey="m" stroke="#1d6fb8" strokeWidth={2} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="ov-source">{t("x.tideNote")}</p>
        </>
      )}
      {day && (
        <>
          <h3>☀️ {t("x.sun")}</h3>
          <div className="ov-stats">
            {stat(t("x.sunrise"), day.sunrise[0].slice(11))}
            {stat(t("x.sunset"), day.sunset[0].slice(11))}
            {stat(t("x.daylight"), `${(day.daylight_duration[0] / 3600).toFixed(1)} h`)}
            {stat("UV", String(day.uv_index_max[0] ?? "—"))}
          </div>
        </>
      )}
      {kp.data && lastKp !== undefined && (
        <>
          <h3>🧲 {t("x.kp")}</h3>
          <p><b>Kp {lastKp}</b> · {t(lastKp >= 5 ? "x.kpStorm" : lastKp >= 4 ? "x.kpActive" : "x.kpQuiet")}</p>
          <div className="ov-chart ov-chart-low" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={kp.data} margin={{ top: 6, right: 6, left: -30, bottom: 0 }}>
                <XAxis dataKey="time" tick={{ fontSize: 9 }} interval={7} />
                <YAxis domain={[0, 9]} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="kp" fill="#7d55c4" isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
      <p className="ov-source">Open-Meteo Marine · NOAA SWPC · {formatDate(todayISO(), { day: "numeric", month: "short", timeZone: "UTC" })}</p>
    </>
  );
}
