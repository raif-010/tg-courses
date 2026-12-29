"use client";

import Link from "next/link";
import {
  CircleAlert,
  Clock3,
  LayoutDashboard,
  Loader2,
  Send,
  ShieldCheck,
} from "lucide-react";
import type { Course } from "@/lib/types";
import { cn } from "@/lib/utils";

export type GateState = "needs-request" | "pending" | "rejected";

type AccessGateProps = {
  state: GateState;
  course: Course;
  lessonCount: number;
  accessType?: string;
  requesting: boolean;
  error: string;
  onRequest: () => void;
};

export default function AccessGate({
  state,
  course,
  lessonCount,
  accessType,
  requesting,
  error,
  onRequest,
}: AccessGateProps) {
  const isPending = state === "pending";
  const isRejected = state === "rejected";

  const description = isPending
    ? "Your request is waiting for admin approval. Once it is approved, every lesson in this course unlocks here."
    : isRejected
      ? "Your previous access request was not approved. If you believe this is a mistake, you can send a new request for review."
      : course.access === "paid"
        ? "This is a paid course. Send an access request and an admin will confirm your enrollment — once approved, all lessons unlock here."
        : "This course is available by approval. Send a request and an admin will review it — once approved, all lessons unlock here.";

  const effectiveAccessType = accessType || course.access;

  return (
    <div className="glass-panel reveal mx-auto w-full max-w-2xl p-6 text-center sm:p-8">
      <span
        className={cn(
          "mx-auto grid h-14 w-14 place-items-center rounded-2xl border",
          isPending
            ? "border-primary/40 bg-primary/15 text-primary"
            : isRejected
              ? "border-danger/35 bg-danger/15 text-danger"
              : "border-accent/35 bg-accent/15 text-accent"
        )}
        aria-hidden="true"
      >
        {isPending ? (
          <Clock3 className="h-6 w-6" />
        ) : isRejected ? (
          <CircleAlert className="h-6 w-6" />
        ) : (
          <ShieldCheck className="h-6 w-6" />
        )}
      </span>

      <h2 className="mt-4 font-display text-2xl font-bold tracking-tight text-foreground text-balance">
        {isPending
          ? "Access request pending"
          : isRejected
            ? "Access not approved"
            : "Request access to this course"}
      </h2>

      <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-muted text-pretty">
        {description}
      </p>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-[11px] font-medium text-muted">
        {lessonCount > 0 && (
          <span className="rounded-full border border-foreground/15 bg-foreground/[0.06] px-2.5 py-1">
            {lessonCount} {lessonCount === 1 ? "lesson" : "lessons"} inside
          </span>
        )}
        {!isPending && (
          <span className="rounded-full border border-foreground/15 bg-foreground/[0.06] px-2.5 py-1 capitalize">
            Request type: {effectiveAccessType}
          </span>
        )}
      </div>

      <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
        {isPending ? (
          <>
            <Link
              href="/dashboard"
              className="glass-btn-primary w-full px-6 py-3.5 sm:w-auto"
            >
              <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
              Go to dashboard
            </Link>
            <Link
              href="/#courses"
              className="glass-btn w-full px-6 py-3.5 sm:w-auto"
            >
              Browse other courses
            </Link>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={onRequest}
              disabled={requesting}
              className="glass-btn-primary w-full px-6 py-3.5 sm:w-auto"
            >
              {requesting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="h-4 w-4" aria-hidden="true" />
              )}
              {requesting
                ? "Sending request..."
                : isRejected
                  ? "Request access again"
                  : "Request access"}
            </button>
            <Link
              href={isRejected ? "/dashboard" : "/#courses"}
              className="glass-btn w-full px-6 py-3.5 sm:w-auto"
            >
              {isRejected ? "Go to dashboard" : "Browse other courses"}
            </Link>
          </>
        )}
      </div>

      {error && (
        <p
          role="alert"
          className="mt-4 flex items-center justify-center gap-2 text-sm text-danger"
        >
          <CircleAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}

      {!isPending && (
        <p className="mt-4 text-xs leading-relaxed text-muted">
          You can track the status of your request anytime from your student
          dashboard.
        </p>
      )}
    </div>
  );
}
