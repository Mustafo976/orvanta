"use client";

import { ACCOUNTS_ENABLED } from "@/lib/config";

// Research tools: NDVI, climate, report, journal, errors and account workspace.
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Map as MapIcon, Download, Plus, Save, Trash2, LogIn, Share2, Copy, ExternalLink } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, ReferenceLine } from "recharts";
import { createClient } from "@/lib/supabase/client";
import { useI18n } from "@/components/i18n/LocaleProvider";
type NdviPoint = { date: string; ndvi: number };
type NdviResult = {
  lat: number; lon: number; product: string; band: string; startDate: string; endDate: string;
  points: NdviPoint[];
  periodA: { label: string; mean: number | null; count: number };
  periodB: { label: string; mean: number | null; count: number };
  delta: number | null; source: string; sourceUrl: string; rejected?: number; incomplete?: boolean;
};
type SavedObservation = { id: string; title: string; region_name: string; lat: number; lon: number; start_date: string; end_date: string; source: string; result_summary: Record<string, unknown>; created_at: string };
type SavedLocation = { id: string; name: string; lat: number; lon: number; notes: string | null; created_at: string };
type Project = { id: string; title: string; description: string | null; status: string; region_name: string | null; updated_at: string };


function fmt(v: number | null) { if (v === null || Number.isNaN(v)) return "—"; return v.toFixed(3); }

export type ResearchPanelId = "summary" | "monthly" | "report" | "audit" | "error" | "settings";

export function useResearch({ userId, lat, lon, placeName, imageryDate, activeLayers, notify }: {
  userId: string | null; lat: number; lon: number; placeName: string; imageryDate: string; activeLayers: string[]; notify: (msg: string) => void;
}) {
  const { t } = useI18n();
  const tr = useCallback((key: string, vars?: Record<string, string | number>) => t(key, vars), [t]);
  const lastYear = new Date().getFullYear() - 1;
  const [startDate, setStartDate] = useState(() => (typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("start")) || `${lastYear}-01-01`);
  const [endDate, setEndDate] = useState(() => (typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("end")) || `${lastYear}-12-31`);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<NdviResult | null>(null);
  const [climateLoading, setClimateLoading] = useState(false);
  const [climateError, setClimateError] = useState<string | null>(null);
  const [climate, setClimate] = useState<{date:string;t2m:number|null;precip:number|null}[] | null>(null);
  const [savedObservations, setSavedObservations] = useState<SavedObservation[]>([]);
  const [savedLocations, setSavedLocations] = useState<SavedLocation[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [newProjectTitle, setNewProjectTitle] = useState("");
  const [newNote, setNewNote] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [lastMessage, setLastMessage] = useState<string | null>(null);
  const setWorkspaceMsg = useCallback((msg: string) => { setLastMessage(msg); notify(msg); }, [notify]);
  const selectedLabel = placeName || `${lat.toFixed(4)}, ${lon.toFixed(4)}`;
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
  const runObservation = async () => {
    setLoading(true); setError(null);
    try {
      const earliest = new Date(Date.parse(endDate) - 365 * 86400000).toISOString().slice(0, 10);
      const params = new URLSearchParams({ lat: lat.toFixed(4), lon: lon.toFixed(4), startDate: startDate < earliest ? earliest : startDate, endDate });
      const res = await fetch(`/api/ndvi?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || tr("workspace.requestFailed"));
      setResult(data);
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

  const chartData = useMemo(() => (result?.points || []).map((p) => ({ ...p, ndvi: Number(p.ndvi.toFixed(4)) })), [result]);
  const climateSummary = useMemo(() => {
    if (!climate?.length) return null;
    const tvals = climate.map(p=>p.t2m).filter((v):v is number=>v!==null);
    const pvals = climate.map(p=>p.precip).filter((v):v is number=>v!==null);
    const avg = (a:number[])=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
    return { avgT: avg(tvals), avgP: avg(pvals), count: climate.length };
  }, [climate]);

  const shareUrl = typeof window !== "undefined"
    ? `${window.location.origin}/?lat=${lat.toFixed(2)}&lon=${lon.toFixed(2)}&date=${imageryDate}&start=${startDate}&end=${endDate}`
    : "";
  const shareText = tr("workspace.shareText", { place: selectedLabel, lat: lat.toFixed(4), lon: lon.toFixed(4), start: startDate, end: endDate });
  const copyLink = async () => { try { await navigator.clipboard.writeText(shareUrl); setWorkspaceMsg(tr("workspace.linkCopied")); } catch { setWorkspaceMsg(tr("workspace.linkCopyFailed")); } };

  return {
    userId, lat, lon, selectedLabel, startDate, setStartDate, endDate, setEndDate, loading, error, result, climateLoading, climateError,
    climateSummary, chartData, savedObservations, savedLocations, projects, newProjectTitle, setNewProjectTitle, newNote, setNewNote,
    selectedProjectId, setSelectedProjectId, lastMessage, runObservation, runClimate, saveLocation, saveObservation, createProject,
    addNote, deleteProject, shareUrl, shareText, copyLink,
  };
}

export function ResearchPanel({ id, research }: { id: ResearchPanelId; research: ReturnType<typeof useResearch> }) {
  const { t } = useI18n();
  const tr = (key: string, vars?: Record<string, string | number>) => t(key, vars);
  const {
    userId, lat, lon, selectedLabel, startDate, setStartDate, endDate, setEndDate, loading, error, result, climateLoading, climateError,
    climateSummary, chartData, savedObservations, projects, newProjectTitle, setNewProjectTitle, newNote, setNewNote,
    selectedProjectId, setSelectedProjectId, lastMessage: workspaceMsg, runObservation, runClimate, saveLocation, saveObservation, createProject,
    addNote, deleteProject, shareUrl, shareText, copyLink,
  } = research;
  if (id === "summary") return (
    <>
                <button onClick={runObservation} disabled={loading} style={{...primaryBtn, width:'100%', marginBottom:12}}>{loading?tr('common.loading'):tr('workspace.runNdvi')}</button>
                {loading && <p style={{fontSize:12, color:'#8a6a3a', marginBottom:10}}>{tr('g.ndviWait')}</p>}
                <div style={{display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:8, marginBottom:12}}>
                  <Metric label={tr("workspace.ndviA")} value={result?fmt(result.periodA.mean):'—'} />
                  <Metric label={tr("workspace.ndviB")} value={result?fmt(result.periodB.mean):'—'} />
                  <Metric label={tr("workspace.delta")} value={result?.delta==null?'—':`${result.delta>0?'+':''}${result.delta.toFixed(3)}`} tone={result?.delta!=null && result.delta < -0.01 ? '#c0392b' : result?.delta!=null && result.delta>0.01 ? '#1f7a45' : '#243b53'} />
                </div>
                <div style={{fontSize:12, color:'#556b61', lineHeight:1.6, marginBottom:10}}>
                  {!result ? tr('workspace.resultEmpty') : !result.points.length ? tr('g.ndviNone') : <>{result.startDate} – {result.endDate}. {tr('g.ndviStats', { count: result.points.length, rejected: result.rejected ?? 0 })} {result.source}</>}
                </div>
                {result?.incomplete && <p style={{fontSize:12, color:'#a33', marginBottom:10}}>{tr('g.ndviGaps')}</p>}
                {result && !result.incomplete && result.delta === null && result.points.length > 0 && <p style={{fontSize:12, color:'#8a6a3a', marginBottom:10}}>{tr('g.ndviFew')}</p>}
                <p style={{fontSize:11, color:'#6f8379', lineHeight:1.5, marginBottom:10}}>{tr('g.ndviMethod')}</p>
                {!!result?.points.length && (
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
    </>
  );
  if (id === "monthly") return (
    <>
                <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:8, marginBottom:10}}>
                  <Field label={tr("workspace.startDate")}><input type="date" value={startDate} onChange={e=>setStartDate(e.target.value)} style={inputStyle}/></Field>
                  <Field label={tr("workspace.endDate")}><input type="date" value={endDate} onChange={e=>setEndDate(e.target.value)} style={inputStyle}/></Field>
                </div>
                
                <div style={{display:'flex', gap:8, marginTop:10}}>
                  <button onClick={runObservation} disabled={loading} style={primaryBtn}>{loading?tr('common.loading'):tr('workspace.runNdvi')}</button>
                  <button onClick={runClimate} disabled={climateLoading} style={secondaryBtn}>{climateLoading?t('common.loading'):t('workspace.loadClimate')}</button>
                </div>
                <p style={{fontSize:11, color:'#6f8379', marginTop:10, lineHeight:1.5}}>{tr("workspace.ndviDisclaimer")}</p>
                {climateError && <div style={{marginTop:8,fontSize:11,color:'#a33'}}>{climateError}</div>}
                {climateSummary && <div style={{marginTop:10, fontSize:12, color:'#355246', background:'#f6faf8', border:'1px solid #dbe8e1', borderRadius:8, padding:8}}>{tr('workspace.climateSummary', { avgT: climateSummary.avgT?.toFixed(1) ?? '—', avgP: climateSummary.avgP?.toFixed(2) ?? '—', days: climateSummary.count })}</div>}
    </>
  );
  if (id === "report") return (
    <>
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
                  {ACCOUNTS_ENABLED && <button onClick={saveObservation} style={secondaryBtn}><Save size={13}/> {tr('workspace.saveObservation')}</button>}
                  <button onClick={()=>window.print()} style={secondaryBtn}><Download size={13}/> {tr("workspace.printPdf")}</button>
                  <button onClick={copyLink} style={secondaryBtn}><Copy size={13}/> {tr("workspace.copyLink")}</button>
                  <a href={`https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`} target="_blank" rel="noreferrer" style={{...secondaryBtn, textDecoration:'none'}}><Share2 size={13}/> {tr('workspace.telegram')}</a>
                  <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`} target="_blank" rel="noreferrer" style={{...secondaryBtn, textDecoration:'none'}}><ExternalLink size={13}/> {tr('workspace.linkedin')}</a>
                  <button onClick={copyLink} style={secondaryBtn}><Share2 size={13}/> {tr('workspace.copyForInstagram')}</button>
                </div>
                <p style={{fontSize:11, color:'#6f8379', marginTop:8}}>{tr('workspace.shareNote')}</p>
                {ACCOUNTS_ENABLED && !userId && <p style={{fontSize:11, color:'#8a6a3a', marginTop:8}}>{tr("workspace.signInToSaveReports")}</p>}
    </>
  );
  if (id === "audit") return (
    <>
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
    </>
  );
  if (id === "error") return (
    <>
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
    </>
  );
  return (
    <>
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
    </>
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
