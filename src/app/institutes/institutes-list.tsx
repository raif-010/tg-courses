"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  fetchCourses,
  fetchCreators,
  readableTextColor,
  type Course,
  type Creator,
} from "@/lib/catalog";

export default function InstitutesList() {
  const [creators, setCreators] = useState<Creator[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;

    Promise.all([
      fetchCreators(),
      fetchCourses().catch((err) => {
        console.error("Failed to load courses:", err);
        return [] as Course[];
      }),
    ])
      .then(([creatorList, courseList]) => {
        if (!alive) return;
        setCreators(creatorList);
        setCourses(courseList);
      })
      .catch((err) => console.error("Failed to load institutes:", err))
      .finally(() => {
        if (alive) setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, []);

  const courseCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const course of courses) {
      const key = course.creator.trim().toLowerCase();
      counts[key] = (counts[key] ?? 0) + 1;
    }
    return counts;
  }, [courses]);

  return (
    <div className="mx-auto w-full max-w-[1340px] px-5 pb-4 pt-6 sm:px-10 sm:pt-8">
      <h1 className="text-[28px] font-bold leading-tight tracking-tight text-white">
        Institutes
      </h1>
      <p className="mt-1.5 text-[13px] text-mist">
        {loading
          ? "Loading institutes…"
          : `${creators.length} ${
              creators.length === 1 ? "institute" : "institutes"
            } on TG Courses`}
      </p>

      {loading ? (
        <ul
          aria-hidden="true"
          className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
        >
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <li
              key={i}
              className="h-[88px] animate-pulse rounded-xl bg-white/[0.06]"
            />
          ))}
        </ul>
      ) : creators.length === 0 ? (
        <div className="mt-7 rounded-[10px] border border-white/10 bg-coal py-12 text-center text-[13px] text-mist">
          No institutes yet.
        </div>
      ) : (
        <ul className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {creators.map((creator) => {
            const count =
              courseCounts[creator.name.trim().toLowerCase()] ?? 0;
            return (
              <li key={creator.id ?? creator.name}>
                <Link
                  href={`/courses?institute=${encodeURIComponent(creator.name)}`}
                  className="group flex items-center gap-3.5 rounded-xl border border-white/10 bg-coal p-4 outline-none transition hover:border-white/25 focus-visible:ring-2 focus-visible:ring-white/70"
                >
                  <span
                    className={`grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-full ring-1 ring-white/10 ${
                      creator.logo ? "bg-snow" : ""
                    }`}
                  >
                    {creator.logo ? (
                      <img
                        src={creator.logo}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span
                        className="grid h-full w-full place-items-center rounded-full text-[18px] font-extrabold"
                        style={{
                          backgroundColor: creator.color,
                          color: readableTextColor(creator.color),
                        }}
                      >
                        {creator.initial ||
                          creator.name.charAt(0).toUpperCase()}
                      </span>
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-[14px] font-bold text-white">
                      {creator.name}
                    </span>
                    <span className="mt-0.5 block text-[12px] text-mist">
                      {count} {count === 1 ? "course" : "courses"}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
