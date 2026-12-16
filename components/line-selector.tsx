"use client";

import { useLayoutEffect, useRef } from "react";
import { MetroLine } from "@/lib/metro-data";
import { cn } from "@/lib/utils";

interface LineSelectorProps {
  lines: MetroLine[];
  selectedLineId: string;
  onSelectLine: (lineId: string) => void;
}

export function LineSelector({
  lines,
  selectedLineId,
  onSelectLine,
}: LineSelectorProps) {
  const selectedButton = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    selectedButton.current?.scrollIntoView({ block: "nearest" });
  }, [selectedLineId]);

  return (
    <div className="w-24 flex-shrink-0 overflow-y-auto border-r border-border bg-foreground/[0.025] py-1">
      {lines.map((line) => {
        const selected = selectedLineId === line.id;
        return (
          <button
            key={line.id}
            ref={selected ? selectedButton : undefined}
            aria-current={selected}
            onClick={() => onSelectLine(line.id)}
            className="group flex w-full"
          >
            <span
              className={cn(
                "grid min-h-13 w-full place-items-center text-sm transition-colors",
                selected
                  ? "font-bold"
                  : "font-medium text-muted-foreground group-hover:bg-foreground/5 group-active:bg-foreground/10"
              )}
              style={selected ? {
                backgroundColor: `color-mix(in srgb, ${line.color} 16%, var(--background))`,
                color: `color-mix(in srgb, ${line.color} 48%, var(--foreground))`,
              } : undefined}
            >
              {line.name}
            </span>
          </button>
        );
      })}
    </div>
  );
}
