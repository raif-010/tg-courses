import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { readableTextColor, type Creator } from "@/lib/catalog";

type InstitutesShelfProps = {
  creators: Creator[];
  loading?: boolean;
  id?: string;
  showViewAll?: boolean;
  title?: string;
};

export default function InstitutesShelf({
  creators,
  loading = false,
  id,
  showViewAll = true,
  title = "Institutes",
}: InstitutesShelfProps) {
  if (!loading && creators.length === 0) return null;

  return (
    <section id={id} aria-labelledby={id ? `${id}-heading` : undefined}>
      <h2
        id={id ? `${id}-heading` : undefined}
        className="text-[16px] font-bold tracking-tight text-white"
      >
        {showViewAll ? (
          <Link
            href="/institutes"
            className="inline-flex items-center gap-1 rounded-sm outline-none transition hover:text-white/80 focus-visible:ring-2 focus-visible:ring-white/70"
          >
            {title}
            <ChevronRight className="h-4 w-4 text-white/60" aria-hidden="true" />
          </Link>
        ) : (
          <span className="inline-flex items-center gap-1">
            {title}
            <ChevronRight className="h-4 w-4 text-white/60" aria-hidden="true" />
          </span>
        )}
      </h2>

      <ul className="mt-3.5 flex gap-4 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {loading
          ? [0, 1, 2, 3, 4].map((i) => (
              <li
                key={i}
                aria-hidden="true"
                className="flex w-[86px] shrink-0 flex-col items-center gap-2"
              >
                <span className="h-[72px] w-[72px] animate-pulse rounded-full bg-white/[0.06]" />
                <span className="h-3 w-14 animate-pulse rounded bg-white/[0.06]" />
              </li>
            ))
          : creators.map((creator) => (
              <li
                key={creator.id ?? creator.name}
                className="flex w-[86px] shrink-0 flex-col items-center"
              >
                <Link
                  href={`/courses?institute=${encodeURIComponent(creator.name)}`}
                  className="group flex flex-col items-center gap-2 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                >
                  <span
                    className={`grid h-[72px] w-[72px] place-items-center overflow-hidden rounded-full ring-1 ring-white/10 transition group-hover:ring-white/45 ${
                      creator.logo ? "bg-white" : ""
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
                        className="grid h-full w-full place-items-center rounded-full text-[22px] font-extrabold"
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
                  <span className="line-clamp-2 text-center text-[11.5px] font-medium leading-4 text-[#d4d4d4] transition group-hover:text-white">
                    {creator.name}
                  </span>
                </Link>
              </li>
            ))}

        {!loading && showViewAll && (
          <li className="flex w-[86px] shrink-0 flex-col items-center">
            <Link
              href="/institutes"
              className="group flex flex-col items-center gap-2 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-white/70"
            >
              <span className="grid h-[72px] w-[72px] place-items-center rounded-full border border-white/15 bg-[#1b1b1b] text-white/80 transition group-hover:border-white/35 group-hover:text-white">
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="text-center text-[11.5px] font-medium leading-4 text-[#d4d4d4] transition group-hover:text-white">
                View all
              </span>
            </Link>
          </li>
        )}
      </ul>
    </section>
  );
}
