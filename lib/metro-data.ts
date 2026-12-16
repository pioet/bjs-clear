export interface Station {
  name: string;
  transfers?: string[];
}

export interface LineDirection {
  name: string;
  side: "up" | "down";
}

export interface MetroLine {
  id: string;
  name: string;
  color: string;
  directions: [LineDirection, LineDirection];
  stations: Station[];
}

export interface StationRef {
  lineId: string;
  stationName: string;
}

export interface FavoriteStation extends StationRef {
  side: LineDirection["side"];
}

export { metroLines } from "./data-adapter";
