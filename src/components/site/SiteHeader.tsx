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

const navItems = [
  { href: "/", label: "Home", icon: Home },
  { href: "/courses", label: "Courses", icon: BookOpen },
  { href: "/free", label: "Free", icon: Gift },
  { href: "/contact", label: "Contact", icon: Mail },
] as const;

function isActivePath(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function SiteHeaderInner() {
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

  return (
    <header className="sticky top-0 z-50 px-3 pt-3 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="glass flex items-center justify-between gap-2 rounded-2xl px-3 py-2.5 sm:px-4">
          <Brand />

          <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={
                    isActivePath(pathname, item.href) ? "page" : undefined
                  }
                  className={cn(
                    "nav-link",
                    isActivePath(pathname, item.href) && "nav-link-active"
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {item.label}
                </Link>
              );
            })}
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
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = isActivePath(pathname, item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={cn("mobile-link", active && "nav-link-active")}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    {item.label}
                  </Link>
                );
              })}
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

export default function SiteHeader() {
  return (
    <Suspense fallback={<SiteHeaderFallback />}>
      <SiteHeaderInner />
    </Suspense>
  );
}
