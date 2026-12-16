import locations from "@/data/location.json";

export interface StationLocation {
  lng: number;
  lat: number;
  zoom?: number;
}

const byName: Record<string, StationLocation> = locations;

export function getStationLocation(name: string) {
  const location = byName[name];
  if (!location || !Number.isFinite(location.lng) || !Number.isFinite(location.lat)
    || Math.abs(location.lng) > 180 || Math.abs(location.lat) > 90) return undefined;
  return location;
}
