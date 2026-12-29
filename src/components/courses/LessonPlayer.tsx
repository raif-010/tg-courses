"use client";

import { useEffect, useRef, useState } from "react";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { Video } from "lucide-react";
import { db } from "@/lib/firebase";
import type { Lesson } from "@/lib/types";

type YTPlayer = {
  destroy: () => void;
  getCurrentTime: () => number;
  getDuration: () => number;
};

type YouTubeApi = {
  Player: new (
    element: HTMLElement,
    options: {
      width?: string;
      height?: string;
      videoId: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: () => void;
        onStateChange?: (event: { data: number; target: YTPlayer }) => void;
      };
    }
  ) => YTPlayer;
};

declare global {
  interface Window {
    YT?: YouTubeApi;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiPromise: Promise<YouTubeApi | null> | null = null;

function loadYouTubeApi(): Promise<YouTubeApi | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (apiPromise) return apiPromise;

  apiPromise = new Promise((resolve) => {
    let settled = false;
    const finish = (api: YouTubeApi | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      resolve(api);
    };

    const timeoutId = window.setTimeout(() => finish(null), 8000);

    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      finish(window.YT ?? null);
    };

    if (document.getElementById("youtube-iframe-api")) return;

    const script = document.createElement("script");
    script.id = "youtube-iframe-api";
    script.src = "https://www.youtube.com/iframe_api";
    script.async = true;
    script.onerror = () => finish(null);
    document.head.appendChild(script);
  });

  return apiPromise;
}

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
};

export default function LessonPlayer({
  lesson,
  uid,
  courseId,
  courseTitle,
  courseImage,
  resume,
}: LessonPlayerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [fallback, setFallback] = useState(false);

  const resumeSeconds =
    lesson &&
    resume &&
    resume.lessonId === lesson.id &&
    resume.currentTime > 5 &&
    (!resume.duration || resume.currentTime < resume.duration - 10)
      ? Math.floor(resume.currentTime)
      : 0;

  useEffect(() => {
    const container = containerRef.current;
    if (!lesson?.youtubeId || !container) return;

    let cancelled = false;
    let player: YTPlayer | null = null;
    let intervalId: number | null = null;
    let lastSavedSecond = -1;
    const currentLesson = lesson;

    const saveProgress = async (target: YTPlayer, force = false) => {
      try {
        const currentTime = Math.max(0, Math.floor(target.getCurrentTime() || 0));
        const duration = Math.max(0, Math.floor(target.getDuration() || 0));
        if (!force && currentTime === lastSavedSecond) return;
        if (duration <= 0 && currentTime <= 0) return;
        lastSavedSecond = currentTime;

        await setDoc(
          doc(db, "users", uid, "progress", courseId),
          {
            courseId,
            courseTitle,
            courseImage: courseImage || "",
            lessonId: currentLesson.id,
            lessonTitle: currentLesson.title,
            currentTime,
            duration,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      } catch (err) {
        console.error("[v0] progress save failed:", err);
      }
    };

    const stopTimer = () => {
      if (intervalId !== null) {
        window.clearInterval(intervalId);
        intervalId = null;
      }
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

      const startSeconds =
        resume &&
        resume.lessonId === currentLesson.id &&
        resume.currentTime > 5 &&
        (!resume.duration || resume.currentTime < resume.duration - 10)
          ? Math.floor(resume.currentTime)
          : 0;

      player = new api.Player(target, {
        width: "100%",
        height: "100%",
        videoId: currentLesson.youtubeId,
        playerVars: {
          rel: 0,
          playsinline: 1,
          modestbranding: 1,
          ...(startSeconds ? { start: startSeconds } : {}),
        },
        events: {
          onStateChange: (event) => {
            const state = event.data;
            if (state === 1) {
              if (intervalId === null && player) {
                const active = player;
                intervalId = window.setInterval(() => {
                  void saveProgress(active);
                }, 8000);
              }
            } else if (state === 0 || state === 2) {
              stopTimer();
              void saveProgress(event.target, true);
            }
          },
        },
      });
    });

    return () => {
      cancelled = true;
      stopTimer();
      if (player) {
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
      container.innerHTML = "";
    };
  }, [lesson, uid, courseId, courseTitle, courseImage, resume]);

  return (
    <div className="glass-panel overflow-hidden p-2 sm:p-2.5">
      <div className="relative aspect-video w-full overflow-hidden rounded-[1.15rem] bg-background">
        {lesson?.youtubeId && !fallback ? (
          <div ref={containerRef} className="absolute inset-0 h-full w-full" />
        ) : lesson?.youtubeId && fallback ? (
          <iframe
            src={`https://www.youtube.com/embed/${lesson.youtubeId}?rel=0&playsinline=1${
              resumeSeconds ? `&start=${resumeSeconds}` : ""
            }`}
            title={lesson.title}
            className="absolute inset-0 h-full w-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            loading="lazy"
          />
        ) : (
          <div className="absolute inset-0 grid place-items-center px-6 text-center">
            <div>
              <Video
                className="mx-auto h-8 w-8 text-muted"
                aria-hidden="true"
              />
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
