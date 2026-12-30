"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { useEffect, useState } from "react";
import { Wrench } from "lucide-react";
import { auth, db } from "@/lib/firebase";
import { useSiteSettings } from "@/components/settings-provider";

export default function MaintenanceGate() {
  const { settings, ready } = useSiteSettings();
  const pathname = usePathname();
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkedAdmin, setCheckedAdmin] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setIsAdmin(false);
        setCheckedAdmin(true);
        return;
      }
      try {
        const snap = await getDoc(doc(db, "users", user.uid));
        setIsAdmin(snap.exists() && snap.data()?.role === "admin");
      } catch {
        setIsAdmin(false);
      } finally {
        setCheckedAdmin(true);
      }
    });
    return () => unsubscribe();
  }, []);

  const exemptPath =
    pathname?.startsWith("/admin") || pathname?.startsWith("/login");

  if (
    !ready ||
    !settings.maintenance.enabled ||
    isAdmin ||
    exemptPath ||
    !checkedAdmin
  ) {
    return null;
  }

  return (
    <div
      role="alertdialog"
      aria-live="assertive"
      aria-label="Site maintenance"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-night px-5 py-10 text-center"
    >
      <div className="w-full max-w-md">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-white/10 bg-white/[0.04] text-brand">
          <Wrench className="h-6 w-6" aria-hidden="true" />
        </span>
        <h1 className="mt-5 text-2xl font-bold text-white text-balance">
          {settings.brand.name} is under maintenance
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-mist text-pretty">
          {settings.maintenance.message.trim() ||
            "Please check back in a few minutes."}
        </p>
        <Link
          href="/login"
          className="mt-6 inline-flex items-center justify-center rounded-full border border-white/15 bg-white/5 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          Admin sign in
        </Link>
      </div>
    </div>
  );
}
