"use client";

import Link from "next/link";
import { Play } from "lucide-react";
import type { ProgressItem } from "@/lib/types";
import { formatPct } from "@/lib/utils";

export default function ContinueWatching({
  items,
}: {
  items: ProgressItem[];
}) {
  if (items.length === 0) return null;

  return (
    <section
      aria-label="Continue watching"
      className="mx-auto max-w-6xl px-4 pt-12 sm:px-6"
    >
      <p className="font-display text-xs font-semibold uppercase tracking-[0.22em] text-primary">
        Pick up where you left off
      </p>
      <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
        Continue watching
      </h2>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item, i) => {
          const pct = formatPct(item.currentTime, item.duration);
          return (
            <Link
              key={item.id}
              href={`/courses/${item.courseId}`}
              className="glass-card reveal group flex items-center gap-4 p-3.5"
              style={{ animationDelay: `${Math.min(i, 6) * 60}ms` }}
            >
              <div className="relative h-[68px] w-[96px] shrink-0 overflow-hidden rounded-xl border border-foreground/10">
                {item.courseImage ? (
                  <img
                    src={item.courseImage}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="grid h-full w-full place-items-center bg-foreground/[0.06]">
                    <Play className="h-5 w-5 text-primary" aria-hidden="true" />
                  </div>
                )}
                <span className="absolute inset-0 grid place-items-center bg-background/35">
                  <span className="grid h-8 w-8 place-items-center rounded-full border border-foreground/25 bg-background/60 backdrop-blur-md">
                    <Play
                      className="h-3.5 w-3.5 fill-current text-primary"
                      aria-hidden="true"
                    />
                  </span>
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-sm font-semibold text-foreground">
                  {item.courseTitle}
                </p>
                <p className="mt-0.5 truncate text-xs text-muted">
                  {item.lessonTitle || "Continue lesson"}
                </p>
                <div className="mt-2.5 flex items-center gap-2">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-foreground/10">
                    <div
                      className="h-full rounded-full bg-linear-to-r from-primary to-primary-strong"
                      style={{ width: `${Math.max(pct, 3)}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-semibold tabular-nums text-muted">
                    {pct}%
                  </span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
