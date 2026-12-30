"use client";

import { Fragment, useMemo, useState } from "react";
import Link from "next/link";
import { courseHref, sortBatches } from "@/lib/catalog";

export type ShelfCourse = {
  id: string;
  title: string;
  creator: string;
  category: string;
  batch: string;
  duration: string;
  image: string;
  isUpdated: boolean;
  chapters: number;
};

type FullCoursesProps = {
  title: string;
  courses: ShelfCourse[];
  loading: boolean;
  signedIn: boolean;
  progressByCourse: Record<string, number>;
};

export default function FullCourses({
  title,
  courses,
  loading,
  signedIn,
  progressByCourse,
}: FullCoursesProps) {
  const [selectedBatch, setSelectedBatch] = useState<string | null>(null);

  const batches = useMemo(
    () =>
      sortBatches(
        Array.from(
          new Set(courses.map((course) => course.batch).filter(Boolean))
        )
      ),
    [courses]
  );

  const activeBatch =
    selectedBatch && batches.includes(selectedBatch) ? selectedBatch : null;
  const visibleCourses = activeBatch
    ? courses.filter((course) => course.batch === activeBatch)
    : courses;

  const batchFilters: { value: string | null; label: string }[] = [
    { value: null, label: "All Courses" },
    ...batches.map((batch) => ({ value: batch, label: batch })),
  ];

  return (
    <section
      id="courses"
      aria-labelledby="full-courses-heading"
      className="scroll-mt-24"
    >
      <h2
        id="full-courses-heading"
        className="text-[16px] font-bold tracking-tight text-white"
      >
        {title}
      </h2>

      {!loading && courses.length > 0 && (
        <div
          role="group"
          aria-label="Filter courses"
          className="mt-3.5 flex gap-2.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {batchFilters.map((filter) => {
            const active = filter.value === activeBatch;
            return (
              <button
                key={filter.value ?? "all"}
                type="button"
                onClick={() => setSelectedBatch(filter.value)}
                aria-pressed={active}
                className={`shrink-0 rounded-lg border px-4 py-2 text-[12.5px] font-semibold leading-none transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                  active
                    ? "border-white/40 bg-white/[0.14] text-white"
                    : "border-[#2a2a2a] bg-coal text-[#d0d0d0] hover:border-white/25 hover:text-white"
                }`}
              >
                {filter.label}
              </button>
            );
          })}
        </div>
      )}

      {loading ? (
        <ul
          aria-hidden="true"
          className="mt-5 grid grid-cols-1 gap-x-3 gap-y-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
        >
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <li key={i}>
              <div className="aspect-video animate-pulse rounded-[10px] bg-white/[0.06]" />
              <div className="mt-2.5 h-4 w-3/4 animate-pulse rounded bg-white/[0.06]" />
              <div className="mt-2 h-3 w-1/2 animate-pulse rounded bg-white/[0.05]" />
            </li>
          ))}
        </ul>
      ) : visibleCourses.length === 0 ? (
        <div className="mt-5 rounded-[10px] border border-white/10 bg-coal py-12 text-center text-[13px] text-mist">
          No courses found.
        </div>
      ) : (
        <ul className="mt-5 grid grid-cols-1 gap-x-3 gap-y-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visibleCourses.map((course) => {
            const progress = progressByCourse[course.id] ?? 0;
            const metaParts = [
              course.chapters > 0
                ? `${course.chapters} ${
                    course.chapters === 1 ? "chapter" : "chapters"
                  }`
                : "",
              course.duration,
              course.creator,
            ].filter(Boolean);

            return (
              <li key={course.id} className="min-w-0">
                <Link
                  href={courseHref(course.id, signedIn)}
                  className="group block rounded-[10px] outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-night"
                >
                  <div className="relative aspect-video overflow-hidden rounded-[10px] bg-[#1b1b1b]">
                    {course.image ? (
                      <img
                        src={course.image}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                      />
                    ) : null}

                    {course.isUpdated && (
                      <span className="absolute bottom-2.5 left-1/2 -translate-x-1/2 rounded-[4px] bg-brand px-2 py-1 text-[10.5px] font-bold leading-none text-[color:var(--brand-ink)] shadow-[0_2px_8px_rgba(0,0,0,0.35)]">
                        Updated
                      </span>
                    )}

                    {progress > 0 && (
                      <span className="absolute inset-x-0 bottom-0 h-1 bg-black/45">
                        <span
                          className="block h-full bg-brand"
                          style={{ width: `${Math.min(100, Math.max(progress, 2))}%` }}
                        />
                      </span>
                    )}
                  </div>

                  <div className="mt-2">
                    <p className="truncate text-[13.5px] font-bold leading-5 text-white">
                      {course.title}
                    </p>
                    <div className="mt-1.5 flex items-center gap-1.5 overflow-hidden whitespace-nowrap text-[11.5px] leading-4 text-[#b3b3b3]">
                      <span className="shrink-0 rounded-[4px] bg-[#2b2b2b] px-1.5 py-1 text-[10px] font-bold leading-none text-white">
                        {course.batch}
                      </span>
                      {metaParts.map((part, index) => (
                        <Fragment key={`${course.id}-${index}`}>
                          {index > 0 && (
                            <span
                              aria-hidden="true"
                              className="shrink-0 text-[#7c7c7c]"
                            >
                              ·
                            </span>
                          )}
                          <span
                            className={
                              index === metaParts.length - 1
                                ? "truncate"
                                : "shrink-0"
                            }
                          >
                            {part}
                          </span>
                        </Fragment>
                      ))}
                    </div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
