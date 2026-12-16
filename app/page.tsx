"use client";

import { useState, useEffect, useMemo } from "react";
import { metroLines, type FavoriteStation, type StationRef } from "@/lib/metro-data";
import { LineSelector } from "@/components/line-selector";
import { DirectionSwitch } from "@/components/direction-switch";
import { StationList } from "@/components/station-list";
import { SearchBar } from "@/components/search-bar";
import { BottomNav } from "@/components/bottom-nav";
import { FavoritesView } from "@/components/favorites-view";
import { AboutView } from "@/components/about-view";
import { SearchResults } from "@/components/search-results";
import { StationDetail } from "@/components/station-detail";
import { Train, ChevronLeft } from "lucide-react";

export default function MetroApp() {
  const [selectedLineId, setSelectedLineId] = useState("1");
  const [reversedLines, setReversedLines] = useState<Record<string, boolean>>({});
  const reversed = reversedLines[selectedLineId] ?? false;
  function toggleDirection() {
    setReversedLines(previous => ({
      ...previous,
      [selectedLineId]: !previous[selectedLineId],
    }));
  }

  const [lastStationIndex, setLastStationIndex] = useState<number>();
  const [searchActive, setSearchActive] = useState(false);
  const [recent, setRecent] = useState<StationRef[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"home" | "favorites" | "about">(
    "home"
  );
  const [savedFavorites, setFavorites] = useState<FavoriteStation[] | null>(null);
  const favorites = savedFavorites ?? [];
  const [selectedStation, setSelectedStation] = useState<{
    lineId: string;
    stationIndex: number;
  } | null>(null);

  useEffect(() => {
    try {
      const saved: StationRef[] = JSON.parse(localStorage.getItem("metro-recent") ?? "[]");
      setRecent(saved.filter(item => metroLines.some(line =>
        line.id === item.lineId && line.stations.some(station => station.name === item.stationName)
      )).slice(0, 8));
    } catch {
      setRecent([]);
    }
  }, []);

  useEffect(() => {
    if (!selectedStation) return;
    const { lineId, stationIndex } = selectedStation;
    const stationName = metroLines.find(line => line.id === lineId)?.stations[stationIndex]?.name;
    if (!stationName) return;
    setRecent(previous => [
      { lineId, stationName },
      ...previous.filter(item => item.lineId !== lineId || item.stationName !== stationName),
    ].slice(0, 8));
  }, [selectedStation]);

  useEffect(() => {
    if (!recent.length) return;
    try {
      localStorage.setItem("metro-recent", JSON.stringify(recent));
    } catch {
      // 禁用本地存储时仍可在当前会话查看历史。
    }
  }, [recent]);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("metro-favorites") ?? "[]");
      if (!Array.isArray(saved)) return;
      const restored: FavoriteStation[] = [];
      for (const item of saved) {
        const line = metroLines.find(line => line.id === item?.lineId);
        if (!line || !line.stations.some(station => station.name === item.stationName)) continue;
        // 旧版收藏未记录方向，沿用该线路首页的默认站序。
        const side = item.side === "up" || item.side === "down"
          ? item.side
          : line.directions[0].side;
        restored.push({ lineId: line.id, stationName: item.stationName, side });
      }
      setFavorites(restored);
    } catch {
      // 无法读取时保留原存储，仍允许在当前会话收藏。
    }
  }, []);

  useEffect(() => {
    if (savedFavorites === null) return;
    try {
      localStorage.setItem("metro-favorites", JSON.stringify(savedFavorites));
    } catch {
      // 本地存储不可用时，只在本次会话中保留收藏。
    }
  }, [savedFavorites]);

  const selectedLine = useMemo(
    () => metroLines.find((line) => line.id === selectedLineId) || metroLines[0],
    [selectedLineId]
  );

  const side = selectedLine.directions[reversed ? 1 : 0].side;
  const directionFavorites = favorites.filter(
    item => item.lineId === selectedLine.id && item.side === side
  );
  const currentStation = selectedStation && selectedLine.stations[selectedStation.stationIndex];
  const currentFavorite = directionFavorites.find(item => item.stationName === currentStation?.name);

  function removeFavorite(favorite: FavoriteStation) {
    setFavorites(previous => previous?.filter(item => item !== favorite) ?? []);
  }

  function toggleFavorite() {
    if (!currentStation) return;
    if (currentFavorite) {
      removeFavorite(currentFavorite);
    } else {
      const favorite = { lineId: selectedLine.id, stationName: currentStation.name, side };
      setFavorites(previous => [...(previous ?? []), favorite]);
    }
  }

  const handleSelectStation = (
    lineId: string,
    stationName: string,
    favoriteSide?: FavoriteStation["side"]
  ) => {
    const line = metroLines.find((l) => l.id === lineId);
    if (!line) return;
    const stationIndex = line.stations.findIndex(station => station.name === stationName);
    if (stationIndex < 0) return;
    if (favoriteSide) {
      setReversedLines(previous => ({
        ...previous,
        [lineId]: line.directions[1].side === favoriteSide,
      }));
    }
    setSelectedStation({ lineId, stationIndex });
    setSelectedLineId(lineId);
    setSearchActive(false);
    setSearchQuery("");
    setActiveTab("home");
  };

  const handleStationClick = (stationIndex: number) => {
    setSelectedStation({ lineId: selectedLineId, stationIndex });
  };

  const handleBackFromDetail = () => {
    if (selectedStation) setLastStationIndex(selectedStation.stationIndex);
    setSelectedStation(null);
  };

  const handleTabChange = (tab: "home" | "favorites" | "about") => {
    handleBackFromDetail();
    setSearchActive(false);
    setSearchQuery("");
    setActiveTab(tab);
  };

  const isSearching = searchActive && activeTab === "home";

  return (
    <div className="flex flex-col h-dvh bg-background max-w-md mx-auto border-x border-border">
      {/* 顶部标题栏 */}
      <header className="flex items-center px-4 py-4 bg-primary text-primary-foreground relative">
        {selectedStation && (
          <button
            aria-label="返回站点列表"
            onClick={handleBackFromDetail}
            className="icon-action absolute left-2"
          >
            <ChevronLeft className="h-6 w-6" />
          </button>
        )}
        <div className="flex items-center justify-center gap-2 w-full">
          <Train className="h-6 w-6" />
          <h1 className="text-xl font-bold">京铁门儿清</h1>
        </div>
      </header>

      {/* 搜索栏 */}
      {activeTab === "home" && !selectedStation && (
        <SearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          active={searchActive}
          onActiveChange={setSearchActive}
        />
      )}

      {/* 主内容区 */}
      <main className="flex-1 flex overflow-hidden">
        {activeTab === "home" && !isSearching && !selectedStation && (
          <>
            {/* 线路选择器 */}
            <LineSelector
              lines={metroLines}
              selectedLineId={selectedLineId}
              onSelectLine={(id) => {
                if (id !== selectedLineId) setLastStationIndex(undefined);
                setSelectedLineId(id);
              }}
            />

            {/* 站点列表 */}
            <div className="flex min-w-0 flex-1 flex-col">
              <DirectionSwitch line={selectedLine} reversed={reversed} onToggle={toggleDirection} />
              <StationList
                line={selectedLine}
                reversed={reversed}
                favoriteStations={directionFavorites}
                key={selectedLineId}
                currentIndex={lastStationIndex}
                onStationClick={handleStationClick}
              />
            </div>
          </>
        )}

        {activeTab === "home" && !isSearching && selectedStation && (
          <StationDetail
            line={selectedLine}
            reversed={reversed}
            onToggleDirection={toggleDirection}
            stationIndex={selectedStation.stationIndex}
            isFavorite={!!currentFavorite}
            onToggleFavorite={toggleFavorite}
            onNavigate={(index) =>
              setSelectedStation({ ...selectedStation, stationIndex: index })
            }
            onTransferLine={(lineId, stationIndex) => {
              setSelectedStation({ lineId, stationIndex });
              setSelectedLineId(lineId);
            }}
          />
        )}

        {activeTab === "home" && isSearching && (
          <SearchResults
            recent={recent}
            query={searchQuery}
            onSelectStation={handleSelectStation}
          />
        )}

        {activeTab === "favorites" && (
          <FavoritesView
            favorites={favorites}
            onRemoveFavorite={removeFavorite}
            onStationClick={handleSelectStation}
          />
        )}

        {activeTab === "about" && <AboutView />}
      </main>

      {/* 底部导航 */}
      <BottomNav activeTab={activeTab} onTabChange={handleTabChange} />
    </div>
  );
}
