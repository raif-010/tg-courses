"use client";

import { useState } from "react";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
  sendPasswordResetEmail,
} from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { useRouter } from "next/navigation";

function getPostLoginPath() {
  const course = new URLSearchParams(window.location.search).get("course");
  return course ? `/courses/${encodeURIComponent(course)}` : "/";
}

export default function LoginPage() {
  const router = useRouter();

  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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
      let cred;
      if (isRegister) {
        cred = await createUserWithEmailAndPassword(auth, email, password);
      } else {
        cred = await signInWithEmailAndPassword(auth, email, password);
      }

      await ensureUserDoc(cred.user);
      router.push(getPostLoginPath());
    } catch (err: unknown) {
      const errorMessage =
        err instanceof Error ? err.message : "Something went wrong.";
      setError(errorMessage);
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
      router.push(getPostLoginPath());
    } catch (err: unknown) {
      const errorMessage =
        err instanceof Error ? err.message : "Google sign-in failed.";
      setError(errorMessage);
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
              <label className="block text-sm text-gray-300 mb-2">
                Email address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl bg-black/30 border border-white/15 px-4 py-3 outline-none focus:border-orange-400 transition"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-300 mb-2">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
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
            onClick={handleGoogleLogin}
            disabled={loading}
            className="w-full rounded-xl border border-white/20 bg-white/5 hover:bg-white/10 py-3 flex items-center justify-center gap-3 transition disabled:opacity-50"
          >
            <span className="font-bold text-lg">G</span>
            Continue with Google
          </button>

          {error && (
            <p className="mt-5 text-sm text-red-400 text-center break-words">
              {error}
            </p>
          )}

          {message && (
            <p className="mt-5 text-sm text-green-400 text-center">
              {message}
            </p>
          )}

          <p className="text-center text-sm text-gray-400 mt-7">
            {isRegister
              ? "Already have an account?"
              : "Don't have an account?"}{" "}
            <button
              onClick={() => {
                setIsRegister(!isRegister);
                setError("");
                setMessage("");
              }}
              className="text-orange-400 font-semibold hover:text-orange-300"
            >
              {isRegister ? "Log in" : "Sign up"}
            </button>
          </p>
        </div>

        <p className="text-center text-xs text-gray-600 mt-7">
          © 2026 TG Courses. All rights reserved.
        </p>
      </div>
    </main>
  );
}
