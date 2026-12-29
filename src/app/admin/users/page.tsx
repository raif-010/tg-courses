"use client";

import { useEffect, useState } from "react";
import {
  collection,
  getDocs,
  doc,
  updateDoc,
} from "firebase/firestore";
import { db } from "@/lib/firebase";

type UserDoc = {
  id: string;
  email: string;
  displayName: string;
  phone: string;
  school: string;
  className: string;
  role: string;
};

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [phone, setPhone] = useState("");
  const [school, setSchool] = useState("");
  const [className, setClassName] = useState("");
  const [role, setRole] = useState("student");
  const [saving, setSaving] = useState(false);

  async function loadUsers() {
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, "users"));
      const list: UserDoc[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          email: data.email ?? "",
          displayName: data.displayName ?? "",
          phone: data.phone ?? "",
          school: data.school ?? "",
          className: data.className ?? "",
          role: data.role ?? "student",
        };
      });
      setUsers(list);
    } catch (err) {
      console.error(err);
      setError("Failed to load users.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadUsers();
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
    const q = search.toLowerCase();
    return (
      u.email.toLowerCase().includes(q) ||
      u.displayName.toLowerCase().includes(q) ||
      u.school.toLowerCase().includes(q)
    );
  });

  return (
    <div>
      <h1 className="text-2xl font-bold mb-1">Users</h1>
      <p className="text-sm text-gray-400 mb-6">
        View registered students and edit their profiles.
      </p>

      {editingId && (
        <form
          onSubmit={handleSave}
          className="mb-6 rounded-2xl border border-orange-400/40 bg-white/[0.04] p-5"
        >
          <h2 className="text-lg font-semibold mb-4">
            Edit User Profile
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs text-gray-400 mb-1">
                Display Name
              </label>
              <input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full rounded-xl bg-black/30 border border-white/15 px-4 py-2.5 text-sm outline-none focus:border-orange-400"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">
                Phone
              </label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-xl bg-black/30 border border-white/15 px-4 py-2.5 text-sm outline-none focus:border-orange-400"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">
                School / College
              </label>
              <input
                value={school}
                onChange={(e) => setSchool(e.target.value)}
                className="w-full rounded-xl bg-black/30 border border-white/15 px-4 py-2.5 text-sm outline-none focus:border-orange-400"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">
                Class / Batch
              </label>
              <input
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                placeholder="e.g. HSC 26"
                className="w-full rounded-xl bg-black/30 border border-white/15 px-4 py-2.5 text-sm outline-none focus:border-orange-400"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">
                Role
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full rounded-xl bg-black/30 border border-white/15 px-4 py-2.5 text-sm outline-none focus:border-orange-400"
              >
                <option value="student" className="bg-[#0a1512]">Student</option>
                <option value="admin" className="bg-[#0a1512]">Admin</option>
              </select>
            </div>
          </div>

          <div className="mt-4 flex gap-3">
            <button
              type="submit"
              disabled={saving}
              className="glass-button-orange rounded-full px-5 py-2.5 text-sm font-bold disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save changes"}
            </button>
            <button
              type="button"
              onClick={resetEdit}
              className="glass-button rounded-full px-5 py-2.5 text-sm"
            >
              Cancel
            </button>
          </div>
          {error && <p className="mt-3 text-sm text-red-400">{error}</p>}
        </form>
      )}

      <div className="mb-4 flex justify-end">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, email, school..."
          className="rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs text-white outline-none focus:border-orange-400 sm:w-64"
        />
      </div>

      {loading ? (
        <p className="text-sm text-gray-400">Loading users...</p>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-white/[0.04] py-10 text-center text-sm text-gray-400">
          No users found.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((u) => (
            <div
              key={u.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.04] p-4"
            >
              <div className="min-w-0">
                <p className="text-sm font-bold">
                  {u.displayName || "Unnamed Student"}{" "}
                  {u.role === "admin" && (
                    <span className="ml-2 rounded-full bg-orange-500/20 border border-orange-400/40 px-2 py-0.5 text-[10px] text-orange-300">
                      Admin
                    </span>
                  )}
                </p>
                <p className="text-xs text-gray-400">{u.email}</p>
                <p className="text-[11px] text-gray-500 mt-1">
                  {u.school || "No school"} • {u.className || "No class"} •{" "}
                  {u.phone || "No phone"}
                </p>
              </div>

              <button
                onClick={() => handleEdit(u)}
                className="glass-button rounded-full px-4 py-2 text-xs"
              >
                Edit Profile
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}