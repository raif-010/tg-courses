"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import {
  collection,
  doc,
  getCountFromServer,
  getDoc,
  query,
  where,
} from "firebase/firestore";
import {
  BookOpen,
  CreditCard,
  ExternalLink,
  GraduationCap,
  History,
  Images,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  UserRound,
  UsersRound,
  X,
  type LucideIcon,
} from "lucide-react";
import { auth, db } from "@/lib/firebase";

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: "pending";
};

const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: "Overview",
    items: [
      { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
      { href: "/admin/activity", label: "Activity log", icon: History },
    ],
  },
  {
    title: "Content",
    items: [
      { href: "/admin/courses", label: "Courses", icon: BookOpen },
      { href: "/admin/banner", label: "Hero banners", icon: Images },
      { href: "/admin/creators", label: "Creators", icon: UsersRound },
    ],
  },
  {
    title: "Students",
    items: [
      { href: "/admin/users", label: "Users", icon: GraduationCap },
      {
        href: "/admin/payments",
        label: "Access requests",
        icon: CreditCard,
        badge: "pending",
      },
    ],
  },
  {
    title: "System",
    items: [{ href: "/admin/settings", label: "Site settings", icon: Settings }],
  },
];

function isActive(pathname: string, href: string) {
  return href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();

  const [checking, setChecking] = useState(true);
  const [allowed, setAllowed] = useState(false);
  const [adminEmail, setAdminEmail] = useState("");
  const [pendingCount, setPendingCount] = useState<number | null>(null);
  const [navOpen, setNavOpen] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        router.replace("/login");
        return;
      }
      try {
        const snap = await getDoc(doc(db, "users", user.uid));
        if (snap.exists() && snap.data()?.role === "admin") {
          setAdminEmail(user.email ?? "");
          setAllowed(true);
        } else {
          setAllowed(false);
          router.replace("/");
        }
      } catch (err) {
        console.error("Admin access check failed:", err);
        setAllowed(false);
        router.replace("/");
      } finally {
        setChecking(false);
      }
    });
    return () => unsubscribe();
  }, [router]);

  const loadPending = useCallback(async () => {
    try {
      const snap = await getCountFromServer(
        query(
          collection(db, "accessRequests"),
          where("status", "==", "pending")
        )
      );
      setPendingCount(snap.data().count);
    } catch {
      setPendingCount(null);
    }
  }, []);

  useEffect(() => {
    if (!allowed) return;
    loadPending();
  }, [allowed, loadPending, pathname]);

  useEffect(() => {
    if (!navOpen) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setNavOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [navOpen]);

  async function handleSignOut() {
    try {
      await signOut(auth);
    } finally {
      router.replace("/login");
    }
  }

  const nav = (
    <nav aria-label="Admin sections" className="flex flex-1 flex-col gap-5">
      {NAV_GROUPS.map((group) => (
        <div key={group.title}>
          <p className="px-3 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-white/35">
            {group.title}
          </p>
          <ul className="mt-2 space-y-0.5">
            {group.items.map((item) => {
              const active = isActive(pathname, item.href);
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setNavOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                      active
                        ? "bg-white/[0.09] text-white"
                        : "text-white/60 hover:bg-white/[0.05] hover:text-white"
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${active ? "text-brand" : ""}`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{item.label}</span>
                    {item.badge === "pending" &&
                      pendingCount !== null &&
                      pendingCount > 0 && (
                        <span className="ml-auto rounded-full bg-brand px-1.5 py-0.5 text-[10px] font-bold leading-none text-[color:var(--brand-ink)]">
                          {pendingCount}
                        </span>
                      )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  const sidebarFooter = (
    <div className="mt-4 space-y-2 border-t border-white/10 pt-4">
      <div className="flex items-center gap-2.5 px-1">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/[0.07] text-white/70">
          <UserRound className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-[12px] font-semibold text-white">
            {adminEmail || "Admin"}
          </p>
          <p className="text-[10.5px] uppercase tracking-[0.12em] text-white/40">
            Administrator
          </p>
        </div>
      </div>
      <Link
        href="/"
        className="flex items-center gap-2 rounded-xl px-3 py-2 text-[12.5px] font-medium text-white/60 transition hover:bg-white/[0.05] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        <ExternalLink className="h-4 w-4" aria-hidden="true" />
        View site
      </Link>
      <button
        type="button"
        onClick={handleSignOut}
        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-[12.5px] font-medium text-white/60 transition hover:bg-white/[0.05] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        <LogOut className="h-4 w-4" aria-hidden="true" />
        Sign out
      </button>
    </div>
  );

  return (
    <main className="min-h-screen bg-night text-white">
      {(checking || !allowed) && (
        <div className="flex min-h-screen items-center justify-center px-6">
          <p className="text-sm text-mist">
            {checking
              ? "Checking admin access…"
              : "Access denied. Redirecting…"}
          </p>
        </div>
      )}

      <div
        className={`mx-auto flex max-w-[1500px] gap-6 px-4 py-4 sm:px-6 sm:py-6 ${
          allowed ? "" : "hidden"
        }`}
      >
        <aside className="sticky top-6 hidden h-[calc(100vh-3rem)] w-[238px] shrink-0 flex-col overflow-y-auto rounded-2xl border border-white/10 bg-white/[0.025] p-3 md:flex">
          <Link
            href="/admin"
            className="mb-5 flex items-center gap-2.5 rounded-xl px-2 py-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand text-[15px] font-black text-[color:var(--brand-ink)]">
              TG
            </span>
            <span className="min-w-0">
              <span className="block text-[13.5px] font-bold leading-tight">
                Admin console
              </span>
              <span className="block text-[11px] text-white/45">
                TG Courses
              </span>
            </span>
          </Link>
          {nav}
          {sidebarFooter}
        </aside>

        <div className="min-w-0 flex-1">
          <div className="mb-5 flex items-center justify-between gap-3 md:hidden">
            <Link
              href="/admin"
              className="flex items-center gap-2 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand text-[14px] font-black text-[color:var(--brand-ink)]">
                TG
              </span>
              <span className="text-[14px] font-bold">Admin</span>
            </Link>
            <button
              type="button"
              onClick={() => setNavOpen(true)}
              aria-label="Open admin menu"
              aria-expanded={navOpen}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-3.5 py-2 text-[12.5px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
              Menu
              {pendingCount !== null && pendingCount > 0 && (
                <span className="rounded-full bg-brand px-1.5 py-0.5 text-[10px] font-bold leading-none text-[color:var(--brand-ink)]">
                  {pendingCount}
                </span>
              )}
            </button>
          </div>

          {children}
        </div>
      </div>

      {navOpen && (
        <div className="fixed inset-0 z-[95] md:hidden">
          <button
            type="button"
            aria-label="Close admin menu"
            onClick={() => setNavOpen(false)}
            className="absolute inset-0 h-full w-full cursor-default bg-black/70 backdrop-blur-sm"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Admin navigation"
            className="absolute inset-y-0 left-0 flex w-[270px] max-w-[85vw] flex-col overflow-y-auto border-r border-white/10 bg-coal p-4"
          >
            <div className="mb-4 flex items-center justify-between">
              <span className="text-[13.5px] font-bold">Admin console</span>
              <button
                type="button"
                onClick={() => setNavOpen(false)}
                aria-label="Close admin menu"
                className="grid h-8 w-8 place-items-center rounded-full border border-white/12 bg-white/[0.05] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            {nav}
            {sidebarFooter}
          </div>
        </div>
      )}
    </main>
  );
}
