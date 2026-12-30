"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import {
  EmptyState,
  Notice,
  PageHeading,
  btnSecondary,
} from "@/components/admin/ui";
import { fetchAuditLog, type AuditEntry } from "@/lib/site-settings";

function formatWhen(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function AdminActivityPage() {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setEntries(await fetchAuditLog());
    } catch (err) {
      console.error("Failed to load activity:", err);
      setError("Could not load the activity log.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div>
      <PageHeading
        title="Activity log"
        description="The latest changes made from the admin console, newest first. The last 60 actions are kept."
        actions={
          <button type="button" onClick={load} className={btnSecondary}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Refresh
          </button>
        }
      />

      {error && (
        <div className="mb-4">
          <Notice tone="danger">{error}</Notice>
        </div>
      )}

      {loading ? (
        <div className="space-y-2">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-16 animate-pulse rounded-2xl border border-white/10 bg-white/[0.03]"
            />
          ))}
        </div>
      ) : entries.length === 0 ? (
        <EmptyState
          title="No admin activity yet"
          description="Save a course, approve a request or change a site setting and it will show up here."
        />
      ) : (
        <ol className="space-y-2">
          {entries.map((entry, index) => (
            <li
              key={`${entry.at}-${index}`}
              className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.025] px-4 py-3"
            >
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-white">
                  {entry.action}
                </p>
                {entry.detail && (
                  <p className="mt-0.5 text-[12px] leading-relaxed text-mist text-pretty">
                    {entry.detail}
                  </p>
                )}
              </div>
              <div className="flex shrink-0 flex-col items-start gap-1.5 sm:items-end">
                <span className="max-w-[220px] truncate rounded-full border border-white/12 bg-white/[0.05] px-2.5 py-0.5 text-[11px] text-white/70">
                  {entry.by}
                </span>
                <time
                  dateTime={entry.at}
                  className="text-[11px] text-white/40"
                >
                  {formatWhen(entry.at)}
                </time>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
