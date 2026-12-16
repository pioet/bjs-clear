"use client";

import { ChevronRight } from "lucide-react";
import { metroLines, type FavoriteStation, type MetroLine } from "@/lib/metro-data";
import { normalizeSearch, stationScore } from "@/lib/station-search";

interface SearchResultsProps {
  query: string;
  recent: FavoriteStation[];
  onSelectStation: (lineId: string, stationName: string) => void;
}

const groups = new Map<string, MetroLine[]>();
for (const line of metroLines) {
  for (const station of line.stations) {
    const lines = groups.get(station.name) ?? [];
    lines.push(line);
    groups.set(station.name, lines);
  }
}

export function SearchResults({ query, recent, onSelectStation }: SearchResultsProps) {
  const keyword = normalizeSearch(query);
  const results = keyword
    ? Array.from(groups, ([name, lines]) => ({ name, lines, score: stationScore(name, keyword) }))
        .filter(item => item.score > 0)
        .sort((a, b) => b.score - a.score)
    : recent.map(({ stationName: name, lineId }) => ({
        name, lines: groups.get(name)?.filter(line => line.id === lineId) ?? [],
      }));

  return (
    <div key={keyword} className="flex-1 overflow-y-auto px-4 pb-4">
      <h2 role="status" className="mb-3 text-sm text-muted-foreground">
        {keyword
          ? results.length ? `找到 ${results.length} 个站点` : "未找到相关站点"
          : results.length ? "最近查看" : "暂无最近查看的站点"}
      </h2>
      <div className="space-y-2">
        {results.map(({ name, lines }) => (
          <section key={name + lines[0]?.id} className="overflow-hidden rounded-xl border bg-card">
            {lines.length > 1 && <h3 className="px-3 pt-3 font-semibold">{name}</h3>}
            {lines.map(line => (
              <button
                key={line.id}
                aria-label={`${name} ${line.name}`}
                onClick={() => onSelectStation(line.id, name)}
                className="row-action w-full gap-2"
              >
                {lines.length === 1 && <span className="font-medium">{name}</span>}
                <span className="ml-auto h-4 w-1 rounded-full" style={{ backgroundColor: line.color }} />
                <span className="text-sm">{line.name}</span>
                <ChevronRight className="size-4 text-muted-foreground" />
              </button>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}
