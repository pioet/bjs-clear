"use client";

import { TrainFront, Star, Info, Navigation } from "lucide-react";
import { cn } from "@/lib/utils";

export type Tab = "home" | "navigation" | "favorites" | "about";

interface BottomNavProps {
  activeTab: Tab;
  onTabChange: (tab: Tab) => void;
}

export function BottomNav({ activeTab, onTabChange }: BottomNavProps) {
  const tabs = [
    { id: "home" as const, label: "站点", icon: TrainFront },
    { id: "navigation" as const, label: "导航", icon: Navigation },
    { id: "favorites" as const, label: "收藏", icon: Star },
    { id: "about" as const, label: "我的", icon: Info },
  ];

  return (
    <nav className="flex items-center justify-around border-t border-border bg-background pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;

        return (
          <button
            key={tab.id}
            aria-current={isActive ? "page" : undefined}
            onClick={() => onTabChange(tab.id)}
            className={cn(
              "group flex flex-1 flex-col items-center gap-1 rounded-xl",
              isActive ? "text-primary" : "text-muted-foreground"
            )}
          >
            <span className={cn(
              "grid h-8 w-16 place-items-center rounded-full transition-colors group-active:bg-primary/20",
              isActive ? "bg-primary/12" : "group-hover:bg-foreground/5"
            )}>
              <Icon className="size-6" strokeWidth={isActive ? 2.5 : 2} />
            </span>
            <span className="text-xs font-medium">{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
