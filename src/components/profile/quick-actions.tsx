"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ChevronRight, CircleHelp, History, MonitorSmartphone } from "lucide-react";
import {
  formatClockTime,
  groupProgressByDay,
  lessonLabel,
  type ProgressEntry,
} from "@/lib/profile";

type QuickActionsProps = {
  items: ProgressEntry[];
};

type PanelId = "history" | "devices" | null;

function detectDevice() {
  const ua = navigator.userAgent;
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /OPR\//.test(ua)
    ? "Opera"
    : /Firefox\//.test(ua)
    ? "Firefox"
    : /Chrome\//.test(ua)
    ? "Chrome"
    : /Safari\//.test(ua)
    ? "Safari"
    : "Browser";
  const os = /Windows/.test(ua)
    ? "Windows"
    : /Android/.test(ua)
    ? "Android"
    : /iPhone|iPad|iPod/.test(ua)
    ? "iOS"
    : /Mac OS X/.test(ua)
    ? "macOS"
    : /Linux/.test(ua)
    ? "Linux"
    : "your device";
  return `${browser} on ${os}`;
}

const cardClass =
  "flex w-full items-start gap-3.5 rounded-2xl border border-white/5 bg-coal p-4 text-left transition hover:border-white/15 hover:bg-ash focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

export default function QuickActions({ items }: QuickActionsProps) {
  const [panel, setPanel] = useState<PanelId>(null);
  const [device, setDevice] = useState("This browser");

  useEffect(() => {
    setDevice(detectDevice());
  }, []);

  const groups = useMemo(() => groupProgressByDay(items), [items]);

  function toggle(next: Exclude<PanelId, null>) {
    setPanel((current) => (current === next ? null : next));
  }

  return (
    <section aria-label="Quick actions" className="mt-8">
      <div className="grid gap-3 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => toggle("history")}
          aria-expanded={panel === "history"}
          className={cardClass}
        >
          <History className="mt-0.5 h-5 w-5 shrink-0 text-frost/80" aria-hidden="true" />
          <span className="min-w-0">
            <span className="block text-[13.5px] font-bold text-white">
              Watch history
            </span>
            <span className="mt-0.5 block text-[12.5px] leading-4 text-mist">
              Everything you watched, by day
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => toggle("devices")}
          aria-expanded={panel === "devices"}
          className={cardClass}
        >
          <MonitorSmartphone
            className="mt-0.5 h-5 w-5 shrink-0 text-frost/80"
            aria-hidden="true"
          />
          <span className="min-w-0">
            <span className="block text-[13.5px] font-bold text-white">
              Your devices
            </span>
            <span className="mt-0.5 block text-[12.5px] leading-4 text-mist">
              See where you are signed in
            </span>
          </span>
        </button>

        <a
          href="mailto:support@tgcourses.com?subject=Report%20a%20problem%20with%20TG%20Courses"
          className={cardClass}
        >
          <CircleHelp className="mt-0.5 h-5 w-5 shrink-0 text-frost/80" aria-hidden="true" />
          <span className="min-w-0">
            <span className="block text-[13.5px] font-bold text-white">
              Report a problem
            </span>
            <span className="mt-0.5 block text-[12.5px] leading-4 text-mist">
              Tell us what does not work
            </span>
          </span>
        </a>
      </div>

      {panel === "history" && (
        <div className="mt-3 rounded-2xl border border-white/5 bg-coal p-4 sm:p-5">
          <h2 className="text-[14px] font-bold text-white">Watch history</h2>
          {groups.length === 0 ? (
            <p className="mt-2 text-[12.5px] leading-5 text-mist">
              You have not watched a lesson yet. Once you start one, it will be
              listed here by day.
            </p>
          ) : (
            <div className="mt-4 space-y-5">
              {groups.map((group) => (
                <div key={group.key}>
                  <h3 className="text-[12px] font-semibold uppercase tracking-wide text-mist">
                    {group.label}
                  </h3>
                  <ul className="mt-2 divide-y divide-white/5">
                    {group.items.map((item) => (
                      <li key={item.id}>
                        <Link
                          href={`/courses/${item.courseId}`}
                          className="group flex items-center gap-3 rounded-lg py-2.5 outline-none transition hover:bg-white/[0.03] focus-visible:ring-2 focus-visible:ring-white/60"
                        >
                          <span className="block h-10 w-[68px] shrink-0 overflow-hidden rounded-md bg-night">
                            {item.courseImage ? (
                              <img
                                src={item.courseImage}
                                alt=""
                                loading="lazy"
                                className="h-full w-full object-cover"
                              />
                            ) : null}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13px] font-semibold text-white">
                              {lessonLabel(item)}
                            </span>
                            <span className="mt-0.5 block truncate text-[11.5px] text-mist">
                              {item.courseTitle}
                            </span>
                          </span>
                          <span className="flex shrink-0 items-center gap-1 text-[11.5px] text-mist">
                            {item.updatedAtMs ? formatClockTime(item.updatedAtMs) : ""}
                            <ChevronRight
                              className="h-3.5 w-3.5 opacity-0 transition group-hover:opacity-100"
                              aria-hidden="true"
                            />
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {panel === "devices" && (
        <div className="mt-3 rounded-2xl border border-white/5 bg-coal p-4 sm:p-5">
          <h2 className="text-[14px] font-bold text-white">Your devices</h2>
          <div className="mt-3 flex items-center gap-3 rounded-xl border border-white/5 bg-night/60 p-3">
            <MonitorSmartphone
              className="h-5 w-5 shrink-0 text-frost/80"
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-white">
                This device
              </p>
              <p className="mt-0.5 text-[12px] text-mist">{device}</p>
            </div>
            <span className="flex shrink-0 items-center gap-1.5 text-[11.5px] font-semibold text-frost">
              <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden="true" />
              Active now
            </span>
          </div>
          <p className="mt-3 text-[12px] leading-5 text-mist">
            Your progress syncs to every device you sign in on. Sign out on a
            shared device when you are done.
          </p>
        </div>
      )}
    </section>
  );
}
