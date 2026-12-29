"use client";

import { Gift } from "lucide-react";
import { COURSE_CATEGORIES, cn } from "@/lib/utils";

type CategoryRailProps = {
  countByCategory: Record<string, number>;
  total: number;
  category: string;
  freeOnly: boolean;
  onSelectCategory: (value: string) => void;
  onToggleFree: () => void;
};

export default function CategoryRail({
  countByCategory,
  total,
  category,
  freeOnly,
  onSelectCategory,
  onToggleFree,
}: CategoryRailProps) {
  const items = [
    { value: "All", count: total },
    ...COURSE_CATEGORIES.map((value) => ({
      value,
      count: countByCategory[value] ?? 0,
    })),
  ];

  return (
    <div
      className="no-scrollbar -mx-1 flex items-center gap-2 overflow-x-auto px-1 py-1"
      role="group"
      aria-label="Filter courses by category"
    >
      {items.map((item) => {
        const active = !freeOnly && category === item.value;
        return (
          <button
            key={item.value}
            type="button"
            onClick={() => onSelectCategory(item.value)}
            aria-pressed={active}
            className={cn(
              "shrink-0",
              active ? "glass-chip-active" : "glass-chip"
            )}
          >
            {item.value}
            <span className="rounded-full bg-foreground/10 px-1.5 py-0.5 text-[10px] font-bold tabular-nums">
              {item.count}
            </span>
          </button>
        );
      })}

      <span className="h-5 w-px shrink-0 bg-foreground/15" aria-hidden="true" />

      <button
        type="button"
        onClick={onToggleFree}
        aria-pressed={freeOnly}
        className={cn("shrink-0", freeOnly ? "glass-chip-active" : "glass-chip")}
      >
        <Gift className="h-3.5 w-3.5" aria-hidden="true" />
        Free
      </button>
    </div>
  );
}
