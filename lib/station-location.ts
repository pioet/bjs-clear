import locations from "@/data/location.json";

const byName: Record<string, { lng: number; lat: number }> = locations;

export function getStationMapUrl(stationName: string): string | undefined {
  const location = byName[stationName];
  if (!location) return undefined;

  const { lng, lat } = location;
  if (!Number.isFinite(lng) || !Number.isFinite(lat) ||
      Math.abs(lng) > 180 || Math.abs(lat) > 90) return undefined;

  const query = new URLSearchParams({
    lng: String(lng),
    lat: String(lat),
    zoom: "18",
  });
  return `https://www.amap.com/ssr/embed/place?${query}`;
}
