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
import { CircleAlert, Loader2, Pencil, Trash2 } from "lucide-react";
import { db } from "@/lib/firebase";
import AdminPageHeader from "@/components/admin/AdminPageHeader";

type Creator = {
  id: string;
  name: string;
  initial: string;
  color: string;
  logo?: string;
};

async function fetchCreators(): Promise<Creator[]> {
  const snap = await getDocs(collection(db, "creators"));
  return snap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      name: data.name ?? "",
      initial: data.initial ?? "",
      color: data.color ?? "#10a878",
      logo: data.logo ?? "",
    };
  });
}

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
    try {
      setCreators(await fetchCreators());
    } catch (err) {
      console.error(err);
      setError("Failed to load creators.");
    }
  }

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const list = await fetchCreators();
        if (active) setCreators(list);
      } catch (err) {
        console.error(err);
        if (active) setError("Failed to load creators.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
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
      } else {
        await addDoc(collection(db, "creators"), payload);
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
      await loadCreators();
    } catch (err) {
      console.error(err);
      setError("Failed to delete creator.");
    }
  }

  return (
    <div>
      <AdminPageHeader
        eyebrow="Course creators"
        title="Creators"
        description="Add, edit, or remove course creators and their logo URLs."
      />

      <form onSubmit={handleSave} className="glass-panel mb-6 p-5 sm:p-6">
        <h2 className="mb-4 font-display text-base font-semibold text-foreground">
          {editingId ? "Edit creator" : "Add new creator"}
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="creator-name" className="field-label">
              Name
            </label>
            <input
              id="creator-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. ACS"
              className="glass-input"
            />
          </div>

          <div>
            <label htmlFor="creator-initial" className="field-label">
              Initial (1 letter, fallback)
            </label>
            <input
              id="creator-initial"
              value={initial}
              onChange={(e) => setInitial(e.target.value)}
              maxLength={2}
              placeholder="A"
              className="glass-input"
            />
          </div>

          <div>
            <label htmlFor="creator-color" className="field-label">
              Fallback color
            </label>
            <input
              id="creator-color"
              type="color"
              value={color}
              onChange={(e) => setColor(e.target.value)}
              className="glass-input h-[46px] cursor-pointer p-1"
            />
          </div>

          <div>
            <label htmlFor="creator-logo" className="field-label">
              Logo image URL
            </label>
            <input
              id="creator-logo"
              value={logo}
              onChange={(e) => setLogo(e.target.value)}
              placeholder="https://example.com/logo.png"
              className="glass-input"
            />
          </div>
        </div>

        <div className="mt-4 flex items-center gap-3">
          <span className="field-label mb-0">Preview</span>
          {logo ? (
            <img
              src={logo}
              alt={name || "logo"}
              className="h-12 w-12 rounded-xl border border-foreground/15 bg-foreground/10 object-cover"
            />
          ) : (
            <span
              className="grid h-12 w-12 place-items-center rounded-xl border border-foreground/15 font-display text-lg font-bold"
              style={{ backgroundColor: color, color: "var(--background)" }}
            >
              {(initial || name.charAt(0) || "?").toUpperCase()}
            </span>
          )}
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="glass-btn-primary px-5 py-2.5 text-sm"
          >
            {saving ? "Saving..." : editingId ? "Update" : "Add creator"}
          </button>

          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="glass-btn px-5 py-2.5 text-sm"
            >
              Cancel
            </button>
          )}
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

      {loading ? (
        <div className="glass-panel flex items-center gap-3 px-5 py-4 text-sm text-muted">
          <Loader2
            className="h-4 w-4 animate-spin text-primary"
            aria-hidden="true"
          />
          Loading creators...
        </div>
      ) : creators.length === 0 ? (
        <div className="glass-panel px-6 py-10 text-center text-sm text-muted">
          No creators yet. Add one above.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {creators.map((creator) => (
            <article
              key={creator.id}
              className="glass-card flex items-center justify-between gap-3 p-4"
            >
              <div className="flex min-w-0 items-center gap-3">
                {creator.logo ? (
                  <img
                    src={creator.logo}
                    alt={creator.name}
                    className="h-11 w-11 shrink-0 rounded-xl border border-foreground/15 bg-foreground/10 object-cover"
                  />
                ) : (
                  <span
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-foreground/15 font-display text-base font-bold"
                    style={{
                      backgroundColor: creator.color,
                      color: "var(--background)",
                    }}
                  >
                    {creator.initial}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="truncate font-display text-sm font-semibold text-foreground">
                    {creator.name}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-muted">
                    {creator.logo ? "Image logo" : creator.color}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 gap-1.5">
                <button
                  type="button"
                  onClick={() => handleEdit(creator)}
                  className="glass-icon-btn h-9 w-9"
                  aria-label={`Edit ${creator.name}`}
                >
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(creator.id, creator.name)}
                  className="glass-icon-btn h-9 w-9 text-danger hover:border-danger/60"
                  aria-label={`Delete ${creator.name}`}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
