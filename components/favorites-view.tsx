"use client";

import { Star, Trash2 } from "lucide-react";
import { metroLines, type FavoriteStation } from "@/lib/metro-data";

interface FavoritesViewProps {
  favorites: FavoriteStation[];
  onRemoveFavorite: (favorite: FavoriteStation) => void;
  onStationClick: (lineId: string, stationName: string, side: FavoriteStation["side"]) => void;
}

export function FavoritesView({
  favorites,
  onRemoveFavorite,
  onStationClick,
}: FavoritesViewProps) {
  if (favorites.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground p-8">
        <Star className="h-16 w-16 mb-4 opacity-30" />
        <p className="text-lg font-medium">暂无收藏</p>
        <p className="text-sm mt-2 text-center">
          在站点详情页点击星标，收藏当前方向
        </p>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-4">
      <h2 className="text-lg font-semibold mb-4">我的收藏</h2>
      <div className="space-y-3">
        {favorites.map((favorite) => {
          const line = metroLines.find((l) => l.id === favorite.lineId);
          const direction = line?.directions.find(item => item.side === favorite.side);
          if (!line || !direction) return null;
          const label = `${line.name} ${favorite.stationName} ${direction.name}方向`;

          return (
            <div
              key={`${favorite.lineId}-${favorite.stationName}-${favorite.side}`}
              className="flex items-center gap-1 overflow-hidden rounded-xl border bg-card pr-1"
            >
              <button
                aria-label={label}
                className="row-action min-w-0 flex-1 py-3"
                onClick={() =>
                  onStationClick(favorite.lineId, favorite.stationName, favorite.side)
                }
              >
                <Star className="h-5 w-5 text-yellow-500 fill-yellow-500" />
                <span className="flex flex-col gap-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{favorite.stationName}</span>
                    <span
                      className="rounded px-1.5 py-0.5 text-xs font-medium"
                      style={{
                        backgroundColor: `color-mix(in srgb, ${line.color} 16%, var(--card))`,
                        color: `color-mix(in srgb, ${line.color} 48%, var(--foreground))`,
                      }}
                    >
                      {line.name}
                    </span>
                  </span>
                  <span className="text-sm text-muted-foreground">{direction.name}方向</span>
                </span>
              </button>
              <button
                aria-label={`移除收藏 ${label}`}
                onClick={() => onRemoveFavorite(favorite)}
                className="icon-action text-destructive"
              >
                <Trash2 className="h-5 w-5 text-destructive" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
