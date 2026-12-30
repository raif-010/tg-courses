"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { onAuthStateChanged, type User } from "firebase/auth";
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import YouTubePlayer from "@/components/youtube-player";

type CourseAccess = "free" | "paid" | "approval";

type Course = {
  id: string;
  title: string;
  creator: string;
  duration: string;
  category: string;
  subject: string;
  access: CourseAccess;
  image: string;
};

type Lesson = {
  id: string;
  title: string;
  youtubeId: string;
  order: number;
  duration: string;
};

type Enrollment = {
  status: string;
};

type SavedProgress = {
  lessonId: string;
  currentTime: number;
};

type LoadStatus = "loading" | "ready" | "error";

const ACCESS_LABEL: Record<CourseAccess, string> = {
  free: "Free access",
  paid: "Paid course",
  approval: "Approval required",
};

const ACCESS_BADGE: Record<CourseAccess, string> = {
  free: "border-emerald-300/40 bg-emerald-600/70 text-emerald-50",
  approval: "border-yellow-300/40 bg-yellow-600/70 text-yellow-50",
  paid: "border-orange-300/40 bg-orange-600/70 text-orange-50",
};

function normalizeAccess(value: unknown): CourseAccess {
  return value === "paid" || value === "approval" ? value : "free";
}

export default function CourseDetailPage() {
  const params = useParams<{ id: string }>();
  const courseId = typeof params?.id === "string" ? params.id : "";

  return <CourseView key={courseId} courseId={courseId} />;
}

function CourseView({ courseId }: { courseId: string }) {
  const [course, setCourse] = useState<Course | null>(null);
  const [courseStatus, setCourseStatus] = useState<LoadStatus>(
    courseId ? "loading" : "error"
  );

  const [user, setUser] = useState<User | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [savedProgress, setSavedProgress] = useState<SavedProgress | null>(null);
  const [accessStatus, setAccessStatus] = useState<LoadStatus>("loading");

  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [lessonsStatus, setLessonsStatus] = useState<LoadStatus>("loading");
  const [selectedLessonId, setSelectedLessonId] = useState("");

  const [requesting, setRequesting] = useState(false);
  const [requestError, setRequestError] = useState("");

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthChecked(true);

      if (!u) {
        setEnrollment(null);
        setSavedProgress(null);
        setAccessStatus("ready");
        setLessons([]);
        setLessonsStatus("loading");
        setSelectedLessonId("");
        return;
      }

      setAccessStatus("loading");
      setLessonsStatus("loading");
      setLessons([]);
      setSelectedLessonId("");
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!courseId) return;

    let cancelled = false;

    async function loadCourse() {
      try {
        const snap = await getDoc(doc(db, "courses", courseId));
        if (cancelled) return;

        if (!snap.exists()) {
          setCourse(null);
          setCourseStatus("ready");
          return;
        }

        const data = snap.data();
        setCourse({
          id: snap.id,
          title: data.title ?? "Untitled course",
          creator: data.creator ?? "",
          duration: data.duration ?? "",
          category: data.category ?? "",
          subject: data.subject ?? "",
          access: normalizeAccess(data.access),
          image: data.image ?? "",
        });
        setCourseStatus("ready");
      } catch (err) {
        console.error("Failed to load course:", err);
        if (!cancelled) setCourseStatus("error");
      }
    }

    loadCourse();
    return () => {
      cancelled = true;
    };
  }, [courseId]);

  useEffect(() => {
    if (!authChecked || !user || !course) return;

    const uid = user.uid;
    let cancelled = false;

    async function loadUserState() {
      try {
        const [enrollSnap, progressSnap] = await Promise.all([
          getDoc(doc(db, "users", uid, "enrollments", courseId)),
          getDoc(doc(db, "users", uid, "progress", courseId)),
        ]);
        if (cancelled) return;

        setEnrollment(
          enrollSnap.exists()
            ? { status: String(enrollSnap.data().status ?? "pending") }
            : null
        );

        if (progressSnap.exists()) {
          const data = progressSnap.data();
          const lessonId = String(data.lessonId ?? "");
          setSavedProgress(
            lessonId
              ? { lessonId, currentTime: Number(data.currentTime ?? 0) }
              : null
          );
        } else {
          setSavedProgress(null);
        }

        setAccessStatus("ready");
      } catch (err) {
        console.error("Failed to load enrollment:", err);
        if (!cancelled) setAccessStatus("error");
      }
    }

    loadUserState();
    return () => {
      cancelled = true;
    };
  }, [authChecked, user, course, courseId]);

  const canWatch =
    Boolean(user && course) &&
    (course?.access === "free" || enrollment?.status === "approved");

  useEffect(() => {
    if (!canWatch) return;

    let cancelled = false;

    async function loadLessons() {
      try {
        const snap = await getDocs(
          query(
            collection(db, "courses", courseId, "lessons"),
            orderBy("order", "asc")
          )
        );
        if (cancelled) return;

        const list: Lesson[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            title: data.title ?? "Untitled lesson",
            youtubeId: data.youtubeId ?? "",
            order: Number(data.order ?? 0),
            duration: data.duration ?? "",
          };
        });

        setLessons(list);
        setLessonsStatus("ready");
      } catch (err) {
        console.error("Failed to load lessons:", err);
        if (!cancelled) setLessonsStatus("error");
      }
    }

    loadLessons();
    return () => {
      cancelled = true;
    };
  }, [canWatch, courseId]);

  const savedLesson =
    savedProgress && savedProgress.currentTime > 0
      ? lessons.find((lesson) => lesson.id === savedProgress.lessonId) ?? null
      : null;

  const pickedLesson = selectedLessonId
    ? lessons.find((lesson) => lesson.id === selectedLessonId) ?? null
    : null;

  const activeLesson = pickedLesson ?? savedLesson ?? lessons[0] ?? null;

  const startSeconds =
    !pickedLesson && savedLesson && savedProgress
      ? savedProgress.currentTime
      : 0;

  const handleSelectLesson = useCallback((lessonId: string) => {
    setSelectedLessonId(lessonId);
  }, []);

  const handleProgress = useCallback(
    (currentTime: number, duration: number) => {
      if (!user || !course || !activeLesson) return;

      setDoc(
        doc(db, "users", user.uid, "progress", courseId),
        {
          courseId,
          courseTitle: course.title,
          courseImage: course.image,
          lessonId: activeLesson.id,
          lessonTitle: activeLesson.title,
          currentTime,
          duration,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      ).catch((err) => console.error("Failed to save progress:", err));
    },
    [user, course, activeLesson, courseId]
  );

  async function handleRequestAccess() {
    if (!user || !course) return;

    setRequesting(true);
    setRequestError("");

    try {
      await addDoc(collection(db, "accessRequests"), {
        uid: user.uid,
        userEmail: user.email ?? "",
        userName:
          user.displayName ?? user.email?.split("@")[0] ?? "Student",
        courseId,
        courseTitle: course.title,
        accessType: course.access,
        status: "pending",
        requestedAt: serverTimestamp(),
      });

      try {
        await setDoc(
          doc(db, "users", user.uid, "enrollments", courseId),
          {
            courseTitle: course.title,
            accessType: course.access,
            status: "pending",
            requestedAt: serverTimestamp(),
          },
          { merge: true }
        );
      } catch (enrollErr) {
        // The admin request is still recorded even if the enrollment mirror fails.
        console.error("Failed to record pending enrollment:", enrollErr);
      }

      setEnrollment({ status: "pending" });
    } catch (err) {
      console.error("Failed to request access:", err);
      setRequestError("Couldn't send your request. Please try again.");
    } finally {
      setRequesting(false);
    }
  }

  const lessonNumber = activeLesson
    ? activeLesson.order > 0
      ? activeLesson.order
      : lessons.findIndex((lesson) => lesson.id === activeLesson.id) + 1
    : 0;

  return (
    <main className="min-h-screen bg-[#020a08] text-white">
      <header className="sticky top-0 z-50 border-b border-emerald-100/10 bg-[#020a08]/90 backdrop-blur-2xl">
        <div className="mx-auto flex max-w-[1300px] flex-wrap items-center justify-between gap-3 px-5 py-3 sm:px-8">
          <Link href="/" className="flex items-center gap-3">
            <span className="text-3xl text-orange-400" aria-hidden="true">
              ⬡
            </span>
            <span className="text-xl font-extrabold tracking-tight">
              TG Courses
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <Link href="/" className="glass-button rounded-full px-4 py-2 text-sm">
              ← All courses
            </Link>
            {user ? (
              <Link
                href="/dashboard"
                className="glass-button rounded-full px-4 py-2 text-sm"
              >
                My Dashboard
              </Link>
            ) : (
              <Link
                href={`/login?course=${encodeURIComponent(courseId)}`}
                className="glass-button rounded-full px-4 py-2 text-sm"
              >
                Log in
              </Link>
            )}
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1300px] space-y-5 px-4 pb-16 pt-5 sm:px-8">
        {courseStatus === "loading" && (
          <section
            aria-busy="true"
            className="animate-pulse rounded-[24px] border border-emerald-300/30 bg-gradient-to-r from-[#06452c] via-[#06351f] to-[#075d32] p-8"
          >
            <div className="h-6 w-32 rounded-full bg-white/10" />
            <div className="mt-4 h-10 w-2/3 rounded-xl bg-white/10" />
            <div className="mt-3 h-4 w-1/3 rounded bg-white/10" />
            <span className="sr-only" role="status">
              Loading course…
            </span>
          </section>
        )}

        {courseStatus === "error" && (
          <section className="rounded-2xl border border-white/10 bg-white/[0.04] p-10 text-center">
            <h1 className="text-xl font-bold">Couldn&apos;t load this course</h1>
            <p className="mt-2 text-sm text-gray-400">
              Please refresh the page to try again.
            </p>
            <Link
              href="/"
              className="glass-button mt-5 inline-block rounded-full px-5 py-2.5 text-sm"
            >
              Back to all courses
            </Link>
          </section>
        )}

        {courseStatus === "ready" && !course && (
          <section className="rounded-2xl border border-white/10 bg-white/[0.04] p-10 text-center">
            <h1 className="text-xl font-bold">Course not found</h1>
            <p className="mt-2 text-sm text-gray-400">
              This course may have been removed or the link is incorrect.
            </p>
            <Link
              href="/"
              className="glass-button mt-5 inline-block rounded-full px-5 py-2.5 text-sm"
            >
              Browse courses
            </Link>
          </section>
        )}

        {courseStatus === "ready" && course && (
          <>
            <section className="relative overflow-hidden rounded-[24px] border border-emerald-300/30 bg-gradient-to-r from-[#06452c] via-[#06351f] to-[#075d32] shadow-[0_0_25px_#10b98122]">
              {course.image && (
                <div
                  className="absolute inset-0 bg-cover bg-center opacity-35"
                  style={{ backgroundImage: `url("${course.image}")` }}
                  aria-hidden="true"
                />
              )}
              <div
                className="absolute inset-0 bg-gradient-to-r from-[#00351e]/95 via-[#00351e]/80 to-transparent"
                aria-hidden="true"
              />

              <div className="relative z-10 flex min-h-[220px] flex-col justify-center gap-3 px-6 py-8 sm:px-10">
                <div className="flex flex-wrap items-center gap-2">
                  {course.category && (
                    <span className="rounded-full border border-white/20 bg-black/40 px-3 py-1 text-xs font-bold backdrop-blur-xl">
                      {course.category}
                    </span>
                  )}
                  {course.subject && (
                    <span className="rounded-full border border-white/20 bg-black/40 px-3 py-1 text-xs backdrop-blur-xl">
                      {course.subject}
                    </span>
                  )}
                  <span
                    className={`rounded-full border px-3 py-1 text-xs font-bold backdrop-blur-xl ${ACCESS_BADGE[course.access]}`}
                  >
                    {ACCESS_LABEL[course.access]}
                  </span>
                </div>

                <h1 className="max-w-3xl text-balance text-3xl font-black leading-tight sm:text-4xl lg:text-5xl">
                  {course.title}
                </h1>

                <p className="text-sm text-emerald-100">
                  {[course.creator, course.duration].filter(Boolean).join(" • ")}
                </p>
              </div>
            </section>

            {!authChecked || (user && accessStatus === "loading") ? (
              <p
                role="status"
                className="rounded-2xl border border-white/10 bg-white/[0.04] p-6 text-sm text-gray-400"
              >
                Checking your access…
              </p>
            ) : !user ? (
              <section className="rounded-2xl border border-white/10 bg-white/[0.04] p-6 text-center sm:p-10">
                <h2 className="text-xl font-bold">Log in to start this course</h2>
                <p className="mx-auto mt-2 max-w-md text-sm text-gray-400">
                  Sign in to unlock the lessons and keep your progress across
                  sessions.
                </p>
                <Link
                  href={`/login?course=${encodeURIComponent(courseId)}`}
                  className="glass-button-orange mt-5 inline-block rounded-full px-6 py-3 text-sm font-bold"
                >
                  Log in to continue
                </Link>
              </section>
            ) : accessStatus === "error" ? (
              <section className="rounded-2xl border border-white/10 bg-white/[0.04] p-6 text-sm text-gray-400">
                Couldn&apos;t check your access to this course. Please refresh to
                try again.
              </section>
            ) : canWatch ? (
              <section className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
                <div className="min-w-0 space-y-4">
                  {lessonsStatus === "loading" && (
                    <div
                      aria-busy="true"
                      className="flex aspect-video animate-pulse items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04]"
                    >
                      <span className="text-sm text-gray-400">
                        Loading lessons…
                      </span>
                    </div>
                  )}

                  {lessonsStatus === "error" && (
                    <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-6 text-sm text-gray-400">
                      Couldn&apos;t load the lessons for this course. Please
                      refresh to try again.
                    </div>
                  )}

                  {lessonsStatus === "ready" && !activeLesson && (
                    <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-10 text-center text-sm text-gray-400">
                      No lessons published yet. Check back soon.
                    </div>
                  )}

                  {lessonsStatus === "ready" && activeLesson && (
                    <>
                      {activeLesson.youtubeId ? (
                        <YouTubePlayer
                          videoId={activeLesson.youtubeId}
                          startSeconds={startSeconds}
                          onProgress={handleProgress}
                        />
                      ) : (
                        <div className="flex aspect-video items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-sm text-gray-400">
                          This lesson doesn&apos;t have a video yet.
                        </div>
                      )}

                      <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                        <p className="text-xs font-semibold uppercase tracking-wide text-orange-300">
                          Lesson {lessonNumber} of {lessons.length}
                        </p>
                        <h2 className="mt-1 text-lg font-bold text-balance">
                          {activeLesson.title}
                        </h2>
                        {activeLesson.duration && (
                          <p className="mt-1 text-xs text-gray-400">
                            {activeLesson.duration}
                          </p>
                        )}
                      </div>
                    </>
                  )}
                </div>

                <aside className="h-fit rounded-2xl border border-white/10 bg-white/[0.04] p-3 lg:sticky lg:top-20">
                  <div className="flex items-center justify-between px-2 pb-2">
                    <h2 className="text-sm font-bold">Lessons</h2>
                    <span className="text-xs text-gray-400">
                      {lessons.length}
                    </span>
                  </div>

                  {lessonsStatus === "loading" ? (
                    <p className="px-2 py-3 text-xs text-gray-400">
                      Loading lessons…
                    </p>
                  ) : lessons.length === 0 ? (
                    <p className="px-2 py-3 text-xs text-gray-400">
                      No lessons yet.
                    </p>
                  ) : (
                    <ol className="flex flex-col gap-1">
                      {lessons.map((lesson, index) => {
                        const active = lesson.id === activeLesson?.id;
                        return (
                          <li key={lesson.id}>
                            <button
                              type="button"
                              onClick={() => handleSelectLesson(lesson.id)}
                              aria-current={active ? "true" : undefined}
                              className={`flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                                active
                                  ? "glass-button-orange font-bold"
                                  : "hover:bg-white/[0.06]"
                              }`}
                            >
                              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white/20 bg-black/30 text-[11px] font-bold">
                                {index + 1}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block text-sm leading-snug">
                                  {lesson.title}
                                </span>
                                {lesson.duration && (
                                  <span className="mt-0.5 block text-[11px] font-normal text-gray-300/80">
                                    {lesson.duration}
                                  </span>
                                )}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ol>
                  )}
                </aside>
              </section>
            ) : (
              <section className="mx-auto max-w-2xl rounded-2xl border border-white/10 bg-white/[0.04] p-6 text-center sm:p-10">
                <span
                  className={`inline-block rounded-full border px-3 py-1 text-xs font-bold ${ACCESS_BADGE[course.access]}`}
                >
                  {ACCESS_LABEL[course.access]}
                </span>

                <h2 className="mt-4 text-xl font-bold">
                  {enrollment?.status === "pending"
                    ? "Access request pending"
                    : enrollment?.status === "rejected"
                      ? "Access request declined"
                      : course.access === "paid"
                        ? "This is a paid course"
                        : "This course needs approval"}
                </h2>

                <p className="mx-auto mt-2 max-w-md text-sm text-gray-400">
                  {enrollment?.status === "pending"
                    ? "An admin will review your request soon. You'll be able to open the lessons as soon as it's approved."
                    : enrollment?.status === "rejected"
                      ? "Your previous request wasn't approved. You can send a new request if you'd like to try again."
                      : course.access === "paid"
                        ? "Request access and our team will contact you to arrange payment."
                        : "Request access and an admin will approve your enrollment."}
                </p>

                {enrollment?.status === "pending" ? (
                  <Link
                    href="/dashboard"
                    className="glass-button mt-5 inline-block rounded-full px-6 py-3 text-sm font-semibold"
                  >
                    View my dashboard
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={handleRequestAccess}
                    disabled={requesting}
                    className="glass-button-orange mt-5 rounded-full px-6 py-3 text-sm font-bold disabled:opacity-50"
                  >
                    {requesting
                      ? "Sending request…"
                      : enrollment?.status === "rejected"
                        ? "Request again"
                        : "Request access"}
                  </button>
                )}

                {requestError && (
                  <p className="mt-3 text-sm text-red-400">{requestError}</p>
                )}
              </section>
            )}
          </>
        )}
      </div>
    </main>
  );
}
