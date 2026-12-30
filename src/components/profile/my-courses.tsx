"use client";

import Link from "next/link";
import { Clock, GraduationCap } from "lucide-react";
import type { CourseAccessEntry } from "@/lib/profile";

type MyCoursesProps = {
  items: CourseAccessEntry[];
};

function accessLabel(accessType: string) {
  if (accessType === "free") return "Free course";
  if (accessType === "paid") return "Paid course";
  if (accessType === "approval") return "Approval course";
  return "Full access";
}

export default function MyCourses({ items }: MyCoursesProps) {
  const approved = items.filter((item) => item.status === "approved");
  const pending = items.filter((item) => item.status === "pending");

  return (
    <section aria-labelledby="my-courses-heading" className="mt-10">
      <h2
        id="my-courses-heading"
        className="text-[17px] font-bold tracking-tight text-white"
      >
        My courses
      </h2>

      {approved.length === 0 && pending.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-white/5 bg-coal p-6 text-[13px] leading-5 text-mist">
          You have not joined a course yet.{" "}
          <Link
            href="/courses"
            className="font-semibold text-white underline decoration-white/30 underline-offset-4 transition hover:decoration-white"
          >
            Browse courses
          </Link>
        </div>
      ) : (
        <>
          {approved.length > 0 && (
            <ul className="mt-4 grid grid-cols-2 gap-x-3 gap-y-5 sm:gap-x-4 lg:grid-cols-4">
              {approved.map((course) => (
                <li key={course.courseId} className="min-w-0">
                  <Link
                    href={`/courses/${course.courseId}`}
                    className="group block rounded-[10px] outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-night"
                  >
                    <div className="relative aspect-video overflow-hidden rounded-[10px] bg-coal">
                      {course.courseImage ? (
                        <img
                          src={course.courseImage}
                          alt=""
                          loading="lazy"
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <span className="grid h-full w-full place-items-center text-frost/60">
                          <GraduationCap
                            className="h-8 w-8"
                            aria-hidden="true"
                          />
                        </span>
                      )}
                    </div>
                    <p className="mt-2.5 truncate text-[13.5px] font-bold leading-5 text-white">
                      {course.courseTitle}
                    </p>
                    <p className="mt-0.5 truncate text-[12px] leading-4 text-mist">
                      {accessLabel(course.accessType)}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          {pending.length > 0 && (
            <div className="mt-4 rounded-2xl border border-white/5 bg-coal p-4 sm:p-5">
              <p className="flex items-center gap-2 text-[12.5px] font-semibold text-frost">
                <Clock className="h-4 w-4" aria-hidden="true" />
                Waiting for approval
              </p>
              <ul className="mt-3 space-y-2">
                {pending.map((course) => (
                  <li
                    key={course.courseId}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/5 bg-night/60 px-3.5 py-2.5"
                  >
                    <span className="min-w-0 truncate text-[13px] font-semibold text-white">
                      {course.courseTitle}
                    </span>
                    <span className="text-[11.5px] text-mist">
                      {accessLabel(course.accessType)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </section>
  );
}
