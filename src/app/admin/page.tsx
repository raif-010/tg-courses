"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { ArrowRight, BookOpen, Images, Settings, UserPlus } from "lucide-react";
import {
  AdminPanel,
  Badge,
  EmptyState,
  Notice,
  PageHeading,
  StatCard,
  btnPrimary,
  btnSecondary,
} from "@/components/admin/ui";
import { db } from "@/lib/firebase";
import {
  fetchAuditLog,
  fetchSiteSettings,
  normalizeAuditLog,
  type AuditEntry,
  type SiteSettings,
} from "@/lib/site-settings";

type CourseRow = {
  title: string;
  access: string;
  status: string;
  syllabusCount: number;
  image: string;
};

type UserRow = {
  id: string;
  displayName: string;
  email: string;
  role: string;
  suspended: boolean;
  joinedAt: number;
};

type RequestRow = {
  id: string;
  userName: string;
  courseTitle: string;
  requestedAt: number;
};

type Overview = {
  courses: CourseRow[];
  creators: number;
  users: UserRow[];
  requests: { pending: number; approved: number; rejected: number };
  pendingList: RequestRow[];
  audit: AuditEntry[];
  settings: SiteSettings;
  loadedAt: number;
};

function toMillis(value: unknown): number {
  if (typeof value === "number") return value;
  if (typeof value === "string") {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  const maybe = value as { toMillis?: () => number } | null;
  if (maybe && typeof maybe.toMillis === "function") return maybe.toMillis();
  return 0;
}

function relativeTime(ms: number) {
  if (!ms) return "Unknown";
  const diff = Date.now() - ms;
  const minutes = Math.round(diff / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(ms).toLocaleDateString();
}

export default function AdminDashboard() {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const [coursesSnap, creatorsSnap, usersSnap, requestsSnap, settings, audit] =
        await Promise.all([
          getDocs(collection(db, "courses")),
          getDocs(collection(db, "creators")),
          getDocs(collection(db, "users")),
          getDocs(collection(db, "accessRequests")),
          fetchSiteSettings(),
          fetchAuditLog(),
        ]);

      const courses: CourseRow[] = coursesSnap.docs.map((d) => {
        const row = d.data();
        return {
          title: row.title ?? "Untitled",
          access: row.access ?? "free",
          status: row.status === "draft" ? "draft" : "published",
          syllabusCount: Array.isArray(row.syllabus) ? row.syllabus.length : 0,
          image: row.image ?? "",
        };
      });

      const users: UserRow[] = usersSnap.docs.map((d) => {
        const row = d.data();
        return {
          id: d.id,
          displayName: row.displayName ?? "",
          email: row.email ?? "",
          role: row.role === "admin" ? "admin" : "student",
          suspended: row.suspended === true,
          joinedAt: toMillis(row.createdAt),
        };
      });

      let pending = 0;
      let approved = 0;
      let rejected = 0;
      const pendingList: RequestRow[] = [];
      for (const docSnap of requestsSnap.docs) {
        const row = docSnap.data();
        const status = row.status ?? "pending";
        if (status === "approved") {
          approved += 1;
        } else if (status === "rejected") {
          rejected += 1;
        } else {
          pending += 1;
          pendingList.push({
            id: docSnap.id,
            userName: row.userName ?? "Student",
            courseTitle: row.courseTitle ?? "Course",
            requestedAt: toMillis(row.requestedAt),
          });
        }
      }
      pendingList.sort((a, b) => b.requestedAt - a.requestedAt);

      setData({
        courses,
        creators: creatorsSnap.size,
        users,
        requests: { pending, approved, rejected },
        pendingList: pendingList.slice(0, 4),
        audit: normalizeAuditLog(audit).slice(0, 5),
        settings,
        loadedAt: Date.now(),
      });
    } catch (err) {
      console.error("Failed to load dashboard:", err);
      setError(
        "Could not load the dashboard data. Check your connection and refresh."
      );
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (error) {
    return (
      <div>
        <PageHeading title="Dashboard" />
        <Notice tone="danger">{error}</Notice>
      </div>
    );
  }

  if (!data) {
    return (
      <div>
        <PageHeading title="Dashboard" description="Loading overview…" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-32 animate-pulse rounded-2xl border border-white/10 bg-white/[0.03]"
            />
          ))}
        </div>
      </div>
    );
  }

  const published = data.courses.filter((c) => c.status === "published").length;
  const drafts = data.courses.length - published;
  const free = data.courses.filter((c) => c.access === "free").length;
  const approval = data.courses.filter((c) => c.access === "approval").length;
  const paid = data.courses.filter((c) => c.access === "paid").length;

  const weekAgo = data.loadedAt - 7 * 24 * 60 * 60 * 1000;
  const newUsers = data.users.filter((u) => u.joinedAt > weekAgo).length;
  const admins = data.users.filter((u) => u.role === "admin").length;
  const suspended = data.users.filter((u) => u.suspended).length;
  const recentUsers = [...data.users]
    .sort((a, b) => b.joinedAt - a.joinedAt)
    .slice(0, 5);

  const missingSyllabus = data.courses.filter((c) => c.syllabusCount === 0).length;
  const missingImage = data.courses.filter((c) => !c.image).length;

  const totalMix = Math.max(1, data.courses.length);

  return (
    <div>
      <PageHeading
        title="Dashboard"
        description="Everything happening on TG Courses right now, and the controls to change it."
        actions={
          <>
            <Link href="/admin/settings" className={btnSecondary}>
              <Settings className="h-4 w-4" aria-hidden="true" />
              Site settings
            </Link>
            <Link href="/admin/courses" className={btnPrimary}>
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              Manage courses
            </Link>
          </>
        }
      />

      <div className="mb-6 flex flex-wrap gap-2">
        <Badge tone={data.settings.maintenance.enabled ? "warning" : "neutral"}>
          {data.settings.maintenance.enabled
            ? "Maintenance mode on"
            : "Site live"}
        </Badge>
        <Badge tone={data.settings.access.signupsEnabled ? "neutral" : "warning"}>
          {data.settings.access.signupsEnabled
            ? "Sign-ups open"
            : "Sign-ups closed"}
        </Badge>
        <Badge tone={data.settings.access.requestsEnabled ? "neutral" : "warning"}>
          {data.settings.access.requestsEnabled
            ? "Requests open"
            : "Requests paused"}
        </Badge>
        <Badge
          tone={data.settings.announcement.enabled ? "brand" : "neutral"}
        >
          {data.settings.announcement.enabled
            ? "Announcement bar live"
            : "Announcement bar off"}
        </Badge>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Courses"
          value={data.courses.length}
          hint={`${published} published · ${drafts} draft`}
          href="/admin/courses"
        />
        <StatCard
          label="Students"
          value={data.users.length}
          hint={`${newUsers} joined this week · ${admins} admin`}
          href="/admin/users"
        />
        <StatCard
          label="Creators"
          value={data.creators}
          hint="Institutes on the site"
          href="/admin/creators"
        />
        <StatCard
          label="Pending requests"
          value={data.requests.pending}
          hint={`${data.requests.approved} approved · ${data.requests.rejected} rejected`}
          href="/admin/payments"
        />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <AdminPanel
          title="Needs your attention"
          description="Queues waiting on an admin decision."
          actions={
            <Link
              href="/admin/payments"
              className="inline-flex items-center gap-1 text-[12px] font-semibold text-brand hover:underline"
            >
              All requests
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          }
        >
          {data.pendingList.length === 0 ? (
            <p className="rounded-xl border border-white/10 bg-black/20 px-4 py-5 text-[12.5px] text-mist">
              No pending access requests. You are all caught up.
            </p>
          ) : (
            <ul className="space-y-2">
              {data.pendingList.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/20 px-4 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[12.5px] font-semibold text-white">
                      {item.userName}
                    </p>
                    <p className="truncate text-[11.5px] text-mist">
                      {item.courseTitle}
                    </p>
                  </div>
                  <span className="shrink-0 text-[11px] text-white/35">
                    {relativeTime(item.requestedAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}

          <ul className="mt-4 space-y-2 text-[12.5px]">
            {missingSyllabus > 0 && (
              <li className="flex items-center justify-between gap-3 rounded-xl border border-amber-400/25 bg-amber-500/[0.07] px-4 py-2.5 text-amber-200">
                <span>
                  {missingSyllabus}{" "}
                  {missingSyllabus === 1 ? "course has" : "courses have"} no
                  syllabus yet
                </span>
                <Link
                  href="/admin/courses"
                  className="shrink-0 font-semibold underline-offset-4 hover:underline"
                >
                  Fix
                </Link>
              </li>
            )}
            {missingImage > 0 && (
              <li className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/20 px-4 py-2.5 text-white/75">
                <span>
                  {missingImage}{" "}
                  {missingImage === 1 ? "course is" : "courses are"} missing a
                  thumbnail
                </span>
                <Link
                  href="/admin/courses"
                  className="shrink-0 font-semibold text-brand underline-offset-4 hover:underline"
                >
                  Fix
                </Link>
              </li>
            )}
            {suspended > 0 && (
              <li className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/20 px-4 py-2.5 text-white/75">
                <span>
                  {suspended} suspended{" "}
                  {suspended === 1 ? "account" : "accounts"}
                </span>
                <Link
                  href="/admin/users"
                  className="shrink-0 font-semibold text-brand underline-offset-4 hover:underline"
                >
                  Review
                </Link>
              </li>
            )}
            {missingSyllabus === 0 && missingImage === 0 && suspended === 0 && (
              <li className="rounded-xl border border-emerald-400/25 bg-emerald-500/[0.07] px-4 py-2.5 text-emerald-200">
                Course content looks healthy — every course has a syllabus and
                thumbnail.
              </li>
            )}
          </ul>
        </AdminPanel>

        <AdminPanel
          title="Recent sign-ups"
          description="Newest student accounts."
          actions={
            <Link
              href="/admin/users"
              className="inline-flex items-center gap-1 text-[12px] font-semibold text-brand hover:underline"
            >
              All users
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          }
        >
          {recentUsers.length === 0 ? (
            <p className="rounded-xl border border-white/10 bg-black/20 px-4 py-5 text-[12.5px] text-mist">
              No accounts yet.
            </p>
          ) : (
            <ul className="space-y-2">
              {recentUsers.map((user) => (
                <li
                  key={user.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/20 px-4 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[12.5px] font-semibold text-white">
                      {user.displayName || "Unnamed student"}
                    </p>
                    <p className="truncate text-[11.5px] text-mist">
                      {user.email || "No email"}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {user.role === "admin" && <Badge tone="brand">Admin</Badge>}
                    {user.suspended && <Badge tone="danger">Paused</Badge>}
                    <span className="text-[11px] text-white/35">
                      {relativeTime(user.joinedAt)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </AdminPanel>

        <AdminPanel
          title="Course mix"
          description="How the catalog is split across access types."
        >
          {data.courses.length === 0 ? (
            <p className="text-[12.5px] text-mist">No courses yet.</p>
          ) : (
            <>
              <div className="flex h-3 overflow-hidden rounded-full border border-white/10">
                <div
                  className="bg-emerald-500/80"
                  style={{ width: `${(free / totalMix) * 100}%` }}
                />
                <div
                  className="bg-amber-500/80"
                  style={{ width: `${(approval / totalMix) * 100}%` }}
                />
                <div
                  className="bg-brand"
                  style={{ width: `${(paid / totalMix) * 100}%` }}
                />
              </div>
              <dl className="mt-4 grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl border border-white/10 bg-black/20 px-3 py-3">
                  <dt className="text-[11px] uppercase tracking-[0.12em] text-white/45">
                    Free
                  </dt>
                  <dd className="mt-1 text-lg font-bold tabular-nums">{free}</dd>
                </div>
                <div className="rounded-xl border border-white/10 bg-black/20 px-3 py-3">
                  <dt className="text-[11px] uppercase tracking-[0.12em] text-white/45">
                    Approval
                  </dt>
                  <dd className="mt-1 text-lg font-bold tabular-nums">
                    {approval}
                  </dd>
                </div>
                <div className="rounded-xl border border-white/10 bg-black/20 px-3 py-3">
                  <dt className="text-[11px] uppercase tracking-[0.12em] text-white/45">
                    Paid
                  </dt>
                  <dd className="mt-1 text-lg font-bold tabular-nums">{paid}</dd>
                </div>
              </dl>
            </>
          )}

          <div className="mt-5 flex flex-wrap gap-2">
            <Link href="/admin/courses" className={btnSecondary}>
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              Courses
            </Link>
            <Link href="/admin/banner" className={btnSecondary}>
              <Images className="h-4 w-4" aria-hidden="true" />
              Banners
            </Link>
            <Link href="/admin/users" className={btnSecondary}>
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              Users
            </Link>
          </div>
        </AdminPanel>

        <AdminPanel
          title="Latest admin activity"
          description="Your recent changes in the console."
          actions={
            <Link
              href="/admin/activity"
              className="inline-flex items-center gap-1 text-[12px] font-semibold text-brand hover:underline"
            >
              Full log
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          }
        >
          {data.audit.length === 0 ? (
            <EmptyState
              title="Nothing logged yet"
              description="Actions you take in the admin console are recorded here."
            />
          ) : (
            <ul className="space-y-2">
              {data.audit.map((entry, index) => (
                <li
                  key={`${entry.at}-${index}`}
                  className="flex items-start justify-between gap-3 rounded-xl border border-white/10 bg-black/20 px-4 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[12.5px] font-semibold text-white">
                      {entry.action}
                    </p>
                    <p className="truncate text-[11.5px] text-mist">
                      {entry.detail}
                    </p>
                  </div>
                  <time
                    dateTime={entry.at}
                    className="shrink-0 text-[11px] text-white/35"
                  >
                    {relativeTime(Date.parse(entry.at))}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </AdminPanel>
      </div>
    </div>
  );
}
