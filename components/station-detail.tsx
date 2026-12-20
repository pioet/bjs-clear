"use client";

import { useEffect, useRef, useState } from "react";
import { feedbackContext } from "@/lib/feedback";
import { FeedbackTiles, useFeedback } from "./feedback-card";
import { ShareToast } from "./share-toast";
import { doorColumnClass, facilityClass, DoorSide } from "./platform-ui";
import { StationMapDrawer } from "@/components/station-map-drawer";
import { StationList } from "@/components/station-list";
import {
  Drawer, DrawerClose, DrawerContent, DrawerTitle, DrawerTrigger,
} from "@/components/ui/drawer";
import {
  ArrowLeftRight, Check, ChevronLeft, ChevronRight, Menu, Navigation, Plus, Share2, Star, X,
} from "lucide-react";
import { metroLines, type MetroLine } from "@/lib/metro-data";
import { getDirectionInfo, type DirectionInfo } from "@/lib/station-details";
import { getLineColor } from "@/lib/colors";
import { buildStationSharePath, buildStationShareUrl, copyTextToClipboard } from "@/lib/station-share";

const stationNavBaseClass =
  "flex h-full min-h-12 w-full min-w-0 items-center justify-center gap-1 px-2 py-2 text-center leading-tight";

const adjacentStationClass =
  `${stationNavBaseClass} text-sm font-normal text-muted-foreground hover:bg-foreground/5 hover:text-foreground active:bg-foreground/10`;

const currentStationClass =
  `${stationNavBaseClass} gap-1.5 border-x border-border bg-card text-base font-semibold text-foreground hover:bg-foreground/5 active:bg-foreground/10`;

interface StationDetailProps {
  onBack: () => void;
  onPlan: () => void;
  line: MetroLine;
  reversed: boolean;
  onToggleDirection: () => void;
  stationIndex: number;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  onNavigate: (stationIndex: number) => void;
  onTransferLine: (lineId: string, stationIndex: number) => void;
}

export function StationDetail({
  onBack,
  onPlan,
  line,
  reversed,
  onToggleDirection,
  stationIndex,
  isFavorite,
  onToggleFavorite,
  onNavigate,
  onTransferLine,
}: StationDetailProps) {
  const station = line.stations[stationIndex];
  const direction = line.directions[reversed ? 1 : 0];
  const targetDirection = line.directions[reversed ? 0 : 1];
  const info = getDirectionInfo(line, station.name, direction);
  const feedback = useFeedback();
  const context = feedbackContext("station", line, station.name, direction);
  const step = reversed ? -1 : 1;
  const prevStation = line.stations[stationIndex - step];
  const nextStation = line.stations[stationIndex + step];
  const [shareStatus, setShareStatus] = useState<"idle" | "copied" | "failed">("idle");
  const shareTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setShareStatus("idle");
    if (shareTimerRef.current) {
      clearTimeout(shareTimerRef.current);
      shareTimerRef.current = null;
    }
  }, [line.id, stationIndex, direction.side]);

  useEffect(() => {
    return () => {
      if (shareTimerRef.current) {
        clearTimeout(shareTimerRef.current);
      }
    };
  }, []);

  async function handleShare() {
    const shareUrl = buildStationShareUrl(line, station.name, direction.side);
    const copied = await copyTextToClipboard(shareUrl);
    if (!copied && typeof window !== "undefined") {
      window.history.replaceState(null, "", buildStationSharePath(line, station.name, direction.side));
    }
    setShareStatus(copied ? "copied" : "failed");
    if (shareTimerRef.current) {
      clearTimeout(shareTimerRef.current);
    }
    shareTimerRef.current = setTimeout(() => {
      setShareStatus("idle");
      shareTimerRef.current = null;
    }, 2000);
  }

  return (
    <div className="relative flex-1 flex flex-col overflow-hidden bg-background">
      {/* 顶部栏：线路方向与操作 */}
      <div className="border-b border-border px-2 py-3 min-[400px]:px-4">
        <div className="flex items-center gap-1 max-[399px]:[&>button]:size-10 max-[359px]:[&>button]:size-9">
          <button
            type="button"
            aria-label="返回上一页"
            onClick={onBack}
            className="grid size-11 shrink-0 place-items-center rounded-xl border bg-card text-primary hover:bg-foreground/5 active:bg-foreground/10"
          >
            <ChevronLeft className="size-6" />
          </button>

          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-1.5 gap-y-0.5 px-1">
            <span
              className="rounded-md px-1.5 py-0.5 text-xs font-semibold"
              style={{
                backgroundColor: `color-mix(in srgb, ${line.color} 16%, var(--card))`,
                color: `color-mix(in srgb, ${line.color} 48%, var(--foreground))`,
              }}
            >
              {line.name}
            </span>
            <span
              className="text-sm font-semibold leading-tight text-foreground"
              aria-live="polite"
            >
              {direction.name}{!direction.name.includes("环）") && "方向"}
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleDirection}
            aria-label={`当前${direction.name}方向，切换至${targetDirection.name}方向`}
            title="换向"
            className="grid size-11 shrink-0 place-items-center rounded-xl border bg-card text-primary hover:bg-foreground/5 active:bg-foreground/10"
          >
            <ArrowLeftRight className="size-5" />
          </button>

          <button
            type="button"
            onClick={onPlan}
            aria-label="到这里去"
            title="到这里去"
            className="grid size-11 shrink-0 place-items-center rounded-xl border bg-card text-primary hover:bg-foreground/5 active:bg-foreground/10"
          >
            <Navigation className="size-5" />
          </button>

          <StationMapDrawer stationName={station.name} />

          <button
            type="button"
            onClick={onToggleFavorite}
            aria-label={`${isFavorite ? "取消收藏" : "收藏本站"} · ${direction.name}方向`}
            aria-pressed={isFavorite}
            title={isFavorite ? "取消收藏" : "收藏"}
            className="grid size-11 shrink-0 place-items-center rounded-xl border bg-card text-primary hover:bg-foreground/5 active:bg-foreground/10"
          >
            <Star
              className={`h-5 w-5 motion-safe:transition-transform ${
                isFavorite ? "scale-110 fill-yellow-400 text-yellow-500" : ""
              }`}
            />
          </button>
          <button
            type="button"
            onClick={handleShare}
            aria-label={`分享本站链接 · ${line.name} ${station.name} ${direction.name}方向`}
            title={shareStatus === "copied" ? "链接已复制" : "分享本站链接"}
            className="grid size-11 shrink-0 place-items-center rounded-xl border bg-card text-primary hover:bg-foreground/5 active:bg-foreground/10"
          >
            {shareStatus === "copied" ? (
              <Check className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <Share2 className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {/* 站点切换区域：上一站、当前站点、下一站 */}
      <div className="grid shrink-0 grid-cols-3 items-stretch border-b border-border bg-foreground/[0.03]">
        {prevStation ? (
          <button
            type="button"
            onClick={() => onNavigate(stationIndex - step)}
            aria-label={`上一站 ${prevStation.name}`}
            className={adjacentStationClass}
          >
            <ChevronLeft className="size-4 shrink-0 opacity-70" />
            <span className="min-w-0">{prevStation.name}</span>
          </button>
        ) : (
          <div />
        )}

        <StationPicker
          line={line}
          reversed={reversed}
          stationIndex={stationIndex}
          onNavigate={onNavigate}
        />

        {nextStation ? (
          <button
            type="button"
            onClick={() => onNavigate(stationIndex + step)}
            aria-label={`下一站 ${nextStation.name}`}
            className={adjacentStationClass}
          >
            <span className="min-w-0">{nextStation.name}</span>
            <ChevronRight className="size-4 shrink-0 opacity-70" />
          </button>
        ) : (
          <div />
        )}
      </div>

      <div
        key={`${line.id}-${stationIndex}-${direction.side}`}
        className="flex-1 overflow-y-auto motion-safe:animate-in motion-safe:fade-in motion-safe:duration-150"
      >
        <div className="space-y-6 p-4">
          {info?.doorSide && (
            <section>
              <h3 className="mb-3 text-sm font-medium text-muted-foreground">
                开门方向
              </h3>
              <button className="-ml-2 min-h-11 px-2" {...feedback.trigger(context, { kind: "doorSide", doorSide: info.doorSide })}>
                <DoorSide side={info.doorSide} />
              </button>
              <div className="mt-2 empty:hidden">{feedback.card(context, "doorSide")}</div>
            </section>
          )}

          <section>
            <div className="mb-2 -mt-2 flex items-center justify-between">
              <h3 className="text-sm font-medium text-muted-foreground">站台设施</h3>
              <button className="-mr-2 flex min-h-11 items-center gap-1 px-2 text-sm font-medium text-primary"
                {...feedback.trigger(context, { kind: "add" })}>
                <Plus className="size-4" />添加
              </button>
            </div>
            <div className="mb-3 empty:hidden">{feedback.card(context, "add")}</div>
            {info?.carriages.length ? (
              <DirectionFacilities
                direction={info}
                feedback={feedback}
                context={context}
                stationName={station.name}
                onTransferLine={onTransferLine}
              />
            ) : (
              <p className="py-6 text-center text-sm text-muted-foreground">
                暂无本站该方向的设施信息
              </p>
            )}
          </section>
        </div>
      </div>
      {feedback.toast}
      {shareStatus !== "idle" && <ShareToast copied={shareStatus === "copied"} />}
    </div>
  );
}

function StationPicker({
  line,
  reversed,
  stationIndex,
  onNavigate,
}: {
  line: MetroLine;
  reversed: boolean;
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
      <h2 className="flex min-w-0">
        <DrawerTrigger className={currentStationClass}>
          <span className="min-w-0">
            {line.stations[stationIndex].name}
          </span>
          <Menu className="size-4 shrink-0 text-primary" aria-hidden="true" />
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
            {line.name} · {line.directions[reversed ? 1 : 0].name}方向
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
          reversed={reversed}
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

function DirectionFacilities({
  feedback,
  context,
  direction,
  stationName,
  onTransferLine,
}: {
  feedback: ReturnType<typeof useFeedback>;
  context: ReturnType<typeof feedbackContext>;
  direction: DirectionInfo;
  stationName: string;
  onTransferLine: (lineId: string, stationIndex: number) => void;
}) {
  return (
    <div className="space-y-4">
      {direction.carriages.map((carriage, idx) => (
        <div key={idx} className="flex items-start gap-4">
          {/* 车门号 */}
          <div className={`${doorColumnClass} justify-end`}>
            <span className="text-right text-2xl font-bold tabular-nums text-foreground">
              {carriage.carNumber}
            </span>
          </div>

          {/* 设施标签 */}
          <FeedbackTiles card={feedback.card(context, "facility", carriage.carNumber)}>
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

              const report = feedback.trigger(context, { kind: "facility", door: carriage.carNumber, facility });
              if (transferTarget) {
                return (
                  <div key={fIdx} data-selected={report["aria-expanded"]} className="transfer-tag inline-flex max-w-full items-center rounded-lg bg-foreground/5">
                    <button {...report} className={`${facilityClass} gap-2 font-medium`}>
                      <span className="h-4 w-1 shrink-0 rounded-full" style={{ backgroundColor: lineColor }} />
                      {facility}
                    </button>
                    <button
                      aria-label={`查看${facility}${stationName}站`}
                      onClick={() => onTransferLine(transferTarget.lineId, transferTarget.stationIndex)}
                      className="relative grid size-11 shrink-0 place-items-center rounded-r-lg text-muted-foreground before:absolute before:left-0 before:h-4 before:w-px before:bg-foreground/15 hover:text-foreground active:bg-foreground/5"
                    >
                      <ChevronRight className="size-4" />
                    </button>
                  </div>
                );
              }

              return (
                <button
                  key={fIdx}
                  {...report}
                  className={tagClassName}
                  style={isLine && !report["aria-expanded"] ? { backgroundColor: lineColor } : undefined}
                >
                  {facility}
                </button>
              );
            })}
          </FeedbackTiles>
        </div>
      ))}
    </div>
  );
}
