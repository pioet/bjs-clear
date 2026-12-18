"use client";

import { useState, useEffect, useMemo } from "react";
import { metroLines, type FavoriteStation, type StationRef } from "@/lib/metro-data";
import { buildStationSharePath, parseStationShareParams } from "@/lib/station-share";
import { LineSelector } from "@/components/line-selector";
import { DirectionSwitch } from "@/components/direction-switch";
import { StationList } from "@/components/station-list";
import { SearchBar } from "@/components/search-bar";
import { RouteView, RouteFavorites, useTrips, isSavedRoute, sameRoute } from "@/components/route-view";
import { parseRoute, type SavedRoute, type Trip } from "@/lib/routes";
import { BottomNav, type Tab } from "@/components/bottom-nav";
import { FavoritesView } from "@/components/favorites-view";
import { AboutView } from "@/components/about-view";
import { SearchResults } from "@/components/search-results";
import { StationDetail } from "@/components/station-detail";
import { Train } from "lucide-react";

type DetailBackTarget =
  | { view: "home"; lineId: string }
  | { view: "search"; query: string }
  | { view: "favorites" | "navigation" }
  | { view: "detail"; lineId: string; stationIndex: number };

export default function MetroApp() {
  const [selectedLineId, setSelectedLineId] = useState("1");
  const [reversedLines, setReversedLines] = useState<Record<string, boolean>>({});
  const [lastStationIndex, setLastStationIndex] = useState<number>();
  const [searchActive, setSearchActive] = useState(false);
  const [recent, setRecent] = useState<StationRef[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<Tab>(
    "home"
  );
  const [routes, saveRoutes] = useTrips<SavedRoute>("metro-route-favorites", isSavedRoute);
  const [planner, setPlanner] = useState<{ initial: Trip | SavedRoute; id: number }>({
    initial: { from: "", to: "" }, id: 0,
  });
  function openPlanner(initial: Trip | SavedRoute) {
    setPlanner(previous => ({ initial, id: previous.id + 1 }));
    handleTabChange("navigation");
  }
  function toggleRoute(route: SavedRoute) {
    saveRoutes(routes.some(item => sameRoute(route, item))
      ? routes.filter(item => !sameRoute(route, item))
      : [route, ...routes]);
  }

  const [savedFavorites, setFavorites] = useState<FavoriteStation[] | null>(null);
  const favorites = savedFavorites ?? [];
  const [selectedStation, setSelectedStation] = useState<{
    lineId: string;
    stationIndex: number;
  } | null>(null);
  const [detailHistory, setDetailHistory] = useState<DetailBackTarget[]>([]);
  const [urlResolved, setUrlResolved] = useState(false);

  const activeLineId = selectedStation?.lineId ?? selectedLineId;
  const reversed = reversedLines[activeLineId] ?? false;
  function toggleDirection() {
    setReversedLines(previous => ({
      ...previous,
      [activeLineId]: !previous[activeLineId],
    }));
  }

  useEffect(() => {
    const shared = parseRoute(window.location.search);
    if (shared) {
      openPlanner(shared);
      window.history.replaceState(null, "", "/");
      setUrlResolved(true);
      return;
    }
    const parsed = parseStationShareParams(window.location.search);
    if (parsed) {
      setSelectedLineId(parsed.lineId);
      setReversedLines((previous) => ({
        ...previous,
        [parsed.lineId]: parsed.reversed,
      }));
      setSelectedStation({
        lineId: parsed.lineId,
        stationIndex: parsed.stationIndex,
      });
      setActiveTab("home");
      setSearchActive(false);
    }
    setUrlResolved(true);
  }, []);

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

  const activeLine = useMemo(
    () => metroLines.find((line) => line.id === activeLineId) || metroLines[0],
    [activeLineId]
  );

  const side = activeLine.directions[reversed ? 1 : 0].side;
  const directionFavorites = favorites.filter(
    item => item.lineId === activeLine.id && item.side === side
  );
  const currentStation = selectedStation && activeLine.stations[selectedStation.stationIndex];
  const currentFavorite = directionFavorites.find(item => item.stationName === currentStation?.name);

  useEffect(() => {
    if (!urlResolved) return;
    const isStationPath =
      window.location.pathname === "/station" ||
      window.location.pathname === "/station/";
    if (selectedStation && currentStation) {
      if (isStationPath) {
        const nextUrl = buildStationSharePath(activeLine, currentStation.name, side);
        const currentUrl = `${window.location.pathname}${window.location.search}`;
        if (currentUrl !== nextUrl) {
          window.history.replaceState(null, "", nextUrl);
        }
      }
      return;
    }

    if (isStationPath || new URLSearchParams(window.location.search).has("name")) {
      window.history.replaceState(null, "", "/");
    }
  }, [urlResolved, selectedStation, currentStation, activeLine, side]);

  function removeFavorite(favorite: FavoriteStation) {
    setFavorites(previous => previous?.filter(item => item !== favorite) ?? []);
  }

  function toggleFavorite() {
    if (!currentStation) return;
    if (currentFavorite) {
      removeFavorite(currentFavorite);
    } else {
      const favorite = { lineId: activeLine.id, stationName: currentStation.name, side };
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
    const backTarget: DetailBackTarget =
      activeTab === "favorites" || activeTab === "navigation"
        ? { view: activeTab }
        : { view: "search", query: searchQuery };
    setDetailHistory(previous => [...previous, backTarget]);
    setSelectedStation({ lineId, stationIndex });
    setSearchActive(false);
  };

  const handleStationClick = (stationIndex: number) => {
    setDetailHistory(previous => [...previous, { view: "home", lineId: selectedLineId }]);
    setSelectedStation({ lineId: selectedLineId, stationIndex });
  };

  const handleTransferLine = (lineId: string, stationIndex: number) => {
    if (selectedStation) {
      setDetailHistory(previous => [
        ...previous,
        { view: "detail", lineId: selectedStation.lineId, stationIndex: selectedStation.stationIndex },
      ]);
    }
    setSelectedStation({ lineId, stationIndex });
  };

  const handleBackFromDetail = () => {
    const previousTarget = detailHistory[detailHistory.length - 1];
    setDetailHistory(previous => previous.slice(0, -1));

    if (!previousTarget) {
      if (selectedStation && selectedStation.lineId === selectedLineId) {
        setLastStationIndex(selectedStation.stationIndex);
      }
      setSelectedStation(null);
      return;
    }

    if (previousTarget.view === "detail") {
      setSelectedStation({
        lineId: previousTarget.lineId,
        stationIndex: previousTarget.stationIndex,
      });
      return;
    }

    if (previousTarget.view === "home") {
      if (selectedStation && selectedStation.lineId === previousTarget.lineId) {
        setLastStationIndex(selectedStation.stationIndex);
      }
      setSelectedLineId(previousTarget.lineId);
      setSelectedStation(null);
      setSearchActive(false);
      setActiveTab("home");
      return;
    }

    if (previousTarget.view === "search") {
      setSelectedStation(null);
      setSearchQuery(previousTarget.query);
      setSearchActive(true);
      setActiveTab("home");
      return;
    }

    setSelectedStation(null);
    setActiveTab(previousTarget.view);
  };

  const handleTabChange = (tab: Tab) => {
    if (selectedStation && selectedStation.lineId === selectedLineId) {
      setLastStationIndex(selectedStation.stationIndex);
    }
    setDetailHistory([]);
    setSelectedStation(null);
    setSearchActive(false);
    setSearchQuery("");
    setActiveTab(tab);
  };

  const isSearching = searchActive && activeTab === "home";

  return (
    <div className="flex flex-col h-dvh bg-background max-w-md mx-auto border-x border-border">
      {activeTab === "about" && (
        <header className="flex items-center justify-center gap-2 bg-primary px-4 py-4 text-primary-foreground">
          <Train className="size-6" />
          <h1 className="text-xl font-bold">京铁门儿清</h1>
        </header>
      )}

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
        {!selectedStation && activeTab === "home" && !isSearching && (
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
              <DirectionSwitch line={activeLine} reversed={reversed} onToggle={toggleDirection} />
              <StationList
                line={activeLine}
                reversed={reversed}
                favoriteStations={directionFavorites}
                key={selectedLineId}
                currentIndex={lastStationIndex}
                onStationClick={handleStationClick}
              />
            </div>
          </>
        )}

        {selectedStation && (
          <StationDetail
            onBack={handleBackFromDetail}
            onPlan={() => openPlanner({ from: "", to: currentStation!.name })}
            line={activeLine}
            reversed={reversed}
            onToggleDirection={toggleDirection}
            stationIndex={selectedStation.stationIndex}
            isFavorite={!!currentFavorite}
            onToggleFavorite={toggleFavorite}
            onNavigate={(index) =>
              setSelectedStation({ ...selectedStation, stationIndex: index })
            }
            onTransferLine={handleTransferLine}
          />
        )}

        {!selectedStation && activeTab === "home" && isSearching && (
          <SearchResults
            recent={recent}
            query={searchQuery}
            onSelectStation={handleSelectStation}
          />
        )}

        <div className={activeTab === "navigation" && !selectedStation ? "min-w-0 flex-1" : "hidden"}>
          <RouteView key={planner.id} initial={planner.initial}
            saved={routes} toggle={toggleRoute} open={handleSelectStation} />
        </div>

        {!selectedStation && activeTab === "favorites" && (
          <FavoritesView
            favorites={favorites}
            routes={routes.length ? <RouteFavorites items={routes} open={openPlanner} remove={toggleRoute} /> : null}
            onRemoveFavorite={removeFavorite}
            onStationClick={handleSelectStation}
          />
        )}

        {!selectedStation && activeTab === "about" && <AboutView />}
      </main>

      {/* 底部导航 */}
      <BottomNav
        activeTab={activeTab}
        onTabChange={(tab) => {
          if (tab === "navigation" && activeTab === tab) {
            openPlanner({ from: "", to: "" });
          } else {
            handleTabChange(tab);
          }
        }}
      />
    </div>
  );
}
