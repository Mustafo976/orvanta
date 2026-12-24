"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  Map as MapIcon, CloudSun, Flame, History, Menu, Layers, Palette, Search, LocateFixed, X,
  Newspaper, Waves, BookOpen, CloudAlert, Compass, Ruler, IdCard, Siren, Sunrise, Scale, Microscope, FlaskConical, Star, BarChart3, Calendar, FileText, ScrollText, AlertTriangle, Settings, ChevronLeft, ChevronRight, Cookie,
} from "lucide-react";
import { useI18n } from "@/components/i18n/LocaleProvider";
import { Modal } from "@/components/ui/Modal";
import { eventColor, quakeColor } from "@/lib/phenomena";
import { FIELDS, field, type LayerId } from "@/lib/layers";
import { localizeDetail, localizeTitle } from "@/lib/localize";
import type { Finding } from "@/lib/journal";
import type { Label } from "@/app/api/places/route";
import { fetchGrid, fetchPointWeather, formatDegrees, RATE_LIMITED, layerAvailable, sourceFor, tempColor, todayISO, weatherKind, type Grid, type PointWeather } from "@/lib/weather";
import type { Disaster } from "@/app/api/disasters/route";
import type { Fireball } from "@/app/api/fireballs/route";
import { DetailPanel } from "./detail";
import { CenterPanel, type Tool } from "./center";
import { PassportPanel } from "./passport";
import { DocumentPanel } from "./document";
import { SafetyPanel } from "./safety";
import { OutlookView, RiskBanner } from "./outlook";
import type { HelpMap } from "./rescue";
import { getData } from "@/lib/http";
import { ComparePanel, TodayPanel } from "./today";
import { areaKm2 } from "@/lib/astro";
import { distanceKm } from "@/lib/journal";
import type { Aurora } from "@/app/api/aurora/route";
import type { Site } from "@/app/api/sites/route";
import type { EventDetail } from "@/app/api/event/route";
import { version } from "../../../package.json";
import type { MapEvent, MapOverlay, Shown, View } from "./MapView";
import { JournalPanel, LabPanel, StationPanel } from "./station";
import { ShareSheet, type ShareData } from "./share";
import { EventsPanel, HistoryPanel, LegendPanel, WeatherPanel } from "./panels";
import { ChroniclePanel, NewsPanel, OceanPanel } from "./more-panels";
import { ACCOUNTS_ENABLED, NEWS_ENABLED } from "@/lib/config";
import { ResearchPanel, useResearch, type ResearchPanelId } from "./research";

const MapView = dynamic(() => import("./MapView"), { ssr: false, loading: () => <div className="ov-map" /> });

const FIRST_YEAR = 1850;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
type PanelId = "weather" | "events" | "history" | "menu" | "layers" | "legend" | "news" | "ocean" | "chronicle" | "station" | "lab" | "journal" | "share" | "detail" | "center" | "passport" | "document" | "safety" | "today" | "compare" | "forecast" | ResearchPanelId;
type LayerState = { events: boolean; quakes: boolean; sat: boolean; ndvi: boolean; labels: boolean };
type Place = { name: string; lat: number; lon: number };
const COLLECTIONS = [["volcanoes", "#b83124"], ["nuclear", "#6b2fb3"], ["observatories", "#1d6fb8"], ["dams", "#0f8f7a"], ["glaciers", "#3fa7d6"]] as const;
type Collection = (typeof COLLECTIONS)[number][0];

const param = (name: string) => (typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get(name));
const numberParam = (name: string, fallback: number) => { const v = parseFloat(param(name) || ""); return Number.isFinite(v) ? v : fallback; };
const clampDate = (date: string) => (date < `${FIRST_YEAR}-01-01` ? `${FIRST_YEAR}-01-01` : date > todayISO() ? todayISO() : date);
function withYear(date: string, year: number) {
  const rest = date.slice(4) === "-02-29" ? "-02-28" : date.slice(4);
  return clampDate(`${year}${rest}`);
}
const shiftDays = (date: string, days: number) => new Date(Date.parse(date) + days * 86400000).toISOString().slice(0, 10);

function kindOf(categoryId: string) {
  if (categoryId === "wildfires" || categoryId === "tempExtremes") return "fire";
  if (categoryId === "volcanoes") return "volcano";
  if (categoryId === "severeStorms") return "storm";
  if (categoryId === "floods") return "flood";
  if (categoryId === "seaLakeIce" || categoryId === "snow") return "ice";
  const same: Record<string, string> = { drought: "drought", dustHaze: "dust", landslides: "landslide", waterColor: "water", manmade: "manmade", earthquakes: "quake" };
  if (same[categoryId]) return same[categoryId];
  return "other";
}

const DISASTER_CATEGORY: Record<string, string> = { fire: "wildfires", volcano: "volcanoes", storm: "severeStorms", flood: "floods", drought: "drought", tsunami: "tsunami", blast: "blast" };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function getJSON(url: string, signal: AbortSignal): Promise<any> {
  return (await getData(url, signal)).data;
}

/** Real events for the chosen moment: live feeds for today, archives otherwise. */
async function loadEvents(date: string, signal: AbortSignal, onPart: (events: MapEvent[]) => void) {
  const live = date === todayISO();
  const year = Number(date.slice(0, 4));
  const monthStart = `${date.slice(0, 7)}-01`;
  const monthEnd = new Date(Date.UTC(year, Number(date.slice(5, 7)), 0)).toISOString().slice(0, 10);
  const end = monthEnd > todayISO() ? todayISO() : monthEnd;
  const jobs: Promise<MapEvent[]>[] = [];
  let savedAt = 0;
  // Today's feeds keep one saved copy each, although their addresses change with the date.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const feed = async (url: string): Promise<any> => {
    const answer = await getData(url, signal, live ? `live:${url.split("?")[0]}` : url);
    if (answer.savedAt) savedAt = savedAt ? Math.min(savedAt, answer.savedAt) : answer.savedAt;
    return answer.data;
  };

  if (live || year >= 2000) {
    const url = live ? "/api/events?limit=250&days=45" : `/api/events?limit=250&start=${monthStart}&end=${end}`;
    jobs.push(feed(url).then((d) => d.events.map((e: { id: string; title: string; category: string; categoryId: string; date: string | null; lat: number; lon: number; sourceUrl: string }): MapEvent => ({
      id: e.id, kind: kindOf(e.categoryId), lat: e.lat, lon: e.lon, title: e.title, detail: e.category, date: e.date?.slice(0, 10), url: e.sourceUrl,
      color: eventColor(e.categoryId, e.category), size: 22, pulse: live && kindOf(e.categoryId) !== "other",
    }))));
  }
  if (year >= 1900) {
    const query = live
      ? `start=${shiftDays(date, -7)}&end=${new Date().toISOString().slice(0, 10)}&minmag=4&limit=200`
      : `start=${monthStart}&end=${end}&minmag=${year < 1950 ? 6 : 5}&limit=200&order=magnitude`;
    jobs.push(feed(`/api/earthquakes?${query}`).then((d) => d.events.map((q: { id: string; mag: number | null; place: string; time: string | null; lat: number; lon: number; url: string }): MapEvent => ({
      id: `q-${q.id}`, kind: "quake", lat: q.lat, lon: q.lon, title: q.place || "—", detail: `M ${q.mag?.toFixed(1) ?? "—"}`, date: q.time?.slice(0, 10), url: q.url,
      color: quakeColor(q.mag), size: Math.round(Math.min(26, Math.max(10, ((q.mag ?? 4) - 2) * 4))), pulse: live && (q.mag ?? 0) >= 5,
    }))));
  }
  {
    // Today's map keeps tsunamis of the last two months; an archive month shows the whole year.
    const recent = shiftDays(date, -60);
    jobs.push(feed(`/api/history-events?year=${year}`).then((d) => d.events
      // USGS already covers earthquakes from 1900.
      .filter((e: { kind: string; date: string }) => (live ? e.kind === "tsunami" && e.date >= recent : year < 1900 || e.kind !== "quake"))
      .map((e: { id: string; kind: "quake" | "volcano" | "tsunami"; title: string; date: string; lat: number; lon: number; mag: number | null; vei: number | null; deaths: number | null; url: string }): MapEvent => ({
        id: e.id, kind: e.kind, lat: e.lat, lon: e.lon, title: e.title, date: e.date, url: e.url,
        detail: [e.mag ? `M ${e.mag}` : "", e.vei != null ? `VEI ${e.vei}` : "", e.deaths ? `† ${e.deaths}` : ""].filter(Boolean).join(" · "),
        color: e.kind === "volcano" ? eventColor("volcanoes") : e.kind === "tsunami" ? eventColor("tsunami") : quakeColor(e.mag), size: e.kind === "quake" ? 18 : 24,
      }))));
  }

  if (date >= "1988-01-01") {
    const range = `start=${live ? shiftDays(date, -120) : monthStart}&end=${live ? date : end}`;
    jobs.push(feed(`/api/fireballs?${range}`).then((d) => d.events.map((f: Fireball): MapEvent => ({
      id: f.id, kind: "meteor", lat: f.lat, lon: f.lon, title: "", date: f.date, url: "https://cneos.jpl.nasa.gov/fireballs/",
      detail: f.energy === null ? "" : `${f.energy} kt`, color: eventColor("meteor"), size: 20,
      facts: ([["time", f.time], ["energy", f.energy === null ? "" : `${f.energy} kt TNT`], ["altitude", f.altitude === null ? "" : `${f.altitude} km`], ["speed", f.speed === null ? "" : `${f.speed} km/s`]] as [string, string][]).filter(([, v]) => v),
    }))));
  }

  const from = live ? shiftDays(date, -14) : monthStart;
  jobs.push(feed(`/api/disasters?start=${from}&end=${live ? date : end}${live ? "&live=1" : ""}`).then((d) => d.events.map((e: Disaster): MapEvent => ({
    ...e, color: eventColor(DISASTER_CATEGORY[e.kind]), size: e.kind === "blast" ? 18 : 22, pulse: live && e.detail.startsWith("Red"),
  }))));

  const settled = await Promise.allSettled(jobs.map((job) => job.then((part) => { if (!signal.aborted) onPart(part); })));
  return {
    failed: settled.some((s) => s.status === "rejected"),
    savedAt,
  };
}

const noSubscribe = () => () => {};

/** The workspace depends on the address bar and the visitor's clock, so it is drawn only in the browser. */
/** Panels that show figures from Open-Meteo, which asks for a link next to them. */
const WEATHER_PANELS = ["weather", "forecast", "detail", "center", "passport", "document", "today", "compare", "history", "station", "lab", "ocean", "safety", "legend", "layers"];

export default function ExploreClient({ userId }: { userId: string | null }) {
  const inBrowser = useSyncExternalStore(noSubscribe, () => true, () => false);
  return inBrowser ? <Workspace userId={userId} /> : <div className="ov-workspace" />;
}

function Workspace({ userId }: { userId: string | null }) {
  const { t, locale, formatDate, formatNumber } = useI18n();
  const [lat, setLat] = useState(() => numberParam("lat", 41.2995));
  const [lon, setLon] = useState(() => numberParam("lon", 69.2401));
  const [date, setDate] = useState(() => { const d = param("date"); return d && DATE_RE.test(d) ? clampDate(d) : todayISO(); });
  const [draftYear, setDraftYear] = useState<number | null>(null);
  const [flyKey, setFlyKey] = useState(0);
  const [chosenName, setChosenName] = useState<{ key: string; name: string } | null>(null);
  const [country, setCountry] = useState("");
  const [countryCode, setCountryCode] = useState<string | null>(null);
  const [panel, setPanel] = useState<PanelId | null>(null);
  const [fromMenu, setFromMenu] = useState(false);
  const [basemap, setBasemap] = useState<"sat" | "osm">("sat");
  const [layer, setLayer] = useState<LayerId | null>("temp");
  const [labels, setLabels] = useState<Label[] | null>(null);
  const [shareData, setShareData] = useState<ShareData | null>(null);
  const [layers, setLayers] = useState<LayerState>({ events: true, quakes: true, sat: false, ndvi: false, labels: true });
  const [toast, setToast] = useState<string | null>(null);

  const [weather, setWeather] = useState<PointWeather | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(true);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const [view, setView] = useState<View | null>(null);
  const [grid, setGrid] = useState<Grid | null>(null);
  const [gridBusy, setGridBusy] = useState(false);
  const [events, setEvents] = useState<MapEvent[]>([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [eventsFailed, setEventsFailed] = useState(false);
  const [savedAt, setSavedAt] = useState(0);
  const shownDate = useRef("");
  const retries = useRef(0);
  const [tick, setTick] = useState(0);

  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<Place[] | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const live = date === todayISO();
  const year = Number(date.slice(0, 4));
  const pointKey = `${lat.toFixed(4)},${lon.toFixed(4)},${locale}`;
  const placeName = chosenName?.key === pointKey ? chosenName.name : "";
  const coords = `${lat.toFixed(3)}, ${lon.toFixed(3)}`;
  const shortPlace = placeName ? placeName.split(",")[0] : coords;

  const notify = useCallback((msg: string) => setToast(msg), []);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(id);
  }, [toast]);

  // Research overlays chosen by the visitor.
  const [night, setNight] = useState(false);
  const [plates, setPlates] = useState(false);
  const [auroraOn, setAuroraOn] = useState(false);
  const [aurora, setAurora] = useState<Aurora | null>(null);
  const [chosen, setChosen] = useState<Collection[]>([]);
  const [sites, setSites] = useState<Record<string, Site[]>>({});
  const [ruler, setRuler] = useState<[number, number][] | null>(null);

  useEffect(() => {
    if (!auroraOn) return;
    const controller = new AbortController();
    getJSON("/api/aurora", controller.signal).then(setAurora).catch(() => { if (!controller.signal.aborted) notify(t("y.layerFailed")); });
    return () => controller.abort();
  }, [auroraOn, tick, notify, t]);

  useEffect(() => {
    const controller = new AbortController();
    for (const type of chosen) {
      getJSON(`/api/sites?type=${type}&lang=${locale}`, controller.signal)
        .then((d) => setSites((old) => ({ ...old, [`${type}|${locale}`]: d.sites })))
        .catch(() => { if (!controller.signal.aborted) notify(t("y.layerFailed")); });
    }
    return () => controller.abort();
  }, [chosen, locale, notify, t]);
  // Places that help, shown on the map after a nearby search.
  const [helpMap, setHelpMap] = useState<HelpMap | null>(null);
  const siteGroups = useMemo(() => {
    const groups: { color: string; list: (Site & { route?: string; phone?: string })[]; fit?: [number, number][] }[] =
      COLLECTIONS.filter(([id]) => chosen.includes(id)).map(([id, color]) => ({ color, list: sites[`${id}|${locale}`] ?? [] }));
    if (helpMap) {
      const list = helpMap.list.map((p) => ({ name: p.name || t(`s.${helpMap.kind}`), lat: p.lat, lon: p.lon, phone: p.phone, route: `https://www.openstreetmap.org/directions?route=%3B${p.lat}%2C${p.lon}` }));
      groups.push({ color: "#c62828", list, fit: [helpMap.origin, ...helpMap.list.slice(0, 10).map((p) => [p.lat, p.lon] as [number, number])] });
      groups.push({ color: "#1769ff", list: [{ name: t("s.youHere"), lat: helpMap.origin[0], lon: helpMap.origin[1] }] });
    }
    return groups;
  }, [chosen, sites, locale, helpMap, t]);

  const activeLayers = useMemo(() => [layers.sat && "truecolor", layers.ndvi && "ndvi"].filter(Boolean) as string[], [layers.sat, layers.ndvi]);
  const research = useResearch({ userId, lat, lon, placeName, imageryDate: date, activeLayers, notify });

  // Live data refreshes itself every 10 minutes.
  useEffect(() => {
    if (!live) return;
    const id = setInterval(() => setTick((v) => v + 1), 600000);
    return () => clearInterval(id);
  }, [live]);

  // The address always describes what is on screen, so it can be shared.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    // The event of a shared link stays in the address only until the visitor moves on.
    if (panel && panel !== "detail") q.delete("event");
    // Two decimals (about a kilometre) keep the exact spot out of addresses and shared links.
    q.set("lat", lat.toFixed(2));
    q.set("lon", lon.toFixed(2));
    if (live) q.delete("date"); else q.set("date", date);
    window.history.replaceState(window.history.state, "", `${window.location.pathname}?${q}`);
  }, [lat, lon, date, live, panel]);

  // Name of the selected point, in the interface language.
  useEffect(() => {
    const controller = new AbortController();
    const id = setTimeout(() => {
      getJSON(`/api/geocode?lat=${lat}&lon=${lon}&lang=${locale}`, controller.signal)
        .then((d) => {
          // A name the visitor searched for wins over the reverse lookup.
          setChosenName((old) => (old?.key === pointKey ? old : { key: pointKey, name: d.name || "" }));
        })
        .catch(() => {});
    }, 500);
    return () => { clearTimeout(id); controller.abort(); };
  }, [pointKey, lat, lon, locale]);

  // English country name, used to search world news for the chosen place.
  useEffect(() => {
    const controller = new AbortController();
    const id = setTimeout(() => {
      getJSON(`/api/geocode?lat=${lat}&lon=${lon}&lang=en`, controller.signal)
        .then((d) => { setCountry((d.name || "").split(",").pop()?.trim() || ""); setCountryCode(d.country ?? null); })
        .catch(() => {});
    }, 1500);
    return () => { clearTimeout(id); controller.abort(); };
  }, [lat, lon]);

  useEffect(() => {
    const controller = new AbortController();
    void (async () => {
      setWeatherLoading(true);
      setWeatherError(null);
      try {
        const next = await fetchPointWeather(lat, lon, date, controller.signal);
        if (!controller.signal.aborted) setWeather(next);
      } catch (e) {
        if (controller.signal.aborted) return;
        setWeather(null);
        setWeatherError(e instanceof Error && e.message === RATE_LIMITED ? "d.limit" : "app.someFailed");
      }
      if (!controller.signal.aborted) setWeatherLoading(false);
    })();
    return () => controller.abort();
  }, [lat, lon, date, tick]);

  useEffect(() => {
    if (!layer || !view || !layerAvailable(layer, date)) return;
    const controller = new AbortController();
    const id = setTimeout(async () => {
      setGridBusy(true);
      try {
        const next = await fetchGrid(view.lats, view.lons, date, layer, controller.signal);
        if (!controller.signal.aborted) setGrid(next);
      } catch (e) {
        if (!controller.signal.aborted) { setGrid(null); notify(t(e instanceof Error && e.message === RATE_LIMITED ? "d.limit" : "y.layerFailed")); }
      }
      if (!controller.signal.aborted) setGridBusy(false);
    }, 600);
    return () => { clearTimeout(id); controller.abort(); };
  }, [view, date, layer, tick, notify, t]);

  useEffect(() => {
    if (!layers.labels) return;
    const controller = new AbortController();
    getJSON(`/api/places?lang=${locale}`, controller.signal).then((d) => setLabels(d.labels)).catch(() => {});
    return () => controller.abort();
  }, [locale, layers.labels]);

  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    void (async () => {
      // A new day starts empty; asking again for the same day keeps what is already on the map.
      const again = shownDate.current === date;
      if (!again) { shownDate.current = date; retries.current = 0; setEvents([]); }
      setEventsLoading(true);
      const all: MapEvent[] = [];
      const next = await loadEvents(date, controller.signal, (part) => { all.push(...part); if (!again) setEvents((old) => [...old, ...part]); });
      if (controller.signal.aborted) return;
      if (again) setEvents((old) => (!next.failed || all.length >= old.length ? all : old));
      setEventsFailed(next.failed);
      setSavedAt(next.savedAt);
      setEventsLoading(false);
      // Something did not get through: ask again a few times without being told to.
      if ((next.failed || next.savedAt) && retries.current < 3) {
        retries.current += 1;
        timer = setTimeout(() => setTick((v) => v + 1), 15000 * retries.current);
      }
    })();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [date, tick]);

  // When the connection comes back, everything is asked for again.
  useEffect(() => {
    const back = () => { retries.current = 0; setTick((v) => v + 1); };
    window.addEventListener("online", back);
    return () => window.removeEventListener("online", back);
  }, []);

  const goTo = useCallback((la: number, lo: number, name?: string) => {
    setLat(+la.toFixed(5));
    setLon(+lo.toFixed(5));
    if (name) setChosenName({ key: `${la.toFixed(4)},${lo.toFixed(4)},${locale}`, name });
    setFlyKey((v) => v + 1);
    setResults(null);
  }, [locale]);

  const measuring = ruler !== null;
  const onPick = useCallback((la: number, lo: number, shownLon: number) => {
    setResults(null);
    // While measuring, a tap adds a point to the line instead of moving the chosen place.
    if (measuring) { setRuler((old) => [...(old ?? []), [+la.toFixed(5), +shownLon.toFixed(5)]]); return; }
    setLat(+la.toFixed(5));
    setLon(+lo.toFixed(5));
  }, [measuring]);
  const length = (ruler ?? []).reduce((sum, p, i) => (i ? sum + distanceKm(ruler![i - 1][0], ruler![i - 1][1], p[0], p[1]) : 0), 0);
  const openTool = (tool: Tool) => {
    if (tool === "ruler") { setRuler([]); setPanel(null); return; }
    setFromMenu(false);
    setPanel(tool);
  };

  const search = async (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim().length < 2) return;
    searchRef.current?.blur();
    setSearching(true);
    try {
      const res = await fetch(`/api/geocode?q=${encodeURIComponent(query.trim())}&lang=${locale}`);
      const data = await res.json();
      if (data.error) notify(t("workspace.searchFailed"));
      setResults(data.results || []);
    } catch {
      notify(t("workspace.searchFailed"));
    }
    setSearching(false);
  };

  const approximateLocation = async () => {
    try {
      const data = await (await fetch("/api/locate")).json();
      if (data.found) { goTo(data.lat, data.lon); notify(t("app.approxLocation")); return; }
    } catch { /* fall through to the message below */ }
    notify(t("app.locationFail"));
  };

  const locate = () => {
    notify(t("app.locating"));
    if (!("geolocation" in navigator) || !window.isSecureContext) { void approximateLocation(); return; }
    // A permission prompt that is never answered would otherwise leave the button silent.
    let done = false;
    const fallback = () => { if (!done) { done = true; void approximateLocation(); } };
    const watchdog = setTimeout(fallback, 15000);
    const found = (pos: GeolocationPosition) => {
      clearTimeout(watchdog);
      done = true;
      goTo(pos.coords.latitude, pos.coords.longitude);
      notify(t("app.located"));
    };
    const failed = () => { clearTimeout(watchdog); fallback(); };
    navigator.geolocation.getCurrentPosition(
      found,
      (err) => {
        if (err.code === err.PERMISSION_DENIED) { failed(); return; }
        navigator.geolocation.getCurrentPosition(found, failed, { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 });
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  };

  const commitYear = () => {
    if (draftYear === null) return;
    setDate(withYear(date, draftYear));
    setDraftYear(null);
  };

  const overlays = useMemo<MapOverlay[]>(() => {
    const out: MapOverlay[] = [];
    const gibs = "https://gibs.earthdata.nasa.gov/wmts/epsg3857/best";
    const yesterday = shiftDays(todayISO(), -1);
    const day = date > yesterday ? yesterday : date;
    if (layers.sat && day >= "2000-03-01") {
      const layer = day >= "2018-01-06" ? "VIIRS_NOAA20_CorrectedReflectance_TrueColor" : "MODIS_Terra_CorrectedReflectance_TrueColor";
      out.push({ id: "sat", url: `${gibs}/${layer}/default/${day}/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg`, attribution: "NASA GIBS", opacity: 0.95, maxNativeZoom: 9 });
    }
    if (layers.ndvi && date >= "2000-03-01") {
      const ndviDay = date > shiftDays(todayISO(), -120) ? shiftDays(todayISO(), -200) : date;
      out.push({ id: "ndvi", url: `${gibs}/MODIS_Terra_NDVI_8Day/default/${ndviDay}/GoogleMapsCompatible_Level9/{z}/{y}/{x}.png`, attribution: "NASA GIBS NDVI", opacity: 0.75, maxNativeZoom: 9 });
    }
    return out;
  }, [date, layers.sat, layers.ndvi]);

  const localized = useCallback((e: MapEvent): Shown => ({ ...e, heading: e.kind === "meteor" ? t("d.meteor") : localizeTitle(e, locale, t), info: localizeDetail(e.detail, locale, t) }), [locale, t]);
  const shownEvents = useMemo<Shown[]>(() => events
    .filter((e) => (e.kind === "quake" ? layers.quakes : layers.events))
    .map(localized), [events, layers.events, layers.quakes, localized]);

  const [detail, setDetail] = useState<MapEvent | null>(null);
  const showDetail = useCallback((e: MapEvent) => { setDetail(e); setFromMenu(false); setPanel("detail"); setResults(null); }, []);
  // A shared link names one event; its source is asked directly, so old links keep working.
  useEffect(() => {
    const id = param("event");
    if (!id) return;
    const controller = new AbortController();
    getJSON(`/api/event?id=${encodeURIComponent(id)}`, controller.signal)
      .then((d: EventDetail) => showDetail({ ...d.head, id, color: d.head.kind === "quake" ? quakeColor(parseFloat(d.head.detail.slice(2)) || null) : eventColor(DISASTER_CATEGORY[d.head.kind] ?? d.head.kind), size: 22 }))
      .catch(() => {});
    return () => controller.abort();
  }, [showDetail]);
  // The same event in the current interface language.
  const current = detail && localized(detail);

  const open = (id: PanelId, viaMenu = false) => { setFromMenu(viaMenu); setPanel(id); setResults(null); };
  const close = useCallback(() => setPanel(null), []);

  const link = (la: number, lo: number, day: string) =>
    `${window.location.origin}/?lat=${la.toFixed(2)}&lon=${lo.toFixed(2)}${day && day !== todayISO() ? `&date=${day}` : ""}`;
  const share = (data: ShareData) => { setShareData(data); setFromMenu(false); setPanel("share"); };
  const sharePoint = () => share({
    text: [placeName || coords, weather?.temp == null ? "" : formatDegrees(weather.temp), live ? "" : date].filter(Boolean).join(" · "),
    url: link(lat, lon, date),
  });
  const shareEvent = (e: Shown) => share({ text: [e.heading, e.info, e.date].filter(Boolean).join(" · "), url: `${link(e.lat, e.lon, e.date?.length === 10 ? e.date : date)}&event=${encodeURIComponent(e.id)}` });
  const shareFinding = (f: Finding) => share({ text: [f.name, f.place === f.name ? "" : f.place, f.temp === null ? "" : `${f.temp} °C`, f.date, f.note].filter(Boolean).join(" · ").slice(0, 600), url: link(f.lat, f.lon, f.date) });
  const saveEvent = (e: Shown) => { goTo(e.lat, e.lon, e.heading); open("journal"); };
  const draft = {
    lat, lon, date, place: placeName || coords, temp: weather?.temp ?? null,
    events: shownEvents
      .filter((e) => Math.abs(e.lat - lat) < 4.5 && Math.abs(((e.lon - lon + 540) % 360) - 180) < 4.5 / Math.max(0.2, Math.cos((lat * Math.PI) / 180)))
      .slice(0, 30).map((e) => [e.date, e.heading, e.info].filter(Boolean).join(" · ")),
  };

  const dateLabel = live ? t("app.now") : formatDate(date, { year: "numeric", month: sourceFor(date) === "20cr" ? "long" : "short", day: sourceFor(date) === "20cr" ? undefined : "numeric", timeZone: "UTC" });
  const periodLabel = year < 1900 ? String(year) : formatDate(date, { year: "numeric", month: "long", timeZone: "UTC" });

  const allTools: { id: ResearchPanelId; label: string; icon: typeof BarChart3 }[] = [
    { id: "summary", label: t("workspace.summary"), icon: BarChart3 },
    { id: "monthly", label: t("workspace.monthlyForestChange"), icon: Calendar },
    { id: "report", label: t("workspace.monthlyReport"), icon: FileText },
    { id: "audit", label: t("workspace.auditLog"), icon: ScrollText },
    { id: "error", label: t("workspace.errorReport"), icon: AlertTriangle },
    { id: "settings", label: t("workspace.settings"), icon: Settings },
  ];
  // Saved history and projects belong to accounts, which are switched off for now.
  const tools = ACCOUNTS_ENABLED ? allTools : allTools.filter((x) => x.id !== "audit" && x.id !== "settings");
  const tabs: { id: PanelId | null; label: string; icon: typeof BarChart3 }[] = [
    { id: null, label: t("app.map"), icon: MapIcon },
    { id: "weather", label: t("app.weather"), icon: CloudSun },
    { id: "events", label: t("app.events"), icon: Flame },
    ...(NEWS_ENABLED ? [{ id: "news" as const, label: t("x.news"), icon: Newspaper }] : []),
    { id: "history", label: t("app.history"), icon: History },
    { id: "menu", label: t("app.menu"), icon: Menu },
  ];
  const titles: Record<PanelId, string> = {
    weather: t("app.weather"), events: t("app.events"), history: t("app.history"), menu: t("app.menu"), layers: t("app.layers"), legend: t("app.legend"),
    news: t("x.news"), ocean: t("x.ocean"), chronicle: t("x.chronicle"), station: t("y.station"), lab: t("y.lab"), journal: t("y.journal"), share: t("x.share"),
    summary: t("workspace.summary"), monthly: t("workspace.monthlyForestChange"), report: t("workspace.monthlyReport"),
    audit: t("workspace.auditLog"), error: t("workspace.errorReport"), settings: t("workspace.settings"), detail: t("d.more"), center: t("r.center"), passport: t("r.passport"), document: t("r.document"), safety: t("h.safety"), today: t("h.myDay"), compare: t("h.compare"), forecast: t("o.title"),
  };

  const toggle = (key: keyof LayerState, label: string, disabled = false) => (
    <label className={`ov-toggle${disabled ? " is-off" : ""}`}>
      <span>{label}</span>
      <input type="checkbox" checked={layers[key] && !disabled} disabled={disabled} onChange={() => setLayers((v) => ({ ...v, [key]: !v[key] }))} />
      <i />
    </label>
  );

  const kind = weatherKind(weather?.code);

  return (
    <div className="ov-workspace">
      <MapView
        lat={lat} lon={lon} flyKey={flyKey} pointLabel={weatherLoading ? "…" : formatDegrees(weather?.temp)}
        onPick={onPick} onView={setView} overlays={overlays} basemap={basemap} labels={layers.labels ? labels : null}
        grid={layer && grid?.layer === layer && layerAvailable(layer, date) ? grid : null} events={shownEvents}
        words={{ source: t("common.source"), save: t("common.save"), share: t("x.share"), more: t("d.more") }} onSave={saveEvent} onShare={shareEvent} onMore={showDetail}
        night={night ? date : null} aurora={auroraOn && live ? aurora : null} plates={plates} sites={siteGroups} ruler={ruler ?? []}
        onSite={(s) => { goTo(s.lat, s.lon, s.name); open("station"); }}
      />

      <div className="ov-top">
        <form className="ov-search" onSubmit={search} role="search">
          <Search size={18} />
          <input ref={searchRef} value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("app.searchShort")} enterKeyHint="search" aria-label={t("app.searchShort")} />
          {(query || results) && <button type="button" className="ov-icon-btn" aria-label={t("common.close")} onClick={() => { setQuery(""); setResults(null); }}><X size={16} /></button>}
          <button type="submit" className="ov-go">{searching ? "…" : t("workspace.go")}</button>
          <button type="button" className="ov-locate" onClick={locate} aria-label={t("workspace.myLocation")} title={t("workspace.myLocation")}><LocateFixed size={19} /></button>
        </form>
        {results && (
          <ul className="ov-results">
            {!results.length && <li className="ov-muted">{t("workspace.noResults")}</li>}
            {results.map((r, i) => (
              <li key={i}><button onClick={() => { goTo(r.lat, r.lon, r.name); setQuery(r.name.split(",")[0]); }}>{r.name}</button></li>
            ))}
          </ul>
        )}
        {!results && (
          <button className="ov-now" onClick={() => open("weather")} style={{ borderInlineStartColor: weather?.temp != null ? tempColor(weather.temp) : "#9db5a8" }}>
            <strong>{weatherLoading ? "…" : formatDegrees(weather?.temp)}</strong>
            <span>
              <b>{kind ? `${kind.icon} ` : ""}{shortPlace}</b>
              <small>{dateLabel}{sourceFor(date) === "20cr" ? ` · ${t("app.monthAvg")}` : ""}</small>
            </span>
          </button>
        )}
      </div>

      <div className="ov-side">
        <button className="ov-side-sos" onClick={() => open("safety")} aria-label={t("h.safety")} title={t("h.safety")}><Siren size={20} /></button>
        <button className="ov-side-main" onClick={() => open("center")} aria-label={t("r.center")} title={t("r.center")}><Compass size={20} /></button>
        <button onClick={() => open("layers")} aria-label={t("app.layers")} title={t("app.layers")}><Layers size={19} /></button>
        <button onClick={() => open("legend")} aria-label={t("app.legend")} title={t("app.legend")}><Palette size={19} /></button>
        <button onClick={() => open("station")} aria-label={t("y.station")} title={t("y.station")}><Microscope size={19} /></button>
        <button className={ruler ? "is-on" : ""} onClick={() => setRuler(ruler ? null : [])} aria-label={t("r.ruler")} title={t("r.ruler")}><Ruler size={19} /></button>
        <button onClick={() => open("events")} aria-label={t("app.events")} title={t("app.events")}>
          <Flame size={19} />
          {!eventsLoading && shownEvents.length > 0 && <em>{shownEvents.length}</em>}
        </button>
      </div>

      {layer && layer !== "temp" && (
        <button className="ov-layer-tag" onClick={() => open("layers")}>{field(layer).icon} {t(`y.f_${layer}`)} · {field(layer).unit}</button>
      )}
      {ruler && (
        <div className="ov-ruler" role="status">
          {ruler.length < 2 ? <span>{t("r.measureHint")}</span> : (
            <span>
              {t("r.distance")}: <b dir="ltr">{formatNumber(Math.round(length))} km</b>
              {ruler.length > 2 && <> · {t("r.area")}: <b dir="ltr">{formatNumber(Math.round(areaKm2(ruler)))} km²</b></>}
            </span>
          )}
          <button onClick={() => setRuler(ruler.slice(0, -1))} disabled={!ruler.length}>{t("r.undo")}</button>
          <button onClick={() => setRuler(null)} aria-label={t("common.close")}><X size={14} /></button>
        </div>
      )}
      {/* Shares its place on screen with the ruler and search results, so it waits for them. */}
      {live && !helpMap && !ruler && !panel && <RiskBanner lat={lat} lon={lon} onOpen={() => open("forecast")} />}
      {helpMap && (
        <div className="ov-ruler" role="status">
          <span>{t(`s.${helpMap.kind}`)}: <b dir="ltr">{helpMap.list.length}</b></span>
          <button onClick={() => open("safety")}>{t("s.list")}</button>
          <button onClick={() => setHelpMap(null)} aria-label={t("common.close")}><X size={14} /></button>
        </div>
      )}
      {(gridBusy || eventsLoading) && <div className="ov-busy" role="status">{t("common.loading")}</div>}
      {toast && <button className="ov-toast" onClick={() => setToast(null)} role="status">{toast}</button>}

      <div className="ov-time" dir="ltr">
        <div className="ov-time-row">
          <button className={`ov-live${live ? " is-on" : ""}`} onClick={() => setDate(todayISO())}><i />{t("app.now")}</button>
          <button className="ov-step" aria-label="−1" onClick={() => setDate(withYear(date, year - 1))} disabled={year <= FIRST_YEAR}><ChevronLeft size={18} /></button>
          <strong>{draftYear ?? year}</strong>
          <button className="ov-step" aria-label="+1" onClick={() => setDate(withYear(date, year + 1))} disabled={live}><ChevronRight size={18} /></button>
          <input type="date" value={date} min={`${FIRST_YEAR}-01-01`} max={todayISO()} onChange={(e) => DATE_RE.test(e.target.value) && e.target.value >= `${FIRST_YEAR}-01-01` && setDate(clampDate(e.target.value))} aria-label={t("app.timeHint")} />
        </div>
        <input
          type="range" min={FIRST_YEAR} max={Number(todayISO().slice(0, 4))} value={draftYear ?? year}
          onChange={(e) => setDraftYear(Number(e.target.value))} onPointerUp={commitYear} onTouchEnd={commitYear} onKeyUp={commitYear} onBlur={commitYear}
          aria-label={t("app.year")}
        />
        <div className="ov-marks">
          {[1850, 1900, 1950, 2000, 2025].map((y) => <button key={y} className={y === year ? "is-on" : ""} onClick={() => setDate(withYear(date, y))}>{y}</button>)}
        </div>
      </div>

      <nav className="ov-tabs">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button key={tab.label} className={panel === tab.id ? "is-on" : ""} onClick={() => (tab.id ? open(tab.id) : close())}>
              <Icon size={20} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {panel && (
        <Modal title={titles[panel]} onClose={close} onBack={fromMenu && panel !== "menu" ? () => open("menu") : undefined}>
          {panel === "menu" && (
            <>
              <div className="ov-grid">
                {([["forecast", t("o.title"), CloudAlert], ["safety", t("h.safety"), Siren], ["today", t("h.myDay"), Sunrise], ["center", t("r.center"), Compass], ["compare", t("h.compare"), Scale], ["passport", t("r.passport"), IdCard], ["document", t("r.document"), FileText], ["station", t("y.station"), Microscope], ["lab", t("y.lab"), FlaskConical], ["journal", t("y.journal"), Star], ["weather", t("app.weather"), CloudSun], ["events", t("app.events"), Flame], ["history", t("app.history"), History], ["news", t("x.news"), Newspaper], ["chronicle", t("x.chronicle"), BookOpen], ["ocean", t("x.ocean"), Waves], ["layers", t("app.layers"), Layers], ["legend", t("app.legend"), Palette]] as const).filter(([id]) => NEWS_ENABLED || (id !== "news" && id !== "chronicle")).map(([id, label, Icon]) => (
                  <button key={id} onClick={() => open(id, true)}><Icon size={20} /><span>{label}</span></button>
                ))}
              </div>
              <p className="ov-source">⚠️ {t("x.emergency")}</p>
              <h3>{t("app.tools")}</h3>
              <div className="ov-grid">
                {tools.map(({ id, label, icon: Icon }) => <button key={id} onClick={() => open(id, true)}><Icon size={20} /><span>{label}</span></button>)}
              </div>
              <h3>{t("app.pages")}</h3>
              <div className="ov-links">
                <Link href="/research">{t("nav.research")}</Link>
                <Link href="/library">{t("nav.library")}</Link>
                <Link href="/about">{t("nav.about")}</Link>
                <Link href="/privacy">{t("legal.privacy")}</Link>
                <Link href="/terms">{t("legal.terms")}</Link>
                <Link href="/data-attribution">{t("legal.data")}</Link>
                <Link href="/contact">{t("legal.contact")}</Link>
                <Link href="/cookies">{t("legal.cookies")}</Link>
                <Link href="/methods">{t("g.methods")}</Link>
                <Link href="/licenses">{t("g.licenses")}</Link>
                <button onClick={() => { close(); window.dispatchEvent(new Event("orvanta:cookies")); }}><Cookie size={14} /> {t("cookie.title")}</button>
              </div>
              <p className="ov-source">ORVANTA {version}</p>
            </>
          )}
          {panel === "weather" && (
            <>
              {live && <button className="ov-big is-red" onClick={() => open("forecast")}>⚠️ {t("o.title")}</button>}
              <WeatherPanel weather={weather} loading={weatherLoading} error={weatherError} place={placeName || coords} date={date} />
            </>
          )}
          {panel === "forecast" && <OutlookView lat={lat} lon={lon} place={placeName || coords} />}
          {panel === "events" && <EventsPanel events={shownEvents} loading={eventsLoading} failed={eventsFailed} savedAt={savedAt} onRetry={() => setTick((v) => v + 1)} live={live} period={periodLabel} from={{ lat, lon }} onSelect={showDetail} onShare={sharePoint} />}
          {panel === "detail" && current && (
            <DetailPanel key={current.id} event={current} from={{ lat, lon }} nearby={shownEvents}
              onShowMap={() => { goTo(current.lat, current.lon); close(); }} onSave={() => saveEvent(current)} onShare={() => shareEvent(current)} onOpen={showDetail} />
          )}
          {panel === "center" && <CenterPanel events={shownEvents} loading={eventsLoading} onTool={openTool} onEvent={showDetail} onEvents={() => open("events")} />}
          {panel === "passport" && <PassportPanel lat={lat} lon={lon} place={placeName || coords} />}
          {panel === "document" && <DocumentPanel lat={lat} lon={lon} date={date} place={placeName || coords} weather={weather} events={shownEvents} />}
          {panel === "safety" && <SafetyPanel lat={lat} lon={lon} place={placeName || coords} country={countryCode} events={shownEvents} onEvent={showDetail} start={helpMap ? "nearby" : undefined} onMap={(found) => { setHelpMap(found); setPanel(null); }} />}
          {panel === "today" && <TodayPanel lat={lat} lon={lon} place={placeName || coords} country={countryCode} />}
          {panel === "compare" && <ComparePanel lat={lat} lon={lon} place={placeName || coords} />}
          {panel === "history" && <HistoryPanel lat={lat} lon={lon} place={placeName || coords} month={Number(date.slice(5, 7))} onYear={(y) => { setDate(withYear(date, y)); close(); }} />}
          {panel === "legend" && <LegendPanel layer={layer ?? "temp"} />}
          {panel === "station" && <StationPanel lat={lat} lon={lon} place={placeName || coords} events={shownEvents} onSelect={showDetail} onSave={() => open("journal")} onShare={sharePoint} />}
          {panel === "lab" && <LabPanel lat={lat} lon={lon} place={shortPlace} />}
          {panel === "journal" && <JournalPanel draft={draft} onOpen={(f) => { setDate(clampDate(f.date)); goTo(f.lat, f.lon, f.place); close(); }} onShare={shareFinding} />}
          {panel === "share" && shareData && <ShareSheet data={shareData} />}
          {panel === "news" && <NewsPanel country={country} />}
          {panel === "chronicle" && <ChroniclePanel date={date} />}
          {panel === "ocean" && <OceanPanel lat={lat} lon={lon} place={placeName || coords} />}
          {panel === "layers" && (
            <>
              <div className="ov-chips">
                <button className={basemap === "sat" ? "is-on" : ""} onClick={() => setBasemap("sat")}>{t("workspace.satellite")}</button>
                <button className={basemap === "osm" ? "is-on" : ""} onClick={() => setBasemap("osm")}>{t("workspace.map")}</button>
              </div>
              <h3>{t("y.colorLayer")}</h3>
              <div className="ov-chips">
                <button className={!layer ? "is-on" : ""} onClick={() => setLayer(null)}>—</button>
                {FIELDS.map((f) => (
                  <button key={f.id} className={layer === f.id ? "is-on" : ""} disabled={!layerAvailable(f.id, date)} onClick={() => setLayer(f.id)}>{f.icon} {t(`y.f_${f.id}`)}</button>
                ))}
              </div>
              <h3>{t("r.collections")}</h3>
              <div className="ov-chips">
                <button className={night ? "is-on" : ""} onClick={() => setNight((v) => !v)}>🌓 {t("r.night")}</button>
                <button className={auroraOn ? "is-on" : ""} disabled={!live} onClick={() => setAuroraOn((v) => !v)}>🌌 {t("r.aurora")}</button>
                <button className={plates ? "is-on" : ""} onClick={() => setPlates((v) => !v)}>🧭 {t("r.plates")}</button>
                {COLLECTIONS.map(([id, color]) => (
                  <button key={id} className={chosen.includes(id) ? "is-on" : ""} onClick={() => setChosen((old) => (old.includes(id) ? old.filter((x) => x !== id) : [...old, id]))}>
                    <i className="ov-swatch" style={{ background: color }} />{t(`r.${id}`)}
                  </button>
                ))}
              </div>
              <p className="ov-source">{t("r.auroraNote")} NOAA SWPC · PB2002, Nordpil (ODC-By) · Wikidata (CC0)</p>
              {toggle("events", t("app.eventsLayer"))}
              {toggle("quakes", t("app.quakesLayer"))}
              {toggle("labels", t("app.labelsLayer"))}
              {toggle("sat", t("app.satLayer"), date < "2000-03-01")}
              {toggle("ndvi", t("app.ndviLayer"), date < "2000-03-01")}
              {date < "2000-03-01" && <p className="ov-source">{t("app.noSatellite")}</p>}
              <p className="ov-source">{t("app.approxTemp")}</p>
            </>
          )}
          {(["summary", "monthly", "report", "audit", "error", "settings"] as string[]).includes(panel) && <ResearchPanel id={panel as ResearchPanelId} research={research} />}
          {WEATHER_PANELS.includes(panel) && <p className="ov-source"><a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Weather data by Open-Meteo.com</a> (CC BY 4.0){panel === "forecast" ? " · Generated using Copernicus Atmosphere Monitoring Service information 2026" : ""}</p>}
        </Modal>
      )}
    </div>
  );
}
