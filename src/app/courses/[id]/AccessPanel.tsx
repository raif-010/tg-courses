"use client";

import Link from "next/link";

export type GateState = "sign-in" | "needs-request" | "pending" | "rejected";

type AccessPanelProps = {
  state: GateState;
  courseId: string;
  accessType: "free" | "paid" | "approval";
  lessonCount: number;
  requesting: boolean;
  error: string;
  onRequest: () => void;
};

const labelStyles: Record<GateState, string> = {
  "sign-in": "border-white/20 bg-white/[0.06] text-gray-200",
  "needs-request": "border-orange-400/40 bg-orange-500/10 text-orange-300",
  pending: "border-yellow-400/30 bg-yellow-500/10 text-yellow-300",
  rejected: "border-red-400/30 bg-red-500/10 text-red-300",
};

export default function AccessPanel({
  state,
  courseId,
  accessType,
  lessonCount,
  requesting,
  error,
  onRequest,
}: AccessPanelProps) {
  const isPending = state === "pending";
  const isRejected = state === "rejected";
  const isSignIn = state === "sign-in";

  const label = isSignIn
    ? "Sign in required"
    : isPending
      ? "Request pending"
      : isRejected
        ? "Not approved"
        : accessType === "paid"
          ? "Paid course"
          : "Approval required";

  const title = isSignIn
    ? "Sign in to start this course"
    : isPending
      ? "Access request pending"
      : isRejected
        ? "Access not approved"
        : "Request access to this course";

  const description = isSignIn
    ? "Log in with your TG Courses account to open lessons, request access, and keep your progress saved."
    : isPending
      ? "Your request is waiting for admin approval. Once it is approved, every lesson in this course unlocks here."
      : isRejected
        ? "Your previous access request was not approved. If you believe this is a mistake, you can send a new request for review."
        : accessType === "paid"
          ? "This is a paid course. Send an access request and an admin will confirm your enrollment — once approved, all lessons unlock here."
          : "This course is available by approval. Send a request and an admin will review it — once approved, all lessons unlock here.";

  const loginHref = `/login?course=${encodeURIComponent(courseId)}`;

  return (
    <div className="mx-auto w-full max-w-2xl rounded-[24px] border border-white/15 bg-gradient-to-b from-emerald-900/30 to-black/70 p-6 text-center shadow-lg backdrop-blur-xl sm:p-8">
      <span
        className={`inline-block rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-wide ${labelStyles[state]}`}
      >
        {label}
      </span>

      <h2 className="mt-4 text-2xl font-bold tracking-tight text-balance">
        {title}
      </h2>

      <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-gray-400 text-pretty">
        {description}
      </p>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-[11px] font-medium text-gray-300">
        {lessonCount > 0 && (
          <span className="rounded-full border border-white/15 bg-white/[0.05] px-2.5 py-1">
            {lessonCount} {lessonCount === 1 ? "lesson" : "lessons"} inside
          </span>
        )}
        {!isPending && !isSignIn && (
          <span className="rounded-full border border-white/15 bg-white/[0.05] px-2.5 py-1 capitalize">
            Request type: {accessType}
          </span>
        )}
      </div>

      <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
        {isSignIn ? (
          <Link
            href={loginHref}
            className="glass-button-orange w-full rounded-full px-6 py-3 text-sm font-bold sm:w-auto"
          >
            Log in to continue
          </Link>
        ) : isPending ? (
          <>
            <Link
              href="/dashboard"
              className="glass-button-orange w-full rounded-full px-6 py-3 text-sm font-bold sm:w-auto"
            >
              Go to dashboard
            </Link>
            <Link
              href="/#courses"
              className="glass-button w-full rounded-full px-6 py-3 text-sm font-semibold sm:w-auto"
            >
              Browse other courses
            </Link>
          </>
        ) : (
          <button
            type="button"
            onClick={onRequest}
            disabled={requesting}
            className="glass-button-orange w-full rounded-full px-6 py-3 text-sm font-bold disabled:opacity-50 sm:w-auto"
          >
            {requesting
              ? "Sending request..."
              : isRejected
                ? "Request access again"
                : "Send access request"}
          </button>
        )}
      </div>

      {error && (
        <p role="alert" className="mt-4 text-sm text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
