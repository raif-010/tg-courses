"use client";

import { useEffect, useState } from "react";
import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { logAdminAction } from "@/lib/site-settings";

type Creator = {
  id: string;
  name: string;
  initial: string;
  color: string;
  logo?: string;
};

export default function AdminCreatorsPage() {
  const [creators, setCreators] = useState<Creator[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [name, setName] = useState("");
  const [initial, setInitial] = useState("");
  const [color, setColor] = useState("#10a878");
  const [logo, setLogo] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function loadCreators() {
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, "creators"));
      const list: Creator[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: data.name ?? "",
          initial: data.initial ?? "",
          color: data.color ?? "#10a878",
          logo: data.logo ?? "",
        };
      });
      setCreators(list);
    } catch (err) {
      console.error(err);
      setError("Failed to load creators.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCreators();
  }, []);

  function resetForm() {
    setName("");
    setInitial("");
    setColor("#10a878");
    setLogo("");
    setEditingId(null);
    setError("");
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!name.trim()) {
      setError("Name is required.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        initial: (initial.trim() || name.trim().charAt(0)).toUpperCase(),
        color,
        logo: logo.trim(),
      };

      if (editingId) {
        await updateDoc(doc(db, "creators", editingId), payload);
        await logAdminAction("Creator updated", payload.name);
      } else {
        await addDoc(collection(db, "creators"), payload);
        await logAdminAction("Creator created", payload.name);
      }
      resetForm();
      await loadCreators();
    } catch (err) {
      console.error(err);
      setError("Failed to save creator.");
    } finally {
      setSaving(false);
    }
  }

  function handleEdit(creator: Creator) {
    setEditingId(creator.id);
    setName(creator.name);
    setInitial(creator.initial);
    setColor(creator.color);
    setLogo(creator.logo ?? "");
    setError("");
  }

  async function handleDelete(id: string, creatorName: string) {
    const ok = window.confirm(`Delete creator "${creatorName}"?`);
    if (!ok) return;

    try {
      await deleteDoc(doc(db, "creators", id));
      await logAdminAction("Creator deleted", creatorName);
      await loadCreators();
    } catch (err) {
      console.error(err);
      setError("Failed to delete creator.");
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-1">Creators</h1>
      <p className="text-sm text-gray-400 mb-6">
        Add, edit, or remove course creators and their logo URLs.
      </p>

      <form
        onSubmit={handleSave}
        className="mb-6 rounded-2xl border border-white/10 bg-white/[0.04] p-5"
      >
        <h2 className="text-lg font-semibold mb-4">
          {editingId ? "Edit creator" : "Add new creator"}
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs text-gray-400 mb-1">Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. ACS"
              className="w-full rounded-xl bg-black/30 border border-white/15 px-4 py-2.5 text-sm outline-none focus:border-orange-400"
            />
          </div>

          <div>
            <label className="block text-xs text-gray-400 mb-1">
              Initial (1 letter, fallback)
            </label>
            <input
              value={initial}
              onChange={(e) => setInitial(e.target.value)}
              maxLength={2}
              placeholder="A"
              className="w-full rounded-xl bg-black/30 border border-white/15 px-4 py-2.5 text-sm outline-none focus:border-orange-400"
            />
          </div>

          <div>
            <label className="block text-xs text-gray-400 mb-1">
              Fallback color
            </label>
            <input
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="h-[42px] w-full rounded-xl border border-white/15 bg-black/30 cursor-pointer"
            />
          </div>

          <div>
            <label className="block text-xs text-gray-400 mb-1">
              Logo image URL
            </label>
            <input
              value={logo}
              onChange={(e) => setLogo(e.target.value)}
              placeholder="https://example.com/logo.png"
              className="w-full rounded-xl bg-black/30 border border-white/15 px-4 py-2.5 text-sm outline-none focus:border-orange-400"
            />
          </div>
        </div>

        {/* Preview */}
        <div className="mt-4 flex items-center gap-3">
          <span className="text-xs text-gray-400">Preview:</span>
          {logo ? (
            <img
              src={logo}
              alt={name || "logo"}
              className="h-12 w-12 rounded-full border border-white/20 object-cover bg-white/10"
            />
          ) : (
            <span
              className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-white/30 text-lg font-black text-black"
              style={{ backgroundColor: color }}
            >
              {(initial || name.charAt(0) || "?").toUpperCase()}
            </span>
          )}
        </div>

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={saving}
            className="glass-button-orange rounded-full px-5 py-2.5 text-sm font-bold disabled:opacity-50"
          >
            {saving ? "Saving..." : editingId ? "Update" : "Add creator"}
          </button>

          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="glass-button rounded-full px-5 py-2.5 text-sm"
            >
              Cancel
            </button>
          )}
        </div>

        {error && <p className="mt-3 text-sm text-red-400">{error}</p>}
      </form>

      {loading ? (
        <p className="text-sm text-gray-400">Loading creators...</p>
      ) : creators.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-white/[0.04] py-10 text-center text-sm text-gray-400">
          No creators yet. Add one above.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {creators.map((creator) => (
            <div
              key={creator.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4"
            >
              <div className="flex items-center gap-3 min-w-0">
                {creator.logo ? (
                  <img
                    src={creator.logo}
                    alt={creator.name}
                    className="h-11 w-11 shrink-0 rounded-full border border-white/20 object-cover bg-white/10"
                  />
                ) : (
                  <span
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-white/30 text-lg font-black text-black"
                    style={{ backgroundColor: creator.color }}
                  >
                    {creator.initial}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold">
                    {creator.name}
                  </p>
                  <p className="text-[11px] text-gray-400 truncate">
                    {creator.logo ? "Image logo" : creator.color}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 gap-2">
                <button
                  onClick={() => handleEdit(creator)}
                  className="glass-button rounded-full px-3 py-1.5 text-xs"
                >
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(creator.id, creator.name)}
                  className="rounded-full border border-red-400/40 bg-red-500/10 px-3 py-1.5 text-xs text-red-300 hover:bg-red-500/20"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
