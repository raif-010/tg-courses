"use client";

import { useEffect, useState, useCallback } from "react";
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
  writeBatch,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import {
  extractYoutubeId,
  LESSON_DESCRIPTION_MAX_LENGTH,
  parseLessonsCsv,
} from "@/lib/lessons-csv";

type Lesson = {
  id: string;
  title: string;
  youtubeId: string;
  order: number;
  duration: string;
  description: string;
};

export default function AdminCourseLessonsPage() {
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
  const [description, setDescription] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [csvInputKey, setCsvInputKey] = useState(0);
  const [importing, setImporting] = useState(false);
  const [importMessage, setImportMessage] = useState("");
  const [importErrors, setImportErrors] = useState<string[]>([]);

  const loadLessons = useCallback(async () => {
    if (!courseId) return;
    setLoading(true);
    try {
      const courseSnap = await getDoc(doc(db, "courses", courseId));
      if (courseSnap.exists()) {
        setCourseTitle(courseSnap.data().title ?? "");
      }

      const lessonsSnap = await getDocs(
        query(
          collection(db, "courses", courseId, "lessons"),
          orderBy("order", "asc")
        )
      );

      const list: Lesson[] = lessonsSnap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: data.title ?? "",
          youtubeId: data.youtubeId ?? "",
          order: Number(data.order ?? 0),
          duration: data.duration ?? "",
          description: data.description ?? "",
        };
      });

      setLessons(list);
      if (!editingId) {
        setOrder(String(list.length + 1));
      }
    } catch (err) {
      console.error(err);
      setError("Failed to load lessons.");
    } finally {
      setLoading(false);
    }
  }, [courseId, editingId]);

  useEffect(() => {
    loadLessons();
  }, [loadLessons]);

  function resetForm() {
    setTitle("");
    setYoutubeUrl("");
    setDuration("");
    setDescription("");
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

    if (!description.trim()) {
      setError("Add a description of what this lesson teaches.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        youtubeId: ytId,
        order: Number(order) || lessons.length + 1,
        duration: duration.trim(),
        description: description.trim().slice(0, LESSON_DESCRIPTION_MAX_LENGTH),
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
    setDescription(lesson.description);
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

  function downloadSampleCsv() {
    const sample = [
      "Lesson title,YouTube URL or video ID,Order,Duration,Description",
      "Chapter 1: Introduction,https://www.youtube.com/watch?v=dQw4w9WgXcQ,1,12m 30s,\"Covers the chapter overview, key terms and what you will learn in this lesson.\"",
      "Chapter 2: Basics,9bZkp7q19f0,2,,\"Explains the core concepts with worked examples from past exam questions.\"",
      "",
    ].join("\n");
    const blob = new Blob([sample], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "lessons-template.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  async function handleCsvImport(e: React.FormEvent) {
    e.preventDefault();
    setImportMessage("");
    setImportErrors([]);

    if (!csvFile) {
      setImportMessage("Choose a CSV file first.");
      return;
    }

    setImporting(true);
    try {
      const nextOrder =
        lessons.reduce((max, lesson) => Math.max(max, lesson.order), 0) + 1;
      const { lessons: lessonsToAdd, errors } = parseLessonsCsv(
        await csvFile.text(),
        nextOrder
      );

      if (lessonsToAdd.length > 0) {
        const lessonsRef = collection(db, "courses", courseId, "lessons");
        for (let i = 0; i < lessonsToAdd.length; i += 500) {
          const batch = writeBatch(db);
          lessonsToAdd.slice(i, i + 500).forEach((lesson) => {
            batch.set(doc(lessonsRef), lesson);
          });
          await batch.commit();
        }
        await loadLessons();
      }

      const shownErrors = errors.slice(0, 10);
      if (errors.length > shownErrors.length) {
        shownErrors.push(
          `...and ${errors.length - shownErrors.length} more row error(s).`
        );
      }
      setImportErrors(shownErrors);
      setImportMessage(
        lessonsToAdd.length > 0
          ? `Imported ${lessonsToAdd.length} lesson${
              lessonsToAdd.length === 1 ? "" : "s"
            } from CSV.`
          : "No lessons were imported."
      );
      setCsvFile(null);
      setCsvInputKey((key) => key + 1);
    } catch (err) {
      console.error(err);
      setImportMessage("Failed to import CSV.");
    } finally {
      setImporting(false);
    }
  }

  const previewYtId = extractYoutubeId(youtubeUrl);

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/admin/courses"
            className="text-xs text-orange-400 hover:text-orange-300"
          >
            ← Back to courses
          </Link>
          <h1 className="mt-1 text-2xl font-bold">
            {courseTitle || "Course"} — Lessons
          </h1>
          <p className="text-sm text-gray-400">
            Add YouTube lessons to this course.
          </p>
        </div>
      </div>

      {/* FORM */}
      <form
        onSubmit={handleSave}
        className="mb-6 rounded-2xl border border-white/10 bg-white/[0.04] p-5"
      >
        <h2 className="text-lg font-semibold mb-4">
          {editingId ? "Edit lesson" : "Add new lesson"}
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="block text-xs text-gray-400 mb-1">
              Lesson title
            </label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Chapter 1: Introduction"
              className="w-full rounded-xl bg-black/30 border border-white/15 px-4 py-2.5 text-sm outline-none focus:border-orange-400"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs text-gray-400 mb-1">
              YouTube URL or video ID
            </label>
            <input
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=..."
              className="w-full rounded-xl bg-black/30 border border-white/15 px-4 py-2.5 text-sm outline-none focus:border-orange-400"
            />
          </div>

          <div>
            <label className="block text-xs text-gray-400 mb-1">Order</label>
            <input
              type="number"
              min={1}
              value={order}
              onChange={(e) => setOrder(e.target.value)}
              className="w-full rounded-xl bg-black/30 border border-white/15 px-4 py-2.5 text-sm outline-none focus:border-orange-400"
            />
          </div>

          <div>
            <label className="block text-xs text-gray-400 mb-1">
              Duration (optional)
            </label>
            <input
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              placeholder="e.g. 12m 30s"
              className="w-full rounded-xl bg-black/30 border border-white/15 px-4 py-2.5 text-sm outline-none focus:border-orange-400"
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="lesson-description"
              className="block text-xs text-gray-400 mb-1"
            >
              What this lesson teaches (required)
            </label>
            <textarea
              id="lesson-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              maxLength={LESSON_DESCRIPTION_MAX_LENGTH}
              aria-describedby="lesson-description-hint"
              placeholder="e.g. This lesson covers Newton's three laws of motion, how to draw free-body diagrams, and solving problems on connected bodies."
              className="w-full resize-y rounded-xl bg-black/30 border border-white/15 px-4 py-2.5 text-sm leading-relaxed outline-none focus:border-orange-400 focus-visible:ring-2 focus-visible:ring-orange-400/40"
            />
            <div className="mt-1 flex items-center justify-between gap-3 text-[11px] text-gray-500">
              <span id="lesson-description-hint">
                Shown under the video and in the course outline so students
                know what the lesson teaches.
              </span>
              <span>
                {description.length}/{LESSON_DESCRIPTION_MAX_LENGTH}
              </span>
            </div>
          </div>
        </div>

        {previewYtId && (
          <div className="mt-4">
            <span className="text-xs text-gray-400 block mb-1">Preview:</span>
            <iframe
              width="320"
              height="180"
              src={`https://www.youtube.com/embed/${previewYtId}`}
              title="YouTube preview"
              allowFullScreen
              className="rounded-xl border border-white/15"
            />
          </div>
        )}

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={saving}
            className="glass-button-orange rounded-full px-5 py-2.5 text-sm font-bold disabled:opacity-50"
          >
            {saving ? "Saving..." : editingId ? "Update lesson" : "Add lesson"}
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

      {/* CSV IMPORT */}
      <form
        onSubmit={handleCsvImport}
        className="mb-6 rounded-2xl border border-white/10 bg-white/[0.04] p-5"
      >
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Import lessons from CSV</h2>
            <p className="mt-1 text-xs text-gray-400">
              Columns: Lesson title, YouTube URL or video ID, Order, Duration
              (optional), Description of what the lesson teaches (required).
              Quote descriptions that contain commas.
            </p>
          </div>

          <button
            type="button"
            onClick={downloadSampleCsv}
            className="glass-button rounded-full px-4 py-2 text-xs"
          >
            Download sample CSV
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label htmlFor="lessons-csv" className="sr-only">
            Lessons CSV file
          </label>
          <input
            key={csvInputKey}
            id="lessons-csv"
            type="file"
            accept=".csv,text/csv"
            onChange={(e) => {
              setCsvFile(e.target.files?.[0] ?? null);
              setImportMessage("");
              setImportErrors([]);
            }}
            className="w-full max-w-md rounded-xl border border-white/15 bg-black/30 px-4 py-2 text-sm text-gray-200 file:mr-3 file:cursor-pointer file:rounded-full file:border-0 file:bg-orange-500/20 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-orange-300 focus:border-orange-400 focus:outline-none"
          />

          <button
            type="submit"
            disabled={!csvFile || importing}
            className="glass-button-orange rounded-full px-5 py-2.5 text-sm font-bold disabled:opacity-50"
          >
            {importing ? "Importing..." : "Import lessons"}
          </button>
        </div>

        {(importMessage || importErrors.length > 0) && (
          <div className="mt-4 text-sm" aria-live="polite">
            {importMessage && <p className="text-gray-200">{importMessage}</p>}
            {importErrors.length > 0 && (
              <ul className="mt-2 space-y-1 text-xs text-red-300">
                {importErrors.map((msg, i) => (
                  <li key={i}>{msg}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </form>

      {/* LESSON LIST */}
      {loading ? (
        <p className="text-sm text-gray-400">Loading lessons...</p>
      ) : lessons.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-white/[0.04] py-10 text-center text-sm text-gray-400">
          No lessons yet. Add one above.
        </div>
      ) : (
        <div className="space-y-3">
          {lessons.map((lesson) => (
            <div
              key={lesson.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.04] p-4"
            >
              <div className="flex items-center gap-4 min-w-0">
                <img
                  src={`https://img.youtube.com/vi/${lesson.youtubeId}/mqdefault.jpg`}
                  alt={lesson.title}
                  className="h-16 w-28 shrink-0 rounded-lg border border-white/15 object-cover bg-black/40"
                />
                <div className="min-w-0">
                  <p className="text-sm font-bold">
                    #{lesson.order} — {lesson.title}
                  </p>
                  <p className="text-[11px] text-gray-400 truncate">
                    ID: {lesson.youtubeId}
                    {lesson.duration ? ` • ${lesson.duration}` : ""}
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-gray-300 line-clamp-2">
                    {lesson.description || "No description added yet."}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 gap-2">
                <button
                  onClick={() => handleEdit(lesson)}
                  className="glass-button rounded-full px-3 py-1.5 text-xs"
                >
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(lesson.id, lesson.title)}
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
