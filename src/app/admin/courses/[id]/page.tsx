"use client";

import { Suspense, useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  getDoc,
  orderBy,
  query,
} from "firebase/firestore";
import {
  ArrowLeft,
  CircleAlert,
  Loader2,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { db } from "@/lib/firebase";
import { extractYoutubeId } from "@/lib/utils";
import type { Lesson } from "@/lib/types";

async function fetchLessons(courseIdParam: string) {
  const courseSnap = await getDoc(doc(db, "courses", courseIdParam));
  const courseTitle = courseSnap.exists()
    ? (courseSnap.data().title ?? "")
    : "";

  const lessonsSnap = await getDocs(
    query(
      collection(db, "courses", courseIdParam, "lessons"),
      orderBy("order", "asc")
    )
  );

  const lessons: Lesson[] = lessonsSnap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      title: data.title ?? "",
      youtubeId: data.youtubeId ?? "",
      order: Number(data.order ?? 0),
      duration: data.duration ?? "",
    };
  });

  return { courseTitle, lessons };
}

function AdminLessonsContent() {
  const params = useParams<{ id: string }>();
  const courseId = params?.id ?? "";

  const [courseTitle, setCourseTitle] = useState("");
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [title, setTitle] = useState("");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [order, setOrder] = useState("1");
  const [duration, setDuration] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const loadLessons = useCallback(async () => {
    if (!courseId) return;
    try {
      const data = await fetchLessons(courseId);
      setCourseTitle(data.courseTitle);
      setLessons(data.lessons);
      if (!editingId) {
        setOrder(String(data.lessons.length + 1));
      }
    } catch (err) {
      console.error(err);
      setError("Failed to load lessons.");
    }
  }, [courseId, editingId]);

  useEffect(() => {
    if (!courseId) return;
    let active = true;
    (async () => {
      try {
        const data = await fetchLessons(courseId);
        if (!active) return;
        setCourseTitle(data.courseTitle);
        setLessons(data.lessons);
        setOrder(String(data.lessons.length + 1));
      } catch (err) {
        console.error(err);
        if (active) setError("Failed to load lessons.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [courseId]);

  function resetForm() {
    setTitle("");
    setYoutubeUrl("");
    setDuration("");
    setEditingId(null);
    setError("");
    setOrder(String(lessons.length + 1));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const ytId = extractYoutubeId(youtubeUrl);

    if (!title.trim() || !ytId) {
      setError("Lesson title and YouTube link/ID are required.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        youtubeId: ytId,
        order: Number(order) || lessons.length + 1,
        duration: duration.trim(),
      };

      if (editingId) {
        await updateDoc(
          doc(db, "courses", courseId, "lessons", editingId),
          payload
        );
      } else {
        await addDoc(collection(db, "courses", courseId, "lessons"), payload);
      }

      resetForm();
      await loadLessons();
    } catch (err) {
      console.error(err);
      setError("Failed to save lesson.");
    } finally {
      setSaving(false);
    }
  }

  function handleEdit(lesson: Lesson) {
    setEditingId(lesson.id);
    setTitle(lesson.title);
    setYoutubeUrl(lesson.youtubeId);
    setOrder(String(lesson.order));
    setDuration(lesson.duration);
    setError("");
  }

  async function handleDelete(id: string, lessonTitle: string) {
    const ok = window.confirm(`Delete lesson "${lessonTitle}"?`);
    if (!ok) return;

    try {
      await deleteDoc(doc(db, "courses", courseId, "lessons", id));
      await loadLessons();
    } catch (err) {
      console.error(err);
      setError("Failed to delete lesson.");
    }
  }

  const previewYtId = extractYoutubeId(youtubeUrl);

  return (
    <div>
      <div className="mb-5">
        <Link
          href="/admin/courses"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-primary transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to courses
        </Link>
        <p className="mt-3 font-display text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">
          Course content
        </p>
        <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-foreground text-balance">
          {courseTitle || "Course"} — Lessons
        </h1>
        <p className="mt-1 text-sm text-muted">
          Add YouTube lessons to this course.
        </p>
      </div>

      {/* FORM */}
      <form onSubmit={handleSave} className="glass-panel mb-6 p-5 sm:p-6">
        <h2 className="mb-4 font-display text-base font-semibold text-foreground">
          {editingId ? "Edit lesson" : "Add new lesson"}
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="lesson-title" className="field-label">
              Lesson title
            </label>
            <input
              id="lesson-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Chapter 1: Introduction"
              className="glass-input"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="lesson-youtube" className="field-label">
              YouTube URL or video ID
            </label>
            <input
              id="lesson-youtube"
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=..."
              className="glass-input"
            />
          </div>

          <div>
            <label htmlFor="lesson-order" className="field-label">
              Order
            </label>
            <input
              id="lesson-order"
              type="number"
              min={1}
              value={order}
              onChange={(e) => setOrder(e.target.value)}
              className="glass-input"
            />
          </div>

          <div>
            <label htmlFor="lesson-duration" className="field-label">
              Duration (optional)
            </label>
            <input
              id="lesson-duration"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              placeholder="e.g. 12m 30s"
              className="glass-input"
            />
          </div>
        </div>

        {previewYtId && (
          <div className="mt-4">
            <span className="field-label">Preview</span>
            <iframe
              src={`https://www.youtube.com/embed/${previewYtId}`}
              title="YouTube preview"
              allowFullScreen
              className="aspect-video w-full max-w-sm rounded-2xl border border-foreground/15"
            />
          </div>
        )}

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
              <Plus className="h-4 w-4" aria-hidden="true" />
            )}
            {saving
              ? "Saving..."
              : editingId
                ? "Update lesson"
                : "Add lesson"}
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

      {/* LESSON LIST */}
      {loading ? (
        <div className="glass-panel flex items-center gap-3 px-5 py-4 text-sm text-muted">
          <Loader2
            className="h-4 w-4 animate-spin text-primary"
            aria-hidden="true"
          />
          Loading lessons...
        </div>
      ) : lessons.length === 0 ? (
        <div className="glass-panel px-6 py-10 text-center text-sm text-muted">
          No lessons yet. Add one above.
        </div>
      ) : (
        <div className="space-y-3">
          {lessons.map((lesson) => (
            <article
              key={lesson.id}
              className="glass-card flex flex-wrap items-center justify-between gap-4 p-4"
            >
              <div className="flex min-w-0 items-center gap-4">
                <a
                  href={`https://www.youtube.com/watch?v=${lesson.youtubeId}`}
                  target="_blank"
                  rel="noreferrer"
                  className="relative h-16 w-28 shrink-0 overflow-hidden rounded-xl border border-foreground/15 bg-foreground/[0.06]"
                >
                  <img
                    src={`https://img.youtube.com/vi/${lesson.youtubeId}/mqdefault.jpg`}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </a>
                <div className="min-w-0">
                  <p className="truncate font-display text-sm font-semibold text-foreground">
                    #{lesson.order} — {lesson.title}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-muted">
                    ID: {lesson.youtubeId}
                    {lesson.duration ? ` • ${lesson.duration}` : ""}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 gap-2">
                <button
                  type="button"
                  onClick={() => handleEdit(lesson)}
                  className="glass-btn px-3.5 py-2 text-xs"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(lesson.id, lesson.title)}
                  className="glass-btn-danger px-3.5 py-2 text-xs"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function AdminLessonsFallback() {
  return (
    <div className="glass-panel flex items-center gap-3 px-5 py-4 text-sm text-muted">
      <Loader2
        className="h-4 w-4 animate-spin text-primary"
        aria-hidden="true"
      />
      Loading lessons...
    </div>
  );
}

export default function AdminCourseLessonsPage() {
  return (
    <Suspense fallback={<AdminLessonsFallback />}>
      <AdminLessonsContent />
    </Suspense>
  );
}
