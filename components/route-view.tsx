"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { ArrowUpDown, ChevronRight, History, Navigation, Plus, Minus, Star, Trash2, X } from "lucide-react"
import { normalizeSearch, stationScore } from "@/lib/station-search"
import { planRoutes, reverseRouteKey, stationLines, tripStops, validTrip, type SavedRoute, type Trip } from "@/lib/routes"
import { metroLines } from "@/lib/metro-data"
import { RouteDetail, LineBadge, routeSummary, type OpenStation } from "./route-detail"

function tripLabel(trip: Trip) {
  return tripStops(trip).join(" → ")
}

export function useTrips<T extends Trip>(key: string, valid: (trip: T) => boolean) {
  const [items, setItems] = useState<T[]>([])
  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(key) ?? "[]")
      if (Array.isArray(stored)) setItems(stored.filter(valid))
    } catch { /* 存储不可用时仅在当前会话保留 */ }
  }, [key, valid])
  function save(next: T[]) {
    setItems(next)
    try { localStorage.setItem(key, JSON.stringify(next)) } catch { /* 同上 */ }
  }
  return [items, save] as const
}

export function isSavedRoute(item: SavedRoute) {
  return validTrip(item) && typeof item.key === "string"
}

export function sameRoute(a: SavedRoute, b: SavedRoute) {
  return tripLabel(a) === tripLabel(b) && a.key === b.key
}

export function RouteFavorites({ items, open, remove }: {
  items: SavedRoute[]
  open: (item: SavedRoute) => void
  remove: (item: SavedRoute) => void
}) {
  return <section className="space-y-3">
    <h2 className="text-lg font-semibold">收藏路线</h2>
    {items.map(item => <div key={tripLabel(item) + item.key} className="flex items-center rounded-xl border bg-card pr-1">
      <button className="row-action min-w-0 flex-1 py-3" onClick={() => open(item)}>
        <Star className="size-5 fill-yellow-500 text-yellow-500" />
        <span>
          <strong>{tripLabel(item)}</strong>
          <span className="mt-1 block text-sm text-muted-foreground">
            {item.key.split("|").map((leg, i, all) => {
              const [name, side, station] = leg.split(":")
              const direction = metroLines.find(l => l.name === name)?.directions.find(d => d.side === side)
              const label = name + ringLabel(direction?.name)
              return i === all.length - 1 ? label : label + " · " + station
            }).join(" → ")}
          </span>
        </span>
      </button>
      <button aria-label="移除收藏路线" className="icon-action text-destructive" onClick={() => remove(item)}>
        <Trash2 className="size-5" />
      </button>
    </div>)}
  </section>
}

function ringLabel(direction?: string) {
  return direction?.match(/（[内外]环）/)?.[0] ?? ""
}

export function RouteView({ initial, saved, toggle, open }: {
  initial: Trip | SavedRoute
  saved: SavedRoute[]
  toggle: (item: SavedRoute) => void
  open: OpenStation
}) {
  const [draft, setDraft] = useState(() => tripStops(initial))
  const [trip, setTrip] = useState<Trip | null>(validTrip(initial) ? initial : null)
  const [field, setField] = useState<number | null>(null)
  const [key, setKey] = useState("key" in initial ? initial.key : "")
  const [history, saveHistory] = useTrips<Trip>("metro-route-history", validTrip)
  const [error, setError] = useState("")
  const inputs = useRef<(HTMLInputElement | null)[]>([])
  const scroll = useRef<HTMLDivElement>(null)
  const routes = useMemo(() => trip ? planRoutes(trip) : [], [trip])
  const selected = useMemo(() => {
    if (!key || !trip) return undefined
    return routes.find(r => r.key === key) ?? planRoutes(trip, key)[0]
  }, [key, routes, trip])
  const query = normalizeSearch(field === null ? "" : draft[field] ?? "")
  const matches = query ? Array.from(stationLines.keys())
    .map(name => ({ name, score: stationScore(name, query) }))
    .filter(s => s.score).sort((a, b) => b.score - a.score).slice(0, 15) : []

  function update(next: string[]) {
    setDraft(next)
    setTrip(null)
    setError("")
    setKey("")
    scroll.current?.scrollTo(0, 0)
  }

  function finishEditing() {
    if (field !== null) inputs.current[field]?.blur()
    setField(null)
  }

  function search(values: string[], reverseKey?: string) {
    finishEditing()
    const names = values.map(s => s.trim())
    update(names)
    if (!names.every(n => stationLines.has(n))) {
      setError("请填写所有站点，或移除不需要的途经站")
      return
    }
    if (new Set(names).size !== names.length) {
      setError("起点、途经站和终点不能重复")
      return
    }
    const next = { from: names[0], via: names.slice(1, -1), to: names.at(-1)! }
    setTrip(next)
    if (reverseKey) {
      if (planRoutes(next, reverseKey).length) setKey(reverseKey)
      else setError("当前路线无法原路返回，请查看反向查询结果")
    }
    saveHistory([next, ...history.filter(h => tripLabel(h) !== tripLabel(next))].slice(0, 10))
  }

  function choose(name: string) {
    const blank = draft.indexOf("")
    const target = field ?? (blank < 0 ? draft.length - 1 : blank)
    const next = draft.with(target, name)
    update(next)
    const empty = next.indexOf("")
    if (empty >= 0) inputs.current[empty]?.focus()
    else finishEditing()
  }

  const item = selected && trip && { ...trip, key: selected.key }
  return <>
    {selected && item && <RouteDetail key={selected.key} route={selected} item={item} open={open}
      reverse={() => search(tripStops(item).reverse(), reverseRouteKey(selected))}
      saved={saved.some(s => sameRoute(item, s))} toggle={toggle} back={() => setKey("")} />}
    <div className={selected ? "hidden" : "flex h-full flex-col"}>
      <form className="max-h-[60%] shrink-0 overflow-y-auto border-b bg-card p-4" onSubmit={e => {
        e.preventDefault()
        if (field !== null && matches.length && !stationLines.has(draft[field])) choose(matches[0].name)
        else search(draft)
      }}>
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1 divide-y rounded-xl bg-foreground/5 px-3">
            {draft.map((name, i) => {
              const last = i === draft.length - 1
              const via = i > 0 && !last
              const label = i === 0 ? "起点" : last ? "终点" : "途经站 " + i
              return <div className="flex items-center gap-2" key={i}>
                <span className={"size-2.5 shrink-0 rounded-full " + (via ? "border-2 border-primary" : last ? "bg-rose-500" : "bg-emerald-600")} />
                <input ref={node => { inputs.current[i] = node }} value={name} aria-label={label}
                  placeholder={via ? label : "输入" + label + "站"}
                  className="h-11 min-w-0 flex-1 outline-none focus:placeholder:text-primary"
                  onFocus={e => { setField(i); e.target.select(); scroll.current?.scrollTo(0, 0) }}
                  onChange={e => { setField(i); update(draft.with(i, e.target.value)) }}
                  onKeyDown={e => { if (e.key === "Escape") finishEditing() }} />
                {name && <button type="button" className="grid size-8 place-items-center text-muted-foreground"
                  aria-label={"清空" + label} onClick={() => { update(draft.with(i, "")); inputs.current[i]?.focus() }}>
                  <X className="size-4" />
                </button>}
                {via && <button type="button" className="grid size-8 place-items-center text-muted-foreground"
                  aria-label={"移除" + label} onClick={() => { finishEditing(); update(draft.filter((_, index) => index !== i)) }}>
                  <Minus className="size-4" />
                </button>}
              </div>
            })}
          </div>
          <div className="flex flex-col">
            <button type="button" className="icon-action text-primary" aria-label="添加途经站" title="添加途经站" onClick={() => {
              const index = draft.length - 1
              update([...draft.slice(0, index), "", draft[index]])
              setField(index)
              requestAnimationFrame(() => inputs.current[index]?.focus())
            }}><Plus className="size-5" /></button>
            <button type="button" className="icon-action text-primary" aria-label="交换起终点" onClick={() => {
              const next = [...draft].reverse()
              finishEditing()
              if (trip) search(next)
              else update(next)
            }}><ArrowUpDown className="size-5" /></button>
          </div>
        </div>
        <button className="primary-action mt-3 w-full" type="submit"><Navigation className="size-4" />查询路线</button>
      </form>

      <div ref={scroll} className="min-h-0 flex-1 overflow-y-auto p-4">
        {error && <p role="alert" className="mb-4 text-sm text-destructive">{error}</p>}
        {query ? <>
          {matches.map(({ name }) => <button key={name} className="row-action w-full flex-wrap border-b py-2" onClick={() => choose(name)}>
            <strong>{name}</strong>
            {stationLines.get(name)?.map(line => <LineBadge key={line.id} line={line} />)}
          </button>)}
          {!matches.length && <p className="text-sm text-muted-foreground">未找到站点，请尝试站名、拼音或首字母</p>}
        </> : trip ? <section className="space-y-3" aria-label="候选路线">
          {key && !selected && <p className="text-sm text-muted-foreground">原路线已不可用，请重新选择</p>}
          {routes.map(route => <button key={route.key} onClick={() => setKey(route.key)}
            className="row-action w-full rounded-xl border bg-card py-3">
            <span className="min-w-0 flex-1 space-y-2">
              <span className="flex flex-wrap items-center gap-1">
                {route.legs.map((leg, i) => <span className="inline-flex items-center gap-1" key={leg.line.id}>
                  {i > 0 && <ChevronRight className="size-4 text-muted-foreground" />}
                  <LineBadge line={leg.line} suffix={ringLabel(leg.direction.name)} />
                </span>)}
              </span>
              <span className="block text-sm font-semibold">{routeSummary(route)}</span>
              <span className="block text-sm text-muted-foreground">
                {route.legs.length === 1 ? route.legs[0].direction.name + "方向" :
                  "换乘站 " + route.legs.slice(0, -1).map(l => l.stops.at(-1)).join(" → ")}
              </span>
            </span>
            <ChevronRight className="size-5 text-muted-foreground" />
          </button>)}
          {!routes.length && <p className="py-6 text-center text-muted-foreground">未找到符合条件的路线，请调整站点或途经顺序</p>}
        </section> : <>
          {!!history.length && <section>
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-semibold"><History className="size-4" />最近查询</h2>
              <button className="py-2 text-sm text-muted-foreground" onClick={() => saveHistory([])}>清空</button>
            </div>
            {history.map(h => <button key={tripLabel(h)} className="row-action w-full border-b px-0" onClick={() => search(tripStops(h))}>
              {tripLabel(h)}<ChevronRight className="ml-auto size-4 text-muted-foreground" />
            </button>)}
          </section>}
          {!history.length && <div className="mt-10 space-y-2 text-center text-sm text-muted-foreground">
            <Navigation className="mx-auto mb-4 size-9 text-primary" />
            <h2 className="text-base font-semibold text-foreground">路线导航</h2>
            <p>输入站名、拼音或首字母</p>
            <p>点「+」添加途经站，按顺序规划路线</p>
          </div>}
        </>}
      </div>
    </div>
  </>
}
