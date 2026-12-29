"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { CircleAlert, Loader2 } from "lucide-react";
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
        <div className="glass-panel flex items-center gap-3 px-5 py-4 text-sm text-muted">
          <Loader2
            className="h-4 w-4 animate-spin text-primary"
            aria-hidden="true"
          />
          Checking admin access...
        </div>
      )}

      {state === "denied" && (
        <div
          role="alert"
          className="glass-panel flex items-center gap-3 border-danger/30 p-6 text-sm text-danger"
        >
          <CircleAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
          Access denied. Redirecting...
        </div>
      )}

      <div className={state === "ok" ? undefined : "hidden"}>{children}</div>
    </>
  );
}
