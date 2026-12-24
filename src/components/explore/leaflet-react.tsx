"use client";

// The few pieces of React glue the map needs, written directly on Leaflet (BSD-2-Clause).
import { createContext, useContext, useEffect, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from "react";
import { createPortal } from "react-dom";
import L from "leaflet";

const MapContext = createContext<L.Map | null>(null);
const LayerContext = createContext<L.Layer | null>(null);

export function useMap(): L.Map {
  const map = useContext(MapContext);
  if (!map) throw new Error("useMap must be used inside MapContainer");
  return map;
}

export function useMapEvents(handlers: L.LeafletEventHandlerFnMap) {
  const map = useMap();
  useEffect(() => {
    map.on(handlers);
    return () => { map.off(handlers); };
  });
  return map;
}

export function MapContainer({ children, className, center, zoom, ref, ...options }: L.MapOptions & { children?: ReactNode; className?: string; ref?: Ref<L.Map | null> }) {
  const element = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<L.Map | null>(null);
  const first = useRef({ ...options, center, zoom });
  useEffect(() => {
    const created = L.map(element.current!, first.current);
    setMap(created);
    return () => { setMap(null); created.remove(); };
  }, []);
  useImperativeHandle<L.Map | null, L.Map | null>(ref, () => map, [map]);
  return (
    <div ref={element} className={className}>
      {map && <MapContext.Provider value={map}>{children}</MapContext.Provider>}
    </div>
  );
}

/** Adds a layer to the map, removes it again and hands it to the children. */
function useLayer<T extends L.Layer>(create: () => T, deps: unknown[]) {
  const map = useMap();
  const [layer, setLayer] = useState<T | null>(null);
  useEffect(() => {
    const created = create();
    created.addTo(map);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- children need the layer itself
    setLayer(created);
    return () => { created.remove(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- recreated only when these change
  }, [map, ...deps]);
  return layer;
}

export function ZoomControl({ position }: { position: L.ControlPosition }) {
  const map = useMap();
  useEffect(() => {
    const control = L.control.zoom({ position }).addTo(map);
    return () => { control.remove(); };
  }, [map, position]);
  return null;
}

export function TileLayer({ url, opacity = 1, ...options }: L.TileLayerOptions & { url: string }) {
  const layer = useLayer(() => L.tileLayer(url, { ...options, opacity }), [url, options.attribution, options.maxNativeZoom, options.zIndex]);
  useEffect(() => { layer?.setOpacity(opacity); }, [layer, opacity]);
  return null;
}

export function ImageOverlay({ url, bounds, ...options }: L.ImageOverlayOptions & { url: string; bounds: L.LatLngBoundsExpression }) {
  useLayer(() => L.imageOverlay(url, bounds, options), [url, JSON.stringify(bounds), options.opacity, options.zIndex]);
  return null;
}

export function Marker({ position, icon, children, interactive = true, zIndexOffset = 0 }: L.MarkerOptions & { position: L.LatLngExpression; children?: ReactNode }) {
  const layer = useLayer(() => L.marker(position, { ...(icon && { icon }), interactive, zIndexOffset }), [interactive, zIndexOffset]);
  const at = JSON.stringify(position), look = JSON.stringify(icon?.options);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- compared by value
  useEffect(() => { layer?.setLatLng(position); }, [layer, at]);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- compared by value
  useEffect(() => { if (icon) layer?.setIcon(icon); }, [layer, look]);
  return layer ? <LayerContext.Provider value={layer}>{children}</LayerContext.Provider> : null;
}

type PathProps = { pathOptions?: L.PathOptions; interactive?: boolean; bubblingMouseEvents?: boolean; children?: ReactNode };

function usePath<T extends L.Path>(create: () => T, shape: string, pathOptions: L.PathOptions | undefined, update: (layer: T) => void, interactive: boolean) {
  const layer = useLayer(create, [interactive]);
  const style = JSON.stringify(pathOptions);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- compared by value
  useEffect(() => { if (layer) update(layer); }, [layer, shape]);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- compared by value
  useEffect(() => { if (pathOptions) layer?.setStyle(pathOptions); }, [layer, style]);
  return layer;
}

export function CircleMarker({ center, radius, pathOptions, interactive = true, bubblingMouseEvents = true, children }: PathProps & { center: L.LatLngExpression; radius?: number }) {
  const layer = usePath(() => L.circleMarker(center, { ...pathOptions, radius, interactive, bubblingMouseEvents }), JSON.stringify([center, radius]), pathOptions,
    (l) => { l.setLatLng(center); if (radius) l.setRadius(radius); }, interactive);
  return layer ? <LayerContext.Provider value={layer}>{children}</LayerContext.Provider> : null;
}

export function Polyline({ positions, pathOptions, interactive = true }: PathProps & { positions: L.LatLngExpression[] | L.LatLngExpression[][] }) {
  usePath(() => L.polyline(positions, { ...pathOptions, interactive }), JSON.stringify(positions), pathOptions, (l) => l.setLatLngs(positions), interactive);
  return null;
}

export function Polygon({ positions, pathOptions, interactive = true }: PathProps & { positions: L.LatLngExpression[] | L.LatLngExpression[][] }) {
  usePath(() => L.polygon(positions, { ...pathOptions, interactive }), JSON.stringify(positions), pathOptions, (l) => l.setLatLngs(positions), interactive);
  return null;
}

function useBox() {
  const [box] = useState(() => (typeof document === "undefined" ? null : document.createElement("div")));
  return box;
}

export function Popup({ children }: { children: ReactNode }) {
  const parent = useContext(LayerContext);
  const box = useBox();
  useEffect(() => {
    if (!parent || !box) return;
    parent.bindPopup(box);
    return () => { parent.unbindPopup(); };
  }, [parent, box]);
  return box ? createPortal(children, box) : null;
}

export function Tooltip({ children, direction }: { children: ReactNode; direction?: L.Direction }) {
  const parent = useContext(LayerContext);
  const box = useBox();
  useEffect(() => {
    if (!parent || !box) return;
    parent.bindTooltip(box, { direction });
    return () => { parent.unbindTooltip(); };
  }, [parent, box, direction]);
  return box ? createPortal(children, box) : null;
}
