"use client";

import { useEffect, useRef } from "react";

type YouTubePlayer = {
  destroy: () => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getIframe: () => HTMLIFrameElement;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
};

type YouTubeEvent = {
  target: YouTubePlayer;
  data: number;
};

type YouTubeApi = {
  Player: new (
    target: HTMLElement,
    options: {
      videoId: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (event: YouTubeEvent) => void;
        onStateChange?: (event: YouTubeEvent) => void;
      };
    }
  ) => YouTubePlayer;
  PlayerState: {
    ENDED: number;
    PLAYING: number;
  };
};

declare global {
  interface Window {
    YT?: YouTubeApi;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiPromise: Promise<YouTubeApi> | null = null;

function loadYouTubeApi(): Promise<YouTubeApi> {
  if (window.YT?.Player) return Promise.resolve(window.YT);

  if (!apiPromise) {
    apiPromise = new Promise<YouTubeApi>((resolve) => {
      const previous = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        previous?.();
        resolve(window.YT as YouTubeApi);
      };

      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      document.head.appendChild(script);
    });
  }

  return apiPromise;
}

const REPORT_INTERVAL_MS = 5000;

type CoursePlayerProps = {
  videoId: string;
  title: string;
  startAt?: number;
  onProgress: (currentTime: number, duration: number) => void;
  onEnded?: () => void;
};

export default function CoursePlayer({
  videoId,
  title,
  startAt = 0,
  onProgress,
  onEnded,
}: CoursePlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const onProgressRef = useRef(onProgress);
  const onEndedRef = useRef(onEnded);

  useEffect(() => {
    onProgressRef.current = onProgress;
    onEndedRef.current = onEnded;
  });

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !videoId) return;

    let cancelled = false;
    let player: YouTubePlayer | null = null;
    let timer: ReturnType<typeof setInterval> | null = null;
    let lastReportAt = 0;

    const stopTimer = () => {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    };

    const report = () => {
      if (!player) return;
      const duration = player.getDuration();
      const current = player.getCurrentTime();
      if (duration > 0 && current >= 1) {
        onProgressRef.current(current, duration);
      }
    };

    const host = document.createElement("div");
    container.replaceChildren(host);

    loadYouTubeApi().then((YT) => {
      if (cancelled) return;

      player = new YT.Player(host, {
        videoId,
        playerVars: {
          rel: 0,
          start: Math.floor(startAt) > 0 ? Math.floor(startAt) : 0,
        },
        events: {
          onReady: (event) => {
            const iframe = event.target.getIframe();
            iframe.title = title;
            iframe.setAttribute(
              "allow",
              "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            );
            iframe.setAttribute("allowfullscreen", "true");
            if (startAt >= 1) {
              event.target.seekTo(startAt, true);
            }
          },
          onStateChange: (event) => {
            if (event.data === YT.PlayerState.PLAYING) {
              if (!timer) {
                timer = setInterval(() => {
                  const now = Date.now();
                  if (now - lastReportAt >= REPORT_INTERVAL_MS) {
                    lastReportAt = now;
                    report();
                  }
                }, 1000);
              }
              return;
            }

            stopTimer();

            if (event.data === YT.PlayerState.ENDED) {
              lastReportAt = Date.now();
              report();
              onEndedRef.current?.();
              return;
            }

            report();
          },
        },
      });
    });

    return () => {
      cancelled = true;
      stopTimer();
      report();
      if (player) {
        try {
          player.destroy();
        } catch {
          // The iframe may already have been removed from the DOM.
        }
      }
      container.replaceChildren();
    };
  }, [videoId, startAt, title]);

  if (!videoId) {
    return (
      <div className="flex aspect-video w-full items-center justify-center bg-black/60 text-sm text-gray-400">
        This lesson does not have a video yet.
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative aspect-video w-full overflow-hidden bg-black [&_iframe]:absolute [&_iframe]:inset-0 [&_iframe]:h-full [&_iframe]:w-full"
    />
  );
}
