"use client";

import { useEffect } from "react";

export const PLAYER_INTRO_DURATION_MS = 2800;

const WORDMARK = "TG Courses";

type PlayerIntroAnimationProps = {
  onDone: () => void;
};

export default function PlayerIntroAnimation({ onDone }: PlayerIntroAnimationProps) {
  useEffect(() => {
    const timer = window.setTimeout(onDone, PLAYER_INTRO_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [onDone]);

  return (
    <div className="player-intro absolute inset-0 z-20 overflow-hidden">
      <button
        type="button"
        onClick={onDone}
        aria-label="Skip intro animation"
        className="player-intro-stage absolute inset-0 flex cursor-pointer flex-col items-center justify-center gap-2 bg-[#020a08] focus-visible:outline-none sm:gap-3"
      >
        <span
          aria-hidden="true"
          className="player-intro-logo grid h-16 w-16 place-items-center text-orange-400 sm:h-20 sm:w-20"
        >
          <svg viewBox="0 0 64 64" className="h-full w-full" fill="none">
            <path
              d="M32 5 55.4 18.5v27L32 59 8.6 45.5v-27Z"
              stroke="currentColor"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            <path
              d="M26.5 23.5v17L41 32Z"
              fill="currentColor"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinejoin="round"
            />
          </svg>
        </span>

        <span className="sr-only">{WORDMARK}</span>
        <span
          aria-hidden="true"
          className="player-intro-word font-display text-3xl uppercase leading-none tracking-[0.04em] text-orange-400 sm:text-5xl"
        >
          {WORDMARK.split("").map((char, index) => (
            <span
              key={index}
              aria-hidden="true"
              className="player-intro-letter inline-block"
              style={{ animationDelay: `${0.4 + index * 0.07}s` }}
            >
              {char === " " ? "\u00A0" : char}
            </span>
          ))}
        </span>

        <span
          aria-hidden="true"
          className="player-intro-rule mt-1 h-[3px] w-20 rounded-full bg-orange-400 sm:w-28"
        />

        <span
          aria-hidden="true"
          className="player-intro-tag text-[10px] font-semibold uppercase tracking-[0.32em] text-orange-200/80 sm:text-[11px]"
        >
          Learn • Grow • Succeed
        </span>
      </button>
    </div>
  );
}
