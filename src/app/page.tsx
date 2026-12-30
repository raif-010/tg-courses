"use client";

import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useEffect, useMemo, useState } from "react";
import {
  collection,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  orderBy,
  query,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import Link from "next/link";
import ContinueWatching from "@/components/continue-watching";
import FullCourses from "@/components/full-courses";
import HeroBanner, { type HeroBannerData } from "@/components/hero-banner";
import UserAvatar from "@/components/user-avatar";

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
  isUpdated: boolean;
  chapters: number;
};

const FALLBACK_COURSE_IMAGE =
  "https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=700";

type Creator = {
  id?: string;
  name: string;
  initial: string;
  color: string;
  logo?: string;
};

type Account = {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
};

type ProgressItem = {
  id: string;
  courseId: string;
  courseTitle: string;
  courseImage?: string;
  lessonId?: string;
  lessonTitle?: string;
  lessonOrder?: number;
  currentTime?: number;
  duration?: number;
  updatedAt?: any;
};

export default function Home() {
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [freeOnly, setFreeOnly] = useState(false);

  const [courses, setCourses] = useState<Course[]>([]);
  const [loadingCourses, setLoadingCourses] = useState(true);

  const [creators, setCreators] = useState<Creator[]>([]);
  const [loadingCreators, setLoadingCreators] = useState(true);

  const [banners, setBanners] = useState<HeroBannerData[]>([]);
  const [loadingBanners, setLoadingBanners] = useState(true);

  // Logged-in user state
  const [user, setUser] = useState<Account | null>(null);
  const [progressList, setProgressList] = useState<ProgressItem[]>([]);

  useEffect(() => {
    let cancelled = false;
    const unsub = onAuthStateChanged(auth, async (u) => {
      if (!u) {
        setUser(null);
        setProgressList([]);
        return;
      }
      setUser({
        uid: u.uid,
        displayName: u.displayName ?? "",
        email: u.email ?? "",
        photoURL: u.photoURL ?? "",
      });

      try {
        const profileSnap = await getDoc(doc(db, "users", u.uid));
        if (!cancelled && profileSnap.exists()) {
          const profile = profileSnap.data();
          setUser((prev) =>
            prev && prev.uid === u.uid
              ? {
                  ...prev,
                  displayName: profile.displayName ?? prev.displayName,
                  photoURL: profile.photoURL ?? prev.photoURL,
                }
              : prev
          );
        }
      } catch (err) {
        console.error("Failed to load profile:", err);
      }

      try {
        const snap = await getDocs(collection(db, "users", u.uid, "progress"));
        const list: ProgressItem[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            courseId: data.courseId ?? d.id,
            courseTitle: data.courseTitle ?? "Course",
            courseImage: data.courseImage ?? "",
            lessonId: data.lessonId ?? "",
            lessonTitle: data.lessonTitle ?? "",
            lessonOrder:
              Number(data.lessonOrder) > 0 ? Number(data.lessonOrder) : undefined,
            currentTime: Number(data.currentTime ?? 0),
            duration: Number(data.duration ?? 0),
            updatedAt: data.updatedAt,
          };
        });
        list.sort((a, b) => {
          const at = a.updatedAt?.toMillis?.() ?? 0;
          const bt = b.updatedAt?.toMillis?.() ?? 0;
          return bt - at;
        });

        // Older progress docs did not store the lesson order, so resolve it
        // from the course lessons for the cards shown in Continue watching.
        const recent = await Promise.all(
          list.slice(0, 8).map(async (item) => {
            if (item.lessonOrder || !item.lessonId) return item;
            try {
              const lessonsSnap = await getDocs(
                query(
                  collection(db, "courses", item.courseId, "lessons"),
                  orderBy("order", "asc")
                )
              );
              const index = lessonsSnap.docs.findIndex(
                (lessonDoc) => lessonDoc.id === item.lessonId
              );
              if (index === -1) return item;
              const order = Number(lessonsSnap.docs[index].data().order);
              return {
                ...item,
                lessonOrder: order > 0 ? order : index + 1,
              };
            } catch {
              return item;
            }
          })
        );
        if (cancelled) return;
        setProgressList(recent);
      } catch (err) {
        console.error("Failed to load continue watching:", err);
      }
    });
    return () => {
      cancelled = true;
      unsub();
    };
  }, []);

  useEffect(() => {
    async function loadCourses() {
      try {
        const snap = await getDocs(collection(db, "courses"));
        const baseList: Course[] = snap.docs.map((docSnap) => {
          const data = docSnap.data();
          const category = data.category ?? "HSC";
          const batch =
            (typeof data.batch === "string" && data.batch.trim()) || category;
          const syllabusCount = Array.isArray(data.syllabus)
            ? data.syllabus.length
            : 0;
          return {
            id: docSnap.id,
            title: data.title ?? "Untitled course",
            creator: data.creator ?? "",
            initial: data.initial ?? "",
            duration: data.duration ?? "",
            category,
            subject: data.subject ?? "",
            batch,
            access: (data.access ?? "free") as Course["access"],
            image: data.image || FALLBACK_COURSE_IMAGE,
            isUpdated: data.isUpdated === true,
            chapters: syllabusCount,
          };
        });

        const list = await Promise.all(
          baseList.map(async (course) => {
            try {
              const countSnap = await getCountFromServer(
                collection(db, "courses", course.id, "lessons")
              );
              const lessonCount = countSnap.data().count;
              return {
                ...course,
                chapters: lessonCount > 0 ? lessonCount : course.chapters,
              };
            } catch {
              return course;
            }
          })
        );
        setCourses(list);
      } catch (err) {
        console.error("Failed to load courses from Firestore:", err);
      } finally {
        setLoadingCourses(false);
      }
    }

    async function loadCreators() {
      try {
        const snap = await getDocs(collection(db, "creators"));
        const list: Creator[] = snap.docs.map((docSnap) => {
          const data = docSnap.data();
          return {
            id: docSnap.id,
            name: data.name ?? "",
            initial: data.initial ?? "",
            color: data.color ?? "#10a878",
            logo: data.logo ?? "",
          };
        });
        setCreators(list);
      } catch (err) {
        console.error("Failed to load creators from Firestore:", err);
      } finally {
        setLoadingCreators(false);
      }
    }

    async function loadBanners() {
      try {
        const snap = await getDocs(collection(db, "banners"));
        const list: HeroBannerData[] = snap.docs.map((docSnap) => {
          const data = docSnap.data();
          return {
            id: docSnap.id,
            title: data.title ?? "",
            highlight: data.highlight ?? "",
            subtitle: data.subtitle ?? "",
            details: data.details ?? "",
            tag: data.tag ?? "",
            course: data.course ?? "",
            image: data.image ?? "",
          };
        });
        setBanners(list);
      } catch (err) {
        console.error("Failed to load banners from Firestore:", err);
      } finally {
        setLoadingBanners(false);
      }
    }

    loadCourses();
    loadCreators();
    loadBanners();
  }, []);

  const filteredCourses = courses.filter((course) => {
    const matchesCategory =
      category === "All" || course.category === category;

    const matchesSearch =
      course.title.toLowerCase().includes(search.toLowerCase()) ||
      course.creator.toLowerCase().includes(search.toLowerCase());

    const matchesFree = !freeOnly || course.access === "free";

    return matchesCategory && matchesSearch && matchesFree;
  });

  const progressByCourse = useMemo(() => {
    const map: Record<string, number> = {};
    for (const item of progressList) {
      if (item.duration && item.duration > 0) {
        map[item.courseId] = Math.max(
          0,
          Math.min(
            100,
            Math.round(((item.currentTime || 0) / item.duration) * 100)
          )
        );
      }
    }
    return map;
  }, [progressList]);

  const shelfTitle = freeOnly
    ? "Free courses"
    : category !== "All"
    ? `${category} courses`
    : "Full courses";

  return (
    <main className="min-h-screen overflow-hidden bg-[#020a08] text-white">
      {/* NAVIGATION */}
      <header className="sticky top-0 z-50 border-b border-white/5 bg-[#020a08]/85 backdrop-blur-2xl">
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-8">
          <Link href="/" className="flex items-center" aria-label="TG Courses home">
            <span className="font-display text-[26px] uppercase leading-none tracking-[0.02em] text-orange-500">
              TGCourses
            </span>
          </Link>

          <nav
            aria-label="Primary"
            className="order-3 flex w-full items-center justify-center gap-1 rounded-full border border-white/10 bg-black/50 p-1 backdrop-blur-xl sm:order-none sm:w-auto"
          >
            <Link
              href="/"
              aria-current="page"
              className="flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 text-[13px] font-medium text-white"
            >
              <HomeIcon />
              Home
            </Link>

            <a
              href="#courses"
              onClick={() => {
                setCategory("All");
                setFreeOnly(false);
              }}
              className="flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium text-white/70 transition hover:bg-white/10 hover:text-white"
            >
              <CoursesIcon />
              Courses
            </a>

            <button
              type="button"
              onClick={() => {
                setFreeOnly(true);
                setCategory("All");
                document.getElementById("courses")?.scrollIntoView({
                  behavior: "smooth",
                });
              }}
              className="flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium text-white/70 transition hover:bg-white/10 hover:text-white"
            >
              <DownloadIcon />
              Free
            </button>

            <a
              href="mailto:support@tgcourses.com"
              className="flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium text-white/70 transition hover:bg-white/10 hover:text-white"
            >
              <MailIcon />
              Contact
            </a>
          </nav>

          {user ? (
            <Link
              href="/dashboard"
              aria-label="Open your account dashboard"
              title={user.displayName || user.email || "Account"}
              className="shrink-0 rounded-full ring-2 ring-amber-400/80 ring-offset-2 ring-offset-[#020a08] transition hover:ring-orange-400"
            >
              <UserAvatar
                photoURL={user.photoURL}
                name={user.displayName}
                email={user.email}
                className="h-9 w-9 text-[13px]"
              />
            </Link>
          ) : (
            <Link
              href="/login"
              className="glass-button rounded-full px-5 py-2 text-[13px] font-semibold"
            >
              Log in
            </Link>
          )}
        </div>
      </header>

      <div className="mx-auto max-w-[1500px] space-y-3 px-4 pb-16 pt-4 sm:px-8">
        {/* FEATURED COURSE SLIDER */}
        <HeroBanner
          banners={banners}
          loading={loadingBanners}
          signedIn={!!user}
        />

        {/* CONTINUE WATCHING — directly under the banner */}
        {user && progressList.length > 0 && (
          <ContinueWatching items={progressList} courses={courses} />
        )}

        {/* CREATORS */}
        {loadingCreators ? (
          <div aria-hidden className="space-y-2">
            <div className="h-6 w-28 animate-pulse rounded bg-white/10" />
            <div className="h-[90px] animate-pulse rounded-[20px] border border-emerald-200/10 bg-emerald-900/15" />
          </div>
        ) : creators.length > 0 ? (
          <section>
            <h2 className="mb-2 border-l-4 border-orange-500 pl-3 text-lg font-bold">
              Creators
            </h2>

            <div className="grid grid-cols-3 gap-3 rounded-[20px] border border-emerald-200/30 bg-gradient-to-r from-emerald-900/30 to-emerald-700/10 px-3 py-4 backdrop-blur-xl sm:grid-cols-6">
              {creators.map((creator) => (
                <button
                  key={creator.id ?? creator.name}
                  onClick={() => setSearch(creator.name)}
                  className="glass-button flex flex-col items-center gap-1 rounded-xl p-2"
                >
                  {creator.logo ? (
                    <img
                      src={creator.logo}
                      alt={creator.name}
                      className="h-11 w-11 rounded-full border-2 border-white/30 bg-white/10 object-cover shadow-lg sm:h-12 sm:w-12"
                    />
                  ) : (
                    <span
                      className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-white/30 text-xl font-black text-black shadow-lg sm:h-12 sm:w-12"
                      style={{ backgroundColor: creator.color }}
                    >
                      {creator.initial}
                    </span>
                  )}

                  <span className="text-xs font-medium">
                    {creator.name}
                  </span>
                </button>
              ))}
            </div>
          </section>
        ) : null}

        {/* CATEGORIES */}
        <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            { name: "HSC", icon: "🎓" },
            { name: "SSC", icon: "📄" },
            { name: "Admission", icon: "★" },
          ].map((item) => (
            <button
              key={item.name}
              onClick={() => {
                setCategory(item.name);
                setFreeOnly(false);
              }}
              className={`glass-button flex items-center justify-between rounded-2xl px-5 py-3.5 font-bold ${
                category === item.name
                  ? "shadow-[0_0_18px_#f9731655]"
                  : ""
              }`}
            >
              <span className="flex flex-1 items-center justify-center gap-4">
                <span className="text-2xl">{item.icon}</span>
                {item.name}
              </span>

              <span className="text-2xl">›</span>
            </button>
          ))}
        </section>

        {/* COURSE LIST */}
        <FullCourses
          title={shelfTitle}
          courses={filteredCourses}
          loading={loadingCourses}
          signedIn={!!user}
          freeOnly={freeOnly}
          search={search}
          onSearchChange={setSearch}
          onExitFreeOnly={() => setFreeOnly(false)}
          showClearFilters={category !== "All" || freeOnly}
          onClearFilters={() => {
            setCategory("All");
            setFreeOnly(false);
            setSearch("");
          }}
          progressByCourse={progressByCourse}
        />

        {/* FOOTER */}
        <footer className="border-t border-white/10 py-7 text-center text-xs text-gray-500">
          © 2026 TG Courses. Learn • Grow • Succeed.
        </footer>
      </div>
    </main>
  );
}

const iconProps = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  className: "h-4 w-4",
  "aria-hidden": true,
};

function HomeIcon() {
  return (
    <svg {...iconProps}>
      <path d="M3.5 10.5 12 3.5l8.5 7" />
      <path d="M5.5 9.5V20h13V9.5" />
    </svg>
  );
}

function CoursesIcon() {
  return (
    <svg {...iconProps}>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z" />
      <path d="M4 5.5v15" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg {...iconProps}>
      <path d="M12 4v10" />
      <path d="m8.5 10.5 3.5 3.5 3.5-3.5" />
      <path d="M5 19.5h14" />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg {...iconProps}>
      <rect x="3.5" y="5.5" width="17" height="13" rx="2" />
      <path d="m4 7 8 6 8-6" />
    </svg>
  );
}
