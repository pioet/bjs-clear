import { metroLines, type MetroLine, type LineDirection } from "./metro-data"
import { getDirectionInfo } from "./station-details"

export type Trip = { from: string; via?: string[]; to: string }
export type SavedRoute = Trip & { key: string }
export type Leg = { line: MetroLine; direction: LineDirection; stops: string[] }
export type Route = { legs: Leg[]; count: number; key: string }

type Edge = { line: MetroLine; direction: LineDirection; to: string }
const graph = new Map<string, Edge[]>()
export const stationLines = new Map<string, MetroLine[]>()

for (const line of metroLines) {
  const names = line.stations.map(s => s.name)
  for (const name of names) {
    stationLines.set(name, [...(stationLines.get(name) ?? []), line])
  }
  function connect(from: string, to: string, reverse: boolean) {
    const edge = { line, direction: line.directions[reverse ? 1 : 0], to }
    graph.set(from, [...(graph.get(from) ?? []), edge])
  }
  if (line.name === "首都机场线") {
    // 航站楼段单向运行，不能直接把首页站序反转。
    connect("三元桥", "3号航站楼", true)
    connect("3号航站楼", "2号航站楼", false)
    connect("2号航站楼", "三元桥", false)
    names.splice(0, 2)
  }
  if (line.name === "2号线" || line.name === "10号线") names.push(names[0])
  for (let i = 1; i < names.length; i++) {
    connect(names[i - 1], names[i], false)
    connect(names[i], names[i - 1], true)
  }
}

export function tripStops({ from, via = [], to }: Trip) {
  return [from, ...via, to]
}

export function validTrip(trip: Trip) {
  if (!trip || (trip.via !== undefined && !Array.isArray(trip.via))) return false
  const stops = tripStops(trip)
  return stops.every(s => stationLines.has(s)) && new Set(stops).size === stops.length
}

export function routeLink(route: SavedRoute) {
  const params = new URLSearchParams({ from: route.from, to: route.to, route: route.key })
  for (const name of route.via ?? []) params.append("via", name)
  return "/?" + params
}

export function parseRoute(search: string): SavedRoute | null {
  const params = new URLSearchParams(search)
  const trip = { from: params.get("from") ?? "", via: params.getAll("via"), to: params.get("to") ?? "" }
  if (!validTrip(trip)) return null
  return { ...trip, key: params.get("route") ?? "" }
}

function switchesTrain(previous: Edge | undefined, edge: Edge) {
  if (!previous) return false
  if (previous.line !== edge.line) return true
  // 从 T2 去 T3 需在三元桥换向，不能将两段合并成同一趟车。
  return edge.line.name === "首都机场线" && previous.to === "三元桥" &&
    previous.direction !== edge.direction
}

type Path = { progress: number; stops: string[]; edges: Edge[]; changes: number; score: number }

function makeRoute(path: Path): Route {
  const legs: Leg[] = []
  path.edges.forEach((edge, i) => {
    const last = legs.at(-1)
    if (last && !switchesTrain(path.edges[i - 1], edge)) last.stops.push(edge.to)
    else legs.push({ line: edge.line, direction: edge.direction, stops: [path.stops[i], edge.to] })
  })
  const key = legs.map(l => [l.line.name, l.direction.side, l.stops.at(-1)].join(":")).join("|")
  return { legs, count: path.edges.length, key }
}

export function reverseRouteKey(route: Route) {
  return [...route.legs].reverse().map(({ line, direction, stops }) =>
    [line.name, direction.side === "up" ? "down" : "up", stops[0]].join(":")
  ).join("|")
}

// 按代价从小到大扩展，每个到站方向保留多个无环前缀，允许不同路线共用后半程。
export function planRoutes(trip: Trip, savedKey?: string): Route[] {
  if (!validTrip(trip)) return []
  const { from, to } = trip
  // 收藏或分享的旧方案可能已排在前五之外，按原线路、方向和换乘站重新验证。
  const savedLegs = savedKey?.split("|").map(part => part.split(":"))
  const targets = tripStops(trip).slice(1)
  const order = new Map(targets.map((name, i) => [name, i]))
  // 尚未到达的独占站只能由所属线路抵达，离开该线后不再允许折返。
  const requiredUntil = new Map<MetroLine, number>()
  targets.forEach((name, i) => {
    const lines = stationLines.get(name)!
    if (lines.length === 1) requiredUntil.set(lines[0], i)
  })
  const scale = stationLines.size + 1
  const queue: Path[] = [{ progress: 0, stops: [from], edges: [], changes: 0, score: 0 }]
  const visits = new Map<string, number>()
  const results: Route[] = []
  while (queue.length && results.length < 5) {
    const path = queue.pop()!
    const here = path.stops.at(-1)!
    const last = path.edges.at(-1)
    // 不为凑满五条而推荐明显绕远的路线，尤其是环线反向绕行。
    const best = results[0]
    if (best && path.changes >= best.legs.length - 1 &&
      (path.edges.length > best.count * 1.35 + 1 ||
       (best.count <= 3 && path.changes > best.legs.length - 1 && path.edges.length > best.count))) continue
    if (here === to) {
      const route = makeRoute(path)
      if (savedKey) return route.key === savedKey ? [route] : []
      results.push(route)
      continue
    }
    const state = path.progress + ":" + here + ":" + last?.line.id + ":" + last?.direction.side
    const seen = visits.get(state) ?? 0
    if (seen >= 5) continue
    visits.set(state, seen + 1)
    for (const edge of graph.get(here) ?? []) {
      if (path.stops.includes(edge.to)) continue
      const target = order.get(edge.to)
      if (target !== undefined && target !== path.progress) continue
      const progress = path.progress + (target === undefined ? 0 : 1)
      const changing = switchesTrain(last, edge)
      if (changing && path.edges.some(e => e.line === edge.line)) continue
      if (changing && last && (requiredUntil.get(last.line) ?? -1) >= path.progress) continue
      if (last && last.line !== edge.line) {
        const transfers = last.line.stations.find(s => s.name === here)?.transfers
        if (!transfers?.includes(edge.line.name) || !transfers.includes(last.line.name)) continue
      }
      const changes = path.changes + (changing ? 1 : 0)
      if (savedLegs) {
        const leg = savedLegs[changes]
        if (!leg || leg[0] !== edge.line.name) continue
        if ((!last || changing) && leg[1] !== edge.direction.side) continue
        if (last && changing !== (here === savedLegs[path.changes][2])) continue
      }
      const count = path.edges.length + 1
      const score = (count + 4 * changes) * scale + changes
      let low = 0, high = queue.length
      while (low < high) {
        const mid = (low + high) >>> 1
        if (queue[mid].score >= score) low = mid + 1
        else high = mid
      }
      queue.splice(low, 0, { progress, stops: [...path.stops, edge.to], edges: [...path.edges, edge], changes, score })
    }
  }
  return results
}

export function departureInfo(leg: Leg) {
  const station = leg.stops[0]
  const info = getDirectionInfo(leg.line, station, leg.direction)
  const doors = (info?.carriages ?? []).flatMap(({ carNumber, facilities }) => {
    const features = facilities.filter(f => f.includes("出口"))
    return features.length ? [{ number: String(carNumber).padStart(2, "0"), features }] : []
  })
  return { station, side: info?.doorSide, doors }
}

export function arrivalInfo(leg: Leg, next?: Leg) {
  const station = leg.stops.at(-1)!
  const info = getDirectionInfo(leg.line, station, leg.direction)
  const doors = (info?.carriages ?? []).flatMap(({ carNumber, facilities }) => {
    const labels = facilities.filter(f => {
      if (!next) return f.includes("出口")
      const direction = next.direction.name.replaceAll("（", "(").replaceAll("）", ")")
      return f === next.line.name || f === next.line.name + "[" + direction + "]"
    })
    if (!labels.length) return []
    const features = next ? facilities.filter(f => f.includes("梯")) : labels
    return [{ number: String(carNumber).padStart(2, "0"), features }]
  })
  return { station, side: info?.doorSide, doors }
}
