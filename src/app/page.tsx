"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import {
  collection,
  onSnapshot,
  query,
  type Unsubscribe,
} from "firebase/firestore";
import { FileQuestion, Search } from "lucide-react";
import { auth, db } from "@/lib/firebase";
import type { Banner, Course, Creator, ProgressItem } from "@/lib/types";
import {
  fallbackBanners,
  fallbackCourses,
  fallbackCreators,
} from "@/lib/fallbacks";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import HeroCarousel from "@/components/home/HeroCarousel";
import CreatorsRail from "@/components/home/CreatorsRail";
import ContinueWatching from "@/components/home/ContinueWatching";
import CategoryRail from "@/components/home/CategoryRail";
import CourseCard from "@/components/courses/CourseCard";

export default function HomePage() {
  const [user, setUser] = useState<{ uid: string } | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [creators, setCreators] = useState<Creator[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [progress, setProgress] = useState<ProgressItem[]>([]);

  const [coursesLoading, setCoursesLoading] = useState(true);
  const [creatorsLoading, setCreatorsLoading] = useState(true);
  const [bannersLoading, setBannersLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [freeOnly, setFreeOnly] = useState(false);

  const progressUnsubRef = useRef<Unsubscribe | null>(null);
  const coursesRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const unsubCourses = onSnapshot(
      collection(db, "courses"),
      (snapshot) => {
        const list = snapshot.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<Course, "id">) }))
          .filter((c) => c.category !== "Free");
        setCourses(list.length > 0 ? list : fallbackCourses);
        setCoursesLoading(false);
      },
      (error) => {
        console.error("[v0] courses listener failed:", error);
        setCourses(fallbackCourses);
        setCoursesLoading(false);
      }
    );

    const unsubCreators = onSnapshot(
      collection(db, "creators"),
      (snapshot) => {
        const list = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Creator, "id">),
        }));
        setCreators(list.length > 0 ? list : fallbackCreators);
        setCreatorsLoading(false);
      },
      (error) => {
        console.error("[v0] creators listener failed:", error);
        setCreators(fallbackCreators);
        setCreatorsLoading(false);
      }
    );

    const unsubBanners = onSnapshot(
      collection(db, "banners"),
      (snapshot) => {
        const list = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Banner, "id">),
        }));
        setBanners(list.length > 0 ? list : fallbackBanners);
        setBannersLoading(false);
      },
      (error) => {
        console.error("[v0] banners listener failed:", error);
        setBanners(fallbackBanners);
        setBannersLoading(false);
      }
    );

    return () => {
      unsubCourses();
      unsubCreators();
      unsubBanners();
    };
  }, []);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (u) => {
      setUser(u ? { uid: u.uid } : null);
      setProgress([]);

      progressUnsubRef.current?.();
      progressUnsubRef.current = null;

      if (!u) return;

      const progressQuery = query(collection(db, "users", u.uid, "progress"));
      progressUnsubRef.current = onSnapshot(
        progressQuery,
        (snapshot) => {
          const items = snapshot.docs.map((d) => {
            const data = d.data() as Omit<ProgressItem, "id">;
            return {
              ...data,
              id: d.id,
              courseId: data.courseId ?? d.id,
            } as ProgressItem;
          });

          items.sort(
            (a, b) =>
              (b.updatedAt?.toMillis?.() ?? 0) -
              (a.updatedAt?.toMillis?.() ?? 0)
          );

          setProgress(items);
        },
        (error) => console.error("[v0] progress listener failed:", error)
      );
    });

    return () => {
      unsubAuth();
      progressUnsubRef.current?.();
    };
  }, []);

  const scrollToCourses = useCallback(() => {
    coursesRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const showAllCourses = useCallback(() => {
    setCategory("All");
    setFreeOnly(false);
    setSearch("");
    scrollToCourses();
  }, [scrollToCourses]);

  const showFreeCourses = useCallback(() => {
    setCategory("All");
    setFreeOnly(true);
    setSearch("");
    scrollToCourses();
  }, [scrollToCourses]);

  const activeCreator = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return null;
    return creators.find((c) => c.name.toLowerCase() === term)?.name ?? null;
  }, [creators, search]);

  const handleCreatorSelect = (name: string) => {
    setSearch((current) =>
      current.trim().toLowerCase() === name.toLowerCase() ? "" : name
    );
    setCategory("All");
    setFreeOnly(false);
    scrollToCourses();
  };

  const countByCategory = useMemo(() => {
    return courses.reduce<Record<string, number>>((acc, course) => {
      acc[course.category] = (acc[course.category] ?? 0) + 1;
      return acc;
    }, {});
  }, [courses]);

  const filteredCourses = useMemo(() => {
    const term = search.trim().toLowerCase();
    return courses.filter((course) => {
      const matchesCategory =
        category === "All" || course.category === category;
      const matchesFree = !freeOnly || course.access === "free";
      const haystack =
        `${course.title ?? ""} ${course.creator ?? ""} ${course.subject ?? ""}`.toLowerCase();
      const matchesSearch = !term || haystack.includes(term);
      return matchesCategory && matchesFree && matchesSearch;
    });
  }, [courses, category, freeOnly, search]);

  const clearFilters = () => {
    setSearch("");
    setCategory("All");
    setFreeOnly(false);
  };

  return (
    <>
      <SiteHeader
        onShowCourses={showAllCourses}
        onShowFree={showFreeCourses}
      />

      <main className="flex-1 pb-4">
        <HeroCarousel
          banners={banners}
          loading={bannersLoading}
          onExplore={scrollToCourses}
        />

        {user && <ContinueWatching items={progress} />}

        <CreatorsRail
          creators={creators}
          loading={creatorsLoading}
          activeCreator={activeCreator}
          onSelect={handleCreatorSelect}
        />

        <section
          id="courses"
          ref={coursesRef}
          className="mx-auto max-w-6xl scroll-mt-24 px-4 pt-12 sm:px-6"
        >
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-display text-xs font-semibold uppercase tracking-[0.22em] text-primary">
                Course library
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Find your next course
              </h2>
            </div>
            {!coursesLoading && (
              <p className="text-sm text-muted" aria-live="polite">
                Showing{" "}
                <span className="font-semibold text-foreground">
                  {filteredCourses.length}
                </span>{" "}
                of {courses.length} courses
              </p>
            )}
          </div>

          <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <CategoryRail
              countByCategory={countByCategory}
              total={courses.length}
              category={category}
              freeOnly={freeOnly}
              onSelectCategory={(value) => {
                setCategory(value);
                setFreeOnly(false);
              }}
              onToggleFree={() => setFreeOnly((value) => !value)}
            />

            <div className="relative w-full lg:max-w-xs">
              <Search
                className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <label htmlFor="course-search" className="sr-only">
                Search courses
              </label>
              <input
                id="course-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search courses or creators"
                autoComplete="off"
                className="glass-input pl-11"
              />
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 min-[430px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {coursesLoading ? (
              Array.from({ length: 8 }).map((_, i) => (
                <div
                  key={i}
                  className="glass overflow-hidden rounded-3xl"
                  aria-hidden="true"
                >
                  <div className="aspect-[4/5] animate-pulse bg-foreground/[0.05]" />
                  <div className="space-y-2 px-4 py-3.5">
                    <div className="h-4 w-2/3 animate-pulse rounded-full bg-foreground/10" />
                    <div className="h-3 w-1/3 animate-pulse rounded-full bg-foreground/[0.07]" />
                  </div>
                </div>
              ))
            ) : filteredCourses.length === 0 ? (
              <div className="glass-panel col-span-full flex flex-col items-center gap-3 px-6 py-14 text-center">
                <span className="glass-icon-btn h-12 w-12" aria-hidden="true">
                  <FileQuestion className="h-5 w-5 text-primary" />
                </span>
                <h3 className="font-display text-lg font-semibold text-foreground">
                  No courses match your filters
                </h3>
                <p className="max-w-sm text-sm leading-relaxed text-muted">
                  Try a different search term or browse the full course library.
                </p>
                <button
                  type="button"
                  className="glass-btn mt-2"
                  onClick={clearFilters}
                >
                  Clear filters
                </button>
              </div>
            ) : (
              filteredCourses.map((course, index) => (
                <CourseCard
                  key={course.id}
                  course={course}
                  index={index}
                />
              ))
            )}
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
