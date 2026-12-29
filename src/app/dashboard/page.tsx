"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import {
  AtSign,
  BookOpen,
  CircleAlert,
  CircleCheck,
  Clock3,
  Home,
  Hourglass,
  Loader2,
  LogOut,
  Play,
  Save,
  type LucideIcon,
} from "lucide-react";
import { auth, db } from "@/lib/firebase";
import type { Enrollment, ProgressItem } from "@/lib/types";
import { formatPct } from "@/lib/utils";
import Brand from "@/components/ui/Brand";
import SiteFooter from "@/components/site/SiteFooter";

function StatCard({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value: number;
}) {
  return (
    <div className="glass-panel flex items-center gap-3.5 p-4 sm:p-5">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-foreground/15 bg-foreground/[0.06] text-primary">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <div>
        <p className="font-display text-2xl font-bold leading-none tabular-nums text-foreground">
          {value}
        </p>
        <p className="mt-1.5 text-xs font-medium uppercase tracking-wide text-muted">
          {label}
        </p>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  const [displayName, setDisplayName] = useState("");
  const [phone, setPhone] = useState("");
  const [school, setSchool] = useState("");
  const [className, setClassName] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState("");
  const [profileOk, setProfileOk] = useState(true);

  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [progress, setProgress] = useState<Record<string, ProgressItem>>({});
  const [courseImages, setCourseImages] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthChecked(true);
      if (!u) {
        router.replace("/login");
      }
    });
    return () => unsub();
  }, [router]);

  useEffect(() => {
    if (!authChecked || !user) return;
    let cancelled = false;

    (async () => {
      try {
        // Load profile
        const userRef = doc(db, "users", user.uid);
        const userSnap = await getDoc(userRef);
        if (cancelled) return;
        if (userSnap.exists()) {
          const d = userSnap.data();
          setDisplayName(d.displayName ?? user.displayName ?? "");
          setPhone(d.phone ?? "");
          setSchool(d.school ?? "");
          setClassName(d.className ?? "");
        } else {
          // Create user doc if missing
          await setDoc(userRef, {
            email: user.email ?? "",
            displayName: user.displayName ?? "",
            role: "student",
          });
          if (cancelled) return;
          setDisplayName(user.displayName ?? "");
        }

        // Load enrollments
        const enrollSnap = await getDocs(
          collection(db, "users", user.uid, "enrollments")
        );
        if (cancelled) return;
        const list: Enrollment[] = enrollSnap.docs.map((d) => {
          const data = d.data();
          return {
            courseId: d.id,
            courseTitle: data.courseTitle ?? d.id,
            status: data.status ?? "pending",
            accessType: data.accessType ?? "",
          };
        });
        setEnrollments(list);

        // Progress and course covers are display-only extras; failures must not
        // block the dashboard from loading.
        try {
          const progressSnap = await getDocs(
            collection(db, "users", user.uid, "progress")
          );
          if (cancelled) return;
          const map: Record<string, ProgressItem> = {};
          progressSnap.docs.forEach((d) => {
            const data = d.data() as Omit<ProgressItem, "id">;
            const courseId = data.courseId ?? d.id;
            map[courseId] = { ...data, id: d.id, courseId };
          });
          setProgress(map);
        } catch (progressErr) {
          console.error(progressErr);
        }

        try {
          const coursesSnap = await getDocs(collection(db, "courses"));
          if (cancelled) return;
          const images: Record<string, string> = {};
          coursesSnap.docs.forEach((d) => {
            const image = d.data().image;
            if (typeof image === "string" && image) images[d.id] = image;
          });
          setCourseImages(images);
        } catch (coursesErr) {
          console.error(coursesErr);
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authChecked, user]);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setSavingProfile(true);
    setProfileMsg("");
    try {
      await updateDoc(doc(db, "users", user.uid), {
        displayName: displayName.trim(),
        phone: phone.trim(),
        school: school.trim(),
        className: className.trim(),
      });
      setProfileOk(true);
      setProfileMsg("Profile saved!");
    } catch (err) {
      console.error(err);
      setProfileOk(false);
      setProfileMsg("Failed to save profile.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleLogout() {
    await signOut(auth);
    router.push("/");
  }

  if (!authChecked || loading || !user) {
    return (
      <main className="grid min-h-screen place-items-center px-4">
        <div className="glass-panel flex items-center gap-3 px-5 py-4 text-sm text-muted">
          <Loader2
            className="h-4 w-4 animate-spin text-primary"
            aria-hidden="true"
          />
          Loading dashboard...
        </div>
      </main>
    );
  }

  const approved = enrollments.filter((e) => e.status === "approved");
  const pending = enrollments.filter((e) => e.status === "pending");
  const rejected = enrollments.filter((e) => e.status === "rejected");

  const approvedWithProgress = approved.map((enrollment) => {
    const item = progress[enrollment.courseId];
    return {
      enrollment,
      item,
      pct: formatPct(item?.currentTime, item?.duration),
    };
  });

  const inProgressCount = approvedWithProgress.filter(
    (entry) => entry.pct > 0 && entry.pct < 100
  ).length;

  const firstName = displayName.trim().split(/\s+/)[0];
  const initials =
    (displayName.trim() || user.email || "Student")
      .split(/[\s@._-]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "S";

  return (
    <>
      <div className="px-3 pt-3 sm:px-6">
        <header className="glass mx-auto flex max-w-6xl items-center justify-between gap-2 rounded-2xl px-3 py-2.5 sm:px-4">
          <Brand />
          <div className="flex items-center gap-2">
            <Link href="/" className="glass-btn px-4 py-2.5 text-[13px]">
              <Home className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Home</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="glass-btn px-4 py-2.5 text-[13px] text-danger"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Log out
            </button>
          </div>
        </header>
      </div>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-6 pt-8 sm:px-6">
        <div className="reveal">
          <p className="font-display text-xs font-semibold uppercase tracking-[0.22em] text-primary">
            Student dashboard
          </p>
          <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            My Dashboard
          </h1>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
            <span>
              Welcome back{firstName ? `, ${firstName}` : ""}
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex min-w-0 items-center gap-1.5">
              <AtSign className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{user.email}</span>
            </span>
          </p>
        </div>

        <div
          className="reveal mt-6 grid grid-cols-1 gap-3 min-[460px]:grid-cols-3"
          style={{ animationDelay: "80ms" }}
        >
          <StatCard
            icon={BookOpen}
            label="Approved courses"
            value={approved.length}
          />
          <StatCard
            icon={Clock3}
            label="Pending requests"
            value={pending.length}
          />
          <StatCard
            icon={Play}
            label="In progress"
            value={inProgressCount}
          />
        </div>

        <div className="mt-7 grid gap-6 lg:grid-cols-[1fr_360px] lg:items-start">
          <div className="min-w-0 space-y-9">
            <section aria-labelledby="my-courses-heading">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h2
                  id="my-courses-heading"
                  className="font-display text-lg font-bold tracking-tight text-foreground"
                >
                  My Courses
                </h2>
                <span className="text-xs text-muted">
                  {approved.length} approved
                </span>
              </div>

              {approvedWithProgress.length === 0 ? (
                <div className="glass-panel flex flex-col items-center gap-3 px-6 py-10 text-center">
                  <span
                    className="glass-icon-btn h-12 w-12"
                    aria-hidden="true"
                  >
                    <BookOpen className="h-5 w-5 text-primary" />
                  </span>
                  <p className="max-w-sm text-sm leading-relaxed text-muted">
                    No approved courses yet. Browse the library and request
                    access to get started.
                  </p>
                  <Link href="/#courses" className="glass-btn mt-1">
                    Browse courses
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {approvedWithProgress.map(
                    ({ enrollment: e, item, pct }, index) => (
                      <article
                        key={e.courseId}
                        className="glass-card reveal p-3.5"
                        style={{ animationDelay: `${Math.min(index, 6) * 60}ms` }}
                      >
                        <div className="flex items-center gap-3.5">
                          <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-xl border border-foreground/10 bg-foreground/[0.06]">
                            {courseImages[e.courseId] ? (
                              <img
                                src={courseImages[e.courseId]}
                                alt=""
                                loading="lazy"
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <span className="grid h-full w-full place-items-center">
                                <BookOpen
                                  className="h-5 w-5 text-muted"
                                  aria-hidden="true"
                                />
                              </span>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <h3 className="truncate font-display text-[0.95rem] font-semibold text-foreground">
                              {e.courseTitle}
                            </h3>
                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                              <span className="inline-flex items-center gap-1 rounded-full border border-accent/40 bg-accent/15 px-2 py-0.5 font-semibold text-accent">
                                <CircleCheck
                                  className="h-3 w-3"
                                  aria-hidden="true"
                                />
                                Approved
                              </span>
                              {e.accessType && (
                                <span className="rounded-full border border-foreground/15 bg-foreground/[0.06] px-2 py-0.5 font-medium capitalize text-muted">
                                  {e.accessType}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-3">
                          <div className="min-w-[140px] flex-1">
                            {pct > 0 ? (
                              <>
                                <div className="flex items-center justify-between gap-2 text-[11px] text-muted">
                                  <span className="truncate">
                                    {item?.lessonTitle || "In progress"}
                                  </span>
                                  <span className="font-semibold tabular-nums text-foreground">
                                    {pct}%
                                  </span>
                                </div>
                                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-foreground/10">
                                  <div
                                    className="h-full rounded-full bg-linear-to-r from-primary to-primary-strong"
                                    style={{ width: `${Math.max(pct, 3)}%` }}
                                  />
                                </div>
                              </>
                            ) : (
                              <p className="text-[11px] leading-relaxed text-muted">
                                Ready when you are — your lesson progress saves
                                automatically.
                              </p>
                            )}
                          </div>
                          <Link
                            href={`/courses/${e.courseId}`}
                            className="glass-btn-primary ml-auto shrink-0 px-4 py-2.5 text-xs"
                          >
                            <Play className="h-3.5 w-3.5" aria-hidden="true" />
                            {pct > 0 && pct < 100 ? "Continue" : "Open"}
                          </Link>
                        </div>
                      </article>
                    )
                  )}
                </div>
              )}
            </section>

            <section aria-labelledby="pending-heading">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h2
                  id="pending-heading"
                  className="font-display text-lg font-bold tracking-tight text-foreground"
                >
                  Pending Requests
                </h2>
                <span className="text-xs text-muted">
                  {pending.length} pending
                </span>
              </div>

              {pending.length === 0 ? (
                <div className="glass-panel flex items-center gap-3 px-5 py-5 text-sm text-muted">
                  <Hourglass
                    className="h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  No pending requests.
                </div>
              ) : (
                <div className="space-y-3">
                  {pending.map((e, index) => (
                    <article
                      key={e.courseId}
                      className="glass-card reveal flex flex-wrap items-center gap-3 p-4"
                      style={{ animationDelay: `${Math.min(index, 6) * 60}ms` }}
                    >
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-primary/35 bg-primary/15 text-primary">
                        <Clock3 className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-display text-sm font-semibold text-foreground">
                          {e.courseTitle}
                        </p>
                        <p className="mt-0.5 text-xs leading-relaxed text-muted">
                          Waiting for admin approval
                          {e.accessType ? ` (${e.accessType})` : ""}
                        </p>
                      </div>
                      <Link
                        href={`/courses/${e.courseId}`}
                        className="glass-btn ml-auto px-4 py-2.5 text-xs"
                      >
                        View course
                      </Link>
                    </article>
                  ))}
                </div>
              )}
            </section>

            {rejected.length > 0 && (
              <section aria-labelledby="rejected-heading">
                <div className="mb-3">
                  <h2
                    id="rejected-heading"
                    className="font-display text-lg font-bold tracking-tight text-foreground"
                  >
                    Needs Attention
                  </h2>
                </div>
                <div className="space-y-3">
                  {rejected.map((e) => (
                    <article
                      key={e.courseId}
                      className="glass-card flex flex-wrap items-center gap-3 p-4"
                    >
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-danger/35 bg-danger/15 text-danger">
                        <CircleAlert className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-display text-sm font-semibold text-foreground">
                          {e.courseTitle}
                        </p>
                        <p className="mt-0.5 text-xs leading-relaxed text-muted">
                          Your access request was not approved. You can request
                          access again from the course page.
                        </p>
                      </div>
                      <Link
                        href={`/courses/${e.courseId}`}
                        className="glass-btn ml-auto px-4 py-2.5 text-xs"
                      >
                        View course
                      </Link>
                    </article>
                  ))}
                </div>
              </section>
            )}
          </div>

          <aside aria-label="Profile">
            <form
              onSubmit={handleSaveProfile}
              className="glass-panel space-y-4 p-5 sm:p-6"
            >
              <div className="flex items-center gap-3">
                <span
                  className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-foreground/15 bg-linear-to-br from-primary/30 to-accent/20 font-display text-sm font-bold text-foreground"
                  aria-hidden="true"
                >
                  {initials}
                </span>
                <div className="min-w-0">
                  <h2 className="font-display text-lg font-bold tracking-tight text-foreground">
                    Profile
                  </h2>
                  <p className="truncate text-xs text-muted">{user.email}</p>
                </div>
              </div>

              <div>
                <label htmlFor="profile-display-name" className="field-label">
                  Display Name
                </label>
                <input
                  id="profile-display-name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  autoComplete="name"
                  className="glass-input"
                />
              </div>

              <div>
                <label htmlFor="profile-phone" className="field-label">
                  Phone
                </label>
                <input
                  id="profile-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  autoComplete="tel"
                  className="glass-input"
                />
              </div>

              <div>
                <label htmlFor="profile-school" className="field-label">
                  School / College
                </label>
                <input
                  id="profile-school"
                  value={school}
                  onChange={(e) => setSchool(e.target.value)}
                  autoComplete="organization"
                  className="glass-input"
                />
              </div>

              <div>
                <label htmlFor="profile-class" className="field-label">
                  Class / Batch
                </label>
                <input
                  id="profile-class"
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  placeholder="e.g. HSC 26"
                  className="glass-input"
                />
              </div>

              <button
                type="submit"
                disabled={savingProfile}
                className="glass-btn-primary w-full py-3"
              >
                {savingProfile ? (
                  <Loader2
                    className="h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <Save className="h-4 w-4" aria-hidden="true" />
                )}
                {savingProfile ? "Saving..." : "Save Profile"}
              </button>

              {profileMsg && (
                <p
                  role="status"
                  className={
                    profileOk
                      ? "flex items-center justify-center gap-1.5 text-xs font-medium text-accent"
                      : "flex items-center justify-center gap-1.5 text-xs font-medium text-danger"
                  }
                >
                  {profileOk ? (
                    <CircleCheck
                      className="h-3.5 w-3.5"
                      aria-hidden="true"
                    />
                  ) : (
                    <CircleAlert
                      className="h-3.5 w-3.5"
                      aria-hidden="true"
                    />
                  )}
                  {profileMsg}
                </p>
              )}
            </form>
          </aside>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}
