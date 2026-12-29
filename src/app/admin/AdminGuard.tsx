"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";

export default function AdminGuard({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [state, setState] = useState<"loading" | "ok" | "denied">("loading");

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setState("denied");
        router.replace("/login");
        return;
      }
      try {
        const snap = await getDoc(doc(db, "users", user.uid));
        if (snap.exists() && snap.data()?.role === "admin") {
          setState("ok");
        } else {
          setState("denied");
          router.replace("/");
        }
      } catch (err) {
        console.error("Admin check failed:", err);
        setState("denied");
        router.replace("/");
      }
    });
    return () => unsub();
  }, [router]);

  return (
    <>
      {state === "loading" && (
        <p className="text-sm text-gray-400">Checking admin access...</p>
      )}

      {state === "denied" && (
        <div className="rounded-2xl border border-red-400/30 bg-red-500/10 p-6 text-sm text-red-300">
          Access denied. Redirecting...
        </div>
      )}

      <div className={state === "ok" ? undefined : "hidden"}>{children}</div>
    </>
  );
}