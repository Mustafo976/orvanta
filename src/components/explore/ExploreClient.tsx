"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { 
  Map as MapIcon, BarChart3, FileText, ScrollText, AlertTriangle, Settings,
  Layers, Leaf, Calendar, Search, LocateFixed, X, Download, Plus, Save, Trash2, LogIn, Share2, Copy, ExternalLink, Flame, Activity, Thermometer
} from "lucide-react";
import { BarChart, Bar, Cell, XAxis as BarXAxis, YAxis as BarYAxis, Tooltip as BarTooltip, ResponsiveContainer as BarResponsive } from "recharts";
import type { PhenomenonMarker } from "./MapView";
import { eventColor, quakeColor, quakeRadius } from "@/lib/phenomena";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, ReferenceLine } from "recharts";
import { createClient } from "@/lib/supabase/client";
import { useI18n } from "@/components/i18n/LocaleProvider";

const MapView = dynamic(() => import("./MapView"), { ssr: false, loading: () => <div className="w-full h-full bg-[#e8efe9]" /> });

type NdviPoint = { date: string; ndvi: number; raw: number; qaModland: number | null };
type NdviResult = {
  lat: number; lon: number; product: string; band: string; startDate: string; endDate: string;
  points: NdviPoint[];
  periodA: { label: string; mean: number | null; count: number };
  periodB: { label: string; mean: number | null; count: number };
  delta: number | null; source: string; sourceUrl: string;
};
type SavedObservation = { id: string; title: string; region_name: string; lat: number; lon: number; start_date: string; end_date: string; source: string; result_summary: Record<string, unknown>; created_at: string };
type SavedLocation = { id: string; name: string; lat: number; lon: number; notes: string | null; created_at: string };
type Project = { id: string; title: string; description: string | null; status: string; region_name: string | null; updated_at: string };

const PRESETS = [
  { name: "Tashkent region, Uzbekistan", lat: 41.2995, lon: 69.2401 },
  { name: "Aral Sea region, Uzbekistan", lat: 44.5, lon: 59.5 },
  { name: "Amazon (Rondônia), Brazil", lat: -9.5, lon: -63.0 },
  { name: "California Central Valley, USA", lat: 36.6, lon: -119.6 },
  { name: "Nile Delta, Egypt", lat: 30.8, lon: 31.0 },
];

type LayerDef = { id: string; name: string; url: (d: string) => string; attribution: string; opacity: number };
const LAYERS: LayerDef[] = [
  { id: "truecolor", name: "Yearly satellite image (True Color)", url: (d) => `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_Terra_CorrectedReflectance_TrueColor/default/${d}/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg`, attribution: "NASA GIBS / MODIS Terra", opacity: 0.95 },
  { id: "ndvi", name: "NDVI", url: (d) => `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_Terra_NDVI_8Day/default/${d}/GoogleMapsCompatible_Level9/{z}/{y}/{x}.png`, attribution: "NASA GIBS / MODIS Terra NDVI", opacity: 0.75 },
];
const TEMP_LAYER = { id: "temperature", name: "MERRA-2 2m air temperature", attribution: "NASA GIBS / MERRA-2 2m Air Temperature (monthly)", opacity: 0.65, maxNativeZoom: 6 };
const TEMP_URL = (d: string) => `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/MERRA2_2m_Air_Temperature_Assimilated_Monthly/default/${d}/GoogleMapsCompatible_Level6/{z}/{y}/{x}.png`;
const CURRENT_YEAR = new Date().getFullYear();
function todayRealISO() { return new Date().toISOString().slice(0, 10); }

function presetLabel(name: string, tr: (k:string, vars?: Record<string,string|number>)=>string) {
  const map: Record<string,string> = {
    "Tashkent region, Uzbekistan": tr("workspace.presetTashkent"),
    "Aral Sea region, Uzbekistan": tr("workspace.presetAral"),
    "Amazon (Rondônia), Brazil": tr("workspace.presetAmazon"),
    "California Central Valley, USA": tr("workspace.presetCalifornia"),
    "Nile Delta, Egypt": tr("workspace.presetNile"),
  };
  return map[name] || name;
}
function fmt(v: number | null) { if (v === null || Number.isNaN(v)) return "—"; return v.toFixed(3); }

type WindowId = "summary" | "monthly" | "report" | "audit" | "error" | "settings" | "events" | "phenomena";
type EonetEvent = { id:string; title:string; link:string; category:string; categoryId?:string; date:string|null; lat:number; lon:number; sourceUrl:string };
type QuakeEvent = { id:string; mag:number|null; place:string; time:string|null; lat:number; lon:number; depth:number|null; url:string; tsunami:boolean };
type TempRecord = { year:number; anomaly:number|null };

export default function ExploreClient({ userId, initialResult }: { userId: string | null; initialResult: NdviResult | null }) {
  const { t, formatDate } = useI18n();
  const tr = (key: string, vars?: Record<string, string | number>) => t(key, vars);
  const [lat, setLat] = useState(() => { if (typeof window==='undefined') return 41.2995; const v=parseFloat(new URLSearchParams(window.location.search).get('lat')||''); return Number.isFinite(v)?v:41.2995; });
  const [lon, setLon] = useState(() => { if (typeof window==='undefined') return 69.2401; const v=parseFloat(new URLSearchParams(window.location.search).get('lon')||''); return Number.isFinite(v)?v:69.2401; });
  const [startDate, setStartDate] = useState(() => { if (typeof window==='undefined') return "2023-01-01"; return new URLSearchParams(window.location.search).get('start') || "2023-01-01"; });
  const [endDate, setEndDate] = useState(() => { if (typeof window==='undefined') return "2023-12-31"; return new URLSearchParams(window.location.search).get('end') || "2023-12-31"; });
  const [imageryDate, setImageryDate] = useState(() => { if (typeof window==='undefined') return "2025-06-01"; return new URLSearchParams(window.location.search).get('imagery') || "2025-06-01"; });
  const [year, setYear] = useState("2025");
  const [basemap, setBasemap] = useState<"osm" | "sat">("sat");
  const [activeLayers, setActiveLayers] = useState<string[]>(["truecolor"]);
  const [opacity, setOpacity] = useState<Record<string, number>>({ truecolor:0.95, ndvi:0.75 });

  const [openWindows, setOpenWindows] = useState<WindowId[]>([]);
  const [activeMenu, setActiveMenu] = useState<WindowId>("summary");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<NdviResult | null>(initialResult);
  const [climateLoading, setClimateLoading] = useState(false);
  const [climateError, setClimateError] = useState<string | null>(null);
  const [climate, setClimate] = useState<{date:string;t2m:number|null;precip:number|null}[] | null>(null);

  const [searchQ, setSearchQ] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<Array<{name:string;lat:number;lon:number}>>([]);

  const [savedObservations, setSavedObservations] = useState<SavedObservation[]>([]);
  const [savedLocations, setSavedLocations] = useState<SavedLocation[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [workspaceMsg, setWorkspaceMsg] = useState<string | null>(null);
  const [newProjectTitle, setNewProjectTitle] = useState("");
  const [newNote, setNewNote] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [events, setEvents] = useState<EonetEvent[]>([]);
  const [eventsLoading, setEventsLoading] = useState(false);
  const [eventsError, setEventsError] = useState<string | null>(null);

  // Real phenomenon layers (NASA EONET, USGS ComCat, NASA GISTEMP, NASA GIBS MERRA-2)
  const [phenomenaYear, setPhenomenaYear] = useState(CURRENT_YEAR);
  const [minMag, setMinMag] = useState("5");
  const [quakes, setQuakes] = useState<QuakeEvent[]>([]);
  const [quakesYear, setQuakesYear] = useState<number | null>(null);
  const [quakesLoading, setQuakesLoading] = useState(false);
  const [quakesError, setQuakesError] = useState<string | null>(null);
  const [tempRecords, setTempRecords] = useState<TempRecord[]>([]);
  const [tempMeta, setTempMeta] = useState<{ source: string; sourceUrl: string; baseline: string } | null>(null);
  const [tempLoading, setTempLoading] = useState(false);
  const [tempError, setTempError] = useState<string | null>(null);
  const [showEventsLayer, setShowEventsLayer] = useState(true);
  const [showQuakesLayer, setShowQuakesLayer] = useState(true);
  const [showTempLayer, setShowTempLayer] = useState(false);
  const [showLegend, setShowLegend] = useState(false);
  const [showLayerCard, setShowLayerCard] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);
  useEffect(() => {
    if (window.innerWidth > 900) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- client-only responsive default, avoids SSR mismatch
      setShowLegend(true);
    }
  }, []);
  const [tempLayerDate, setTempLayerDate] = useState("2025-07-01");

  const overlays = useMemo(() => {
    const base = LAYERS.filter(l => activeLayers.includes(l.id)).map(l => ({ id:l.id, url:l.url(imageryDate), attribution:l.attribution, opacity: opacity[l.id] ?? l.opacity, maxNativeZoom: undefined as number | undefined }));
    if (showTempLayer) base.push({ id: TEMP_LAYER.id, url: TEMP_URL(tempLayerDate), attribution: TEMP_LAYER.attribution, opacity: TEMP_LAYER.opacity, maxNativeZoom: TEMP_LAYER.maxNativeZoom });
    return base;
  }, [activeLayers, imageryDate, opacity, showTempLayer, tempLayerDate]);
  const phenomenonMarkers = useMemo<PhenomenonMarker[]>(() => {
    const out: PhenomenonMarker[] = [];
    if (showEventsLayer) {
      for (const ev of events) out.push({
        id: `ev-${ev.id}`, lat: ev.lat, lon: ev.lon, label: ev.title,
        detail: ev.category, date: ev.date ? formatDate(ev.date, { year: "numeric", month: "short", day: "numeric" }) : undefined,
        url: ev.sourceUrl, color: eventColor(ev.categoryId, ev.category), radius: 7,
      });
    }
    if (showQuakesLayer) {
      for (const q of quakes) out.push({
        id: `q-${q.id}`, lat: q.lat, lon: q.lon,
        label: q.place || `M ${q.mag ?? "—"}`,
        detail: `M ${q.mag ?? "—"}${q.depth !== null ? ` · ${q.depth.toFixed(0)} km` : ""}`,
        date: q.time ? formatDate(q.time, { year: "numeric", month: "short", day: "numeric" }) : undefined,
        url: q.url, color: quakeColor(q.mag), radius: quakeRadius(q.mag),
      });
    }
    return out;
  }, [events, quakes, showEventsLayer, showQuakesLayer, formatDate]);
  const selectedAnomaly = useMemo(() => tempRecords.find(r => r.year === phenomenaYear)?.anomaly ?? null, [tempRecords, phenomenaYear]);
  const tempChartData = useMemo(() => tempRecords.filter(r => r.anomaly !== null).map(r => ({ year: r.year, anomaly: r.anomaly as number })), [tempRecords]);
  const markers = useMemo(() => savedLocations.map(l => ({ id:l.id, lat:l.lat, lon:l.lon, label:l.name, kind:t("workspace.saveLocation") })), [savedLocations, t]);
  const selectedLabel = useMemo(() => {
    const preset = PRESETS.find(p => Math.abs(p.lat-lat)<0.0001 && Math.abs(p.lon-lon)<0.0001);
    const trLocal = (k: string, vars?: Record<string, string | number>) => t(k, vars);
    return preset ? presetLabel(preset.name, trLocal) : `${trLocal('workspace.selectedPoint')} (${lat.toFixed(4)}, ${lon.toFixed(4)})`;
  }, [lat, lon, t]);
  const chartData = useMemo(() => (result?.points || []).map((p) => ({ ...p, ndvi: Number(p.ndvi.toFixed(4)) })), [result]);
  const climateSummary = useMemo(() => {
    if (!climate?.length) return null;
    const tvals = climate.map(p=>p.t2m).filter((v):v is number=>v!==null);
    const pvals = climate.map(p=>p.precip).filter((v):v is number=>v!==null);
    const avg = (a:number[])=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
    return { avgT: avg(tvals), avgP: avg(pvals), count: climate.length };
  }, [climate]);

  const loadWorkspace = useCallback(async () => {
    if (!userId) return;
    const supabase = createClient();
    const [obs, locs, projs] = await Promise.all([
      supabase.from("saved_observations").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(20),
      supabase.from("saved_locations").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(30),
      supabase.from("research_projects").select("*").eq("user_id", userId).order("updated_at", { ascending: false }).limit(20),
    ]);
    if (!obs.error && obs.data) setSavedObservations(obs.data as SavedObservation[]);
    if (!locs.error && locs.data) setSavedLocations(locs.data as SavedLocation[]);
    if (!projs.error && projs.data) setProjects(projs.data as Project[]);
  }, [userId]);

  useEffect(() => { if (!userId) return; void (async () => { await loadWorkspace(); })(); }, [userId, loadWorkspace]);

  const onMapClick = (la: number, lo: number) => { setLat(+la.toFixed(5)); setLon(+lo.toFixed(5)); };

  const runObservation = async () => {
    setLoading(true); setError(null);
    try {
      const params = new URLSearchParams({ lat: String(lat), lon: String(lon), startDate, endDate });
      const res = await fetch(`/api/ndvi?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || tr("workspace.requestFailed"));
      setResult(data);
      setOpenWindows(w => w.includes("summary") ? w : [...w, "summary"]);
      setActiveMenu("summary");
    } catch (e) { setError(e instanceof Error ? e.message : tr("workspace.observationFailed")); }
    finally { setLoading(false); }
  };

  const runClimate = async () => {
    setClimateLoading(true); setClimateError(null);
    try {
      const params = new URLSearchParams({ lat:String(lat), lon:String(lon), startDate, endDate });
      const res = await fetch(`/api/power?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || tr("workspace.requestFailed"));
      setClimate((data.points || []).slice(-120));
    } catch (e) { setClimateError(e instanceof Error ? e.message : tr("workspace.climateFailed")); }
    finally { setClimateLoading(false); }
  };

  const doSearch = async () => {
    if (!searchQ.trim()) return;
    setSearching(true); setWorkspaceMsg(null);
    try {
      const res = await fetch(`/api/geocode?q=${encodeURIComponent(searchQ.trim())}`);
      const data = await res.json();
      const arr = data.results || [];
      setSearchResults(arr);
      if (!arr.length) setWorkspaceMsg(tr('workspace.noResults'));
    } catch { setWorkspaceMsg(tr('workspace.searchFailed')); }
    finally { setSearching(false); }
  };

  const loadEvents = async (showPanel = true) => {
    setEventsLoading(true); setEventsError(null);
    try {
      const res = await fetch('/api/events?limit=12&days=120');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || tr('workspace.eventsFailed'));
      setEvents(data.events || []);
      if (showPanel) { setOpenWindows(w => w.includes('events') ? w : [...w, 'events']); setActiveMenu('events'); }
    } catch (e) {
      setEventsError(e instanceof Error && e.message ? e.message : tr('workspace.dataUnavailable'));
      if (showPanel) { setOpenWindows(w => w.includes('events') ? w : [...w, 'events']); setActiveMenu('events'); }
    } finally { setEventsLoading(false); }
  };

  const loadQuakes = async (y: number) => {
    setQuakesLoading(true); setQuakesError(null);
    try {
      const start = `${y}-01-01`;
      const end = y >= CURRENT_YEAR ? todayRealISO() : `${y}-12-31`;
      const params = new URLSearchParams({ start, end, minmag: minMag, limit: "150" });
      const res = await fetch(`/api/earthquakes?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || tr("workspace.dataUnavailable"));
      setQuakes(data.events || []);
      setQuakesYear(y);
      setPhenomenaYear(y);
      setShowQuakesLayer(true);
    } catch (e) {
      setQuakesError(e instanceof Error ? e.message : tr("workspace.dataUnavailable"));
      setQuakes([]);
    } finally { setQuakesLoading(false); }
  };

  const loadTemperature = async () => {
    setTempLoading(true); setTempError(null);
    try {
      const res = await fetch("/api/temperature");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || tr("workspace.dataUnavailable"));
      setTempRecords(data.records || []);
      setTempMeta({ source: data.source, sourceUrl: data.sourceUrl, baseline: data.baseline });
    } catch (e) {
      setTempError(e instanceof Error ? e.message : tr("workspace.dataUnavailable"));
    } finally { setTempLoading(false); }
  };

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      await Promise.resolve();
      if (cancelled) return;
      await Promise.all([loadEvents(false), loadQuakes(CURRENT_YEAR), loadTemperature()]);
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- initial real-data load
  }, []);

  const useMyLocation = () => {
    if (typeof window === "undefined" || !("geolocation" in navigator)) { setWorkspaceMsg(tr("workspace.geoUnsupported")); return; }
    if (!window.isSecureContext) { setWorkspaceMsg(tr("workspace.locationFailed")); return; }
    setWorkspaceMsg(tr("common.loading"));
    navigator.geolocation.getCurrentPosition(
      (pos) => { setLat(+pos.coords.latitude.toFixed(5)); setLon(+pos.coords.longitude.toFixed(5)); setWorkspaceMsg(tr("workspace.locationUpdated")); setSearchResults([]); },
      (err) => {
        const msg = err.code === 1 ? tr("workspace.locationDenied") : tr("workspace.locationFailed");
        setWorkspaceMsg(msg);
      },
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 300000 }
    );
  };

  const saveLocation = async () => {
    if (!userId) { setWorkspaceMsg(tr("workspace.signInToSaveLocations")); return; }
    const supabase = createClient();
    const { error } = await supabase.from("saved_locations").insert({ user_id: userId, name: selectedLabel, lat, lon, notes: null });
    setWorkspaceMsg(error ? error.message : tr("workspace.locationSaved"));
    if (!error) loadWorkspace();
  };

  const saveObservation = async () => {
    if (!userId) { setWorkspaceMsg(tr("workspace.signInToSaveObservations")); return; }
    if (!result) { setWorkspaceMsg(tr("workspace.runNdviFirst")); return; }
    const supabase = createClient();
    const { error } = await supabase.from("saved_observations").insert({
      user_id: userId, title: `NDVI observation ${lat.toFixed(4)}, ${lon.toFixed(4)}`,
      category_slug: "forest-change", region_name: selectedLabel, lat, lon,
      start_date: startDate, end_date: endDate, source: result.source,
      parameters: { product: result.product, band: result.band, imageryDate, activeLayers },
      result_summary: { periodA: result.periodA, periodB: result.periodB, delta: result.delta, pointCount: result.points.length },
    });
    setWorkspaceMsg(error ? error.message : tr("workspace.observationSaved"));
    if (!error) loadWorkspace();
  };

  const createProject = async () => {
    if (!userId) { setWorkspaceMsg(tr("workspace.signInToCreateProject")); return; }
    if (!newProjectTitle.trim()) return;
    const supabase = createClient();
    const { error } = await supabase.from("research_projects").insert({ user_id: userId, title: newProjectTitle.trim(), region_name: selectedLabel, lat, lon, status: "active" });
    if (error) setWorkspaceMsg(error.message); else { setNewProjectTitle(""); setWorkspaceMsg(tr("workspace.projectCreated")); loadWorkspace(); }
  };
  const addNote = async () => {
    if (!userId) { setWorkspaceMsg(tr("workspace.signInToSaveNotes")); return; }
    if (!newNote.trim()) return;
    const supabase = createClient();
    const { error } = await supabase.from("project_notes").insert({ user_id: userId, project_id: selectedProjectId || null, body: newNote.trim(), title: `Note ${lat.toFixed(3)}, ${lon.toFixed(3)}` });
    if (error) setWorkspaceMsg(error.message); else { setNewNote(""); setWorkspaceMsg(tr("workspace.noteSaved")); loadWorkspace(); }
  };
  const deleteProject = async (id: string) => { if (!userId) return; const supabase = createClient(); await supabase.from("research_projects").delete().eq("id", id).eq("user_id", userId); loadWorkspace(); };

  const toggleWindow = (id: WindowId) => {
    setActiveMenu(id);
    if (typeof window !== 'undefined' && window.innerWidth < 900) setShowSidebar(false);
    setOpenWindows(prev => {
      if (prev.includes(id)) return prev.filter(x=>x!==id);
      const isSmall = typeof window !== 'undefined' && window.innerWidth < 900;
      return isSmall ? [id] : [...prev, id];
    });
  };

  const shareUrl = typeof window !== 'undefined'
    ? `${window.location.origin}/?lat=${lat.toFixed(5)}&lon=${lon.toFixed(5)}&start=${startDate}&end=${endDate}&imagery=${imageryDate}`
    : 'https://orvanta-blush.vercel.app/';
  const shareText = tr('workspace.shareText', { place: selectedLabel, lat: lat.toFixed(4), lon: lon.toFixed(4), start: startDate, end: endDate });
  const copyLink = async () => { try { await navigator.clipboard.writeText(shareUrl); setWorkspaceMsg(tr('workspace.linkCopied')); } catch { setWorkspaceMsg(tr('workspace.linkCopyFailed')); } };

  const menu = [
    { id: "summary" as WindowId, label: tr("workspace.summary"), icon: BarChart3 },
    { id: "monthly" as WindowId, label: tr("workspace.monthlyForestChange"), icon: Calendar },
    { id: "events" as WindowId, label: tr("workspace.realEvents"), icon: Flame },
    { id: "phenomena" as WindowId, label: tr("workspace.phenomena"), icon: Activity },
    { id: "report" as WindowId, label: tr("workspace.monthlyReport"), icon: FileText },
    { id: "audit" as WindowId, label: tr("workspace.auditLog"), icon: ScrollText },
    { id: "error" as WindowId, label: tr("workspace.errorReport"), icon: AlertTriangle },
    { id: "settings" as WindowId, label: tr("workspace.settings"), icon: Settings },
  ];

  return (
    <div className="workspace-root" style={{background:'#f4f7f5', color:'#1f2d3d', overflow:'hidden', fontFamily:'Inter, ui-sans-serif, system-ui, sans-serif'}}>
      <div className="workspace-grid">
        {/* LEFT SIDEBAR */}
        <aside className={`workspace-sidebar ${showSidebar ? 'is-open' : ''}`} style={{background:'#fbfdfb', borderRight:'1px solid #dbe5df', display:'flex', flexDirection:'column', minHeight:0, overflow:'auto'}}>
          <div className="workspace-sidebar-brand" style={{padding:'14px 14px 10px', borderBottom:'1px solid #e3ece7'}}>
            <div style={{display:'flex', alignItems:'center', gap:10}}>
              <div style={{width:30,height:30,borderRadius:9, background:'#e8f3ec', display:'flex',alignItems:'center',justifyContent:'center', color:'#2f7a57'}}><Leaf size={16}/></div>
              <div>
                <div style={{fontSize:13, fontWeight:700, color:'#1f3a2e', lineHeight:1.2}}>{tr('workspace.brandLine1')}</div>
                <div style={{fontSize:11, color:'#5f7268', lineHeight:1.2}}>{tr('workspace.brandLine2')}</div>
              </div>
            </div>
          </div>

          <div style={{padding:'10px 10px 6px'}}>
            <p style={{fontSize:10, fontWeight:700, letterSpacing:'0.12em', color:'#7a8a82', padding:'8px 10px', textTransform:'uppercase'}}>{tr("workspace.menu")}</p>
            {menu.map(item => {
              const Icon = item.icon;
              const active = activeMenu === item.id;
              const opened = openWindows.includes(item.id);
              return (
                <button key={item.id} onClick={()=>toggleWindow(item.id)}
                  style={{width:'100%', display:'flex', alignItems:'center', gap:10, padding:'10px 10px', border:'none', background: active ? '#eaf4ee' : 'transparent', color: active ? '#1f6a45' : '#41524a', borderRadius:10, cursor:'pointer', marginBottom:2, textAlign:'left'}}>
                  <Icon size={16} />
                  <span style={{fontSize:13, fontWeight: active?600:500, flex:1}}>{item.label}</span>
                  {opened && <span style={{width:6,height:6,borderRadius:99, background:'#2f7a57'}} />}
                </button>
              );
            })}
          </div>

          <div style={{marginTop:'auto', padding:12, borderTop:'1px solid #e3ece7'}}>
            <div style={{background:'#f3f8f5', border:'1px solid #dbe8e1', borderRadius:12, padding:12}}>
              <p style={{fontSize:10, fontWeight:700, letterSpacing:'0.1em', color:'#6f8379', textTransform:'uppercase', marginBottom:8}}>{tr("workspace.mapLayers")}</p>
              {LAYERS.map(l => {
                const on = activeLayers.includes(l.id);
                return (
                  <label key={l.id} style={{display:'flex', gap:8, alignItems:'flex-start', fontSize:12, color:'#344a40', marginBottom:8, cursor:'pointer'}}>
                    <input type="checkbox" checked={on} onChange={()=>setActiveLayers(prev=> on ? prev.filter(x=>x!==l.id) : [...prev,l.id])} />
                    <span>{l.id === 'truecolor' ? tr('workspace.layerTrueColor') : tr('workspace.layerNdvi')}</span>
                  </label>
                );
              })}
              <div style={{marginTop:8}}>
                <label style={{display:'block', fontSize:10, color:'#6f8379', marginBottom:4, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.06em'}}>{tr("workspace.yearImageryDate")}</label>
                <div style={{display:'flex', gap:6}}>
                  <select value={year} onChange={e=>{ const y=e.target.value; setYear(y); setImageryDate(`${y}-06-01`); }} style={{flex:1, padding:'8px 8px', border:'1px solid #cfddd5', borderRadius:8, fontSize:12, background:'#fff', color:'#243b53'}}>
                    {['2026','2025','2024','2023','2022','2021','2020','2019','2018','2015','2010','2005','2000'].map(y=><option key={y} value={y}>{y}</option>)}
                  </select>
                  <input type="date" value={imageryDate} max={todayRealISO()} onChange={e=>setImageryDate(e.target.value)} style={{flex:1, minWidth:0, padding:'8px 6px', border:'1px solid #cfddd5', borderRadius:8, fontSize:11, background:'#fff', color:'#243b53'}} />
                </div>
              </div>
              <div style={{marginTop:10}}>
                <label style={{display:'block', fontSize:10, color:'#6f8379', marginBottom:4, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.06em'}}>{tr("workspace.basemap")}</label>
                <div style={{display:'flex', gap:6}}>
                  <button onClick={()=>setBasemap('sat')} style={{flex:1,padding:'7px',fontSize:11,borderRadius:8,border:'1px solid '+(basemap==='sat'?'#7fb59a':'#cfddd5'), background:basemap==='sat'?'#e8f3ec':'#fff', color:'#2f5f49', cursor:'pointer'}} >{tr('workspace.satellite')}</button>
                  <button onClick={()=>setBasemap('osm')} style={{flex:1,padding:'7px',fontSize:11,borderRadius:8,border:'1px solid '+(basemap==='osm'?'#7fb59a':'#cfddd5'), background:basemap==='osm'?'#e8f3ec':'#fff', color:'#2f5f49', cursor:'pointer'}} >{tr('workspace.map')}</button>
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* MAIN WORK AREA */}
        {showSidebar && <button className="workspace-sidebar-backdrop" aria-label={tr('common.close')} onClick={()=>setShowSidebar(false)} style={{display:'none'}} />}
        <main style={{minWidth:0, minHeight:0, display:'flex', flexDirection:'column', background:'#eef3f0'}}>
          {/* top toolbar */}
          <div className="workspace-toolbar" style={{padding:'8px 10px', background:'#ffffff', borderBottom:'1px solid #dbe5df', display:'flex', gap:8, alignItems:'center', flexWrap:'wrap', position:'relative', zIndex:20}}>
            <button className="workspace-mobile-only" onClick={()=>setShowSidebar(v=>!v)} style={{alignItems:'center', gap:6, padding:'8px 10px', borderRadius:8, border:'1px solid #d7e5dd', background:showSidebar?'#eaf4ee':'#fff', color:'#355246', fontSize:12, fontWeight:600, cursor:'pointer'}}>
              <Layers size={14}/> {tr('workspace.menu')}
            </button>
            <div style={{position:'relative', minWidth:0, flex:'1 1 180px', maxWidth:520}}>
              <div style={{display:'flex', alignItems:'center', gap:8, background:'#f6faf8', border:'1px solid #d7e5dd', borderRadius:10, padding:'7px 10px'}}>
                <Search size={14} color="#6b7f75" />
                <input value={searchQ} onChange={e=>setSearchQ(e.target.value)} onKeyDown={e=>{if(e.key==='Enter') doSearch();}} placeholder={tr("workspace.searchPlaceholder")} style={{border:'none', outline:'none', background:'transparent', fontSize:12, color:'#243b53', width:'100%', minWidth:0}} />
                <button onClick={doSearch} style={{border:'none', background:'transparent', color:'#2f7a57', fontSize:12, fontWeight:700, cursor:'pointer', flexShrink:0}}>{searching?'…':tr('workspace.go')}</button>
              </div>
              {searchResults.length>0 && (
                <div style={{position:'absolute', top:'calc(100% + 6px)', left:0, right:0, background:'#fff', border:'1px solid #dbe5df', borderRadius:10, boxShadow:'0 10px 24px rgba(20,40,30,0.12)', zIndex:1200, maxHeight:240, overflow:'auto'}}>
                  {searchResults.map((r,i)=>(
                    <button key={i} onClick={()=>{ setLat(r.lat); setLon(r.lon); setSearchResults([]); setSearchQ(r.name); setWorkspaceMsg(null); }} style={{display:'block', width:'100%', textAlign:'left', padding:'9px 10px', border:'none', borderBottom:'1px solid #eef3f0', background:'#fff', color:'#244235', fontSize:12, cursor:'pointer'}}>{r.name}</button>
                  ))}
                </div>
              )}
            </div>
            <div className="workspace-toolbar-actions" style={{display:'flex', gap:6, alignItems:'center', flexWrap:'wrap'}}>
              <span className="workspace-coords" style={{fontSize:11, color:'#5f7268', background:'#f6faf8', border:'1px solid #d7e5dd', borderRadius:8, padding:'7px 8px', whiteSpace:'nowrap'}}>{lat.toFixed(3)}, {lon.toFixed(3)}</span>
              <button onClick={useMyLocation} style={{display:'inline-flex',alignItems:'center',gap:5,padding:'7px 9px',borderRadius:8,border:'1px solid #d7e5dd',background:'#fff',color:'#355246',fontSize:11,cursor:'pointer',whiteSpace:'nowrap'}}><LocateFixed size={13}/> <span className="workspace-btn-label">{tr("workspace.myLocation")}</span></button>
              <button onClick={runObservation} disabled={loading} style={{display:'inline-flex',alignItems:'center',gap:5,padding:'7px 10px',borderRadius:8,border:'1px solid #2f7a57',background:'#2f7a57',color:'#fff',fontSize:11,fontWeight:700,cursor:'pointer', opacity:loading?0.7:1,whiteSpace:'nowrap'}}>{loading?tr('common.loading'):tr('workspace.runNdvi')}</button>
              <button onClick={()=>loadEvents(true)} disabled={eventsLoading} style={{display:'inline-flex',alignItems:'center',gap:5,padding:'7px 9px',borderRadius:8,border:'1px solid #d7e5dd',background:'#fff',color:'#355246',fontSize:11,cursor:'pointer',whiteSpace:'nowrap'}}><Flame size={13}/> <span className="workspace-btn-label">{eventsLoading ? tr('common.loading') : tr('workspace.findEvents')}</span></button>
              <button onClick={saveObservation} style={{display:'inline-flex',alignItems:'center',gap:5,padding:'7px 9px',borderRadius:8,border:'1px solid #d7e5dd',background:'#fff',color:'#355246',fontSize:11,cursor:'pointer',whiteSpace:'nowrap'}}><Save size={13}/> <span className="workspace-btn-label">{tr("workspace.save")}</span></button>
            </div>
          </div>


          <div className="workspace-map-shell" style={{flex:1, minHeight:0, position:'relative', padding:10}}>
            {/* MAP WINDOW */}
            <div className="workspace-map-frame" style={{position:'absolute', inset:10, background:'#fff', border:'1px solid #d3e1da', borderRadius:12, overflow:'hidden', boxShadow:'0 1px 2px rgba(0,0,0,0.04)'}}>
              <div style={{height:38, borderBottom:'1px solid #dbe5df', display:'flex', alignItems:'center', justifyContent:'space-between', padding:'0 10px', background:'#fbfdfc'}}>
                <div style={{display:'flex', alignItems:'center', gap:6, minWidth:0, flex:1}}>
                  <MapIcon size={14} color="#2f7a57" />
                  <span style={{fontSize:12, fontWeight:700, color:'#244235', whiteSpace:'nowrap'}}>{tr("workspace.mapView")}</span>
                  <span style={{fontSize:10, color:'#6f8379', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap'}}>· {selectedLabel}</span>
                </div>
                <div className="workspace-hide-mobile" style={{alignItems:'center', gap:8, display:'flex'}}>
                  <span style={{fontSize:10, color:'#6f8379', whiteSpace:'nowrap'}}>{tr('workspace.dataProviders')}</span>
                </div>
              </div>
              <div style={{position:'absolute', top:38, left:0, right:0, bottom:0}}>
                <MapView lat={lat} lon={lon} onMapClick={onMapClick} overlays={overlays} basemap={basemap} markers={markers} phenomena={phenomenonMarkers} sourceLabel={tr("common.source")} />
              </div>

              {/* floating map layers card (like reference) */}
              {showLayerCard ? (
              <div className="workspace-maplayers" style={{position:'absolute', top:56, right:10, width:'min(240px, calc(100vw - 20px))', background:'rgba(255,255,255,0.96)', border:'1px solid #d3e1da', borderRadius:12, boxShadow:'0 8px 24px rgba(20,40,30,0.08)', zIndex:500}}>
                <div style={{padding:'10px 12px', borderBottom:'1px solid #e6eeea', fontSize:12, fontWeight:700, color:'#244235', display:'flex', alignItems:'center', justifyContent:'space-between', gap:8}}><span style={{display:'flex',alignItems:'center',gap:8}}><Layers size={14} color="#2f7a57"/> {tr('workspace.mapLayers')}</span><button onClick={()=>setShowLayerCard(false)} style={{border:'none',background:'transparent',color:'#6f8379',cursor:'pointer',padding:2}} aria-label={tr('common.close')}><X size={14}/></button></div>
                <div style={{padding:10}}>
                  {LAYERS.map(l => {
                    const on = activeLayers.includes(l.id);
                    return (
                      <div key={l.id} style={{marginBottom:8}}>
                        <label style={{display:'flex', gap:8, alignItems:'center', fontSize:12, color:'#344a40', cursor:'pointer'}}>
                          <input type="checkbox" checked={on} onChange={()=>setActiveLayers(prev=> on ? prev.filter(x=>x!==l.id) : [...prev,l.id])} />
                          <span>{l.id === 'ndvi' ? tr('workspace.layerNdvi') : tr('workspace.layerTrueColor')}</span>
                        </label>
                        {on && <input type="range" min={10} max={100} value={Math.round((opacity[l.id]??l.opacity)*100)} onChange={e=>setOpacity(o=>({...o,[l.id]:Number(e.target.value)/100}))} style={{width:'100%', marginTop:6}} />}
                      </div>
                    );
                  })}
                  <label style={{display:'flex', gap:8, alignItems:'center', fontSize:12, color:'#344a40', cursor:'pointer', marginTop:8, borderTop:'1px solid #e6eeea', paddingTop:8}}>
                    <input type="checkbox" checked={showTempLayer} onChange={e=>setShowTempLayer(e.target.checked)} />
                    <span><Thermometer size={12} style={{verticalAlign:-2, color:'#d94f2a'}}/> {tr('workspace.showTempLayer')}</span>
                  </label>
                  {showTempLayer && <div style={{fontSize:10, color:'#7a6a57', marginTop:4, lineHeight:1.5}}>{tr('workspace.tempLayerDisclaimer')}</div>}
                  {showTempLayer && (
                    <input type="month" min="1980-01" max="2025-12" value={tempLayerDate.slice(0,7)} onChange={e=>setTempLayerDate(`${e.target.value}-01`)} style={{...inputStyle, marginTop:6, padding:'6px 8px', fontSize:11}} />
                  )}
                  <div style={{fontSize:10, color:'#6f8379', marginTop:6}}>{tr("workspace.date")}: {imageryDate}</div>
                </div>
              </div>
              ) : (
                <button onClick={()=>setShowLayerCard(true)} className="workspace-panel" style={{position:'absolute', top:56, right:10, zIndex:500, background:'rgba(255,255,255,0.96)', border:'1px solid #d3e1da', borderRadius:10, padding:'8px 10px', fontSize:11, color:'#355246', cursor:'pointer', display:'inline-flex', alignItems:'center', gap:6}}><Layers size={14} color="#2f7a57"/>{tr('workspace.mapLayers')}</button>
              )}

              {/* phenomenon color legend */}
              {showLegend && <div className="workspace-panel workspace-legend" style={{position:'absolute', right:10, bottom:10, width:'min(210px, calc(100vw - 20px))', background:'rgba(255,255,255,0.96)', border:'1px solid #d3e1da', borderRadius:10, padding:'8px 10px', zIndex:500, boxShadow:'0 8px 24px rgba(20,40,30,0.08)', maxHeight:'38vh', overflow:'auto'}}>
                <div style={{fontSize:10, fontWeight:700, letterSpacing:'0.08em', textTransform:'uppercase', color:'#6f8379', marginBottom:8}}>{tr('workspace.legendTitle')}</div>
                <div style={{display:'grid', gap:5, fontSize:11, color:'#344a40'}}>
                  <LegendRow color="#d94f2a" label={tr('workspace.legendWarm')} />
                  <LegendRow color="#2c8fd6" label={tr('workspace.legendCold')} />
                  <LegendRow color="#7d55c4" label={tr('workspace.legendStorm')} />
                  <LegendRow color="#1d6fb8" label={tr('workspace.legendFlood')} />
                  <div style={{height:1, background:'#e6eeea', margin:'3px 0'}} />
                  <LegendRow color="#d8a657" label={tr('workspace.legendQuakeLow')} />
                  <LegendRow color="#e07b26" label={tr('workspace.legendQuakeMid')} />
                  <LegendRow color="#d94f2a" label={tr('workspace.legendQuakeHigh')} />
                  <LegendRow color="#9b1c1c" label={tr('workspace.legendQuakeExtreme')} />
                </div>
                {showTempLayer && <div style={{marginTop:8, fontSize:10, color:'#6f8379', lineHeight:1.5}}>MERRA-2 · {tempLayerDate.slice(0,7)}<br/>{tr('workspace.tempLayerDisclaimer')}</div>}
                <button onClick={()=>setShowLegend(false)} style={{marginTop:8, fontSize:10, color:'#6f8379', background:'none', border:'none', padding:0, cursor:'pointer', textDecoration:'underline'}}>{tr('common.hide')}</button>
              </div>}
              {!showLegend && <button onClick={()=>setShowLegend(true)} className="workspace-panel workspace-legend-toggle" style={{position:'absolute', right:10, bottom:10, zIndex:500, background:'rgba(255,255,255,0.96)', border:'1px solid #d3e1da', borderRadius:10, padding:'7px 9px', fontSize:10, color:'#355246', cursor:'pointer'}}>{tr('workspace.legendTitle')}</button>}

              {/* selected point card */}
              <div className={`workspace-selected-point ${openWindows.length>0 ? 'has-window' : ''}`} style={{position:'absolute', left:10, bottom:10, background:'rgba(255,255,255,0.96)', border:'1px solid #d3e1da', borderRadius:10, padding:'8px 10px', zIndex:500, maxWidth:'min(260px, calc(100vw - 20px))', boxShadow:'0 8px 24px rgba(20,40,30,0.08)'}}>
                <div style={{fontSize:9, fontWeight:700, letterSpacing:'0.08em', color:'#6f8379', textTransform:'uppercase', marginBottom:2}}>{tr("workspace.selectedPoint")}</div>
                <div style={{fontSize:11, color:'#243b53', fontWeight:600, lineHeight:1.35}}>{selectedLabel}</div>
                <div style={{fontSize:10, color:'#2f7a57', marginTop:2, fontFamily:'ui-monospace, SFMono-Regular, monospace'}}>{lat.toFixed(5)}, {lon.toFixed(5)}</div>
              </div>
            </div>

            {/* FLOATING WINDOWS */}
            {openWindows.includes('summary') && (
              <Window title={tr("workspace.summary")} onClose={()=>toggleWindow('summary')} closeLabel={tr('workspace.close')} style={{top:12,left:12,width:'min(420px, calc(100vw - 24px))',maxWidth:'calc(100vw - 24px)'}}>
                <div style={{display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:8, marginBottom:12}}>
                  <Metric label={tr("workspace.ndviA")} value={result?fmt(result.periodA.mean):'—'} />
                  <Metric label={tr("workspace.ndviB")} value={result?fmt(result.periodB.mean):'—'} />
                  <Metric label={tr("workspace.delta")} value={result?.delta==null?'—':`${result.delta>0?'+':''}${result.delta.toFixed(3)}`} tone={result?.delta!=null && result.delta < -0.01 ? '#c0392b' : result?.delta!=null && result.delta>0.01 ? '#1f7a45' : '#243b53'} />
                </div>
                <div style={{fontSize:12, color:'#556b61', lineHeight:1.6, marginBottom:10}}>
                  {result ? tr('workspace.resultIntro', { start: result.startDate, end: result.endDate, count: result.points.length, source: result.source }) : tr('workspace.resultEmpty')}
                </div>
                {result && (
                  <div style={{height:160, border:'1px solid #e3ece7', borderRadius:10, padding:8, background:'#fbfdfc'}}>
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e6eeea" />
                        <XAxis dataKey="date" tick={{ fontSize: 9, fill: "#6f8379" }} tickFormatter={(v) => String(v).slice(0, 7)} interval="preserveStartEnd" />
                        <YAxis domain={[-0.2, 1]} tick={{ fontSize: 9, fill: "#6f8379" }} />
                        <Tooltip contentStyle={{ fontSize: 11, border: "1px solid #d7e5dd", borderRadius: 8, background: "#fff" }} />
                        <ReferenceLine y={0} stroke="#cfdad5" />
                        <Line type="monotone" dataKey="ndvi" stroke="#2f7a57" dot={false} strokeWidth={2} name="NDVI" />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                )}
                {error && <div style={{marginTop:10, fontSize:12, color:'#a33', background:'#fff5f5', border:'1px solid #f2d6d6', padding:8, borderRadius:8}}>{error}</div>}
              </Window>
            )}

            {openWindows.includes('monthly') && (
              <Window title={tr("workspace.monthlyForestChange")} onClose={()=>toggleWindow('monthly')} closeLabel={tr('workspace.close')} style={{top:12,right:12,width:'min(380px, calc(100vw - 24px))',maxWidth:'calc(100vw - 24px)'}}>
                <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:8, marginBottom:10}}>
                  <Field label={tr("workspace.startDate")}><input type="date" value={startDate} onChange={e=>setStartDate(e.target.value)} style={inputStyle}/></Field>
                  <Field label={tr("workspace.endDate")}><input type="date" value={endDate} onChange={e=>setEndDate(e.target.value)} style={inputStyle}/></Field>
                </div>
                <Field label={tr("workspace.presetLocation")}>
                  <select value={PRESETS.find((p) => p.lat === lat && p.lon === lon)?.name || "custom"} onChange={(e) => { const p = PRESETS.find((x) => x.name === e.target.value); if (p) { setLat(p.lat); setLon(p.lon); } }} style={inputStyle}>
                    <option value="custom">{tr("workspace.customMapClick")}</option>
                    {PRESETS.map((p) => <option key={p.name} value={p.name}>{presetLabel(p.name, tr)}</option>)}
                  </select>
                </Field>
                <div style={{display:'flex', gap:8, marginTop:10}}>
                  <button onClick={runObservation} disabled={loading} style={primaryBtn}>{loading?tr('common.loading'):tr('workspace.runNdvi')}</button>
                  <button onClick={runClimate} disabled={climateLoading} style={secondaryBtn}>{climateLoading?t('common.loading'):t('workspace.loadClimate')}</button>
                </div>
                <p style={{fontSize:11, color:'#6f8379', marginTop:10, lineHeight:1.5}}>{tr("workspace.ndviDisclaimer")}</p>
                {climateError && <div style={{marginTop:8,fontSize:11,color:'#a33'}}>{climateError}</div>}
                {climateSummary && <div style={{marginTop:10, fontSize:12, color:'#355246', background:'#f6faf8', border:'1px solid #dbe8e1', borderRadius:8, padding:8}}>{tr('workspace.climateSummary', { avgT: climateSummary.avgT?.toFixed(1) ?? '—', avgP: climateSummary.avgP?.toFixed(2) ?? '—', days: climateSummary.count })}</div>}
              </Window>
            )}

            {openWindows.includes('report') && (
              <Window title={tr("workspace.monthlyReport")} onClose={()=>toggleWindow('report')} style={{bottom:12,left:12,width:'min(420px, calc(100vw - 24px))',maxWidth:'calc(100vw - 24px)'}} closeLabel={tr('workspace.close')}>
                <div style={{fontSize:12, color:'#556b61', lineHeight:1.6}}>
                  <p style={{marginBottom:8}}><b>{tr('workspace.location')}:</b> {selectedLabel}</p>
                  <p style={{marginBottom:8}}><b>{tr('workspace.coordinates')}:</b> {lat.toFixed(5)}, {lon.toFixed(5)}</p>
                  <p style={{marginBottom:8}}><b>{tr('workspace.period')}:</b> {startDate} — {endDate}</p>
                  <p style={{marginBottom:8}}><b>{tr("workspace.ndviMeanAB")}:</b> {result?fmt(result.periodA.mean):'—'} / {result?fmt(result.periodB.mean):'—'}</p>
                  <p style={{marginBottom:8}}><b>{tr('workspace.deltaBA')}:</b> {result?.delta==null?'—':result.delta.toFixed(4)}</p>
                  <p style={{marginBottom:8}}><b>{tr("workspace.dataSource")}:</b> {result?.source || 'NASA GIBS / ORNL DAAC MODIS NDVI / NASA POWER'}</p>
                  <p style={{marginBottom:0}}><b>{tr('workspace.limitation')}:</b> {tr('workspace.limitationText')}</p>
                </div>
                <div style={{display:'flex', gap:8, marginTop:12, flexWrap:'wrap'}}>
                  <button onClick={saveObservation} style={secondaryBtn}><Save size={13}/> {tr('workspace.saveObservation')}</button>
                  <button onClick={()=>window.print()} style={secondaryBtn}><Download size={13}/> {tr("workspace.printPdf")}</button>
                  <button onClick={copyLink} style={secondaryBtn}><Copy size={13}/> {tr("workspace.copyLink")}</button>
                  <a href={`https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`} target="_blank" rel="noreferrer" style={{...secondaryBtn, textDecoration:'none'}}><Share2 size={13}/> {tr('workspace.telegram')}</a>
                  <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`} target="_blank" rel="noreferrer" style={{...secondaryBtn, textDecoration:'none'}}><ExternalLink size={13}/> {tr('workspace.linkedin')}</a>
                  <button onClick={copyLink} style={secondaryBtn}><Share2 size={13}/> {tr('workspace.copyForInstagram')}</button>
                </div>
                <p style={{fontSize:11, color:'#6f8379', marginTop:8}}>{tr('workspace.shareNote')}</p>
                {!userId && <p style={{fontSize:11, color:'#8a6a3a', marginTop:8}}>{tr("workspace.signInToSaveReports")}</p>}
              </Window>
            )}

            {openWindows.includes('audit') && (
              <Window title={tr("workspace.auditLog")} onClose={()=>toggleWindow('audit')} style={{bottom:12,right:12,width:'min(420px, calc(100vw - 24px))',maxWidth:'calc(100vw - 24px)'}} closeLabel={tr('workspace.close')}>
                {!userId ? (
                  <div style={{fontSize:12, color:'#556b61'}}>{tr('workspace.signInToViewAudit')} <Link href="/auth/sign-in?next=/" style={{color:'#2f7a57', fontWeight:600}}>{tr('common.signIn')}</Link></div>
                ) : (
                  <div style={{maxHeight:260, overflow:'auto'}}>
                    <div style={{fontSize:11, fontWeight:700, color:'#6f8379', marginBottom:6}}>{tr('workspace.savedObservationsCount', { count: savedObservations.length })}</div>
                    {savedObservations.length===0 && <div style={{fontSize:12,color:'#7a8a82', marginBottom:8}}>{tr('workspace.noSavedObservations')}</div>}
                    {savedObservations.map(o=>(
                      <div key={o.id} style={{padding:'8px 0', borderBottom:'1px solid #edf2ef', fontSize:12}}>
                        <div style={{color:'#243b53', fontWeight:600}}>{o.title}</div>
                        <div style={{color:'#6f8379', fontSize:11}}>{o.start_date} → {o.end_date}</div>
                      </div>
                    ))}
                    <div style={{fontSize:11, fontWeight:700, color:'#6f8379', margin:'10px 0 6px'}}>{tr('workspace.projectsCount', { count: projects.length })}</div>
                    {projects.map(p=>(
                      <div key={p.id} style={{display:'flex', gap:8, alignItems:'center', padding:'6px 0', borderBottom:'1px solid #edf2ef'}}>
                        <div style={{flex:1, minWidth:0}}><div style={{fontSize:12,color:'#243b53'}}>{p.title}</div><div style={{fontSize:10,color:'#6f8379'}}>{p.status}</div></div>
                        <button onClick={()=>deleteProject(p.id)} style={{border:'none',background:'transparent',color:'#a55',cursor:'pointer'}}><Trash2 size={13}/></button>
                      </div>
                    ))}
                  </div>
                )}
              </Window>
            )}

            {openWindows.includes('phenomena') && (
              <Window title={tr("workspace.phenomenaTitle")} onClose={()=>toggleWindow('phenomena')} style={{top:12,left:12,width:'min(460px, calc(100vw - 24px))',maxWidth:'calc(100vw - 24px)',maxHeight:'calc(100% - 24px)',overflow:'auto'}} closeLabel={tr('workspace.close')}>
                <div style={{fontSize:12, color:'#556b61', lineHeight:1.6}}>
                  <p style={{marginTop:0, marginBottom:10}}>{tr('workspace.phenomenaIntro')}</p>

                  {/* 1850–2026 timeline */}
                  <div style={{background:'#f6faf8', border:'1px solid #dbe8e1', borderRadius:10, padding:10, marginBottom:10}}>
                    <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', gap:8, marginBottom:6}}>
                      <span style={{fontSize:10, fontWeight:700, letterSpacing:'0.08em', textTransform:'uppercase', color:'#6f8379'}}>{tr('workspace.timelineYear')}</span>
                      <strong style={{fontSize:16, color:'#8E6417', fontFamily:'ui-monospace, monospace'}}>{phenomenaYear}</strong>
                    </div>
                    <input type="range" min={1850} max={CURRENT_YEAR} value={phenomenaYear} onChange={e=>{ const y=Number(e.target.value); setPhenomenaYear(y); if (y>=1980 && y<=2025) setTempLayerDate(`${y}-07-01`); }} style={{width:'100%'}} aria-label={tr('workspace.timelineYear')} />
                    <div style={{display:'flex', justifyContent:'space-between', fontSize:10, color:'#7a8a82'}}><span>1850</span><span>{CURRENT_YEAR}</span></div>
                    <div style={{display:'flex', gap:8, flexWrap:'wrap', alignItems:'center', marginTop:8}}>
                      <label style={{fontSize:11, color:'#556b61'}}>{tr('workspace.minMagnitude')}
                        <select value={minMag} onChange={e=>setMinMag(e.target.value)} style={{...inputStyle, width:70, display:'inline-block', marginLeft:6, padding:'5px 6px'}}>
                          {['0','3','4','5','6','7'].map(v=><option key={v} value={v}>{v}</option>)}
                        </select>
                      </label>
                      <button onClick={()=>loadQuakes(phenomenaYear)} disabled={quakesLoading} style={primaryBtn}>{quakesLoading?tr('common.loading'):tr('workspace.loadYear')}</button>
                      <button onClick={()=>loadEvents(true)} disabled={eventsLoading} style={secondaryBtn}>{eventsLoading?tr('common.loading'):tr('workspace.loadEvents')}</button>
                      <button onClick={loadTemperature} disabled={tempLoading} style={secondaryBtn}>{tempLoading?tr('common.loading'):tr('workspace.loadTemp')}</button>
                    </div>
                  </div>

                  {/* layer toggles */}
                  <div style={{display:'grid', gap:5, fontSize:11, color:'#344a40', marginBottom:10}}>
                    <label style={{display:'flex', gap:8, alignItems:'center', cursor:'pointer'}}><input type="checkbox" checked={showEventsLayer} onChange={e=>setShowEventsLayer(e.target.checked)} /> {tr('workspace.showEventsLayer')} ({events.length})</label>
                    <label style={{display:'flex', gap:8, alignItems:'center', cursor:'pointer'}}><input type="checkbox" checked={showQuakesLayer} onChange={e=>setShowQuakesLayer(e.target.checked)} /> {tr('workspace.showQuakesLayer')} ({quakes.length})</label>
                    <label style={{display:'flex', gap:8, alignItems:'center', cursor:'pointer'}}><input type="checkbox" checked={showTempLayer} onChange={e=>setShowTempLayer(e.target.checked)} /> {tr('workspace.showTempLayer')}</label>
                  </div>

                  {quakesError && <div style={{padding:8, background:'#fff5f5', border:'1px solid #f2d6d6', borderRadius:8, color:'#a33', marginBottom:8}}>{quakesError}</div>}
                  {tempError && <div style={{padding:8, background:'#fff5f5', border:'1px solid #f2d6d6', borderRadius:8, color:'#a33', marginBottom:8}}>{tempError}</div>}
                  {eventsError && <div style={{padding:8, background:'#fff5f5', border:'1px solid #f2d6d6', borderRadius:8, color:'#a33', marginBottom:8}}>{eventsError}</div>}

                  <div style={{fontSize:12, fontWeight:700, color:'#244235', marginBottom:4}}>
                    {tr('workspace.earthquakesYear', { year: quakesYear ?? phenomenaYear, count: quakes.length })}
                  </div>
                  {quakes.length === 0 && !quakesLoading && <p style={{fontSize:11, color:'#6f8379', marginTop:0}}>{tr('workspace.noQuakesYear')}</p>}
                  <div style={{maxHeight:150, overflow:'auto', display:'grid', gap:4, marginBottom:10}}>
                    {quakes.slice(0, 20).map(q => (
                      <div key={q.id} style={{display:'flex', gap:8, alignItems:'center', fontSize:11, padding:'5px 6px', borderBottom:'1px solid #edf2ef'}}>
                        <span style={{width:9, height:9, borderRadius:99, flexShrink:0, background:quakeColor(q.mag)}} />
                        <span style={{fontWeight:700, color:'#243b53', whiteSpace:'nowrap'}}>M {q.mag ?? '—'}</span>
                        <span style={{flex:1, minWidth:0, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', color:'#556b61'}}>{q.place}</span>
                        {q.time && <span style={{color:'#7a8a82', whiteSpace:'nowrap'}}>{q.time.slice(0,10)}</span>}
                      </div>
                    ))}
                  </div>

                  <div style={{fontSize:12, fontWeight:700, color:'#244235', marginBottom:4}}>{tr('workspace.tempChart')}</div>
                  <div style={{fontSize:11, color: selectedAnomaly !== null ? (selectedAnomaly >= 0 ? '#c0392b' : '#1d6fb8') : '#6f8379', marginBottom:8}}>
                    {selectedAnomaly !== null
                      ? tr('workspace.tempAnomaly', { year: phenomenaYear, value: `${selectedAnomaly > 0 ? '+' : ''}${selectedAnomaly.toFixed(2)}` })
                      : tr('workspace.noTempYear')}
                    {tempMeta?.baseline ? ` · °C vs ${tempMeta.baseline}` : ` · ${tr('workspace.tempBaseline')}`}
                  </div>
                  {tempChartData.length > 0 && (
                    <div style={{height:120, border:'1px solid #e3ece7', borderRadius:10, padding:6, background:'#fbfdfc', marginBottom:8}}>
                      <BarResponsive width="100%" height="100%">
                        <BarChart data={tempChartData} margin={{top:4,right:6,left:-24,bottom:0}}>
                          <BarXAxis dataKey="year" tick={{fontSize:9, fill:'#6f8379'}} interval="preserveStartEnd" />
                          <BarYAxis tick={{fontSize:9, fill:'#6f8379'}} />
                          <BarTooltip contentStyle={{fontSize:11, border:'1px solid #d7e5dd', borderRadius:8}} formatter={(v)=>[`${Number(v)>0?'+':''}${Number(v).toFixed(2)} °C`, tempMeta?.baseline ? `°C vs ${tempMeta.baseline}` : tr('workspace.tempBaseline')]} />
                          <Bar dataKey="anomaly" isAnimationActive={false}>
                            {tempChartData.map(d => <Cell key={d.year} fill={d.anomaly >= 0 ? '#d94f2a' : '#2c8fd6'} />)}
                          </Bar>
                        </BarChart>
                      </BarResponsive>
                    </div>
                  )}

                  <p style={{fontSize:10, color:'#7a8a82', lineHeight:1.6, marginBottom:6}}>{tr('workspace.timelineNote')}</p>
                  <div style={{fontSize:10, color:'#7a8a82'}}>{tr('workspace.eventsSourceShort')}</div>
                  {tempMeta && <div style={{fontSize:10, color:'#7a8a82', marginTop:4}}>{tr('common.source')}: <a href={tempMeta.sourceUrl} target="_blank" rel="noreferrer" style={{color:'#2f7a57'}}>{tempMeta.source.startsWith('NOAA') ? 'NOAA NCEI' : 'NASA GISTEMP v4'} ↗</a></div>}
                </div>
              </Window>
            )}

            {openWindows.includes('events') && (
              <Window title={tr("workspace.eventsTitle")} onClose={()=>toggleWindow('events')} closeLabel={tr('workspace.close')} style={{top:12,left:12,width:'min(420px, calc(100vw - 24px))',maxWidth:'calc(100vw - 24px)'}}>
                <div style={{fontSize:12, color:'#556b61', lineHeight:1.6}}>
                  <p style={{marginTop:0, marginBottom:10}}>{tr('workspace.eventsIntro')}</p>
                  {eventsError && <div style={{padding:8, background:'#fff5f5', border:'1px solid #f2d6d6', borderRadius:8, color:'#a33', marginBottom:8}}>{eventsError}</div>}
                  {eventsLoading && <div style={{fontSize:12, color:'#6f8379'}}>{tr('workspace.eventsLoading')}</div>}
                  {!eventsLoading && events.length === 0 && !eventsError && <div style={{fontSize:12, color:'#6f8379'}}>{tr('workspace.eventsEmpty')}</div>}
                  <div style={{maxHeight:260, overflow:'auto', display:'grid', gap:8}}>
                    {events.map(ev => (
                      <button key={ev.id} onClick={()=>{ setLat(ev.lat); setLon(ev.lon); }} style={{textAlign:'left', padding:10, border:'1px solid #dbe8e1', background:'#f8fbf9', borderRadius:10, cursor:'pointer'}}>
                        <div style={{display:'flex', gap:8, alignItems:'center'}}>
                          <span style={{width:9, height:9, borderRadius:99, flexShrink:0, background:eventColor(ev.categoryId, ev.category)}} />
                          <div style={{fontSize:12, fontWeight:700, color:'#244235'}}>{ev.title}</div>
                        </div>
                        <div style={{fontSize:11, color:'#6f8379', marginTop:2}}>{ev.category}{ev.date ? ` · ${formatDate(ev.date, { year: 'numeric', month: 'short', day: 'numeric' })}` : ''}</div>
                        <div style={{fontSize:11, color:'#2f7a57', marginTop:4, fontFamily:'ui-monospace, SFMono-Regular, monospace'}}>{ev.lat.toFixed(3)}, {ev.lon.toFixed(3)}</div>
                      </button>
                    ))}
                  </div>
                  <div style={{marginTop:10, fontSize:10, color:'#7a8a82'}}>{tr('workspace.eventsLimitNote', { count: 12 })} {tr('workspace.eventsSource')}</div>
                </div>
              </Window>
            )}

            {openWindows.includes('error') && (
              <Window title={tr("workspace.errorReport")} onClose={()=>toggleWindow('error')} closeLabel={tr('workspace.close')} style={{top:12,right:12,width:'min(340px, calc(100vw - 24px))',maxWidth:'calc(100vw - 24px)'}}>
                <div style={{fontSize:12, color:'#556b61', lineHeight:1.6}}>
                  {error || climateError || workspaceMsg ? (
                    <div style={{display:'grid', gap:8}}>
                      {error && <div style={{padding:8, background:'#fff5f5', border:'1px solid #f2d6d6', borderRadius:8, color:'#a33'}}><b>{tr('workspace.errorNdvi')}</b> {error}</div>}
                      {climateError && <div style={{padding:8, background:'#fff5f5', border:'1px solid #f2d6d6', borderRadius:8, color:'#a33'}}><b>{tr('workspace.errorClimate')}</b> {climateError}</div>}
                      {workspaceMsg && <div style={{padding:8, background:'#f6faf8', border:'1px solid #dbe8e1', borderRadius:8, color:'#355246'}}>{workspaceMsg}</div>}
                    </div>
                  ) : (
                    <div style={{padding:10, background:'#f6faf8', border:'1px solid #dbe8e1', borderRadius:8, color:'#4f6a5d'}}>{tr('workspace.noActiveErrors')}</div>
                  )}
                </div>
              </Window>
            )}

            {openWindows.includes('settings') && (
              <Window title={tr("workspace.settings")} onClose={()=>toggleWindow('settings')} closeLabel={tr('workspace.close')} style={{top:80,left:300,width:420}}>
                <div style={{display:'grid', gap:10}}>
                  <Field label={tr("workspace.projectSaveTo")}>
                    <select value={selectedProjectId} onChange={e=>setSelectedProjectId(e.target.value)} style={inputStyle}>
                      <option value="">{tr("workspace.noProject")}</option>
                      {projects.map(p=><option key={p.id} value={p.id}>{p.title}</option>)}
                    </select>
                  </Field>
                  <Field label={tr("workspace.newProject")}>
                    <div style={{display:'flex', gap:8}}>
                      <input value={newProjectTitle} onChange={e=>setNewProjectTitle(e.target.value)} placeholder={tr("workspace.projectTitle")} style={{...inputStyle, flex:1}} />
                      <button onClick={createProject} style={secondaryBtn}><Plus size={13}/>{tr("workspace.add")}</button>
                    </div>
                  </Field>
                  <Field label={tr("workspace.quickNote")}>
                    <textarea value={newNote} onChange={e=>setNewNote(e.target.value)} placeholder={tr("workspace.notePlaceholder")} style={{...inputStyle, minHeight:70, resize:'vertical'}} />
                  </Field>
                  <div style={{display:'flex', gap:8, flexWrap:'wrap'}}>
                    <button onClick={addNote} style={secondaryBtn}><Save size={13}/> {tr("workspace.saveNote")}</button>
                    <button onClick={saveLocation} style={secondaryBtn}><MapIcon size={13}/> {tr("workspace.saveLocation")}</button>
                    {!userId && <Link href="/auth/sign-in?next=/" style={{...secondaryBtn, textDecoration:'none', display:'inline-flex', alignItems:'center', gap:6}}><LogIn size={13}/> {tr("common.signIn")}</Link>}
                  </div>
                  <div style={{fontSize:11, color:'#6f8379', lineHeight:1.5}}>
                    {tr('workspace.settingsRealServices')}
                  </div>
                </div>
              </Window>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

function Window({ title, onClose, children, style, closeLabel }: { title: string; onClose: () => void; children: React.ReactNode; style: React.CSSProperties; closeLabel: string }) {
  return (
    <div className="workspace-window-shell">
      <button className="workspace-window-backdrop" onClick={onClose} aria-label={closeLabel} tabIndex={-1} />
      <div className="workspace-panel workspace-window" style={{position:'absolute', zIndex:700, background:'rgba(255,255,255,0.98)', border:'1px solid #d3e1da', borderRadius:14, boxShadow:'0 14px 36px rgba(20,40,30,0.14)', minWidth:0, maxWidth:'calc(100% - 24px)', overflow:'auto', ...style}}>
        <div style={{display:'flex', alignItems:'center', justifyContent:'space-between', gap:10, padding:'10px 12px', borderBottom:'1px solid #e6eeea', background:'#f7faf8', position:'sticky', top:0, zIndex:2, borderRadius:'14px 14px 0 0'}}>
          <div style={{display:'flex', alignItems:'center', gap:8, fontSize:13, fontWeight:700, color:'#244235', minWidth:0}}><span style={{width:8,height:8,borderRadius:99,background:'#6fb08f', flexShrink:0}} />{title}</div>
          <button onClick={onClose} style={{border:'none', background:'transparent', color:'#6f8379', cursor:'pointer', padding:4, flexShrink:0}} aria-label={closeLabel}><X size={16}/></button>
        </div>
        <div style={{padding:12}}>{children}</div>
      </div>
    </div>
  );
}

function LegendRow({ color, label }: { color: string; label: string }) {
  return <div style={{display:'flex', gap:7, alignItems:'center'}}><span style={{width:10, height:10, borderRadius:99, background:color, flexShrink:0, boxShadow:'0 0 0 2px rgba(255,255,255,0.9), 0 0 0 3px rgba(31,58,46,0.08)'}} /><span style={{overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap'}}>{label}</span></div>;
}

function Metric({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div style={{background:'#f7faf8', border:'1px solid #e3ece7', borderRadius:10, padding:'10px 10px'}}>
      <div style={{fontSize:10, fontWeight:700, color:'#6f8379', textTransform:'uppercase', letterSpacing:'0.08em', marginBottom:4}}>{label}</div>
      <div style={{fontSize:22, fontWeight:700, color: tone || '#243b53', fontFamily:'ui-monospace, SFMono-Regular, monospace'}}>{value}</div>
    </div>
  );
}
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label style={{display:'block'}}><div style={{fontSize:10, fontWeight:700, color:'#6f8379', textTransform:'uppercase', letterSpacing:'0.08em', marginBottom:5}}>{label}</div>{children}</label>;
}
const inputStyle: React.CSSProperties = { width:'100%', padding:'9px 10px', border:'1px solid #cfddd5', borderRadius:8, fontSize:12, background:'#fff', color:'#243b53', outline:'none' };
const primaryBtn: React.CSSProperties = { padding:'9px 12px', borderRadius:8, border:'1px solid #2f7a57', background:'#2f7a57', color:'#fff', fontSize:12, fontWeight:700, cursor:'pointer' };
const secondaryBtn: React.CSSProperties = { padding:'9px 12px', borderRadius:8, border:'1px solid #cfddd5', background:'#fff', color:'#355246', fontSize:12, fontWeight:600, cursor:'pointer', display:'inline-flex', alignItems:'center', gap:6 };
