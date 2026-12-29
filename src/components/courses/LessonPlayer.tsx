"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { FastForward, Loader2, Play, RotateCcw, Video } from "lucide-react";
import { db } from "@/lib/firebase";
import type { Lesson } from "@/lib/types";
import { cn } from "@/lib/utils";
import { loadYouTubeApi, YT_STATE, type YTPlayer } from "./player/youtube";
import PlayerControls from "./player/PlayerControls";

const HOLD_DELAY_MS = 350;
const HOLD_RELEASE_ANIMATION_MS = 220;
const AUTO_HIDE_MS = 2800;

type HoldPhase = "idle" | "on" | "off";

export type SavedLessonProgress = {
  lessonId: string | null;
  currentTime: number;
  duration: number;
} | null;

type LessonPlayerProps = {
  lesson: Lesson | null;
  uid: string;
  courseId: string;
  courseTitle: string;
  courseImage: string;
  resume: SavedLessonProgress;
  previousLesson?: Lesson | null;
  nextLesson?: Lesson | null;
  onSelectLesson?: (lessonId: string) => void;
};

function getResumeSeconds(
  lesson: Lesson | null,
  resume: SavedLessonProgress
) {
  if (
    lesson &&
    resume &&
    resume.lessonId === lesson.id &&
    resume.currentTime > 5 &&
    (!resume.duration || resume.currentTime < resume.duration - 10)
  ) {
    return Math.floor(resume.currentTime);
  }
  return 0;
}

export default function LessonPlayer({
  lesson,
  uid,
  courseId,
  courseTitle,
  courseImage,
  resume,
  previousLesson = null,
  nextLesson = null,
  onSelectLesson,
}: LessonPlayerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const shellRef = useRef<HTMLDivElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayer | null>(null);

  const [fallback, setFallback] = useState(false);
  const [ready, setReady] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [playerState, setPlayerState] = useState<number>(YT_STATE.UNSTARTED);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [volume, setVolume] = useState(100);
  const [muted, setMuted] = useState(false);
  const [rate, setRate] = useState(1);
  const [quality, setQualityState] = useState("auto");
  const [qualityLevels, setQualityLevels] = useState<string[]>([]);
  const [holdPhase, setHoldPhase] = useState<HoldPhase>("idle");
  const [controlsVisible, setControlsVisible] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [nativeFullscreen, setNativeFullscreen] = useState(false);
  const [pseudoFullscreen, setPseudoFullscreen] = useState(false);

  const playingLikeRef = useRef(false);
  const controlsVisibleRef = useRef(true);
  const menuOpenRef = useRef(false);
  const holdActiveRef = useRef(false);
  const scrubbingRef = useRef(false);
  const wasHiddenAtPressRef = useRef(false);
  const suppressClickRef = useRef(false);
  const activePointerIdRef = useRef<number | null>(null);
  const pressStartRef = useRef<{ x: number; y: number } | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const holdOffTimerRef = useRef<number | null>(null);
  const hideTimerRef = useRef<number | null>(null);
  const lastPointerMoveRef = useRef(0);

  const rateRef = useRef(1);
  const volumeRef = useRef(100);
  const mutedRef = useRef(false);
  const lastAudibleVolumeRef = useRef(100);
  const qualityRef = useRef("auto");

  const playingLike =
    playerState === YT_STATE.PLAYING || playerState === YT_STATE.BUFFERING;
  const ended = playerState === YT_STATE.ENDED;
  const silent = muted || volume === 0;
  const isFullscreen = nativeFullscreen || pseudoFullscreen;

  const clearHideTimer = useCallback(() => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }, []);

  const scheduleHide = useCallback(() => {
    clearHideTimer();
    if (
      !playingLikeRef.current ||
      menuOpenRef.current ||
      holdActiveRef.current ||
      scrubbingRef.current
    ) {
      return;
    }
    hideTimerRef.current = window.setTimeout(() => {
      hideTimerRef.current = null;
      controlsVisibleRef.current = false;
      setControlsVisible(false);
    }, AUTO_HIDE_MS);
  }, [clearHideTimer]);

  const showControls = useCallback(() => {
    controlsVisibleRef.current = true;
    setControlsVisible(true);
    scheduleHide();
  }, [scheduleHide]);

  const clearHoldTimer = useCallback(() => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  }, []);

  const releaseHold = useCallback(() => {
    clearHoldTimer();
    if (!holdActiveRef.current) return;
    holdActiveRef.current = false;
    try {
      playerRef.current?.setPlaybackRate(rateRef.current);
    } catch {
      // The player can be gone while the lesson is being swapped.
    }
    if (holdOffTimerRef.current !== null) {
      window.clearTimeout(holdOffTimerRef.current);
    }
    setHoldPhase("off");
    holdOffTimerRef.current = window.setTimeout(() => {
      holdOffTimerRef.current = null;
      setHoldPhase("idle");
    }, HOLD_RELEASE_ANIMATION_MS);
  }, [clearHoldTimer]);

  const beginHold = useCallback(() => {
    if (holdActiveRef.current) return;
    const player = playerRef.current;
    if (!player || !playingLikeRef.current) return;

    holdActiveRef.current = true;
    try {
      player.setPlaybackRate(2);
    } catch {
      holdActiveRef.current = false;
      return;
    }

    if (holdOffTimerRef.current !== null) {
      window.clearTimeout(holdOffTimerRef.current);
      holdOffTimerRef.current = null;
    }
    clearHideTimer();
    controlsVisibleRef.current = true;
    setControlsVisible(true);
    setHoldPhase("on");
  }, [clearHideTimer]);

  const togglePlay = useCallback(() => {
    const player = playerRef.current;
    if (!player) return;
    try {
      const state = player.getPlayerState();
      if (state === YT_STATE.PLAYING || state === YT_STATE.BUFFERING) {
        player.pauseVideo();
      } else {
        if (state === YT_STATE.ENDED) player.seekTo(0, true);
        player.playVideo();
      }
    } catch (err) {
      console.error("[v0] play toggle failed:", err);
    }
    showControls();
  }, [showControls]);

  const seekTo = useCallback((time: number) => {
    const next = Math.max(0, time);
    setCurrentTime(next);
    try {
      playerRef.current?.seekTo(next, true);
    } catch {
      // Seeking before the player is ready is a no-op.
    }
  }, []);

  const applyVolume = useCallback((value: number) => {
    const next = Math.min(100, Math.max(0, Math.round(value)));
    volumeRef.current = next;
    setVolume(next);
    if (next > 0) lastAudibleVolumeRef.current = next;

    const player = playerRef.current;
    if (!player) return;
    try {
      player.setVolume(next);
      if (next > 0 && mutedRef.current) {
        player.unMute();
        mutedRef.current = false;
        setMuted(false);
      }
    } catch {
      // Volume changes are dropped if the iframe is mid-reload.
    }
  }, []);

  const toggleMute = useCallback(() => {
    const player = playerRef.current;
    const isSilent = mutedRef.current || volumeRef.current === 0;

    if (isSilent) {
      const restore =
        volumeRef.current === 0
          ? lastAudibleVolumeRef.current || 60
          : volumeRef.current;
      volumeRef.current = restore;
      setVolume(restore);
      if (restore > 0) lastAudibleVolumeRef.current = restore;
      try {
        player?.setVolume(restore);
        player?.unMute();
      } catch {
        // Ignore iframe that is not ready yet.
      }
      mutedRef.current = false;
      setMuted(false);
      return;
    }

    try {
      player?.mute();
    } catch {
      // Ignore iframe that is not ready yet.
    }
    mutedRef.current = true;
    setMuted(true);
  }, []);

  const applyRate = useCallback((next: number) => {
    rateRef.current = next;
    setRate(next);
    if (holdActiveRef.current) return;
    try {
      playerRef.current?.setPlaybackRate(next);
    } catch {
      // Ignore iframe that is not ready yet.
    }
  }, []);

  const handleQualityChange = useCallback((next: string) => {
    qualityRef.current = next;
    setQualityState(next);
    try {
      playerRef.current?.setPlaybackQuality?.(
        next === "auto" ? "default" : next
      );
    } catch {
      // Quality selection is advisory in the YouTube IFrame API.
    }
  }, []);

  const handleMenuOpenChange = useCallback(
    (open: boolean) => {
      menuOpenRef.current = open;
      setMenuOpen(open);
      if (open) {
        clearHideTimer();
        controlsVisibleRef.current = true;
        setControlsVisible(true);
      }
    },
    [clearHideTimer]
  );

  const handleScrubActive = useCallback(
    (active: boolean) => {
      scrubbingRef.current = active;
      if (active) {
        clearHideTimer();
        controlsVisibleRef.current = true;
        setControlsVisible(true);
      } else {
        scheduleHide();
      }
    },
    [clearHideTimer, scheduleHide]
  );

  const finishPress = useCallback(
    (pointerId: number | null) => {
      clearHoldTimer();
      releaseHold();
      activePointerIdRef.current = null;
      pressStartRef.current = null;
      const overlay = overlayRef.current;
      if (pointerId !== null && overlay?.hasPointerCapture(pointerId)) {
        try {
          overlay.releasePointerCapture(pointerId);
        } catch {
          // Capture may already be released.
        }
      }
    },
    [clearHoldTimer, releaseHold]
  );

  const handleOverlayPointerDown = (
    event: ReactPointerEvent<HTMLDivElement>
  ) => {
    if (!ready) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (!event.isPrimary) return;

    wasHiddenAtPressRef.current = !controlsVisibleRef.current;
    showControls();
    suppressClickRef.current = false;
    clearHoldTimer();

    activePointerIdRef.current = event.pointerId;
    pressStartRef.current = { x: event.clientX, y: event.clientY };
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Capture is a nice-to-have; pointerup on the overlay still works.
    }

    holdTimerRef.current = window.setTimeout(() => {
      holdTimerRef.current = null;
      // Keep suppressing the click until the press ends, however long it lasts.
      suppressClickRef.current = true;
      beginHold();
    }, HOLD_DELAY_MS);
  };

  const handleOverlayPointerMove = (
    event: ReactPointerEvent<HTMLDivElement>
  ) => {
    if (activePointerIdRef.current !== event.pointerId) return;
    const start = pressStartRef.current;
    if (!start || holdActiveRef.current) return;

    if (
      Math.hypot(event.clientX - start.x, event.clientY - start.y) > 16
    ) {
      // Treat a drag as a drag, not a hold or a tap.
      clearHoldTimer();
      suppressClickRef.current = true;
    }
  };

  const handleOverlayPointerUp = (
    event: ReactPointerEvent<HTMLDivElement>
  ) => {
    if (activePointerIdRef.current !== event.pointerId) return;
    finishPress(event.pointerId);
  };

  const handleOverlayPointerCancel = (
    event: ReactPointerEvent<HTMLDivElement>
  ) => {
    if (activePointerIdRef.current !== event.pointerId) return;
    finishPress(event.pointerId);
  };

  const handleOverlayLostPointerCapture = (
    event: ReactPointerEvent<HTMLDivElement>
  ) => {
    if (activePointerIdRef.current !== event.pointerId) return;
    finishPress(null);
  };

  const handleOverlayTouchCancel = () => {
    if (activePointerIdRef.current === null && !holdActiveRef.current) return;
    finishPress(activePointerIdRef.current);
  };

  const handleOverlayClick = () => {
    if (!ready) return;
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    if (wasHiddenAtPressRef.current) {
      wasHiddenAtPressRef.current = false;
      return;
    }
    togglePlay();
  };

  const handleShellPointerMove = () => {
    if (!ready) return;
    const now = performance.now();
    if (now - lastPointerMoveRef.current < 120) return;
    lastPointerMoveRef.current = now;
    showControls();
  };

  const toggleFullscreen = useCallback(() => {
    const shell = shellRef.current;
    if (!shell) return;
    showControls();

    if (document.fullscreenElement === shell) {
      void document.exitFullscreen().catch(() => {});
      return;
    }
    if (pseudoFullscreen) {
      setPseudoFullscreen(false);
      return;
    }

    if (typeof shell.requestFullscreen === "function") {
      try {
        void shell.requestFullscreen().catch(() => setPseudoFullscreen(true));
        return;
      } catch {
        // Fall back to the in-page fullscreen presentation below.
      }
    }
    setPseudoFullscreen(true);
  }, [pseudoFullscreen, showControls]);

  const handlePrevious = () => {
    if (!previousLesson || !onSelectLesson) return;
    onSelectLesson(previousLesson.id);
  };

  const handleNext = () => {
    if (!nextLesson || !onSelectLesson) return;
    onSelectLesson(nextLesson.id);
  };

  // Auto-hide: visible whenever paused, holding, scrubbing, or a menu is open.
  useEffect(() => {
    playingLikeRef.current = playingLike;
    if (!playingLike || menuOpen || holdActiveRef.current || scrubbingRef.current) {
      clearHideTimer();
      controlsVisibleRef.current = true;
      setControlsVisible(true);
    } else {
      scheduleHide();
    }
  }, [playingLike, menuOpen, holdPhase, clearHideTimer, scheduleHide]);

  // Fullscreen state changes (including Esc).
  useEffect(() => {
    const handleChange = () =>
      setNativeFullscreen(document.fullscreenElement === shellRef.current);
    document.addEventListener("fullscreenchange", handleChange);
    return () => document.removeEventListener("fullscreenchange", handleChange);
  }, []);

  // In-page fullscreen fallback for browsers without element fullscreen.
  useEffect(() => {
    if (!pseudoFullscreen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPseudoFullscreen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [pseudoFullscreen]);

  // Release a hold if the window loses focus while the pointer is down.
  useEffect(() => {
    const abortPress = () => {
      if (activePointerIdRef.current === null && !holdActiveRef.current) return;
      clearHoldTimer();
      releaseHold();
      activePointerIdRef.current = null;
      pressStartRef.current = null;
      suppressClickRef.current = true;
    };
    const handleVisibility = () => {
      if (document.visibilityState === "hidden") abortPress();
    };
    window.addEventListener("blur", abortPress);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      window.removeEventListener("blur", abortPress);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [clearHoldTimer, releaseHold]);

  // Clear pending UI timers on unmount.
  useEffect(() => {
    return () => {
      if (holdTimerRef.current !== null) window.clearTimeout(holdTimerRef.current);
      if (holdOffTimerRef.current !== null) {
        window.clearTimeout(holdOffTimerRef.current);
      }
      if (hideTimerRef.current !== null) window.clearTimeout(hideTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!lesson?.youtubeId || !container) return;

    let cancelled = false;
    let player: YTPlayer | null = null;
    let tickId: number | null = null;
    let saveId: number | null = null;
    let lastSavedSecond = -1;
    const currentLesson = lesson;

    const startSeconds = getResumeSeconds(currentLesson, resume);

    // Reset per-lesson playback UI before the next iframe is created.
    if (holdOffTimerRef.current !== null) {
      window.clearTimeout(holdOffTimerRef.current);
      holdOffTimerRef.current = null;
    }
    clearHoldTimer();
    clearHideTimer();
    holdActiveRef.current = false;
    playingLikeRef.current = false;
    scrubbingRef.current = false;
    setHoldPhase("idle");
    setReady(false);
    setHasStarted(false);
    setPlayerState(YT_STATE.UNSTARTED);
    setCurrentTime(startSeconds);
    setDuration(0);
    setBuffered(0);
    setQualityLevels([]);
    setQualityState(qualityRef.current);
    controlsVisibleRef.current = true;
    setControlsVisible(true);

    const saveProgress = async (target: YTPlayer, force = false) => {
      try {
        if (typeof target?.getCurrentTime !== "function") return;
        const current = Math.max(0, Math.floor(target.getCurrentTime() || 0));
        const total = Math.max(0, Math.floor(target.getDuration() || 0));
        if (!force && current === lastSavedSecond) return;
        if (total <= 0 && current <= 0) return;
        lastSavedSecond = current;

        await setDoc(
          doc(db, "users", uid, "progress", courseId),
          {
            courseId,
            courseTitle,
            courseImage: courseImage || "",
            lessonId: currentLesson.id,
            lessonTitle: currentLesson.title,
            currentTime: current,
            duration: total,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      } catch (err) {
        console.error("[v0] progress save failed:", err);
      }
    };

    const stopSaveTimer = () => {
      if (saveId !== null) {
        window.clearInterval(saveId);
        saveId = null;
      }
    };

    const stopTimers = () => {
      stopSaveTimer();
      if (tickId !== null) {
        window.clearInterval(tickId);
        tickId = null;
      }
    };

    const startTick = () => {
      if (tickId !== null) return;
      tickId = window.setInterval(() => {
        if (!player) return;
        try {
          const time = player.getCurrentTime();
          const total = player.getDuration();
          const loaded = player.getVideoLoadedFraction();
          if (Number.isFinite(time)) {
            setCurrentTime((prev) =>
              Math.abs(prev - time) > 0.05 ? time : prev
            );
          }
          if (Number.isFinite(total) && total > 0) {
            setDuration((prev) =>
              Math.abs(prev - total) > 0.2 ? total : prev
            );
          }
          if (Number.isFinite(loaded)) {
            setBuffered((prev) =>
              Math.abs(prev - loaded) > 0.01
                ? Math.min(1, Math.max(0, loaded))
                : prev
            );
          }
        } catch {
          // The iframe can briefly reject API calls while it mounts.
        }
      }, 200);
    };

    container.innerHTML = "";
    const target = document.createElement("div");
    container.appendChild(target);

    loadYouTubeApi().then((api) => {
      if (cancelled) return;
      if (!api?.Player) {
        setFallback(true);
        return;
      }

      player = new api.Player(target, {
        width: "100%",
        height: "100%",
        videoId: currentLesson.youtubeId,
        playerVars: {
          rel: 0,
          playsinline: 1,
          modestbranding: 1,
          controls: 0,
          disablekb: 1,
          fs: 0,
          iv_load_policy: 3,
          ...(startSeconds ? { start: startSeconds } : {}),
        },
        events: {
          onReady: (event) => {
            if (cancelled) return;
            const active = event.target ?? player;
            if (!active) return;
            player = active;
            playerRef.current = active;

            // The custom controls below replace YouTube's own chrome.
            const frame = container.querySelector("iframe");
            if (frame) {
              frame.setAttribute("aria-hidden", "true");
              frame.setAttribute("tabindex", "-1");
            }

            try {
              active.setVolume(volumeRef.current);
              if (mutedRef.current) active.mute();
              active.setPlaybackRate(rateRef.current);
              if (qualityRef.current !== "auto") {
                active.setPlaybackQuality?.(qualityRef.current);
              }
            } catch (err) {
              console.error("[v0] initial player settings failed:", err);
            }

            try {
              const levels =
                typeof active.getAvailableQualityLevels === "function"
                  ? active.getAvailableQualityLevels()
                  : [];
              if (!cancelled) {
                setQualityLevels(Array.isArray(levels) ? levels : []);
              }
              const total = active.getDuration();
              if (!cancelled && Number.isFinite(total) && total > 0) {
                setDuration(total);
              }
              const time = active.getCurrentTime();
              if (!cancelled && Number.isFinite(time)) setCurrentTime(time);
            } catch (err) {
              console.error("[v0] player metadata read failed:", err);
            }

            if (!cancelled) {
              setReady(true);
              startTick();
            }
          },
          onStateChange: (event) => {
            if (cancelled) return;
            const state = event.data;
            const active =
              event.target &&
              typeof event.target.getCurrentTime === "function"
                ? event.target
                : player;
            if (!active) return;
            if (
              state === YT_STATE.PLAYING ||
              state === YT_STATE.BUFFERING ||
              state === YT_STATE.ENDED
            ) {
              setHasStarted(true);
            }
            setPlayerState(state);

            if (state === YT_STATE.PLAYING) {
              try {
                active.setPlaybackRate(
                  holdActiveRef.current ? 2 : rateRef.current
                );
              } catch {
                // Rate is re-applied on the next state change.
              }
              try {
                const levels = active.getAvailableQualityLevels?.();
                if (Array.isArray(levels) && levels.length > 1) {
                  setQualityLevels(levels);
                }
              } catch {
                // Quality levels are optional metadata.
              }
              if (saveId === null) {
                saveId = window.setInterval(() => {
                  if (player) void saveProgress(player);
                }, 8000);
              }
              if (tickId === null) startTick();
            } else if (
              state === YT_STATE.ENDED ||
              state === YT_STATE.PAUSED
            ) {
              stopSaveTimer();
              releaseHold();
              void saveProgress(active, true);
            }
          },
          onError: (event) => {
            console.error("[v0] YouTube player error:", event.data);
            if (!cancelled) setFallback(true);
          },
        },
      });
      playerRef.current = player;
    });

    return () => {
      cancelled = true;
      stopTimers();
      clearHoldTimer();
      if (holdOffTimerRef.current !== null) {
        window.clearTimeout(holdOffTimerRef.current);
        holdOffTimerRef.current = null;
      }
      holdActiveRef.current = false;

      if (player) {
        try {
          // Never leave YouTube stuck on the temporary 2x rate.
          player.setPlaybackRate(rateRef.current);
        } catch {
          // The player may already be torn down.
        }
        try {
          void saveProgress(player, true);
        } catch (err) {
          console.error("[v0] progress flush failed:", err);
        }
        try {
          player.destroy();
        } catch {
          // Player may already be removed from the DOM.
        }
      }
      if (playerRef.current === player) playerRef.current = null;
      container.innerHTML = "";
    };
  }, [
    lesson,
    uid,
    courseId,
    courseTitle,
    courseImage,
    resume,
    clearHoldTimer,
    clearHideTimer,
    releaseHold,
  ]);

  const resumeSeconds = getResumeSeconds(lesson, resume);
  const hasVideo = Boolean(lesson?.youtubeId);
  const showCustomPlayer = hasVideo && !fallback;

  return (
    <div className="glass-panel p-2 sm:p-2.5">
      <div
        ref={shellRef}
        className={cn(
          "tg-player-shell relative aspect-video w-full rounded-[1.15rem] bg-background",
          pseudoFullscreen && "tg-player-shell--pseudo"
        )}
        onPointerMove={handleShellPointerMove}
      >
        {showCustomPlayer ? (
          <>
            <div className="absolute inset-0 overflow-hidden rounded-[inherit]">
              <div
                ref={containerRef}
                className="absolute inset-0 h-full w-full"
              />
            </div>

            {lesson?.youtubeId && (
              <div
                className="tg-player-poster"
                data-hidden={hasStarted && !ended ? "true" : "false"}
                style={{
                  backgroundImage: `url("https://i.ytimg.com/vi/${encodeURIComponent(lesson.youtubeId)}/maxresdefault.jpg"), url("https://i.ytimg.com/vi/${encodeURIComponent(lesson.youtubeId)}/hqdefault.jpg")`,
                }}
                aria-hidden="true"
              />
            )}

            {ready && (
              <div
                className="tg-player-scrim pointer-events-none absolute inset-0 z-10 rounded-[inherit]"
                data-visible={controlsVisible ? "true" : "false"}
                aria-hidden="true"
              />
            )}

            <div
              ref={overlayRef}
              className="tg-player-overlay absolute inset-0 z-10"
              data-controls={controlsVisible ? "visible" : "hidden"}
              aria-hidden="true"
              onPointerDown={handleOverlayPointerDown}
              onPointerMove={handleOverlayPointerMove}
              onPointerUp={handleOverlayPointerUp}
              onPointerCancel={handleOverlayPointerCancel}
              onLostPointerCapture={handleOverlayLostPointerCapture}
              onTouchCancel={handleOverlayTouchCancel}
              onClick={handleOverlayClick}
              onContextMenu={(event) => event.preventDefault()}
            />

            {ready && !playingLike && (
              <div
                className="pointer-events-none absolute inset-0 z-10 grid place-items-center"
                aria-hidden="true"
              >
                <span className="tg-center-play">
                  {ended ? (
                    <RotateCcw
                      className="h-6 w-6 sm:h-7 sm:w-7"
                      aria-hidden="true"
                    />
                  ) : (
                    <Play
                      className="h-6 w-6 translate-x-0.5 sm:h-7 sm:w-7"
                      fill="currentColor"
                      aria-hidden="true"
                    />
                  )}
                </span>
              </div>
            )}

            {!ready && (
              <div
                className="pointer-events-none absolute inset-0 z-10 grid place-items-center"
                role="status"
              >
                <span className="tg-player-spinner">
                  <Loader2
                    className="h-5 w-5 animate-spin text-accent"
                    aria-hidden="true"
                  />
                </span>
                <span className="sr-only">Loading video player</span>
              </div>
            )}

            {holdPhase !== "idle" && (
              <div
                className="tg-hold-indicator"
                role="status"
                aria-live="polite"
              >
                <span
                  className={cn(
                    "tg-hold-pill",
                    holdPhase === "on" ? "is-on" : "is-off"
                  )}
                >
                  <FastForward className="h-4 w-4" aria-hidden="true" />
                  <span>2× SPEED</span>
                </span>
              </div>
            )}

            {ready && lesson && (
              <PlayerControls
                key={lesson.id}
                visible={controlsVisible}
                playing={playingLike}
                ended={ended}
                currentTime={currentTime}
                duration={duration}
                buffered={buffered}
                volume={volume}
                muted={silent}
                rate={rate}
                quality={quality}
                qualityLevels={qualityLevels}
                hasPrevious={Boolean(previousLesson && onSelectLesson)}
                hasNext={Boolean(nextLesson && onSelectLesson)}
                fullscreen={isFullscreen}
                onPlayPause={togglePlay}
                onPrevious={handlePrevious}
                onNext={handleNext}
                onSeek={seekTo}
                onScrubActiveChange={handleScrubActive}
                onVolumeChange={applyVolume}
                onToggleMute={toggleMute}
                onRateChange={applyRate}
                onQualityChange={handleQualityChange}
                onToggleFullscreen={toggleFullscreen}
                onMenuOpenChange={handleMenuOpenChange}
                onInteraction={showControls}
              />
            )}
          </>
        ) : hasVideo && fallback ? (
          <div className="absolute inset-0 overflow-hidden rounded-[inherit]">
            <iframe
              src={`https://www.youtube.com/embed/${lesson?.youtubeId}?rel=0&playsinline=1${
                resumeSeconds ? `&start=${resumeSeconds}` : ""
              }`}
              title={lesson?.title ?? "Lesson video"}
              className="h-full w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              loading="lazy"
            />
          </div>
        ) : (
          <div className="absolute inset-0 grid place-items-center rounded-[inherit] px-6 text-center">
            <div>
              <Video className="mx-auto h-8 w-8 text-muted" aria-hidden="true" />
              <p className="mt-3 text-sm text-muted">
                No video has been added for this lesson yet.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
