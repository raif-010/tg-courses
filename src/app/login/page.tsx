"use client";

import { Suspense, useEffect, useState } from "react";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
  sendPasswordResetEmail,
  onAuthStateChanged,
  signOut,
} from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { describeAuthError, isAuthErrorCode } from "@/lib/auth-errors";
import { useSiteSettings } from "@/components/settings-provider";
import { useRouter, useSearchParams } from "next/navigation";

const PROFILE_SYNC_TIMEOUT_MS = 2000;
const RESET_SENT_MESSAGE =
  "If an account exists for that email, a password reset link is on its way.";

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { settings } = useSiteSettings();
  const signupsEnabled = settings.access.signupsEnabled;
  const courseId = searchParams.get("course");
  const nextUrl = courseId ? `/courses/${encodeURIComponent(courseId)}` : "/";

  const [registerMode, setRegisterMode] = useState(false);
  const isRegister = registerMode && signupsEnabled;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) return;
      try {
        const snap = await getDoc(doc(db, "users", user.uid));
        if (snap.exists() && snap.data()?.suspended === true) {
          await signOut(auth);
          setError(
            "This account has been suspended. Contact support if you think this is a mistake."
          );
          return;
        }
        if (!snap.exists() && !signupsEnabled) {
          await signOut(auth);
          setError(
            settings.access.signupMessage ||
              "New sign-ups are paused right now."
          );
          return;
        }
      } catch (err) {
        // A profile read failure should not lock the student out of the site.
        console.warn("Could not check account status:", err);
      }
      router.replace(nextUrl);
    });
    return () => unsub();
  }, [
    router,
    nextUrl,
    signupsEnabled,
    settings.access.signupMessage,
  ]);

  async function ensureUserDoc(u: {
    uid: string;
    email: string | null;
    displayName: string | null;
  }) {
    try {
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
    } catch (err) {
      // A profile write failure must not undo a successful Firebase Auth sign-in.
      // The dashboard recreates a missing users/{uid} document on first load.
      console.warn("Could not sync user profile document:", err);
    }
  }

  async function finishSignIn(u: {
    uid: string;
    email: string | null;
    displayName: string | null;
  }) {
    // Navigation happens in the auth listener above, which also blocks
    // suspended accounts before they can reach a protected page.
    await Promise.race([ensureUserDoc(u), wait(PROFILE_SYNC_TIMEOUT_MS)]);
  }

  async function handleEmailAuth(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    const trimmedEmail = email.trim();

    try {
      const cred = isRegister
        ? await createUserWithEmailAndPassword(auth, trimmedEmail, password)
        : await signInWithEmailAndPassword(auth, trimmedEmail, password);

      await finishSignIn(cred.user);
    } catch (err: unknown) {
      setError(describeAuthError(err, "We couldn't sign you in. Try again."));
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
      await finishSignIn(cred.user);
    } catch (err: unknown) {
      setError(
        describeAuthError(
          err,
          "Google sign-in failed. Try again or log in with email and password."
        )
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotPassword() {
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError("Enter your email address first, then choose Forgot password.");
      return;
    }

    setError("");
    setMessage("");

    try {
      await sendPasswordResetEmail(auth, trimmedEmail);
      setMessage(RESET_SENT_MESSAGE);
    } catch (err: unknown) {
      if (isAuthErrorCode(err, "auth/user-not-found")) {
        setMessage(RESET_SENT_MESSAGE);
        return;
      }
      setError(
        describeAuthError(err, "Couldn't send the reset email. Try again.")
      );
    }
  }

  return (
    <main className="min-h-screen bg-[#080d0c] text-white flex items-center justify-center px-5 py-12">
      <div className="w-full max-w-md">
        <div className="text-center mb-9">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-white/10 border border-white/15 mb-5">
            <span className="text-2xl font-bold text-orange-400">TG</span>
          </div>

          <h1 className="text-3xl font-bold tracking-tight">
            Welcome to <span className="text-orange-400">TG Courses</span>
          </h1>

          <p className="text-gray-400 mt-3">
            Your learning journey starts here.
          </p>
        </div>

        <div className="rounded-3xl border border-white/10 bg-white/[0.04] backdrop-blur-xl p-7 shadow-2xl">
          <h2 className="text-2xl font-semibold mb-2">
            {isRegister ? "Create account" : "Welcome back"}
          </h2>

          <p className="text-sm text-gray-400 mb-7">
            {isRegister
              ? "Register to start learning with TG Courses."
              : "Log in to continue your learning journey."}
          </p>

          <form onSubmit={handleEmailAuth} className="space-y-5">
            <div>
              <label
                htmlFor="login-email"
                className="block text-sm text-gray-300 mb-2"
              >
                Email address
              </label>
              <input
                id="login-email"
                name="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl bg-black/30 border border-white/15 px-4 py-3 outline-none focus:border-orange-400 transition"
              />
            </div>
            <div>
              <label
                htmlFor="login-password"
                className="block text-sm text-gray-300 mb-2"
              >
                Password
              </label>
              <input
                id="login-password"
                name="password"
                type="password"
                required
                minLength={6}
                autoComplete={isRegister ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-xl bg-black/30 border border-white/15 px-4 py-3 outline-none focus:border-orange-400 transition"
              />
            </div>

            {!isRegister && (
              <div className="text-right">
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  className="text-sm text-orange-400 hover:text-orange-300"
                >
                  Forgot password?
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl border border-orange-400/40 bg-orange-400/10 hover:bg-orange-400/20 py-3 font-semibold text-orange-300 transition disabled:opacity-50"
            >
              {loading
                ? "Please wait..."
                : isRegister
                  ? "Create account"
                  : "Log in"}
            </button>
          </form>

          <div className="flex items-center gap-4 my-6">
            <div className="h-px bg-white/10 flex-1" />
            <span className="text-xs text-gray-500">OR CONTINUE WITH</span>
            <div className="h-px bg-white/10 flex-1" />
          </div>

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={loading}
            className="w-full rounded-xl border border-white/20 bg-white/5 hover:bg-white/10 py-3 flex items-center justify-center gap-3 transition disabled:opacity-50"
          >
            <span className="font-bold text-lg">G</span>
            Continue with Google
          </button>

          <div aria-live="polite">
            {error && (
              <p
                role="alert"
                className="mt-5 text-sm text-red-400 text-center break-words"
              >
                {error}
              </p>
            )}

            {message && (
              <p role="status" className="mt-5 text-sm text-green-400 text-center">
                {message}
              </p>
            )}
          </div>

          {signupsEnabled ? (
            <p className="text-center text-sm text-gray-400 mt-7">
              {isRegister
                ? "Already have an account?"
                : "Don't have an account?"}{" "}
              <button
                type="button"
                onClick={() => {
                  setRegisterMode(!registerMode);
                  setError("");
                  setMessage("");
                }}
                className="text-orange-400 font-semibold hover:text-orange-300"
              >
                {isRegister ? "Log in" : "Sign up"}
              </button>
            </p>
          ) : (
            <p className="mt-7 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-center text-sm leading-relaxed text-gray-400">
              {settings.access.signupMessage}
            </p>
          )}
        </div>

        <p className="text-center text-xs text-gray-600 mt-7">
          © 2026 TG Courses. All rights reserved.
        </p>
      </div>
    </main>
  );
}

function LoginFallback() {
  return (
    <main className="min-h-screen bg-[#080d0c] text-white flex items-center justify-center px-5 py-12">
      <p className="text-sm text-gray-400">Loading sign-in…</p>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginFallback />}>
      <LoginForm />
    </Suspense>
  );
}
