import { metroLines, type LineDirection, type MetroLine } from "@/lib/metro-data";

export interface ResolvedStationShare {
  lineId: string;
  stationIndex: number;
  reversed: boolean;
}

export function buildStationSharePath(
  line: Pick<MetroLine, "name">,
  stationName: string,
  directionSide: LineDirection["side"]
): string {
  const params = new URLSearchParams({
    line: line.name,
    name: stationName,
    direction: directionSide,
  });
  return `/station?${params.toString()}`;
}

export function buildStationShareUrl(
  line: Pick<MetroLine, "name">,
  stationName: string,
  directionSide: LineDirection["side"],
  origin?: string
): string {
  const path = buildStationSharePath(line, stationName, directionSide);
  const resolvedOrigin =
    origin ?? (typeof window !== "undefined" ? window.location.origin : "");
  return resolvedOrigin ? `${resolvedOrigin}${path}` : path;
}

export function parseStationShareParams(
  input: string | URLSearchParams
): ResolvedStationShare | null {
  const params =
    typeof input === "string" ? new URLSearchParams(input) : input;

  const rawName = params.get("name")?.trim();
  if (!rawName) return null;

  const rawLine = params.get("line")?.trim();
  const rawDirection = params.get("direction")?.trim();

  let matchedLine: MetroLine | undefined;
  let stationIndex = -1;

  if (rawLine) {
    matchedLine = metroLines.find(
      (line) => line.name === rawLine || line.id === rawLine
    );
    if (matchedLine) {
      stationIndex = matchedLine.stations.findIndex(
        (station) => station.name === rawName
      );
    }
  }

  // 若未提供 line 参数或该线路下未找到同名站点，兜底匹配包含该站点的第一条线路
  if (!matchedLine || stationIndex < 0) {
    matchedLine = metroLines.find((line) =>
      line.stations.some((station) => station.name === rawName)
    );
    if (!matchedLine) return null;
    stationIndex = matchedLine.stations.findIndex(
      (station) => station.name === rawName
    );
  }

  let reversed = false;
  if (rawDirection) {
    const normalizedDir = rawDirection.replace(/方向$/, "");
    if (rawDirection === "up" || rawDirection === "down") {
      reversed = matchedLine.directions[1].side === rawDirection;
    } else if (matchedLine.directions[1].name === normalizedDir) {
      reversed = true;
    } else if (matchedLine.directions[0].name === normalizedDir) {
      reversed = false;
    }
  }

  return {
    lineId: matchedLine.id,
    stationIndex,
    reversed,
  };
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // 某些 WebView 或非安全上下文中会拒绝 Clipboard API，继续走降级方案
    }
  }

  if (typeof document === "undefined") return false;
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    textarea.style.pointerEvents = "none";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
