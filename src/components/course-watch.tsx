"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Play } from "lucide-react";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { usePreferences } from "@/components/preferences-provider";
import CustomYouTubePlayer, {
  youtubeThumbnail,
} from "@/components/youtube-player";

export type PlayerLesson = {
  id: string;
  title: string;
  youtubeId: string;
  order: number;
  duration: string;
  description: string;
};

type CourseWatchProps = {
  courseId: string;
  courseTitle: string;
  courseCategory: string;
  courseImage: string;
  uid: string;
  lessons: PlayerLesson[];
  resumeLessonId?: string;
  resumeTime?: number;
};

type ProgressSnapshot = {
  lessonId: string;
  currentTime: number;
  duration: number;
};

export default function CourseWatch({
  courseId,
  courseTitle,
  courseCategory,
  courseImage,
  uid,
  lessons,
  resumeLessonId,
  resumeTime = 0,
}: CourseWatchProps) {
  const initialLesson =
    lessons.find((lesson) => lesson.id === resumeLessonId) ?? lessons[0];

  const [activeId, setActiveId] = useState(initialLesson?.id ?? "");

  const { prefs, updatePreferences } = usePreferences();
  const activeIdRef = useRef(activeId);
  const lessonsRef = useRef(lessons);
  const prefsRef = useRef(prefs);
  const lastProgressRef = useRef<ProgressSnapshot | null>(null);
  const lastSavedRef = useRef("");

  useEffect(() => {
    activeIdRef.current = activeId;
  }, [activeId]);

  useEffect(() => {
    lessonsRef.current = lessons;
  }, [lessons]);

  useEffect(() => {
    prefsRef.current = prefs;
  }, [prefs]);

  const activeIndex = Math.max(
    0,
    lessons.findIndex((lesson) => lesson.id === activeId)
  );
  const activeLesson = lessons[activeIndex];
  const hasPrevious = activeIndex > 0;
  const hasNext = activeIndex < lessons.length - 1;

  const startSeconds =
    activeLesson && activeLesson.id === resumeLessonId && resumeTime > 3
      ? Math.floor(resumeTime)
      : 0;

  const saveProgress = useCallback(async () => {
    if (!uid) return;
    const snapshot = lastProgressRef.current;
    if (!snapshot) return;
    const lesson = lessonsRef.current.find(
      (item) => item.id === snapshot.lessonId
    );
    if (!lesson) return;

    const currentTime = Math.floor(snapshot.currentTime);
    const duration = Math.floor(snapshot.duration);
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
  }, [saveProgress]);

  const handleProgress = useCallback(
    (currentTime: number, duration: number, videoId: string) => {
      const lesson = lessonsRef.current.find(
        (item) => item.youtubeId === videoId
      );
      lastProgressRef.current = {
        lessonId: lesson?.id ?? activeIdRef.current,
        currentTime,
        duration,
      };
    },
    []
  );

  const selectLesson = useCallback(
    (lesson: PlayerLesson | undefined) => {
      if (!lesson || lesson.id === activeIdRef.current) return;
      void saveProgress();
      lastProgressRef.current = null;
      activeIdRef.current = lesson.id;
      setActiveId(lesson.id);
    },
    [saveProgress]
  );

  const selectAdjacent = useCallback(
    (delta: number) => {
      const list = lessonsRef.current;
      const currentIndex = list.findIndex(
        (lesson) => lesson.id === activeIdRef.current
      );
      selectLesson(list[currentIndex + delta]);
    },
    [selectLesson]
  );

  const handleEnded = useCallback(() => {
    if (!prefsRef.current.autoplay) return;
    selectAdjacent(1);
  }, [selectAdjacent]);

  return (
    <section aria-label="Lesson player" className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <nav
            aria-label="Breadcrumb"
            className="flex min-w-0 items-center gap-1.5 text-xs text-mist"
          >
            <Link
              href="/#courses"
              className="inline-flex shrink-0 items-center gap-1 transition hover:text-frost"
            >
              <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Courses
            </Link>
            <span aria-hidden="true" className="text-white/25">
              /
            </span>
            <span className="truncate">{courseCategory || courseTitle}</span>
          </nav>
          <h1 className="mt-2 text-balance text-2xl font-black leading-tight text-frost sm:text-[28px]">
            {activeLesson?.title || `Lesson ${activeLesson?.order ?? 1}`}
          </h1>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => selectAdjacent(-1)}
            disabled={!hasPrevious}
            aria-label="Previous lesson"
            title="Previous lesson"
            className="grid h-11 w-11 place-items-center rounded-full border border-white/10 bg-white/[0.04] text-frost transition hover:border-white/25 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-white/10 disabled:hover:bg-white/[0.04]"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => selectAdjacent(1)}
            disabled={!hasNext}
            aria-label="Next lesson"
            title="Next lesson"
            className="grid h-11 w-11 place-items-center rounded-full border border-white/10 bg-white/[0.04] text-frost transition hover:border-white/25 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-white/10 disabled:hover:bg-white/[0.04]"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-4">
          {activeLesson && (
            <CustomYouTubePlayer
              videoId={activeLesson.youtubeId}
              title={activeLesson.title}
              startSeconds={startSeconds}
              hasNext={hasNext}
              onNext={() => selectAdjacent(1)}
              onEnded={handleEnded}
              onProgress={handleProgress}
            />
          )}

          <p
            aria-live="polite"
            className="whitespace-pre-line text-sm leading-relaxed text-mist"
          >
            {activeLesson?.description || courseTitle}
          </p>
        </div>

        <aside
          aria-label="Lessons"
          className="h-fit rounded-[22px] border border-white/10 bg-coal/60 p-3.5 sm:p-4 lg:sticky lg:top-20"
        >
          <div className="flex items-start justify-between gap-3 px-0.5">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-frost">
                {courseTitle}
              </h2>
              <p className="mt-1 text-xs text-mist">
                Lesson {activeIndex + 1} of {lessons.length}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <span id="autoplay-label" className="text-xs text-mist">
                Autoplay
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={prefs.autoplay}
                aria-labelledby="autoplay-label"
                onClick={() => {
                  void updatePreferences({ autoplay: !prefs.autoplay });
                }}
                className={`relative h-5 w-9 rounded-full transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-coal ${
                  prefs.autoplay ? "bg-brand" : "bg-white/20"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${
                    prefs.autoplay ? "left-[18px]" : "left-0.5"
                  }`}
                />
              </button>
            </div>
          </div>

          <ol className="mt-3.5 flex max-h-[540px] flex-col gap-2 overflow-y-auto pr-1">
            {lessons.map((lesson, index) => {
              const active = lesson.id === activeId;
              const lectureNumber = lesson.order || index + 1;
              return (
                <li key={lesson.id}>
                  <button
                    type="button"
                    onClick={() => selectLesson(lesson)}
                    aria-current={active ? "true" : undefined}
                    className={`group flex w-full items-center gap-3 rounded-xl border p-2 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                      active
                        ? "border-brand/60 bg-ash"
                        : "border-white/5 bg-black/25 hover:border-white/15 hover:bg-white/[0.05]"
                    }`}
                  >
                    <span className="relative block aspect-video w-[104px] shrink-0 overflow-hidden rounded-lg bg-black">
                      <img
                        src={youtubeThumbnail(lesson.youtubeId)}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute left-1 top-1 rounded bg-black/80 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white/85">
                        Lecture{" "}
                        <span className="text-brand">{lectureNumber}</span>
                      </span>
                      {lesson.duration && (
                        <span className="absolute bottom-1 right-1 rounded bg-black/80 px-1 py-0.5 text-[10px] font-medium leading-none text-white/90">
                          {lesson.duration}
                        </span>
                      )}
                      {active && (
                        <span className="absolute inset-0 grid place-items-center bg-black/45">
                          <Play
                            className="h-6 w-6 translate-x-0.5 fill-white text-white"
                            aria-hidden="true"
                          />
                        </span>
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span
                        className={`line-clamp-2 block text-[13px] font-semibold leading-snug ${
                          active ? "text-frost" : "text-frost/90"
                        }`}
                      >
                        {lesson.title || `Lesson ${lectureNumber}`}
                      </span>
                      <span
                        className={`mt-1 block text-[11px] ${
                          active ? "font-semibold text-brand" : "text-mist"
                        }`}
                      >
                        {active ? "Now playing" : `Lesson ${lectureNumber}`}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </aside>
      </div>
    </section>
  );
}
