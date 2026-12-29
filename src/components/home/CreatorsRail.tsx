"use client";

import { GraduationCap } from "lucide-react";
import type { Creator } from "@/lib/types";
import { cn } from "@/lib/utils";

type CreatorsRailProps = {
  creators: Creator[];
  loading: boolean;
  activeCreator: string | null;
  onSelect: (name: string) => void;
};

export default function CreatorsRail({
  creators,
  loading,
  activeCreator,
  onSelect,
}: CreatorsRailProps) {
  return (
    <section
      aria-label="Top creators"
      className="mx-auto max-w-6xl px-4 pt-12 sm:px-6"
    >
      <div className="mb-4 flex items-end justify-between gap-4">
        <div>
          <p className="font-display text-xs font-semibold uppercase tracking-[0.22em] text-primary">
            Top creators
          </p>
          <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Learn from the best
          </h2>
        </div>
        <GraduationCap
          className="hidden h-6 w-6 text-muted sm:block"
          aria-hidden="true"
        />
      </div>

      {loading ? (
        <div className="flex gap-3 overflow-hidden">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="glass h-[68px] w-[140px] shrink-0 animate-pulse rounded-2xl md:w-auto md:flex-1"
            />
          ))}
        </div>
      ) : creators.length === 0 ? (
        <p className="text-sm text-muted">Creators will appear here soon.</p>
      ) : (
        <div className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 md:grid md:grid-cols-3 md:overflow-visible lg:grid-cols-6">
          {creators.map((creator, i) => {
            const active =
              activeCreator?.toLowerCase() === creator.name.toLowerCase();
            return (
              <button
                key={creator.id ?? creator.name}
                type="button"
                onClick={() => onSelect(creator.name)}
                aria-pressed={active}
                className={cn(
                  "glass-card reveal flex w-[148px] shrink-0 snap-start items-center gap-3 rounded-2xl p-3 text-left md:w-auto",
                  active && "border-primary/60 ring-1 ring-primary/40"
                )}
                style={{ animationDelay: `${Math.min(i, 8) * 50}ms` }}
              >
                <span
                  className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-xl border border-foreground/15 font-display text-sm font-bold"
                  style={{
                    backgroundColor: creator.logo
                      ? "rgba(255,255,255,0.12)"
                      : creator.color,
                    color: "var(--background)",
                  }}
                  aria-hidden="true"
                >
                  {creator.logo ? (
                    <img
                      src={creator.logo}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    creator.initial
                  )}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-foreground">
                    {creator.name}
                  </span>
                  <span className="mt-0.5 block text-[11px] text-muted">
                    {active ? "Filtering" : "View courses"}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
