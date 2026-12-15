"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";

export type IgnPoint = { id: string; name: string; lat: number; lng: number; caption?: string };

type Layer = "plan" | "photo";

const TILE = 256;
const MIN_ZOOM = 5;
const MAX_ZOOM = 18;

const LAYERS: Record<Layer, { id: string; format: string; label: string }> = {
  plan: { id: "GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2", format: "image/png", label: "Plan" },
  photo: { id: "ORTHOIMAGERY.ORTHOPHOTOS", format: "image/jpeg", label: "Photo" },
};

function tileUrl(layer: Layer, z: number, x: number, y: number): string {
  const meta = LAYERS[layer];
  return `https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=${meta.id}&STYLE=normal&TILEMATRIXSET=PM&TILEMATRIX=${z}&TILEROW=${y}&TILECOL=${x}&FORMAT=${encodeURIComponent(meta.format)}`;
}

function project(lat: number, lng: number, z: number): { x: number; y: number } {
  const scale = TILE * 2 ** z;
  const sin = Math.sin((Math.max(-85, Math.min(85, lat)) * Math.PI) / 180);
  return {
    x: ((lng + 180) / 360) * scale,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * scale,
  };
}

function unproject(x: number, y: number, z: number): { lat: number; lng: number } {
  const scale = TILE * 2 ** z;
  const lng = (x / scale) * 360 - 180;
  const n = Math.PI - (2 * Math.PI * y) / scale;
  return { lat: (180 / Math.PI) * Math.atan(Math.sinh(n)), lng };
}

function fitZoom(points: IgnPoint[], width: number, height: number): number {
  if (points.length <= 1) return 14;
  for (let z = 16; z >= MIN_ZOOM; z -= 1) {
    const xs = points.map((p) => project(p.lat, p.lng, z));
    const w = Math.max(...xs.map((p) => p.x)) - Math.min(...xs.map((p) => p.x));
    const h = Math.max(...xs.map((p) => p.y)) - Math.min(...xs.map((p) => p.y));
    if (w < width * 0.7 && h < height * 0.7) return z;
  }
  return MIN_ZOOM;
}

/** Carte IGN (Géoplateforme, WMTS) sans bibliothèque : tuiles, déplacement, zoom, clavier. */
export function IgnMap({
  points,
  selectedId,
  onSelect,
  className = "",
  label = "Carte IGN",
}: {
  points: IgnPoint[];
  selectedId?: string | null;
  onSelect?: (point: IgnPoint) => void;
  className?: string;
  label?: string;
}) {
  const reduce = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [layer, setLayer] = useState<Layer>("plan");
  const [failed, setFailed] = useState(0);
  const key = points.map((p) => `${p.id}:${p.lat.toFixed(5)}:${p.lng.toFixed(5)}`).join("|");
  const center0 = useMemo(() => {
    const lat = points.reduce((sum, p) => sum + p.lat, 0) / Math.max(1, points.length);
    const lng = points.reduce((sum, p) => sum + p.lng, 0) / Math.max(1, points.length);
    return { lat, lng };
  }, [key]);
  const [view, setView] = useState({ ...center0, zoom: 14 });
  const drag = useRef<{ x: number; y: number; cx: number; cy: number } | null>(null);

  useEffect(() => {
    const node = box.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => {
      setSize({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (size.width === 0) return;
    setView({ ...center0, zoom: fitZoom(points, size.width, size.height) });
  }, [key, size.width > 0]);

  const centerPx = project(view.lat, view.lng, view.zoom);
  const originX = centerPx.x - size.width / 2;
  const originY = centerPx.y - size.height / 2;

  const tiles: { x: number; y: number; left: number; top: number }[] = [];
  if (size.width > 0) {
    const count = 2 ** view.zoom;
    const x0 = Math.floor(originX / TILE);
    const y0 = Math.floor(originY / TILE);
    const x1 = Math.floor((originX + size.width) / TILE);
    const y1 = Math.floor((originY + size.height) / TILE);
    for (let y = y0; y <= y1; y += 1) {
      if (y < 0 || y >= count) continue;
      for (let x = x0; x <= x1; x += 1) {
        tiles.push({ x: ((x % count) + count) % count, y, left: x * TILE - originX, top: y * TILE - originY });
      }
    }
  }

  const zoomBy = useCallback((delta: number) => {
    setView((current) => ({ ...current, zoom: Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, current.zoom + delta)) }));
  }, []);

  const panBy = useCallback((dx: number, dy: number) => {
    setView((current) => {
      const c = project(current.lat, current.lng, current.zoom);
      return { ...unproject(c.x + dx, c.y + dy, current.zoom), zoom: current.zoom };
    });
  }, []);

  useEffect(() => {
    const node = box.current;
    if (!node) return;
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey && document.activeElement !== node) return;
      event.preventDefault();
      zoomBy(event.deltaY > 0 ? -1 : 1);
    };
    node.addEventListener("wheel", onWheel, { passive: false });
    return () => node.removeEventListener("wheel", onWheel);
  }, [zoomBy]);

  return (
    <div className={`relative overflow-hidden rounded-2xl border border-white/10 bg-[#070910] ${className}`}>
      <div
        ref={box}
        role="application"
        aria-label={`${label}. Flèches pour déplacer, plus et moins pour zoomer.`}
        tabIndex={0}
        className="mia-focus absolute inset-0 cursor-grab touch-none select-none active:cursor-grabbing"
        onPointerDown={(event) => {
          (event.target as HTMLElement).setPointerCapture?.(event.pointerId);
          drag.current = { x: event.clientX, y: event.clientY, cx: centerPx.x, cy: centerPx.y };
        }}
        onPointerMove={(event) => {
          const start = drag.current;
          if (!start) return;
          const next = unproject(start.cx - (event.clientX - start.x), start.cy - (event.clientY - start.y), view.zoom);
          setView((current) => ({ ...current, ...next }));
        }}
        onPointerUp={() => {
          drag.current = null;
        }}
        onPointerCancel={() => {
          drag.current = null;
        }}
        onDoubleClick={() => zoomBy(1)}
        onKeyDown={(event) => {
          const step = 80;
          if (event.key === "ArrowLeft") panBy(-step, 0);
          else if (event.key === "ArrowRight") panBy(step, 0);
          else if (event.key === "ArrowUp") panBy(0, -step);
          else if (event.key === "ArrowDown") panBy(0, step);
          else if (event.key === "+" || event.key === "=") zoomBy(1);
          else if (event.key === "-") zoomBy(-1);
          else return;
          event.preventDefault();
        }}
      >
        <div className={layer === "plan" ? "mia-map-night absolute inset-0" : "mia-map-photo absolute inset-0"}>
          {tiles.map((tile) => (
            <img
              key={`${layer}-${view.zoom}-${tile.x}-${tile.y}-${tile.left}`}
              src={tileUrl(layer, view.zoom, tile.x, tile.y)}
              alt=""
              draggable={false}
              width={TILE}
              height={TILE}
              decoding="async"
              onError={() => setFailed((value) => value + 1)}
              onLoad={(event) => {
                (event.target as HTMLImageElement).style.opacity = "1";
              }}
              className="absolute max-w-none opacity-0 transition-opacity duration-500"
              style={{ left: Math.round(tile.left), top: Math.round(tile.top), width: TILE, height: TILE }}
            />
          ))}
        </div>
        <div aria-hidden className="pointer-events-none absolute inset-0 shadow-[inset_0_0_80px_rgba(5,6,11,0.85)]" />
        {points.map((point) => {
          const p = project(point.lat, point.lng, view.zoom);
          const left = p.x - originX;
          const top = p.y - originY;
          const active = selectedId === point.id;
          return (
            <button
              key={point.id}
              type="button"
              onPointerDown={(event) => event.stopPropagation()}
              onClick={() => onSelect?.(point)}
              aria-label={point.name}
              className="absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left, top }}
            >
              {reduce ? null : <span aria-hidden className="mia-map-ping absolute inset-0 rounded-full" />}
              <span
                aria-hidden
                className={`relative block rounded-full border-2 border-white shadow-[0_0_18px_rgba(56,189,248,0.8)] ${active ? "h-5 w-5 bg-violet-300" : "h-4 w-4 bg-sky-400"}`}
              />
              <span className="absolute left-5 top-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-black/60 px-2 py-0.5 text-xs text-white backdrop-blur">
                {point.name}
              </span>
            </button>
          );
        })}
      </div>
      <div className="absolute right-2 top-2 flex flex-col gap-1">
        <button type="button" onClick={() => zoomBy(1)} aria-label="Zoomer" className="mia-chip h-8 w-8 text-base leading-none">
          +
        </button>
        <button type="button" onClick={() => zoomBy(-1)} aria-label="Dézoomer" className="mia-chip h-8 w-8 text-base leading-none">
          −
        </button>
      </div>
      <div className="absolute left-2 top-2 flex rounded-full border border-white/10 bg-black/50 p-0.5 backdrop-blur" role="group" aria-label="Fond de carte">
        {(Object.keys(LAYERS) as Layer[]).map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={layer === id}
            onClick={() => {
              setLayer(id);
              setFailed(0);
            }}
            className={`rounded-full px-2.5 py-0.5 text-xs transition ${layer === id ? "bg-white/15 text-white" : "text-slate-400 hover:text-white"}`}
          >
            {LAYERS[id].label}
          </button>
        ))}
      </div>
      {failed > 3 ? (
        <p className="absolute inset-x-2 bottom-7 rounded-xl bg-black/70 px-3 py-2 text-xs text-slate-300">
          Le fond de carte IGN ne répond pas. Les repères restent exacts.
        </p>
      ) : null}
      <p className="absolute bottom-1 right-2 rounded bg-black/55 px-1.5 text-[0.65rem] text-slate-300">© IGN – Géoplateforme</p>
    </div>
  );
}
