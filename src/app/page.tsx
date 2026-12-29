"use client";

import { useEffect, useState } from "react";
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

const fallbackCourses: Course[] = [
  {
    id: "engineering-mathematics",
    title: "Engineering Mathematics",
    creator: "Redwan's",
    initial: "R",
    duration: "12h 30m",
    category: "HSC",
    subject: "Mathematics",
    access: "paid",
    image: "https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=700",
  },
  {
    id: "physics",
    title: "Physics",
    creator: "ACS",
    initial: "A",
    duration: "10h 45m",
    category: "HSC",
    subject: "Physics",
    access: "free",
    image: "https://images.unsplash.com/photo-1636466497217-26a8cbeaf0aa?w=700",
  },
  {
    id: "chemistry",
    title: "Chemistry",
    creator: "Udvash",
    initial: "U",
    duration: "11h 20m",
    category: "HSC",
    subject: "Chemistry",
    access: "approval",
    image: "https://images.unsplash.com/photo-1532094349884-543bc11b234d?w=700",
  },
  {
    id: "biology",
    title: "Biology",
    creator: "Rifat",
    initial: "R",
    duration: "9h 50m",
    category: "HSC",
    subject: "Biology",
    access: "paid",
    image: "https://images.unsplash.com/photo-1530026405186-ed1f139313f8?w=700",
  },
];

const fallbackCreators: Creator[] = [
  { name: "ACS", initial: "A", color: "#e5f0ff" },
  { name: "Udvash", initial: "U", color: "#f5c65b" },
  { name: "Redwan's", initial: "R", color: "#dbeafe" },
  { name: "Rifat", initial: "R", color: "#10a878" },
  { name: "MTM", initial: "M", color: "#e9a900" },
  { name: "Chinmoy's", initial: "C", color: "#dc263e" },
];

const slides = [
  {
    title: "Engineering Physics",
    highlight: "Batch",
    subtitle: "Chinmoy's Physics Solutions",
    details: "Multi-Platform Special • 10 chapters • 29h 3m",
    tag: "HSC '26 • ENGINEERING",
    course: "physics",
    image: "https://images.unsplash.com/photo-1581092921461-eab62e97a780?w=1200",
  },
  {
    title: "Advanced",
    highlight: "Mathematics",
    subtitle: "Redwan's Mathematics",
    details: "Complete Course • 12 chapters • 12h 30m",
    tag: "HSC '26 • MATHEMATICS",
    course: "engineering-mathematics",
    image: "https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=1200",
  },
  {
    title: "Complete",
    highlight: "Chemistry",
    subtitle: "Udvash Academic Program",
    details: "Concept Classes • Practice • Revision",
    tag: "HSC '26 • SCIENCE",
    course: "chemistry",
    image: "https://images.unsplash.com/photo-1532094349884-543bc11b234d?w=1200",
  },
  {
    title: "Biology",
    highlight: "Masterclass",
    subtitle: "Rifat's Biology Solutions",
    details: "Complete Course • Notes • Practice",
    tag: "HSC '26 • BIOLOGY",
    course: "biology",
    image: "https://images.unsplash.com/photo-1530026405186-ed1f139313f8?w=1200",
  },
  {
    title: "Science",
    highlight: "Excellence",
    subtitle: "TG Courses Special Batch",
    details: "Structured Learning • Expert Creators",
    tag: "HSC '26 • SPECIAL",
    course: "physics",
    image: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=1200",
  },
];

export default function Home() {
  const [slide, setSlide] = useState(0);
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [freeOnly, setFreeOnly] = useState(false);

  const [courses, setCourses] = useState<Course[]>(fallbackCourses);
  const [loadingCourses, setLoadingCourses] = useState(true);

  const [creators, setCreators] = useState<Creator[]>(fallbackCreators);

  useEffect(() => {
    async function loadCourses() {
      try {
        const snap = await getDocs(collection(db, "courses"));
        const list: Course[] = snap.docs.map((docSnap) => {
          const data = docSnap.data() as Omit<Course, "id">;
          return { id: docSnap.id, ...data };
        });
        if (list.length > 0) setCourses(list);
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
        if (list.length > 0) setCreators(list);
      } catch (err) {
        console.error("Failed to load creators from Firestore:", err);
      }
    }

    loadCourses();
    loadCreators();
  }, []);

  const current = slides[slide];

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
    setSlide((old) => (old + 1) % slides.length);
  }

  function previousSlide() {
    setSlide((old) => (old - 1 + slides.length) % slides.length);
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

          <Link
            href="/login"
            className="glass-button rounded-full px-5 py-2.5 text-sm"
          >
            ⇥ Log in
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-[1500px] space-y-3 px-4 pb-16 pt-4 sm:px-8">
        {/* FEATURED COURSE SLIDER */}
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
                  href={`/login?course=${current.course}`}
                  className="glass-button-orange rounded-full px-5 py-3 text-sm font-bold"
                >
                  ▶ Open Course ›
                </Link>

                <Link
                  href="/login"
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
            {slides.map((item, index) => (
              <button
                key={item.title}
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

        {/* CREATORS */}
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

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {filteredCourses.map((course) => {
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
                        href={`/login?course=${course.id}`}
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

          {loadingCourses && (
            <div className="rounded-2xl border border-white/10 bg-white/5 py-6 text-center text-xs text-gray-400">
              Loading courses...
            </div>
          )}

          {!loadingCourses && filteredCourses.length === 0 && (
            <div className="rounded-2xl border border-white/10 bg-white/5 py-12 text-center text-gray-400 backdrop-blur-xl">
              No courses found.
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