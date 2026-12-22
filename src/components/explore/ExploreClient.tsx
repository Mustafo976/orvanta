"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { 
  Map as MapIcon, BarChart3, FileText, ScrollText, AlertTriangle, Settings,
  Layers, Leaf, Calendar, Search, LocateFixed, X, Download, Plus, Save, Trash2, LogIn, Share2, Copy, ExternalLink, Flame
} from "lucide-react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, ReferenceLine } from "recharts";
import { createClient } from "@/lib/supabase/client";

const MapView = dynamic(() => import("./MapView"), { ssr: false, loading: () => <div className="w-full h-full bg-[#e8efe9] flex items-center justify-center text-[#5b6b63] text-sm">Loading map…</div> });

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
type Note = { id: string; project_id: string | null; title: string | null; body: string; created_at: string };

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

function fmt(v: number | null) { if (v === null || Number.isNaN(v)) return "—"; return v.toFixed(3); }
function todayISO() { const d=new Date(); d.setDate(d.getDate()-3); return d.toISOString().slice(0,10); }

type WindowId = "summary" | "monthly" | "report" | "audit" | "error" | "settings" | "events";
type EonetEvent = { id:string; title:string; link:string; category:string; date:string|null; lat:number; lon:number; sourceUrl:string };

export default function ExploreClient({ userId, initialResult }: { userId: string | null; initialResult: NdviResult | null }) {
  const [lat, setLat] = useState(41.2995);
  const [lon, setLon] = useState(69.2401);
  const [startDate, setStartDate] = useState("2023-01-01");
  const [endDate, setEndDate] = useState("2023-12-31");
  const [imageryDate, setImageryDate] = useState("2024-06-01");
  const [year, setYear] = useState("2024");

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const la = parseFloat(sp.get('lat') || ''); const lo = parseFloat(sp.get('lon') || '');
    if (Number.isFinite(la) && Number.isFinite(lo)) { setLat(la); setLon(lo); }
    const s = sp.get('start'); const e = sp.get('end');
    if (s) setStartDate(s); if (e) setEndDate(e);
    const img = sp.get('imagery'); if (img) setImageryDate(img);
  }, []);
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
  const [notes, setNotes] = useState<Note[]>([]);
  const [workspaceMsg, setWorkspaceMsg] = useState<string | null>(null);
  const [newProjectTitle, setNewProjectTitle] = useState("");
  const [newNote, setNewNote] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [events, setEvents] = useState<EonetEvent[]>([]);
  const [eventsLoading, setEventsLoading] = useState(false);
  const [eventsError, setEventsError] = useState<string | null>(null);

  const overlays = useMemo(() => LAYERS.filter(l => activeLayers.includes(l.id)).map(l => ({ id:l.id, url:l.url(imageryDate), attribution:l.attribution, opacity: opacity[l.id] ?? l.opacity })), [activeLayers, imageryDate, opacity]);
  const markers = useMemo(() => savedLocations.map(l => ({ id:l.id, lat:l.lat, lon:l.lon, label:l.name, kind:"Saved location" })), [savedLocations]);
  const selectedLabel = useMemo(() => PRESETS.find(p => Math.abs(p.lat-lat)<0.0001 && Math.abs(p.lon-lon)<0.0001)?.name || `Selected point (${lat.toFixed(4)}, ${lon.toFixed(4)})`, [lat,lon]);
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

  useEffect(() => { if (userId) loadWorkspace(); }, [userId, loadWorkspace]);
  useEffect(() => { setImageryDate(`${year}-06-01`); }, [year]);

  const onMapClick = (la: number, lo: number) => { setLat(+la.toFixed(5)); setLon(+lo.toFixed(5)); };

  const runObservation = async () => {
    setLoading(true); setError(null);
    try {
      const params = new URLSearchParams({ lat: String(lat), lon: String(lon), startDate, endDate });
      const res = await fetch(`/api/ndvi?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Request failed");
      setResult(data);
      setOpenWindows(w => w.includes("summary") ? w : [...w, "summary"]);
      setActiveMenu("summary");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not load observation."); }
    finally { setLoading(false); }
  };

  const runClimate = async () => {
    setClimateLoading(true); setClimateError(null);
    try {
      const params = new URLSearchParams({ lat:String(lat), lon:String(lon), startDate, endDate });
      const res = await fetch(`/api/power?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Request failed");
      setClimate((data.points || []).slice(-120));
    } catch (e) { setClimateError(e instanceof Error ? e.message : "Could not load climate data."); }
    finally { setClimateLoading(false); }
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

  const loadEvents = async () => {
    setEventsLoading(true); setEventsError(null);
    try {
      const res = await fetch('/api/events?limit=12&days=120');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load events');
      setEvents(data.events || []);
      setOpenWindows(w => w.includes('events') ? w : [...w, 'events']);
      setActiveMenu('events');
    } catch (e) {
      setEventsError(e instanceof Error ? e.message : 'Failed to load events');
      setOpenWindows(w => w.includes('events') ? w : [...w, 'events']);
      setActiveMenu('events');
    } finally { setEventsLoading(false); }
  };

  const useMyLocation = () => {
    if (!("geolocation" in navigator)) { setWorkspaceMsg("Geolocation is not supported by this browser."); return; }
    navigator.geolocation.getCurrentPosition(
      (pos) => { setLat(+pos.coords.latitude.toFixed(5)); setLon(+pos.coords.longitude.toFixed(5)); setWorkspaceMsg("Location updated from your browser."); },
      () => setWorkspaceMsg("Location access was denied or unavailable. You can search or click the map."),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
    );
  };

  const saveLocation = async () => {
    if (!userId) { setWorkspaceMsg("Sign in to save locations."); return; }
    const supabase = createClient();
    const { error } = await supabase.from("saved_locations").insert({ user_id: userId, name: selectedLabel, lat, lon, notes: null });
    setWorkspaceMsg(error ? error.message : "Location saved.");
    if (!error) loadWorkspace();
  };

  const saveObservation = async () => {
    if (!userId) { setWorkspaceMsg("Sign in to save observations."); return; }
    if (!result) { setWorkspaceMsg("Run NDVI first."); return; }
    const supabase = createClient();
    const { error } = await supabase.from("saved_observations").insert({
      user_id: userId, title: `NDVI observation ${lat.toFixed(4)}, ${lon.toFixed(4)}`,
      category_slug: "forest-change", region_name: selectedLabel, lat, lon,
      start_date: startDate, end_date: endDate, source: result.source,
      parameters: { product: result.product, band: result.band, imageryDate, activeLayers },
      result_summary: { periodA: result.periodA, periodB: result.periodB, delta: result.delta, pointCount: result.points.length },
    });
    setWorkspaceMsg(error ? error.message : "Observation saved.");
    if (!error) loadWorkspace();
  };

  const createProject = async () => {
    if (!userId) { setWorkspaceMsg("Sign in to create projects."); return; }
    if (!newProjectTitle.trim()) return;
    const supabase = createClient();
    const { error } = await supabase.from("research_projects").insert({ user_id: userId, title: newProjectTitle.trim(), region_name: selectedLabel, lat, lon, status: "active" });
    if (error) setWorkspaceMsg(error.message); else { setNewProjectTitle(""); setWorkspaceMsg("Project created."); loadWorkspace(); }
  };
  const addNote = async () => {
    if (!userId) { setWorkspaceMsg("Sign in to save notes."); return; }
    if (!newNote.trim()) return;
    const supabase = createClient();
    const { error } = await supabase.from("project_notes").insert({ user_id: userId, project_id: selectedProjectId || null, body: newNote.trim(), title: `Note ${lat.toFixed(3)}, ${lon.toFixed(3)}` });
    if (error) setWorkspaceMsg(error.message); else { setNewNote(""); setWorkspaceMsg("Note saved."); loadWorkspace(); }
  };
  const deleteProject = async (id: string) => { if (!userId) return; const supabase = createClient(); await supabase.from("research_projects").delete().eq("id", id).eq("user_id", userId); loadWorkspace(); };
  const deleteNote = async (id: string) => { if (!userId) return; const supabase = createClient(); await supabase.from("project_notes").delete().eq("id", id).eq("user_id", userId); loadWorkspace(); };

  const toggleWindow = (id: WindowId) => {
    setActiveMenu(id);
    setOpenWindows(prev => prev.includes(id) ? prev.filter(x=>x!==id) : [...prev, id]);
  };
  const openWindow = (id: WindowId) => {
    setActiveMenu(id);
    setOpenWindows(prev => prev.includes(id) ? prev : [...prev, id]);
  };

  const shareUrl = typeof window !== 'undefined'
    ? `${window.location.origin}/?lat=${lat.toFixed(5)}&lon=${lon.toFixed(5)}&start=${startDate}&end=${endDate}&imagery=${imageryDate}`
    : 'https://orvanta-blush.vercel.app/';
  const shareText = `ORVANTA observation: ${selectedLabel} (${lat.toFixed(4)}, ${lon.toFixed(4)}) ${startDate}–${endDate}`;
  const copyLink = async () => { try { await navigator.clipboard.writeText(shareUrl); setWorkspaceMsg('Link copied.'); } catch { setWorkspaceMsg('Could not copy link.'); } };

  const menu = [
    { id: "summary" as WindowId, label: "Summary", icon: BarChart3 },
    { id: "monthly" as WindowId, label: "Monthly Forest Change", icon: Calendar },
    { id: "events" as WindowId, label: "Real Events", icon: Flame },
    { id: "report" as WindowId, label: "Monthly Report", icon: FileText },
    { id: "audit" as WindowId, label: "Audit Log", icon: ScrollText },
    { id: "error" as WindowId, label: "Error Report", icon: AlertTriangle },
    { id: "settings" as WindowId, label: "Setting", icon: Settings },
  ];

  return (
    <div style={{height:'calc(100vh - 64px)', background:'#f4f7f5', color:'#1f2d3d', overflow:'hidden', fontFamily:'Inter, ui-sans-serif, system-ui, sans-serif'}}>
      <div style={{height:'100%', display:'grid', gridTemplateColumns:'250px 1fr', minHeight:0}}>
        {/* LEFT SIDEBAR */}
        <aside style={{background:'#fbfdfb', borderRight:'1px solid #dbe5df', display:'flex', flexDirection:'column', minHeight:0, overflow:'auto'}}>
          <div style={{padding:'18px 16px 14px', borderBottom:'1px solid #e3ece7'}}>
            <div style={{display:'flex', alignItems:'center', gap:10}}>
              <div style={{width:34,height:34,borderRadius:10, background:'#e8f3ec', display:'flex',alignItems:'center',justifyContent:'center', color:'#2f7a57'}}><Leaf size={18}/></div>
              <div>
                <div style={{fontSize:14, fontWeight:700, color:'#1f3a2e', lineHeight:1.2}}>Forest Cover</div>
                <div style={{fontSize:12, color:'#5f7268', lineHeight:1.2}}>Change Detection System</div>
              </div>
            </div>
          </div>

          <div style={{padding:'10px 10px 6px'}}>
            <p style={{fontSize:10, fontWeight:700, letterSpacing:'0.12em', color:'#7a8a82', padding:'8px 10px', textTransform:'uppercase'}}>Menu</p>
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
              <p style={{fontSize:10, fontWeight:700, letterSpacing:'0.1em', color:'#6f8379', textTransform:'uppercase', marginBottom:8}}>Map Layers</p>
              {LAYERS.map(l => {
                const on = activeLayers.includes(l.id);
                return (
                  <label key={l.id} style={{display:'flex', gap:8, alignItems:'flex-start', fontSize:12, color:'#344a40', marginBottom:8, cursor:'pointer'}}>
                    <input type="checkbox" checked={on} onChange={()=>setActiveLayers(prev=> on ? prev.filter(x=>x!==l.id) : [...prev,l.id])} />
                    <span>{l.name}</span>
                  </label>
                );
              })}
              <div style={{marginTop:8}}>
                <label style={{display:'block', fontSize:10, color:'#6f8379', marginBottom:4, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.06em'}}>Year / Imagery date</label>
                <div style={{display:'flex', gap:6}}>
                  <select value={year} onChange={e=>setYear(e.target.value)} style={{flex:1, padding:'8px 8px', border:'1px solid #cfddd5', borderRadius:8, fontSize:12, background:'#fff', color:'#243b53'}}>
                    {['2024','2023','2022','2021','2020','2019','2018'].map(y=><option key={y} value={y}>{y}</option>)}
                  </select>
                  <input type="date" value={imageryDate} max={todayISO()} onChange={e=>setImageryDate(e.target.value)} style={{flex:1, minWidth:0, padding:'8px 6px', border:'1px solid #cfddd5', borderRadius:8, fontSize:11, background:'#fff', color:'#243b53'}} />
                </div>
              </div>
              <div style={{marginTop:10}}>
                <label style={{display:'block', fontSize:10, color:'#6f8379', marginBottom:4, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.06em'}}>Basemap</label>
                <div style={{display:'flex', gap:6}}>
                  <button onClick={()=>setBasemap('sat')} style={{flex:1,padding:'7px',fontSize:11,borderRadius:8,border:'1px solid '+(basemap==='sat'?'#7fb59a':'#cfddd5'), background:basemap==='sat'?'#e8f3ec':'#fff', color:'#2f5f49', cursor:'pointer'}}>Satellite</button>
                  <button onClick={()=>setBasemap('osm')} style={{flex:1,padding:'7px',fontSize:11,borderRadius:8,border:'1px solid '+(basemap==='osm'?'#7fb59a':'#cfddd5'), background:basemap==='osm'?'#e8f3ec':'#fff', color:'#2f5f49', cursor:'pointer'}}>Map</button>
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* MAIN WORK AREA */}
        <main style={{minWidth:0, minHeight:0, display:'flex', flexDirection:'column', background:'#eef3f0'}}>
          {/* top toolbar */}
          <div style={{padding:'10px 14px', background:'#ffffff', borderBottom:'1px solid #dbe5df', display:'flex', gap:10, alignItems:'center', flexWrap:'wrap'}}>
            <div style={{display:'flex', alignItems:'center', gap:8, background:'#f6faf8', border:'1px solid #d7e5dd', borderRadius:10, padding:'8px 10px', minWidth:260, flex:'1 1 260px', maxWidth:520}}>
              <Search size={15} color="#6b7f75" />
              <input value={searchQ} onChange={e=>setSearchQ(e.target.value)} onKeyDown={e=>{if(e.key==='Enter') doSearch();}} placeholder="Search place or region..." style={{border:'none', outline:'none', background:'transparent', fontSize:13, color:'#243b53', width:'100%'}} />
              <button onClick={doSearch} style={{border:'none', background:'transparent', color:'#2f7a57', fontSize:12, fontWeight:700, cursor:'pointer'}}>{searching?'…':'Go'}</button>
            </div>
            <div style={{display:'flex', gap:8, alignItems:'center', flexWrap:'wrap'}}>
              <span style={{fontSize:12, color:'#5f7268', background:'#f6faf8', border:'1px solid #d7e5dd', borderRadius:8, padding:'8px 10px'}}>{lat.toFixed(4)}, {lon.toFixed(4)}</span>
              <button onClick={useMyLocation} style={{display:'inline-flex',alignItems:'center',gap:6,padding:'8px 10px',borderRadius:8,border:'1px solid #d7e5dd',background:'#fff',color:'#355246',fontSize:12,cursor:'pointer'}}><LocateFixed size={14}/> My location</button>
              <button onClick={runObservation} disabled={loading} style={{display:'inline-flex',alignItems:'center',gap:6,padding:'8px 14px',borderRadius:8,border:'1px solid #2f7a57',background:'#2f7a57',color:'#fff',fontSize:12,fontWeight:700,cursor:'pointer', opacity:loading?0.7:1}}>{loading?'Loading…':'Run NDVI'}</button>
              <button onClick={loadEvents} disabled={eventsLoading} style={{display:'inline-flex',alignItems:'center',gap:6,padding:'8px 10px',borderRadius:8,border:'1px solid #d7e5dd',background:'#fff',color:'#355246',fontSize:12,cursor:'pointer'}}><Flame size={14}/> {eventsLoading ? 'Loading…' : 'Find events'}</button>
              <button onClick={saveObservation} style={{display:'inline-flex',alignItems:'center',gap:6,padding:'8px 10px',borderRadius:8,border:'1px solid #d7e5dd',background:'#fff',color:'#355246',fontSize:12,cursor:'pointer'}}><Save size={14}/> Save</button>
            </div>
          </div>
          {searchResults.length>0 && (
            <div style={{padding:'8px 14px', background:'#fff', borderBottom:'1px solid #dbe5df', display:'flex', gap:8, flexWrap:'wrap'}}>
              {searchResults.map((r,i)=>(
                <button key={i} onClick={()=>{ setLat(r.lat); setLon(r.lon); setSearchResults([]); setSearchQ(r.name.split(',').slice(0,2).join(',')); }}
                  style={{fontSize:11, padding:'6px 10px', border:'1px solid #d7e5dd', background:'#f7fbf9', borderRadius:8, cursor:'pointer', color:'#2f5f49'}}>{r.name.slice(0,70)}</button>
              ))}
              <button onClick={()=>setSearchResults([])} style={{border:'none',background:'transparent',color:'#6b7f75',cursor:'pointer'}}><X size={14}/></button>
            </div>
          )}

          <div style={{flex:1, minHeight:0, position:'relative', padding:14}}>
            {/* MAP WINDOW */}
            <div style={{position:'absolute', inset:14, background:'#fff', border:'1px solid #d3e1da', borderRadius:14, overflow:'hidden', boxShadow:'0 1px 2px rgba(0,0,0,0.04)'}}>
              <div style={{height:42, borderBottom:'1px solid #dbe5df', display:'flex', alignItems:'center', justifyContent:'space-between', padding:'0 12px', background:'#fbfdfc'}}>
                <div style={{display:'flex', alignItems:'center', gap:8}}>
                  <MapIcon size={15} color="#2f7a57" />
                  <span style={{fontSize:13, fontWeight:700, color:'#244235'}}>Map View</span>
                  <span style={{fontSize:11, color:'#6f8379'}}>· {selectedLabel}</span>
                </div>
                <div style={{display:'flex', alignItems:'center', gap:8}}>
                  <span style={{fontSize:11, color:'#6f8379'}}>NASA GIBS / ORNL DAAC / NASA POWER</span>
                </div>
              </div>
              <div style={{position:'absolute', top:42, left:0, right:0, bottom:0}}>
                <MapView lat={lat} lon={lon} onMapClick={onMapClick} overlays={overlays} basemap={basemap} markers={markers} />
              </div>

              {/* floating map layers card (like reference) */}
              <div style={{position:'absolute', top:56, right:14, width:240, background:'rgba(255,255,255,0.96)', border:'1px solid #d3e1da', borderRadius:12, boxShadow:'0 8px 24px rgba(20,40,30,0.08)', zIndex:500}}>
                <div style={{padding:'10px 12px', borderBottom:'1px solid #e6eeea', fontSize:12, fontWeight:700, color:'#244235', display:'flex', alignItems:'center', gap:8}}><Layers size={14} color="#2f7a57"/> Map Layers</div>
                <div style={{padding:10}}>
                  {LAYERS.map(l => {
                    const on = activeLayers.includes(l.id);
                    return (
                      <div key={l.id} style={{marginBottom:8}}>
                        <label style={{display:'flex', gap:8, alignItems:'center', fontSize:12, color:'#344a40', cursor:'pointer'}}>
                          <input type="checkbox" checked={on} onChange={()=>setActiveLayers(prev=> on ? prev.filter(x=>x!==l.id) : [...prev,l.id])} />
                          <span>{l.name === 'NDVI' ? 'NDVI' : 'Yearly satellite image'}</span>
                        </label>
                        {on && <input type="range" min={10} max={100} value={Math.round((opacity[l.id]??l.opacity)*100)} onChange={e=>setOpacity(o=>({...o,[l.id]:Number(e.target.value)/100}))} style={{width:'100%', marginTop:6}} />}
                      </div>
                    );
                  })}
                  <div style={{fontSize:10, color:'#6f8379', marginTop:6}}>Date: {imageryDate}</div>
                </div>
              </div>

              {/* selected point card */}
              <div style={{position:'absolute', left:14, bottom:14, background:'rgba(255,255,255,0.96)', border:'1px solid #d3e1da', borderRadius:12, padding:'10px 12px', zIndex:500, minWidth:260, boxShadow:'0 8px 24px rgba(20,40,30,0.08)'}}>
                <div style={{fontSize:10, fontWeight:700, letterSpacing:'0.1em', color:'#6f8379', textTransform:'uppercase', marginBottom:4}}>Selected point</div>
                <div style={{fontSize:12, color:'#243b53', fontWeight:600}}>{selectedLabel}</div>
                <div style={{fontSize:11, color:'#2f7a57', marginTop:4, fontFamily:'ui-monospace, SFMono-Regular, monospace'}}>{lat.toFixed(5)}, {lon.toFixed(5)}</div>
              </div>
            </div>

            {/* FLOATING WINDOWS */}
            {openWindows.includes('summary') && (
              <Window title="Summary" onClose={()=>toggleWindow('summary')} style={{top:28,left:28,width:420}}>
                <div style={{display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:8, marginBottom:12}}>
                  <Metric label="NDVI (A)" value={result?fmt(result.periodA.mean):'—'} />
                  <Metric label="NDVI (B)" value={result?fmt(result.periodB.mean):'—'} />
                  <Metric label="Delta" value={result?.delta==null?'—':`${result.delta>0?'+':''}${result.delta.toFixed(3)}`} tone={result?.delta!=null && result.delta < -0.01 ? '#c0392b' : result?.delta!=null && result.delta>0.01 ? '#1f7a45' : '#243b53'} />
                </div>
                <div style={{fontSize:12, color:'#556b61', lineHeight:1.6, marginBottom:10}}>
                  {result ? <>Real MODIS NDVI (MOD13Q1) loaded for <b>{result.startDate}</b> to <b>{result.endDate}</b>. {result.points.length} valid points. Source: {result.source}.</> : 'Run NDVI to load real forest/vegetation signal for the selected point.'}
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
              <Window title="Monthly Forest Change" onClose={()=>toggleWindow('monthly')} style={{top:28,right:280,width:380}}>
                <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:8, marginBottom:10}}>
                  <Field label="Start date"><input type="date" value={startDate} onChange={e=>setStartDate(e.target.value)} style={inputStyle}/></Field>
                  <Field label="End date"><input type="date" value={endDate} onChange={e=>setEndDate(e.target.value)} style={inputStyle}/></Field>
                </div>
                <Field label="Preset location">
                  <select value={PRESETS.find((p) => p.lat === lat && p.lon === lon)?.name || "custom"} onChange={(e) => { const p = PRESETS.find((x) => x.name === e.target.value); if (p) { setLat(p.lat); setLon(p.lon); } }} style={inputStyle}>
                    <option value="custom">Custom (map click)</option>
                    {PRESETS.map((p) => <option key={p.name} value={p.name}>{p.name}</option>)}
                  </select>
                </Field>
                <div style={{display:'flex', gap:8, marginTop:10}}>
                  <button onClick={runObservation} disabled={loading} style={primaryBtn}>{loading?'Loading…':'Run NDVI'}</button>
                  <button onClick={runClimate} disabled={climateLoading} style={secondaryBtn}>{climateLoading?'Loading…':'Load climate'}</button>
                </div>
                <p style={{fontSize:11, color:'#6f8379', marginTop:10, lineHeight:1.5}}>Uses real MODIS NDVI (ORNL DAAC) and NASA POWER climate data for the selected coordinates. NDVI is a vegetation signal, not legal proof of deforestation.</p>
                {climateError && <div style={{marginTop:8,fontSize:11,color:'#a33'}}>{climateError}</div>}
                {climateSummary && <div style={{marginTop:10, fontSize:12, color:'#355246', background:'#f6faf8', border:'1px solid #dbe8e1', borderRadius:8, padding:8}}>Climate (NASA POWER): avg temp {climateSummary.avgT?.toFixed(1) ?? '—'}°C, avg precip {climateSummary.avgP?.toFixed(2) ?? '—'} mm/day ({climateSummary.count} days)</div>}
              </Window>
            )}

            {openWindows.includes('report') && (
              <Window title="Monthly Report" onClose={()=>toggleWindow('report')} style={{bottom:28,left:28,width:420}}>
                <div style={{fontSize:12, color:'#556b61', lineHeight:1.6}}>
                  <p style={{marginBottom:8}}><b>Location:</b> {selectedLabel}</p>
                  <p style={{marginBottom:8}}><b>Coordinates:</b> {lat.toFixed(5)}, {lon.toFixed(5)}</p>
                  <p style={{marginBottom:8}}><b>Period:</b> {startDate} to {endDate}</p>
                  <p style={{marginBottom:8}}><b>NDVI mean (A/B):</b> {result?fmt(result.periodA.mean):'—'} / {result?fmt(result.periodB.mean):'—'}</p>
                  <p style={{marginBottom:8}}><b>Delta (B-A):</b> {result?.delta==null?'—':result.delta.toFixed(4)}</p>
                  <p style={{marginBottom:8}}><b>Data source:</b> {result?.source || 'NASA GIBS / ORNL DAAC MODIS NDVI / NASA POWER'}</p>
                  <p style={{marginBottom:0}}><b>Limitation:</b> NDVI is an indicator of vegetation signal; clouds, seasonality, and mixed pixels can affect values. This is not an automated deforestation verdict.</p>
                </div>
                <div style={{display:'flex', gap:8, marginTop:12, flexWrap:'wrap'}}>
                  <button onClick={saveObservation} style={secondaryBtn}><Save size={13}/> Save observation</button>
                  <button onClick={()=>window.print()} style={secondaryBtn}><Download size={13}/> Print / Save PDF</button>
                  <button onClick={copyLink} style={secondaryBtn}><Copy size={13}/> Copy link</button>
                  <a href={`https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`} target="_blank" rel="noreferrer" style={{...secondaryBtn, textDecoration:'none'}}><Share2 size={13}/> Telegram</a>
                  <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`} target="_blank" rel="noreferrer" style={{...secondaryBtn, textDecoration:'none'}}><ExternalLink size={13}/> LinkedIn</a>
                </div>
                {!userId && <p style={{fontSize:11, color:'#8a6a3a', marginTop:8}}>Sign in to save reports/observations to your account.</p>}
              </Window>
            )}

            {openWindows.includes('audit') && (
              <Window title="Audit Log" onClose={()=>toggleWindow('audit')} style={{bottom:28,right:28,width:420}}>
                {!userId ? (
                  <div style={{fontSize:12, color:'#556b61'}}>Sign in to view saved observations, projects, and notes. <Link href="/auth/sign-in?next=/" style={{color:'#2f7a57', fontWeight:600}}>Sign in</Link></div>
                ) : (
                  <div style={{maxHeight:260, overflow:'auto'}}>
                    <div style={{fontSize:11, fontWeight:700, color:'#6f8379', marginBottom:6}}>Saved observations ({savedObservations.length})</div>
                    {savedObservations.length===0 && <div style={{fontSize:12,color:'#7a8a82', marginBottom:8}}>No saved observations yet.</div>}
                    {savedObservations.map(o=>(
                      <div key={o.id} style={{padding:'8px 0', borderBottom:'1px solid #edf2ef', fontSize:12}}>
                        <div style={{color:'#243b53', fontWeight:600}}>{o.title}</div>
                        <div style={{color:'#6f8379', fontSize:11}}>{o.start_date} → {o.end_date}</div>
                      </div>
                    ))}
                    <div style={{fontSize:11, fontWeight:700, color:'#6f8379', margin:'10px 0 6px'}}>Projects ({projects.length})</div>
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

            {openWindows.includes('events') && (
              <Window title="Real Events (NASA EONET)" onClose={()=>toggleWindow('events')} style={{top:78,left:460,width:420}}>
                <div style={{fontSize:12, color:'#556b61', lineHeight:1.6}}>
                  <p style={{marginTop:0, marginBottom:10}}>Live natural-event feed from NASA EONET. Click an event to move the map to its real coordinates.</p>
                  {eventsError && <div style={{padding:8, background:'#fff5f5', border:'1px solid #f2d6d6', borderRadius:8, color:'#a33', marginBottom:8}}>{eventsError}</div>}
                  {eventsLoading && <div style={{fontSize:12, color:'#6f8379'}}>Loading events…</div>}
                  {!eventsLoading && events.length === 0 && !eventsError && <div style={{fontSize:12, color:'#6f8379'}}>No events loaded yet. Press “Find events”.</div>}
                  <div style={{maxHeight:260, overflow:'auto', display:'grid', gap:8}}>
                    {events.map(ev => (
                      <button key={ev.id} onClick={()=>{ setLat(ev.lat); setLon(ev.lon); }} style={{textAlign:'left', padding:10, border:'1px solid #dbe8e1', background:'#f8fbf9', borderRadius:10, cursor:'pointer'}}>
                        <div style={{fontSize:12, fontWeight:700, color:'#244235'}}>{ev.title}</div>
                        <div style={{fontSize:11, color:'#6f8379', marginTop:2}}>{ev.category}{ev.date ? ` · ${new Date(ev.date).toLocaleDateString()}` : ''}</div>
                        <div style={{fontSize:11, color:'#2f7a57', marginTop:4, fontFamily:'ui-monospace, SFMono-Regular, monospace'}}>{ev.lat.toFixed(3)}, {ev.lon.toFixed(3)}</div>
                      </button>
                    ))}
                  </div>
                  <div style={{marginTop:10, fontSize:10, color:'#7a8a82'}}>Source: NASA EONET v3 (open natural events). Links/coordinates are provided by source.</div>
                </div>
              </Window>
            )}

            {openWindows.includes('error') && (
              <Window title="Error Report" onClose={()=>toggleWindow('error')} style={{top:120,left:460,width:340}}>
                <div style={{fontSize:12, color:'#556b61', lineHeight:1.6}}>
                  {error || climateError || workspaceMsg ? (
                    <div style={{display:'grid', gap:8}}>
                      {error && <div style={{padding:8, background:'#fff5f5', border:'1px solid #f2d6d6', borderRadius:8, color:'#a33'}}><b>NDVI:</b> {error}</div>}
                      {climateError && <div style={{padding:8, background:'#fff5f5', border:'1px solid #f2d6d6', borderRadius:8, color:'#a33'}}><b>Climate:</b> {climateError}</div>}
                      {workspaceMsg && <div style={{padding:8, background:'#f6faf8', border:'1px solid #dbe8e1', borderRadius:8, color:'#355246'}}>{workspaceMsg}</div>}
                    </div>
                  ) : (
                    <div style={{padding:10, background:'#f6faf8', border:'1px solid #dbe8e1', borderRadius:8, color:'#4f6a5d'}}>No active errors. System status: map ready, NDVI/climate endpoints available when requested.</div>
                  )}
                </div>
              </Window>
            )}

            {openWindows.includes('settings') && (
              <Window title="Setting" onClose={()=>toggleWindow('settings')} style={{top:80,left:300,width:420}}>
                <div style={{display:'grid', gap:10}}>
                  <Field label="Project (save notes to)">
                    <select value={selectedProjectId} onChange={e=>setSelectedProjectId(e.target.value)} style={inputStyle}>
                      <option value="">No project</option>
                      {projects.map(p=><option key={p.id} value={p.id}>{p.title}</option>)}
                    </select>
                  </Field>
                  <Field label="New project">
                    <div style={{display:'flex', gap:8}}>
                      <input value={newProjectTitle} onChange={e=>setNewProjectTitle(e.target.value)} placeholder="Project title" style={{...inputStyle, flex:1}} />
                      <button onClick={createProject} style={secondaryBtn}><Plus size={13}/>Add</button>
                    </div>
                  </Field>
                  <Field label="Quick note">
                    <textarea value={newNote} onChange={e=>setNewNote(e.target.value)} placeholder="Write a research note..." style={{...inputStyle, minHeight:70, resize:'vertical'}} />
                  </Field>
                  <div style={{display:'flex', gap:8, flexWrap:'wrap'}}>
                    <button onClick={addNote} style={secondaryBtn}><Save size={13}/> Save note</button>
                    <button onClick={saveLocation} style={secondaryBtn}><MapIcon size={13}/> Save location</button>
                    {!userId && <Link href="/auth/sign-in?next=/" style={{...secondaryBtn, textDecoration:'none', display:'inline-flex', alignItems:'center', gap:6}}><LogIn size={13}/> Sign in</Link>}
                  </div>
                  <div style={{fontSize:11, color:'#6f8379', lineHeight:1.5}}>
                    Real services: Leaflet map, NASA GIBS imagery, ORNL DAAC MODIS NDVI, NASA POWER climate, Supabase auth/storage. No fake alerts/measurements.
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

function Window({ title, onClose, children, style }: { title: string; onClose: () => void; children: React.ReactNode; style: React.CSSProperties }) {
  return (
    <div style={{position:'absolute', zIndex:700, background:'rgba(255,255,255,0.98)', border:'1px solid #d3e1da', borderRadius:14, boxShadow:'0 14px 36px rgba(20,40,30,0.14)', minWidth:280, maxWidth:'calc(100% - 32px)', ...style}}>
      <div style={{display:'flex', alignItems:'center', justifyContent:'space-between', gap:10, padding:'10px 12px', borderBottom:'1px solid #e6eeea', cursor:'default'}}>
        <div style={{display:'flex', alignItems:'center', gap:8, fontSize:13, fontWeight:700, color:'#244235'}}><span style={{width:8,height:8,borderRadius:99,background:'#6fb08f'}} />{title}</div>
        <button onClick={onClose} style={{border:'none', background:'transparent', color:'#6f8379', cursor:'pointer', padding:4}} aria-label="Close"><X size={15}/></button>
      </div>
      <div style={{padding:12}}>{children}</div>
    </div>
  );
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
