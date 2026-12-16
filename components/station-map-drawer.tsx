"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { Map, X } from "lucide-react";
import { getStationLocation } from "@/lib/station-location";
import {
  Drawer, DrawerClose, DrawerContent, DrawerTitle, DrawerTrigger,
} from "@/components/ui/drawer";

const StationMap = dynamic(() => import("./station-map"), {
  ssr: false,
  loading: ({ error, retry }) => error
    ? <button className="secondary-action m-auto" onClick={retry}>重新加载地图</button>
    : <p role="status" className="m-auto text-sm">正在加载地图…</p>,
});

export function StationMapDrawer({ stationName }: { stationName: string }) {
  const [open, setOpen] = useState(false);
  const location = getStationLocation(stationName);

  return (
    <Drawer open={open} onOpenChange={setOpen} autoFocus={false}>
      <DrawerTrigger
        disabled={!location}
        aria-label="站点地图"
        title={location ? "站点地图" : "暂无站点坐标"}
        className="grid w-11 shrink-0 place-items-center rounded-xl border bg-card hover:bg-foreground/5 active:bg-foreground/10 disabled:opacity-40"
      >
        <Map className="size-5" />
      </DrawerTrigger>
      <DrawerContent
        aria-describedby={undefined}
        className="mx-auto h-[80dvh] max-w-md pb-[env(safe-area-inset-bottom)]"
      >
        <div className="flex items-center justify-between border-b pl-4 pr-2">
          <DrawerTitle>{stationName} · 站点地图</DrawerTitle>
          <DrawerClose aria-label="关闭地图" className="icon-action">
            <X className="size-5" />
          </DrawerClose>
        </div>
        <div data-vaul-no-drag="" className="relative isolate flex min-h-0 flex-1 touch-none overflow-hidden">
          {open && location && <StationMap key={stationName} location={location} />}
        </div>
      </DrawerContent>
    </Drawer>
  );
}
