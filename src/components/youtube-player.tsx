"use client";

import { useEffect, useRef } from "react";

type YouTubePlayerProps = {
  videoId: string;
  startSeconds?: number;
  onProgress?: (currentTime: number, duration: number) => void;
};

type YouTubeMessage = {
  event?: string;
  info?: {
    currentTime?: number;
    duration?: number;
  };
};

const SAVE_INTERVAL_MS = 8000;

export default function YouTubePlayer({
  videoId,
  startSeconds = 0,
  onProgress,
}: YouTubePlayerProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const onProgressRef = useRef(onProgress);

  useEffect(() => {
    onProgressRef.current = onProgress;
  }, [onProgress]);

  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;

    let lastReportAt = 0;

    function postListening() {
      iframeRef.current?.contentWindow?.postMessage(
        JSON.stringify({ event: "listening", id: 1, channel: "widget" }),
        "https://www.youtube.com"
      );
    }

    // The embed only starts sending state after a "listening" handshake,
    // so keep pinging until the first infoDelivery message arrives.
    let listeningPing: number | null = window.setInterval(postListening, 700);

    function stopListeningPing() {
      if (listeningPing !== null) {
        window.clearInterval(listeningPing);
        listeningPing = null;
      }
    }

    function handleMessage(event: MessageEvent) {
      if (event.origin !== "https://www.youtube.com") return;

      let message: YouTubeMessage;
      try {
        message =
          typeof event.data === "string"
            ? (JSON.parse(event.data) as YouTubeMessage)
            : (event.data as YouTubeMessage);
      } catch {
        return;
      }

      if (message?.event !== "infoDelivery" || !message.info) return;
      stopListeningPing();

      const { currentTime, duration } = message.info;
      if (
        typeof currentTime !== "number" ||
        typeof duration !== "number" ||
        duration <= 0
      ) {
        return;
      }

      const now = Date.now();
      if (now - lastReportAt < SAVE_INTERVAL_MS) return;
      lastReportAt = now;
      onProgressRef.current?.(currentTime, duration);
    }

    iframe.addEventListener("load", postListening);
    window.addEventListener("message", handleMessage);
    postListening();

    return () => {
      stopListeningPing();
      iframe.removeEventListener("load", postListening);
      window.removeEventListener("message", handleMessage);
    };
  }, [videoId, startSeconds]);

  const start = Math.max(0, Math.floor(startSeconds));
  const src = `https://www.youtube.com/embed/${encodeURIComponent(
    videoId
  )}?enablejsapi=1&rel=0&playsinline=1${start > 0 ? `&start=${start}` : ""}`;

  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-black shadow-[0_0_25px_#10b98122]">
      <iframe
        key={`${videoId}-${start}`}
        ref={iframeRef}
        src={src}
        title="Lesson video"
        className="aspect-video w-full"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowFullScreen
      />
    </div>
  );
}
