import { lineDetailData, lineColors, lineStations, transferData } from "./json-loader";
import type { LineDirection, MetroLine, Station } from "./metro-data";

export const lineOrder = [
  "1号线",
  "2号线",
  "3号线",
  "4号线",
  "5号线",
  "6号线",
  "7号线",
  "8号线",
  "9号线",
  "10号线",
  "11号线",
  "12号线",
  "13号线",
  "14号线",
  "15号线",
  "16号线",
  "17号线",
  "18号线",
  "19号线",
  "昌平线",
  "大兴机场线",
  "房山线",
  "亦庄线",
  "西郊线",
  "燕房线",
  "首都机场线",
];

// 详情表按 up 方向排列，首页站序可能相反。用起点判断，兼容环线和机场线方向名。
function getDirections(name: string, stations: Station[]): MetroLine["directions"] {
  const detail = lineDetailData[name];
  const first = stations[0].name;
  const last = stations[stations.length - 1].name;
  const reversed = detail?.stations[0]?.name === last;
  const up: LineDirection = {
    name: detail?.directions[0] || (reversed ? first : last),
    side: "up",
  };
  const down: LineDirection = {
    name: detail?.directions[1] || (reversed ? last : first),
    side: "down",
  };
  return reversed ? [down, up] : [up, down];
}

export function getAllMetroLines(): MetroLine[] {
  return lineOrder
    .filter((name) => lineStations[name])
    .map((name, index) => {
      const stations: Station[] = lineStations[name].map((stationName) => ({
        name: stationName,
        transfers: transferData[stationName] || [],
      }));

      return {
        id: String(index + 1),
        name,
        color: lineColors[name] || lineColors["default"] || "#666666",
        directions: getDirections(name, stations),
        stations,
      };
    });
}

export const metroLines = getAllMetroLines();