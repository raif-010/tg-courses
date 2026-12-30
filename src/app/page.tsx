"use client";

import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useEffect, useMemo, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";
import Link from "next/link";

type Course = {
  id: string;
  title: string;
  creator: string;
  initial: string;
  duration: string;
  category: string;
  subject: string;
  access: "free" | "paid" | "approval";
  image: string;
};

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
  currentTime?: number;
  duration?: number;
  updatedAt?: any;
};

type LoadStatus = "loading" | "ready" | "error";

function formatTime(sec?: number) {
  const s0 = Math.max(0, Math.floor(sec || 0));
  const s = s0 % 60;
  const m = Math.floor((s0 / 60) % 60);
  const h = Math.floor(s0 / 3600);
  if (h > 0) {
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  return `${m}:${String(s).padStart(2, "0")}`;
}

export default function Home() {
  const [slide, setSlide] = useState(0);
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [freeOnly, setFreeOnly] = useState(false);

  const [courses, setCourses] = useState<Course[]>([]);
  const [coursesStatus, setCoursesStatus] = useState<LoadStatus>("loading");

  const [creators, setCreators] = useState<Creator[]>([]);
  const [creatorsStatus, setCreatorsStatus] =
    useState<LoadStatus>("loading");

  const [banners, setBanners] = useState<Banner[]>([]);
  const [bannersStatus, setBannersStatus] = useState<LoadStatus>("loading");

  // Logged-in user state
  const [user, setUser] = useState<{ uid: string } | null>(null);
  const [progressList, setProgressList] = useState<ProgressItem[]>([]);

  useEffect(() => {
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
        setProgressList(list);
      } catch (err) {
        console.error("Failed to load continue watching:", err);
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    async function loadCourses() {
      try {
        const snap = await getDocs(collection(db, "courses"));
        const list: Course[] = snap.docs.map((docSnap) => {
          const data = docSnap.data() as Omit<Course, "id">;
          return { id: docSnap.id, ...data };
        });
        setCourses(list);
        setCoursesStatus("ready");
      } catch (err) {
        console.error("Failed to load courses from Firestore:", err);
        setCoursesStatus("error");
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
        setCreatorsStatus("ready");
      } catch (err) {
        console.error("Failed to load creators from Firestore:", err);
        setCreatorsStatus("error");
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
        setBannersStatus("ready");
      } catch (err) {
        console.error("Failed to load banners from Firestore:", err);
        setBannersStatus("error");
      }
    }

    loadCourses();
    loadCreators();
    loadBanners();
  }, []);

  // The banners and creators collections may be restricted to signed-in admins.
  // Courses are always public, so build the featured slider and creator row
  // from them when those reads are denied for logged-out visitors.
  const featuredBanners = useMemo<Banner[]>(() => {
    if (banners.length > 0) return banners;
    if (bannersStatus !== "error") return [];
    return courses.slice(0, 5).map((course) => ({
      id: course.id,
      title: course.title,
      highlight: "",
      subtitle: course.creator,
      details: [course.subject, course.duration].filter(Boolean).join(" • "),
      tag: [course.category, course.access.toUpperCase()]
        .filter(Boolean)
        .join(" • "),
      course: course.id,
      image: course.image,
    }));
  }, [banners, bannersStatus, courses]);

  const featuredStatus: LoadStatus =
    bannersStatus === "loading" ||
    (bannersStatus === "error" && coursesStatus === "loading")
      ? "loading"
      : bannersStatus === "error" && featuredBanners.length === 0
        ? "error"
        : "ready";

  const displayedCreators = useMemo<Creator[]>(() => {
    if (creators.length > 0) return creators;
    if (creatorsStatus !== "error") return [];
    const byName = new Map<string, Creator>();
    for (const course of courses) {
      const name = course.creator.trim();
      if (!name) continue;
      const key = name.toLowerCase();
      if (byName.has(key)) continue;
      byName.set(key, {
        id: key,
        name,
        initial: (course.initial || name.charAt(0)).toUpperCase(),
        color: "#10a878",
      });
    }
    return Array.from(byName.values());
  }, [creators, creatorsStatus, courses]);

  const creatorsViewStatus: LoadStatus =
    creatorsStatus === "loading" ||
    (creatorsStatus === "error" && coursesStatus === "loading")
      ? "loading"
      : creatorsStatus === "error" && displayedCreators.length === 0
        ? "error"
        : "ready";

  const currentIndex =
    featuredBanners.length > 0 ? slide % featuredBanners.length : 0;
  const current = featuredBanners[currentIndex] ?? null;

  const filteredCourses = courses.filter((course) => {
    const matchesCategory =
      category === "All" || course.category === category;

    const matchesSearch =
      course.title.toLowerCase().includes(search.toLowerCase()) ||
      course.creator.toLowerCase().includes(search.toLowerCase());

    const matchesFree = !freeOnly || course.access === "free";

    return matchesCategory && matchesSearch && matchesFree;
  });

  function nextSlide() {
    if (featuredBanners.length === 0) return;
    setSlide((old) => (old + 1) % featuredBanners.length);
  }

  function previousSlide() {
    if (featuredBanners.length === 0) return;
    setSlide((old) => (old - 1 + featuredBanners.length) % featuredBanners.length);
  }

  function getCreatorLogo(creatorName: string) {
    const found = creators.find(
      (c) => c.name.toLowerCase() === creatorName.toLowerCase()
    );
    return found?.logo || "";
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
        {featuredStatus === "loading" ? (
          <section
            aria-busy="true"
            className="relative min-h-[270px] overflow-hidden rounded-[24px] border border-emerald-300/40 bg-gradient-to-r from-[#06452c] via-[#06351f] to-[#075d32] shadow-[0_0_25px_#10b98122] sm:min-h-[310px]"
          >
            <div className="relative z-10 flex min-h-[270px] animate-pulse items-center px-7 py-8 sm:min-h-[310px] sm:px-20">
              <div className="w-full max-w-3xl space-y-4">
                <div className="h-6 w-40 rounded-full bg-white/10" />
                <div className="h-10 w-3/4 rounded-xl bg-white/10 sm:h-14" />
                <div className="h-4 w-1/2 rounded bg-white/10" />
                <div className="h-3 w-2/3 rounded bg-white/10" />
                <div className="flex flex-wrap gap-3 pt-2">
                  <div className="h-11 w-36 rounded-full bg-white/10" />
                  <div className="h-11 w-44 rounded-full bg-white/10" />
                </div>
              </div>
            </div>
            <span className="sr-only" role="status">
              Loading featured courses…
            </span>
          </section>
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
              {featuredBanners.map((item, index) => (
                <button
                  key={item.id ?? item.title}
                  onClick={() => setSlide(index)}
                  aria-label={`Show slide ${index + 1}`}
                  aria-current={currentIndex === index ? "true" : undefined}
                  className={`h-3 w-3 rounded-full transition ${
                    currentIndex === index
                      ? "scale-110 bg-orange-500 shadow-[0_0_10px_#f97316]"
                      : "bg-white/50"
                  }`}
                />
              ))}
            </div>
          </section>
        ) : (
          <section className="relative flex min-h-[270px] items-center justify-center overflow-hidden rounded-[24px] border border-emerald-300/40 bg-gradient-to-r from-[#06452c] via-[#06351f] to-[#075d32] px-7 py-8 text-center shadow-[0_0_25px_#10b98122] sm:min-h-[310px]">
            <p className="text-sm text-emerald-100">
              {featuredStatus === "error"
                ? "Couldn't load featured courses. Please refresh to try again."
                : "No featured courses yet. Check back soon."}
            </p>
          </section>
        )}

        {/* CONTINUE WATCHING — directly under the banner */}
        {user && progressList.length > 0 && (
          <section>
            <h2 className="mb-2 border-l-4 border-orange-500 pl-3 text-lg font-bold">
              Continue Watching
            </h2>

            <div className="flex gap-4 overflow-x-auto pb-2">
              {progressList.map((p) => {
                const pct =
                  p.duration && p.duration > 0
                    ? Math.min(
                        100,
                        Math.round(((p.currentTime || 0) / p.duration) * 100)
                      )
                    : 0;
                return (
                  <Link
                    key={p.courseId}
                    href={`/courses/${p.courseId}`}
                    className="group relative w-72 shrink-0 overflow-hidden rounded-[18px] border border-white/15 bg-gradient-to-b from-emerald-900/30 to-black/70 shadow-lg backdrop-blur-xl transition hover:-translate-y-0.5 hover:border-orange-400/70"
                  >
                    <div
                      className="relative h-36 bg-cover bg-center"
                      style={{
                        backgroundImage: `url("${
                          p.courseImage ||
                          "https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=700"
                        }")`,
                      }}
                    >
                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />

                      <span className="absolute left-2 top-2 flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-black/60 text-sm text-white backdrop-blur-md transition group-hover:scale-110">
                        ▶
                      </span>

                      <span className="absolute bottom-2 right-2 rounded bg-black/75 px-1.5 py-0.5 font-mono text-[10px] text-white">
                        {formatTime(p.currentTime)}
                      </span>
                    </div>

                    <div className="h-1 w-full bg-white/10">
                      <div
                        className="h-full bg-orange-500 shadow-[0_0_8px_#f97316]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="p-3">
                      <p className="truncate text-sm font-bold">
                        {p.courseTitle}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-orange-300">
                        ▶ {p.lessonTitle || "Resume lesson"}
                      </p>
                      <p className="mt-0.5 text-[10px] text-gray-400">
                        Continue watching • {pct}% done
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* CREATORS */}
        <section>
          <h2 className="mb-2 border-l-4 border-orange-500 pl-3 text-lg font-bold">
            Creators
          </h2>

          {creatorsViewStatus === "loading" ? (
            <div
              aria-busy="true"
              className="relative grid grid-cols-3 gap-3 rounded-[20px] border border-emerald-200/30 bg-gradient-to-r from-emerald-900/30 to-emerald-700/10 px-3 py-4 backdrop-blur-xl sm:grid-cols-6"
            >
              {Array.from({ length: 6 }).map((_, index) => (
                <div
                  key={index}
                  aria-hidden="true"
                  className="flex animate-pulse flex-col items-center gap-1 p-2"
                >
                  <div className="h-11 w-11 rounded-full bg-white/10 sm:h-12 sm:w-12" />
                  <div className="h-3 w-14 rounded bg-white/10" />
                </div>
              ))}
              <span className="sr-only" role="status">
                Loading creators…
              </span>
            </div>
          ) : displayedCreators.length > 0 ? (
            <div className="grid grid-cols-3 gap-3 rounded-[20px] border border-emerald-200/30 bg-gradient-to-r from-emerald-900/30 to-emerald-700/10 px-3 py-4 backdrop-blur-xl sm:grid-cols-6">
              {displayedCreators.map((creator) => (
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
          ) : (
            <div className="rounded-[20px] border border-emerald-200/30 bg-gradient-to-r from-emerald-900/30 to-emerald-700/10 px-3 py-6 text-center text-xs text-gray-400 backdrop-blur-xl">
              {creatorsViewStatus === "error"
                ? "Couldn't load creators. Please refresh to try again."
                : "No creators added yet."}
            </div>
          )}
        </section>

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
        <section id="courses" className="scroll-mt-24">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold">
                {freeOnly ? "Free Courses" : "Explore Courses"}
              </h2>

              <p className="mt-1 text-xs text-gray-400">
                Find your next learning experience.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => {
                  setCategory("All");
                  setFreeOnly(false);
                }}
                className="glass-button rounded-full px-3 py-2 text-xs"
              >
                All Courses
              </button>

              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search courses..."
                className="rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs text-white shadow-inner backdrop-blur-xl outline-none transition placeholder:text-gray-400 focus:border-orange-400 focus:shadow-[0_0_12px_#f9731644] sm:w-52"
              />
            </div>
          </div>

          <div
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
            aria-busy={coursesStatus === "loading"}
          >
            {coursesStatus === "loading"
              ? Array.from({ length: 4 }).map((_, index) => (
                  <div
                    key={index}
                    aria-hidden="true"
                    className="animate-pulse overflow-hidden rounded-[19px] border border-white/10 bg-gradient-to-b from-emerald-900/20 to-black/50 shadow-lg"
                  >
                    <div className="h-40 bg-white/10" />
                    <div className="space-y-3 p-3">
                      <div className="h-4 w-2/3 rounded bg-white/10" />
                      <div className="flex items-center gap-2">
                        <div className="h-7 w-7 shrink-0 rounded-full bg-white/10" />
                        <div className="space-y-1.5">
                          <div className="h-3 w-24 rounded bg-white/10" />
                          <div className="h-2.5 w-16 rounded bg-white/10" />
                        </div>
                      </div>
                      <div className="h-3 w-20 rounded bg-white/10" />
                    </div>
                  </div>
                ))
              : filteredCourses.map((course) => {
              const creatorLogo = getCreatorLogo(course.creator);

              return (
                <article
                  key={course.id}
                  className="group overflow-hidden rounded-[19px] border border-white/20 bg-gradient-to-b from-emerald-900/30 to-black/70 shadow-lg backdrop-blur-xl transition duration-300 hover:-translate-y-1 hover:border-orange-400/70 hover:shadow-[0_0_20px_#f9731622]"
                >
                  <div
                    className="relative h-40 bg-cover bg-center"
                    style={{
                      backgroundImage: `url("${course.image}")`,
                    }}
                  >
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />

                    <span className="absolute right-2 top-2 rounded-full border border-emerald-300/40 bg-emerald-600/80 px-3 py-1 text-[10px] font-bold backdrop-blur-lg">
                      HSC &apos;26
                    </span>

                    <span className="absolute bottom-2 left-3 rounded-full border border-white/20 bg-black/40 px-2 py-1 text-[10px] backdrop-blur-xl">
                      {course.subject}
                    </span>
                  </div>

                  <div className="p-3">
                    <h3 className="truncate text-sm font-bold">
                      {course.title}
                    </h3>

                    <div className="mt-2 flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        {creatorLogo ? (
                          <img
                            src={creatorLogo}
                            alt={course.creator}
                            className="h-7 w-7 shrink-0 rounded-full border border-white/20 bg-white/10 object-cover"
                          />
                        ) : (
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/20 bg-emerald-600 text-xs font-bold">
                            {course.initial}
                          </span>
                        )}

                        <div className="min-w-0">
                          <p className="truncate text-[11px] font-medium">
                            {course.creator}
                          </p>

                          <p className="text-[10px] text-gray-400">
                            {course.duration}
                          </p>
                        </div>
                      </div>

                      <Link
                        href={
                          user
                            ? `/courses/${course.id}`
                            : `/login?course=${course.id}`
                        }
                        className="glass-button-orange shrink-0 rounded-full px-3 py-2 text-[10px] font-bold"
                      >
                        View Course ›
                      </Link>
                    </div>

                    <div className="mt-3 border-t border-white/10 pt-2 text-[10px]">
                      {course.access === "free" && (
                        <span className="text-emerald-400">
                          ● Free access
                        </span>
                      )}

                      {course.access === "approval" && (
                        <span className="text-yellow-400">
                          ● Approval required
                        </span>
                      )}

                      {course.access === "paid" && (
                        <span className="text-orange-400">
                          ● Paid course
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {coursesStatus === "loading" && (
            <span className="sr-only" role="status">
              Loading courses…
            </span>
          )}

          {coursesStatus === "error" && (
            <div className="rounded-2xl border border-white/10 bg-white/5 py-12 text-center text-gray-400 backdrop-blur-xl">
              Couldn&apos;t load courses. Please refresh to try again.
            </div>
          )}

          {coursesStatus === "ready" && filteredCourses.length === 0 && (
            <div className="rounded-2xl border border-white/10 bg-white/5 py-12 text-center text-gray-400 backdrop-blur-xl">
              {courses.length === 0
                ? "No courses available yet."
                : "No courses found."}
            </div>
          )}
        </section>

        {/* FOOTER */}
        <footer className="border-t border-white/10 py-7 text-center text-xs text-gray-500">
          © 2026 TG Courses. Learn • Grow • Succeed.
        </footer>
      </div>
    </main>
  );
}
