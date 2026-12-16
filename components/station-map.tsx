"use client";

import { useEffect, useRef, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { loadAMap, mapConfigured, type StationMapInstance } from "@/lib/amap-loader";
import type { StationLocation } from "@/lib/station-location";

const MIN_ZOOM = 16;
const MAX_ZOOM = 20;
const clamp = (zoom: number) => Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom));

export default function StationMap({ location }: { location: StationLocation }) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<StationMapInstance | null>(null);
  const initialZoom = clamp(location.zoom ?? 18);
  const [zoom, setZoom] = useState(initialZoom);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const element = container.current;
    if (!element || !mapConfigured) return;
    let disposed = false;
    let timeout: number | undefined;

    function dispose() {
      disposed = true;
      clearTimeout(timeout);
      map.current?.destroy();
      map.current = null;
    }

    function fail() {
      if (disposed) return;
      dispose();
      setStatus("error");
    }

    loadAMap().then(sdk => {
      if (disposed) return;
      const instance = new sdk.Map(element, {
        center: [location.lng, location.lat],
        zoom: initialZoom,
        zooms: [MIN_ZOOM, MAX_ZOOM],
        viewMode: "2D",
        rotateEnable: false,
        pitchEnable: false,
        resizeEnable: true,
      });
      map.current = instance;
      timeout = window.setTimeout(fail, 15000);
      instance.on("complete", () => {
        if (disposed) return;
        clearTimeout(timeout);
        setZoom(instance.getZoom());
        setStatus("ready");
      });
      instance.on("zoomchange", () => {
        if (!disposed) setZoom(instance.getZoom());
      });
    }).catch(fail);
    return dispose;
  }, [attempt, initialZoom, location]);

  if (!mapConfigured) {
    return <p role="status" className="m-auto text-sm text-muted-foreground">地图服务尚未配置</p>;
  }

  function changeZoom(delta: number) {
    const instance = map.current;
    if (instance) instance.setZoom(clamp(instance.getZoom() + delta));
  }

  return (
    <>
      <div ref={container} className="absolute inset-0 isolate" />
      {status === "ready" ? (
        <div className="absolute bottom-10 right-3 z-10 grid divide-y overflow-hidden rounded-xl border bg-card shadow-md">
          <button aria-label="放大地图" disabled={zoom >= MAX_ZOOM} onClick={() => changeZoom(1)}
            className="grid size-11 place-items-center active:bg-foreground/10 disabled:opacity-30">
            <Plus className="size-5" />
          </button>
          <button aria-label="缩小地图" disabled={zoom <= MIN_ZOOM} onClick={() => changeZoom(-1)}
            className="grid size-11 place-items-center active:bg-foreground/10 disabled:opacity-30">
            <Minus className="size-5" />
          </button>
        </div>
      ) : (
        <div role="status" className="absolute inset-0 grid place-content-center gap-3 bg-background text-center text-sm">
          {status === "loading" ? "正在加载地图…" : (
            <>
              暂时无法加载地图
              <button className="secondary-action" onClick={() => {
                setStatus("loading");
                setAttempt(value => value + 1);
              }}>重新加载</button>
            </>
          )}
        </div>
      )}
    </>
  );
}
