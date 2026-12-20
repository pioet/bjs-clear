"use client"

import { useEffect, useState } from "react"
import { ArrowLeftRight, Check, ChevronLeft, ChevronRight, Share2, Star } from "lucide-react"
import { arrivalInfo, routeLink, type Route, type SavedRoute } from "@/lib/routes"
import { copyTextToClipboard } from "@/lib/station-share"
import type { FavoriteStation, MetroLine } from "@/lib/metro-data"
import { feedbackContext } from "@/lib/feedback"
import { FeedbackTiles, useFeedback } from "./feedback-card"
import { ShareToast } from "./share-toast"
import { doorColumnClass, facilityClass, DoorSide } from "./platform-ui"

const actionClass = "grid size-11 shrink-0 place-items-center rounded-xl border bg-card text-primary hover:bg-foreground/5 active:bg-foreground/10"

export function LineBadge({ line, suffix = "" }: { line: MetroLine; suffix?: string }) {
  return <span className="inline-flex items-center whitespace-nowrap rounded-md px-1.5 py-0.5 text-xs font-semibold"
    style={{
      backgroundColor: `color-mix(in srgb, ${line.color} 16%, var(--card))`,
      color: `color-mix(in srgb, ${line.color} 48%, var(--foreground))`,
    }}>{line.name}{suffix}</span>
}

export function routeSummary(route: Route) {
  return route.count + " 站 · " + (route.legs.length === 1 ? "直达" : "换乘 " + (route.legs.length - 1) + " 次")
}

export type OpenStation = (id: string, name: string, side: FavoriteStation["side"]) => void

function StationMarker({ incoming, outgoing }: { incoming?: string; outgoing?: string }) {
  return <span aria-hidden="true" className="relative flex w-3 shrink-0 flex-col items-center self-stretch">
    <span className="w-1 flex-1" style={{ backgroundColor: incoming }} />
    <span className="w-1 flex-1" style={{ backgroundColor: outgoing }} />
    <span className={"absolute top-1/2 size-3 -translate-y-1/2 rounded-full " +
      (incoming && outgoing
        ? "border-[3px] border-foreground bg-background"
        : "border-2 border-black " + (incoming ? "bg-rose-500" : "bg-emerald-600"))} />
  </span>
}

export function RouteDetail({ route, item, saved, toggle, open, back, reverse }: {
  route: Route
  item: SavedRoute
  saved: boolean
  toggle: (item: SavedRoute) => void
  open: OpenStation
  back: () => void
  reverse: () => void
}) {
  const feedback = useFeedback()
  const [shareResult, setShareResult] = useState<{ copied: boolean; fallbackUrl?: string } | null>(null)
  useEffect(() => {
    if (!shareResult?.copied) return
    const timer = setTimeout(() => setShareResult(null), 2000)
    return () => clearTimeout(timer)
  }, [shareResult])

  async function share() {
    const url = location.origin + routeLink(item)
    const copied = await copyTextToClipboard(url)
    setShareResult({ copied, fallbackUrl: copied ? undefined : url })
  }

  return <div className="relative flex h-full flex-col overflow-hidden">
    <header className="flex items-center gap-1.5 border-b px-4 py-3">
      <button className={actionClass} onClick={back} aria-label="返回候选路线"><ChevronLeft className="size-6" /></button>
      <div className="min-w-0 flex-1 px-1">
        <h2 className="font-semibold">{item.from} → {item.to}</h2>
        <p className="text-sm text-muted-foreground">{routeSummary(route)}</p>
      </div>
      <button className={actionClass} onClick={reverse} aria-label="换向" title="换向">
        <ArrowLeftRight className="size-5" />
      </button>
      <button className={actionClass} onClick={() => toggle(item)} aria-pressed={saved} aria-label={saved ? "取消收藏路线" : "收藏路线"}>
        <Star className={saved ? "size-5 fill-yellow-400 text-yellow-500" : "size-5"} />
      </button>
      <button className={actionClass} onClick={share} aria-label="分享路线">
        {shareResult?.copied ? <Check className="size-5 text-emerald-600" /> : <Share2 className="size-5" />}
      </button>
    </header>
    <div className="flex min-h-12 shrink-0 flex-wrap items-center justify-center gap-1 border-b bg-foreground/[0.03] px-3 py-2">
      {route.legs.map(({ line }, i) => <span className="inline-flex items-center gap-1" key={line.id}>
        {i > 0 && <ChevronRight className="size-4 text-muted-foreground" />}
        <LineBadge line={line} />
      </span>)}
    </div>
    <div className="flex-1 overflow-y-auto p-4 motion-safe:animate-in motion-safe:fade-in">
      {!!item.via?.length && <p className="mb-4 text-sm text-muted-foreground">途经 {item.via.join(" → ")}</p>}
      <h3 className="flex items-center gap-3 font-semibold"><StationMarker outgoing={route.legs[0].line.color} />{item.from}</h3>
      {route.legs.map((leg, i) => {
        const next = route.legs[i + 1]
        const { station, side, doors } = arrivalInfo(leg, next)
        const context = feedbackContext("route", leg.line, station, leg.direction)
        const report = (door: string, facility: string) =>
          feedback.trigger(context, { kind: "facility", door: Number(door), facility })
        const intermediate = leg.stops.slice(1, -1)
        const via = intermediate.filter(s => item.via?.includes(s))
        return <section key={leg.line.id}>
          <div className="ml-1 border-l-4 py-3 pl-4" style={{ borderColor: leg.line.color }}>
            <div className="flex flex-wrap items-center gap-2 text-sm font-semibold">
              <LineBadge line={leg.line} />{leg.direction.name}方向
            </div>
            {leg.stops.length > 2 ?
              <details className="mt-2 text-sm text-muted-foreground">
                <summary className="cursor-pointer">乘坐 {leg.stops.length - 1} 站{via.length > 0 && " · 经 " + via.join("、")}</summary>
                <ol className="mt-2" aria-label="中间站点">
                  {intermediate.map(name => (
                    <li key={name} className="relative flex min-h-8 items-center gap-2">
                      <span aria-hidden="true" className="absolute -left-[23px] size-2.5 rounded-full border-2 bg-background"
                        style={{ borderColor: leg.line.color }} />
                      {name}
                      {via.includes(name) && <span className="rounded bg-primary/10 px-1.5 py-0.5 text-xs text-primary">途经</span>}
                    </li>
                  ))}
                </ol>
              </details> : <p className="mt-2 text-sm text-muted-foreground">乘坐 1 站</p>}
          </div>
          <button onClick={() => open(leg.line.id, station, leg.direction.side)}
            className="flex min-h-11 w-full items-center gap-3 text-left font-semibold">
            <StationMarker incoming={leg.line.color} outgoing={next?.line.color} />
            {station}
            <span className="text-sm font-medium text-muted-foreground">{next ? "换乘 " + next.line.name : "终点"}</span>
            <ChevronRight className="ml-auto size-5 text-muted-foreground" />
          </button>
          <div className="ml-1 border-l-4 pl-4" style={{ borderColor: next?.line.color ?? "transparent" }}>
            <div className="relative space-y-2 rounded-xl bg-card p-3 before:absolute before:-top-1 before:left-4 before:size-2 before:rotate-45 before:bg-card">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-medium text-muted-foreground">{next ? "换乘站台门" : "终点出口"}</h4>
                {side && <button className="min-h-11 px-2" {...feedback.trigger(context, { kind: "doorSide", doorSide: side })}>
                  <DoorSide side={side} />
                </button>}
              </div>
              {feedback.card(context, "doorSide")}
              {doors.map(door => <div key={door.number} className="flex items-start gap-3">
                <div className={doorColumnClass + " justify-end text-2xl font-bold tabular-nums"} aria-label={door.number + "号门"}>{door.number}</div>
                <FeedbackTiles card={feedback.card(context, "facility", Number(door.number))}>
                  {next && <button {...report(door.number, door.transfer ?? next.line.name)} className={facilityClass + " gap-2 bg-primary/8 font-medium"}>
                    <span className="h-4 w-1 rounded-full" style={{ backgroundColor: next.line.color }} />{next.line.name}
                  </button>}
                  {door.features.map(f => <button key={f} {...report(door.number, f)}
                    className={facilityClass + " bg-foreground/5"}>{f}</button>)}
                </FeedbackTiles>
              </div>)}
              {!doors.length && <p className="text-sm text-muted-foreground">{next ? "暂无换乘站台门信息" : "暂无出口信息"}</p>}
            </div>
          </div>
        </section>
      })}
    </div>
    {feedback.toast}
    {shareResult && <ShareToast {...shareResult} />}
  </div>
}
