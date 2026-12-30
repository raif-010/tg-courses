"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { usePreferences } from "@/components/preferences-provider";
import PlayerIntroAnimation from "@/components/player-intro-animation";

export type PlayerLesson = {
  id: string;
  title: string;
  youtubeId: string;
  order: number;
  duration: string;
  description: string;
};

type YouTubePlayer = {
  loadVideoById: (videoId: string) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  setPlaybackRate: (rate: number) => void;
  destroy: () => void;
};

type YouTubePlayerOptions = {
  videoId: string;
  playerVars?: Record<string, string | number>;
  events?: {
    onReady?: () => void;
    onStateChange?: (event: { data: number }) => void;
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

      if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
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

type CoursePlayerProps = {
  courseId: string;
  courseTitle: string;
  courseImage: string;
  uid: string;
  lessons: PlayerLesson[];
  resumeLessonId?: string;
  resumeTime?: number;
};

export default function CoursePlayer({
  courseId,
  courseTitle,
  courseImage,
  uid,
  lessons,
  resumeLessonId,
  resumeTime = 0,
}: CoursePlayerProps) {
  const initialLesson =
    lessons.find((lesson) => lesson.id === resumeLessonId) ?? lessons[0];

  const [activeId, setActiveId] = useState(initialLesson?.id ?? "");
  const activeLesson = lessons.find((lesson) => lesson.id === activeId);
  const [ready, setReady] = useState(false);
  const [playerError, setPlayerError] = useState("");
  const [showIntro, setShowIntro] = useState(false);

  const { prefs } = usePreferences();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YouTubePlayer | null>(null);
  const activeIdRef = useRef(activeId);
  const lessonsRef = useRef(lessons);
  const lastSavedRef = useRef("");
  const prefsRef = useRef(prefs);
  const handleEndedRef = useRef<() => void>(() => {});
  const introPlayedRef = useRef(false);

  activeIdRef.current = activeId;
  lessonsRef.current = lessons;
  prefsRef.current = prefs;

  const handlePlayStart = useCallback(() => {
    if (introPlayedRef.current) return;
    introPlayedRef.current = true;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    try {
      playerRef.current?.pauseVideo();
    } catch {
      return;
    }
    setShowIntro(true);
  }, []);

  const saveProgress = useCallback(async () => {
    const player = playerRef.current;
    const lesson = lessonsRef.current.find(
      (item) => item.id === activeIdRef.current
    );
    if (!player || !lesson) return;

    let currentTime = 0;
    let duration = 0;
    try {
      currentTime = Math.floor(player.getCurrentTime() || 0);
      duration = Math.floor(player.getDuration() || 0);
    } catch {
      return;
    }

    if (currentTime <= 0) return;

    const marker = `${lesson.id}:${currentTime}`;
    if (marker === lastSavedRef.current) return;
    lastSavedRef.current = marker;

    try {
      await setDoc(
        doc(db, "users", uid, "progress", courseId),
        {
          courseId,
          courseTitle,
          courseImage,
          lessonId: lesson.id,
          lessonTitle: lesson.title,
          lessonOrder: lesson.order,
          currentTime,
          duration,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } catch (err) {
      console.error("Failed to save lesson progress:", err);
    }
  }, [courseId, courseTitle, courseImage, uid]);

  useEffect(() => {
    let disposed = false;
    setReady(false);
    setPlayerError("");

    async function setup() {
      try {
        const YT = await loadYouTubeApi();
        const wrapper = wrapperRef.current;
        if (disposed || !wrapper) return;

        const first =
          lessonsRef.current.find((item) => item.id === activeIdRef.current) ??
          lessonsRef.current[0];
        if (!first) return;

        const startSeconds =
          first.id === resumeLessonId && resumeTime > 3
            ? Math.floor(resumeTime)
            : 0;

        const mountNode = document.createElement("div");
        wrapper.appendChild(mountNode);

        playerRef.current = new YT.Player(mountNode, {
          videoId: first.youtubeId,
          playerVars: {
            rel: 0,
            modestbranding: 1,
            ...(startSeconds > 0 ? { start: startSeconds } : {}),
          },
          events: {
            onReady: () => {
              if (disposed) return;
              setReady(true);
              try {
                playerRef.current?.setPlaybackRate(prefsRef.current.speed);
              } catch {
                // Playback rate is not available until the video starts.
              }
            },
            onStateChange: (event) => {
              if (event.data === 0) handleEndedRef.current();
              if (event.data === 1) handlePlayStart();
            },
          },
        });
      } catch (err) {
        console.error("Failed to initialize YouTube player:", err);
        if (!disposed) setPlayerError("Could not load the video player.");
      }
    }

    setup();

    return () => {
      disposed = true;
      try {
        playerRef.current?.destroy();
      } catch {
        // Player may already be torn down by the iframe.
      }
      playerRef.current = null;
      lastSavedRef.current = "";
    };
  }, [resumeLessonId, resumeTime, handlePlayStart]);

  useEffect(() => {
    if (!ready) return;

    const timer = window.setInterval(() => {
      void saveProgress();
    }, 5000);
    const handleHide = () => {
      void saveProgress();
    };

    window.addEventListener("pagehide", handleHide);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("pagehide", handleHide);
      void saveProgress();
    };
  }, [ready, saveProgress]);

  useEffect(() => {
    if (!ready) return;
    try {
      playerRef.current?.setPlaybackRate(prefs.speed);
    } catch {
      // Playback rate is not available until the video starts.
    }
  }, [ready, prefs.speed]);

  function selectLesson(lesson: PlayerLesson) {
    if (lesson.id === activeId) return;
    void saveProgress();
    setActiveId(lesson.id);
    activeIdRef.current = lesson.id;
    if (ready && playerRef.current) {
      try {
        playerRef.current.loadVideoById(lesson.youtubeId);
        playerRef.current.setPlaybackRate(prefsRef.current.speed);
      } catch (err) {
        console.error("Failed to load lesson video:", err);
      }
    }
  }

  handleEndedRef.current = () => {
    if (!prefsRef.current.autoplay) return;
    const currentIndex = lessons.findIndex(
      (lesson) => lesson.id === activeIdRef.current
    );
    const next = lessons[currentIndex + 1];
    if (next) selectLesson(next);
  };

  const finishIntro = useCallback(() => {
    setShowIntro(false);
    try {
      playerRef.current?.playVideo();
    } catch {
      // Player may be torn down while the intro is finishing.
    }
  }, []);

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="flex flex-col gap-5">
        <div
          className="relative aspect-video w-full overflow-hidden rounded-[22px] border border-emerald-300/25 bg-black shadow-[0_0_35px_#10b98126]"
          aria-label={`${courseTitle} video player`}
        >
          <div
            ref={wrapperRef}
            className={`h-full w-full [&>div]:h-full [&>div]:w-full [&>iframe]:h-full [&>iframe]:w-full ${
              showIntro ? "player-zoom-settle" : ""
            }`}
          />
          {!ready && !playerError && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-gray-400">
              Loading video...
            </div>
          )}
          {playerError && (
            <div className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm text-red-300">
              {playerError}
            </div>
          )}
          {showIntro && <PlayerIntroAnimation onDone={finishIntro} />}
        </div>

        {activeLesson && (
          <section
            aria-live="polite"
            className="rounded-[22px] border border-white/10 bg-white/[0.04] p-5 backdrop-blur-xl"
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-orange-300">
              Lesson {activeLesson.order}
              {activeLesson.duration ? ` • ${activeLesson.duration}` : ""}
            </p>
            <h2 className="mt-1 text-base font-bold text-white">
              {activeLesson.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-gray-300 whitespace-pre-line">
              {activeLesson.description ||
                "No description has been added for this lesson yet."}
            </p>
          </section>
        )}
      </div>

      <aside className="rounded-[22px] border border-white/10 bg-white/[0.04] p-4 backdrop-blur-xl">
        <h2 className="mb-3 text-sm font-bold">
          Lessons{" "}
          <span className="font-normal text-gray-400">({lessons.length})</span>
        </h2>

        <ol className="flex flex-col gap-2 lg:max-h-[420px] lg:overflow-y-auto lg:pr-1">
          {lessons.map((lesson) => {
            const active = lesson.id === activeId;
            return (
              <li key={lesson.id}>
                <button
                  type="button"
                  onClick={() => selectLesson(lesson)}
                  aria-current={active ? "true" : undefined}
                  className={`flex w-full items-center gap-3 rounded-xl border p-2 text-left transition ${
                    active
                      ? "border-orange-400/70 bg-orange-500/10 shadow-[0_0_16px_#f9731633]"
                      : "border-white/10 bg-black/20 hover:border-white/25"
                  }`}
                >
                  <img
                    src={`https://img.youtube.com/vi/${lesson.youtubeId}/mqdefault.jpg`}
                    alt=""
                    loading="lazy"
                    className="h-12 w-20 shrink-0 rounded-lg border border-white/10 object-cover"
                  />
                  <span className="min-w-0 flex-1">
                    <span
                      className={`block truncate text-xs font-semibold ${
                        active ? "text-orange-200" : "text-white"
                      }`}
                    >
                      {lesson.order}. {lesson.title}
                    </span>
                    <span className="mt-0.5 block text-[11px] text-gray-400">
                      {lesson.duration || "Lesson"}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </aside>
    </div>
  );
}
