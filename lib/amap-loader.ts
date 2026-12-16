export interface StationMapInstance {
  on(event: "complete" | "zoomchange", listener: () => void): void;
  getZoom(): number;
  setZoom(zoom: number): void;
  destroy(): void;
}

interface AMapSDK {
  Map: new (container: HTMLElement, options: {
    center: [number, number];
    zoom: number;
    zooms: [number, number];
    viewMode: "2D";
    rotateEnable: boolean;
    pitchEnable: boolean;
    resizeEnable: boolean;
  }) => StationMapInstance;
}

declare global {
  interface Window {
    AMap?: AMapSDK;
    _AMapSecurityConfig?: { securityJsCode: string };
    onStationMapReady?: () => void;
  }
}

const key = process.env.NEXT_PUBLIC_AMAP_KEY?.trim();
const securityJsCode = process.env.NEXT_PUBLIC_AMAP_SECURITY_CODE?.trim() ?? "";

export const mapConfigured = Boolean(key && securityJsCode);
let pending: Promise<AMapSDK> | undefined;

export function loadAMap(): Promise<AMapSDK> {
  if (window.AMap?.Map) return Promise.resolve(window.AMap);
  if (pending) return pending;

  window._AMapSecurityConfig = { securityJsCode };
  pending = new Promise<AMapSDK>((resolve, reject) => {
    const script = document.createElement("script");
    const timer = window.setTimeout(fail, 15000);

    function cleanup() {
      clearTimeout(timer);
      delete window.onStationMapReady;
      script.onerror = null;
    }

    function fail() {
      cleanup();
      script.remove();
      reject(new Error("地图服务加载失败"));
    }

    window.onStationMapReady = () => {
      if (!window.AMap?.Map) return fail();
      cleanup();
      resolve(window.AMap);
    };
    script.async = true;
    script.onerror = fail;
    script.src = "https://webapi.amap.com/maps?" + new URLSearchParams({
      v: "2.0", key: key ?? "", callback: "onStationMapReady",
    });
    document.head.appendChild(script);
  }).catch(error => {
    pending = undefined;
    throw error;
  });
  return pending;
}
