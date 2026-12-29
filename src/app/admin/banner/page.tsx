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
import {
  CircleAlert,
  Image as ImageIcon,
  Loader2,
  Pencil,
  Trash2,
} from "lucide-react";
import { db } from "@/lib/firebase";
import AdminPageHeader from "@/components/admin/AdminPageHeader";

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

async function fetchBanners(): Promise<Banner[]> {
  const snap = await getDocs(collection(db, "banners"));
  return snap.docs.map((d) => {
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
}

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
    try {
      setBanners(await fetchBanners());
    } catch (err) {
      console.error(err);
      setError("Failed to load banners.");
    }
  }

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const list = await fetchBanners();
        if (active) setBanners(list);
      } catch (err) {
        console.error(err);
        if (active) setError("Failed to load banners.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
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
      } else {
        await addDoc(collection(db, "banners"), payload);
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
      await loadBanners();
    } catch (err) {
      console.error(err);
      setError("Failed to delete banner.");
    }
  }

  return (
    <div>
      <AdminPageHeader
        eyebrow="Home page"
        title="Banner / Featured Slider"
        description="Edit the featured course slides shown on the home page."
      />

      <form onSubmit={handleSave} className="glass-panel mb-6 p-5 sm:p-6">
        <h2 className="mb-4 font-display text-base font-semibold text-foreground">
          {editingId ? "Edit banner" : "Add new banner"}
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="banner-title" className="field-label">
              Title
            </label>
            <input
              id="banner-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Engineering Physics"
              className="glass-input"
            />
          </div>

          <div>
            <label htmlFor="banner-highlight" className="field-label">
              Highlight word (amber)
            </label>
            <input
              id="banner-highlight"
              value={highlight}
              onChange={(e) => setHighlight(e.target.value)}
              placeholder="e.g. Batch"
              className="glass-input"
            />
          </div>

          <div>
            <label htmlFor="banner-subtitle" className="field-label">
              Subtitle
            </label>
            <input
              id="banner-subtitle"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="e.g. Chinmoy's Physics Solutions"
              className="glass-input"
            />
          </div>

          <div>
            <label htmlFor="banner-details" className="field-label">
              Details
            </label>
            <input
              id="banner-details"
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="e.g. Multi-Platform Special • 10 chapters"
              className="glass-input"
            />
          </div>

          <div>
            <label htmlFor="banner-tag" className="field-label">
              Tag
            </label>
            <input
              id="banner-tag"
              value={tag}
              onChange={(e) => setTag(e.target.value)}
              placeholder="HSC '26 • ENGINEERING"
              className="glass-input"
            />
          </div>

          <div>
            <label htmlFor="banner-course" className="field-label">
              Course ID (links to /courses/...)
            </label>
            <input
              id="banner-course"
              value={course}
              onChange={(e) => setCourse(e.target.value)}
              placeholder="e.g. physics"
              className="glass-input"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="banner-image" className="field-label">
              Background image URL
            </label>
            <input
              id="banner-image"
              value={image}
              onChange={(e) => setImage(e.target.value)}
              placeholder="https://..."
              className="glass-input"
            />
          </div>
        </div>

        {image && (
          <div className="mt-4">
            <span className="field-label">Preview</span>
            <img
              src={image}
              alt="Banner preview"
              className="h-32 w-full max-w-md rounded-2xl border border-foreground/15 bg-foreground/10 object-cover"
            />
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="glass-btn-primary px-5 py-2.5 text-sm"
          >
            {saving
              ? "Saving..."
              : editingId
                ? "Update banner"
                : "Add banner"}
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
          Loading banners...
        </div>
      ) : banners.length === 0 ? (
        <div className="glass-panel px-6 py-10 text-center text-sm text-muted">
          No banners yet. Add one above.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {banners.map((b) => (
            <article key={b.id} className="glass-card overflow-hidden">
              <div className="relative h-36 w-full overflow-hidden">
                {b.image ? (
                  <img
                    src={b.image}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="grid h-full w-full place-items-center bg-foreground/[0.05]">
                    <ImageIcon
                      className="h-6 w-6 text-muted"
                      aria-hidden="true"
                    />
                  </div>
                )}
                <div
                  className="absolute inset-0 bg-linear-to-t from-background/80 via-transparent to-transparent"
                  aria-hidden="true"
                />
              </div>

              <div className="p-4">
                <p className="font-display text-sm font-bold text-foreground">
                  {b.title}{" "}
                  <span className="text-primary">{b.highlight}</span>
                </p>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  {b.subtitle}
                </p>
                {b.details && (
                  <p className="mt-1 text-[11px] leading-relaxed text-muted">
                    {b.details}
                  </p>
                )}
                <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-medium text-muted">
                  {b.tag && (
                    <span className="rounded-full border border-foreground/15 bg-foreground/[0.06] px-2.5 py-1">
                      {b.tag}
                    </span>
                  )}
                  <span className="rounded-full border border-foreground/15 bg-foreground/[0.06] px-2.5 py-1">
                    Course: {b.course || "—"}
                  </span>
                </div>

                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleEdit(b)}
                    className="glass-btn flex-1 px-3.5 py-2 text-xs"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(b.id, b.title)}
                    className="glass-btn-danger px-3.5 py-2 text-xs"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Delete
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
