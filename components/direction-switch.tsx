import { ArrowLeftRight } from "lucide-react";
import type { MetroLine } from "@/lib/metro-data";

interface DirectionSwitchProps {
  line: MetroLine;
  reversed: boolean;
  onToggle: () => void;
  doorSide?: string;
}

export function DirectionSwitch({ line, reversed, onToggle, doorSide }: DirectionSwitchProps) {
  const current = line.directions[reversed ? 1 : 0];
  const target = line.directions[reversed ? 0 : 1];

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={`当前${current.name}方向，切换至${target.name}方向`}
      className="row-action w-full shrink-0 flex-wrap gap-x-2 gap-y-0 border-b py-1 text-sm"
    >
      <span className="font-semibold" aria-live="polite">{current.name}方向</span>
      {doorSide && <span className="text-muted-foreground">{doorSide}</span>}
      <span className="ml-auto flex shrink-0 items-center gap-1 font-medium text-primary">
        <ArrowLeftRight className="size-4" />
        换向
      </span>
    </button>
  );
}
