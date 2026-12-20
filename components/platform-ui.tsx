export const doorColumnClass = "flex h-11 w-8 shrink-0 items-center";
export const facilityClass = "inline-flex h-11 items-center justify-center rounded-lg px-3 text-sm leading-tight";

export function DoorSide({ side }: { side: string }) {
  return (
    <span className="flex items-center gap-3 text-sm font-semibold">
      <DoorSideIcon direction={side.includes("左") ? "left" : "right"} />
      {side}
    </span>
  );
}

function DoorSideIcon({ direction }: { direction: "left" | "right" }) {
  const arrowPath =
    direction === "left"
      ? "M18 10.5h-6.5V7L6 12l5.5 5v-3.5H18v-3Z"
      : "M6 10.5h6.5V7l5.5 5-5.5 5v-3.5H6v-3Z";

  return (
    <svg
      viewBox="0 0 24 24"
      className="size-8 shrink-0 text-foreground"
      fill="currentColor"
      aria-hidden="true"
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d={`M12 0a12 12 0 1 0 0 24 12 12 0 0 0 0-24Z ${arrowPath}`}
      />
    </svg>
  );
}
