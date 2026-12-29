"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import {
  BookOpen,
  CreditCard,
  GraduationCap,
  Home,
  Image as ImageIcon,
  LayoutDashboard,
  Loader2,
  Menu,
  UsersRound,
  X,
  type LucideIcon,
} from "lucide-react";
import { auth, db } from "@/lib/firebase";
import Brand from "@/components/ui/Brand";
import { cn } from "@/lib/utils";

const navItems: { href: string; label: string; Icon: LucideIcon }[] = [
  { href: "/admin", label: "Dashboard", Icon: LayoutDashboard },
  { href: "/admin/banner", label: "Banner", Icon: ImageIcon },
  { href: "/admin/creators", label: "Creators", Icon: UsersRound },
  { href: "/admin/courses", label: "Courses", Icon: BookOpen },
  { href: "/admin/users", label: "Users", Icon: GraduationCap },
  { href: "/admin/payments", label: "Payments", Icon: CreditCard },
];

function AdminShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [checking, setChecking] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [menu, setMenu] = useState({ open: false, path: pathname });
  const menuOpen = menu.open && menu.path === pathname;

  const setMenuOpen = (value: boolean) => {
    setMenu({ open: value, path: pathname });
  };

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
      <main className="grid min-h-screen place-items-center px-4">
        <div className="glass-panel flex items-center gap-3 px-5 py-4 text-sm text-muted">
          <Loader2
            className="h-4 w-4 animate-spin text-primary"
            aria-hidden="true"
          />
          Checking admin access...
        </div>
      </main>
    );
  }

  if (!isAdmin) return null;

  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);

  return (
    <div className="mx-auto flex w-full max-w-[1500px] gap-6 px-3 py-3 sm:px-6 sm:py-5">
      <aside className="hidden w-60 shrink-0 lg:block">
        <div className="glass-panel sticky top-5 flex h-[calc(100vh-2.5rem)] flex-col p-4">
          <div className="px-1">
            <Brand />
          </div>

          <p className="mt-5 px-2 font-display text-[10px] font-semibold uppercase tracking-[0.22em] text-muted">
            Admin panel
          </p>

          <nav aria-label="Admin" className="mt-2 flex flex-1 flex-col gap-1">
            {navItems.map(({ href, label, Icon }) => {
              const active = isActive(href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={cn("admin-link", active && "admin-link-active")}
                  aria-current={active ? "page" : undefined}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {label}
                </Link>
              );
            })}
          </nav>

          <Link href="/" className="admin-link mt-2">
            <Home className="h-4 w-4 shrink-0" aria-hidden="true" />
            Back to site
          </Link>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="glass sticky top-3 z-40 mb-5 flex items-center justify-between gap-2 rounded-2xl px-3 py-2.5 lg:hidden">
          <div className="flex min-w-0 items-center gap-2.5">
            <Brand />
            <span className="hidden rounded-full border border-primary/40 bg-primary/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary sm:inline-block">
              Admin
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="glass-icon-btn"
              aria-label="Back to site"
            >
              <Home className="h-4 w-4" aria-hidden="true" />
            </Link>
            <button
              type="button"
              className="glass-icon-btn"
              aria-label={menuOpen ? "Close admin menu" : "Open admin menu"}
              aria-expanded={menuOpen}
              aria-controls="admin-mobile-nav"
              onClick={() => setMenuOpen(!menuOpen)}
            >
              {menuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </header>

        {menuOpen && (
          <nav
            id="admin-mobile-nav"
            aria-label="Admin mobile"
            className="glass-panel animate-fade-in relative z-30 mb-5 grid grid-cols-2 gap-1.5 p-2 lg:hidden"
          >
            {navItems.map(({ href, label, Icon }) => {
              const active = isActive(href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={cn("admin-link", active && "admin-link-active")}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setMenuOpen(false)}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {label}
                </Link>
              );
            })}
          </nav>
        )}

        <div className="pb-10">{children}</div>
      </div>
    </div>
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
        <main className="grid min-h-screen place-items-center px-4">
          <div className="glass-panel flex items-center gap-3 px-5 py-4 text-sm text-muted">
            <Loader2
              className="h-4 w-4 animate-spin text-primary"
              aria-hidden="true"
            />
            Checking admin access...
          </div>
        </main>
      }
    >
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
