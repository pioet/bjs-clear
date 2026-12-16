"use client";

import { useRef } from "react";
import { Search, X } from "lucide-react";

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  active: boolean;
  onActiveChange: (active: boolean) => void;
}

export function SearchBar({ value, onChange, active, onActiveChange }: SearchBarProps) {
  const input = useRef<HTMLInputElement>(null);
  function cancel() {
    onChange("");
    onActiveChange(false);
    input.current?.blur();
  }

  return (
    <div className="flex items-center gap-2 px-4 py-3">
      <div className="relative min-w-0 flex-1">
        <Search className="absolute left-3 top-3 size-5 text-muted-foreground" />
        <input
          ref={input}
          aria-label="搜索站点"
          placeholder="站名、拼音或首字母"
          value={value}
          onFocus={() => onActiveChange(true)}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape" && !event.nativeEvent.isComposing) cancel();
          }}
          className="h-11 w-full rounded-xl bg-foreground/5 pl-10 pr-11 outline-none focus:ring-2 focus:ring-primary/30"
        />
        {value && (
          <button
            aria-label="清空搜索"
            className="absolute right-0 top-0 grid size-11 place-items-center rounded-full"
            onClick={() => {
              onChange("");
              input.current?.focus();
            }}
          >
            <X className="size-4" />
          </button>
        )}
      </div>
      {active && <button className="min-h-11 min-w-11 text-primary" onClick={cancel}>取消</button>}
    </div>
  );
}
