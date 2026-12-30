"use client";

import { useEffect, useState } from "react";
import { collection, getDocs, doc, writeBatch } from "firebase/firestore";
import { db } from "@/lib/firebase";

type AccessRequest = {
  id: string;
  uid: string;
  userEmail: string;
  userName: string;
  courseId: string;
  courseTitle: string;
  accessType: string;
  status: "pending" | "approved" | "rejected";
};

export default function AdminPaymentsPage() {
  const [requests, setRequests] = useState<AccessRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<"all" | "pending" | "approved" | "rejected">("pending");
  const [busyId, setBusyId] = useState<string | null>(null);

  async function loadRequests() {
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
          accessType: data.accessType ?? "",
          status: data.status ?? "pending",
        };
      });
      // Sort newest first by requestedAt if available
      list.sort((a, b) => b.id.localeCompare(a.id));
      setRequests(list);
    } catch (err) {
      console.error(err);
      setError("Failed to load payment/access requests.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRequests();
  }, []);

  async function handleDecision(req: AccessRequest, decision: "approved" | "rejected") {
    setBusyId(req.id);
    setError("");
    try {
      const batch = writeBatch(db);

      batch.update(doc(db, "accessRequests", req.id), {
        status: decision,
      });

      batch.set(
        doc(db, "users", req.uid, "enrollments", req.courseId),
        {
          courseTitle: req.courseTitle,
          accessType: req.accessType,
          status: decision,
        },
        { merge: true }
      );

      await batch.commit();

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
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold mb-1">Payments & Access</h1>
          <p className="text-sm text-gray-400">
            Approve or reject student access requests.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(["pending", "approved", "rejected", "all"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`rounded-full px-4 py-1.5 text-xs capitalize ${
                filter === f ? "glass-button-orange font-bold" : "glass-button"
              }`}
            >
              {f}
              {f === "pending" && pendingCount > 0 && (
                <span className="ml-1.5 rounded-full bg-orange-500 px-1.5 text-[10px] text-white">
                  {pendingCount}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <p className="mb-4 text-sm text-red-400">{error}</p>
      )}

      {loading ? (
        <p className="text-sm text-gray-400">Loading requests...</p>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-white/[0.04] py-10 text-center text-sm text-gray-400">
          No {filter} requests.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((req) => (
            <div
              key={req.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.04] p-4"
            >
              <div className="min-w-0">
                <p className="text-sm font-bold">
                  {req.userName}{" "}
                  <span className="text-xs font-normal text-gray-400">
                    ({req.userEmail})
                  </span>
                </p>
                <p className="text-xs text-orange-300 mt-0.5">
                  Course: {req.courseTitle}
                </p>
                <p className="text-[11px] text-gray-400 mt-1">
                  Type: {req.accessType} • Status:{" "}
                  <span
                    className={
                      req.status === "pending"
                        ? "text-yellow-400"
                        : req.status === "approved"
                        ? "text-emerald-400"
                        : "text-red-400"
                    }
                  >
                    {req.status}
                  </span>
                </p>
              </div>

              {req.status === "pending" && (
                <div className="flex shrink-0 gap-2">
                  <button
                    disabled={busyId === req.id}
                    onClick={() => handleDecision(req, "approved")}
                    className="rounded-full border border-emerald-400/40 bg-emerald-500/20 px-4 py-1.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/30 disabled:opacity-50"
                  >
                    {busyId === req.id ? "..." : "Approve"}
                  </button>
                  <button
                    disabled={busyId === req.id}
                    onClick={() => handleDecision(req, "rejected")}
                    className="rounded-full border border-red-400/40 bg-red-500/10 px-4 py-1.5 text-xs text-red-300 hover:bg-red-500/20 disabled:opacity-50"
                  >
                    Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
