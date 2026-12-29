"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { collection, onSnapshot } from "firebase/firestore";
import { FileQuestion, Search } from "lucide-react";
import { db } from "@/lib/firebase";
import type { Course } from "@/lib/types";
import { fallbackCourses } from "@/lib/fallbacks";
import CategoryRail from "@/components/courses/CategoryRail";
import CourseCard from "@/components/courses/CourseCard";

type CourseLibraryProps = {
  mode: "all" | "free";
  initialSearch?: string;
};

const SKELETON_COUNT = 8;

function isFreeCourse(course: Course) {
  return course.access === "free" || course.category === "Free";
}

function CourseLibrarySkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 min-[430px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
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

  const clearFilters = () => {
    setSearch("");
    setCategory("All");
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
          onSelectCategory={setCategory}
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
            onChange={(event) => setSearch(event.target.value)}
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
              {filteredCourses.length}
            </span>{" "}
            of {scopedCourses.length}{" "}
            {isFreeMode ? "free courses" : "courses"}
          </>
        )}
      </p>

      <div className="mt-5">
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
          <div className="grid grid-cols-1 gap-4 min-[430px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredCourses.map((course, index) => (
              <CourseCard key={course.id} course={course} index={index} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
