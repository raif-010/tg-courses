"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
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
  setDoc,
} from "firebase/firestore";
import {
  ArrowLeft,
  BookOpen,
  CircleAlert,
  CircleCheck,
  Clock3,
  FileQuestion,
  ListVideo,
  Loader2,
  Lock,
  Play,
  UserRound,
} from "lucide-react";
import { auth, db } from "@/lib/firebase";
import type { Course, CourseAccess, Lesson } from "@/lib/types";
import { cn } from "@/lib/utils";
import Brand from "@/components/ui/Brand";
import AccessBadge from "@/components/ui/AccessBadge";
import AccessGate, { type GateState } from "@/components/courses/AccessGate";
import LessonPlayer from "@/components/courses/LessonPlayer";

type AuthUser = { uid: string; email: string; displayName: string };

type EnrollmentState = {
  status: "pending" | "approved" | "rejected";
  accessType: string;
};

type SavedProgress = {
  lessonId: string | null;
  lessonTitle: string;
  currentTime: number;
  duration: number;
};

type AccessState =
  | "loading"
  | "signed-out"
  | "error"
  | "not-found"
  | "granted"
  | GateState;

function CoursePageContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const courseId = params?.id ?? "";

  const [user, setUser] = useState<AuthUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  const [course, setCourse] = useState<Course | null>(null);
  const [courseLoading, setCourseLoading] = useState(true);
  const [courseError, setCourseError] = useState("");
  const [courseNotFound, setCourseNotFound] = useState(false);

  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [lessonsLoading, setLessonsLoading] = useState(true);
  const [lessonsError, setLessonsError] = useState("");

  const [enrollment, setEnrollment] = useState<EnrollmentState | null>(null);
  const [enrollmentLoaded, setEnrollmentLoaded] = useState(false);

  const [savedProgress, setSavedProgress] = useState<SavedProgress | null>(null);
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(
    null
  );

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
      setCourseLoading(true);
      setCourseError("");
      setCourseNotFound(false);
      try {
        const snap = await getDoc(doc(db, "courses", courseId));
        if (cancelled) return;
        if (!snap.exists()) {
          setCourse(null);
          setCourseNotFound(true);
        } else {
          const data = snap.data();
          const parsed: Course = {
            id: snap.id,
            title: data.title ?? "Untitled course",
            creator: data.creator ?? "",
            initial: data.initial ?? "",
            duration: data.duration ?? "",
            category: data.category ?? "",
            subject: data.subject ?? "",
            access: (data.access ?? "free") as CourseAccess,
            image: data.image ?? "",
          };
          setCourse(parsed);
          document.title = `${parsed.title} | TG Courses`;
        }
      } catch (err) {
        console.error("[v0] course load failed:", err);
        if (!cancelled) {
          setCourseError(
            "We could not load this course right now. Please try again later."
          );
        }
      } finally {
        if (!cancelled) setCourseLoading(false);
      }
    })();

    (async () => {
      setLessonsLoading(true);
      setLessonsError("");
      try {
        const snap = await getDocs(
          query(
            collection(db, "courses", courseId, "lessons"),
            orderBy("order", "asc")
          )
        );
        if (cancelled) return;
        setLessons(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              title: data.title ?? "Untitled lesson",
              youtubeId: data.youtubeId ?? "",
              order: Number(data.order ?? 0),
              duration: data.duration ?? "",
            };
          })
        );
      } catch (err) {
        console.error("[v0] lessons load failed:", err);
        if (!cancelled) {
          setLessonsError(
            "We could not load the lessons for this course. Please try again later."
          );
        }
      } finally {
        if (!cancelled) setLessonsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [courseId]);

  useEffect(() => {
    if (!authChecked || user) return;
    router.replace(`/login?course=${encodeURIComponent(courseId)}`);
  }, [authChecked, user, router, courseId]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!user) {
        setEnrollment(null);
        setEnrollmentLoaded(false);
        return;
      }
      try {
        const snap = await getDoc(
          doc(db, "users", user.uid, "enrollments", courseId)
        );
        if (cancelled) return;
        if (snap.exists()) {
          const data = snap.data();
          setEnrollment({
            status: (data.status ?? "pending") as EnrollmentState["status"],
            accessType: String(data.accessType ?? ""),
          });
        } else {
          setEnrollment(null);
        }
      } catch (err) {
        console.error("[v0] enrollment load failed:", err);
        if (!cancelled) setEnrollment(null);
      } finally {
        if (!cancelled) setEnrollmentLoaded(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user, courseId]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!user) {
        setSavedProgress(null);
        return;
      }
      try {
        const snap = await getDoc(
          doc(db, "users", user.uid, "progress", courseId)
        );
        if (cancelled) return;
        if (snap.exists()) {
          const data = snap.data();
          setSavedProgress({
            lessonId: typeof data.lessonId === "string" ? data.lessonId : null,
            lessonTitle: String(data.lessonTitle ?? ""),
            currentTime: Number(data.currentTime ?? 0),
            duration: Number(data.duration ?? 0),
          });
        }
      } catch (err) {
        console.error("[v0] progress load failed:", err);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user, courseId]);

  const isFreeCourse = course?.access === "free";
  const isApproved = enrollment?.status === "approved";

  // Free courses create their approved enrollment automatically so they show
  // up in the student dashboard like any other course.
  useEffect(() => {
    if (!user || !course || course.access !== "free") return;
    if (!enrollmentLoaded || enrollment?.status === "approved") return;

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
          setEnrollment({ status: "approved", accessType: "free" });
        }
      } catch (err) {
        console.error("[v0] free enrollment sync failed:", err);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user, course, courseId, enrollment, enrollmentLoaded]);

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
      setEnrollment({ status: "pending", accessType: course.access });
    } catch (err) {
      console.error("[v0] access request failed:", err);
      setRequestError(
        "Could not submit your access request. Please try again."
      );
    } finally {
      setRequesting(false);
    }
  }, [user, course, requesting, courseId]);

  let accessState: AccessState;
  if (!courseId) {
    accessState = "not-found";
  } else if (!authChecked || courseLoading) {
    accessState = "loading";
  } else if (!user) {
    accessState = "signed-out";
  } else if (courseError) {
    accessState = "error";
  } else if (courseNotFound || !course) {
    accessState = "not-found";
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

  const resumeLessonId =
    savedProgress?.lessonId &&
    lessons.some((lesson) => lesson.id === savedProgress.lessonId)
      ? savedProgress.lessonId
      : null;
  const defaultLessonId =
    lessons.length > 0 ? (resumeLessonId ?? lessons[0].id) : null;
  const activeLessonId = selectedLessonId ?? defaultLessonId;
  const activeLesson =
    lessons.find((lesson) => lesson.id === activeLessonId) ?? null;
  const activeLessonIndex = activeLesson
    ? lessons.findIndex((lesson) => lesson.id === activeLesson.id)
    : -1;

  const header = (
    <div className="px-3 pt-3 sm:px-6">
      <header className="glass mx-auto flex max-w-6xl items-center justify-between gap-2 rounded-2xl px-3 py-2.5 sm:px-4">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <Link
            href="/"
            className="glass-icon-btn h-10 w-10"
            aria-label="Back to home"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Brand />
        </div>
        <Link
          href={
            user
              ? "/dashboard"
              : `/login?course=${encodeURIComponent(courseId)}`
          }
          className="glass-btn shrink-0 px-4 py-2.5 text-[13px]"
        >
          <BookOpen className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">
            {user ? "Dashboard" : "Log in"}
          </span>
        </Link>
      </header>
    </div>
  );

  if (accessState === "loading") {
    return (
      <>
        {header}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-8 pt-6 sm:px-6">
          <div className="glass-panel animate-pulse p-4 sm:p-5">
            <div className="h-24 w-full rounded-2xl bg-foreground/[0.05]" />
          </div>
          <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_360px]">
            <div className="glass-panel animate-pulse p-2 sm:p-2.5">
              <div className="aspect-video w-full rounded-[1.15rem] bg-foreground/[0.05]" />
            </div>
            <div className="glass-panel hidden animate-pulse p-4 lg:block">
              <div className="h-[360px] rounded-2xl bg-foreground/[0.05]" />
            </div>
          </div>
        </main>
      </>
    );
  }

  if (accessState === "signed-out") {
    return (
      <>
        {header}
        <main className="mx-auto flex w-full max-w-6xl flex-1 items-center px-4 py-10 sm:px-6">
          <div className="glass-panel mx-auto flex max-w-md flex-col items-center gap-4 p-8 text-center">
            <span className="glass-icon-btn h-14 w-14" aria-hidden="true">
              <Lock className="h-6 w-6 text-primary" />
            </span>
            <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
              Sign in to start learning
            </h1>
            <p className="text-sm leading-relaxed text-muted">
              Log in to view lessons, request access and keep your progress in
              sync across devices.
            </p>
            <Link
              href={`/login?course=${encodeURIComponent(courseId)}`}
              className="glass-btn-primary mt-1 w-full px-6 py-3.5"
            >
              Continue to log in
            </Link>
            <Link href="/" className="glass-btn w-full px-6 py-3.5">
              Back to home
            </Link>
          </div>
        </main>
      </>
    );
  }

  if (accessState === "error" || accessState === "not-found") {
    return (
      <>
        {header}
        <main className="mx-auto flex w-full max-w-6xl flex-1 items-center px-4 py-10 sm:px-6">
          <div className="glass-panel mx-auto flex max-w-md flex-col items-center gap-4 p-8 text-center">
            <span className="glass-icon-btn h-14 w-14" aria-hidden="true">
              {accessState === "error" ? (
                <CircleAlert className="h-6 w-6 text-danger" />
              ) : (
                <FileQuestion className="h-6 w-6 text-primary" />
              )}
            </span>
            <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
              {accessState === "error"
                ? "We couldn't load this course"
                : "Course not found"}
            </h1>
            <p className="text-sm leading-relaxed text-muted">
              {accessState === "error"
                ? courseError
                : "This course may have been removed, or the link may be incorrect."}
            </p>
            <Link href="/#courses" className="glass-btn-primary mt-1 px-6 py-3.5">
              Browse courses
            </Link>
          </div>
        </main>
      </>
    );
  }

  if (!course) return null;

  if (accessState !== "granted") {
    return (
      <>
        {header}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-10 pt-6 sm:px-6">
          <section
            aria-label="Course overview"
            className="glass-panel reveal relative overflow-hidden p-2 sm:p-2.5"
          >
            <div className="relative flex min-h-[300px] flex-col justify-end overflow-hidden rounded-[1.15rem] p-5 sm:min-h-[340px] sm:p-8">
              {course.image ? (
                <img
                  src={course.image}
                  alt=""
                  className="absolute inset-0 h-full w-full object-cover"
                />
              ) : (
                <div className="absolute inset-0 bg-surface" />
              )}
              <div
                className="absolute inset-0 bg-linear-to-t from-background via-background/75 to-background/25"
                aria-hidden="true"
              />
              <div className="relative max-w-2xl">
                <div className="flex flex-wrap items-center gap-2">
                  <AccessBadge access={course.access} />
                  {course.category && (
                    <span className="rounded-full border border-foreground/15 bg-foreground/10 px-2.5 py-1 text-[11px] font-medium text-foreground backdrop-blur-md">
                      {course.category}
                    </span>
                  )}
                  {course.subject && (
                    <span className="rounded-full border border-foreground/15 bg-foreground/10 px-2.5 py-1 text-[11px] font-medium text-foreground backdrop-blur-md">
                      {course.subject}
                    </span>
                  )}
                </div>
                <h1 className="mt-3 font-display text-3xl font-extrabold leading-tight tracking-tight text-foreground text-balance sm:text-4xl">
                  {course.title}
                </h1>
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-foreground/80">
                  <span className="inline-flex items-center gap-1.5">
                    <UserRound
                      className="h-4 w-4 text-muted"
                      aria-hidden="true"
                    />
                    {course.creator}
                  </span>
                  {course.duration && (
                    <span className="inline-flex items-center gap-1.5">
                      <Clock3
                        className="h-4 w-4 text-muted"
                        aria-hidden="true"
                      />
                      {course.duration}
                    </span>
                  )}
                  {!lessonsLoading && lessons.length > 0 && (
                    <span className="inline-flex items-center gap-1.5">
                      <ListVideo
                        className="h-4 w-4 text-muted"
                        aria-hidden="true"
                      />
                      {lessons.length} lessons
                    </span>
                  )}
                </div>
              </div>
            </div>
          </section>

          <div className="mt-6">
            <AccessGate
              state={accessState}
              course={course}
              lessonCount={lessons.length}
              accessType={enrollment?.accessType}
              requesting={requesting}
              error={requestError}
              onRequest={handleRequestAccess}
            />
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      {header}

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-10 pt-6 sm:px-6">
        <section
          aria-label="Course overview"
          className="glass-panel reveal flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5"
        >
          <div className="relative h-40 w-full shrink-0 overflow-hidden rounded-2xl border border-foreground/10 bg-foreground/[0.06] sm:h-24 sm:w-36">
            {course.image ? (
              <img
                src={course.image}
                alt=""
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="grid h-full w-full place-items-center">
                <BookOpen className="h-6 w-6 text-muted" aria-hidden="true" />
              </span>
            )}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <AccessBadge access={course.access} short />
              {course.category && (
                <span className="rounded-full border border-foreground/15 bg-foreground/10 px-2.5 py-1 text-[11px] font-medium text-foreground">
                  {course.category}
                </span>
              )}
              {course.subject && (
                <span className="rounded-full border border-foreground/15 bg-foreground/[0.06] px-2.5 py-1 text-[11px] font-medium text-muted">
                  {course.subject}
                </span>
              )}
            </div>
            <h1 className="mt-2 font-display text-2xl font-extrabold leading-tight tracking-tight text-foreground text-balance sm:text-3xl">
              {course.title}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
              <span className="inline-flex items-center gap-1.5">
                <UserRound className="h-4 w-4" aria-hidden="true" />
                {course.creator}
              </span>
              {course.duration && (
                <span className="inline-flex items-center gap-1.5">
                  <Clock3 className="h-4 w-4" aria-hidden="true" />
                  {course.duration}
                </span>
              )}
              {!lessonsLoading && lessons.length > 0 && (
                <span className="inline-flex items-center gap-1.5">
                  <ListVideo className="h-4 w-4" aria-hidden="true" />
                  {lessons.length} lessons
                </span>
              )}
            </div>
          </div>
        </section>

        {lessonsLoading ? (
          <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_360px]">
            <div className="glass-panel animate-pulse p-2 sm:p-2.5">
              <div className="aspect-video w-full rounded-[1.15rem] bg-foreground/[0.05]" />
            </div>
            <div className="glass-panel hidden animate-pulse p-4 lg:block">
              <div className="h-[360px] rounded-2xl bg-foreground/[0.05]" />
            </div>
          </div>
        ) : lessons.length === 0 ? (
          <div className="glass-panel mt-5 flex flex-col items-center gap-3 px-6 py-14 text-center">
            <span className="glass-icon-btn h-12 w-12" aria-hidden="true">
              {lessonsError ? (
                <CircleAlert className="h-5 w-5 text-danger" />
              ) : (
                <ListVideo className="h-5 w-5 text-primary" />
              )}
            </span>
            <h2 className="font-display text-lg font-semibold text-foreground">
              {lessonsError ? "Couldn't load lessons" : "Lessons coming soon"}
            </h2>
            <p className="max-w-sm text-sm leading-relaxed text-muted">
              {lessonsError ||
                "No lessons have been published for this course yet. Check back soon."}
            </p>
          </div>
        ) : (
          <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_360px] lg:items-start">
            <div className="min-w-0 space-y-4">
              <LessonPlayer
                lesson={activeLesson}
                uid={user!.uid}
                courseId={course.id}
                courseTitle={course.title}
                courseImage={course.image}
                resume={savedProgress}
                previousLesson={
                  activeLessonIndex > 0 ? lessons[activeLessonIndex - 1] : null
                }
                nextLesson={
                  activeLessonIndex >= 0 &&
                  activeLessonIndex < lessons.length - 1
                    ? lessons[activeLessonIndex + 1]
                    : null
                }
                onSelectLesson={setSelectedLessonId}
              />

              {activeLesson && (
                <div className="glass-panel p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-display text-xs font-semibold uppercase tracking-[0.22em] text-primary">
                        Now playing
                      </p>
                      <h2 className="mt-2 font-display text-xl font-bold leading-snug tracking-tight text-foreground text-balance">
                        {activeLesson.title}
                      </h2>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-muted">
                      {activeLesson.duration && (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-foreground/15 bg-foreground/[0.06] px-2.5 py-1">
                          <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
                          {activeLesson.duration}
                        </span>
                      )}
                      <span className="rounded-full border border-foreground/15 bg-foreground/[0.06] px-2.5 py-1">
                        Lesson {activeLessonIndex + 1} of {lessons.length}
                      </span>
                    </div>
                  </div>
                  <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-muted">
                    <CircleCheck
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent"
                      aria-hidden="true"
                    />
                    Your progress is saved automatically as you watch, so you
                    can continue on any device.
                  </p>
                </div>
              )}
            </div>

            <aside aria-label="Course lessons">
              <div className="glass-panel p-4 sm:p-5">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h2 className="font-display text-base font-bold tracking-tight text-foreground">
                    Course lessons
                  </h2>
                  <span className="rounded-full border border-foreground/15 bg-foreground/[0.06] px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-muted">
                    {lessons.length}
                  </span>
                </div>

                {lessonsError && (
                  <p role="alert" className="mb-3 text-xs text-danger">
                    {lessonsError}
                  </p>
                )}

                <ol className="space-y-1.5 lg:max-h-[560px] lg:overflow-y-auto lg:pr-1">
                  {lessons.map((lesson, index) => {
                    const active = lesson.id === activeLesson?.id;
                    return (
                      <li key={lesson.id}>
                        <button
                          type="button"
                          onClick={() => setSelectedLessonId(lesson.id)}
                          aria-current={active ? "true" : undefined}
                          className={cn(
                            "flex w-full items-center gap-3 rounded-2xl border px-3 py-3 text-left transition",
                            active
                              ? "border-primary/55 bg-primary/15"
                              : "border-transparent hover:border-foreground/15 hover:bg-foreground/[0.05]"
                          )}
                        >
                          <span
                            className={cn(
                              "grid h-8 w-8 shrink-0 place-items-center rounded-xl border font-display text-xs font-bold tabular-nums",
                              active
                                ? "border-primary/50 bg-primary/20 text-primary"
                                : "border-foreground/15 bg-foreground/[0.05] text-muted"
                            )}
                            aria-hidden="true"
                          >
                            {String(index + 1).padStart(2, "0")}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span
                              className={cn(
                                "block truncate text-sm font-semibold",
                                active
                                  ? "text-foreground"
                                  : "text-foreground/85"
                              )}
                            >
                              {lesson.title}
                            </span>
                            {lesson.duration && (
                              <span className="mt-0.5 block text-[11px] text-muted">
                                {lesson.duration}
                              </span>
                            )}
                          </span>
                          {active && (
                            <Play
                              className="h-3.5 w-3.5 shrink-0 fill-current text-primary"
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </div>
            </aside>
          </div>
        )}
      </main>
    </>
  );
}

function CoursePageFallback() {
  return (
    <main className="grid min-h-screen place-items-center px-4">
      <div className="glass-panel flex items-center gap-3 px-5 py-4 text-sm text-muted">
        <Loader2
          className="h-4 w-4 animate-spin text-primary"
          aria-hidden="true"
        />
        Loading course...
      </div>
    </main>
  );
}

export default function CourseLearningPage() {
  return (
    <Suspense fallback={<CoursePageFallback />}>
      <CoursePageContent />
    </Suspense>
  );
}
