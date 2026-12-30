"use client";

import Link from "next/link";

export type ContinueWatchingItem = {
  id: string;
  courseId: string;
  courseTitle: string;
  courseImage?: string;
  lessonId?: string;
  lessonTitle?: string;
  lessonOrder?: number;
  currentTime?: number;
  duration?: number;
};

export type ContinueWatchingCourse = {
  id: string;
  title: string;
  image: string;
  category: string;
  batch: string;
};

type ContinueWatchingProps = {
  items: ContinueWatchingItem[];
  courses: ContinueWatchingCourse[];
};

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=700";

function clampPercent(value: number) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export default function ContinueWatching({
  items,
  courses,
}: ContinueWatchingProps) {
  if (items.length === 0) return null;

  return (
    <section aria-labelledby="continue-watching-heading">
      <h2
        id="continue-watching-heading"
        className="mb-3 text-[17px] font-bold tracking-tight text-white"
      >
        Continue watching
      </h2>

      <ul className="-mx-1 flex snap-x gap-4 overflow-x-auto px-1 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {items.map((item) => {
          const course = courses.find((c) => c.id === item.courseId);
          const courseTitle = item.courseTitle || course?.title || "Course";
          const batch = course?.batch || course?.category || "";
          const baseTitle = item.lessonTitle?.trim() || courseTitle;
          const title =
            item.lessonOrder && !/\blecture\b/i.test(baseTitle)
              ? `${baseTitle} Lecture ${item.lessonOrder}`
              : baseTitle;

          const duration = item.duration ?? 0;
          const currentTime = item.currentTime ?? 0;
          const percent =
            duration > 0 ? clampPercent((currentTime / duration) * 100) : 0;
          const completed = duration > 0 && currentTime >= duration * 0.98;
          const minutesLeft = Math.max(
            1,
            Math.round((duration - currentTime) / 60)
          );
          const status = completed
            ? "Completed"
            : duration > 0
            ? `${minutesLeft} min left`
            : "Resume";
          const barWidth = completed
            ? 100
            : currentTime > 0
            ? Math.max(percent, 2)
            : 0;

          const label = `Continue watching ${title}${
            batch ? `, ${batch}` : ""
          }${
            completed
              ? ", completed"
              : duration > 0
              ? `, ${minutesLeft} minutes left`
              : ""
          }`;

          return (
            <li
              key={item.id}
              className="w-[270px] shrink-0 snap-start sm:w-[292px]"
            >
              <Link
                href={`/courses/${item.courseId}`}
                aria-label={label}
                className="group block rounded-[10px] outline-none focus-visible:ring-2 focus-visible:ring-[#e5202c] focus-visible:ring-offset-2 focus-visible:ring-offset-[#020a08]"
              >
                <div className="relative aspect-video overflow-hidden rounded-[10px] bg-[#1b1b1b]">
                  <img
                    src={item.courseImage || course?.image || FALLBACK_IMAGE}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-black/10" />

                  <span className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-0 transition duration-200 group-hover:opacity-100 group-focus-visible:opacity-100">
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-black/65 backdrop-blur-sm">
                      <svg
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                        className="ml-0.5 h-5 w-5 fill-white"
                      >
                        <path d="M8 5.14v13.72a1 1 0 0 0 1.52.85l11.14-6.86a1 1 0 0 0 0-1.7L9.52 4.29A1 1 0 0 0 8 5.14Z" />
                      </svg>
                    </span>
                  </span>

                  {completed && (
                    <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-black/70 px-2 py-1 text-[10.5px] font-bold leading-none text-white backdrop-blur-sm">
                      <svg
                        viewBox="0 0 20 20"
                        aria-hidden="true"
                        className="h-3.5 w-3.5 fill-emerald-400"
                      >
                        <path
                          fillRule="evenodd"
                          d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm3.857-9.809a.75.75 0 0 0-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 1 0-1.06 1.061l2.5 2.5a.75.75 0 0 0 1.137-.089l4-5.5Z"
                          clipRule="evenodd"
                        />
                      </svg>
                      Completed
                    </span>
                  )}

                  {barWidth > 0 && (
                    <span className="absolute inset-x-0 bottom-0 h-1 bg-black/45">
                      <span
                        className="block h-full bg-[#e5202c]"
                        style={{ width: `${barWidth}%` }}
                      />
                    </span>
                  )}
                </div>

                <div className="mt-2.5">
                  <p className="truncate text-[13.5px] font-bold leading-5 text-white">
                    {title}
                  </p>
                  <div className="mt-1 flex items-center gap-2 text-[12px] leading-4 text-[#b5b5b5]">
                    {batch && (
                      <span className="shrink-0 rounded-[4px] bg-[#2b2b2b] px-1.5 py-1 text-[10.5px] font-bold leading-none text-white">
                        {batch}
                      </span>
                    )}
                    <span className="shrink-0">{status}</span>
                    <span aria-hidden="true" className="shrink-0 text-[#7c7c7c]">
                      ·
                    </span>
                    <span className="truncate text-[#9f9f9f]">{courseTitle}</span>
                  </div>
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
