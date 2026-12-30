"use client";

import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useEffect, useMemo, useState } from "react";
import {
  collection,
  getCountFromServer,
  getDocs,
  orderBy,
  query,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import Link from "next/link";
import ContinueWatching from "@/components/continue-watching";
import FullCourses from "@/components/full-courses";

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

type Banner = {
  id?: string;
  title: string;
  highlight: string;
  subtitle: string;
  details: string;
  tag: string;
  course: string;
  image: string;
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
  const [slide, setSlide] = useState(0);
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [freeOnly, setFreeOnly] = useState(false);

  const [courses, setCourses] = useState<Course[]>([]);
  const [loadingCourses, setLoadingCourses] = useState(true);

  const [creators, setCreators] = useState<Creator[]>([]);
  const [loadingCreators, setLoadingCreators] = useState(true);

  const [banners, setBanners] = useState<Banner[]>([]);
  const [loadingBanners, setLoadingBanners] = useState(true);

  // Logged-in user state
  const [user, setUser] = useState<{ uid: string } | null>(null);
  const [progressList, setProgressList] = useState<ProgressItem[]>([]);

  useEffect(() => {
    let cancelled = false;
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u ? { uid: u.uid } : null);
      if (!u) {
        setProgressList([]);
        return;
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
        const list: Banner[] = snap.docs.map((docSnap) => {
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

  const activeSlides = banners;
  const current =
    banners.length > 0 ? banners[slide % banners.length] : null;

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

  function nextSlide() {
    setSlide((old) => (old + 1) % activeSlides.length);
  }

  function previousSlide() {
    setSlide(
      (old) => (old - 1 + activeSlides.length) % activeSlides.length
    );
  }

  return (
    <main className="min-h-screen overflow-hidden bg-[#020a08] text-white">
      {/* NAVIGATION */}
      <header className="sticky top-0 z-50 border-b border-emerald-100/10 bg-[#020a08]/90 backdrop-blur-2xl">
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-3 px-5 py-3 sm:px-8">
          <Link href="/" className="flex items-center gap-3">
            <span className="text-3xl text-orange-400">⬡</span>
            <span className="text-xl font-extrabold tracking-tight">
              TG Courses
            </span>
          </Link>

          <nav className="flex flex-wrap items-center justify-center gap-2">
            <Link
              href="/"
              className="glass-button rounded-full px-4 py-2 text-sm shadow-[0_0_18px_#f9731644]"
            >
              🏠 Home
            </Link>

            <a
              href="#courses"
              onClick={() => {
                setCategory("All");
                setFreeOnly(false);
              }}
              className="glass-button rounded-full px-4 py-2 text-sm"
            >
              📖 Courses
            </a>

            <button
              onClick={() => {
                setFreeOnly(true);
                setCategory("All");
                document.getElementById("courses")?.scrollIntoView({
                  behavior: "smooth",
                });
              }}
              className="glass-button rounded-full px-4 py-2 text-sm"
            >
              🎁 Free
            </button>

            <a
              href="mailto:support@tgcourses.com"
              className="glass-button rounded-full px-4 py-2 text-sm"
            >
              ✉ Contact
            </a>
          </nav>

          {user ? (
            <div className="flex items-center gap-2">
              <Link
                href="/dashboard"
                className="glass-button rounded-full px-4 py-2 text-sm"
              >
                🎓 Dashboard
              </Link>
            </div>
          ) : (
            <Link
              href="/login"
              className="glass-button rounded-full px-5 py-2.5 text-sm"
            >
              ⇥ Log in
            </Link>
          )}
        </div>
      </header>

      <div className="mx-auto max-w-[1500px] space-y-3 px-4 pb-16 pt-4 sm:px-8">
        {/* FEATURED COURSE SLIDER */}
        {loadingBanners ? (
          <div
            aria-hidden
            className="min-h-[270px] animate-pulse rounded-[24px] border border-emerald-300/20 bg-emerald-900/20 sm:min-h-[310px]"
          />
        ) : current ? (
        <section className="relative min-h-[270px] overflow-hidden rounded-[24px] border border-emerald-300/40 bg-gradient-to-r from-[#06452c] via-[#06351f] to-[#075d32] shadow-[0_0_25px_#10b98122] sm:min-h-[310px]">
          <div
            className="absolute inset-0 bg-cover bg-center opacity-35 transition-all duration-500"
            style={{
              backgroundImage: `url("${current.image}")`,
            }}
          />

          <div className="absolute inset-0 bg-gradient-to-r from-[#00351e]/95 via-[#00351e]/85 to-transparent" />

          <div className="relative z-10 flex min-h-[270px] items-center px-7 py-8 sm:min-h-[310px] sm:px-20">
            <div className="max-w-3xl">
              <span className="inline-block rounded-full border border-red-300/30 bg-red-700/80 px-4 py-1 text-xs font-bold tracking-wide backdrop-blur-xl">
                {current.tag}
              </span>

              <h1 className="mt-4 text-3xl font-black leading-tight sm:text-5xl lg:text-6xl">
                {current.title}{" "}
                <span className="text-orange-400">
                  {current.highlight}
                </span>
              </h1>

              <p className="mt-3 text-sm font-medium text-white sm:text-base">
                {current.subtitle}
              </p>

              <p className="mt-2 text-xs text-emerald-100 sm:text-sm">
                {current.details} • ⭐ Top Rated
              </p>

              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href={
                    user
                      ? `/courses/${current.course}`
                      : `/login?course=${current.course}`
                  }
                  className="glass-button-orange rounded-full px-5 py-3 text-sm font-bold"
                >
                  ▶ Open Course ›
                </Link>

                <Link
                  href={user ? "/dashboard" : "/login"}
                  className="glass-button rounded-full px-5 py-3 text-sm font-semibold"
                >
                  ♡ Save to Dashboard
                </Link>
              </div>
            </div>
          </div>

          {/* SLIDER ARROWS */}
          <button
            onClick={previousSlide}
            aria-label="Previous featured course"
            className="glass-button absolute left-3 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-2xl"
          >
            ‹
          </button>

          <button
            onClick={nextSlide}
            aria-label="Next featured course"
            className="glass-button absolute right-3 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-2xl"
          >
            ›
          </button>

          <div className="absolute bottom-3 left-0 right-0 z-20 flex justify-center gap-2">
            {activeSlides.map((item, index) => (
              <button
                key={item.id ?? item.title}
                onClick={() => setSlide(index)}
                aria-label={`Show slide ${index + 1}`}
                className={`h-3 w-3 rounded-full transition ${
                  slide === index
                    ? "scale-110 bg-orange-500 shadow-[0_0_10px_#f97316]"
                    : "bg-white/50"
                }`}
              />
            ))}
          </div>
        </section>
        ) : null}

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
