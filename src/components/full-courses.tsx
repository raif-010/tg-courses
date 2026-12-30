"use client";

import { Fragment, useMemo, useState } from "react";
import Link from "next/link";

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
  freeOnly: boolean;
  search: string;
  onSearchChange: (value: string) => void;
  onExitFreeOnly: () => void;
  showClearFilters: boolean;
  onClearFilters: () => void;
  progressByCourse: Record<string, number>;
};

const CARD_WIDTH =
  "w-[300px] shrink-0 sm:w-[360px] lg:w-[400px] xl:w-[420px]";

function batchRank(batch: string) {
  const prefix = batch.trim().split(/\s+/)[0]?.toUpperCase();
  if (prefix === "HSC") return 0;
  if (prefix === "SSC") return 1;
  if (prefix === "ADMISSION") return 2;
  return 3;
}

export default function FullCourses({
  title,
  courses,
  loading,
  signedIn,
  freeOnly,
  search,
  onSearchChange,
  onExitFreeOnly,
  showClearFilters,
  onClearFilters,
  progressByCourse,
}: FullCoursesProps) {
  const [selectedBatch, setSelectedBatch] = useState("");

  const batches = useMemo(() => {
    const unique = new Set(
      courses.map((course) => course.batch).filter(Boolean)
    );
    return Array.from(unique).sort((a, b) => {
      const rankDiff = batchRank(a) - batchRank(b);
      if (rankDiff !== 0) return rankDiff;
      return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
    });
  }, [courses]);

  const batchFilterActive = !search.trim() && !freeOnly;
  const activeBatch = batches.includes(selectedBatch)
    ? selectedBatch
    : batches[0] ?? "";
  const visibleCourses = batchFilterActive
    ? courses.filter((course) => course.batch === activeBatch)
    : courses;

  function applyBatch(batch: string) {
    setSelectedBatch(batch);
    if (search) onSearchChange("");
    if (freeOnly) onExitFreeOnly();
  }

  return (
    <section
      id="courses"
      aria-labelledby="full-courses-heading"
      className="scroll-mt-24"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2
          id="full-courses-heading"
          className="text-[17px] font-bold tracking-tight text-white"
        >
          {title}
        </h2>

        <div className="flex items-center gap-2">
          {showClearFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="rounded-lg border border-[#282828] bg-[#181818] px-3 py-2 text-xs font-semibold leading-none text-[#d4d4d4] transition hover:border-white/30 hover:text-white"
            >
              Clear filters
            </button>
          )}

          <div className="relative">
            <label htmlFor="course-search" className="sr-only">
              Search courses
            </label>
            <input
              id="course-search"
              type="text"
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Search courses"
              className="w-40 rounded-lg border border-[#282828] bg-[#181818] py-2 pl-3 pr-7 text-xs text-white outline-none transition placeholder:text-[#9a9a9a] focus:border-white/35 sm:w-56"
            />
            {search && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-base leading-none text-[#9a9a9a] transition hover:text-white"
              >
                ×
              </button>
            )}
          </div>
        </div>
      </div>

      {!loading && batches.length > 0 && (
        <div
          role="group"
          aria-label="Filter courses by class"
          className="mb-4 flex gap-2.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {batches.map((batch) => {
            const active = batchFilterActive && batch === activeBatch;
            return (
              <button
                key={batch}
                type="button"
                onClick={() => applyBatch(batch)}
                aria-pressed={active}
                className={`shrink-0 rounded-lg border px-[18px] py-2.5 text-[13px] font-semibold leading-none transition ${
                  active
                    ? "border-white/40 bg-white/[0.12] text-white"
                    : "border-[#282828] bg-[#181818] text-[#e5e5e5] hover:border-white/25 hover:bg-[#202020]"
                }`}
              >
                {batch}
              </button>
            );
          })}
        </div>
      )}

      {loading ? (
        <div className="flex gap-4 overflow-hidden" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className={CARD_WIDTH}>
              <div className="aspect-video animate-pulse rounded-[10px] bg-white/[0.06]" />
              <div className="mt-3 h-4 w-3/4 animate-pulse rounded bg-white/[0.06]" />
              <div className="mt-2 h-3 w-1/2 animate-pulse rounded bg-white/[0.05]" />
            </div>
          ))}
        </div>
      ) : visibleCourses.length === 0 ? (
        <div className="rounded-[10px] border border-[#282828] bg-[#141414] py-12 text-center text-sm text-[#9f9f9f]">
          No courses found.
        </div>
      ) : (
        <ul className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 sm:-mx-8 sm:px-8 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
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
            const href = signedIn
              ? `/courses/${course.id}`
              : `/login?course=${course.id}`;

            return (
              <li key={course.id} className={`${CARD_WIDTH} snap-start`}>
                <Link
                  href={href}
                  className="group block rounded-[10px] outline-none focus-visible:ring-2 focus-visible:ring-[#e5202c] focus-visible:ring-offset-2 focus-visible:ring-offset-[#020a08]"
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
                      <span className="absolute bottom-2.5 left-1/2 -translate-x-1/2 rounded-[4px] bg-[#e5202c] px-2.5 py-1 text-[11px] font-bold leading-none text-white shadow-[0_2px_8px_rgba(0,0,0,0.35)]">
                        Updated
                      </span>
                    )}

                    {progress > 0 && (
                      <span className="absolute inset-x-0 bottom-0 h-1 bg-black/45">
                        <span
                          className="block h-full bg-[#e5202c]"
                          style={{ width: `${Math.min(100, Math.max(progress, 2))}%` }}
                        />
                      </span>
                    )}
                  </div>

                  <div className="mt-2.5">
                    <p className="truncate text-[14px] font-bold leading-5 text-white">
                      {course.title}
                    </p>
                    <div className="mt-1.5 flex items-center gap-2 overflow-hidden whitespace-nowrap text-[12px] leading-4 text-[#b3b3b3]">
                      <span className="shrink-0 rounded-[4px] bg-[#2b2b2b] px-1.5 py-1 text-[10.5px] font-bold leading-none text-white">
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
