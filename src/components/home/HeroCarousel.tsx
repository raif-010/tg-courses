"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import type { Banner } from "@/lib/types";

type HeroCarouselProps = {
  banners: Banner[];
  loading: boolean;
  onExplore: () => void;
};

const AUTOPLAY_MS = 6500;

export default function HeroCarousel({
  banners,
  loading,
  onExplore,
}: HeroCarouselProps) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchX = useRef<number | null>(null);
  const count = banners.length;

  useEffect(() => {
    if (paused || count < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const id = window.setInterval(() => {
      setIndex((value) => (value + 1) % count);
    }, AUTOPLAY_MS);

    return () => window.clearInterval(id);
  }, [paused, count]);

  if (loading) {
    return (
      <section className="mx-auto max-w-6xl px-4 pt-5 sm:px-6">
        <div className="glass-panel animate-pulse p-2 sm:p-2.5">
          <div className="h-[520px] rounded-[1.15rem] bg-foreground/[0.05] sm:h-[560px] lg:h-[600px]" />
        </div>
      </section>
    );
  }

  if (count === 0) return null;

  const safeIndex = index % count;
  const banner = banners[safeIndex];

  const go = (direction: number) => {
    setIndex((value) => (value + direction + count) % count);
  };

  const handleTouchStart = (event: React.TouchEvent) => {
    touchX.current = event.touches[0].clientX;
  };

  const handleTouchEnd = (event: React.TouchEvent) => {
    const start = touchX.current;
    touchX.current = null;
    if (start === null) return;
    const delta = event.changedTouches[0].clientX - start;
    if (Math.abs(delta) > 48) go(delta < 0 ? 1 : -1);
  };

  return (
    <section
      className="mx-auto max-w-6xl px-4 pt-5 sm:px-6"
      aria-roledescription="carousel"
      aria-label="Featured courses"
    >
      <div
        className="glass-panel relative overflow-hidden p-2 sm:p-2.5"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocusCapture={() => setPaused(true)}
        onBlurCapture={() => setPaused(false)}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div className="relative flex min-h-[520px] flex-col overflow-hidden rounded-[1.15rem] sm:min-h-[560px] lg:min-h-[600px]">
          <div
            key={`${safeIndex}-${banner.image}`}
            className="animate-hero-zoom absolute inset-0"
          >
            {banner.image ? (
              <img
                src={banner.image}
                alt=""
                decoding="async"
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="h-full w-full bg-surface" />
            )}
          </div>

          <div
            className="absolute inset-0 bg-linear-to-t from-background via-background/75 to-background/25"
            aria-hidden="true"
          />
          <div
            className="absolute inset-0 hidden bg-linear-to-r from-background via-background/60 to-transparent lg:block"
            aria-hidden="true"
          />

          <div className="relative flex flex-1 flex-col justify-between gap-8 p-5 sm:p-8 lg:p-10">
            <div className="flex items-start justify-between gap-3">
              <span className="inline-flex max-w-[62%] items-center rounded-full border border-primary/40 bg-primary/15 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-primary backdrop-blur-md sm:text-[11px] sm:tracking-[0.18em]">
                <span className="truncate">{banner.tag}</span>
              </span>

              <div className="flex items-center gap-1.5 sm:gap-2">
                <span
                  className="rounded-full border border-foreground/15 bg-background/40 px-2.5 py-1.5 text-[11px] font-semibold tabular-nums text-foreground backdrop-blur-md sm:px-3 sm:text-xs"
                  aria-live="polite"
                >
                  {String(safeIndex + 1).padStart(2, "0")} /{" "}
                  {String(count).padStart(2, "0")}
                </span>
                <button
                  type="button"
                  className="glass-icon-btn h-9 w-9 sm:h-10 sm:w-10"
                  aria-label="Show previous featured course"
                  onClick={() => go(-1)}
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="glass-icon-btn h-9 w-9 sm:h-10 sm:w-10"
                  aria-label="Show next featured course"
                  onClick={() => go(1)}
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div key={`copy-${safeIndex}`} className="reveal max-w-2xl">
              <h1 className="font-display text-[2rem] font-extrabold leading-[1.08] tracking-tight text-foreground text-balance sm:text-5xl lg:text-[3.6rem]">
                {banner.title}{" "}
                <span className="text-primary">{banner.highlight}</span>
              </h1>
              <p className="mt-3 text-base font-medium text-foreground/85 sm:text-lg">
                {banner.subtitle}
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">
                {banner.details}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                {banner.course ? (
                  <Link
                    href={`/courses/${banner.course}`}
                    className="glass-btn-primary px-5 py-3.5 text-[0.95rem] sm:px-6"
                  >
                    Start learning
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                ) : (
                  <button
                    type="button"
                    className="glass-btn-primary px-5 py-3.5 text-[0.95rem] sm:px-6"
                    onClick={onExplore}
                  >
                    Start learning
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
                <button
                  type="button"
                  className="glass-btn px-5 py-3.5 text-[0.95rem] sm:px-6"
                  onClick={onExplore}
                >
                  Explore courses
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
