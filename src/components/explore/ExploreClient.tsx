"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import { Search, Loader2, Info, Bookmark, BookmarkCheck, AlertTriangle } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, ReferenceLine } from "recharts";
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

const PRESETS = [
  { name: "Aral Sea region, Uzbekistan", lat: 44.5, lon: 59.5 },
  { name: "Amazon (Rondônia), Brazil", lat: -9.5, lon: -63.0 },
  { name: "Tashkent region, Uzbekistan", lat: 41.2995, lon: 69.2401 },
  { name: "California Central Valley, USA", lat: 36.6, lon: -119.6 },
  { name: "Nile Delta, Egypt", lat: 30.8, lon: 31.0 },
];

const LAYERS = [
  { id: "truecolor", name: "True Color (MODIS)", url: "https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_Terra_CorrectedReflectance_TrueColor/default/2024-06-01/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg", attribution: "NASA GIBS / MODIS Terra", opacity: 1 },
  { id: "ndvi", name: "NDVI (MODIS, 8-day)", url: "https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_Terra_NDVI_8Day/default/2024-06-01/GoogleMapsCompatible_Level9/{z}/{y}/{x}.png", attribution: "NASA GIBS / MODIS Terra NDVI", opacity: 0.85 },
  { id: "viirs", name: "True Color (VIIRS)", url: "https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_NOAA20_CorrectedReflectance_TrueColor/default/2024-06-01/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg", attribution: "NASA GIBS / VIIRS NOAA-20", opacity: 1 },
];

function fmtNdvi(v: number | null) {
  if (v === null || Number.isNaN(v)) return "—";
  return v.toFixed(3);
}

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
  const [layerId, setLayerId] = useState("truecolor");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<NdviResult | null>(initialResult);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  const layer = LAYERS.find((l) => l.id === layerId) || LAYERS[0];

  const runObservation = async () => {
    setLoading(true);
    setError(null);
    setSaved(false);
    setSaveMsg(null);
    try {
      const params = new URLSearchParams({ lat: String(lat), lon: String(lon), startDate, endDate });
      const res = await fetch(`/api/ndvi?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Request failed");
      setResult(data);
      setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load observation.");
      setResult(null);
    } finally {
      setLoading(false);
    }
  };


  const applyCoords = () => {
    const la = parseFloat(latInput);
    const lo = parseFloat(lonInput);
    if (Number.isFinite(la) && Number.isFinite(lo) && la >= -60 && la <= 80 && lo >= -180 && lo <= 180) {
      setLat(la); setLon(lo);
    } else {
      setError("Coordinates out of range. Latitude -60 to 80, longitude -180 to 180.");
    }
  };

  const onMapClick = (la: number, lo: number) => {
    const rla = Math.round(la * 10000) / 10000;
    const rlo = Math.round(lo * 10000) / 10000;
    setLat(rla); setLon(rlo);
    setLatInput(String(rla)); setLonInput(String(rlo));
  };

  const didAutoRun = useRef(false);
  useEffect(() => {
    if (didAutoRun.current) return;
    didAutoRun.current = true;
    const id = window.setTimeout(() => {
      // Auto-load a one-year observation for a fast first result.
      const initLa = Number.isFinite(initLat) ? initLat : 41.2995;
      const initLo = Number.isFinite(initLon) ? initLon : 69.2401;
      const params = new URLSearchParams({ lat: String(initLa), lon: String(initLo), startDate: "2023-01-01", endDate: "2023-12-31" });
      setLoading(true);
      fetch(`/api/ndvi?${params.toString()}`)
        .then((r) => r.json())
        .then((data) => { if (data.points) setResult(data); else setError(data.error || "Could not load observation."); })
        .catch(() => setError("Could not load observation."))
        .finally(() => setLoading(false));
    }, 0);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const chartData = useMemo(() => (result?.points || []).map((p) => ({ ...p, ndvi: Number(p.ndvi.toFixed(4)) })), [result]);

  const saveObservation = async () => {
    if (!userId) {
      setSaveMsg("Sign in to save observations to your account.");
      return;
    }
    if (!result) return;
    setSaving(true);
    setSaveMsg(null);
    try {
      const supabase = createClient();
      const title = `NDVI observation at ${lat.toFixed(4)}, ${lon.toFixed(4)}`;
      const { error } = await supabase.from("saved_observations").insert({
        user_id: userId,
        title,
        category_slug: "forest-change",
        region_name: PRESETS.find((p) => p.lat === lat && p.lon === lon)?.name || `Custom location (${lat.toFixed(4)}, ${lon.toFixed(4)})`,
        lat, lon,
        start_date: startDate,
        end_date: endDate,
        source: result.source,
        parameters: { product: result.product, band: result.band },
        result_summary: { periodA: result.periodA, periodB: result.periodB, delta: result.delta, pointCount: result.points.length },
      });
      if (error) throw error;
      setSaved(true);
      setSaveMsg("Observation saved to your account.");
    } catch (e) {
      setSaveMsg(e instanceof Error ? e.message : "Could not save observation.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-[#060d18]">
      <section className="bg-[#071425] text-[#eef3f8] py-14 md:py-20">
        <div className="container-shell">
          <p className="eyebrow mb-5">Explore Earth</p>
          <h1 className="font-serif text-[38px] md:text-[56px] leading-[1.1] mb-5 max-w-4xl">Observe change from orbit.</h1>
          <p className="text-[17px] leading-8 text-[#c5d7e8] max-w-2xl">
            Select a location and time range to examine real satellite-derived vegetation signals (NDVI). Results show measured values, source, and limitations.
          </p>
        </div>
      </section>

      <div className="container-shell py-8">
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Controls */}
          <div className="xl:col-span-4 space-y-5">
            <div className="bg-[rgba(16,30,50,0.72)] backdrop-blur border border-[rgba(127,212,230,0.14)] p-6">
              <h2 className="font-serif text-[22px] text-[#eef3f8] mb-5">Observation settings</h2>

              <div className="mb-5">
                <label className="field-label">Preset location</label>
                <select
                  className="field-input"
                  value={PRESETS.find((p) => p.lat === lat && p.lon === lon)?.name || "custom"}
                  onChange={(e) => {
                    const p = PRESETS.find((x) => x.name === e.target.value);
                    if (p) { setLat(p.lat); setLon(p.lon); setLatInput(String(p.lat)); setLonInput(String(p.lon)); }
                  }}
                >
                  <option value="custom">Custom coordinates</option>
                  {PRESETS.map((p) => <option key={p.name} value={p.name}>{p.name}</option>)}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="field-label">Latitude</label>
                  <input className="field-input" value={latInput} onChange={(e) => setLatInput(e.target.value)} placeholder="e.g. 41.2995" />
                </div>
                <div>
                  <label className="field-label">Longitude</label>
                  <input className="field-input" value={lonInput} onChange={(e) => setLonInput(e.target.value)} placeholder="e.g. 69.2401" />
                </div>
              </div>
              <button onClick={applyCoords} className="text-[12px] font-semibold tracking-[0.06em] uppercase text-[#eef3f8] border-b border-[#D7B875] pb-0.5 mb-6">
                Apply coordinates
              </button>

              <div className="grid grid-cols-2 gap-4 mb-5">
                <div>
                  <label className="field-label">Start date</label>
                  <input type="date" className="field-input" value={startDate} onChange={(e) => setStartDate(e.target.value)} min="2000-02-18" max={endDate} />
                </div>
                <div>
                  <label className="field-label">End date</label>
                  <input type="date" className="field-input" value={endDate} onChange={(e) => setEndDate(e.target.value)} min={startDate} max="2026-12-31" />
                </div>
              </div>

              <div className="mb-6">
                <label className="field-label">Map layer (NASA GIBS)</label>
                <select className="field-input" value={layerId} onChange={(e) => setLayerId(e.target.value)}>
                  {LAYERS.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
              </div>

              <button onClick={runObservation} disabled={loading} className="btn-primary w-full justify-center">
                {loading ? <><Loader2 size={16} className="animate-spin" /> Loading observation…</> : <><Search size={16} /> Run observation</>}
              </button>
              <p className="mt-4 text-[12px] leading-6 text-[#93a8bc]">
                Tip: click the map to set coordinates. NDVI data is fetched from NASA/ORNL DAAC MODIS MOD13Q1 for the selected point.
              </p>
            </div>

            <div className="bg-[#071425] text-[#eef3f8] p-6">
              <div className="flex items-center gap-2 mb-3">
                <Info size={16} className="text-[#d7b875]" />
                <h3 className="text-[12px] font-bold tracking-[0.14em] uppercase text-[#d7b875]">How to read this</h3>
              </div>
              <p className="text-[13px] leading-7 text-[#C5D5E3]">
                NDVI (Normalized Difference Vegetation Index) ranges roughly from -0.2 to 1.0 for land. Higher values generally indicate denser green vegetation. Values near 0 can indicate bare soil or sparse vegetation; negative values often indicate water. A change in NDVI is a signal of surface change—not proof of a specific cause.
              </p>
            </div>
          </div>

          {/* Map */}
          <div className="xl:col-span-8">
            <div className="bg-[rgba(16,30,50,0.72)] backdrop-blur border border-[rgba(127,212,230,0.14)]">
              <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-[rgba(127,212,230,0.1)] flex-wrap">
                <div>
                  <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#93a8bc]">Map view</p>
                  <p className="text-[14px] text-[#eef3f8] mt-1">{layer.name} <span className="text-[#93a8bc]">· click to select location</span></p>
                </div>
                <div className="text-[12px] text-[#9ab0c5] font-mono">
                  {lat.toFixed(4)}, {lon.toFixed(4)}
                </div>
              </div>
              <div className="h-[420px] md:h-[560px] min-h-[420px]">
                <MapView lat={lat} lon={lon} onMapClick={onMapClick} tileUrl={layer.url} tileAttribution={layer.attribution} tileOpacity={layer.opacity} />
              </div>
              <div className="px-5 py-3 border-t border-[rgba(127,212,230,0.1)] flex flex-wrap gap-x-6 gap-y-2 text-[11px] text-[#93a8bc]">
                <span><span className="text-[#8fa4b8]">Layer source:</span> {layer.attribution}</span>
                <span><span className="text-[#8fa4b8]">Basemap:</span> © OpenStreetMap contributors</span>
                <span><span className="text-[#8fa4b8]">GIBS date:</span> 2024-06-01 (context imagery)</span>
              </div>
            </div>
          </div>
        </div>

        {/* Results */}
        <div ref={resultRef} className="mt-8 space-y-6">
          {error && (
            <div className="bg-[rgba(120,40,35,0.18)] border border-[rgba(220,120,110,0.25)] p-5 flex gap-3 text-[#f2b8b1]">
              <AlertTriangle size={18} className="shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[14px] mb-1">Observation could not be completed</p>
                <p className="text-[14px] leading-7">{error}</p>
              </div>
            </div>
          )}

          {result && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="bg-[rgba(16,30,50,0.72)] backdrop-blur border border-[rgba(127,212,230,0.14)] p-6">
                  <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#93a8bc] mb-2">Mean NDVI (Period A)</p>
                  <p className="font-serif text-[36px] text-[#eef3f8]">{fmtNdvi(result.periodA.mean)}</p>
                  <p className="text-[12px] text-[#93a8bc] mt-2 leading-5">{result.periodA.label}</p>
                  <p className="text-[12px] text-[#8fa4b8] mt-1">{result.periodA.count} observations</p>
                </div>
                <div className="bg-[rgba(16,30,50,0.72)] backdrop-blur border border-[rgba(127,212,230,0.14)] p-6">
                  <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#93a8bc] mb-2">Mean NDVI (Period B)</p>
                  <p className="font-serif text-[36px] text-[#eef3f8]">{fmtNdvi(result.periodB.mean)}</p>
                  <p className="text-[12px] text-[#93a8bc] mt-2 leading-5">{result.periodB.label}</p>
                  <p className="text-[12px] text-[#8fa4b8] mt-1">{result.periodB.count} observations</p>
                </div>
                <div className="bg-[rgba(16,30,50,0.72)] backdrop-blur border border-[rgba(127,212,230,0.14)] p-6">
                  <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#93a8bc] mb-2">Change (B − A)</p>
                  <p className={`font-serif text-[36px] ${result.delta !== null && result.delta < -0.01 ? "text-[#A44A3F]" : result.delta !== null && result.delta > 0.01 ? "text-[#3E7B57]" : "text-[#eef3f8]"}`}>
                    {result.delta !== null ? (result.delta > 0 ? "+" : "") + result.delta.toFixed(3) : "—"}
                  </p>
                  <p className="text-[12px] text-[#93a8bc] mt-2 leading-5">
                    {result.delta === null ? "Insufficient data" : Math.abs(result.delta) < 0.01 ? "Small / near-stable signal" : result.delta < 0 ? "Lower mean NDVI in later period" : "Higher mean NDVI in later period"}
                  </p>
                </div>
                <div className="bg-[rgba(16,30,50,0.72)] backdrop-blur border border-[rgba(127,212,230,0.14)] p-6">
                  <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#93a8bc] mb-2">Observations</p>
                  <p className="font-serif text-[36px] text-[#eef3f8]">{result.points.length}</p>
                  <p className="text-[12px] text-[#93a8bc] mt-2 leading-5">MODIS 16-day composites at selected point</p>
                  <p className="text-[12px] text-[#8fa4b8] mt-1">250 m product</p>
                </div>
              </div>

              <div className="bg-[rgba(16,30,50,0.72)] backdrop-blur border border-[rgba(127,212,230,0.14)] p-6 md:p-8">
                <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-6">
                  <div>
                    <p className="eyebrow eyebrow-dark mb-3">Time series</p>
                    <h2 className="font-serif text-[28px] text-[#eef3f8]">NDVI over time</h2>
                    <p className="text-[14px] text-[#9ab0c5] mt-2">Each point is a MOD13Q1 16-day composite value (scaled from raw product value × 0.0001).</p>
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
                <div className="h-[340px] md:h-[420px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="4 4" stroke="#E3E7EB" />
                      <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#6A7C8D" }} tickMargin={10} minTickGap={40} />
                      <YAxis domain={[-0.2, 1]} tick={{ fontSize: 11, fill: "#6A7C8D" }} tickMargin={8} />
                      <Tooltip contentStyle={{ fontSize: 12, border: "1px solid #D9E1E8", borderRadius: 0 }} formatter={(v) => [Number(v ?? 0).toFixed(4), "NDVI"]} labelFormatter={(l) => `Date: ${l}`} />
                      <ReferenceLine y={0} stroke="#B8C6D2" />
                      <Line type="monotone" dataKey="ndvi" stroke="#2F7D5C" strokeWidth={2} dot={false} activeDot={{ r: 4, fill: "#D7B875" }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-[rgba(16,30,50,0.72)] backdrop-blur border border-[rgba(127,212,230,0.14)] p-6 md:p-8">
                  <h3 className="font-serif text-[22px] text-[#eef3f8] mb-4">Methodology</h3>
                  <ol className="space-y-3 text-[14px] leading-7 text-[#b7c9da] list-decimal pl-5">
                    <li>Selected point: <span className="font-mono text-[13px]">{result.lat.toFixed(4)}, {result.lon.toFixed(4)}</span>.</li>
                    <li>Requested MODIS {result.product} NDVI values from ORNL DAAC MODIS/VIIRS Subset API for {result.startDate} to {result.endDate}.</li>
                    <li>Converted raw NDVI integers using MODIS scale factor (× 0.0001).</li>
                    <li>Excluded fill/invalid values. Split observations into two chronological periods and computed mean NDVI for each.</li>
                    <li>Displayed the measured time series and period comparison. No causal claim is made.</li>
                  </ol>
                </div>
                <div className="bg-[rgba(16,30,50,0.72)] backdrop-blur border border-[rgba(127,212,230,0.14)] p-6 md:p-8">
                  <h3 className="font-serif text-[22px] text-[#eef3f8] mb-4">Limitations & source</h3>
                  <ul className="space-y-3 text-[14px] leading-7 text-[#b7c9da]">
                    <li className="flex gap-3"><span className="text-[#d7b875] mt-0.5">—</span><span>NDVI is a vegetation-signal indicator, not a direct measure of forest area, biomass, or cause of change.</span></li>
                    <li className="flex gap-3"><span className="text-[#d7b875] mt-0.5">—</span><span>MODIS 250 m pixels mix land covers; small features may be blurred or missed.</span></li>
                    <li className="flex gap-3"><span className="text-[#d7b875] mt-0.5">—</span><span>Cloud, snow, smoke, seasonality, and sensor/view angle can affect values. Averages can hide within-period variation.</span></li>
                    <li className="flex gap-3"><span className="text-[#d7b875] mt-0.5">—</span><span><span className="font-semibold text-[#eef3f8]">Source:</span> {result.source}.</span></li>
                  </ul>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
