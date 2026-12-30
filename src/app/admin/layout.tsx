"use client";


import { Suspense, useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";

const navItems = [
  { href: "/admin", label: "📊 Dashboard" },
  { href: "/admin/banner", label: "🖼 Banner" },
  { href: "/admin/creators", label: "👤 Creators" },
  { href: "/admin/courses", label: "📚 Courses" },
  { href: "/admin/users", label: "🎓 Users" },
  { href: "/admin/payments", label: "💳 Payments" },
];

function AdminShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [checking, setChecking] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        router.replace("/login");
        return;
      }
      try {
        const snap = await getDoc(doc(db, "users", user.uid));
        if (snap.exists() && snap.data()?.role === "admin") {
          setIsAdmin(true);
        } else {
          router.replace("/");
        }
      } catch {
        router.replace("/");
      } finally {
        setChecking(false);
      }
    });
    return () => unsub();
  }, [router]);

  if (checking) {
    return (
      <main className="min-h-screen bg-[#020a08] text-white flex items-center justify-center">
        <p className="text-gray-400 text-sm">Checking admin access...</p>
      </main>
    );
  }

  if (!isAdmin) return null;

  return (
    <main className="min-h-screen bg-[#020a08] text-white">
      <div className="mx-auto max-w-[1500px] px-4 py-6 sm:px-8">
        <header className="mb-6 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <span className="text-3xl text-orange-400">⬡</span>
            <span className="text-xl font-extrabold">TG Courses Admin</span>
          </Link>
          <Link
            href="/"
            className="glass-button rounded-full px-4 py-2 text-sm"
          >
            ← Back to site
          </Link>
        </header>

        <div className="grid gap-6 md:grid-cols-[220px_1fr]">
          <aside className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
            <nav className="flex flex-col gap-1">
              {navItems.map((item) => {
                const active =
                  item.href === "/admin"
                    ? pathname === "/admin"
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`rounded-xl px-4 py-2.5 text-sm transition ${
                      active
                        ? "glass-button-orange font-bold"
                        : "glass-button"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </aside>

          <section>{children}</section>
        </div>
      </div>
    </main>
  );
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#020a08] text-white flex items-center justify-center">
          <p className="text-gray-400 text-sm">Checking admin access...</p>
        </main>
      }
    >
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
