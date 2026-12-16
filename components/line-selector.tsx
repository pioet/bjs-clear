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
    <div className="w-24 flex-shrink-0 overflow-y-auto border-r border-border bg-background">
      {lines.map((line) => (
        <button
          key={line.id}
          ref={selectedLineId === line.id ? selectedButton : undefined}
          aria-current={selectedLineId === line.id}
          onClick={() => onSelectLine(line.id)}
          className={cn(
            "flex min-h-13 w-full items-center gap-1.5 px-2 py-3 text-left text-sm transition-colors",
            selectedLineId === line.id ? "font-bold" : "hover:bg-foreground/5"
          )}
          style={{
            backgroundColor: selectedLineId === line.id
              ? `color-mix(in srgb, ${line.color} 16%, transparent)`
              : undefined,
          }}
        >
          <span
            aria-hidden
            className={cn("w-1 shrink-0 rounded-full transition-all",
              selectedLineId === line.id ? "h-7" : "h-4"
            )}
            style={{ backgroundColor: line.color }}
          />
          {line.name}
        </button>
      ))}
    </div>
  );
}
