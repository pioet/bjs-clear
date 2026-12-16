"use client";

import { useState } from "react";
import { StationList } from "@/components/station-list";
import {
  Drawer, DrawerClose, DrawerContent, DrawerTitle, DrawerTrigger,
} from "@/components/ui/drawer";
import { ChevronDown, ChevronLeft, ChevronRight, Star, X } from "lucide-react";
import { metroLines, type MetroLine } from "@/lib/metro-data";
import { getStationDetail, type DirectionInfo } from "@/lib/station-details";
import { getLineColor } from "@/lib/colors";

interface StationDetailProps {
  lineId: string;
  stationIndex: number;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  onNavigate: (stationIndex: number) => void;
  onTransferLine: (lineId: string, stationIndex: number) => void;
}

export function StationDetail({
  lineId,
  stationIndex,
  isFavorite,
  onToggleFavorite,
  onNavigate,
  onTransferLine,
}: StationDetailProps) {
  const line = metroLines.find((l) => l.id === lineId) || metroLines[0];
  const station = line.stations[stationIndex];
  const stationDetail = getStationDetail(lineId, station.name, line.terminals);

  const prevStation = stationIndex > 0 ? line.stations[stationIndex - 1] : null;
  const nextStation =
    stationIndex < line.stations.length - 1
      ? line.stations[stationIndex + 1]
      : null;

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-background">
      {/* 站点标题 */}
      <div className="px-4 py-3 border-b border-border">
        <div className="flex items-stretch overflow-hidden rounded-xl border border-border bg-card">
          <StationPicker line={line} stationIndex={stationIndex} onNavigate={onNavigate} />
          <button
            onClick={onToggleFavorite}
            aria-label={isFavorite ? "取消收藏" : "收藏本站"}
            aria-pressed={isFavorite}
            className="relative grid w-13 shrink-0 place-items-center before:absolute before:left-0 before:h-6 before:w-px before:bg-border hover:bg-foreground/5 active:bg-foreground/10"
          >
            <Star
              className={`h-5 w-5 motion-safe:transition-transform ${
                isFavorite
                  ? "scale-110 fill-yellow-400 text-yellow-500"
                  : "text-muted-foreground"
              }`}
            />
          </button>
        </div>

        {/* 上下站导航 */}
        <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
          {prevStation ? (
            <button
              onClick={() => onNavigate(stationIndex - 1)}
              aria-label={`上一站 ${prevStation.name}`}
              className="secondary-action"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>{prevStation.name}</span>
            </button>
          ) : (
            <div />
          )}
          {nextStation ? (
            <button
              onClick={() => onNavigate(stationIndex + 1)}
              aria-label={`下一站 ${nextStation.name}`}
              className="secondary-action"
            >
              <span>{nextStation.name}</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <div />
          )}
        </div>
      </div>

      {/* 方向信息列表 */}
      <div
        key={lineId + "-" + stationIndex}
        className="flex-1 overflow-y-auto p-4 space-y-4 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-150"
      >
        {stationDetail.directions.map((direction, idx) => (
          <DirectionCard
            key={idx}
            direction={direction}
            lineColor={line.color}
            stationName={station.name}
            onTransferLine={onTransferLine}
          />
        ))}
      </div>
    </div>
  );
}

function StationPicker({
  line,
  stationIndex,
  onNavigate,
}: {
  line: MetroLine;
  stationIndex: number;
  onNavigate: (index: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  return (
    <Drawer
      open={open}
      onOpenChange={(next) => {
        if (next) setQuery("");
        setOpen(next);
      }}
      autoFocus={false}
    >
      <h2 className="min-w-0 flex-1">
        <DrawerTrigger className="group flex min-h-13 w-full items-center gap-2.5 px-3 py-2 text-left hover:bg-foreground/5 active:bg-foreground/10">
          <span
            className="shrink-0 rounded-md px-2 py-1 text-xs font-semibold"
            style={{
              backgroundColor: `color-mix(in srgb, ${line.color} 16%, var(--card))`,
              color: `color-mix(in srgb, ${line.color} 48%, var(--foreground))`,
            }}
          >
            {line.name}
          </span>
          <span className="text-lg font-semibold leading-snug">{line.stations[stationIndex].name}</span>
          <ChevronDown className="ml-auto size-5 shrink-0 text-muted-foreground motion-safe:transition-transform group-data-[state=open]:rotate-180" />
          <span className="sr-only">切换站点</span>
        </DrawerTrigger>
      </h2>
      <DrawerContent
        aria-describedby={undefined}
        className="mx-auto h-[78dvh] max-w-md pb-[env(safe-area-inset-bottom)]"
      >
        <div className="flex items-center justify-between pl-4 pr-2">
          <DrawerTitle className="flex items-center gap-2">
            <span className="h-4 w-1 rounded" style={{ backgroundColor: line.color }} />
            {line.name} · 全部站点
          </DrawerTitle>
          <DrawerClose aria-label="关闭" className="icon-action">
            <X className="size-5" />
          </DrawerClose>
        </div>
        <input
          type="search"
          data-vaul-no-drag
          aria-label="搜索本线站点"
          placeholder="搜索本线站点"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="mx-4 mb-2 min-h-11 rounded-xl bg-foreground/5 px-3 text-base focus-visible:outline-primary"
        />
        <StationList
          line={line}
          currentIndex={stationIndex}
          query={query}
          onStationClick={(index) => {
            setOpen(false);
            if (index !== stationIndex) onNavigate(index);
          }}
        />
      </DrawerContent>
    </Drawer>
  );
}

// 解析换乘标签（如 "6号线"、"10号线[顺时针(内环)]"）为目标线路上的站点位置；
// 应用内不存在的线路（如 S1线）返回 null，保持普通标签展示
function resolveTransferTarget(
  facility: string,
  stationName: string
): { lineId: string; stationIndex: number } | null {
  const lineName = facility.replace(/\[.*?\]/g, "");
  const targetLine = metroLines.find((l) => l.name === lineName);
  if (!targetLine) return null;
  const stationIndex = targetLine.stations.findIndex(
    (s) => s.name === stationName
  );
  if (stationIndex === -1) return null;
  return { lineId: targetLine.id, stationIndex };
}

const facilityClass = "inline-flex h-11 items-center justify-center rounded-lg px-3 text-sm leading-tight";

function DirectionCard({
  direction,
  lineColor,
  stationName,
  onTransferLine,
}: {
  direction: DirectionInfo;
  lineColor: string;
  stationName: string;
  onTransferLine: (lineId: string, stationIndex: number) => void;
}) {
  const opensLeft = direction.doorSide === "左门下车";
  return (
    <div className="rounded-xl overflow-hidden border border-border bg-background">
      {/* 方向标题 */}
      <div className="px-4 py-3 border-b border-border">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 font-semibold">
            <span className="h-4 w-1 rounded-full" style={{ backgroundColor: lineColor }} />
            {direction.terminal}方向
          </h3>
          <span className="ml-auto text-sm">
            {opensLeft ? "左侧开门" : "右侧开门"}
          </span>
        </div>
      </div>

      {/* 车厢信息 */}
      <div className="p-4 space-y-4">
        {direction.carriages.map((carriage, idx) => (
          <div key={idx} className="flex items-start gap-4">
            {/* 车厢号 */}
            <div className="flex h-11 shrink-0 items-center">
              <span className="text-2xl font-bold text-foreground">
                {carriage.carNumber}
              </span>
            </div>

            {/* 设施标签 */}
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              {carriage.facilities.map((facility, fIdx) => {
                const isExit = facility.includes("出口");
                const lineColor = getLineColor(facility);
                const isLine = lineColor !== "#666666";
                const transferTarget = resolveTransferTarget(facility, stationName);

                const tagClassName = `${facilityClass} ${
                  isLine
                    ? "text-white font-medium"
                    : isExit
                    ? "bg-foreground/5 text-foreground font-semibold"
                    : "bg-foreground/5 text-foreground"
                }`;

                // 换乘线路标签：点击跳转到对应线路的该站点详情
                if (transferTarget) {
                  return (
                    <button
                      key={fIdx}
                      onClick={() =>
                        onTransferLine(
                          transferTarget.lineId,
                          transferTarget.stationIndex
                        )
                      }
                      className={`secondary-action ${facilityClass} text-foreground`}
                    >
                      <span className="h-4 w-1 shrink-0 rounded-full" style={{ backgroundColor: lineColor }} />
                      {facility}
                      <ChevronRight className="size-4" />
                    </button>
                  );
                }

                return (
                  <span
                    key={fIdx}
                    className={tagClassName}
                    style={isLine ? { backgroundColor: lineColor } : undefined}
                  >
                    {facility}
                  </span>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
