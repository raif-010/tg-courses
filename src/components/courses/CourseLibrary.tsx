"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { collection, onSnapshot } from "firebase/firestore";
import { ChevronLeft, ChevronRight, FileQuestion, Search } from "lucide-react";
import { db } from "@/lib/firebase";
import type { Course } from "@/lib/types";
import { fallbackCourses } from "@/lib/fallbacks";
import { cn } from "@/lib/utils";
import CategoryRail from "@/components/courses/CategoryRail";
import CourseCard from "@/components/courses/CourseCard";

type CourseLibraryProps = {
  mode: "all" | "free";
  initialSearch?: string;
};

const PAGE_SIZE = 12;
const SKELETON_COUNT = PAGE_SIZE;
const GRID_CLASS = "grid grid-cols-2 gap-4 md:grid-cols-4";

function isFreeCourse(course: Course) {
  return course.access === "free" || course.category === "Free";
}

function CourseLibrarySkeleton() {
  return (
    <div className={GRID_CLASS}>
      {Array.from({ length: SKELETON_COUNT }).map((_, i) => (
        <div
          key={i}
          className="glass overflow-hidden rounded-3xl"
          aria-hidden="true"
        >
          <div className="aspect-[4/5] animate-pulse bg-foreground/[0.05]" />
          <div className="flex flex-col gap-2 px-4 py-3.5">
            <div className="h-4 w-2/3 animate-pulse rounded-full bg-foreground/10" />
            <div className="h-3 w-1/3 animate-pulse rounded-full bg-foreground/[0.07]" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function CourseLibrary({
  mode,
  initialSearch = "",
}: CourseLibraryProps) {
  const [search, setSearch] = useState(initialSearch);
  const [category, setCategory] = useState("All");
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, "courses"),
      (snapshot) => {
        const list = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Course, "id">),
        }));
        setCourses(list.length > 0 ? list : fallbackCourses);
        setLoading(false);
      },
      (error) => {
        console.error("[v0] courses listener failed:", error);
        setCourses(fallbackCourses);
        setLoading(false);
      }
    );
    return unsub;
  }, []);

  const scopedCourses = useMemo(
    () => (mode === "free" ? courses.filter(isFreeCourse) : courses),
    [courses, mode]
  );

  const countByCategory = useMemo(
    () =>
      scopedCourses.reduce<Record<string, number>>((acc, course) => {
        acc[course.category] = (acc[course.category] ?? 0) + 1;
        return acc;
      }, {}),
    [scopedCourses]
  );

  const filteredCourses = useMemo(() => {
    const term = search.trim().toLowerCase();
    return scopedCourses.filter((course) => {
      const matchesCategory =
        category === "All" || course.category === category;
      const haystack =
        `${course.title ?? ""} ${course.creator ?? ""} ${course.subject ?? ""}`.toLowerCase();
      const matchesSearch = !term || haystack.includes(term);
      return matchesCategory && matchesSearch;
    });
  }, [scopedCourses, category, search]);

  const totalPages = Math.max(1, Math.ceil(filteredCourses.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageStart = (currentPage - 1) * PAGE_SIZE;
  const paginatedCourses = filteredCourses.slice(
    pageStart,
    pageStart + PAGE_SIZE
  );
  const rangeStart = filteredCourses.length === 0 ? 0 : pageStart + 1;
  const rangeEnd = Math.min(pageStart + PAGE_SIZE, filteredCourses.length);

  const selectCategory = (value: string) => {
    setCategory(value);
    setPage(1);
  };

  const changeSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const clearFilters = () => {
    setSearch("");
    setCategory("All");
    setPage(1);
  };

  const goToPage = (next: number) => {
    const target = Math.min(Math.max(1, next), totalPages);
    if (target === currentPage) return;
    setPage(target);
    listRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const isFreeMode = mode === "free";
  const isFiltered = category !== "All" || search.trim() !== "";

  return (
    <div>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <CategoryRail
          countByCategory={countByCategory}
          total={scopedCourses.length}
          category={category}
          onSelectCategory={selectCategory}
          showFreeLink={!isFreeMode}
        />

        <div className="relative w-full lg:max-w-xs">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <label htmlFor={`course-search-${mode}`} className="sr-only">
            Search courses
          </label>
          <input
            id={`course-search-${mode}`}
            type="search"
            value={search}
            onChange={(event) => changeSearch(event.target.value)}
            placeholder="Search courses or creators"
            autoComplete="off"
            className="glass-input pl-11"
          />
        </div>
      </div>

      <p className="mt-4 text-sm text-muted" aria-live="polite">
        {loading ? (
          "Loading courses…"
        ) : (
          <>
            Showing{" "}
            <span className="font-semibold text-foreground">
              {rangeStart}–{rangeEnd}
            </span>{" "}
            of {filteredCourses.length}{" "}
            {isFiltered ? "matching " : ""}
            {isFreeMode ? "free courses" : "courses"}
          </>
        )}
      </p>

      <div ref={listRef} className="mt-5 scroll-mt-24">
        {loading ? (
          <CourseLibrarySkeleton />
        ) : filteredCourses.length === 0 ? (
          <div className="glass-panel flex flex-col items-center gap-3 px-6 py-14 text-center">
            <span className="glass-icon-btn h-12 w-12" aria-hidden="true">
              <FileQuestion className="h-5 w-5 text-primary" />
            </span>
            <h2 className="font-display text-lg font-semibold text-foreground">
              {isFiltered
                ? "No courses match your filters"
                : isFreeMode
                  ? "No free courses yet"
                  : "No courses published yet"}
            </h2>
            <p className="max-w-sm text-sm leading-relaxed text-muted">
              {isFiltered
                ? "Try a different search term or browse the full course library."
                : isFreeMode
                  ? "Our creators have not published free courses yet. Check back soon or browse the full library."
                  : "New courses will appear here as soon as creators publish them."}
            </p>
            {isFiltered ? (
              <button
                type="button"
                className="glass-btn mt-2"
                onClick={clearFilters}
              >
                Clear filters
              </button>
            ) : isFreeMode ? (
              <Link href="/courses" className="glass-btn mt-2">
                Browse all courses
              </Link>
            ) : null}
          </div>
        ) : (
          <>
            <div className={GRID_CLASS}>
              {paginatedCourses.map((course, index) => (
                <CourseCard key={course.id} course={course} index={index} />
              ))}
            </div>

            {totalPages > 1 && (
              <nav
                className="mt-8 flex flex-wrap items-center justify-center gap-2"
                aria-label="Course pages"
              >
                <button
                  type="button"
                  className="glass-btn px-3.5"
                  onClick={() => goToPage(currentPage - 1)}
                  disabled={currentPage === 1}
                  aria-label="Previous page"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  Previous
                </button>

                {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                  (pageNumber) => {
                    const active = pageNumber === currentPage;
                    return (
                      <button
                        key={pageNumber}
                        type="button"
                        className={cn(
                          "h-9 w-9 p-0 tabular-nums",
                          active ? "glass-btn-primary" : "glass-btn"
                        )}
                        onClick={() => goToPage(pageNumber)}
                        aria-label={`Page ${pageNumber}`}
                        aria-current={active ? "page" : undefined}
                      >
                        {pageNumber}
                      </button>
                    );
                  }
                )}

                <button
                  type="button"
                  className="glass-btn px-3.5"
                  onClick={() => goToPage(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  aria-label="Next page"
                >
                  Next
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </nav>
            )}
          </>
        )}
      </div>
    </div>
  );
}
