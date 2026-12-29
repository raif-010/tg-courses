import Link from "next/link";
import { ArrowUpRight, Clock3 } from "lucide-react";
import AccessBadge from "@/components/ui/AccessBadge";
import type { Course } from "@/lib/types";

type CourseCardProps = {
  course: Course;
  index?: number;
};

export default function CourseCard({ course, index = 0 }: CourseCardProps) {
  return (
    <Link
      href={`/courses/${course.id}`}
      className="glass-card reveal group flex flex-col overflow-hidden"
      style={{ animationDelay: `${Math.min(index, 8) * 70}ms` }}
    >
      <div className="relative aspect-square w-full overflow-hidden min-[430px]:aspect-[4/5]">
        <img
          src={course.image}
          alt={`${course.title} course cover`}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
        <div
          className="absolute inset-0 bg-linear-to-t from-background/90 via-background/10 to-transparent"
          aria-hidden="true"
        />

        <div className="absolute left-3 top-3">
          <AccessBadge access={course.access} short />
        </div>

        {course.duration && (
          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full border border-foreground/15 bg-background/50 px-2.5 py-1 text-[11px] font-semibold text-foreground backdrop-blur-md">
            <Clock3 className="h-3 w-3" aria-hidden="true" />
            {course.duration}
          </span>
        )}

        <div className="absolute inset-x-3 bottom-3 flex items-center gap-2">
          <span className="rounded-full border border-foreground/15 bg-foreground/10 px-2.5 py-1 text-[11px] font-medium text-foreground backdrop-blur-md">
            {course.category}
          </span>
          <span className="truncate rounded-full border border-foreground/15 bg-foreground/10 px-2.5 py-1 text-[11px] font-medium text-foreground backdrop-blur-md">
            {course.subject}
          </span>
        </div>
      </div>

      <div className="flex flex-1 items-center justify-between gap-2 px-4 py-3.5">
        <div className="min-w-0">
          <h3 className="truncate font-display text-[0.98rem] font-semibold tracking-tight text-foreground">
            {course.title}
          </h3>
          <p className="mt-0.5 truncate text-xs text-muted">{course.creator}</p>
        </div>
        <span
          className="glass-icon-btn h-9 w-9 transition-colors group-hover:border-primary/60 group-hover:text-primary"
          aria-hidden="true"
        >
          <ArrowUpRight className="h-4 w-4" />
        </span>
      </div>
    </Link>
  );
}
