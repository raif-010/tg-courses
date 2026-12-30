"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { onAuthStateChanged, type User } from "firebase/auth";
import {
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
import { useSiteSettings } from "@/components/settings-provider";
import CourseWatch, { type PlayerLesson } from "@/components/course-watch";
import CourseSyllabus from "@/components/course-syllabus";
import CourseAdminPanel from "@/components/course-admin-panel";
import { normalizeSyllabus } from "@/lib/syllabus";

type Course = {
  id: string;
  title: string;
  creator: string;
  initial: string;
  duration: string;
  category: string;
  subject: string;
  batch: string;
  access: "free" | "paid" | "approval";
  image: string;
  syllabus: string[];
};

type RequestStatus = "pending" | "approved" | "rejected";

type CourseTab = "lessons" | "syllabus" | "admin";

type CourseTabItem = {
  id: CourseTab;
  label: string;
  count?: number;
};

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=700";

const ACCESS_LABEL: Record<Course["access"], string> = {
  free: "Free access",
  approval: "Approval required",
  paid: "Paid course",
};

export default function CourseDetailPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <CourseDetail />
    </Suspense>
  );
}

function PageLoading() {
  return (
    <main className="min-h-screen bg-[#020a08] px-5 py-10 text-white sm:px-8">
      <div className="mx-auto max-w-[1500px] space-y-4">
        <div
          aria-hidden
          className="h-44 animate-pulse rounded-[24px] border border-white/10 bg-white/[0.04]"
        />
        <div
          aria-hidden
          className="aspect-video w-full animate-pulse rounded-[22px] border border-white/10 bg-white/[0.04]"
        />
      </div>
    </main>
  );
}

function CourseDetail() {
  const params = useParams<{ id: string }>();
  const courseId = params?.id ?? "";
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [course, setCourse] = useState<Course | null>(null);
  const [lessons, setLessons] = useState<PlayerLesson[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [enrollmentStatus, setEnrollmentStatus] =
    useState<RequestStatus | null>(null);
  const [requestStatus, setRequestStatus] = useState<RequestStatus | null>(
    null
  );
  const [progress, setProgress] = useState<{
    lessonId?: string;
    currentTime?: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState("");
  const [requesting, setRequesting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<CourseTab>("lessons");
  const { settings } = useSiteSettings();

  const loadAccessState = useCallback(
    async (uid: string) => {
      const [enrollmentSnap, requestSnap] = await Promise.all([
        getDoc(doc(db, "users", uid, "enrollments", courseId)),
        getDoc(doc(db, "accessRequests", `${uid}_${courseId}`)).catch((err) => {
          // Older rule versions reject reads of a missing request doc; treat
          // that as "no request yet" instead of failing the whole course page.
          if ((err as { code?: string })?.code === "permission-denied") {
            return null;
          }
          throw err;
        }),
      ]);

      setEnrollmentStatus(
        enrollmentSnap.exists()
          ? ((enrollmentSnap.data().status ?? "pending") as RequestStatus)
          : null
      );
      setRequestStatus(
        requestSnap?.exists()
          ? ((requestSnap.data().status ?? "pending") as RequestStatus)
          : null
      );
    },
    [courseId]
  );

  useEffect(() => {
    if (!courseId) return;
    let cancelled = false;

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (cancelled) return;
      setUser(currentUser);

      if (!currentUser) {
        router.replace(`/login?course=${encodeURIComponent(courseId)}`);
        return;
      }

      setLoading(true);
      setError("");
      try {
        const [courseSnap, lessonsSnap, profileSnap, progressSnap] =
          await Promise.all([
            getDoc(doc(db, "courses", courseId)),
            getDocs(
              query(
                collection(db, "courses", courseId, "lessons"),
                orderBy("order", "asc")
              )
            ),
            getDoc(doc(db, "users", currentUser.uid)),
            getDoc(doc(db, "users", currentUser.uid, "progress", courseId)),
          ]);

        if (cancelled) return;

        if (!courseSnap.exists()) {
          setNotFound(true);
          return;
        }

        const data = courseSnap.data();
        setCourse({
          id: courseSnap.id,
          title: data.title ?? "Course",
          creator: data.creator ?? "",
          initial: data.initial ?? "",
          duration: data.duration ?? "",
          category: data.category ?? "",
          subject: data.subject ?? "",
          batch:
            (typeof data.batch === "string" && data.batch.trim()) ||
            data.category ||
            "",
          access: (data.access ?? "free") as Course["access"],
          image: data.image || FALLBACK_IMAGE,
          syllabus: normalizeSyllabus(data.syllabus),
        });

        setLessons(
          lessonsSnap.docs.map((lessonDoc) => {
            const lesson = lessonDoc.data();
            return {
              id: lessonDoc.id,
              title: lesson.title ?? "",
              youtubeId: lesson.youtubeId ?? "",
              order: Number(lesson.order ?? 0),
              duration: lesson.duration ?? "",
              description: lesson.description ?? "",
            };
          })
        );

        setIsAdmin(profileSnap.data()?.role === "admin");

        if (progressSnap.exists()) {
          const saved = progressSnap.data();
          setProgress({
            lessonId: saved.lessonId ?? undefined,
            currentTime: Number(saved.currentTime ?? 0),
          });
        }

        await loadAccessState(currentUser.uid);
      } catch (err) {
        console.error("Failed to load course:", err);
        if (!cancelled) setError("Failed to load this course.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [courseId, loadAccessState, router]);

  async function refreshAccess() {
    if (!user) return;
    setRefreshing(true);
    try {
      await loadAccessState(user.uid);
    } catch (err) {
      console.error(err);
      setError("Failed to refresh access status.");
    } finally {
      setRefreshing(false);
    }
  }

  async function handleRequestAccess() {
    if (!user || !course || requesting) return;
    setRequesting(true);
    setError("");

    try {
      // Enrollment docs are admin-written, so the request lives in
      // accessRequests until an admin approves it and creates the enrollment.
      if (requestStatus === null) {
        const profileSnap = await getDoc(doc(db, "users", user.uid));
        const profileData = profileSnap.data();
        const profileName =
          profileData?.displayName ||
          profileData?.name ||
          profileData?.fullName ||
          user.displayName ||
          user.email ||
          "Student";

        await setDoc(doc(db, "accessRequests", `${user.uid}_${courseId}`), {
          uid: user.uid,
          userEmail: user.email ?? "",
          userName: profileName,
          courseId,
          courseTitle: course.title,
          courseImage: course.image,
          accessType: course.access,
          status: "pending",
          requestedAt: serverTimestamp(),
        });
      }

      await loadAccessState(user.uid);
    } catch (err) {
      console.error("Failed to submit access request:", err);
      setError("Failed to send your access request. Please try again.");
    } finally {
      setRequesting(false);
    }
  }

  const canWatch =
    !!course &&
    (course.access === "free" ||
      isAdmin ||
      enrollmentStatus === "approved" ||
      requestStatus === "approved");

  const requestsOpen = settings.access.requestsEnabled;

  const pending =
    enrollmentStatus === "pending" || requestStatus === "pending";

  const tabs: CourseTabItem[] = [
    { id: "lessons", label: "Lessons", count: lessons.length },
    {
      id: "syllabus",
      label: "Syllabus",
      count: course?.syllabus.length ?? 0,
    },
    ...(isAdmin ? [{ id: "admin" as const, label: "Admin" }] : []),
  ];

  // Watchers get the dedicated watch layout; the tab panel then only holds syllabus/admin.
  const showWatch = canWatch && lessons.length > 0;
  const visibleTabs = showWatch
    ? tabs.filter((tab) => tab.id !== "lessons")
    : tabs;
  const currentTab =
    visibleTabs.find((tab) => tab.id === activeTab)?.id ?? visibleTabs[0]?.id;

  function handleSyllabusSaved(syllabus: string[]) {
    setCourse((previous) =>
      previous ? { ...previous, syllabus } : previous
    );
  }

  function handleTabKeyDown(event: React.KeyboardEvent<HTMLButtonElement>) {
    const currentIndex = visibleTabs.findIndex((tab) => tab.id === currentTab);
    if (currentIndex === -1) return;

    let nextIndex = currentIndex;
    if (event.key === "ArrowRight") {
      nextIndex = (currentIndex + 1) % visibleTabs.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (currentIndex - 1 + visibleTabs.length) % visibleTabs.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = visibleTabs.length - 1;
    } else {
      return;
    }

    event.preventDefault();
    const nextTab = visibleTabs[nextIndex];
    setActiveTab(nextTab.id);
    document.getElementById(`course-tab-${nextTab.id}`)?.focus();
  }

  function openAdminTab() {
    if (isAdmin) setActiveTab("admin");
  }

  return (
    <main className="min-h-screen bg-[#020a08] text-white">
      <header className="sticky top-0 z-50 border-b border-emerald-100/10 bg-[#020a08]/90 backdrop-blur-2xl">
        <div className="mx-auto flex max-w-[1500px] items-center justify-between gap-3 px-5 py-3 sm:px-8">
          <Link href="/" className="flex shrink-0 items-center gap-3">
            <span className="text-3xl text-orange-400">⬡</span>
            <span className="whitespace-nowrap text-xl font-extrabold tracking-tight">
              TG Courses
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <Link
              href="/#courses"
              className="glass-button whitespace-nowrap rounded-full px-3 py-2 text-sm sm:px-4"
            >
              ← Courses
            </Link>
            {user && (
              <Link
                href="/dashboard"
                className="glass-button whitespace-nowrap rounded-full px-3 py-2 text-sm sm:px-4"
              >
                Dashboard
              </Link>
            )}
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1500px] space-y-5 px-4 pb-16 pt-5 sm:px-8">
        {loading ? (
          <PageLoading />
        ) : notFound ? (
          <div className="rounded-[22px] border border-white/10 bg-white/[0.04] py-16 text-center">
            <p className="text-lg font-bold">Course not found</p>
            <p className="mt-1 text-sm text-gray-400">
              This course may have been removed.
            </p>
            <Link
              href="/"
              className="glass-button-orange mt-5 inline-block rounded-full px-5 py-2.5 text-sm font-bold"
            >
              Back to home
            </Link>
          </div>
        ) : !course ? (
          <div className="rounded-[22px] border border-red-400/30 bg-red-500/10 p-6 text-sm text-red-200">
            {error || "Failed to load this course."}
          </div>
        ) : (
          <>
            {showWatch && (
              <CourseWatch
                courseId={course.id}
                courseTitle={course.title}
                courseCategory={course.batch || course.category}
                courseImage={course.image}
                uid={user?.uid ?? ""}
                lessons={lessons}
                resumeLessonId={progress?.lessonId}
                resumeTime={progress?.currentTime}
              />
            )}

            {/* COURSE HERO */}
            {!showWatch && (
            <section className="relative overflow-hidden rounded-[24px] border border-emerald-300/30 bg-gradient-to-r from-[#06452c] via-[#06351f] to-[#075d32]">
              <div
                className="absolute inset-0 bg-cover bg-center opacity-25"
                style={{ backgroundImage: `url("${course.image}")` }}
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#00351e]/95 via-[#00351e]/80 to-transparent" />

              <div className="relative z-10 flex flex-wrap items-end justify-between gap-4 px-6 py-6 sm:px-9 sm:py-7">
                <div className="max-w-2xl">
                  <span className="inline-block rounded-full border border-white/25 bg-black/35 px-3 py-1 text-[11px] font-semibold backdrop-blur-xl">
                    {course.batch || course.category}
                    {course.subject ? ` • ${course.subject}` : ""}
                  </span>

                  <h1 className="mt-3 text-balance text-2xl font-black leading-tight sm:text-4xl">
                    {course.title}
                  </h1>

                  <p className="mt-2 text-sm text-emerald-100">
                    {course.creator}
                    {course.duration ? ` • ${course.duration}` : ""}
                    {` • ${lessons.length} lesson${
                      lessons.length === 1 ? "" : "s"
                    }`}
                  </p>
                </div>

                <div className="flex flex-col items-start gap-2 sm:items-end">
                  <span
                    className={`rounded-full border px-3 py-1 text-[11px] font-bold backdrop-blur-xl ${
                      course.access === "free"
                        ? "border-emerald-300/40 bg-emerald-600/30 text-emerald-100"
                        : course.access === "approval"
                        ? "border-yellow-300/40 bg-yellow-500/20 text-yellow-100"
                        : "border-orange-300/40 bg-orange-500/25 text-orange-100"
                    }`}
                  >
                    {ACCESS_LABEL[course.access]}
                  </span>
                  {isAdmin && (
                    <span className="rounded-full border border-white/25 bg-black/35 px-3 py-1 text-[11px] backdrop-blur-xl">
                      Admin preview
                    </span>
                  )}
                </div>
              </div>
            </section>
            )}

            {error && (
              <p className="rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                {error}
              </p>
            )}

            {/* TABS */}
            <div
              role="tablist"
              aria-label="Course sections"
              className="flex flex-wrap items-center gap-2 rounded-[20px] border border-white/10 bg-white/[0.03] p-2"
            >
              {visibleTabs.map((tab) => {
                const selected = currentTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    id={`course-tab-${tab.id}`}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    aria-controls="course-panel"
                    tabIndex={selected ? 0 : -1}
                    onClick={() => setActiveTab(tab.id)}
                    onKeyDown={handleTabKeyDown}
                    className={`rounded-full px-4 py-2 text-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300 ${
                      selected
                        ? "glass-button-orange font-bold text-white"
                        : "glass-button font-semibold"
                    }`}
                  >
                    {tab.label}
                    {typeof tab.count === "number" && tab.count > 0 && (
                      <>
                        {" "}
                        <span className="ml-0.5 text-[11px] font-normal opacity-80">
                          {tab.count}
                        </span>
                      </>
                    )}
                  </button>
                );
              })}
            </div>

            {/* TAB PANEL */}
            <div
              id="course-panel"
              role="tabpanel"
              aria-labelledby={`course-tab-${currentTab}`}
            >
              {currentTab === "lessons" &&
                (canWatch ? (
                  <div className="rounded-[22px] border border-white/10 bg-white/[0.04] py-16 text-center">
                    <p className="text-base font-bold">No lessons yet</p>
                    <p className="mt-1 text-sm text-gray-400">
                      This course is being prepared. Check back soon.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-5">
                    <section className="rounded-[22px] border border-white/10 bg-white/[0.04] p-6 sm:p-8">
                      <h2 className="text-lg font-bold">
                        {course.access === "paid"
                          ? "This is a paid course"
                          : "Approval required"}
                      </h2>
                      <p className="mt-1 max-w-xl text-sm text-gray-400">
                        {requestsOpen
                          ? course.access === "paid"
                            ? "Send an access request and the team will approve it once payment is confirmed."
                            : "Send an access request and an admin will review it shortly."
                          : settings.access.requestsMessage}
                      </p>

                      <div className="mt-5 flex flex-wrap items-center gap-3">
                        {pending ? (
                          <>
                            <span className="rounded-full border border-yellow-300/40 bg-yellow-500/15 px-4 py-2 text-xs font-semibold text-yellow-200">
                              Request pending — waiting for approval
                            </span>
                            <button
                              type="button"
                              onClick={refreshAccess}
                              disabled={refreshing}
                              className="glass-button rounded-full px-4 py-2 text-xs disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
                            >
                              {refreshing ? "Checking..." : "Check status"}
                            </button>
                          </>
                        ) : enrollmentStatus === "rejected" ||
                          requestStatus === "rejected" ? (
                          <span className="rounded-full border border-red-400/40 bg-red-500/10 px-4 py-2 text-xs font-semibold text-red-200">
                            Your access request was rejected. Contact support
                            for help.
                          </span>
                        ) : !requestsOpen ? (
                          <span className="rounded-full border border-white/15 bg-white/[0.05] px-4 py-2 text-xs font-semibold text-white/70">
                            Requests are paused right now
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={handleRequestAccess}
                            disabled={requesting}
                            className="glass-button-orange rounded-full px-5 py-2.5 text-sm font-bold disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
                          >
                            {requesting
                              ? "Sending request..."
                              : "Request access"}
                          </button>
                        )}
                      </div>
                    </section>

                    {lessons.length > 0 && (
                      <section className="rounded-[22px] border border-white/10 bg-white/[0.04] p-4">
                        <h2 className="mb-3 px-1 text-sm font-bold">
                          Course lessons ({lessons.length})
                        </h2>
                        <ol className="flex flex-col gap-2">
                          {lessons.map((lesson) => (
                            <li
                              key={lesson.id}
                              className="flex items-start justify-between gap-3 rounded-xl border border-white/10 bg-black/20 px-3 py-2.5"
                            >
                              <span className="min-w-0">
                                <span className="block truncate text-xs font-semibold">
                                  {lesson.order}. {lesson.title}
                                </span>
                                <span className="mt-1 block text-[11px] leading-relaxed text-gray-400">
                                  {lesson.description ||
                                    "Description coming soon."}
                                </span>
                              </span>
                              <span className="shrink-0 text-[11px] text-gray-400">
                                {lesson.duration || ""}
                              </span>
                            </li>
                          ))}
                        </ol>
                      </section>
                    )}
                  </div>
                ))}

              {currentTab === "syllabus" && (
                <CourseSyllabus
                  syllabus={course.syllabus}
                  isAdmin={isAdmin}
                  onOpenAdmin={isAdmin ? openAdminTab : undefined}
                />
              )}

              {currentTab === "admin" && isAdmin && (
                <CourseAdminPanel
                  courseId={course.id}
                  courseTitle={course.title}
                  initialSyllabus={course.syllabus}
                  onSyllabusSaved={handleSyllabusSaved}
                />
              )}
            </div>
          </>
        )}
      </div>
    </main>
  );
}
