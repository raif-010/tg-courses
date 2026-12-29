"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import {
  BookOpen,
  Gift,
  Home,
  LayoutDashboard,
  LogIn,
  Mail,
  Menu,
  X,
} from "lucide-react";
import { auth } from "@/lib/firebase";
import Brand from "@/components/ui/Brand";
import { cn } from "@/lib/utils";

type SiteHeaderProps = {
  onShowCourses?: () => void;
  onShowFree?: () => void;
};

function SiteHeaderInner({
  onShowCourses,
  onShowFree,
}: SiteHeaderProps) {
  const pathname = usePathname();
  const [user, setUser] = useState<{ uid: string } | null>(null);
  const [menu, setMenu] = useState({ open: false, path: pathname });
  const open = menu.open && menu.path === pathname;

  const setOpen = (value: boolean) => {
    setMenu({ open: value, path: pathname });
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) =>
      setUser(u ? { uid: u.uid } : null)
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const showCourses = () => {
    setOpen(false);
    onShowCourses?.();
  };

  const showFree = () => {
    setOpen(false);
    onShowFree?.();
  };

  const contactHref = "mailto:support@tgcourses.com";

  return (
    <header className="sticky top-0 z-50 px-3 pt-3 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="glass flex items-center justify-between gap-2 rounded-2xl px-3 py-2.5 sm:px-4">
          <Brand />

          <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
            <Link
              href="/"
              className={cn("nav-link", pathname === "/" && "nav-link-active")}
            >
              <Home className="h-4 w-4" aria-hidden="true" />
              Home
            </Link>
            {onShowCourses ? (
              <button type="button" className="nav-link" onClick={showCourses}>
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                Courses
              </button>
            ) : (
              <Link href="/#courses" className="nav-link">
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                Courses
              </Link>
            )}
            {onShowFree ? (
              <button type="button" className="nav-link" onClick={showFree}>
                <Gift className="h-4 w-4" aria-hidden="true" />
                Free
              </button>
            ) : (
              <Link href="/#courses" className="nav-link">
                <Gift className="h-4 w-4" aria-hidden="true" />
                Free
              </Link>
            )}
            <a href={contactHref} className="nav-link">
              <Mail className="h-4 w-4" aria-hidden="true" />
              Contact
            </a>
          </nav>

          <div className="hidden items-center gap-2 md:flex">
            {user ? (
              <Link href="/dashboard" className="glass-btn">
                <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                Dashboard
              </Link>
            ) : (
              <Link href="/login" className="glass-btn-primary">
                <LogIn className="h-4 w-4" aria-hidden="true" />
                Log in
              </Link>
            )}
          </div>

          <div className="flex items-center gap-2 md:hidden">
            {user ? (
              <Link
                href="/dashboard"
                className="glass-icon-btn"
                aria-label="Open student dashboard"
              >
                <LayoutDashboard className="h-5 w-5" aria-hidden="true" />
              </Link>
            ) : (
              <Link href="/login" className="glass-btn px-4 py-2.5 text-[13px]">
                Log in
              </Link>
            )}
            <button
              type="button"
              className="glass-icon-btn"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              aria-controls="mobile-nav"
              onClick={() => setOpen(!open)}
            >
              {open ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {open && (
          <div
            id="mobile-nav"
            className="glass-panel animate-fade-in mt-2 p-2 md:hidden"
          >
            <nav aria-label="Mobile" className="flex flex-col gap-0.5">
              <Link href="/" className="mobile-link" onClick={() => setOpen(false)}>
                <Home className="h-4 w-4" aria-hidden="true" />
                Home
              </Link>
              {onShowCourses ? (
                <button type="button" className="mobile-link" onClick={showCourses}>
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  Courses
                </button>
              ) : (
                <Link href="/#courses" className="mobile-link" onClick={() => setOpen(false)}>
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  Courses
                </Link>
              )}
              {onShowFree ? (
                <button type="button" className="mobile-link" onClick={showFree}>
                  <Gift className="h-4 w-4" aria-hidden="true" />
                  Free
                </button>
              ) : (
                <Link href="/#courses" className="mobile-link" onClick={() => setOpen(false)}>
                  <Gift className="h-4 w-4" aria-hidden="true" />
                  Free
                </Link>
              )}
              <a href={contactHref} className="mobile-link">
                <Mail className="h-4 w-4" aria-hidden="true" />
                Contact
              </a>
              {user ? (
                <Link
                  href="/dashboard"
                  className="glass-btn-primary mt-2 w-full"
                  onClick={() => setOpen(false)}
                >
                  <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                  Dashboard
                </Link>
              ) : (
                <Link
                  href="/login"
                  className="glass-btn-primary mt-2 w-full"
                  onClick={() => setOpen(false)}
                >
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  Log in
                </Link>
              )}
            </nav>
          </div>
        )}
      </div>
    </header>
  );
}

function SiteHeaderFallback() {
  return (
    <header className="sticky top-0 z-50 px-3 pt-3 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="glass flex items-center justify-between gap-2 rounded-2xl px-3 py-2.5 sm:px-4">
          <Brand />
          <span
            className="h-10 w-24 rounded-full bg-foreground/[0.06]"
            aria-hidden="true"
          />
        </div>
      </div>
    </header>
  );
}

export default function SiteHeader(props: SiteHeaderProps) {
  return (
    <Suspense fallback={<SiteHeaderFallback />}>
      <SiteHeaderInner {...props} />
    </Suspense>
  );
}
