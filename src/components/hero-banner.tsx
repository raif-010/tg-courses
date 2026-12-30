"use client";

import Link from "next/link";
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
};

const AUTOPLAY_MS = 6500;

const DISPLAY_LINE =
  "block select-none whitespace-nowrap bg-clip-text font-display text-[clamp(3.5rem,12.5vw,10.5rem)] uppercase leading-[0.82] tracking-[-0.01em] text-transparent";

export default function HeroBanner({
  banners,
  loading,
  signedIn,
}: HeroBannerProps) {
  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovering, setHovering] = useState(false);
  const count = banners.length;

  useEffect(() => {
    if (count > 0 && slide >= count) setSlide(0);
  }, [count, slide]);

  useEffect(() => {
    if (count < 2 || paused || hovering) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      setSlide((prev) => (prev + 1) % count);
    }, AUTOPLAY_MS);
    return () => window.clearInterval(timer);
  }, [count, paused, hovering]);

  if (loading) {
    return (
      <div
        aria-hidden
        className="h-[400px] animate-pulse rounded-[20px] border border-white/10 bg-white/[0.04] sm:h-[430px] lg:h-[444px]"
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
  const displayTitle = current.title.trim().toUpperCase();
  const displayHighlight = current.highlight.trim().toUpperCase();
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
      className="relative h-[400px] overflow-hidden rounded-[20px] bg-[#050706] outline-none ring-offset-2 ring-offset-[#020a08] focus-visible:ring-2 focus-visible:ring-orange-400 sm:h-[430px] lg:h-[444px]"
    >
      {current.image && (
        <div
          aria-hidden
          className="absolute inset-y-0 right-0 w-[78%] bg-cover bg-center [mask-image:linear-gradient(to_left,black_30%,transparent_95%)] sm:w-[64%] lg:w-[58%]"
          style={{ backgroundImage: `url("${current.image}")` }}
        />
      )}

      <div
        aria-hidden
        className="absolute inset-0 bg-[radial-gradient(120%_90%_at_0%_0%,rgba(16,185,129,0.22),transparent_55%)]"
      />

      {/* Oversized display type, cropped at the card edge like the reference */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-y-0 right-[-1%] z-10 flex w-[96%] flex-col items-end justify-center overflow-hidden sm:right-[-2%] sm:w-[80%]"
      >
        {displayTitle && (
          <span
            className={`${DISPLAY_LINE} bg-gradient-to-b from-[#ffc46b] via-[#f97316] to-[#7a2e05] drop-shadow-[0_10px_0_rgba(0,0,0,0.35)]`}
          >
            {displayTitle}
          </span>
        )}
        {displayHighlight && (
          <span
            className={`${DISPLAY_LINE} bg-gradient-to-b from-white via-white/75 to-white/10`}
          >
            {displayHighlight}
          </span>
        )}
      </div>

      {/* Legibility gradients over the artwork and display type */}
      <div
        aria-hidden
        className="absolute inset-0 z-20 bg-[linear-gradient(to_right,#050706_0%,rgba(5,7,6,0.94)_24%,rgba(5,7,6,0.45)_46%,transparent_68%)]"
      />
      <div
        aria-hidden
        className="absolute inset-0 z-20 bg-[linear-gradient(to_top,#050706_0%,rgba(5,7,6,0.72)_20%,transparent_52%,rgba(5,7,6,0.25)_100%)]"
      />

      <div className="relative z-30 flex h-full flex-col justify-end p-5 pr-14 sm:p-7 sm:pr-24 lg:p-9 lg:pr-28">
        <div key={index} className="banner-reveal max-w-[560px]">
          <h1 className="text-balance text-[26px] font-bold leading-tight text-white sm:text-3xl lg:text-[34px]">
            {current.title}{" "}
            {current.highlight && (
              <span className="text-orange-400">{current.highlight}</span>
            )}
          </h1>

          {(tags.length > 0 || meta) && (
            <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-2">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-[5px] bg-red-600 px-2 py-0.5 text-[11px] font-bold uppercase leading-tight tracking-wide text-white"
                >
                  {tag}
                </span>
              ))}
              {meta && (
                <span className="text-xs font-medium text-white/70 sm:text-[13px]">
                  {meta}
                </span>
              )}
            </div>
          )}

          <Link
            href={href}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-black transition hover:bg-white/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            Open chapter
            <svg
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="h-4 w-4"
              aria-hidden="true"
            >
              <path
                d="M4 10h11m-4-4 4 4-4 4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </Link>
        </div>
      </div>

      {/* Dash pagination + autoplay toggle */}
      <div className="absolute bottom-4 right-4 z-40 flex items-center gap-1.5 sm:bottom-6 sm:right-6">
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
              <svg
                viewBox="0 0 24 24"
                fill="currentColor"
                className="h-4 w-4"
                aria-hidden="true"
              >
                <path d="M8 5.5v13l10.5-6.5z" />
              </svg>
            ) : (
              <svg
                viewBox="0 0 24 24"
                fill="currentColor"
                className="h-4 w-4"
                aria-hidden="true"
              >
                <rect x="7" y="5.5" width="3.5" height="13" rx="1" />
                <rect x="13.5" y="5.5" width="3.5" height="13" rx="1" />
              </svg>
            )}
          </button>
        )}
      </div>

      <p className="sr-only" aria-live="polite">
        Slide {index + 1} of {count}: {current.title} {current.highlight}
      </p>
    </section>
  );
}
