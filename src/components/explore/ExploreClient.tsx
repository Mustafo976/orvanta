"use client";

import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import { Search, Loader2, Info, Bookmark, BookmarkCheck, AlertTriangle, MapPin, Layers, FlaskConical, FolderPlus, FileText, ChevronLeft, ChevronRight, LocateFixed, Trash2, Plus, Save, X } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, ReferenceLine, Legend } from "recharts";
import { createClient } from "@/lib/supabase/client";

const MapView = dynamic(() => import("./MapView"), { ssr: false, loading: () => <div className="w-full h-full bg-[#081321] flex items-center justify-center text-[#9ab0c5] text-sm">Loading map…</div> });

type NdviPoint = { date: string; ndvi: number; raw: number; qaModland: number | null };
type NdviResult = {
  lat: number; lon: number; product: string; band: string; startDate: string; endDate: string;
  points: NdviPoint[];
  periodA: { label: string; mean: number | null; count: number };
  periodB: { label: string; mean: number | null; count: number };
  delta: number | null; source: string; sourceUrl: string;
};
type PowerPoint = { date: string; t2m: number | null; precip: number | null };
type SavedObservation = { id: string; title: string; region_name: string; lat: number; lon: number; start_date: string; end_date: string; source: string; result_summary: Record<string, unknown>; created_at: string };
type SavedLocation = { id: string; name: string; lat: number; lon: number; notes: string | null; created_at: string };
type Project = { id: string; title: string; description: string | null; objective: string | null; status: string; region_name: string | null; lat: number | null; lon: number | null; updated_at: string };
type Note = { id: string; project_id: string | null; observation_id: string | null; title: string | null; body: string; created_at: string };

const PRESETS = [
  { name: "Aral Sea region, Uzbekistan", lat: 44.5, lon: 59.5 },
  { name: "Tashkent region, Uzbekistan", lat: 41.2995, lon: 69.2401 },
  { name: "Amazon (Rondônia), Brazil", lat: -9.5, lon: -63.0 },
  { name: "California Central Valley, USA", lat: 36.6, lon: -119.6 },
  { name: "Nile Delta, Egypt", lat: 30.8, lon: 31.0 },
];

type LayerDef = { id: string; name: string; category: string; url: (d: string) => string; attribution: string; opacity: number; legend: string; note?: string; available: boolean };
const LAYER_DEFS: LayerDef[] = [
  { id: "truecolor", name: "True Color (MODIS Terra)", category: "Satellite imagery", url: (d) => `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_Terra_CorrectedReflectance_TrueColor/default/${d}/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg`, attribution: "NASA GIBS / MODIS Terra", opacity: 0.95, legend: "Natural-color satellite imagery (clouds/aerosols visible).", available: true },
  { id: "viirs", name: "True Color (VIIRS NOAA-20)", category: "Satellite imagery", url: (d) => `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_NOAA20_CorrectedReflectance_TrueColor/default/${d}/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg`, attribution: "NASA GIBS / VIIRS NOAA-20", opacity: 0.95, legend: "Higher-resolution true-color imagery from VIIRS.", available: true },
  { id: "ndvi8", name: "NDVI 8-Day (MODIS Terra)", category: "Vegetation", url: (d) => `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_Terra_NDVI_8Day/default/${d}/GoogleMapsCompatible_Level9/{z}/{y}/{x}.png`, attribution: "NASA GIBS / MODIS Terra NDVI", opacity: 0.75, legend: "NDVI: -0.2 (low/bare/water) to 1.0 (dense vegetation). 8-day product.", available: true },
  { id: "lst_day", name: "Land Surface Temp Day (MODIS)", category: "Climate / surface", url: (d) => `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_Terra_Land_Surface_Temp_Day/default/${d}/GoogleMapsCompatible_Level7/{z}/{y}/{x}.png`, attribution: "NASA GIBS / MODIS Terra LST", opacity: 0.65, legend: "Daytime land surface temperature (qualitative layer; use NASA POWER for numeric climate values).", note:"Some dates may have gaps.", available: true },
];

function fmtNdvi(v: number | null) { if (v === null || Number.isNaN(v)) return "—"; return v.toFixed(3); }
function fmtNum(v: number | null | undefined, d=2) { if (v===null||v===undefined||Number.isNaN(v)) return "—"; return v.toFixed(d); }
function todayISO() { const d=new Date(); d.setDate(d.getDate()-3); return d.toISOString().slice(0,10); } // GIBS lag
export default function ExploreClient({ userId, initialResult }: { userId: string | null; initialResult: NdviResult | null }) {
  const searchParams = useSearchParams();
  const initLat = parseFloat(searchParams.get("lat") || "41.2995");
  const initLon = parseFloat(searchParams.get("lon") || "69.2401");
  const initStart = searchParams.get("start") || searchParams.get("startDate") || "2023-01-01";
  const initEnd = searchParams.get("end") || searchParams.get("endDate") || "2023-12-31";

  const [lat, setLat] = useState(Number.isFinite(initLat) ? initLat : 41.2995);
  const [lon, setLon] = useState(Number.isFinite(initLon) ? initLon : 69.2401);
  const [latInput, setLatInput] = useState(String(Number.isFinite(initLat) ? initLat : 41.2995));
  const [lonInput, setLonInput] = useState(String(Number.isFinite(initLon) ? initLon : 69.2401));
  const [startDate, setStartDate] = useState(initStart);
  const [endDate, setEndDate] = useState(initEnd);
  const [compareStart, setCompareStart] = useState("2020-01-01");
  const [compareEnd, setCompareEnd] = useState("2020-12-31");
  const [imageryDate, setImageryDate] = useState("2024-06-01");
  const [basemap, setBasemap] = useState<"osm" | "sat">("sat");
  const [activeLayers, setActiveLayers] = useState<string[]>(["truecolor"]);
  const [opacity, setOpacity] = useState<Record<string, number>>({ truecolor:0.95, viirs:0.95, ndvi8:0.75, lst_day:0.65 });
  const [panel, setPanel] = useState<"analyze" | "layers" | "research">("analyze");
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1280px)");
    const apply = () => setIsDesktop(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<NdviResult | null>(initialResult);
  const [compareLoading, setCompareLoading] = useState(false);
  const [compareError, setCompareError] = useState<string | null>(null);
  const [compareResult, setCompareResult] = useState<NdviResult | null>(null);
  const [climateLoading, setClimateLoading] = useState(false);
  const [climateError, setClimateError] = useState<string | null>(null);
  const [climate, setClimate] = useState<PowerPoint[] | null>(null);

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const resetWorkspace = () => {
    setLat(41.2995); setLon(69.2401); setLatInput("41.2995"); setLonInput("69.2401");
    setStartDate("2023-01-01"); setEndDate("2023-12-31");
    setCompareStart("2020-01-01"); setCompareEnd("2020-12-31");
    setImageryDate("2024-06-01"); setBasemap("osm"); setActiveLayers(["truecolor"]);
    setCompareResult(null); setCompareError(null); setClimate(null); setClimateError(null);
    setSaveMsg(null); setSaved(false); setSearchResults([]); setSearchQ("");
  };
  const [locSaving, setLocSaving] = useState(false);
  const [locMsg, setLocMsg] = useState<string | null>(null);

  const [searchQ, setSearchQ] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<Array<{name:string;lat:number;lon:number;type:string}>>([]);

  const [savedObservations, setSavedObservations] = useState<SavedObservation[]>([]);
  const [savedLocations, setSavedLocations] = useState<SavedLocation[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [workspaceMsg, setWorkspaceMsg] = useState<string | null>(null);

  const [newProjectTitle, setNewProjectTitle] = useState("");
  const [newProjectObjective, setNewProjectObjective] = useState("");
  const [newNote, setNewNote] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");

  const resultRef = useRef<HTMLDivElement>(null);

  const overlays = useMemo(() => LAYER_DEFS.filter(l => activeLayers.includes(l.id)).map(l => ({ id:l.id, url:l.url(imageryDate), attribution:l.attribution, opacity: opacity[l.id] ?? l.opacity })), [activeLayers, imageryDate, opacity]);
  const markers = useMemo(() => savedLocations.map(l => ({ id:l.id, lat:l.lat, lon:l.lon, label:l.name, kind:"Saved location" })), [savedLocations]);
  const activeLayerDefs = useMemo(() => LAYER_DEFS.filter(l => activeLayers.includes(l.id)), [activeLayers]);

  const selectedLabel = useMemo(() => PRESETS.find(p => Math.abs(p.lat-lat)<0.0001 && Math.abs(p.lon-lon)<0.0001)?.name || `Custom location (${lat.toFixed(4)}, ${lon.toFixed(4)})`, [lat,lon]);
  const loadWorkspace = useCallback(async () => {
    if (!userId) return;
    const supabase = createClient();
    const [obs, locs, projs, nts] = await Promise.all([
      supabase.from("saved_observations").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(20),
      supabase.from("saved_locations").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(30),
      supabase.from("research_projects").select("*").eq("user_id", userId).order("updated_at", { ascending: false }).limit(20),
      supabase.from("project_notes").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(20),
    ]);
    if (!obs.error && obs.data) setSavedObservations(obs.data as SavedObservation[]);
    if (!locs.error && locs.data) setSavedLocations(locs.data as SavedLocation[]);
    if (!projs.error && projs.data) setProjects(projs.data as Project[]);
    if (!nts.error && nts.data) setNotes(nts.data as Note[]);
  }, [userId]);

  const workspaceLoadedFor = useRef<string | null>(null);
  useEffect(() => {
    if (!userId || workspaceLoadedFor.current === userId) return;
    workspaceLoadedFor.current = userId;
    const t = window.setTimeout(() => { void loadWorkspace(); }, 0);
    return () => window.clearTimeout(t);
  }, [userId, loadWorkspace]);

  const applyCoords = () => {
    const la = parseFloat(latInput); const lo = parseFloat(lonInput);
    if (Number.isFinite(la) && Number.isFinite(lo) && la >= -90 && la <= 90 && lo >= -180 && lo <= 180) { setLat(la); setLon(lo); setError(null); }
    else setError("Coordinates out of range. Latitude -90 to 90, longitude -180 to 180.");
  };
  const onMapClick = (la: number, lo: number) => { const rla = Math.round(la * 10000) / 10000; const rlo = Math.round(lo * 10000) / 10000; setLat(rla); setLon(rlo); setLatInput(String(rla)); setLonInput(String(rlo)); };

  const runObservation = async (opts?: {start?:string;end?:string; compare?:boolean}) => {
    const s = opts?.start || startDate; const e = opts?.end || endDate;
    const setL = opts?.compare ? setCompareLoading : setLoading;
    const setE = opts?.compare ? setCompareError : setError;
    const setR = opts?.compare ? setCompareResult : setResult;
    setL(true); setE(null); if (!opts?.compare) { setSaved(false); setSaveMsg(null); }
    try {
      const params = new URLSearchParams({ lat: String(lat), lon: String(lon), startDate: s, endDate: e });
      const res = await fetch(`/api/ndvi?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Request failed");
      setR(data);
      if (!opts?.compare) setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
    } catch (e) {
      setE(e instanceof Error ? e.message : "Could not load observation.");
      setR(null);
    } finally { setL(false); }
  };

  const runClimate = async () => {
    setClimateLoading(true); setClimateError(null);
    try {
      const params = new URLSearchParams({ lat:String(lat), lon:String(lon), startDate, endDate });
      const res = await fetch(`/api/power?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Request failed");
      setClimate((data.points || []).slice(-120)); // keep chart light
    } catch (e) { setClimateError(e instanceof Error ? e.message : "Could not load climate data."); setClimate(null); }
    finally { setClimateLoading(false); }
  };

  const didAutoRun = useRef(false);
  useEffect(() => {
    if (didAutoRun.current) return; didAutoRun.current = true;
    const t = window.setTimeout(() => { runObservation({ start:"2023-01-01", end:"2023-12-31" }); }, 0);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const saveObservation = async () => {
    if (!userId) { setSaveMsg("Sign in to save observations to your account."); return; }
    if (!result) return;
    setSaving(true); setSaveMsg(null);
    try {
      const supabase = createClient();
      const title = `NDVI observation at ${lat.toFixed(4)}, ${lon.toFixed(4)}`;
      const { error } = await supabase.from("saved_observations").insert({
        user_id: userId, title, category_slug: "forest-change", region_name: selectedLabel,
        lat, lon, start_date: startDate, end_date: endDate, source: result.source,
        parameters: { product: result.product, band: result.band, imageryDate, activeLayers },
        result_summary: { periodA: result.periodA, periodB: result.periodB, delta: result.delta, pointCount: result.points.length },
      });
      if (error) throw error;
      setSaved(true); setSaveMsg("Observation saved to your account."); loadWorkspace();
    } catch (e) { setSaveMsg(e instanceof Error ? e.message : "Could not save observation."); }
    finally { setSaving(false); }
  };

  const saveLocation = async () => {
    if (!userId) { setLocMsg("Sign in to save locations."); return; }
    setLocSaving(true); setLocMsg(null);
    try {
      const supabase = createClient();
      const { error } = await supabase.from("saved_locations").insert({ user_id: userId, name: selectedLabel, lat, lon, notes: null });
      if (error) throw error;
      setLocMsg("Location saved."); loadWorkspace();
    } catch (e) { setLocMsg(e instanceof Error ? e.message : "Could not save location."); }
    finally { setLocSaving(false); }
  };

  const createProject = async () => {
    if (!userId) { setWorkspaceMsg("Sign in to create research projects."); return; }
    if (!newProjectTitle.trim()) return;
    const supabase = createClient();
    const { error } = await supabase.from("research_projects").insert({
      user_id: userId, title: newProjectTitle.trim(), objective: newProjectObjective.trim() || null, region_name: selectedLabel, lat, lon, status: "active",
    });
    if (error) setWorkspaceMsg(error.message); else { setNewProjectTitle(""); setNewProjectObjective(""); setWorkspaceMsg("Project created."); loadWorkspace(); }
  };

  const addNote = async () => {
    if (!userId) { setWorkspaceMsg("Sign in to save notes."); return; }
    if (!newNote.trim()) return;
    const supabase = createClient();
    const { error } = await supabase.from("project_notes").insert({ user_id: userId, project_id: selectedProjectId || null, body: newNote.trim(), title: `Note at ${lat.toFixed(3)}, ${lon.toFixed(3)}` });
    if (error) setWorkspaceMsg(error.message); else { setNewNote(""); setWorkspaceMsg("Note saved."); loadWorkspace(); }
  };

  const deleteProject = async (id: string) => {
    if (!userId) return; const supabase = createClient(); await supabase.from("research_projects").delete().eq("id", id).eq("user_id", userId); loadWorkspace();
  };
  const deleteNote = async (id: string) => {
    if (!userId) return; const supabase = createClient(); await supabase.from("project_notes").delete().eq("id", id).eq("user_id", userId); loadWorkspace();
  };
  const deleteLocation = async (id: string) => {
    if (!userId) return; const supabase = createClient(); await supabase.from("saved_locations").delete().eq("id", id).eq("user_id", userId); loadWorkspace();
  };

  const openObservation = (o: SavedObservation) => {
    setLat(o.lat); setLon(o.lon); setLatInput(String(o.lat)); setLonInput(String(o.lon));
    setStartDate(o.start_date); setEndDate(o.end_date);
    setPanel("analyze");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const doSearch = async () => {
    if (!searchQ.trim()) return;
    setSearching(true);
    try {
      const res = await fetch(`/api/geocode?q=${encodeURIComponent(searchQ.trim())}`);
      const data = await res.json();
      setSearchResults(data.results || []);
    } finally { setSearching(false); }
  };
  const chartData = useMemo(() => (result?.points || []).map((p) => ({ ...p, ndvi: Number(p.ndvi.toFixed(4)) })), [result]);
  const compareChartData = useMemo(() => {
    if (!result || !compareResult) return [];
    // align by index for a simple visual comparison (periods may differ)
    const a = result.points.map((p) => Number(p.ndvi.toFixed(4)));
    const b = compareResult.points.map((p) => Number(p.ndvi.toFixed(4)));
    const n = Math.max(a.length, b.length);
    return Array.from({length:n}).map((_,i)=>({ idx:i+1, periodA: a[i] ?? null, periodB: b[i] ?? null }));
  }, [result, compareResult]);

  const climateChart = useMemo(() => (climate||[]).map(p=>({ ...p, t2m: p.t2m==null?null:Number(p.t2m.toFixed(2)), precip: p.precip==null?null:Number(p.precip.toFixed(2)) })), [climate]);
  const climateSummary = useMemo(() => {
    if (!climate?.length) return null;
    const t = climate.map(p=>p.t2m).filter((v):v is number=>v!==null);
    const p = climate.map(p=>p.precip).filter((v):v is number=>v!==null);
    const avg = (a:number[])=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
    return { avgT: avg(t), avgP: avg(p), count: climate.length };
  }, [climate]);

  const deltaLabel = (d:number|null) => d===null?"Insufficient data": Math.abs(d)<0.01?"Small / near-stable signal": d<0?"Lower mean NDVI in later period":"Higher mean NDVI in later period";

  return (
    <div className="bg-[#060d18]">
      <div className="container-shell py-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border border-[rgba(127,212,230,0.14)] bg-[rgba(10,24,42,0.65)] backdrop-blur px-4 py-3">
          <div className="flex items-center gap-3">
            <button onClick={()=>setLeftOpen(v=>!v)} className="p-2 text-[#9ab0c5] hover:text-[#eef3f8] border border-[rgba(127,212,230,0.14)]" aria-label="Toggle layers panel">{leftOpen?<ChevronLeft size={16}/>:<ChevronRight size={16}/>}</button>
            <div>
              <p className="text-[10px] tracking-[0.16em] uppercase text-[#9fd3e2]">Earth Intelligence Workspace</p>
              <p className="text-[13px] text-[#d6e6f5]">One map. Real data. Connected research tools.</p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="hidden md:flex items-center gap-2 bg-[#081523] border border-[rgba(127,212,230,0.14)] px-3 py-2">
              <Search size={14} className="text-[#7fd4e6]" />
              <input value={searchQ} onChange={e=>setSearchQ(e.target.value)} onKeyDown={e=>{ if(e.key==="Enter") doSearch(); }} placeholder="Search place (geocode)" className="bg-transparent outline-none text-[12px] text-[#eef3f8] w-52 placeholder:text-[#6f8599]" />
              <button onClick={doSearch} className="text-[11px] text-[#9fd3e2]">{searching?"…":"Go"}</button>
            </div>
            <button onClick={resetWorkspace} className="text-[11px] text-[#9ab0c5] hover:text-[#eef3f8] border border-[rgba(127,212,230,0.14)] px-3 py-2">Reset workspace</button>
            <button onClick={()=>setRightOpen(v=>!v)} className="p-2 text-[#9ab0c5] hover:text-[#eef3f8] border border-[rgba(127,212,230,0.14)]" aria-label="Toggle context panel"><Info size={16}/></button>
          </div>
        </div>
        {searchResults.length>0 && (
          <div className="mt-2 border border-[rgba(127,212,230,0.14)] bg-[rgba(10,24,42,0.92)] p-2 flex flex-wrap gap-2">
            {searchResults.map((r,i)=>(
              <button key={i} onClick={()=>{ setLat(r.lat); setLon(r.lon); setLatInput(String(r.lat)); setLonInput(String(r.lon)); setSearchResults([]); setSearchQ(r.name.split(",").slice(0,2).join(",")); }}
                className="text-left text-[11px] text-[#cfe0ef] hover:text-[#eef3f8] bg-[rgba(127,212,230,0.05)] border border-[rgba(127,212,230,0.1)] px-3 py-2">
                {r.name.slice(0,70)}
              </button>
            ))}
            <button onClick={()=>setSearchResults([])} className="text-[11px] text-[#93a8bc] px-2"><X size={14}/></button>
          </div>
        )}
      </div>
      <div className="container-shell pb-8">
        <div className="grid grid-cols-1 gap-4 xl:items-start" style={isDesktop ? { display: "grid", gridTemplateColumns: leftOpen && rightOpen ? "320px minmax(0,1fr) 360px" : leftOpen ? "320px minmax(0,1fr)" : rightOpen ? "minmax(0,1fr) 360px" : "minmax(0,1fr)", alignItems: "start" } : undefined}>
          {leftOpen && (
            <aside className="space-y-4">
              <div className="bg-[rgba(16,30,50,0.72)] backdrop-blur border border-[rgba(127,212,230,0.14)] p-4">
                <div className="flex gap-2 mb-4">
                  {[{id:"analyze",label:"Analyze",icon:FlaskConical},{id:"layers",label:"Layers",icon:Layers},{id:"research",label:"My Research",icon:FolderPlus}].map(t=> (
                    <button key={t.id} onClick={()=>setPanel(t.id as typeof panel)} className={`flex-1 inline-flex items-center justify-center gap-2 px-2 py-2 text-[11px] font-semibold tracking-[0.04em] border ${panel===t.id?"bg-[rgba(127,212,230,0.12)] border-[rgba(127,212,230,0.3)] text-[#bfeaf3]":"border-[rgba(127,212,230,0.12)] text-[#9ab0c5] hover:text-[#eef3f8]"}`}>
                      <t.icon size={13}/> {t.label}
                    </button>
                  ))}
                </div>

                {panel === "analyze" && (
                  <div className="space-y-4">
                    <div>
                      <label className="field-label">Preset location</label>
                      <select className="field-input" value={PRESETS.find((p) => p.lat === lat && p.lon === lon)?.name || "custom"} onChange={(e) => { const p = PRESETS.find((x) => x.name === e.target.value); if (p) { setLat(p.lat); setLon(p.lon); setLatInput(String(p.lat)); setLonInput(String(p.lon)); } }}>
                        <option value="custom">Custom coordinates</option>
                        {PRESETS.map((p) => <option key={p.name} value={p.name}>{p.name}</option>)}
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div><label className="field-label">Latitude</label><input className="field-input" value={latInput} onChange={(e) => setLatInput(e.target.value)} /></div>
                      <div><label className="field-label">Longitude</label><input className="field-input" value={lonInput} onChange={(e) => setLonInput(e.target.value)} /></div>
                    </div>
                    <div className="flex gap-3 flex-wrap">
                      <button onClick={applyCoords} className="text-[11px] font-semibold tracking-[0.06em] uppercase text-[#9fd3e2] border-b border-[#7fd4e6]/40 pb-0.5">Apply coordinates</button>
                      <button onClick={()=>{ navigator.geolocation?.getCurrentPosition((pos)=>{ const la=+pos.coords.latitude.toFixed(4); const lo=+pos.coords.longitude.toFixed(4); setLat(la); setLon(lo); setLatInput(String(la)); setLonInput(String(lo)); }); }} className="text-[11px] text-[#93a8bc] hover:text-[#eef3f8] inline-flex items-center gap-1"><LocateFixed size={12}/> My location</button>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div><label className="field-label">Start date</label><input type="date" className="field-input" value={startDate} onChange={(e) => setStartDate(e.target.value)} min="2000-02-18" max={endDate} /></div>
                      <div><label className="field-label">End date</label><input type="date" className="field-input" value={endDate} onChange={(e) => setEndDate(e.target.value)} min={startDate} max="2026-12-31" /></div>
                    </div>
                    <button onClick={()=>runObservation()} disabled={loading} className="btn-primary w-full justify-center !py-3">
                      {loading ? <><Loader2 size={15} className="animate-spin" /> Loading observation…</> : <><Search size={15} /> Run NDVI observation</>}
                    </button>
                    <div className="border-t border-[rgba(127,212,230,0.1)] pt-4">
                      <p className="field-label mb-2">Compare period (B)</p>
                      <div className="grid grid-cols-2 gap-3 mb-3">
                        <input type="date" className="field-input" value={compareStart} onChange={e=>setCompareStart(e.target.value)} />
                        <input type="date" className="field-input" value={compareEnd} onChange={e=>setCompareEnd(e.target.value)} />
                      </div>
                      <button onClick={()=>runObservation({start:compareStart,end:compareEnd,compare:true})} disabled={compareLoading} className="btn-outline-dark w-full justify-center !py-3 !text-[12px]">
                        {compareLoading ? <><Loader2 size={14} className="animate-spin"/> Loading comparison…</> : "Run comparison period"}
                      </button>
                      <p className="text-[11px] text-[#8fa4b8] mt-2 leading-5">Runs a second real NDVI query for the same location and compares mean NDVI.</p>
                    </div>
                    <div className="border-t border-[rgba(127,212,230,0.1)] pt-4">
                      <button onClick={runClimate} disabled={climateLoading} className="btn-outline-dark w-full justify-center !py-3 !text-[12px]">
                        {climateLoading ? <><Loader2 size={14} className="animate-spin"/> Loading climate context…</> : "Load climate context (NASA POWER)"}
                      </button>
                      <p className="text-[11px] text-[#8fa4b8] mt-2 leading-5">Adds real temperature/precipitation context for the selected location and date range.</p>
                    </div>
                  </div>
                )}
                {panel === "layers" && (
                  <div className="space-y-4">
                    <div>
                      <label className="field-label">Basemap</label>
                      <div className="grid grid-cols-2 gap-2">
                        {[{id:"osm",label:"OpenStreetMap"},{id:"sat",label:"Esri Satellite"}].map(b=> (
                          <button key={b.id} onClick={()=>setBasemap(b.id as "osm"|"sat")} className={`px-3 py-2 text-[12px] border ${basemap===b.id?"border-[#7fd4e6]/40 bg-[rgba(127,212,230,0.08)] text-[#bfeaf3]":"border-[rgba(127,212,230,0.12)] text-[#9ab0c5]"}`}>{b.label}</button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="field-label">GIBS imagery date</label>
                      <input type="date" className="field-input" value={imageryDate} max={todayISO()} onChange={e=>setImageryDate(e.target.value)} />
                      <p className="text-[11px] text-[#8fa4b8] mt-2 leading-5">Controls NASA GIBS overlay date. Some products have delays/gaps; if tiles look empty, try a nearby date.</p>
                    </div>
                    <div className="space-y-3">
                      <p className="field-label">Overlays (real NASA GIBS)</p>
                      {LAYER_DEFS.map(l => {
                        const on = activeLayers.includes(l.id);
                        return (
                          <div key={l.id} className="border border-[rgba(127,212,230,0.1)] bg-[rgba(127,212,230,0.03)] p-3">
                            <label className="flex items-start gap-3 cursor-pointer">
                              <input type="checkbox" checked={on} onChange={()=>setActiveLayers(prev=> on ? prev.filter(x=>x!==l.id) : [...prev, l.id])} className="mt-1" />
                              <div className="min-w-0">
                                <p className="text-[13px] text-[#eef3f8]">{l.name}</p>
                                <p className="text-[11px] text-[#8fa4b8]">{l.category} · {l.attribution}</p>
                              </div>
                            </label>
                            {on && (
                              <div className="mt-3">
                                <div className="flex justify-between text-[10px] text-[#8fa4b8] mb-1"><span>Opacity</span><span>{Math.round((opacity[l.id]??l.opacity)*100)}%</span></div>
                                <input type="range" min={10} max={100} value={Math.round((opacity[l.id]??l.opacity)*100)} onChange={e=>setOpacity(o=>({...o,[l.id]:Number(e.target.value)/100}))} className="w-full" />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                    <div className="border-t border-[rgba(127,212,230,0.1)] pt-3">
                      <p className="field-label mb-2">Planned / not yet live</p>
                      <div className="space-y-2 text-[11px] text-[#93a8bc]">
                        <div className="p-3 border border-dashed border-[rgba(127,212,230,0.14)]">Water index (MNDWI/NDWI) workflow — planned (needs dedicated dataset pipeline).</div>
                        <div className="p-3 border border-dashed border-[rgba(127,212,230,0.14)]">Urban/built-up change classification — planned (needs land-cover dataset integration).</div>
                      </div>
                    </div>
                  </div>
                )}
                {panel === "research" && (
                  <div className="space-y-4">
                    {!userId ? (
                      <div className="p-4 bg-[rgba(127,212,230,0.06)] border border-[rgba(127,212,230,0.18)] text-[13px] text-[#cfe0ef]">
                        <p className="mb-3">Sign in to save locations, observations, projects, and notes.</p>
                        <a href={`/auth/sign-in?next=${encodeURIComponent("/explore")}`} className="btn-primary !py-2 !px-4 !text-[11px] inline-flex">Sign in</a>
                      </div>
                    ) : (
                      <>
                        <div>
                          <p className="field-label mb-2">Save current location</p>
                          <button onClick={saveLocation} disabled={locSaving} className="btn-outline-dark w-full justify-center !py-2.5 !text-[12px]">{locSaving?"Saving…":"Save location"}</button>
                          {locMsg && <p className="text-[11px] text-[#9fd3e2] mt-2">{locMsg}</p>}
                        </div>
                        <div className="border-t border-[rgba(127,212,230,0.1)] pt-4">
                          <p className="field-label mb-2">New research project</p>
                          <input className="field-input mb-2" placeholder="Project title" value={newProjectTitle} onChange={e=>setNewProjectTitle(e.target.value)} />
                          <input className="field-input mb-2" placeholder="Objective (optional)" value={newProjectObjective} onChange={e=>setNewProjectObjective(e.target.value)} />
                          <button onClick={createProject} className="btn-outline-dark w-full justify-center !py-2.5 !text-[12px]"><Plus size={14}/> Create project</button>
                        </div>
                        <div className="border-t border-[rgba(127,212,230,0.1)] pt-4">
                          <p className="field-label mb-2">Quick note</p>
                          <select className="field-input mb-2" value={selectedProjectId} onChange={e=>setSelectedProjectId(e.target.value)}>
                            <option value="">No project (personal note)</option>
                            {projects.map(p=><option key={p.id} value={p.id}>{p.title}</option>)}
                          </select>
                          <textarea className="field-input min-h-[84px]" placeholder="Write an observation note..." value={newNote} onChange={e=>setNewNote(e.target.value)} />
                          <button onClick={addNote} className="btn-outline-dark w-full justify-center !py-2.5 !text-[12px] mt-2"><Save size={14}/> Save note</button>
                        </div>
                        {workspaceMsg && <p className="text-[11px] text-[#9fd3e2]">{workspaceMsg}</p>}

                        <div className="border-t border-[rgba(127,212,230,0.1)] pt-4">
                          <p className="field-label mb-2">Saved locations ({savedLocations.length})</p>
                          <div className="space-y-2 max-h-40 overflow-auto pr-1">
                            {savedLocations.length===0 && <p className="text-[12px] text-[#8fa4b8]">No saved locations yet.</p>}
                            {savedLocations.map(l=>(
                              <div key={l.id} className="flex items-center gap-2 text-[12px] border border-[rgba(127,212,230,0.1)] p-2">
                                <button className="text-left flex-1 text-[#cfe0ef] hover:text-[#eef3f8]" onClick={()=>{setLat(l.lat);setLon(l.lon);setLatInput(String(l.lat));setLonInput(String(l.lon));}}>
                                  <div className="truncate">{l.name}</div>
                                  <div className="text-[10px] text-[#8fa4b8]">{l.lat.toFixed(3)}, {l.lon.toFixed(3)}</div>
                                </button>
                                <button onClick={()=>deleteLocation(l.id)} className="text-[#8A6A6A] hover:text-[#f2b8b1]"><Trash2 size={13}/></button>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="border-t border-[rgba(127,212,230,0.1)] pt-4">
                          <p className="field-label mb-2">Saved observations ({savedObservations.length})</p>
                          <div className="space-y-2 max-h-48 overflow-auto pr-1">
                            {savedObservations.length===0 && <p className="text-[12px] text-[#8fa4b8]">No saved observations yet.</p>}
                            {savedObservations.map(o=>(
                              <button key={o.id} onClick={()=>openObservation(o)} className="w-full text-left text-[12px] border border-[rgba(127,212,230,0.1)] p-2 hover:border-[rgba(127,212,230,0.3)]">
                                <div className="text-[#cfe0ef] truncate">{o.title}</div>
                                <div className="text-[10px] text-[#8fa4b8]">{o.start_date} to {o.end_date}</div>
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="border-t border-[rgba(127,212,230,0.1)] pt-4">
                          <p className="field-label mb-2">Projects ({projects.length})</p>
                          <div className="space-y-2 max-h-44 overflow-auto pr-1">
                            {projects.length===0 && <p className="text-[12px] text-[#8fa4b8]">No projects yet.</p>}
                            {projects.map(p=>(
                              <div key={p.id} className="border border-[rgba(127,212,230,0.1)] p-2">
                                <div className="flex items-center gap-2">
                                  <button className="text-left flex-1" onClick={()=>{ if(p.lat!=null&&p.lon!=null){ setLat(p.lat); setLon(p.lon); setLatInput(String(p.lat)); setLonInput(String(p.lon)); } setSelectedProjectId(p.id); }}>
                                    <div className="text-[12px] text-[#cfe0ef] truncate">{p.title}</div>
                                    <div className="text-[10px] text-[#8fa4b8] truncate">{p.objective || p.region_name || "Research project"}</div>
                                  </button>
                                  <button onClick={()=>deleteProject(p.id)} className="text-[#8A6A6A] hover:text-[#f2b8b1]"><Trash2 size={13}/></button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="border-t border-[rgba(127,212,230,0.1)] pt-4">
                          <p className="field-label mb-2">Recent notes ({notes.length})</p>
                          <div className="space-y-2 max-h-44 overflow-auto pr-1">
                            {notes.length===0 && <p className="text-[12px] text-[#8fa4b8]">No notes yet.</p>}
                            {notes.map(n=>(
                              <div key={n.id} className="border border-[rgba(127,212,230,0.1)] p-2">
                                <div className="flex gap-2"><p className="text-[12px] text-[#cfe0ef] flex-1 leading-5">{n.body}</p><button onClick={()=>deleteNote(n.id)} className="text-[#8A6A6A] hover:text-[#f2b8b1] shrink-0"><Trash2 size={13}/></button></div>
                                <p className="text-[10px] text-[#8fa4b8] mt-1">{new Date(n.created_at).toLocaleDateString()}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>

              <div className="bg-[#071425] text-[#eef3f8] p-5 border border-[rgba(127,212,230,0.1)]">
                <div className="flex items-center gap-2 mb-3"><Info size={15} className="text-[#d7b875]" /><h3 className="text-[11px] font-bold tracking-[0.14em] uppercase text-[#d7b875]">How to read NDVI</h3></div>
                <p className="text-[12px] leading-6 text-[#C5D5E3]">NDVI ranges roughly from -0.2 to 1.0 for land. Higher values generally indicate denser green vegetation. A change is a surface signal—not automatic proof of cause.</p>
              </div>
            </aside>
          )}
          <main className="min-w-0 space-y-4">
            <div className="bg-[rgba(16,30,50,0.72)] backdrop-blur border border-[rgba(127,212,230,0.14)]">
              <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-[rgba(127,212,230,0.1)] flex-wrap">
                <div>
                  <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#93a8bc]">Interactive Earth map</p>
                  <p className="text-[14px] text-[#eef3f8] mt-1">{selectedLabel} <span className="text-[#93a8bc]">· click map to select a point</span></p>
                </div>
                <div className="flex items-center gap-3 flex-wrap">
                  <span className="text-[12px] text-[#9ab0c5] font-mono">{lat.toFixed(4)}, {lon.toFixed(4)}</span>
                  <button onClick={saveLocation} className="text-[11px] text-[#9fd3e2] border border-[rgba(127,212,230,0.18)] px-3 py-2 hover:bg-[rgba(127,212,230,0.06)] inline-flex items-center gap-2"><MapPin size={13}/> Save location</button>
                </div>
              </div>
              <div className="h-[460px] md:h-[620px] min-h-[420px]">
                <MapView lat={lat} lon={lon} onMapClick={onMapClick} overlays={overlays} markers={markers} basemap={basemap} />
              </div>
              <div className="px-5 py-3 border-t border-[rgba(127,212,230,0.1)] flex flex-wrap gap-x-6 gap-y-2 text-[11px] text-[#93a8bc]">
                <span><span className="text-[#8fa4b8]">Basemap:</span> {basemap === "sat" ? "Esri World Imagery" : "OpenStreetMap contributors"}</span>
                <span><span className="text-[#8fa4b8]">GIBS date:</span> {imageryDate}</span>
                <span><span className="text-[#8fa4b8]">Active overlays:</span> {activeLayerDefs.length ? activeLayerDefs.map(l=>l.name).join(", ") : "None"}</span>
              </div>
            </div>

            {locMsg && <div className="p-3 text-[12px] bg-[rgba(127,212,230,0.06)] border border-[rgba(127,212,230,0.18)] text-[#cfe0ef]">{locMsg} {locMsg.includes("Sign in") && <a className="underline ml-1" href={`/auth/sign-in?next=${encodeURIComponent("/explore")}`}>Sign in</a>}</div>}
            {error && (
              <div className="bg-[rgba(120,40,35,0.18)] border border-[rgba(220,120,110,0.25)] p-5 flex gap-3 text-[#f2b8b1]">
                <AlertTriangle size={18} className="shrink-0 mt-0.5" />
                <div><p className="font-semibold text-[14px] mb-1">Observation could not be completed</p><p className="text-[14px] leading-7">{error}</p></div>
              </div>
            )}

            {result && (
              <div ref={resultRef} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                  <div className="bg-[rgba(16,30,50,0.72)] backdrop-blur border border-[rgba(127,212,230,0.14)] p-5">
                    <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#93a8bc] mb-2">Mean NDVI (Period A)</p>
                    <p className="font-serif text-[34px] text-[#eef3f8]">{fmtNdvi(result.periodA.mean)}</p>
                    <p className="text-[12px] text-[#93a8bc] mt-2 leading-5">{result.periodA.label}</p>
                    <p className="text-[12px] text-[#8fa4b8] mt-1">{result.periodA.count} observations</p>
                  </div>
                  <div className="bg-[rgba(16,30,50,0.72)] backdrop-blur border border-[rgba(127,212,230,0.14)] p-5">
                    <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#93a8bc] mb-2">Mean NDVI (Period B)</p>
                    <p className="font-serif text-[34px] text-[#eef3f8]">{fmtNdvi(result.periodB.mean)}</p>
                    <p className="text-[12px] text-[#93a8bc] mt-2 leading-5">{result.periodB.label}</p>
                    <p className="text-[12px] text-[#8fa4b8] mt-1">{result.periodB.count} observations</p>
                  </div>
                  <div className="bg-[rgba(16,30,50,0.72)] backdrop-blur border border-[rgba(127,212,230,0.14)] p-5">
                    <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#93a8bc] mb-2">Change (B − A)</p>
                    <p className={`font-serif text-[34px] ${result.delta !== null && result.delta < -0.01 ? "text-[#f2b8b1]" : result.delta !== null && result.delta > 0.01 ? "text-[#9de3b8]" : "text-[#eef3f8]"}`}>
                      {result.delta !== null ? (result.delta > 0 ? "+" : "") + result.delta.toFixed(3) : "—"}
                    </p>
                    <p className="text-[12px] text-[#93a8bc] mt-2 leading-5">{deltaLabel(result.delta)}</p>
                  </div>
                  <div className="bg-[rgba(16,30,50,0.72)] backdrop-blur border border-[rgba(127,212,230,0.14)] p-5">
                    <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#93a8bc] mb-2">Observations</p>
                    <p className="font-serif text-[34px] text-[#eef3f8]">{result.points.length}</p>
                    <p className="text-[12px] text-[#93a8bc] mt-2 leading-5">MODIS 16-day composites at selected point</p>
                    <p className="text-[12px] text-[#8fa4b8] mt-1">250 m product</p>
                  </div>
                </div>
                <div className="bg-[rgba(16,30,50,0.72)] backdrop-blur border border-[rgba(127,212,230,0.14)] p-6 md:p-7">
                  <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-6">
                    <div>
                      <p className="eyebrow mb-3">Time series</p>
                      <h2 className="font-serif text-[28px] text-[#eef3f8]">NDVI over time</h2>
                      <p className="text-[14px] text-[#9ab0c5] mt-2">Real MOD13Q1 values (scaled ×0.0001). Source: {result.source}.</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <button onClick={saveObservation} disabled={saving || saved} className="btn-outline-dark !py-3 !px-5 !text-[12px]">
                        {saved ? <><BookmarkCheck size={15} /> Saved</> : saving ? <><Loader2 size={15} className="animate-spin" /> Saving…</> : <><Bookmark size={15} /> Save observation</>}
                      </button>
                    </div>
                  </div>
                  {saveMsg && (
                    <div className={`mb-5 p-4 text-[13px] leading-6 ${saveMsg.includes("Sign in") ? "bg-[rgba(127,212,230,0.06)] border border-[rgba(127,212,230,0.2)] text-[#cfe0ef]" : saved ? "bg-[rgba(40,120,80,0.16)] border border-[rgba(120,200,150,0.25)] text-[#bde5ca]" : "bg-[rgba(120,40,35,0.18)] border border-[rgba(220,120,110,0.25)] text-[#f2b8b1]"}`}>
                      <div className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
                        <span>{saveMsg}</span>
                        {saveMsg.includes("Sign in") && <a href={`/auth/sign-in?next=${encodeURIComponent("/explore")}`} className="btn-primary !py-2 !px-4 !text-[11px] self-start shrink-0">Sign in to save</a>}
                      </div>
                    </div>
                  )}
                  <div className="h-[320px] md:h-[380px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(140,180,220,0.15)" />
                        <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#9ab0c5" }} tickMargin={10} minTickGap={40} />
                        <YAxis domain={[-0.2, 1]} tick={{ fontSize: 11, fill: "#9ab0c5" }} tickMargin={8} />
                        <Tooltip contentStyle={{ fontSize: 12, border: "1px solid rgba(127,212,230,0.2)", borderRadius: 0, background: "#10243a", color: "#eef3f8" }} formatter={(v) => [Number(v ?? 0).toFixed(4), "NDVI"]} labelFormatter={(l) => `Date: ${l}`} />
                        <ReferenceLine y={0} stroke="#6f8599" />
                        <Line type="monotone" dataKey="ndvi" stroke="#6fd3a3" strokeWidth={2} dot={false} activeDot={{ r: 4, fill: "#D7B875" }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {(compareResult || compareError) && (
                  <div className="bg-[rgba(16,30,50,0.72)] backdrop-blur border border-[rgba(127,212,230,0.14)] p-6 md:p-7">
                    <p className="eyebrow mb-3">Comparison</p>
                    <h2 className="font-serif text-[28px] text-[#eef3f8] mb-2">Period comparison</h2>
                    <p className="text-[14px] text-[#9ab0c5] mb-5">Same location, different date range. Real NDVI values from MODIS/ORNL DAAC.</p>
                    {compareError && <div className="p-4 mb-4 bg-[rgba(120,40,35,0.18)] border border-[rgba(220,120,110,0.25)] text-[#f2b8b1] text-[13px]">{compareError}</div>}
                    {compareResult && (
                      <>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                          <div className="p-4 border border-[rgba(127,212,230,0.12)] bg-[rgba(127,212,230,0.03)]"><p className="text-[10px] uppercase tracking-[0.14em] text-[#8fa4b8] mb-1">Period A (primary)</p><p className="text-[18px] text-[#eef3f8]">{fmtNdvi(result.periodA.mean)} <span className="text-[12px] text-[#93a8bc]">mean</span></p><p className="text-[11px] text-[#8fa4b8] mt-1">{result.startDate} to {result.endDate}</p></div>
                          <div className="p-4 border border-[rgba(127,212,230,0.12)] bg-[rgba(127,212,230,0.03)]"><p className="text-[10px] uppercase tracking-[0.14em] text-[#8fa4b8] mb-1">Period B (comparison)</p><p className="text-[18px] text-[#eef3f8]">{fmtNdvi(compareResult.periodA.mean !== null && compareResult.periodB.mean !== null ? ((compareResult.periodA.mean + compareResult.periodB.mean)/2) : compareResult.periodB.mean)} <span className="text-[12px] text-[#93a8bc]">overall mean</span></p><p className="text-[11px] text-[#8fa4b8] mt-1">{compareResult.startDate} to {compareResult.endDate}</p></div>
                          <div className="p-4 border border-[rgba(127,212,230,0.12)] bg-[rgba(127,212,230,0.03)]"><p className="text-[10px] uppercase tracking-[0.14em] text-[#8fa4b8] mb-1">Difference (B − A mean)</p><p className="text-[18px] text-[#eef3f8]">{(() => { const a=result.periodA.mean!=null&&result.periodB.mean!=null? (result.periodA.mean+result.periodB.mean)/2 : null; const b=compareResult.periodA.mean!=null&&compareResult.periodB.mean!=null? (compareResult.periodA.mean+compareResult.periodB.mean)/2 : null; return a!=null&&b!=null ? `${(b-a)>0?"+":""}${(b-a).toFixed(3)}` : "—"; })()}</p><p className="text-[11px] text-[#8fa4b8] mt-1">Indicative only; periods differ.</p></div>
                        </div>
                        <div className="h-[260px]">
                          <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={compareChartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                              <CartesianGrid strokeDasharray="3 3" stroke="rgba(140,180,220,0.15)" />
                              <XAxis dataKey="idx" tick={{ fontSize: 11, fill: "#9ab0c5" }} />
                              <YAxis domain={[-0.2, 1]} tick={{ fontSize: 11, fill: "#9ab0c5" }} />
                              <Tooltip contentStyle={{ fontSize: 12, border: "1px solid rgba(127,212,230,0.2)", borderRadius: 0, background: "#10243a", color: "#eef3f8" }} />
                              <Legend />
                              <Line type="monotone" dataKey="periodA" name="Primary period" stroke="#6fd3a3" dot={false} strokeWidth={2} />
                              <Line type="monotone" dataKey="periodB" name="Comparison period" stroke="#7fd4e6" dot={false} strokeWidth={2} />
                            </LineChart>
                          </ResponsiveContainer>
                        </div>
                      </>
                    )}
                  </div>
                )}
                {(climate || climateError) && (
                  <div className="bg-[rgba(16,30,50,0.72)] backdrop-blur border border-[rgba(127,212,230,0.14)] p-6 md:p-7">
                    <p className="eyebrow mb-3">Climate context</p>
                    <h2 className="font-serif text-[28px] text-[#eef3f8] mb-2">Temperature & precipitation (NASA POWER)</h2>
                    <p className="text-[14px] text-[#9ab0c5] mb-5">Real daily values from NASA POWER for the selected location/date range. This is contextual evidence, not a causal attribution.</p>
                    {climateError && <div className="p-4 mb-4 bg-[rgba(120,40,35,0.18)] border border-[rgba(220,120,110,0.25)] text-[#f2b8b1] text-[13px]">{climateError}</div>}
                    {climate && climateSummary && (
                      <>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                          <div className="p-4 border border-[rgba(127,212,230,0.12)]"><p className="text-[10px] uppercase tracking-[0.14em] text-[#8fa4b8] mb-1">Avg temperature (T2M)</p><p className="text-[22px] text-[#eef3f8]">{fmtNum(climateSummary.avgT,1)} °C</p></div>
                          <div className="p-4 border border-[rgba(127,212,230,0.12)]"><p className="text-[10px] uppercase tracking-[0.14em] text-[#8fa4b8] mb-1">Avg precipitation</p><p className="text-[22px] text-[#eef3f8]">{fmtNum(climateSummary.avgP,2)} mm/day</p></div>
                          <div className="p-4 border border-[rgba(127,212,230,0.12)]"><p className="text-[10px] uppercase tracking-[0.14em] text-[#8fa4b8] mb-1">Days returned</p><p className="text-[22px] text-[#eef3f8]">{climateSummary.count}</p></div>
                        </div>
                        <div className="h-[260px]">
                          <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={climateChart} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                              <CartesianGrid strokeDasharray="3 3" stroke="rgba(140,180,220,0.15)" />
                              <XAxis dataKey="date" tick={{ fontSize: 10, fill: "#9ab0c5" }} minTickGap={40} />
                              <YAxis yAxisId="t" tick={{ fontSize: 11, fill: "#9ab0c5" }} />
                              <YAxis yAxisId="p" orientation="right" tick={{ fontSize: 11, fill: "#9ab0c5" }} />
                              <Tooltip contentStyle={{ fontSize: 12, border: "1px solid rgba(127,212,230,0.2)", borderRadius: 0, background: "#10243a", color: "#eef3f8" }} />
                              <Legend />
                              <Line yAxisId="t" type="monotone" dataKey="t2m" name="Temp °C" stroke="#f2c98a" dot={false} strokeWidth={1.8} />
                              <Line yAxisId="p" type="monotone" dataKey="precip" name="Precip mm/day" stroke="#7fd4e6" dot={false} strokeWidth={1.5} />
                            </LineChart>
                          </ResponsiveContainer>
                        </div>
                      </>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="bg-[rgba(16,30,50,0.72)] backdrop-blur border border-[rgba(127,212,230,0.14)] p-6">
                    <h3 className="font-serif text-[22px] text-[#eef3f8] mb-4">Methodology</h3>
                    <ol className="space-y-3 text-[14px] leading-7 text-[#b7c9da] list-decimal pl-5">
                      <li>Selected point: <span className="font-mono text-[13px]">{result.lat.toFixed(4)}, {result.lon.toFixed(4)}</span>.</li>
                      <li>Requested MODIS {result.product} NDVI values from ORNL DAAC MODIS/VIIRS Subset API for {result.startDate} to {result.endDate}.</li>
                      <li>Converted raw NDVI integers using MODIS scale factor (× 0.0001).</li>
                      <li>Excluded fill/invalid values. Split observations into two chronological periods and computed mean NDVI for each.</li>
                      <li>Displayed the measured time series and period comparison. No causal claim is made.</li>
                    </ol>
                  </div>
                  <div className="bg-[rgba(16,30,50,0.72)] backdrop-blur border border-[rgba(127,212,230,0.14)] p-6">
                    <h3 className="font-serif text-[22px] text-[#eef3f8] mb-4">Limitations & source</h3>
                    <ul className="space-y-3 text-[14px] leading-7 text-[#b7c9da]">
                      <li className="flex gap-3"><span className="text-[#d7b875] mt-0.5">—</span><span>NDVI is a vegetation-signal indicator, not a direct measure of forest area, biomass, or cause of change.</span></li>
                      <li className="flex gap-3"><span className="text-[#d7b875] mt-0.5">—</span><span>MODIS 250 m pixels mix land covers; small features may be blurred or missed.</span></li>
                      <li className="flex gap-3"><span className="text-[#d7b875] mt-0.5">—</span><span>Cloud, snow, smoke, seasonality, and sensor/view angle can affect values. Averages can hide within-period variation.</span></li>
                      <li className="flex gap-3"><span className="text-[#d7b875] mt-0.5">—</span><span><span className="font-semibold text-[#eef3f8]">Source:</span> {result.source}.</span></li>
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </main>

          {rightOpen && (
            <aside className="space-y-4">
              <div className="bg-[rgba(16,30,50,0.72)] backdrop-blur border border-[rgba(127,212,230,0.14)] p-5">
                <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#93a8bc] mb-3">Selected context</p>
                <div className="space-y-3 text-[13px]">
                  <div className="flex justify-between gap-4"><span className="text-[#8fa4b8]">Location</span><span className="text-[#eef3f8] text-right">{selectedLabel}</span></div>
                  <div className="flex justify-between gap-4"><span className="text-[#8fa4b8]">Coordinates</span><span className="text-[#eef3f8] font-mono">{lat.toFixed(4)}, {lon.toFixed(4)}</span></div>
                  <div className="flex justify-between gap-4"><span className="text-[#8fa4b8]">NDVI period</span><span className="text-[#eef3f8] text-right">{startDate} to {endDate}</span></div>
                  <div className="flex justify-between gap-4"><span className="text-[#8fa4b8]">Imagery date</span><span className="text-[#eef3f8]">{imageryDate}</span></div>
                </div>
              </div>

              <div className="bg-[rgba(16,30,50,0.72)] backdrop-blur border border-[rgba(127,212,230,0.14)] p-5">
                <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#93a8bc] mb-3">Active layers & legend</p>
                {activeLayerDefs.length === 0 ? <p className="text-[13px] text-[#9ab0c5]">No overlay active. Basemap only.</p> : (
                  <div className="space-y-3">
                    {activeLayerDefs.map(l => (
                      <div key={l.id} className="border border-[rgba(127,212,230,0.1)] p-3">
                        <p className="text-[13px] text-[#eef3f8] mb-1">{l.name}</p>
                        <p className="text-[11px] text-[#9ab0c5] leading-5">{l.legend}</p>
                        <p className="text-[10px] text-[#7f96ab] mt-2">Source: {l.attribution}</p>
                      </div>
                    ))}
                  </div>
                )}
                <div className="mt-4 border-t border-[rgba(127,212,230,0.1)] pt-4">
                  <p className="text-[11px] text-[#8fa4b8] leading-5">Tip: if a GIBS layer looks empty for the selected date, try a nearby date (some products have gaps/delay).</p>
                </div>
              </div>

              <div className="bg-[rgba(16,30,50,0.72)] backdrop-blur border border-[rgba(127,212,230,0.14)] p-5">
                <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#93a8bc] mb-3">Research report draft</p>
                <p className="text-[12px] text-[#9ab0c5] leading-6 mb-4">Generates a structured draft from the current real observation (no fabricated conclusions).</p>
                <button
                  onClick={() => {
                    if (!result) { setWorkspaceMsg("Run an NDVI observation first to generate a report draft."); return; }
                    const html = `<!doctype html><html><head><meta charset="utf-8"><title>ORVANTA Observation Report</title>
                    <style>body{font-family:Georgia,serif;margin:40px;color:#14283d;line-height:1.6}h1{font-size:28px;margin-bottom:8px}h2{font-size:16px;margin-top:24px} .meta{color:#445565;font-size:14px} .box{border:1px solid #d7e2ec;padding:16px;margin:12px 0;background:#fbfcfd} table{border-collapse:collapse;width:100%} td,th{border:1px solid #d7e2ec;padding:8px;text-align:left;font-size:13px} .note{font-size:13px;color:#526577}</style></head><body>
                    <h1>ORVANTA Earth Observation Report</h1>
                    <p class="meta">Generated ${new Date().toLocaleString()} · ORVANTA platform</p>
                    <h2>Research question</h2><p>How did the vegetation signal (NDVI) change at the selected location during the selected observation period?</p>
                    <h2>Geographic area</h2><div class="box"><strong>Location:</strong> ${selectedLabel}<br><strong>Coordinates:</strong> ${result.lat.toFixed(4)}, ${result.lon.toFixed(4)}</div>
                    <h2>Observation period</h2><div class="box"><strong>Primary period:</strong> ${result.startDate} to ${result.endDate}<br><strong>Comparison period:</strong> ${compareResult ? `${compareResult.startDate} to ${compareResult.endDate}` : "Not run"}</div>
                    <h2>Dataset / source</h2><div class="box"><strong>Product:</strong> ${result.product} (${result.band})<br><strong>Source:</strong> ${result.source}<br><strong>Method:</strong> MODIS NDVI scaled by 0.0001; invalid fill values excluded; period means compared.</div>
                    <h2>Measured results</h2>
                    <table><tr><th>Metric</th><th>Value</th></tr>
                    <tr><td>Mean NDVI Period A</td><td>${fmtNdvi(result.periodA.mean)} (${result.periodA.label}, n=${result.periodA.count})</td></tr>
                    <tr><td>Mean NDVI Period B</td><td>${fmtNdvi(result.periodB.mean)} (${result.periodB.label}, n=${result.periodB.count})</td></tr>
                    <tr><td>Delta (B-A)</td><td>${result.delta==null?"—":(result.delta>0?"+":"")+result.delta.toFixed(3)}</td></tr>
                    <tr><td>Observations</td><td>${result.points.length}</td></tr>
                    ${compareResult ? `<tr><td>Comparison period mean NDVI (overall)</td><td>${fmtNdvi(compareResult.periodA.mean!=null&&compareResult.periodB.mean!=null?(compareResult.periodA.mean+compareResult.periodB.mean)/2:compareResult.periodB.mean)} (${compareResult.startDate} to ${compareResult.endDate})</td></tr>` : ""}
                    ${climateSummary ? `<tr><td>NASA POWER avg temperature</td><td>${fmtNum(climateSummary.avgT,1)} °C</td></tr><tr><td>NASA POWER avg precipitation</td><td>${fmtNum(climateSummary.avgP,2)} mm/day</td></tr>` : ""}
                    </table>
                    <h2>Interpretation (user-reviewed)</h2><p>[Add your interpretation here. Keep claims proportional to the evidence.]</p>
                    <h2>Limitations</h2><p class="note">NDVI is a vegetation-signal indicator, not direct proof of cause or land-cover class. MODIS 250 m pixels mix land covers. Cloud/snow/smoke/seasonality can affect values. This report is based on real measured values from the named source; interpretation requires human review.</p>
                    <p class="note">ORVANTA is an independent platform and is not affiliated with NASA/ESA.</p>
                    </body></html>`;
                    const w = window.open("", "_blank"); if (!w) return; w.document.write(html); w.document.close(); w.focus(); w.print();
                  }}
                  className="btn-outline-dark w-full justify-center !py-3 !text-[12px]"
                ><FileText size={14}/> Create/print report draft</button>
                <p className="text-[10px] text-[#7f96ab] mt-3 leading-5">Uses real current observation values. Opens a printable report draft (save as PDF in browser).</p>
              </div>

              <div className="bg-[rgba(16,30,50,0.72)] backdrop-blur border border-[rgba(127,212,230,0.14)] p-5">
                <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#93a8bc] mb-3">Learn while exploring</p>
                <div className="space-y-3 text-[12px]">
                  <Link href="/library/reading-satellite-vegetation-indices" className="block text-[#9fd3e2] hover:text-[#c8edf5]">What NDVI means →</Link>
                  <Link href="/library/vegetation-change-observation-template" className="block text-[#9fd3e2] hover:text-[#c8edf5]">Vegetation observation template →</Link>
                  <Link href="/research/forest-change" className="block text-[#9fd3e2] hover:text-[#c8edf5]">Forest Change research area →</Link>
                </div>
              </div>
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}
