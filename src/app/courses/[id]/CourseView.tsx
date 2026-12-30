"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import AccessPanel from "./AccessPanel";
import CoursePlayer from "./CoursePlayer";

type AccessType = "free" | "paid" | "approval";

type Course = {
  id: string;
  title: string;
  creator: string;
  duration: string;
  category: string;
  subject: string;
  access: AccessType;
  image: string;
};

type Lesson = {
  id: string;
  title: string;
  youtubeId: string;
  order: number;
  duration: string;
};

type EnrollmentStatus = "pending" | "approved" | "rejected";

type Enrollment = {
  status: EnrollmentStatus;
  accessType: string;
};

type SavedProgress = {
  lessonId: string | null;
  currentTime: number;
  duration: number;
};

type AuthUser = {
  uid: string;
  email: string;
  displayName: string;
};

type CourseResult = {
  id: string;
  course: Course | null;
  error: string;
};

type LessonsResult = {
  id: string;
  lessons: Lesson[];
  error: string;
};

type EnrollmentResult = {
  key: string;
  enrollment: Enrollment | null;
};

type ProgressResult = {
  key: string;
  progress: SavedProgress | null;
};

type AccessState =
  | "loading"
  | "error"
  | "not-found"
  | "sign-in"
  | "needs-request"
  | "pending"
  | "rejected"
  | "granted";

function normalizeAccess(value: unknown): AccessType {
  return value === "paid" || value === "approval" ? value : "free";
}

function accessLabel(access: AccessType) {
  if (access === "free") return "Free access";
  if (access === "paid") return "Paid course";
  return "Approval required";
}

function accessBadgeStyle(access: AccessType) {
  if (access === "free") return "border-emerald-300/40 bg-emerald-600/50 text-emerald-50";
  if (access === "paid") return "border-orange-300/40 bg-orange-600/50 text-orange-50";
  return "border-yellow-300/40 bg-yellow-600/40 text-yellow-50";
}

export default function CourseView() {
  const params = useParams<{ id: string }>();
  const courseId = params?.id ?? "";

  const [user, setUser] = useState<AuthUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  const [courseResult, setCourseResult] = useState<CourseResult | null>(null);
  const [lessonsResult, setLessonsResult] = useState<LessonsResult | null>(null);
  const [enrollmentResult, setEnrollmentResult] = useState<EnrollmentResult | null>(null);
  const [progressResult, setProgressResult] = useState<ProgressResult | null>(null);

  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [requesting, setRequesting] = useState(false);
  const [requestError, setRequestError] = useState("");
  const pendingRequestIdRef = useRef<string | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(
        u
          ? {
              uid: u.uid,
              email: u.email ?? "",
              displayName: u.displayName ?? "",
            }
          : null
      );
      setAuthChecked(true);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!courseId) return;
    let cancelled = false;

    (async () => {
      try {
        const snap = await getDoc(doc(db, "courses", courseId));
        if (cancelled) return;

        if (!snap.exists()) {
          setCourseResult({ id: courseId, course: null, error: "" });
          return;
        }

        const data = snap.data();
        setCourseResult({
          id: courseId,
          error: "",
          course: {
            id: snap.id,
            title: data.title ?? "Untitled course",
            creator: data.creator ?? "",
            duration: data.duration ?? "",
            category: data.category ?? "",
            subject: data.subject ?? "",
            access: normalizeAccess(data.access),
            image: data.image ?? "",
          },
        });
      } catch (err) {
        console.error("[v0] course load failed:", err);
        if (!cancelled) {
          setCourseResult({
            id: courseId,
            course: null,
            error: "We could not load this course. Please try again later.",
          });
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [courseId]);

  useEffect(() => {
    if (!courseId) return;
    let cancelled = false;

    (async () => {
      try {
        const snap = await getDocs(
          query(
            collection(db, "courses", courseId, "lessons"),
            orderBy("order", "asc")
          )
        );
        if (cancelled) return;

        setLessonsResult({
          id: courseId,
          error: "",
          lessons: snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              title: data.title ?? "Untitled lesson",
              youtubeId: data.youtubeId ?? "",
              order: Number(data.order ?? 0),
              duration: data.duration ?? "",
            };
          }),
        });
      } catch (err) {
        console.error("[v0] lessons load failed:", err);
        if (!cancelled) {
          setLessonsResult({
            id: courseId,
            lessons: [],
            error: "We could not load the lessons for this course. Please try again later.",
          });
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [courseId]);

  useEffect(() => {
    if (!user || !courseId) return;
    const key = `${user.uid}:${courseId}`;
    let cancelled = false;

    (async () => {
      try {
        const snap = await getDoc(
          doc(db, "users", user.uid, "enrollments", courseId)
        );
        if (cancelled) return;

        if (snap.exists()) {
          const data = snap.data();
          const status: EnrollmentStatus =
            data.status === "approved" || data.status === "rejected"
              ? data.status
              : "pending";
          setEnrollmentResult({
            key,
            enrollment: {
              status,
              accessType: String(data.accessType ?? ""),
            },
          });
        } else {
          setEnrollmentResult({ key, enrollment: null });
        }
      } catch (err) {
        console.error("[v0] enrollment load failed:", err);
        if (!cancelled) setEnrollmentResult({ key, enrollment: null });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user, courseId]);

  useEffect(() => {
    if (!user || !courseId) return;
    const key = `${user.uid}:${courseId}`;
    let cancelled = false;

    (async () => {
      try {
        const snap = await getDoc(doc(db, "users", user.uid, "progress", courseId));
        if (cancelled) return;

        if (snap.exists()) {
          const data = snap.data();
          setProgressResult({
            key,
            progress: {
              lessonId: typeof data.lessonId === "string" ? data.lessonId : null,
              currentTime: Number(data.currentTime ?? 0),
              duration: Number(data.duration ?? 0),
            },
          });
        } else {
          setProgressResult({ key, progress: null });
        }
      } catch (err) {
        console.error("[v0] progress load failed:", err);
        if (!cancelled) setProgressResult({ key, progress: null });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user, courseId]);

  const course = courseResult?.id === courseId ? courseResult.course : null;
  const courseError = courseResult?.id === courseId ? courseResult.error : "";
  const courseLoading = courseResult?.id !== courseId;

  const lessons = lessonsResult?.id === courseId ? lessonsResult.lessons : [];
  const lessonsError = lessonsResult?.id === courseId ? lessonsResult.error : "";
  const lessonsLoading = lessonsResult?.id !== courseId;

  const enrollmentKey = user ? `${user.uid}:${courseId}` : "";
  const enrollment =
    enrollmentKey && enrollmentResult?.key === enrollmentKey
      ? enrollmentResult.enrollment
      : null;
  const enrollmentLoaded = !user || enrollmentResult?.key === enrollmentKey;

  const progressKey = user ? `${user.uid}:${courseId}` : "";
  const progress =
    progressKey && progressResult?.key === progressKey
      ? progressResult.progress
      : null;
  const progressLoaded = !user || progressResult?.key === progressKey;

  // Free courses create their approved enrollment automatically so they show
  // up in the student dashboard like any other course.
  useEffect(() => {
    if (!user || !course || course.access !== "free") return;
    const key = `${user.uid}:${courseId}`;
    if (enrollmentResult?.key === key && enrollmentResult.enrollment?.status === "approved") {
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        await setDoc(
          doc(db, "users", user.uid, "enrollments", courseId),
          {
            courseTitle: course.title,
            status: "approved",
            accessType: "free",
          },
          { merge: true }
        );
        if (!cancelled) {
          setEnrollmentResult({
            key,
            enrollment: { status: "approved", accessType: "free" },
          });
        }
      } catch (err) {
        console.error("[v0] free enrollment sync failed:", err);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user, course, courseId, enrollmentResult]);

  const handleRequestAccess = useCallback(async () => {
    if (!user || !course || requesting) return;

    setRequesting(true);
    setRequestError("");

    try {
      let userName = user.displayName || user.email.split("@")[0] || "Student";
      try {
        const userSnap = await getDoc(doc(db, "users", user.uid));
        if (userSnap.exists()) {
          const data = userSnap.data();
          if (data.displayName) userName = String(data.displayName);
        }
      } catch (err) {
        console.error("[v0] user profile lookup failed:", err);
      }

      // The request is created first so admin never sees a half-written approval.
      // If the enrollment write then fails, the request is removed again.
      if (!pendingRequestIdRef.current) {
        const requestRef = await addDoc(collection(db, "accessRequests"), {
          uid: user.uid,
          userEmail: user.email,
          userName,
          courseId,
          courseTitle: course.title,
          accessType: course.access,
          status: "pending",
        });
        pendingRequestIdRef.current = requestRef.id;
      }

      try {
        // Admin approval updates users/{uid}/enrollments/{courseId} directly,
        // so the enrollment document must exist before the request is reviewed.
        await setDoc(
          doc(db, "users", user.uid, "enrollments", courseId),
          {
            courseTitle: course.title,
            status: "pending",
            accessType: course.access,
          },
          { merge: true }
        );
      } catch (enrollErr) {
        const orphanId = pendingRequestIdRef.current;
        if (orphanId) {
          try {
            await deleteDoc(doc(db, "accessRequests", orphanId));
            pendingRequestIdRef.current = null;
          } catch (cleanupErr) {
            console.error("[v0] request cleanup failed:", cleanupErr);
          }
        }
        throw enrollErr;
      }

      pendingRequestIdRef.current = null;
      setEnrollmentResult({
        key: `${user.uid}:${courseId}`,
        enrollment: { status: "pending", accessType: course.access },
      });
    } catch (err) {
      console.error("[v0] access request failed:", err);
      setRequestError("Could not submit your access request. Please try again.");
    } finally {
      setRequesting(false);
    }
  }, [user, course, requesting, courseId]);

  const saveProgress = useCallback(
    (lesson: Lesson, currentTime: number, duration: number) => {
      if (!user || !course) return;

      const payload = {
        courseId,
        courseTitle: course.title,
        courseImage: course.image || "",
        lessonId: lesson.id,
        lessonTitle: lesson.title,
        currentTime: Math.max(0, Math.round(currentTime)),
        duration: Math.max(0, Math.round(duration)),
        updatedAt: serverTimestamp(),
      };

      setDoc(doc(db, "users", user.uid, "progress", courseId), payload, {
        merge: true,
      }).catch((err) => {
        console.error("[v0] progress save failed:", err);
      });
    },
    [user, course, courseId]
  );

  const isFreeCourse = course?.access === "free";
  const isApproved = enrollment?.status === "approved";

  let accessState: AccessState;
  if (!courseId) {
    accessState = "not-found";
  } else if (courseLoading) {
    accessState = "loading";
  } else if (courseError) {
    accessState = "error";
  } else if (!course) {
    accessState = "not-found";
  } else if (!authChecked) {
    accessState = "loading";
  } else if (!user) {
    accessState = "sign-in";
  } else if (isFreeCourse || isApproved) {
    accessState = "granted";
  } else if (!enrollmentLoaded) {
    accessState = "loading";
  } else if (enrollment?.status === "pending") {
    accessState = "pending";
  } else if (enrollment?.status === "rejected") {
    accessState = "rejected";
  } else {
    accessState = "needs-request";
  }

  const resolvedLessonId = (() => {
    if (lessons.length === 0) return null;
    if (
      selectedLessonId &&
      lessons.some((lesson) => lesson.id === selectedLessonId)
    ) {
      return selectedLessonId;
    }
    if (progress?.lessonId && lessons.some((lesson) => lesson.id === progress.lessonId)) {
      return progress.lessonId;
    }
    return lessons[0].id;
  })();

  const activeLesson =
    lessons.find((lesson) => lesson.id === resolvedLessonId) ?? null;
  const activeLessonIndex = activeLesson
    ? lessons.findIndex((lesson) => lesson.id === activeLesson.id)
    : -1;

  const resumeTime =
    progress &&
    activeLesson &&
    progress.lessonId === activeLesson.id &&
    progress.currentTime > 5 &&
    (!progress.duration || progress.currentTime < progress.duration - 10)
      ? progress.currentTime
      : 0;

  function handleLessonEnded() {
    if (!activeLesson) return;
    const nextLesson = lessons[activeLessonIndex + 1];
    if (nextLesson) setSelectedLessonId(nextLesson.id);
  }

  const loginHref = `/login?course=${encodeURIComponent(courseId)}`;

  return (
    <main className="min-h-screen bg-[#020a08] text-white">
      <header className="sticky top-0 z-50 border-b border-emerald-100/10 bg-[#020a08]/90 backdrop-blur-2xl">
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-3 px-5 py-3 sm:px-8">
          <Link href="/" className="flex items-center gap-3">
            <span className="text-3xl text-orange-400">⬡</span>
            <span className="text-xl font-extrabold tracking-tight">
              TG Courses
            </span>
          </Link>

          <nav className="flex flex-wrap items-center justify-center gap-2">
            <Link href="/" className="glass-button rounded-full px-4 py-2 text-sm">
              Home
            </Link>
            <Link
              href="/#courses"
              className="glass-button rounded-full px-4 py-2 text-sm"
            >
              Courses
            </Link>
            {user && (
              <Link
                href="/dashboard"
                className="glass-button rounded-full px-4 py-2 text-sm"
              >
                Dashboard
              </Link>
            )}
          </nav>

          {user ? (
            <span className="max-w-[220px] truncate rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 text-xs text-gray-300">
              {user.email || "Signed in"}
            </span>
          ) : (
            <Link
              href={loginHref}
              className="glass-button rounded-full px-5 py-2.5 text-sm"
            >
              Log in
            </Link>
          )}
        </div>
      </header>

      <div className="mx-auto max-w-[1500px] space-y-5 px-4 pb-16 pt-5 sm:px-8">
        {accessState === "loading" && !course && (
          <div className="rounded-[22px] border border-white/10 bg-white/[0.04] py-16 text-center text-sm text-gray-400">
            Loading course...
          </div>
        )}

        {accessState === "error" && (
          <div className="mx-auto max-w-xl rounded-[22px] border border-red-400/30 bg-red-500/10 p-6 text-center">
            <h1 className="text-xl font-bold">Could not load course</h1>
            <p className="mt-2 text-sm text-red-200">{courseError}</p>
            <Link
              href="/#courses"
              className="glass-button mt-5 inline-block rounded-full px-5 py-2.5 text-sm"
            >
              Back to courses
            </Link>
          </div>
        )}

        {accessState === "not-found" && (
          <div className="mx-auto max-w-xl rounded-[22px] border border-white/15 bg-white/[0.04] p-6 py-12 text-center">
            <h1 className="text-xl font-bold">Course not found</h1>
            <p className="mt-2 text-sm text-gray-400">
              This course may have been removed or the link is incorrect.
            </p>
            <Link
              href="/#courses"
              className="glass-button mt-5 inline-block rounded-full px-5 py-2.5 text-sm"
            >
              Back to courses
            </Link>
          </div>
        )}

        {course && accessState !== "error" && accessState !== "not-found" && (
          <>
            <section className="relative overflow-hidden rounded-[24px] border border-emerald-300/40 bg-gradient-to-r from-[#06452c] via-[#06351f] to-[#075d32] shadow-[0_0_25px_#10b98122]">
              {course.image && (
                <div
                  className="absolute inset-0 bg-cover bg-center opacity-30"
                  style={{ backgroundImage: `url("${course.image}")` }}
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-r from-[#00351e]/95 via-[#00351e]/85 to-transparent" />

              <div className="relative z-10 flex flex-col gap-4 px-6 py-7 sm:px-12 sm:py-9">
                <Link
                  href="/#courses"
                  className="w-fit text-xs text-orange-300 transition hover:text-orange-200"
                >
                  ← Back to courses
                </Link>

                <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                  {course.category && (
                    <span className="rounded-full border border-emerald-300/40 bg-emerald-600/40 px-3 py-1">
                      {course.category}
                    </span>
                  )}
                  {course.subject && (
                    <span className="rounded-full border border-white/20 bg-black/30 px-3 py-1">
                      {course.subject}
                    </span>
                  )}
                  <span
                    className={`rounded-full border px-3 py-1 ${accessBadgeStyle(course.access)}`}
                  >
                    {accessLabel(course.access)}
                  </span>
                </div>

                <h1 className="max-w-3xl text-3xl font-black leading-tight text-balance sm:text-5xl">
                  {course.title}
                </h1>

                <p className="text-sm text-emerald-100">
                  {[course.creator, course.duration, lessons.length > 0 ? `${lessons.length} ${lessons.length === 1 ? "lesson" : "lessons"}` : ""]
                    .filter(Boolean)
                    .join(" • ")}
                </p>
              </div>
            </section>

            {accessState === "loading" && (
              <div className="rounded-[22px] border border-white/10 bg-white/[0.04] py-12 text-center text-sm text-gray-400">
                Checking your access...
              </div>
            )}

            {(accessState === "sign-in" ||
              accessState === "needs-request" ||
              accessState === "pending" ||
              accessState === "rejected") && (
              <AccessPanel
                state={accessState}
                courseId={courseId}
                accessType={course.access}
                lessonCount={lessons.length}
                requesting={requesting}
                error={requestError}
                onRequest={handleRequestAccess}
              />
            )}

            {accessState === "granted" && (
              <>
                {lessonsError ? (
                  <div className="rounded-[22px] border border-red-400/30 bg-red-500/10 p-6 text-center text-sm text-red-200">
                    {lessonsError}
                  </div>
                ) : lessonsLoading || !progressLoaded ? (
                  <div className="rounded-[22px] border border-white/10 bg-white/[0.04] py-12 text-center text-sm text-gray-400">
                    Loading lessons...
                  </div>
                ) : lessons.length === 0 || !activeLesson ? (
                  <div className="rounded-[22px] border border-white/15 bg-white/[0.04] py-12 text-center text-sm text-gray-400">
                    No lessons have been published for this course yet. Check back soon.
                  </div>
                ) : (
                  <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
                    <section className="space-y-4">
                      <div className="overflow-hidden rounded-[22px] border border-white/20 bg-black shadow-lg">
                        <CoursePlayer
                          key={activeLesson.id}
                          videoId={activeLesson.youtubeId}
                          title={activeLesson.title}
                          startAt={resumeTime}
                          onProgress={(currentTime, duration) =>
                            saveProgress(activeLesson, currentTime, duration)
                          }
                          onEnded={handleLessonEnded}
                        />
                      </div>

                      <div className="rounded-[19px] border border-white/15 bg-gradient-to-b from-emerald-900/30 to-black/70 p-4 backdrop-blur-xl">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-orange-300">
                          Now playing
                        </p>
                        <h2 className="mt-1 text-lg font-bold text-balance">
                          {activeLesson.title}
                        </h2>
                        <p className="mt-1 text-xs text-gray-400">
                          Lesson {activeLessonIndex + 1} of {lessons.length}
                          {activeLesson.duration ? ` • ${activeLesson.duration}` : ""}
                        </p>
                        <p className="mt-2 text-xs text-emerald-200/90">
                          Your progress is saved automatically as you watch, so you can pick up from Continue Watching on the home page.
                        </p>
                      </div>
                    </section>

                    <aside className="h-fit rounded-[22px] border border-white/15 bg-gradient-to-b from-emerald-900/30 to-black/70 p-3 backdrop-blur-xl">
                      <h2 className="mb-2 border-l-4 border-orange-500 pl-3 text-base font-bold">
                        Lessons
                      </h2>

                      <ol className="space-y-1.5">
                        {lessons.map((lesson, index) => {
                          const active = lesson.id === activeLesson.id;
                          return (
                            <li key={lesson.id}>
                              <button
                                type="button"
                                onClick={() => setSelectedLessonId(lesson.id)}
                                aria-current={active ? "true" : undefined}
                                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition ${
                                  active
                                    ? "glass-button-orange font-bold"
                                    : "glass-button"
                                }`}
                              >
                                <span className="w-5 shrink-0 text-center text-[11px] opacity-80">
                                  {String(index + 1).padStart(2, "0")}
                                </span>
                                <span className="min-w-0 flex-1">
                                  <span className="block truncate">
                                    {lesson.title}
                                  </span>
                                  {lesson.duration && (
                                    <span className="mt-0.5 block text-[10px] font-normal opacity-70">
                                      {lesson.duration}
                                    </span>
                                  )}
                                </span>
                                {active && (
                                  <span aria-hidden="true" className="text-xs">
                                    ▶
                                  </span>
                                )}
                              </button>
                            </li>
                          );
                        })}
                      </ol>
                    </aside>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>
    </main>
  );
}
