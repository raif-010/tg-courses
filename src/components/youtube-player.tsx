"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  Check,
  LoaderCircle,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Settings,
  SkipForward,
  Volume1,
  Volume2,
  VolumeX,
} from "lucide-react";
import PlayerIntroAnimation from "@/components/player-intro-animation";
import { usePreferences } from "@/components/preferences-provider";
import { SPEED_OPTIONS } from "@/lib/preferences";

type YouTubePlayer = {
  loadVideoById: (videoId: string) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  mute: () => void;
  unMute: () => void;
  setVolume: (volume: number) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getVideoData?: () => { video_id?: string } | undefined;
  setPlaybackRate: (rate: number) => void;
  destroy: () => void;
};

type YouTubePlayerOptions = {
  videoId: string;
  playerVars?: Record<string, string | number>;
  events?: {
    onReady?: () => void;
    onStateChange?: (event: { data: number }) => void;
    onError?: (event: { data: number }) => void;
  };
};

type YouTubeApi = {
  Player: new (
    element: HTMLElement,
    options: YouTubePlayerOptions
  ) => YouTubePlayer;
};

type YouTubeWindow = Window & {
  YT?: YouTubeApi;
  onYouTubeIframeAPIReady?: () => void;
};

let ytApiPromise: Promise<YouTubeApi> | null = null;

function loadYouTubeApi(): Promise<YouTubeApi> {
  const ytWindow = window as YouTubeWindow;
  if (ytWindow.YT?.Player) return Promise.resolve(ytWindow.YT);

  if (!ytApiPromise) {
    ytApiPromise = new Promise<YouTubeApi>((resolve, reject) => {
      const previous = ytWindow.onYouTubeIframeAPIReady;
      ytWindow.onYouTubeIframeAPIReady = () => {
        previous?.();
        if (ytWindow.YT?.Player) resolve(ytWindow.YT);
        else reject(new Error("YouTube API did not initialize."));
      };

      if (
        !document.querySelector('script[src="https://www.youtube.com/iframe_api"]')
      ) {
        const script = document.createElement("script");
        script.src = "https://www.youtube.com/iframe_api";
        script.async = true;
        script.onerror = () => reject(new Error("Failed to load YouTube API."));
        document.head.appendChild(script);
      }
    });
    ytApiPromise.catch(() => {
      ytApiPromise = null;
    });
  }

  return ytApiPromise;
}

const PLAYER_STATE = {
  ENDED: 0,
  PLAYING: 1,
  PAUSED: 2,
  BUFFERING: 3,
  CUED: 5,
} as const;

const SKIP_SECONDS = 10;
const SEEK_STEP_SECONDS = 5;
const CONTROLS_HIDE_DELAY_MS = 3000;

const ICON_BUTTON_CLASS =
  "grid h-9 w-9 shrink-0 place-items-center rounded-full text-white/85 transition hover:bg-white/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent";

export function youtubeThumbnail(
  videoId: string,
  quality: "hq" | "max" = "hq"
) {
  const file = quality === "max" ? "maxresdefault" : "hqdefault";
  return `https://i.ytimg.com/vi/${videoId}/${file}.jpg`;
}

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds <= 0) return "0:00";
  const total = Math.floor(seconds);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = String(total % 60).padStart(2, "0");
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${secs}`;
  }
  return `${minutes}:${secs}`;
}

function PlayerButton({
  label,
  onClick,
  disabled,
  className = "",
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={`${ICON_BUTTON_CLASS} ${className}`}
    >
      {children}
    </button>
  );
}

type CustomYouTubePlayerProps = {
  videoId: string;
  title: string;
  startSeconds?: number;
  hasPrevious?: boolean;
  hasNext?: boolean;
  onPrevious?: () => void;
  onNext?: () => void;
  onEnded?: () => void;
  onProgress?: (currentTime: number, duration: number, videoId: string) => void;
};

export default function CustomYouTubePlayer({
  videoId,
  title,
  startSeconds = 0,
  hasNext = false,
  onNext,
  onEnded,
  onProgress,
}: CustomYouTubePlayerProps) {
  const { prefs, updatePreferences } = usePreferences();
  const speed = prefs.speed;

  const containerRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YouTubePlayer | null>(null);
  const controlsRef = useRef<HTMLDivElement>(null);
  const settingsRef = useRef<HTMLDivElement>(null);
  const initialVideoIdRef = useRef(videoId);
  const initialStartRef = useRef(startSeconds);
  const loadedVideoIdRef = useRef(videoId);
  const speedRef = useRef(speed);
  const onEndedRef = useRef(onEnded);
  const onProgressRef = useRef(onProgress);
  const introPlayedRef = useRef(false);
  const lastSecondRef = useRef(-1);
  const scrubbingRef = useRef(false);
  const durationRef = useRef(0);
  const currentTimeRef = useRef(0);

  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [hasPlayed, setHasPlayed] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [ended, setEnded] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [scrubTime, setScrubTime] = useState<number | null>(null);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(100);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [showIntro, setShowIntro] = useState(false);
  const [posterFailed, setPosterFailed] = useState(false);
  const [error, setError] = useState("");
  const [controlsHidden, setControlsHidden] = useState(false);
  const [autoHideActive, setAutoHideActive] = useState(false);

  const controlsAutoHide =
    playing &&
    !buffering &&
    !ended &&
    !settingsOpen &&
    !showIntro &&
    !error &&
    scrubTime === null;

  if (autoHideActive !== controlsAutoHide) {
    setAutoHideActive(controlsAutoHide);
    setControlsHidden(false);
  }

  useEffect(() => {
    speedRef.current = speed;
    onEndedRef.current = onEnded;
    onProgressRef.current = onProgress;
  }, [speed, onEnded, onProgress]);

  useEffect(() => {
    durationRef.current = duration;
  }, [duration]);

  useEffect(() => {
    currentTimeRef.current = scrubTime ?? currentTime;
  }, [scrubTime, currentTime]);

  const reportProgress = useCallback(() => {
    const player = playerRef.current;
    if (!player) return;
    try {
      const videoId = player.getVideoData?.()?.video_id;
      onProgressRef.current?.(
        player.getCurrentTime() || 0,
        player.getDuration() || 0,
        videoId || loadedVideoIdRef.current
      );
    } catch {
      // Player may be mid-teardown.
    }
  }, []);

  const handleStateChange = useCallback(
    (state: number) => {
      if (state === PLAYER_STATE.PLAYING) {
        setPlaying(true);
        setHasPlayed(true);
        setEnded(false);
        setBuffering(false);
        try {
          playerRef.current?.setPlaybackRate(speedRef.current);
        } catch {
          // Playback rate is not available until the video starts.
        }
        try {
          const time = playerRef.current?.getCurrentTime();
          if (typeof time === "number") setCurrentTime(time);
        } catch {
          // Time is not available yet.
        }
      } else if (state === PLAYER_STATE.PAUSED) {
        setPlaying(false);
        setBuffering(false);
        reportProgress();
      } else if (state === PLAYER_STATE.BUFFERING) {
        setBuffering(true);
      } else if (state === PLAYER_STATE.ENDED) {
        setPlaying(false);
        setBuffering(false);
        setEnded(true);
        reportProgress();
        onEndedRef.current?.();
      } else if (state === PLAYER_STATE.CUED) {
        setPlaying(false);
        setBuffering(false);
      }
    },
    [reportProgress]
  );

  useEffect(() => {
    let disposed = false;

    async function setup() {
      try {
        const YT = await loadYouTubeApi();
        const mount = mountRef.current;
        if (disposed || !mount) return;

        const start = Math.floor(initialStartRef.current);
        // The API swaps its target node for the iframe, so hand it a throwaway child.
        const host = document.createElement("div");
        mount.appendChild(host);
        playerRef.current = new YT.Player(host, {
          videoId: initialVideoIdRef.current,
          playerVars: {
            controls: 0,
            modestbranding: 1,
            rel: 0,
            iv_load_policy: 3,
            disablekb: 1,
            fs: 0,
            playsinline: 1,
            cc_load_policy: 0,
            ...(start > 3 ? { start } : {}),
          },
          events: {
            onReady: () => {
              if (disposed) return;
              setReady(true);
              try {
                playerRef.current?.setPlaybackRate(speedRef.current);
              } catch {
                // Playback rate is not available until the video starts.
              }
              try {
                const videoDuration = playerRef.current?.getDuration() ?? 0;
                if (videoDuration > 0) setDuration(videoDuration);
              } catch {
                // Duration is not available yet.
              }
            },
            onStateChange: (event) => handleStateChange(event.data),
            onError: (event) => {
              if (disposed) return;
              console.error("YouTube player error:", event.data);
              setPlaying(false);
              setBuffering(false);
              setError(
                "This video could not be loaded. It may be unavailable or embedding may be disabled."
              );
            },
          },
        });
      } catch (err) {
        console.error("Failed to initialize YouTube player:", err);
        if (!disposed) setError("Could not load the video player.");
      }
    }

    void setup();

    return () => {
      disposed = true;
      try {
        playerRef.current?.destroy();
      } catch {
        // Player may already be torn down by the iframe.
      }
      playerRef.current = null;
    };
  }, [handleStateChange]);

  useEffect(() => {
    if (!ready || loadedVideoIdRef.current === videoId) return;
    loadedVideoIdRef.current = videoId;
    setPosterFailed(false);
    setError("");
    setCurrentTime(0);
    setDuration(0);
    setScrubTime(null);
    setEnded(false);
    setShowIntro(false);
    setPlaying(false);
    setHasPlayed(false);
    setBuffering(true);
    lastSecondRef.current = -1;
    try {
      playerRef.current?.loadVideoById(videoId);
      playerRef.current?.setPlaybackRate(speedRef.current);
    } catch (err) {
      console.error("Failed to load lesson video:", err);
    }
  }, [ready, videoId]);

  useEffect(() => {
    if (!ready) return;

    const sync = () => {
      const player = playerRef.current;
      if (!player) return;
      try {
        const time = player.getCurrentTime() || 0;
        const total = player.getDuration() || 0;
        if (!scrubbingRef.current) {
          setCurrentTime((previous) =>
            Math.abs(previous - time) < 0.15 ? previous : time
          );
        }
        if (total > 0) {
          setDuration((previous) =>
            Math.abs(previous - total) < 0.5 ? previous : total
          );
        }
        const second = Math.floor(time);
        if (second !== lastSecondRef.current) {
          lastSecondRef.current = second;
          const videoId = player.getVideoData?.()?.video_id;
          onProgressRef.current?.(
            time,
            total,
            videoId || loadedVideoIdRef.current
          );
        }
      } catch {
        // Player is not reporting time yet.
      }
    };

    sync();
    const timer = window.setInterval(sync, 250);
    return () => window.clearInterval(timer);
  }, [ready]);

  useEffect(() => {
    if (!ready) return;
    try {
      playerRef.current?.setPlaybackRate(speed);
    } catch {
      // Playback rate is not available until the video starts.
    }
  }, [ready, speed]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === containerRef.current);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () =>
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  useEffect(() => {
    if (!settingsOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!settingsRef.current?.contains(event.target as Node)) {
        setSettingsOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSettingsOpen(false);
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKey);
    };
  }, [settingsOpen]);

  useEffect(() => {
    if (!controlsAutoHide) return;
    const container = containerRef.current;
    const controls = controlsRef.current;
    if (!container || !controls) return;

    let hideTimer: number | null = null;

    const clearTimer = () => {
      if (hideTimer !== null) {
        window.clearTimeout(hideTimer);
        hideTimer = null;
      }
    };

    const isEngaged = () => {
      const focused = document.activeElement;
      return (
        controls.matches(":hover") ||
        (!!focused &&
          controls.contains(focused) &&
          focused.matches(":focus-visible")) ||
        scrubbingRef.current
      );
    };

    const scheduleHide = () => {
      clearTimer();
      hideTimer = window.setTimeout(() => {
        hideTimer = null;
        if (isEngaged()) return;
        setControlsHidden(true);
      }, CONTROLS_HIDE_DELAY_MS);
    };

    const reveal = () => {
      setControlsHidden(false);
      scheduleHide();
    };

    scheduleHide();

    const handleLeave = () => {
      if (!isEngaged()) scheduleHide();
    };

    container.addEventListener("pointermove", reveal);
    container.addEventListener("pointerdown", reveal);
    container.addEventListener("keydown", reveal);
    controls.addEventListener("pointerleave", handleLeave);
    controls.addEventListener("focusout", handleLeave);

    return () => {
      clearTimer();
      container.removeEventListener("pointermove", reveal);
      container.removeEventListener("pointerdown", reveal);
      container.removeEventListener("keydown", reveal);
      controls.removeEventListener("pointerleave", handleLeave);
      controls.removeEventListener("focusout", handleLeave);
    };
  }, [controlsAutoHide]);

  const seekTo = useCallback((target: number) => {
    const player = playerRef.current;
    if (!player) return;
    const total = durationRef.current;
    const next = Math.max(0, total > 0 ? Math.min(target, total) : target);
    try {
      player.seekTo(next, true);
    } catch {
      return;
    }
    setCurrentTime(next);
    if (total > 0 && next < total - 1) setEnded(false);
  }, []);

  const play = useCallback(() => {
    const player = playerRef.current;
    if (!player) return;

    if (!introPlayedRef.current) {
      introPlayedRef.current = true;
      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      if (!reduceMotion) {
        try {
          player.pauseVideo();
        } catch {
          // Play directly if pausing fails.
        }
        setShowIntro(true);
        return;
      }
    }

    try {
      player.playVideo();
    } catch (err) {
      console.error("Failed to play video:", err);
    }
  }, []);

  const finishIntro = useCallback(() => {
    setShowIntro(false);
    try {
      playerRef.current?.playVideo();
    } catch (err) {
      console.error("Failed to play video after intro:", err);
    }
  }, []);

  const togglePlay = useCallback(() => {
    if (showIntro) return;
    const player = playerRef.current;
    if (!player) return;

    if (playing) {
      try {
        player.pauseVideo();
      } catch (err) {
        console.error("Failed to pause video:", err);
      }
      return;
    }

    if (ended) {
      try {
        player.seekTo(0, true);
      } catch {
        // The next play call restarts the ended video as well.
      }
      setCurrentTime(0);
      setScrubTime(null);
      setEnded(false);
    }

    play();
  }, [ended, play, playing, showIntro]);

  const skipBy = useCallback(
    (delta: number) => {
      seekTo(currentTimeRef.current + delta);
    },
    [seekTo]
  );

  const toggleMute = useCallback(() => {
    const player = playerRef.current;
    if (!player) return;
    try {
      if (muted) {
        player.unMute();
        setMuted(false);
        if (volume === 0) {
          player.setVolume(100);
          setVolume(100);
        }
      } else {
        player.mute();
        setMuted(true);
      }
    } catch (err) {
      console.error("Failed to change volume:", err);
    }
  }, [muted, volume]);

  function handleVolumeChange(next: number) {
    const player = playerRef.current;
    if (!player) return;
    setVolume(next);
    try {
      player.setVolume(next);
      if (next === 0) {
        player.mute();
        setMuted(true);
      } else if (muted) {
        player.unMute();
        setMuted(false);
      }
    } catch (err) {
      console.error("Failed to change volume:", err);
    }
  }

  const toggleFullscreen = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    try {
      if (document.fullscreenElement) {
        void document.exitFullscreen();
      } else {
        void container.requestFullscreen();
      }
    } catch (err) {
      console.error("Failed to toggle fullscreen:", err);
    }
  }, []);

  const retry = useCallback(() => {
    const player = playerRef.current;
    if (!player) return;
    setError("");
    setEnded(false);
    setPlaying(false);
    setBuffering(true);
    lastSecondRef.current = -1;
    try {
      player.loadVideoById(loadedVideoIdRef.current);
      player.setPlaybackRate(speedRef.current);
    } catch (err) {
      console.error("Failed to reload video:", err);
    }
  }, []);

  function handleSurfaceClick() {
    containerRef.current?.focus({ preventScroll: true });
    togglePlay();
  }

  function timeFromPointer(clientX: number, rect: DOMRect) {
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    return ratio * (durationRef.current || 0);
  }

  function handleScrubPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (durationRef.current <= 0) return;
    event.preventDefault();
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.setPointerCapture(event.pointerId);
    scrubbingRef.current = true;
    setScrubTime(timeFromPointer(event.clientX, rect));
  }

  function handleScrubPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (!scrubbingRef.current) return;
    const rect = event.currentTarget.getBoundingClientRect();
    setScrubTime(timeFromPointer(event.clientX, rect));
  }

  function handleScrubPointerUp(event: React.PointerEvent<HTMLDivElement>) {
    if (!scrubbingRef.current) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const target = timeFromPointer(event.clientX, rect);
    scrubbingRef.current = false;
    setScrubTime(null);
    seekTo(target);
  }

  function handleScrubPointerCancel() {
    scrubbingRef.current = false;
    setScrubTime(null);
  }

  function handleScrubKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const total = durationRef.current;
    if (total <= 0) return;
    let target: number | null = null;
    switch (event.key) {
      case "ArrowLeft":
      case "ArrowDown":
        target = currentTimeRef.current - SEEK_STEP_SECONDS;
        break;
      case "ArrowRight":
      case "ArrowUp":
        target = currentTimeRef.current + SEEK_STEP_SECONDS;
        break;
      case "Home":
        target = 0;
        break;
      case "End":
        target = total;
        break;
      default:
        return;
    }
    event.preventDefault();
    seekTo(target);
  }

  function handlePlayerKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) {
      return;
    }
    const target = event.target as HTMLElement;
    if (target.closest("input, textarea, select, [role='slider']")) return;
    const key = event.key.toLowerCase();

    if (key === " " || key === "k") {
      if (key === " " && target.closest("button")) return;
      event.preventDefault();
      togglePlay();
    } else if (key === "arrowleft") {
      event.preventDefault();
      skipBy(-SEEK_STEP_SECONDS);
    } else if (key === "arrowright") {
      event.preventDefault();
      skipBy(SEEK_STEP_SECONDS);
    } else if (key === "m") {
      toggleMute();
    } else if (key === "f") {
      toggleFullscreen();
    }
  }

  const controlsVisible = !controlsAutoHide || !controlsHidden;
  const shownTime = scrubTime ?? currentTime;
  const total = duration || 0;
  const progressPercent =
    total > 0 ? Math.min(100, Math.max(0, (shownTime / total) * 100)) : 0;
  const remaining = Math.max(total - shownTime, 0);
  const VolumeIcon = muted || volume === 0 ? VolumeX : volume < 50 ? Volume1 : Volume2;
  const posterSource = posterFailed
    ? youtubeThumbnail(videoId, "hq")
    : youtubeThumbnail(videoId, "max");
  // Overlay the thumbnail only before the first frame plays or after the video ends,
  // so pausing mid-video keeps the paused frame visible.
  const showPoster = (!hasPlayed || ended) && !error && !showIntro;

  return (
    <div
      ref={containerRef}
      role="group"
      tabIndex={0}
      aria-label={`Video player: ${title}`}
      onKeyDown={handlePlayerKeyDown}
      className={`watch-player relative aspect-video w-full overflow-hidden rounded-[22px] border border-white/10 bg-black shadow-[0_24px_70px_-30px_rgba(0,0,0,0.95)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
        controlsVisible ? "" : "cursor-none"
      }`}
    >
      {/* The YouTube iframe only renders the picture: it ignores pointer events and its native controls are disabled. */}
      <div
        ref={mountRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 select-none [&>iframe]:absolute [&>iframe]:inset-0 [&>iframe]:h-full [&>iframe]:w-full"
      />

      <button
        type="button"
        aria-hidden="true"
        tabIndex={-1}
        onClick={handleSurfaceClick}
        className={`absolute inset-0 z-10 h-full w-full focus-visible:outline-none ${
          controlsVisible ? "cursor-pointer" : "cursor-none"
        }`}
      />

      {showPoster && (
        <div className="pointer-events-none absolute inset-0 z-[11] overflow-hidden">
          <img
            key={videoId}
            src={posterSource}
            alt=""
            onError={() => setPosterFailed(true)}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/35" />
          <span className="absolute inset-0 grid place-items-center">
            {!ready || buffering ? (
              <span className="grid h-16 w-16 place-items-center rounded-full border border-white/25 bg-black/50 backdrop-blur-sm">
                <LoaderCircle
                  className="h-7 w-7 animate-spin text-white"
                  aria-hidden="true"
                />
              </span>
            ) : (
              <span className="grid h-16 w-16 place-items-center rounded-full border border-white/30 bg-black/50 text-white shadow-[0_14px_44px_rgba(0,0,0,0.5)] backdrop-blur-sm sm:h-20 sm:w-20">
                {ended ? (
                  <RotateCcw className="h-7 w-7 sm:h-8 sm:w-8" aria-hidden="true" />
                ) : (
                  <Play
                    className="h-8 w-8 translate-x-0.5 fill-white sm:h-9 sm:w-9"
                    aria-hidden="true"
                  />
                )}
              </span>
            )}
          </span>
        </div>
      )}

      <div
        ref={controlsRef}
        aria-hidden={!controlsVisible || undefined}
        inert={!controlsVisible || undefined}
        className={`absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/95 via-black/60 to-transparent px-2 pb-2 pt-12 transition-[opacity,transform] duration-300 ease-out sm:px-3.5 sm:pb-2.5 ${
          controlsVisible
            ? "translate-y-0 opacity-100"
            : "pointer-events-none translate-y-1.5 opacity-0"
        }`}
      >
        <div className="flex items-center gap-0.5 sm:gap-1">
          <PlayerButton label={playing ? "Pause" : "Play"} onClick={togglePlay}>
            {playing ? (
              <Pause className="h-5 w-5 fill-white" aria-hidden="true" />
            ) : (
              <Play className="h-5 w-5 translate-x-px fill-white" aria-hidden="true" />
            )}
          </PlayerButton>

          <PlayerButton
            label={`Skip back ${SKIP_SECONDS} seconds`}
            onClick={() => skipBy(-SKIP_SECONDS)}
            className="hidden sm:grid"
          >
            <span className="relative grid place-items-center">
              <RotateCcw className="h-[21px] w-[21px]" aria-hidden="true" />
              <span
                aria-hidden="true"
                className="absolute text-[7px] font-bold leading-none"
              >
                {SKIP_SECONDS}
              </span>
            </span>
          </PlayerButton>

          <PlayerButton
            label={`Skip forward ${SKIP_SECONDS} seconds`}
            onClick={() => skipBy(SKIP_SECONDS)}
            className="hidden sm:grid"
          >
            <span className="relative grid place-items-center">
              <RotateCw className="h-[21px] w-[21px]" aria-hidden="true" />
              <span
                aria-hidden="true"
                className="absolute text-[7px] font-bold leading-none"
              >
                {SKIP_SECONDS}
              </span>
            </span>
          </PlayerButton>

          {onNext && (
            <PlayerButton
              label="Next lesson"
              onClick={onNext}
              disabled={!hasNext}
              className="hidden sm:grid"
            >
              <SkipForward className="h-[18px] w-[18px]" aria-hidden="true" />
            </PlayerButton>
          )}

          <span className="ml-1 hidden w-11 shrink-0 text-center text-[11px] font-medium tabular-nums text-white/85 sm:block">
            {formatTime(shownTime)}
          </span>

          <div
            role="slider"
            tabIndex={0}
            aria-label="Seek"
            aria-valuemin={0}
            aria-valuemax={Math.round(total)}
            aria-valuenow={Math.round(shownTime)}
            aria-valuetext={`${formatTime(shownTime)} of ${formatTime(total)}`}
            aria-disabled={total <= 0}
            onPointerDown={handleScrubPointerDown}
            onPointerMove={handleScrubPointerMove}
            onPointerUp={handleScrubPointerUp}
            onPointerCancel={handleScrubPointerCancel}
            onKeyDown={handleScrubKeyDown}
            className="group/seek relative mx-1 flex h-7 min-w-0 flex-1 cursor-pointer touch-none items-center focus-visible:outline-none"
          >
            <span
              aria-hidden="true"
              className="absolute inset-x-0 h-1.5 rounded-full bg-white/25 transition-all group-hover/seek:h-2"
            />
            <span
              aria-hidden="true"
              className="absolute left-0 h-1.5 rounded-full bg-brand transition-[height] group-hover/seek:h-2"
              style={{ width: `${progressPercent}%` }}
            />
            <span
              aria-hidden="true"
              className={`absolute h-3.5 w-3.5 -translate-x-1/2 rounded-full bg-white shadow-md transition-opacity group-hover/seek:opacity-100 group-focus-visible/seek:opacity-100 ${
                scrubTime !== null ? "opacity-100" : "opacity-0"
              }`}
              style={{ left: `${progressPercent}%` }}
            />
          </div>

          <span className="hidden w-14 shrink-0 text-center text-[11px] font-medium tabular-nums text-white/85 sm:block">
            -{formatTime(remaining)}
          </span>

          <div className="hidden items-center sm:flex">
            <PlayerButton
              label={muted ? "Unmute" : "Mute"}
              onClick={toggleMute}
            >
              <VolumeIcon className="h-[18px] w-[18px]" aria-hidden="true" />
            </PlayerButton>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={muted ? 0 : volume}
              onChange={(event) => handleVolumeChange(Number(event.target.value))}
              aria-label="Volume"
              className="hidden h-1 w-16 cursor-pointer accent-brand xl:block"
            />
          </div>

          <div ref={settingsRef} className="relative">
            <PlayerButton
              label="Playback settings"
              onClick={() => setSettingsOpen((open) => !open)}
            >
              <Settings className="h-[18px] w-[18px]" aria-hidden="true" />
            </PlayerButton>
            {settingsOpen && (
              <div className="absolute bottom-11 right-0 z-30 w-44 rounded-xl border border-white/10 bg-coal/95 p-1.5 shadow-2xl backdrop-blur-xl">
                <p className="px-2 pb-1 pt-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-mist">
                  Playback speed
                </p>
                <ul aria-label="Playback speed">
                  {SPEED_OPTIONS.map((option) => {
                    const selected = option.value === speed;
                    return (
                      <li key={option.value}>
                        <button
                          type="button"
                          aria-pressed={selected}
                          onClick={() => {
                            void updatePreferences({ speed: option.value });
                            setSettingsOpen(false);
                          }}
                          className={`flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-xs transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                            selected
                              ? "bg-white/10 text-frost"
                              : "text-mist hover:bg-white/5 hover:text-frost"
                          }`}
                        >
                          {option.label}
                          {selected && (
                            <Check
                              className="h-3.5 w-3.5 text-brand"
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>

          <PlayerButton
            label={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
            onClick={toggleFullscreen}
          >
            {isFullscreen ? (
              <Minimize className="h-[18px] w-[18px]" aria-hidden="true" />
            ) : (
              <Maximize className="h-[18px] w-[18px]" aria-hidden="true" />
            )}
          </PlayerButton>
        </div>
      </div>

      {error && (
        <div className="absolute inset-0 z-30 grid place-items-center bg-black/90 px-6 text-center">
          <div className="flex max-w-sm flex-col items-center gap-3">
            <p role="alert" className="text-sm text-red-300">
              {error}
            </p>
            <button
              type="button"
              onClick={retry}
              className="glass-button rounded-full px-4 py-2 text-xs font-semibold text-frost focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              Try again
            </button>
          </div>
        </div>
      )}

      {showIntro && (
        <div className="absolute inset-0 z-30">
          <PlayerIntroAnimation onDone={finishIntro} />
        </div>
      )}
    </div>
  );
}
