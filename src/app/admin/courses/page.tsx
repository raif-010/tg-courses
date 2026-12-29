"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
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
  Loader2,
  ListVideo,
  Pencil,
  Trash2,
} from "lucide-react";
import { db } from "@/lib/firebase";
import type { Course, Creator } from "@/lib/types";
import { cn } from "@/lib/utils";
import AdminPageHeader from "@/components/admin/AdminPageHeader";
import AccessBadge from "@/components/ui/AccessBadge";

async function fetchCoursesAndCreators() {
  const [coursesSnap, creatorsSnap] = await Promise.all([
    getDocs(collection(db, "courses")),
    getDocs(collection(db, "creators")),
  ]);

  const coursesList: Course[] = coursesSnap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      title: data.title ?? "",
      creator: data.creator ?? "",
      initial: data.initial ?? "",
      duration: data.duration ?? "",
      category: data.category ?? "HSC",
      subject: data.subject ?? "",
      access: data.access ?? "free",
      image: data.image ?? "",
    };
  });

  const creatorsList: Creator[] = creatorsSnap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      name: data.name ?? "",
      initial: data.initial ?? "",
      color: data.color ?? "#10a878",
      logo: data.logo ?? "",
    };
  });

  return { coursesList, creatorsList };
}

export default function AdminCoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [creators, setCreators] = useState<Creator[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Form states
  const [title, setTitle] = useState("");
  const [creatorName, setCreatorName] = useState("");
  const [duration, setDuration] = useState("");
  const [category, setCategory] = useState("HSC");
  const [subject, setSubject] = useState("");
  const [access, setAccess] = useState<"free" | "paid" | "approval">("free");
  const [image, setImage] = useState("");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function loadData() {
    try {
      const { coursesList, creatorsList } = await fetchCoursesAndCreators();
      setCourses(coursesList);
      setCreators(creatorsList);

      if (creatorsList.length > 0 && !creatorName) {
        setCreatorName(creatorsList[0].name);
      }
    } catch (err) {
      console.error(err);
      setError("Failed to load courses or creators.");
    }
  }

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const { coursesList, creatorsList } = await fetchCoursesAndCreators();
        if (!active) return;
        setCourses(coursesList);
        setCreators(creatorsList);
        if (creatorsList.length > 0) {
          setCreatorName((current) => current || creatorsList[0].name);
        }
      } catch (err) {
        console.error(err);
        if (active) setError("Failed to load courses or creators.");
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
    setDuration("");
    setCategory("HSC");
    setSubject("");
    setAccess("free");
    setImage("");
    setEditingId(null);
    setError("");
    if (creators.length > 0) setCreatorName(creators[0].name);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!title.trim() || !creatorName.trim()) {
      setError("Title and Creator are required.");
      return;
    }

    const matchedCreator = creators.find((c) => c.name === creatorName);
    const initial =
      matchedCreator?.initial || creatorName.charAt(0).toUpperCase();

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        creator: creatorName.trim(),
        initial,
        duration: duration.trim() || "0h 0m",
        category,
        subject: subject.trim() || "General",
        access,
        image:
          image.trim() ||
          "https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=700",
      };

      if (editingId) {
        await updateDoc(doc(db, "courses", editingId), payload);
      } else {
        await addDoc(collection(db, "courses"), payload);
      }

      resetForm();
      await loadData();
    } catch (err) {
      console.error(err);
      setError("Failed to save course.");
    } finally {
      setSaving(false);
    }
  }

  function handleEdit(course: Course) {
    setEditingId(course.id);
    setTitle(course.title);
    setCreatorName(course.creator);
    setDuration(course.duration);
    setCategory(course.category);
    setSubject(course.subject);
    setAccess(course.access);
    setImage(course.image);
    setError("");
  }

  async function handleDelete(id: string, courseTitle: string) {
    const ok = window.confirm(`Delete course "${courseTitle}"?`);
    if (!ok) return;

    try {
      await deleteDoc(doc(db, "courses", id));
      await loadData();
    } catch (err) {
      console.error(err);
      setError("Failed to delete course.");
    }
  }

  return (
    <div>
      <AdminPageHeader
        eyebrow="Course library"
        title="Courses"
        description="Add, edit, or remove courses."
      />

      {/* FORM */}
      <form onSubmit={handleSave} className="glass-panel mb-6 p-5 sm:p-6">
        <h2 className="mb-4 font-display text-base font-semibold text-foreground">
          {editingId ? "Edit course" : "Add new course"}
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="course-title" className="field-label">
              Title
            </label>
            <input
              id="course-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Engineering Mathematics"
              className="glass-input"
            />
          </div>

          <div>
            <label htmlFor="course-creator" className="field-label">
              Creator
            </label>
            <select
              id="course-creator"
              value={creatorName}
              onChange={(e) => setCreatorName(e.target.value)}
              className="glass-input"
            >
              {creators.length === 0 && (
                <option value="">No creators yet</option>
              )}
              {creators.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="course-duration" className="field-label">
              Duration
            </label>
            <input
              id="course-duration"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              placeholder="e.g. 12h 30m"
              className="glass-input"
            />
          </div>

          <div>
            <label htmlFor="course-category" className="field-label">
              Category
            </label>
            <select
              id="course-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="glass-input"
            >
              <option value="HSC">HSC</option>
              <option value="SSC">SSC</option>
              <option value="Admission">Admission</option>
            </select>
          </div>

          <div>
            <label htmlFor="course-subject" className="field-label">
              Subject
            </label>
            <input
              id="course-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Physics"
              className="glass-input"
            />
          </div>

          <div>
            <label htmlFor="course-access" className="field-label">
              Access type
            </label>
            <select
              id="course-access"
              value={access}
              onChange={(e) =>
                setAccess(e.target.value as "free" | "paid" | "approval")
              }
              className="glass-input"
            >
              <option value="free">Free</option>
              <option value="approval">Approval required</option>
              <option value="paid">Paid</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="course-image" className="field-label">
              Thumbnail image URL
            </label>
            <input
              id="course-image"
              value={image}
              onChange={(e) => setImage(e.target.value)}
              placeholder="https://example.com/thumbnail.jpg"
              className="glass-input"
            />
          </div>
        </div>

        {image && (
          <div className="mt-4">
            <span className="field-label">Preview</span>
            <img
              src={image}
              alt="Course preview"
              className="h-28 w-48 rounded-2xl border border-foreground/15 bg-foreground/10 object-cover"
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
                ? "Update course"
                : "Add course"}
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

      {/* COURSE LIST */}
      {loading ? (
        <div className="glass-panel flex items-center gap-3 px-5 py-4 text-sm text-muted">
          <Loader2
            className="h-4 w-4 animate-spin text-primary"
            aria-hidden="true"
          />
          Loading courses...
        </div>
      ) : courses.length === 0 ? (
        <div className="glass-panel px-6 py-10 text-center text-sm text-muted">
          No courses yet. Add one above.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {courses.map((course) => (
            <article
              key={course.id}
              className={cn(
                "glass-card overflow-hidden",
                editingId === course.id && "border-primary/60 ring-1 ring-primary/40"
              )}
            >
              <div className="relative h-36 w-full overflow-hidden">
                {course.image ? (
                  <img
                    src={course.image}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="h-full w-full bg-foreground/[0.05]" />
                )}
                <div
                  className="absolute inset-0 bg-linear-to-t from-background/85 via-background/10 to-transparent"
                  aria-hidden="true"
                />
                <div className="absolute left-3 top-3">
                  <AccessBadge access={course.access} short />
                </div>
                <span className="absolute right-3 top-3 rounded-full border border-foreground/15 bg-background/50 px-2.5 py-1 text-[11px] font-medium text-foreground backdrop-blur-md">
                  {course.category}
                </span>
              </div>

              <div className="p-4">
                <h3 className="truncate font-display text-sm font-bold text-foreground">
                  {course.title}
                </h3>
                <p className="mt-0.5 truncate text-[11px] text-muted">
                  {course.creator} • {course.subject} • {course.duration}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <Link
                    href={`/admin/courses/${course.id}`}
                    className="glass-btn-accent flex-1 px-3.5 py-2 text-xs"
                  >
                    <ListVideo className="h-3.5 w-3.5" aria-hidden="true" />
                    Lessons
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleEdit(course)}
                    className="glass-btn px-3.5 py-2 text-xs"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(course.id, course.title)}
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
