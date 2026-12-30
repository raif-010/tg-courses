"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, X } from "lucide-react";
import { useState } from "react";
import { useSiteSettings } from "@/components/settings-provider";

export default function AnnouncementBar() {
  const { settings } = useSiteSettings();
  const pathname = usePathname();
  const [dismissedKey, setDismissedKey] = useState<string | null>(null);

  const announcement = settings.announcement;
  const announcementKey = `${announcement.text}|${announcement.href}|${announcement.tone}`;

  if (
    !announcement.enabled ||
    !announcement.text.trim() ||
    dismissedKey === announcementKey ||
    pathname?.startsWith("/admin")
  ) {
    return null;
  }

  const brandTone = announcement.tone === "brand";
  const href = announcement.href.trim();
  const isExternal = /^https?:\/\//i.test(href);

  return (
    <aside
      aria-label="Site announcement"
      className="pointer-events-none fixed inset-x-0 bottom-4 z-[90] flex justify-center px-3"
    >
      <div
        className={`pointer-events-auto flex max-w-[min(660px,100%)] items-center gap-3 rounded-full border py-2 pl-4 pr-2 shadow-[0_16px_40px_rgba(0,0,0,0.45)] backdrop-blur-xl ${
          brandTone
            ? "border-brand/40 bg-brand text-[color:var(--brand-ink)]"
            : "border-white/15 bg-coal/95 text-frost"
        }`}
      >
        <p className="text-pretty text-[12.5px] font-medium leading-relaxed">
          {announcement.text.trim()}
        </p>

        {href && (
          <Link
            href={href}
            target={isExternal ? "_blank" : undefined}
            rel={isExternal ? "noreferrer" : undefined}
            className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-[12px] font-semibold leading-none transition focus-visible:outline-2 focus-visible:outline-offset-2 ${
              brandTone
                ? "bg-black/25 text-[color:var(--brand-ink)] hover:bg-black/35 focus-visible:outline-[color:var(--brand-ink)]"
                : "bg-white/10 text-white hover:bg-white/20 focus-visible:outline-white"
            }`}
          >
            Open
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        )}

        <button
          type="button"
          onClick={() => setDismissedKey(announcementKey)}
          aria-label="Dismiss announcement"
          className={`grid h-7 w-7 shrink-0 place-items-center rounded-full transition focus-visible:outline-2 focus-visible:outline-offset-2 ${
            brandTone
              ? "text-[color:var(--brand-ink)]/80 hover:bg-black/25 hover:text-[color:var(--brand-ink)]"
              : "text-white/70 hover:bg-white/10 hover:text-white"
          }`}
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}
