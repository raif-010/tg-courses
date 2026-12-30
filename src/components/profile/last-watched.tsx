import Link from "next/link";
import { Check, ChevronRight } from "lucide-react";
import {
  isLessonCompleted,
  lessonLabel,
  type ProgressEntry,
} from "@/lib/profile";

type LastWatchedProps = {
  items: ProgressEntry[];
};

export default function LastWatched({ items }: LastWatchedProps) {
  return (
    <section aria-labelledby="last-watched-heading" className="mt-10">
      <h2
        id="last-watched-heading"
        className="flex items-center gap-1.5 text-[17px] font-bold tracking-tight text-white"
      >
        Last watched
        <ChevronRight className="h-4 w-4 text-mist" aria-hidden="true" />
      </h2>

      {items.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-white/5 bg-coal p-6 text-[13px] leading-5 text-mist">
          Nothing watched yet. Start a course and your latest lesson will show
          up here.{" "}
          <Link
            href="/courses"
            className="font-semibold text-white underline decoration-white/30 underline-offset-4 transition hover:decoration-white"
          >
            Browse courses
          </Link>
        </div>
      ) : (
        <ul className="mt-4 grid grid-cols-2 gap-x-3 gap-y-5 sm:gap-x-4 lg:grid-cols-4">
          {items.map((item) => {
            const completed = isLessonCompleted(item);
            const percent =
              item.duration > 0
                ? Math.max(
                    0,
                    Math.min(100, Math.round((item.currentTime / item.duration) * 100))
                  )
                : 0;
            const barWidth = completed
              ? 100
              : item.currentTime > 0
              ? Math.max(percent, 2)
              : 0;
            const title = lessonLabel(item);
            const subtitle = item.courseTitle || "Course";

            return (
              <li key={item.id} className="min-w-0">
                <Link
                  href={`/courses/${item.courseId}`}
                  aria-label={`${title}, ${subtitle}${
                    completed ? ", completed" : ""
                  }`}
                  className="group block rounded-[10px] outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-night"
                >
                  <div className="relative aspect-video overflow-hidden rounded-[10px] bg-coal">
                    {item.courseImage ? (
                      <img
                        src={item.courseImage}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                      />
                    ) : null}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-black/10" />

                    {completed && (
                      <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-black/70 px-2 py-1 text-[10.5px] font-bold leading-none text-white backdrop-blur-sm">
                        <Check className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                        Completed
                      </span>
                    )}

                    {barWidth > 0 && (
                      <span className="absolute inset-x-0 bottom-0 h-1 bg-black/45">
                        <span
                          className="block h-full bg-brand"
                          style={{ width: `${barWidth}%` }}
                        />
                      </span>
                    )}
                  </div>

                  <p className="mt-2.5 truncate text-[13.5px] font-bold leading-5 text-white">
                    {title}
                  </p>
                  <p className="mt-0.5 truncate text-[12px] leading-4 text-mist">
                    {subtitle}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
