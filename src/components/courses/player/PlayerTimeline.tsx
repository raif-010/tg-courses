"use client";

import {
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { formatTime } from "@/lib/utils";

type PlayerTimelineProps = {
  currentTime: number;
  duration: number;
  buffered: number;
  onSeek: (time: number) => void;
  onScrubStart?: () => void;
  onScrubPreview?: (time: number) => void;
  onScrubEnd?: () => void;
  onInteraction?: () => void;
};

const SEEK_STEP_SECONDS = 5;
const SEEK_THROTTLE_MS = 90;

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
}

export default function PlayerTimeline({
  currentTime,
  duration,
  buffered,
  onSeek,
  onScrubStart,
  onScrubPreview,
  onScrubEnd,
  onInteraction,
}: PlayerTimelineProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const activePointerRef = useRef<number | null>(null);
  const latestRatioRef = useRef(0);
  const lastSeekAtRef = useRef(0);

  const [scrubRatio, setScrubRatio] = useState<number | null>(null);
  const [hoverRatio, setHoverRatio] = useState<number | null>(null);

  const canSeek = Number.isFinite(duration) && duration > 0;

  const ratioFromClientX = (clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return 0;
    return clamp01((clientX - rect.left) / rect.width);
  };

  const seekToRatio = (ratio: number, throttle: boolean) => {
    if (!canSeek) return;
    const now = Date.now();
    if (throttle && now - lastSeekAtRef.current < SEEK_THROTTLE_MS) return;
    lastSeekAtRef.current = now;
    onSeek(clamp01(ratio) * duration);
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!canSeek) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (!event.isPrimary) return;

    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Some browsers refuse capture when the pointer is already released.
    }

    activePointerRef.current = event.pointerId;
    const ratio = ratioFromClientX(event.clientX);
    latestRatioRef.current = ratio;
    lastSeekAtRef.current = 0;
    setScrubRatio(ratio);
    setHoverRatio(null);

    onInteraction?.();
    onScrubStart?.();
    onScrubPreview?.(ratio * duration);
    seekToRatio(ratio, false);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!canSeek) return;

    if (activePointerRef.current === event.pointerId) {
      const ratio = ratioFromClientX(event.clientX);
      latestRatioRef.current = ratio;
      setScrubRatio(ratio);
      onScrubPreview?.(ratio * duration);
      seekToRatio(ratio, true);
      return;
    }

    if (event.pointerType === "mouse") {
      setHoverRatio(ratioFromClientX(event.clientX));
    }
  };

  const endScrub = (
    event: ReactPointerEvent<HTMLDivElement>,
    commit: boolean
  ) => {
    if (activePointerRef.current !== event.pointerId) return;
    activePointerRef.current = null;

    const ratio = commit
      ? ratioFromClientX(event.clientX)
      : latestRatioRef.current;

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      try {
        event.currentTarget.releasePointerCapture(event.pointerId);
      } catch {
        // Capture is already gone.
      }
    }

    if (commit && canSeek) {
      const finalRatio = clamp01(ratio);
      onSeek(finalRatio * duration);
      onScrubPreview?.(finalRatio * duration);
    }

    setScrubRatio(null);
    onScrubEnd?.();
    onInteraction?.();
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!canSeek) return;

    let next: number | null = null;
    switch (event.key) {
      case "ArrowLeft":
      case "ArrowDown":
        next = currentTime - SEEK_STEP_SECONDS;
        break;
      case "ArrowRight":
      case "ArrowUp":
        next = currentTime + SEEK_STEP_SECONDS;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = duration;
        break;
      default:
        return;
    }

    event.preventDefault();
    onInteraction?.();
    onSeek(Math.min(duration, Math.max(0, next)));
  };

  const displayTime = scrubRatio !== null ? scrubRatio * duration : currentTime;
  const ratio =
    scrubRatio !== null
      ? scrubRatio
      : canSeek
        ? clamp01(currentTime / duration)
        : 0;
  const bufferedRatio = clamp01(buffered);

  return (
    <div
      ref={trackRef}
      className="tg-timeline"
      role="slider"
      tabIndex={canSeek ? 0 : -1}
      aria-label="Video progress"
      aria-orientation="horizontal"
      aria-valuemin={0}
      aria-valuemax={Math.round(duration)}
      aria-valuenow={Math.round(displayTime)}
      aria-valuetext={`${formatTime(displayTime)} of ${formatTime(duration)}`}
      aria-disabled={canSeek ? undefined : true}
      data-scrubbing={scrubRatio !== null}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={(event) => endScrub(event, true)}
      onPointerCancel={(event) => endScrub(event, false)}
      onLostPointerCapture={(event) => endScrub(event, true)}
      onPointerLeave={() => setHoverRatio(null)}
      onKeyDown={handleKeyDown}
    >
      {hoverRatio !== null && canSeek && (
        <span
          className="tg-timeline-hover"
          style={
            {
              left: `clamp(1.5rem, ${hoverRatio * 100}%, calc(100% - 1.5rem))`,
            } as CSSProperties
          }
          aria-hidden="true"
        >
          {formatTime(hoverRatio * duration)}
        </span>
      )}

      <div className="tg-timeline-track" aria-hidden="true">
        <div
          className="tg-timeline-buffered"
          style={{ width: `${bufferedRatio * 100}%` }}
        />
        <div
          className="tg-timeline-progress"
          style={{ width: `${ratio * 100}%` }}
        />
        <span
          className="tg-timeline-thumb"
          style={{ left: `${ratio * 100}%` }}
        />
      </div>
    </div>
  );
}
