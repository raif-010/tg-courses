"use client";

import { useEffect, useState } from "react";
import {
  collection,
  getDocs,
  doc,
  updateDoc,
} from "firebase/firestore";
import {
  BookOpen,
  CircleAlert,
  CircleCheck,
  CircleX,
  Loader2,
  UserRound,
} from "lucide-react";
import { db } from "@/lib/firebase";
import type { AccessRequest } from "@/lib/types";
import { cn } from "@/lib/utils";
import AdminPageHeader from "@/components/admin/AdminPageHeader";

const statusTone: Record<AccessRequest["status"], string> = {
  pending: "border-primary/40 bg-primary/15 text-primary",
  approved: "border-accent/40 bg-accent/15 text-accent",
  rejected: "border-danger/35 bg-danger/15 text-danger",
};

async function fetchRequests(): Promise<AccessRequest[]> {
  const snap = await getDocs(collection(db, "accessRequests"));
  const list: AccessRequest[] = snap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      uid: data.uid ?? "",
      userEmail: data.userEmail ?? "",
      userName: data.userName ?? "",
      courseId: data.courseId ?? "",
      courseTitle: data.courseTitle ?? "",
      accessType: data.accessType ?? "",
      status: data.status ?? "pending",
    };
  });
  // Sort newest first by requestedAt if available
  list.sort((a, b) => b.id.localeCompare(a.id));
  return list;
}

export default function AdminPaymentsPage() {
  const [requests, setRequests] = useState<AccessRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<
    "all" | "pending" | "approved" | "rejected"
  >("pending");
  const [busyId, setBusyId] = useState<string | null>(null);

  async function loadRequests() {
    try {
      setRequests(await fetchRequests());
    } catch (err) {
      console.error(err);
      setError("Failed to load payment/access requests.");
    }
  }

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const list = await fetchRequests();
        if (active) setRequests(list);
      } catch (err) {
        console.error(err);
        if (active) setError("Failed to load payment/access requests.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  async function handleDecision(
    req: AccessRequest,
    decision: "approved" | "rejected"
  ) {
    setBusyId(req.id);
    setError("");
    try {
      // 1. Update accessRequests doc
      await updateDoc(doc(db, "accessRequests", req.id), {
        status: decision,
      });

      // 2. Update student's enrollment doc
      await updateDoc(
        doc(db, "users", req.uid, "enrollments", req.courseId),
        {
          status: decision,
        }
      );

      await loadRequests();
    } catch (err) {
      console.error(err);
      setError("Failed to update request status.");
    } finally {
      setBusyId(null);
    }
  }

  const filtered =
    filter === "all"
      ? requests
      : requests.filter((r) => r.status === filter);

  const pendingCount = requests.filter((r) => r.status === "pending").length;

  return (
    <div>
      <AdminPageHeader
        eyebrow="Access control"
        title="Payments & Access"
        description="Approve or reject student access requests."
        action={
          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label="Filter requests by status"
          >
            {(["pending", "approved", "rejected", "all"] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                aria-pressed={filter === f}
                className={cn(
                  filter === f ? "glass-chip-active" : "glass-chip"
                )}
              >
                <span className="capitalize">{f}</span>
                {f === "pending" && pendingCount > 0 && (
                  <span className="rounded-full bg-foreground/15 px-1.5 py-0.5 text-[10px] font-bold tabular-nums">
                    {pendingCount}
                  </span>
                )}
              </button>
            ))}
          </div>
        }
      />

      {error && (
        <p
          role="alert"
          className="glass-panel mb-4 flex items-center gap-2 border-danger/30 p-4 text-sm text-danger"
        >
          <CircleAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}

      {loading ? (
        <div className="glass-panel flex items-center gap-3 px-5 py-4 text-sm text-muted">
          <Loader2
            className="h-4 w-4 animate-spin text-primary"
            aria-hidden="true"
          />
          Loading requests...
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-panel px-6 py-10 text-center text-sm text-muted">
          No {filter} requests.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((req) => (
            <article
              key={req.id}
              className="glass-card flex flex-wrap items-center justify-between gap-4 p-4"
            >
              <div className="flex min-w-0 items-start gap-3.5">
                <span
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-foreground/15 bg-foreground/[0.06] text-primary"
                  aria-hidden="true"
                >
                  <UserRound className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="font-display text-sm font-semibold text-foreground">
                    {req.userName || "Student"}{" "}
                    <span className="font-sans text-xs font-normal text-muted">
                      ({req.userEmail})
                    </span>
                  </p>
                  <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-foreground/85">
                    <BookOpen
                      className="h-3.5 w-3.5 shrink-0 text-muted"
                      aria-hidden="true"
                    />
                    <span className="truncate">
                      Course: {req.courseTitle || req.courseId}
                    </span>
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] font-medium">
                    <span
                      className={cn(
                        "rounded-full border px-2.5 py-0.5 capitalize",
                        statusTone[req.status] ?? statusTone.pending
                      )}
                    >
                      {req.status}
                    </span>
                    {req.accessType && (
                      <span className="rounded-full border border-foreground/15 bg-foreground/[0.06] px-2.5 py-0.5 capitalize text-muted">
                        Type: {req.accessType}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {req.status === "pending" && (
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    disabled={busyId === req.id}
                    onClick={() => handleDecision(req, "approved")}
                    className="glass-btn-accent px-4 py-2.5 text-xs"
                  >
                    {busyId === req.id ? (
                      <Loader2
                        className="h-3.5 w-3.5 animate-spin"
                        aria-hidden="true"
                      />
                    ) : (
                      <CircleCheck
                        className="h-3.5 w-3.5"
                        aria-hidden="true"
                      />
                    )}
                    {busyId === req.id ? "..." : "Approve"}
                  </button>
                  <button
                    type="button"
                    disabled={busyId === req.id}
                    onClick={() => handleDecision(req, "rejected")}
                    className="glass-btn-danger px-4 py-2.5 text-xs"
                  >
                    <CircleX className="h-3.5 w-3.5" aria-hidden="true" />
                    Reject
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
