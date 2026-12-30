"use client";

import Link from "next/link";
import { ArrowRight, Pause, Play } from "lucide-react";
import { useEffect, useState, type KeyboardEvent } from "react";

export type HeroBannerData = {
  id?: string;
  title: string;
  highlight: string;
  subtitle: string;
  details: string;
  tag: string;
  course: string;
  image: string;
};

type HeroBannerProps = {
  banners: HeroBannerData[];
  loading: boolean;
  signedIn: boolean;
  autoplayMs?: number;
};

const AUTOPLAY_MS = 6500;

export default function HeroBanner({
  banners,
  loading,
  signedIn,
  autoplayMs = AUTOPLAY_MS,
}: HeroBannerProps) {
  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovering, setHovering] = useState(false);
  const count = banners.length;

  useEffect(() => {
    if (count < 2 || paused || hovering) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      setSlide((prev) => (prev + 1) % count);
    }, autoplayMs);
    return () => window.clearInterval(timer);
  }, [count, paused, hovering, autoplayMs]);

  if (loading) {
    return (
      <div
        aria-hidden="true"
        className="h-[400px] w-full animate-pulse bg-coal sm:h-[455px] lg:h-[480px]"
      />
    );
  }

  if (count === 0) return null;

  const index = slide % count;
  const current = banners[index];
  const tags = current.tag
    .split("•")
    .map((tag) => tag.trim())
    .filter(Boolean);
  const meta = [current.subtitle, current.details]
    .map((part) => part.trim())
    .filter(Boolean)
    .join("  ·  ");
  const href = signedIn
    ? `/courses/${current.course}`
    : `/login?course=${current.course}`;

  function step(direction: number) {
    setSlide((prev) => (prev + direction + count) % count);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (count < 2) return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      step(-1);
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      step(1);
    }
  }

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured courses"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      onFocus={() => setHovering(true)}
      onBlur={() => setHovering(false)}
      className="relative h-[400px] w-full overflow-hidden bg-night outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/70 sm:h-[455px] lg:h-[480px]"
    >
      {current.image && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url("${current.image}")` }}
        />
      )}

      {/* Darken the top for the floating nav and the bottom for the title */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(11,11,11,0.55)_0%,rgba(11,11,11,0.06)_24%,rgba(11,11,11,0.12)_52%,rgba(11,11,11,0.86)_88%,#0b0b0b_100%)]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(to_right,rgba(11,11,11,0.72)_0%,rgba(11,11,11,0.25)_38%,transparent_62%)]"
      />

      <div className="relative z-10 mx-auto flex h-full w-full max-w-[1340px] flex-col justify-end px-5 pb-7 sm:px-10 sm:pb-8">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div key={index} className="banner-reveal min-w-0 max-w-[680px]">
            <h1 className="text-balance text-[27px] font-bold leading-[1.15] tracking-[-0.01em] text-white sm:text-[32px] lg:text-[35px]">
              {current.title}
              {current.highlight ? ` ${current.highlight}` : ""}
            </h1>

            {(tags.length > 0 || meta) && (
              <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-2">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-[4px] bg-brand px-2 py-1 text-[10.5px] font-bold uppercase leading-none tracking-wide text-[color:var(--brand-ink)]"
                  >
                    {tag}
                  </span>
                ))}
                {meta && (
                  <span className="text-[12.5px] font-medium text-white/80">
                    {meta}
                  </span>
                )}
              </div>
            )}

            <Link
              href={href}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-snow px-4 py-2.5 text-[13px] font-semibold leading-none text-ink transition hover:bg-white/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Open course
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 pb-1">
            {banners.map((item, i) => (
              <button
                key={item.id ?? `${item.title}-${i}`}
                type="button"
                onClick={() => setSlide(i)}
                aria-label={`Show slide ${i + 1}: ${item.title}`}
                aria-current={i === index}
                className={`h-[3px] rounded-full transition-all duration-300 ${
                  i === index
                    ? "w-7 bg-white"
                    : "w-5 bg-white/35 hover:bg-white/70"
                }`}
              />
            ))}

            {count > 1 && (
              <button
                type="button"
                onClick={() => setPaused((prev) => !prev)}
                aria-label={paused ? "Play slideshow" : "Pause slideshow"}
                aria-pressed={paused}
                className="ml-1.5 grid h-7 w-7 place-items-center rounded-full text-white/85 transition hover:bg-white/10 hover:text-white"
              >
                {paused ? (
                  <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                ) : (
                  <Pause className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        Slide {index + 1} of {count}: {current.title} {current.highlight}
      </p>
    </section>
  );
}
