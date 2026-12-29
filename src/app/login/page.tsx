"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
} from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import {
  ArrowLeft,
  AtSign,
  CheckCircle2,
  CircleAlert,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Loader2,
} from "lucide-react";
import { auth, db } from "@/lib/firebase";
import Brand from "@/components/ui/Brand";
import CopyrightYear from "@/components/ui/CopyrightYear";

const perks = [
  "HSC, SSC and Admission courses in one place",
  "Structured video lessons from expert creators",
  "Progress tracking that follows every device",
];

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const courseParam = searchParams.get("course");
  const nextUrl = courseParam
    ? `/courses/${encodeURIComponent(courseParam)}`
    : "/";

  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function ensureUserDoc(u: {
    uid: string;
    email: string | null;
    displayName: string | null;
  }) {
    const ref = doc(db, "users", u.uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        email: u.email ?? "",
        displayName: u.displayName ?? u.email?.split("@")[0] ?? "Student",
        role: "student",
        createdAt: new Date().toISOString(),
      });
    }
  }

  async function handleEmailAuth(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    try {
      const cred = isRegister
        ? await createUserWithEmailAndPassword(auth, email, password)
        : await signInWithEmailAndPassword(auth, email, password);

      await ensureUserDoc(cred.user);
      router.replace(nextUrl);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleLogin() {
    setError("");
    setMessage("");
    setLoading(true);

    try {
      const provider = new GoogleAuthProvider();
      const cred = await signInWithPopup(auth, provider);
      await ensureUserDoc(cred.user);
      router.replace(nextUrl);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Google sign-in failed.");
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotPassword() {
    if (!email) {
      setError("Please enter your email address first.");
      return;
    }

    setError("");
    setMessage("");

    try {
      await sendPasswordResetEmail(auth, email);
      setMessage("Password reset email sent. Check your inbox.");
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Could not send reset email."
      );
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 py-6 sm:px-6 lg:py-8">
      <div className="flex items-center justify-between gap-3 lg:hidden">
        <Brand />
        <Link href="/" className="glass-btn px-4 py-2.5 text-[13px]">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Home
        </Link>
      </div>

      <div className="mt-6 grid flex-1 items-center gap-6 lg:mt-0 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10">
        <section
          aria-label="Why learn with TG Courses"
          className="glass-panel relative hidden overflow-hidden p-2 lg:block"
        >
          <div className="relative min-h-[660px] overflow-hidden rounded-[1.15rem]">
            <img
              src="https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1400&q=80"
              alt=""
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div
              className="absolute inset-0 bg-linear-to-t from-background via-background/80 to-background/25"
              aria-hidden="true"
            />

            <div className="relative flex h-full min-h-[660px] flex-col justify-between gap-10 p-8 xl:p-10">
              <Brand />

              <div>
                <p className="font-display text-xs font-semibold uppercase tracking-[0.22em] text-primary">
                  TG Courses membership
                </p>
                <p className="mt-3 font-display text-3xl font-extrabold leading-tight tracking-tight text-foreground text-balance xl:text-4xl">
                  Everything you need to{" "}
                  <span className="text-primary">learn, practice and grow</span>
                  .
                </p>
                <ul className="mt-6 space-y-3">
                  {perks.map((perk) => (
                    <li
                      key={perk}
                      className="flex items-start gap-3 text-sm leading-relaxed text-foreground/85"
                    >
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                        aria-hidden="true"
                      />
                      {perk}
                    </li>
                  ))}
                </ul>
              </div>

              <p className="font-display text-xs font-semibold uppercase tracking-[0.24em] text-muted">
                Learn • Grow • Succeed
              </p>
            </div>
          </div>
        </section>

        <div className="mx-auto w-full max-w-md lg:max-w-none">
          <Link
            href="/"
            className="mb-4 hidden items-center gap-2 text-sm text-muted transition-colors hover:text-foreground lg:inline-flex"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to home
          </Link>

          <div className="glass-panel reveal p-5 sm:p-7">
            <p className="font-display text-xs font-semibold uppercase tracking-[0.22em] text-primary">
              TG Courses account
            </p>
            <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-foreground sm:text-[1.7rem]">
              {isRegister ? "Create account" : "Welcome back"}
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">
              {isRegister
                ? "Register to start learning with TG Courses."
                : "Log in to continue your learning journey."}
            </p>

            {courseParam && (
              <div className="mt-5 flex items-start gap-3 rounded-2xl border border-primary/30 bg-primary/10 px-4 py-3">
                <GraduationCap
                  className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <p className="text-sm leading-relaxed text-foreground">
                  Log in or create an account to continue to your course.
                </p>
              </div>
            )}

            <form onSubmit={handleEmailAuth} className="mt-6 space-y-5">
              <div>
                <label htmlFor="login-email" className="field-label">
                  Email address
                </label>
                <div className="relative">
                  <AtSign
                    className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                    aria-hidden="true"
                  />
                  <input
                    id="login-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    autoComplete="email"
                    className="glass-input pl-11"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="login-password" className="field-label">
                  Password
                </label>
                <div className="relative">
                  <KeyRound
                    className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                    aria-hidden="true"
                  />
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    autoComplete={
                      isRegister ? "new-password" : "current-password"
                    }
                    className="glass-input pl-11 pr-12"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                    className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full text-muted transition-colors hover:text-foreground"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {!isRegister && (
                <div className="text-right">
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    className="text-sm font-medium text-primary transition-colors hover:text-foreground"
                  >
                    Forgot password?
                  </button>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="glass-btn-primary w-full py-3.5 text-[0.95rem]"
              >
                {loading && (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                )}
                {loading
                  ? "Please wait..."
                  : isRegister
                    ? "Create account"
                    : "Log in"}
              </button>
            </form>

            <div className="my-6 flex items-center gap-4">
              <div className="h-px flex-1 bg-foreground/10" aria-hidden="true" />
              <span className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted">
                or continue with
              </span>
              <div className="h-px flex-1 bg-foreground/10" aria-hidden="true" />
            </div>

            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={loading}
              className="glass-btn w-full py-3.5"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.96-1.07 7.95-2.9l-3.88-3.01c-1.08.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09A12 12 0 0 0 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.27 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.37-2.28V6.63H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.37l3.98-3.09Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.63l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75Z"
                />
              </svg>
              Continue with Google
            </button>

            {error && (
              <p
                role="alert"
                className="mt-5 flex items-start justify-center gap-2 text-center text-sm text-danger break-words"
              >
                <CircleAlert
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                {error}
              </p>
            )}

            {message && (
              <p
                role="status"
                className="mt-5 flex items-start justify-center gap-2 text-center text-sm text-accent"
              >
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                {message}
              </p>
            )}

            <p className="mt-7 text-center text-sm text-muted">
              {isRegister
                ? "Already have an account?"
                : "Don't have an account?"}{" "}
              <button
                type="button"
                onClick={() => {
                  setIsRegister(!isRegister);
                  setError("");
                  setMessage("");
                }}
                className="font-semibold text-primary transition-colors hover:text-foreground"
              >
                {isRegister ? "Log in" : "Sign up"}
              </button>
            </p>
          </div>

          <p className="mt-5 text-center text-xs text-muted">
            © <CopyrightYear /> TG Courses. All rights reserved.
          </p>
        </div>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="grid min-h-screen place-items-center">
          <Loader2
            className="h-6 w-6 animate-spin text-primary"
            aria-label="Loading"
          />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
