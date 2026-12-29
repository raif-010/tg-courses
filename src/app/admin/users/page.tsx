"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { collection, getDocs, doc, updateDoc } from "firebase/firestore";
import {
  BookOpen,
  CircleAlert,
  Loader2,
  Pencil,
  Save,
  Search,
} from "lucide-react";
import { db } from "@/lib/firebase";
import type { Enrollment, UserDoc } from "@/lib/types";
import { cn } from "@/lib/utils";
import AdminPageHeader from "@/components/admin/AdminPageHeader";

type AdminUser = UserDoc & { courses: Enrollment[] };
type CourseOption = { id: string; title: string };

const statusOrder: Record<string, number> = {
  approved: 0,
  pending: 1,
  rejected: 2,
};

const statusTone: Record<string, string> = {
  approved: "border-accent/40 bg-accent/15 text-accent",
  pending: "border-primary/40 bg-primary/15 text-primary",
  rejected: "border-danger/35 bg-danger/15 text-danger",
};

const statusDot: Record<string, string> = {
  approved: "bg-accent",
  pending: "bg-primary",
  rejected: "bg-danger",
};

function initialsOf(user: UserDoc) {
  const source = (user.displayName || user.email || "?").trim();
  return (
    source
      .split(/[\s@._-]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "?"
  );
}

async function fetchUsersWithCourses(): Promise<{
  users: AdminUser[];
  courseOptions: CourseOption[];
}> {
  const [usersSnap, coursesSnap] = await Promise.all([
    getDocs(collection(db, "users")),
    getDocs(collection(db, "courses")),
  ]);

  const courseTitles: Record<string, string> = {};
  const courseOptions: CourseOption[] = coursesSnap.docs.map((d) => {
    const title = String(d.data().title ?? "") || d.id;
    courseTitles[d.id] = title;
    return { id: d.id, title };
  });
  courseOptions.sort((a, b) => a.title.localeCompare(b.title));

  const users: AdminUser[] = await Promise.all(
    usersSnap.docs.map(async (d) => {
      const data = d.data();
      let courses: Enrollment[] = [];

      try {
        const enrollSnap = await getDocs(
          collection(db, "users", d.id, "enrollments")
        );
        courses = enrollSnap.docs.map((e) => {
          const ed = e.data();
          return {
            courseId: e.id,
            courseTitle: courseTitles[e.id] ?? (ed.courseTitle || e.id),
            status: ed.status ?? "pending",
            accessType: ed.accessType ?? "",
          };
        });
        courses.sort((a, b) => {
          const order =
            (statusOrder[a.status] ?? 3) - (statusOrder[b.status] ?? 3);
          return order !== 0
            ? order
            : a.courseTitle.localeCompare(b.courseTitle);
        });
      } catch (err) {
        console.error("[v0] enrollments load failed:", d.id, err);
      }

      return {
        id: d.id,
        email: data.email ?? "",
        displayName: data.displayName ?? "",
        phone: data.phone ?? "",
        school: data.school ?? "",
        className: data.className ?? "",
        role: data.role ?? "student",
        courses,
      };
    })
  );

  users.sort((a, b) =>
    (a.displayName || a.email).localeCompare(b.displayName || b.email)
  );

  return { users, courseOptions };
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [courseOptions, setCourseOptions] = useState<CourseOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [courseFilter, setCourseFilter] = useState("all");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [phone, setPhone] = useState("");
  const [school, setSchool] = useState("");
  const [className, setClassName] = useState("");
  const [role, setRole] = useState("student");
  const [saving, setSaving] = useState(false);

  async function loadUsers() {
    try {
      const { users: list, courseOptions: options } =
        await fetchUsersWithCourses();
      setUsers(list);
      setCourseOptions(options);
    } catch (err) {
      console.error(err);
      setError("Failed to load users.");
    }
  }

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { users: list, courseOptions: options } =
          await fetchUsersWithCourses();
        if (!active) return;
        setUsers(list);
        setCourseOptions(options);
      } catch (err) {
        console.error(err);
        if (active) setError("Failed to load users.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  function handleEdit(u: UserDoc) {
    setEditingId(u.id);
    setDisplayName(u.displayName);
    setPhone(u.phone);
    setSchool(u.school);
    setClassName(u.className);
    setRole(u.role || "student");
    setError("");
  }

  function resetEdit() {
    setEditingId(null);
    setDisplayName("");
    setPhone("");
    setSchool("");
    setClassName("");
    setRole("student");
    setError("");
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!editingId) return;
    setSaving(true);
    setError("");

    try {
      await updateDoc(doc(db, "users", editingId), {
        displayName: displayName.trim(),
        phone: phone.trim(),
        school: school.trim(),
        className: className.trim(),
        role,
      });
      resetEdit();
      await loadUsers();
    } catch (err) {
      console.error(err);
      setError("Failed to update user.");
    } finally {
      setSaving(false);
    }
  }

  const filtered = users.filter((u) => {
    if (
      courseFilter !== "all" &&
      !u.courses.some((c) => c.courseId === courseFilter)
    ) {
      return false;
    }
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      u.email.toLowerCase().includes(q) ||
      u.displayName.toLowerCase().includes(q) ||
      u.school.toLowerCase().includes(q) ||
      u.courses.some((c) => c.courseTitle.toLowerCase().includes(q))
    );
  });

  const activeCourseTitle =
    courseFilter === "all"
      ? ""
      : courseOptions.find((c) => c.id === courseFilter)?.title ?? "";

  return (
    <div>
      <AdminPageHeader
        eyebrow="People"
        title="Users"
        description="View registered students, which courses they have, and edit their profiles."
        action={
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <div className="relative min-w-0 flex-1 sm:w-64 sm:flex-none">
              <Search
                className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <label htmlFor="admin-user-search" className="sr-only">
                Search users
              </label>
              <input
                id="admin-user-search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, email, course..."
                autoComplete="off"
                className="glass-input pl-11"
              />
            </div>
            <div className="w-full sm:w-52">
              <label htmlFor="admin-course-filter" className="sr-only">
                Filter users by course
              </label>
              <select
                id="admin-course-filter"
                value={courseFilter}
                onChange={(e) => setCourseFilter(e.target.value)}
                className="glass-input"
              >
                <option value="all">All courses</option>
                {courseOptions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
          </div>
        }
      />

      {editingId && (
        <form
          onSubmit={handleSave}
          className="glass-panel mb-6 border-primary/40 p-5 sm:p-6"
        >
          <h2 className="mb-4 font-display text-base font-semibold text-foreground">
            Edit User Profile
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="user-display-name" className="field-label">
                Display Name
              </label>
              <input
                id="user-display-name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="glass-input"
              />
            </div>
            <div>
              <label htmlFor="user-phone" className="field-label">
                Phone
              </label>
              <input
                id="user-phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="glass-input"
              />
            </div>
            <div>
              <label htmlFor="user-school" className="field-label">
                School / College
              </label>
              <input
                id="user-school"
                value={school}
                onChange={(e) => setSchool(e.target.value)}
                className="glass-input"
              />
            </div>
            <div>
              <label htmlFor="user-class" className="field-label">
                Class / Batch
              </label>
              <input
                id="user-class"
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                placeholder="e.g. HSC 26"
                className="glass-input"
              />
            </div>
            <div>
              <label htmlFor="user-role" className="field-label">
                Role
              </label>
              <select
                id="user-role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="glass-input"
              >
                <option value="student">Student</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="glass-btn-primary px-5 py-2.5 text-sm"
            >
              {saving ? (
                <Loader2
                  className="h-4 w-4 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Save className="h-4 w-4" aria-hidden="true" />
              )}
              {saving ? "Saving..." : "Save changes"}
            </button>
            <button
              type="button"
              onClick={resetEdit}
              className="glass-btn px-5 py-2.5 text-sm"
            >
              Cancel
            </button>
          </div>

          {error && (
            <p
              role="alert"
              className="mt-3 flex items-center gap-2 text-sm text-danger"
            >
              <CircleAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
              {error}
            </p>
          )}
        </form>
      )}

      {error && !editingId && (
        <p
          role="alert"
          className="glass-panel mb-4 flex items-center gap-2 border-danger/30 p-4 text-sm text-danger"
        >
          <CircleAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}

      {loading ? (
        <div className="glass-panel flex items-center gap-3 px-5 py-4 text-sm text-muted">
          <Loader2
            className="h-4 w-4 animate-spin text-primary"
            aria-hidden="true"
          />
          Loading users...
        </div>
      ) : (
        <>
          <p
            className="mb-3 text-xs text-muted"
            aria-live="polite"
            aria-atomic="true"
          >
            Showing {filtered.length} of {users.length}{" "}
            {users.length === 1 ? "user" : "users"}
            {activeCourseTitle ? ` with ${activeCourseTitle}` : ""}
          </p>

          {filtered.length === 0 ? (
            <div className="glass-panel px-6 py-10 text-center text-sm text-muted">
              No users found.
            </div>
          ) : (
            <div className="space-y-3">
              {filtered.map((u) => (
                <article key={u.id} className="glass-card p-4">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex min-w-0 items-center gap-3.5">
                      <span
                        className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-foreground/15 bg-linear-to-br from-primary/25 to-accent/15 font-display text-xs font-bold text-foreground"
                        aria-hidden="true"
                      >
                        {initialsOf(u)}
                      </span>
                      <div className="min-w-0">
                        <p className="flex flex-wrap items-center gap-2 font-display text-sm font-semibold text-foreground">
                          <span className="truncate">
                            {u.displayName || "Unnamed Student"}
                          </span>
                          {u.role === "admin" && (
                            <span className="rounded-full border border-primary/40 bg-primary/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">
                              Admin
                            </span>
                          )}
                        </p>
                        <p className="truncate text-xs text-muted">
                          {u.email}
                        </p>
                        <p className="mt-1 text-[11px] leading-relaxed text-muted">
                          {u.school || "No school"} •{" "}
                          {u.className || "No class"} •{" "}
                          {u.phone || "No phone"}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleEdit(u)}
                      className="glass-btn ml-auto px-4 py-2.5 text-xs"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit Profile
                    </button>
                  </div>

                  <div className="mt-4 border-t border-foreground/10 pt-3.5">
                    <div className="flex items-center gap-1.5">
                      <BookOpen
                        className="h-3.5 w-3.5 shrink-0 text-muted"
                        aria-hidden="true"
                      />
                      <h3 className="font-display text-[11px] font-semibold uppercase tracking-[0.18em] text-muted">
                        Courses
                      </h3>
                      <span className="rounded-full border border-foreground/12 bg-foreground/[0.06] px-1.5 py-0.5 text-[10px] font-bold tabular-nums leading-none text-foreground/80">
                        {u.courses.length}
                      </span>
                    </div>

                    {u.courses.length === 0 ? (
                      <p className="mt-2 text-xs text-muted">
                        No courses yet.
                      </p>
                    ) : (
                      <ul className="mt-2.5 flex flex-wrap gap-2">
                        {u.courses.map((c) => (
                          <li key={c.courseId} className="max-w-full">
                            <Link
                              href={`/admin/courses/${c.courseId}`}
                              title={`${c.courseTitle} — ${c.status}${
                                c.accessType ? ` (${c.accessType})` : ""
                              }`}
                              className="inline-flex max-w-full items-center gap-2 rounded-full border border-foreground/12 bg-foreground/[0.05] py-1 pl-3 pr-1.5 text-xs text-foreground/90 transition-colors hover:border-primary/50 hover:text-foreground"
                            >
                              <span
                                className={cn(
                                  "h-1.5 w-1.5 shrink-0 rounded-full",
                                  statusDot[c.status] ?? "bg-muted"
                                )}
                                aria-hidden="true"
                              />
                              <span className="max-w-[190px] truncate font-medium">
                                {c.courseTitle}
                              </span>
                              <span
                                className={cn(
                                  "rounded-full border px-2 py-0.5 text-[10px] font-semibold capitalize leading-none",
                                  statusTone[c.status] ??
                                    "border-foreground/15 bg-foreground/[0.06] text-muted"
                                )}
                              >
                                {c.status}
                              </span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
