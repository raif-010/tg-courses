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
import { isSiteSettingsId, logAdminAction } from "@/lib/site-settings";

type Banner = {
  id: string;
  title: string;
  highlight: string;
  subtitle: string;
  details: string;
  tag: string;
  course: string;
  image: string;
};

export default function AdminBannerPage() {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [title, setTitle] = useState("");
  const [highlight, setHighlight] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [details, setDetails] = useState("");
  const [tag, setTag] = useState("HSC '26");
  const [course, setCourse] = useState("");
  const [image, setImage] = useState("");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function loadBanners() {
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, "banners"));
      const list: Banner[] = snap.docs
        .filter((d) => !isSiteSettingsId(d.id))
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            title: data.title ?? "",
            highlight: data.highlight ?? "",
            subtitle: data.subtitle ?? "",
            details: data.details ?? "",
            tag: data.tag ?? "",
            course: data.course ?? "",
            image: data.image ?? "",
          };
        });
      setBanners(list);
    } catch (err) {
      console.error(err);
      setError("Failed to load banners.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBanners();
  }, []);

  function resetForm() {
    setTitle("");
    setHighlight("");
    setSubtitle("");
    setDetails("");
    setTag("HSC '26");
    setCourse("");
    setImage("");
    setEditingId(null);
    setError("");
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!title.trim()) {
      setError("Title is required.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        highlight: highlight.trim(),
        subtitle: subtitle.trim(),
        details: details.trim(),
        tag: tag.trim(),
        course: course.trim(),
        image: image.trim(),
      };

      if (editingId) {
        await updateDoc(doc(db, "banners", editingId), payload);
        await logAdminAction("Banner updated", payload.title);
      } else {
        await addDoc(collection(db, "banners"), payload);
        await logAdminAction("Banner created", payload.title);
      }

      resetForm();
      await loadBanners();
    } catch (err) {
      console.error(err);
      setError("Failed to save banner.");
    } finally {
      setSaving(false);
    }
  }

  function handleEdit(b: Banner) {
    setEditingId(b.id);
    setTitle(b.title);
    setHighlight(b.highlight);
    setSubtitle(b.subtitle);
    setDetails(b.details);
    setTag(b.tag);
    setCourse(b.course);
    setImage(b.image);
    setError("");
  }

  async function handleDelete(id: string, label: string) {
    const ok = window.confirm(`Delete banner "${label}"?`);
    if (!ok) return;
    try {
      await deleteDoc(doc(db, "banners", id));
      await logAdminAction("Banner deleted", label);
      await loadBanners();
    } catch (err) {
      console.error(err);
      setError("Failed to delete banner.");
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-1">Banner / Featured Slider</h1>
      <p className="text-sm text-gray-400 mb-6">
        Edit the featured course slides shown on the home page.
      </p>

      <form
        onSubmit={handleSave}
        className="mb-6 rounded-2xl border border-white/10 bg-white/[0.04] p-5"
      >
        <h2 className="text-lg font-semibold mb-4">
          {editingId ? "Edit banner" : "Add new banner"}
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs text-gray-400 mb-1">Title</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Engineering Physics"
              className="w-full rounded-xl bg-black/30 border border-white/15 px-4 py-2.5 text-sm outline-none focus:border-orange-400"
            />
          </div>

          <div>
            <label className="block text-xs text-gray-400 mb-1">
              Highlight word (orange)
            </label>
            <input
              value={highlight}
              onChange={(e) => setHighlight(e.target.value)}
              placeholder="e.g. Batch"
              className="w-full rounded-xl bg-black/30 border border-white/15 px-4 py-2.5 text-sm outline-none focus:border-orange-400"
            />
          </div>

          <div>
            <label className="block text-xs text-gray-400 mb-1">Subtitle</label>
            <input
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="e.g. Chinmoy's Physics Solutions"
              className="w-full rounded-xl bg-black/30 border border-white/15 px-4 py-2.5 text-sm outline-none focus:border-orange-400"
            />
          </div>

          <div>
            <label className="block text-xs text-gray-400 mb-1">Details</label>
            <input
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="e.g. Multi-Platform Special • 10 chapters"
              className="w-full rounded-xl bg-black/30 border border-white/15 px-4 py-2.5 text-sm outline-none focus:border-orange-400"
            />
          </div>

          <div>
            <label className="block text-xs text-gray-400 mb-1">Tag</label>
            <input
              value={tag}
              onChange={(e) => setTag(e.target.value)}
              placeholder="HSC '26 • ENGINEERING"
              className="w-full rounded-xl bg-black/30 border border-white/15 px-4 py-2.5 text-sm outline-none focus:border-orange-400"
            />
          </div>

          <div>
            <label className="block text-xs text-gray-400 mb-1">
              Course ID (links to /courses/...)
            </label>
            <input
              value={course}
              onChange={(e) => setCourse(e.target.value)}
              placeholder="e.g. physics"
              className="w-full rounded-xl bg-black/30 border border-white/15 px-4 py-2.5 text-sm outline-none focus:border-orange-400"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs text-gray-400 mb-1">
              Background image URL
            </label>
            <input
              value={image}
              onChange={(e) => setImage(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-xl bg-black/30 border border-white/15 px-4 py-2.5 text-sm outline-none focus:border-orange-400"
            />
          </div>
        </div>

        {image && (
          <div className="mt-4">
            <span className="text-xs text-gray-400 block mb-1">Preview:</span>
            <div
              className="h-32 w-full max-w-md rounded-xl border border-white/15 bg-cover bg-center"
              style={{ backgroundImage: `url("${image}")` }}
            />
          </div>
        )}

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={saving}
            className="glass-button-orange rounded-full px-5 py-2.5 text-sm font-bold disabled:opacity-50"
          >
            {saving ? "Saving..." : editingId ? "Update banner" : "Add banner"}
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
        <p className="text-sm text-gray-400">Loading banners...</p>
      ) : banners.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-white/[0.04] py-10 text-center text-sm text-gray-400">
          No banners yet. Add one above.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {banners.map((b) => (
            <div
              key={b.id}
              className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04]"
            >
              <div
                className="h-32 bg-cover bg-center"
                style={{ backgroundImage: `url("${b.image}")` }}
              />
              <div className="p-4">
                <p className="text-sm font-bold">
                  {b.title}{" "}
                  <span className="text-orange-400">{b.highlight}</span>
                </p>
                <p className="text-xs text-gray-400 mt-1">
                  {b.subtitle}
                </p>
                <p className="text-[11px] text-gray-500 mt-1">
                  {b.tag} • Course: {b.course || "—"}
                </p>

                <div className="mt-4 flex gap-2">
                  <button
                    onClick={() => handleEdit(b)}
                    className="glass-button flex-1 rounded-full px-3 py-1.5 text-xs"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(b.id, b.title)}
                    className="rounded-full border border-red-400/40 bg-red-500/10 px-3 py-1.5 text-xs text-red-300 hover:bg-red-500/20"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
