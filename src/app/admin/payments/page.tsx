"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { Check, RotateCcw, Search, Trash2, X } from "lucide-react";
import {
  AdminPanel,
  Badge,
  EmptyState,
  Notice,
  PageHeading,
  StatCard,
  btnDanger,
  btnPrimary,
  btnSecondary,
  inputClass,
} from "@/components/admin/ui";
import { auth, db } from "@/lib/firebase";
import { logAdminAction } from "@/lib/site-settings";

type RequestStatus = "pending" | "approved" | "rejected";

type AccessRequest = {
  id: string;
  uid: string;
  userEmail: string;
  userName: string;
  courseId: string;
  courseTitle: string;
  courseImage: string;
  accessType: string;
  status: RequestStatus;
  requestedAt: number;
  decidedAt: number;
  note: string;
};

const STATUS_TONE: Record<RequestStatus, "warning" | "success" | "danger"> = {
  pending: "warning",
  approved: "success",
  rejected: "danger",
};

function toMillis(value: unknown): number {
  if (typeof value === "number") return value;
  if (typeof value === "string") {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  const maybe = value as { toMillis?: () => number } | null;
  if (maybe && typeof maybe.toMillis === "function") return maybe.toMillis();
  return 0;
}

export default function AdminPaymentsPage() {
  const [requests, setRequests] = useState<AccessRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [filter, setFilter] = useState<
    "pending" | "approved" | "rejected" | "all"
  >("pending");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [noteFor, setNoteFor] = useState<string | null>(null);
  const [noteText, setNoteText] = useState("");

  const loadRequests = useCallback(async () => {
    setLoading(true);
    try {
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
          courseImage: data.courseImage ?? "",
          accessType: data.accessType ?? "",
          status:
            data.status === "approved" || data.status === "rejected"
              ? data.status
              : "pending",
          requestedAt: toMillis(data.requestedAt),
          decidedAt: toMillis(data.decidedAt),
          note: data.note ?? "",
        };
      });
      list.sort((a, b) => b.requestedAt - a.requestedAt);
      setRequests(list);
    } catch (err) {
      console.error(err);
      setError("Failed to load payment/access requests.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  async function handleDecision(
    req: AccessRequest,
    decision: "approved" | "rejected"
  ) {
    if (!req.uid || !req.courseId) {
      setError("This request is missing student or course details.");
      return;
    }

    setBusyId(req.id);
    setError("");
    setNotice("");
    try {
      const note = noteFor === req.id ? noteText.trim() : req.note;

      // Create the student's enrollment doc (or update it if it already
      // exists) first, so access opens only after the grant is recorded.
      await setDoc(
        doc(db, "users", req.uid, "enrollments", req.courseId),
        {
          courseId: req.courseId,
          courseTitle: req.courseTitle,
          ...(req.courseImage ? { courseImage: req.courseImage } : {}),
          accessType: req.accessType,
          status: decision,
          ...(note ? { note } : {}),
          decidedAt: serverTimestamp(),
        },
        { merge: true }
      );

      await updateDoc(doc(db, "accessRequests", req.id), {
        status: decision,
        ...(note ? { note } : {}),
        decidedBy: auth.currentUser?.email ?? "",
        decidedAt: serverTimestamp(),
      });

      await logAdminAction(
        decision === "approved" ? "Access approved" : "Access rejected",
        `${req.userEmail || req.userName} · ${req.courseTitle}`
      );

      setNotice(
        decision === "approved"
          ? `Approved access for ${req.userName || req.userEmail}.`
          : `Rejected the request from ${req.userName || req.userEmail}.`
      );
      setNoteFor(null);
      setNoteText("");
      await loadRequests();
    } catch (err) {
      console.error(err);
      setError("Failed to update request status.");
    } finally {
      setBusyId(null);
    }
  }

  async function resetToPending(req: AccessRequest) {
    setBusyId(req.id);
    setError("");
    setNotice("");
    try {
      await updateDoc(doc(db, "accessRequests", req.id), {
        status: "pending",
      });
      if (req.uid && req.courseId) {
        await setDoc(
          doc(db, "users", req.uid, "enrollments", req.courseId),
          { status: "pending" },
          { merge: true }
        );
      }
      await logAdminAction(
        "Access request reopened",
        `${req.userEmail || req.userName} · ${req.courseTitle}`
      );
      setNotice("Request moved back to pending.");
      await loadRequests();
    } catch (err) {
      console.error(err);
      setError("Failed to reopen the request.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(req: AccessRequest) {
    const ok = window.confirm(
      `Delete the access request from ${req.userName || req.userEmail} for “${req.courseTitle}”?`
    );
    if (!ok) return;

    setBusyId(req.id);
    setError("");
    setNotice("");
    try {
      await deleteDoc(doc(db, "accessRequests", req.id));
      await logAdminAction(
        "Access request deleted",
        `${req.userEmail || req.userName} · ${req.courseTitle}`
      );
      setNotice("Request deleted.");
      await loadRequests();
    } catch (err) {
      console.error(err);
      setError("Failed to delete the request.");
    } finally {
      setBusyId(null);
    }
  }

  const counts = useMemo(() => {
    const base = { pending: 0, approved: 0, rejected: 0 };
    for (const request of requests) base[request.status] += 1;
    return base;
  }, [requests]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return requests.filter((request) => {
      if (filter !== "all" && request.status !== filter) return false;
      if (!q) return true;
      return (
        request.userName.toLowerCase().includes(q) ||
        request.userEmail.toLowerCase().includes(q) ||
        request.courseTitle.toLowerCase().includes(q)
      );
    });
  }, [requests, filter, search]);

  return (
    <div>
      <PageHeading
        title="Access requests"
        description="Approve or reject paid and approval-only course requests. Approving opens the course for that student straight away."
      />

      {(error || notice) && (
        <div className="mb-4 space-y-2">
          {error && <Notice tone="danger">{error}</Notice>}
          {notice && !error && <Notice tone="success">{notice}</Notice>}
        </div>
      )}

      <div className="mb-5 grid grid-cols-3 gap-4">
        <StatCard label="Pending" value={counts.pending} />
        <StatCard label="Approved" value={counts.approved} />
        <StatCard label="Rejected" value={counts.rejected} />
      </div>

      <AdminPanel
        title={`Requests · ${filtered.length} of ${requests.length}`}
        description="Filter by status, or search for a student or course."
        actions={
          <div className="flex flex-wrap gap-2">
            {(["pending", "approved", "rejected", "all"] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                aria-pressed={filter === f}
                className={
                  filter === f
                    ? `${btnPrimary} capitalize`
                    : `${btnSecondary} capitalize`
                }
              >
                {f}
              </button>
            ))}
          </div>
        }
      >
        <div className="relative max-w-sm">
          <label htmlFor="request-search" className="sr-only">
            Search requests
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35"
            aria-hidden="true"
          />
          <input
            id="request-search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search student or course"
            className={`${inputClass} pl-9`}
          />
        </div>

        <div className="mt-4">
          {loading ? (
            <div className="space-y-2">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-24 animate-pulse rounded-2xl border border-white/10 bg-white/[0.03]"
                />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState
              title={
                requests.length === 0
                  ? "No access requests yet"
                  : `No ${filter === "all" ? "" : `${filter} `}requests`
              }
              description={
                requests.length === 0
                  ? "When a student asks for a paid or approval-only course it lands here."
                  : "Try another filter or clear the search box."
              }
            />
          ) : (
            <ul className="space-y-2">
              {filtered.map((req) => {
                const busy = busyId === req.id;
                const noteOpen = noteFor === req.id;
                return (
                  <li
                    key={req.id}
                    className="rounded-2xl border border-white/10 bg-black/20 p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-[13.5px] font-bold text-white">
                            {req.userName || "Student"}
                          </p>
                          <Badge tone={STATUS_TONE[req.status]}>
                            {req.status}
                          </Badge>
                          {req.accessType && (
                            <Badge tone="neutral">{req.accessType}</Badge>
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-[12px] text-mist">
                          {req.userEmail || "No email"}
                        </p>
                        <p className="mt-1 text-[12px] font-medium text-white/80">
                          {req.courseTitle || "Unknown course"}
                        </p>
                        <p className="mt-1 text-[11.5px] text-white/40">
                          {req.requestedAt
                            ? `Requested ${new Date(req.requestedAt).toLocaleString()}`
                            : "Request date unknown"}
                          {req.decidedAt
                            ? ` · Decided ${new Date(req.decidedAt).toLocaleString()}`
                            : ""}
                        </p>
                        {req.note && (
                          <p className="mt-2 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-[11.5px] leading-relaxed text-white/70">
                            Note: {req.note}
                          </p>
                        )}
                      </div>

                      <div className="flex shrink-0 flex-wrap gap-2">
                        {req.status === "pending" ? (
                          <>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleDecision(req, "approved")}
                              className={btnPrimary}
                            >
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              {busy ? "Working…" : "Approve"}
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleDecision(req, "rejected")}
                              className={btnDanger}
                            >
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                              Reject
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => resetToPending(req)}
                            className={btnSecondary}
                          >
                            <RotateCcw
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            Reopen
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            if (noteOpen) {
                              setNoteFor(null);
                              setNoteText("");
                            } else {
                              setNoteFor(req.id);
                              setNoteText(req.note);
                            }
                          }}
                          aria-expanded={noteOpen}
                          className={btnSecondary}
                        >
                          {noteOpen ? "Close note" : req.note ? "Edit note" : "Add note"}
                        </button>

                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleDelete(req)}
                          aria-label={`Delete request from ${req.userName || req.userEmail}`}
                          className={btnDanger}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {noteOpen && (
                      <div className="mt-3">
                        <label
                          htmlFor={`note-${req.id}`}
                          className="mb-1.5 block text-[11.5px] font-semibold uppercase tracking-[0.12em] text-white/55"
                        >
                          Note for the student (optional)
                        </label>
                        <textarea
                          id={`note-${req.id}`}
                          rows={2}
                          value={noteText}
                          onChange={(e) => setNoteText(e.target.value)}
                          maxLength={280}
                          placeholder="e.g. Payment confirmed via bKash"
                          className={`${inputClass} resize-y leading-relaxed`}
                        />
                        <p className="mt-1.5 text-[11.5px] text-white/40">
                          Approve or reject again to save the note with the
                          decision.
                        </p>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </AdminPanel>
    </div>
  );
}
