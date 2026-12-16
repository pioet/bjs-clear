"use client";

import { useLayoutEffect, useRef } from "react";
import { MetroLine, type FavoriteStation } from "@/lib/metro-data";
import { stationScore, normalizeSearch } from "@/lib/station-search";
import { cn } from "@/lib/utils";
import { getLineColor } from "@/lib/colors";

interface StationListProps {
  line: MetroLine;
  favoriteStations?: FavoriteStation[];
  currentIndex?: number;
  query?: string;
  onStationClick: (stationIndex: number) => void;
}

export function StationList({
  line,
  favoriteStations,
  currentIndex,
  query = "",
  onStationClick,
}: StationListProps) {
  const list = useRef<HTMLDivElement>(null);
  const current = useRef<HTMLButtonElement>(null);
  const keyword = normalizeSearch(query);
  const rows = line.stations
    .map((station, index) => ({ station, index }))
    .filter(({ station }) => stationScore(station.name, keyword) > 0);

  useLayoutEffect(() => {
    if (keyword) {
      list.current?.scrollTo(0, 0);
    } else {
      current.current?.scrollIntoView({ block: "center" });
    }
  }, [currentIndex, keyword, line.id]);

  return (
    <div ref={list} className="flex-1 min-w-0 overflow-y-auto overscroll-contain">
      {!keyword && (
        <div className="flex items-center justify-between px-4 py-3 bg-muted/30 border-b border-border text-sm text-muted-foreground">
          <span>{line.terminals[0]}</span>
          <span>{line.terminals[1]}</span>
        </div>
      )}
      {rows.length === 0 && (
        <p role="status" className="py-8 text-center text-sm text-muted-foreground">
          本线没有匹配的站点
        </p>
      )}
      <div className="relative py-2">
        {rows.map(({ station, index }) => {
          const isCurrent = index === currentIndex;
          const isFirst = index === 0;
          const isLast = index === line.stations.length - 1;
          const isFavorite = favoriteStations?.some(
            (f) => f.lineId === line.id && f.stationName === station.name
          );
          const filled = isCurrent ? !favoriteStations : isFirst || isLast;

          return (
            <button
              ref={isCurrent ? current : undefined}
              aria-current={isCurrent}
              key={station.name}
              className={cn(
                "flex w-full items-center py-2 px-4 text-left cursor-pointer active:bg-muted/50 transition-colors min-h-[44px]",
                isCurrent ? "bg-primary/12 font-semibold" : "hover:bg-muted/30"
              )}
              onClick={() => onStationClick(index)}
            >
              {/* 站点圆点 */}
              <span
                className={cn(
                  "relative rounded-full flex-shrink-0",
                  filled
                    ? "w-3 h-3" // 端点：小圆点
                    : "w-3 h-3 border-2 bg-background" // 普通站点：空心圆
                )}
                style={{
                  backgroundColor: filled ? line.color : undefined,
                  borderColor: !filled ? line.color : undefined,
                }}
              />

              {/* 站点名称和换乘信息 */}
              <span className="ml-4 flex items-center gap-2 flex-wrap min-h-[28px]">
                <span
                  className={cn(
                    "text-base",
                    isFavorite && "text-yellow-500 font-medium"
                  )}
                >
                  {station.name}
                </span>

                {/* 换乘线路标签 */}
                {station.transfers?.filter((transfer) => transfer !== line.name).map((transfer) => (
                  <span
                    key={transfer}
                    aria-label={transfer}
                    title={transfer}
                    className="inline-flex items-center px-2 py-0.5 text-xs font-medium text-white rounded"
                    style={{
                      backgroundColor: getLineColor(transfer),
                    }}
                  >
                    {transfer.replace(/号?线$/, "")}
                  </span>
                ))}
              </span>
              {isCurrent && (
                <span className="ml-auto shrink-0 pl-2 text-xs text-primary">
                  {favoriteStations ? "上次查看" : "当前站"}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
