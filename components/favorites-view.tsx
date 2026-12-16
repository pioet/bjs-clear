"use client";

import { Star, Trash2 } from "lucide-react";
import { metroLines, type FavoriteStation } from "@/lib/metro-data";

interface FavoritesViewProps {
  favorites: FavoriteStation[];
  onRemoveFavorite: (lineId: string, stationName: string) => void;
  onStationClick: (lineId: string, stationName: string) => void;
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
          在站点详情页点击星标即可收藏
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
          if (!line) return null;

          return (
            <div
              key={`${favorite.lineId}-${favorite.stationName}`}
              className="flex items-center gap-1 overflow-hidden rounded-xl border bg-card pr-1"
            >
              <button
                className="row-action flex-1 py-2"
                onClick={() =>
                  onStationClick(favorite.lineId, favorite.stationName)
                }
              >
                <Star className="h-5 w-5 text-yellow-500 fill-yellow-500" />
                <span>
                  <span className="block font-medium">{favorite.stationName}</span>
                  <span
                    className="text-xs px-1.5 py-0.5 rounded text-white"
                    style={{ backgroundColor: line.color }}
                  >
                    {line.name}
                  </span>
                </span>
              </button>
              <button
                aria-label={`移除收藏 ${line.name} ${favorite.stationName}`}
                onClick={() => onRemoveFavorite(favorite.lineId, favorite.stationName)}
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
