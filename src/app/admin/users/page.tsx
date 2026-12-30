"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { collection, deleteDoc, doc, getDocs, updateDoc } from "firebase/firestore";
import { BookOpen, Search, ShieldCheck, ShieldOff, Trash2, UserCog } from "lucide-react";
import {
  AdminPanel,
  Badge,
  EmptyState,
  Field,
  Notice,
  PageHeading,
  StatCard,
  btnDanger,
  btnPrimary,
  btnSecondary,
  inputClass,
  selectClass,
} from "@/components/admin/ui";
import { auth, db } from "@/lib/firebase";
import { logAdminAction } from "@/lib/site-settings";

type UserCourse = {
  courseId: string;
  courseTitle: string;
  status: string;
  accessType: string;
};

type UserDoc = {
  id: string;
  email: string;
  displayName: string;
  phone: string;
  school: string;
  className: string;
  role: string;
  suspended: boolean;
  joinedAt: number;
  courses: UserCourse[];
};

const COURSE_STATUS_ORDER: Record<string, number> = {
  approved: 0,
  pending: 1,
  rejected: 2,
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

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [loadedAt, setLoadedAt] = useState(0);

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortKey, setSortKey] = useState<"recent" | "name">("recent");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [phone, setPhone] = useState("");
  const [school, setSchool] = useState("");
  const [className, setClassName] = useState("");
  const [role, setRole] = useState("student");
  const [saving, setSaving] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, "users"));
      const list: UserDoc[] = await Promise.all(
        snap.docs.map(async (d) => {
          const data = d.data();
          let courses: UserCourse[] = [];
          try {
            const enrollSnap = await getDocs(
              collection(db, "users", d.id, "enrollments")
            );
            courses = enrollSnap.docs.map((enrollDoc) => {
              const row = enrollDoc.data();
              return {
                courseId: enrollDoc.id,
                courseTitle: row.courseTitle ?? enrollDoc.id,
                status: row.status ?? "pending",
                accessType: row.accessType ?? "",
              };
            });
            courses.sort(
              (a, b) =>
                (COURSE_STATUS_ORDER[a.status] ?? 9) -
                  (COURSE_STATUS_ORDER[b.status] ?? 9) ||
                a.courseTitle.localeCompare(b.courseTitle)
            );
          } catch (err) {
            console.warn(`Failed to load courses for user ${d.id}:`, err);
          }
          return {
            id: d.id,
            email: data.email ?? "",
            displayName: data.displayName ?? "",
            phone: data.phone ?? "",
            school: data.school ?? "",
            className: data.className ?? "",
            role: data.role === "admin" ? "admin" : "student",
            suspended: data.suspended === true,
            joinedAt: toMillis(data.createdAt),
            courses,
          };
        })
      );
      setUsers(list);
      setLoadedAt(Date.now());
    } catch (err) {
      console.error(err);
      setError("Failed to load users.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const currentUid = auth.currentUser?.uid ?? "";

  function handleEdit(u: UserDoc) {
    setEditingId(u.id);
    setDisplayName(u.displayName);
    setPhone(u.phone);
    setSchool(u.school);
    setClassName(u.className);
    setRole(u.role);
    setError("");
    setNotice("");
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
    setNotice("");

    try {
      const target = users.find((u) => u.id === editingId);
      if (editingId === currentUid && role !== "admin") {
        setError("You cannot remove your own admin role.");
        return;
      }
      await updateDoc(doc(db, "users", editingId), {
        displayName: displayName.trim(),
        phone: phone.trim(),
        school: school.trim(),
        className: className.trim(),
        role,
      });
      await logAdminAction(
        "User profile updated",
        `${displayName.trim() || target?.email || editingId} · role ${role}`
      );
      setNotice("User updated.");
      resetEdit();
      await loadUsers();
    } catch (err) {
      console.error(err);
      setError("Failed to update user.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleSuspended(u: UserDoc) {
    if (u.id === currentUid) {
      setError("You cannot suspend your own account.");
      return;
    }
    setBusyId(u.id);
    setError("");
    setNotice("");
    try {
      const next = !u.suspended;
      await updateDoc(doc(db, "users", u.id), { suspended: next });
      await logAdminAction(
        next ? "User suspended" : "User reactivated",
        u.email || u.displayName || u.id
      );
      setNotice(
        next
          ? `${u.displayName || u.email} can no longer sign in.`
          : `${u.displayName || u.email} can sign in again.`
      );
      await loadUsers();
    } catch (err) {
      console.error(err);
      setError("Failed to change the account status.");
    } finally {
      setBusyId(null);
    }
  }

  async function toggleRole(u: UserDoc) {
    if (u.id === currentUid) {
      setError("You cannot change your own role.");
      return;
    }
    setBusyId(u.id);
    setError("");
    setNotice("");
    try {
      const next = u.role === "admin" ? "student" : "admin";
      await updateDoc(doc(db, "users", u.id), { role: next });
      await logAdminAction(
        next === "admin" ? "Admin access granted" : "Admin access removed",
        u.email || u.displayName || u.id
      );
      setNotice(
        next === "admin"
          ? `${u.email} is now an admin.`
          : `${u.email} is now a student.`
      );
      await loadUsers();
    } catch (err) {
      console.error(err);
      setError("Failed to change the role.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(u: UserDoc) {
    if (u.id === currentUid) {
      setError("You cannot delete your own account.");
      return;
    }
    const ok = window.confirm(
      `Delete the profile for “${u.displayName || u.email || u.id}”? Their Firebase sign-in still exists, but their saved data in Firestore is removed.`
    );
    if (!ok) return;

    setBusyId(u.id);
    setError("");
    setNotice("");
    try {
      await deleteDoc(doc(db, "users", u.id));
      await logAdminAction("User deleted", u.email || u.displayName || u.id);
      setNotice("User profile deleted.");
      if (editingId === u.id) resetEdit();
      await loadUsers();
    } catch (err) {
      console.error(err);
      setError("Failed to delete the user.");
    } finally {
      setBusyId(null);
    }
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = users.filter((u) => {
      if (roleFilter !== "all" && u.role !== roleFilter) return false;
      if (statusFilter === "suspended" && !u.suspended) return false;
      if (statusFilter === "active" && u.suspended) return false;
      if (!q) return true;
      return (
        u.email.toLowerCase().includes(q) ||
        u.displayName.toLowerCase().includes(q) ||
        u.school.toLowerCase().includes(q) ||
        u.className.toLowerCase().includes(q)
      );
    });

    return list.sort((a, b) =>
      sortKey === "name"
        ? (a.displayName || a.email).localeCompare(b.displayName || b.email)
        : b.joinedAt - a.joinedAt
    );
  }, [users, search, roleFilter, statusFilter, sortKey]);

  const weekAgo = loadedAt - 7 * 24 * 60 * 60 * 1000;
  const newThisWeek = users.filter((u) => u.joinedAt > weekAgo).length;
  const admins = users.filter((u) => u.role === "admin").length;
  const suspended = users.filter((u) => u.suspended).length;

  return (
    <div>
      <PageHeading
        title="Users"
        description="Every registered account with the courses they have bought or requested. Edit profiles, grant admin access, pause sign-ins or remove a profile."
      />

      {(error || notice) && (
        <div className="mb-4 space-y-2">
          {error && <Notice tone="danger">{error}</Notice>}
          {notice && !error && <Notice tone="success">{notice}</Notice>}
        </div>
      )}

      <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="All users" value={users.length} />
        <StatCard label="New this week" value={newThisWeek} />
        <StatCard label="Admins" value={admins} />
        <StatCard label="Suspended" value={suspended} />
      </div>

      {editingId && (
        <form
          onSubmit={handleSave}
          className="mb-5 rounded-2xl border border-brand/40 bg-white/[0.035] p-5"
        >
          <div className="mb-4 flex items-center gap-2">
            <UserCog className="h-4 w-4 text-brand" aria-hidden="true" />
            <h2 className="text-[15px] font-semibold text-white">
              Edit user profile
            </h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Display name" htmlFor="user-display-name">
              <input
                id="user-display-name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="Phone" htmlFor="user-phone">
              <input
                id="user-phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="School / College" htmlFor="user-school">
              <input
                id="user-school"
                value={school}
                onChange={(e) => setSchool(e.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="Class / Batch" htmlFor="user-class">
              <input
                id="user-class"
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                placeholder="e.g. HSC 26"
                className={inputClass}
              />
            </Field>
            <Field label="Role" htmlFor="user-role">
              <select
                id="user-role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className={selectClass}
              >
                <option value="student" className="bg-coal">
                  Student
                </option>
                <option value="admin" className="bg-coal">
                  Admin
                </option>
              </select>
            </Field>
          </div>

          <div className="mt-4 flex gap-2">
            <button type="submit" disabled={saving} className={btnPrimary}>
              {saving ? "Saving…" : "Save changes"}
            </button>
            <button type="button" onClick={resetEdit} className={btnSecondary}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <AdminPanel
        title={`Accounts · ${filtered.length} of ${users.length}`}
        description="Search by name, email, school or batch."
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative sm:col-span-2 lg:col-span-1">
            <label htmlFor="user-search" className="sr-only">
              Search users
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35"
              aria-hidden="true"
            />
            <input
              id="user-search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search users"
              className={`${inputClass} pl-9`}
            />
          </div>
          <div>
            <label htmlFor="user-filter-role" className="sr-only">
              Filter by role
            </label>
            <select
              id="user-filter-role"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className={selectClass}
            >
              <option value="all" className="bg-coal">
                Any role
              </option>
              <option value="student" className="bg-coal">
                Students
              </option>
              <option value="admin" className="bg-coal">
                Admins
              </option>
            </select>
          </div>
          <div>
            <label htmlFor="user-filter-status" className="sr-only">
              Filter by status
            </label>
            <select
              id="user-filter-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className={selectClass}
            >
              <option value="all" className="bg-coal">
                Any status
              </option>
              <option value="active" className="bg-coal">
                Active
              </option>
              <option value="suspended" className="bg-coal">
                Suspended
              </option>
            </select>
          </div>
          <div>
            <label htmlFor="user-sort" className="sr-only">
              Sort users
            </label>
            <select
              id="user-sort"
              value={sortKey}
              onChange={(e) => setSortKey(e.target.value as "recent" | "name")}
              className={selectClass}
            >
              <option value="recent" className="bg-coal">
                Newest first
              </option>
              <option value="name" className="bg-coal">
                Name A–Z
              </option>
            </select>
          </div>
        </div>

        <div className="mt-4">
          {loading ? (
            <div className="space-y-2">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-20 animate-pulse rounded-2xl border border-white/10 bg-white/[0.03]"
                />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <EmptyState
              title="No users found"
              description="Try a different search term or clear the filters."
            />
          ) : (
            <ul className="space-y-2">
              {filtered.map((u) => {
                const busy = busyId === u.id;
                const isSelf = u.id === currentUid;
                return (
                  <li
                    key={u.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-black/20 p-4"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-[13.5px] font-bold text-white">
                          {u.displayName || "Unnamed student"}
                        </p>
                        {u.role === "admin" && <Badge tone="brand">Admin</Badge>}
                        {u.suspended && <Badge tone="danger">Suspended</Badge>}
                        {isSelf && <Badge tone="neutral">You</Badge>}
                      </div>
                      <p className="mt-0.5 truncate text-[12px] text-mist">
                        {u.email || "No email"}
                      </p>
                      <p className="mt-1 text-[11.5px] text-white/40">
                        {u.school || "No school"} · {u.className || "No batch"} ·{" "}
                        {u.phone || "No phone"} ·{" "}
                        {u.joinedAt
                          ? `Joined ${new Date(u.joinedAt).toLocaleDateString()}`
                          : "Join date unknown"}
                      </p>
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        <span className="sr-only">Courses:</span>
                        {u.courses.length === 0 ? (
                          <span className="text-[11.5px] text-white/35">
                            No courses yet
                          </span>
                        ) : (
                          u.courses.map((course) => (
                            <span
                              key={course.courseId}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] py-1 pl-2 pr-1.5 text-[11.5px] leading-none text-white/80"
                            >
                              <BookOpen
                                className="h-3 w-3 shrink-0 text-white/40"
                                aria-hidden="true"
                              />
                              <span className="max-w-[220px] truncate">
                                {course.courseTitle}
                              </span>
                              <Badge
                                tone={
                                  course.status === "approved"
                                    ? "success"
                                    : course.status === "rejected"
                                      ? "danger"
                                      : "warning"
                                }
                              >
                                {course.status}
                              </Badge>
                            </span>
                          ))
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleEdit(u)}
                        className={btnSecondary}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={busy || isSelf}
                        onClick={() => toggleRole(u)}
                        title={
                          isSelf
                            ? "You cannot change your own role"
                            : u.role === "admin"
                              ? "Remove admin access"
                              : "Grant admin access"
                        }
                        className={btnSecondary}
                      >
                        {u.role === "admin" ? (
                          <ShieldOff className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        {u.role === "admin" ? "Remove admin" : "Make admin"}
                      </button>
                      <button
                        type="button"
                        disabled={busy || isSelf}
                        onClick={() => toggleSuspended(u)}
                        title={
                          isSelf
                            ? "You cannot suspend your own account"
                            : u.suspended
                              ? "Allow this account to sign in again"
                              : "Block this account from signing in"
                        }
                        className={btnSecondary}
                      >
                        {u.suspended ? "Reactivate" : "Suspend"}
                      </button>
                      <button
                        type="button"
                        disabled={busy || isSelf}
                        onClick={() => handleDelete(u)}
                        aria-label={`Delete ${u.displayName || u.email}`}
                        className={btnDanger}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </AdminPanel>
    </div>
  );
}
