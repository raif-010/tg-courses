import Link from "next/link";
import {
  Atom,
  Bookmark,
  BookOpen,
  Calculator,
  ChevronRight,
  Compass,
  Dna,
  FlaskConical,
  Globe,
  Languages,
  Layers,
  Monitor,
  Sigma,
  Sparkles,
  Sprout,
  type LucideIcon,
} from "lucide-react";
import type { SubjectIconKey, SubjectSummary } from "@/lib/catalog";

const ICONS: Record<SubjectIconKey, LucideIcon> = {
  atom: Atom,
  flask: FlaskConical,
  function: Sigma,
  dna: Dna,
  book: BookOpen,
  languages: Languages,
  monitor: Monitor,
  calculator: Calculator,
  layers: Layers,
  compass: Compass,
  globe: Globe,
  bookmark: Bookmark,
  sprout: Sprout,
  sparkles: Sparkles,
};

type SubjectShelfProps = {
  title: string;
  subjects: SubjectSummary[];
  variant: "row" | "grid";
  id?: string;
  href?: string;
  loading?: boolean;
};

export default function SubjectShelf({
  title,
  subjects,
  variant,
  id,
  href,
  loading = false,
}: SubjectShelfProps) {
  if (!loading && subjects.length === 0) return null;

  const heading = (
    <span className="inline-flex items-center gap-1">
      {title}
      <ChevronRight className="h-4 w-4 text-white/60" aria-hidden="true" />
    </span>
  );

  const listClass =
    variant === "row"
      ? "-mx-5 mt-3.5 flex snap-x gap-2.5 overflow-x-auto px-5 pb-1 sm:-mx-10 sm:px-10 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      : "mt-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7";
  const itemClass =
    variant === "row"
      ? "w-[172px] shrink-0 snap-start sm:w-[180px]"
      : "min-w-0";

  return (
    <section id={id} aria-labelledby={id ? `${id}-heading` : undefined}>
      <h2 className="text-[16px] font-bold tracking-tight text-white">
        {href ? (
          <Link
            href={href}
            id={id ? `${id}-heading` : undefined}
            className="rounded-sm outline-none transition hover:text-white/80 focus-visible:ring-2 focus-visible:ring-white/70"
          >
            {heading}
          </Link>
        ) : (
          heading
        )}
      </h2>

      {loading ? (
        <div className={listClass} aria-hidden="true">
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className={`${itemClass} ${variant === "row" ? "" : "hidden"}`}
            >
              <div className="h-[108px] w-full animate-pulse rounded-2xl bg-white/[0.06]" />
            </div>
          ))}
        </div>
      ) : (
        <ul className={listClass}>
          {subjects.map((subject) => {
            const Icon = ICONS[subject.icon];
            return (
              <li key={subject.slug} className={itemClass}>
                <Link
                  href={`/courses?subject=${encodeURIComponent(subject.slug)}`}
                  title={`${subject.name} — ${subject.category}`}
                  className="group relative flex h-[108px] flex-col overflow-hidden rounded-2xl border border-white/10 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] outline-none transition duration-200 hover:brightness-110 focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-night"
                  style={{ backgroundColor: subject.color }}
                >
                  <Icon
                    className="h-[22px] w-[22px] shrink-0 text-white/95"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                  <span className="relative z-10 mt-2.5 truncate text-base font-bold leading-none text-white">
                    {subject.name}
                  </span>
                  <span className="relative z-10 mt-1.5 truncate text-xs leading-none text-white/80">
                    {subject.category} · {subject.chapters}{" "}
                    {subject.chapters === 1 ? "chapter" : "chapters"}
                  </span>

                  {subject.image ? (
                    <img
                      src={subject.image}
                      alt=""
                      loading="lazy"
                      className="pointer-events-none absolute -bottom-3 -right-4 h-[56px] w-[82px] -rotate-[10deg] rounded-xl object-cover opacity-95 transition duration-200 group-hover:scale-105"
                    />
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
