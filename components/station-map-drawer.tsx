"use client";

import { useState } from "react";
import { ExternalLink, Map, X } from "lucide-react";
import { getStationMapUrl } from "@/lib/station-location";
import {
  Drawer, DrawerClose, DrawerContent, DrawerTitle, DrawerTrigger,
} from "@/components/ui/drawer";

export function StationMapDrawer({ stationName }: { stationName: string }) {
  const [open, setOpen] = useState(false);
  const mapUrl = getStationMapUrl(stationName);

  return (
    <Drawer open={open} onOpenChange={setOpen} autoFocus={false}>
      <DrawerTrigger
        disabled={!mapUrl}
        aria-label={mapUrl ? "站点地图" : "暂无站点坐标"}
        title={mapUrl ? "站点地图" : "暂无站点坐标"}
        className="grid size-11 shrink-0 place-items-center rounded-xl border bg-card text-primary hover:bg-foreground/5 active:bg-foreground/10 disabled:opacity-40"
      >
        <Map className="size-5" />
      </DrawerTrigger>
      <DrawerContent
        aria-describedby={undefined}
        className="mx-auto h-[80dvh] max-w-md pb-[env(safe-area-inset-bottom)]"
      >
        <div className="flex items-center justify-between border-b pl-4 pr-2">
          <DrawerTitle>{stationName} · 站点地图</DrawerTitle>
          <div className="flex items-center">
            {mapUrl && (
              <a
                href={mapUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="在新窗口打开高德地图"
                title="在新窗口打开"
                className="icon-action text-muted-foreground hover:text-foreground"
              >
                <ExternalLink className="size-4" />
              </a>
            )}
            <DrawerClose aria-label="关闭地图" className="icon-action">
              <X className="size-5" />
            </DrawerClose>
          </div>
        </div>
        <div data-vaul-no-drag="" className="relative isolate flex min-h-0 flex-1 overflow-hidden">
          {open && mapUrl && (
            <>
              <p
                role="status"
                className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-muted-foreground"
              >
                正在加载地图…
              </p>
              <iframe
                key={mapUrl}
                src={mapUrl}
                title={`${stationName}高德地图`}
                className="relative z-10 size-full border-0"
                allow="geolocation"
              />
            </>
          )}
        </div>
      </DrawerContent>
    </Drawer>
  );
}
