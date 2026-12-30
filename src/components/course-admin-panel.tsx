"use client";

import { useState } from "react";
import Link from "next/link";
import { doc, serverTimestamp, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { parseSyllabus, SYLLABUS_MAX_LENGTH } from "@/lib/syllabus";

type CourseAdminPanelProps = {
  courseId: string;
  courseTitle: string;
  initialSyllabus: string[];
  onSyllabusSaved: (syllabus: string[]) => void;
};

export default function CourseAdminPanel({
  courseId,
  courseTitle,
  initialSyllabus,
  onSyllabusSaved,
}: CourseAdminPanelProps) {
  const [syllabusText, setSyllabusText] = useState(initialSyllabus.join("\n"));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [savedMessage, setSavedMessage] = useState("");

  const savedSyllabusText = initialSyllabus.join("\n");
  const nextSyllabus = parseSyllabus(syllabusText);
  const isDirty = nextSyllabus.join("\n") !== savedSyllabusText;

  async function handleSaveSyllabus(e: React.FormEvent) {
    e.preventDefault();
    if (saving || !isDirty) return;

    setSaving(true);
    setError("");
    setSavedMessage("");

    const items = nextSyllabus;
    try {
      await updateDoc(doc(db, "courses", courseId), {
        syllabus: items,
        updatedAt: serverTimestamp(),
      });
      onSyllabusSaved(items);
      setSyllabusText(items.join("\n"));
      setSavedMessage(
        items.length > 0
          ? `Syllabus saved with ${items.length} ${
              items.length === 1 ? "topic" : "topics"
            }.`
          : "Syllabus cleared for this course."
      );
    } catch (err) {
      console.error("Failed to save syllabus:", err);
      setError("Failed to save the syllabus. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  function handleReset() {
    setSyllabusText(savedSyllabusText);
    setError("");
    setSavedMessage("");
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
      <form
        onSubmit={handleSaveSyllabus}
        className="rounded-[22px] border border-orange-300/25 bg-orange-500/[0.06] p-5 sm:p-6"
      >
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-orange-300">
          Admin only
        </p>
        <h2 className="mt-1 text-lg font-bold text-white">Course syllabus</h2>
        <p className="mt-1 text-xs leading-relaxed text-gray-400">
          Write one topic per line. Students see these in the Syllabus tab.
          Bullets and numbers are added automatically.
        </p>

        <label
          htmlFor="admin-syllabus"
          className="mt-4 block text-xs font-semibold text-gray-200"
        >
          Syllabus topics
        </label>
        <textarea
          id="admin-syllabus"
          value={syllabusText}
          onChange={(e) => {
            setSyllabusText(e.target.value);
            setSavedMessage("");
          }}
          rows={9}
          maxLength={SYLLABUS_MAX_LENGTH}
          aria-describedby="admin-syllabus-hint"
          placeholder={
            "e.g.\nChapter 1: Introduction\nChapter 2: Core concepts\nChapter 3: Practice problems"
          }
          className="mt-2 w-full resize-y rounded-xl border border-white/15 bg-black/30 px-4 py-3 text-sm leading-relaxed text-white outline-none transition placeholder:text-gray-500 focus:border-orange-400 focus-visible:ring-2 focus-visible:ring-orange-400/40"
        />
        <div className="mt-1.5 flex items-center justify-between gap-3 text-[11px] text-gray-400">
          <span id="admin-syllabus-hint">
            {nextSyllabus.length}{" "}
            {nextSyllabus.length === 1 ? "topic" : "topics"}
          </span>
          <span>
            {syllabusText.length}/{SYLLABUS_MAX_LENGTH}
          </span>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={saving || !isDirty}
            className="glass-button-orange rounded-full px-5 py-2.5 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
          >
            {saving ? "Saving..." : "Save syllabus"}
          </button>

          <button
            type="button"
            onClick={handleReset}
            disabled={saving || !isDirty}
            className="glass-button rounded-full px-4 py-2.5 text-sm disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
          >
            Reset changes
          </button>
        </div>

        {savedMessage && (
          <p role="status" className="mt-3 text-sm text-emerald-300">
            {savedMessage}
          </p>
        )}
        {error && (
          <p role="alert" className="mt-3 text-sm text-red-300">
            {error}
          </p>
        )}
      </form>

      <aside className="rounded-[22px] border border-white/10 bg-white/[0.04] p-5">
        <h2 className="text-sm font-bold text-white">Manage this course</h2>
        <p className="mt-1 text-xs leading-relaxed text-gray-400">
          Open the admin panel to update lessons, access type, or the course
          details for{" "}
          <span className="font-semibold text-gray-200">{courseTitle}</span>.
        </p>

        <div className="mt-4 flex flex-col gap-2">
          <Link
            href={`/admin/courses/${courseId}`}
            className="glass-button-orange rounded-full px-4 py-2.5 text-center text-xs font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
          >
            Manage lessons
          </Link>
          <Link
            href="/admin/courses"
            className="glass-button rounded-full px-4 py-2.5 text-center text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
          >
            Edit course details
          </Link>
        </div>
      </aside>
    </div>
  );
}
