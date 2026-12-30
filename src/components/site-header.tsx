"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { Clapperboard, Download, Home, Search, X } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { auth, db } from "@/lib/firebase";
import { useSiteSettings } from "@/components/settings-provider";
import UserAvatar from "@/components/user-avatar";

type HeaderAccount = {
  displayName: string;
  email: string;
  photoURL: string;
};

type SiteHeaderProps = {
  active?: "home" | "courses";
  overlay?: boolean;
};

function navItemClass(active: boolean) {
  return `flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[12px] font-medium leading-none transition sm:px-3 sm:text-[12.5px] ${
    active
      ? "bg-white/15 text-white"
      : "text-white/70 hover:bg-white/10 hover:text-white"
  }`;
}

export default function SiteHeader({
  active,
  overlay = false,
}: SiteHeaderProps) {
  const router = useRouter();
  const { settings } = useSiteSettings();
  const brandName = settings.brand.name;
  const [user, setUser] = useState<HeaderAccount | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    let cancelled = false;
    const unsubscribe = onAuthStateChanged(auth, async (current) => {
      if (!current) {
        if (!cancelled) {
          setUser(null);
          setIsAdmin(false);
        }
        return;
      }
      if (!cancelled) {
        setUser({
          displayName: current.displayName ?? "",
          email: current.email ?? "",
          photoURL: current.photoURL ?? "",
        });
      }
      try {
        const profileSnap = await getDoc(doc(db, "users", current.uid));
        if (!cancelled && profileSnap.exists()) {
          const profile = profileSnap.data();
          setIsAdmin(profile.role === "admin");
          setUser((previous) =>
            previous
              ? {
                  ...previous,
                  displayName: profile.displayName ?? previous.displayName,
                  photoURL: profile.photoURL ?? previous.photoURL,
                }
              : previous
          );
        }
      } catch (err) {
        console.error("Failed to load profile:", err);
      }
    });
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = query.trim();
    router.push(trimmed ? `/courses?q=${encodeURIComponent(trimmed)}` : "/courses");
    setSearchOpen(false);
  }

  return (
    <header
      className={
        overlay ? "absolute inset-x-0 top-0 z-50" : "relative z-40 w-full"
      }
    >
      <div className="mx-auto flex h-16 w-full max-w-[1340px] items-center justify-between gap-3 px-5 sm:h-[68px] sm:px-10">
        <Link
          href="/"
          aria-label={`${brandName} home`}
          className="flex shrink-0 items-center rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-white/70"
        >
          <span className="font-display text-[21px] uppercase leading-none tracking-[0.02em] text-brand sm:text-[28px]">
            {brandName}
          </span>
        </Link>

        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          {searchOpen ? (
            <form
              role="search"
              onSubmit={submitSearch}
              className="flex items-center gap-1 rounded-full border border-white/15 bg-black/60 py-1 pl-3 pr-1 backdrop-blur-md"
            >
              <label htmlFor="site-search" className="sr-only">
                Search courses
              </label>
              <input
                id="site-search"
                autoFocus
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search courses"
                className="w-32 bg-transparent text-[12.5px] text-white outline-none placeholder:text-white/45 sm:w-48"
              />
              <button
                type="submit"
                aria-label="Submit search"
                className="grid h-7 w-7 place-items-center rounded-full text-white/75 transition hover:bg-white/10 hover:text-white"
              >
                <Search className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setSearchOpen(false);
                  setQuery("");
                }}
                aria-label="Close search"
                className="grid h-7 w-7 place-items-center rounded-full text-white/75 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </form>
          ) : (
            <nav
              aria-label="Primary"
              className="flex items-center gap-0.5 rounded-full border border-white/10 bg-black/50 p-1 backdrop-blur-md"
            >
              <Link
                href="/"
                aria-current={active === "home" ? "page" : undefined}
                className={`${navItemClass(active === "home")} hidden sm:flex`}
              >
                <Home className="h-3.5 w-3.5" aria-hidden="true" />
                Home
              </Link>
              <Link
                href="/courses"
                aria-current={active === "courses" ? "page" : undefined}
                className={navItemClass(active === "courses")}
              >
                <Clapperboard className="h-3.5 w-3.5" aria-hidden="true" />
                Courses
              </Link>
              <Link
                href="/courses?access=free"
                className={`${navItemClass(false)} hidden sm:flex`}
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Free
              </Link>
              <span
                aria-hidden="true"
                className="mx-0.5 hidden h-4 w-px bg-white/15 sm:block"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Search courses"
                className="grid h-7 w-7 place-items-center rounded-full text-white/75 transition hover:bg-white/10 hover:text-white"
              >
                <Search className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </nav>
          )}

          {user ? (
            <>
              {isAdmin && (
                <Link
                  href="/admin"
                  className="shrink-0 rounded-lg border border-brand/50 bg-brand/15 px-3 py-2 text-[12px] font-semibold leading-none text-brand transition hover:bg-brand/25 sm:px-3.5 sm:text-[12.5px]"
                >
                  Admin
                </Link>
              )}
              <Link
                href="/profile"
                aria-label="Open your profile"
                title={user.displayName || user.email || "Account"}
                className="shrink-0 rounded-full ring-1 ring-white/20 transition hover:ring-white/50"
              >
                <UserAvatar
                  photoURL={user.photoURL}
                  name={user.displayName}
                  email={user.email}
                  className="h-8 w-8 text-[12px]"
                />
              </Link>
            </>
          ) : (
            <Link
              href="/login"
              className="shrink-0 rounded-lg bg-snow px-3 py-2 text-[12px] font-semibold leading-none text-ink transition hover:bg-white/90 sm:px-3.5 sm:text-[12.5px]"
            >
              Log in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
