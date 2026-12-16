import type { LineDirection, MetroLine } from "./metro-data";
import { lineDetailData, type DoorFacilities } from "./json-loader";

export interface CarriageInfo {
  carNumber: number;
  facilities: string[];
}

export interface DirectionInfo {
  doorSide: string;
  carriages: CarriageInfo[];
}

function convertDoorsToCarriages(doors: DoorFacilities): CarriageInfo[] {
  return Object.entries(doors)
    .filter((entry): entry is [string, string[]] => entry[1] !== undefined)
    .map(([doorNumber, facilities]) => ({
      carNumber: parseInt(doorNumber, 10),
      facilities,
    }))
    .sort((a, b) => a.carNumber - b.carNumber);
}

export function getDirectionInfo(
  line: MetroLine,
  stationName: string,
  direction: LineDirection
): DirectionInfo | undefined {
  const station = lineDetailData[line.name]?.stations.find(s => s.name === stationName);
  const data = station?.[direction.side];
  if (!data) return undefined;

  return {
    doorSide: data.side === "left" ? "左侧开门" : data.side === "right" ? "右侧开门" : "",
    carriages: convertDoorsToCarriages(data.doors),
  };
}
