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
  writeBatch,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { getSampleCoursesToAdd } from "@/lib/sample-courses";
import {
  normalizeSyllabus,
  parseSyllabus,
  SYLLABUS_MAX_LENGTH,
} from "@/lib/syllabus";

type Creator = {
  id: string;
  name: string;
  initial: string;
  color: string;
  logo?: string;
};

type Course = {
  id: string;
  title: string;
  creator: string;
  initial: string;
  duration: string;
  category: string;
  subject: string;
  batch: string;
  access: "free" | "paid" | "approval";
  image: string;
  isUpdated: boolean;
  syllabus: string[];
};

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
  const [batch, setBatch] = useState("");
  const [isUpdated, setIsUpdated] = useState(false);
  const [access, setAccess] = useState<"free" | "paid" | "approval">("free");
  const [image, setImage] = useState("");
  const [syllabus, setSyllabus] = useState("");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [seeding, setSeeding] = useState(false);
  const [seedMessage, setSeedMessage] = useState("");
  const [seedError, setSeedError] = useState("");

  async function loadData() {
    setLoading(true);
    try {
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
          batch: data.batch ?? "",
          access: data.access ?? "free",
          image: data.image ?? "",
          isUpdated: data.isUpdated === true,
          syllabus: normalizeSyllabus(data.syllabus),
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

      setCourses(coursesList);
      setCreators(creatorsList);

      if (creatorsList.length > 0 && !creatorName) {
        setCreatorName(creatorsList[0].name);
      }
    } catch (err) {
      console.error(err);
      setError("Failed to load courses or creators.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function resetForm() {
    setTitle("");
    setDuration("");
    setCategory("HSC");
    setSubject("");
    setBatch("");
    setIsUpdated(false);
    setAccess("free");
    setImage("");
    setSyllabus("");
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
        batch: batch.trim() || category,
        isUpdated,
        access,
        image:
          image.trim() ||
          "https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=700",
        syllabus: parseSyllabus(syllabus),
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
    setBatch(course.batch);
    setIsUpdated(course.isUpdated);
    setAccess(course.access);
    setImage(course.image);
    setSyllabus(course.syllabus.join("\n"));
    setError("");
  }

  const sampleCreatorPool = creators.map((c) => ({
    name: c.name,
    initial: c.initial,
  }));
  const sampleCoursesToAdd = getSampleCoursesToAdd(
    courses.map((course) => course.title),
    sampleCreatorPool
  );

  async function handleAddSampleCourses() {
    if (seeding || sampleCoursesToAdd.length === 0) return;

    const count = sampleCoursesToAdd.length;
    const ok = window.confirm(
      `Add ${count} sample ${count === 1 ? "course" : "courses"} to Firestore?`
    );
    if (!ok) return;

    setSeeding(true);
    setSeedMessage("");
    setSeedError("");

    try {
      const batch = writeBatch(db);
      for (const sample of sampleCoursesToAdd) {
        batch.set(doc(collection(db, "courses")), sample);
      }
      await batch.commit();
      setSeedMessage(
        `Added ${count} sample ${count === 1 ? "course" : "courses"}.`
      );
      await loadData();
    } catch (err) {
      console.error(err);
      setSeedError(
        "Failed to add sample courses. Check that at least one creator exists."
      );
    } finally {
      setSeeding(false);
    }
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
      <h1 className="text-2xl font-bold mb-1">Courses</h1>
      <p className="text-sm text-gray-400 mb-6">
        Add, edit, or remove courses.
      </p>

      {/* SAMPLE COURSES */}
      <section className="mb-6 rounded-2xl border border-emerald-300/20 bg-emerald-500/[0.06] p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-xl">
            <h2 className="text-lg font-semibold">Sample course library</h2>
            <p className="mt-1 text-sm text-gray-400">
              Ready-made demo courses across HSC, SSC and Admission batches,
              with subjects, syllabi and mixed access types.
            </p>
            <p className="mt-2 text-xs text-gray-400" aria-live="polite">
              {creators.length === 0
                ? "Add at least one creator first so samples can be assigned to a creator."
                : sampleCoursesToAdd.length === 0
                ? "All sample courses have already been added."
                : `${sampleCoursesToAdd.length} sample ${
                    sampleCoursesToAdd.length === 1 ? "course is" : "courses are"
                  } not in your catalog yet. Creators are assigned round-robin from your creator list.`}
            </p>
          </div>

          <button
            type="button"
            onClick={handleAddSampleCourses}
            disabled={
              loading ||
              seeding ||
              creators.length === 0 ||
              sampleCoursesToAdd.length === 0
            }
            className="glass-button rounded-full px-5 py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
          >
            {seeding
              ? "Adding sample courses..."
              : creators.length === 0
              ? "Add a creator first"
              : sampleCoursesToAdd.length === 0
              ? "All samples added"
              : `Add ${sampleCoursesToAdd.length} sample ${
                  sampleCoursesToAdd.length === 1 ? "course" : "courses"
                }`}
          </button>
        </div>

        {seedMessage && (
          <p role="status" className="mt-3 text-sm text-emerald-300">
            {seedMessage}
          </p>
        )}
        {seedError && (
          <p role="alert" className="mt-3 text-sm text-red-300">
            {seedError}
          </p>
        )}
      </section>

      {/* FORM */}
      <form
        onSubmit={handleSave}
        className="mb-6 rounded-2xl border border-white/10 bg-white/[0.04] p-5"
      >
        <h2 className="text-lg font-semibold mb-4">
          {editingId ? "Edit course" : "Add new course"}
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs text-gray-400 mb-1">Title</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Engineering Mathematics"
              className="w-full rounded-xl bg-black/30 border border-white/15 px-4 py-2.5 text-sm outline-none focus:border-orange-400"
            />
          </div>

          <div>
            <label className="block text-xs text-gray-400 mb-1">Creator</label>
            <select
              value={creatorName}
              onChange={(e) => setCreatorName(e.target.value)}
              className="w-full rounded-xl bg-black/30 border border-white/15 px-4 py-2.5 text-sm outline-none focus:border-orange-400"
            >
              {creators.length === 0 && (
                <option value="">No creators yet</option>
              )}
              {creators.map((c) => (
                <option key={c.id} value={c.name} className="bg-[#0a1512]">
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-gray-400 mb-1">Duration</label>
            <input
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              placeholder="e.g. 12h 30m"
              className="w-full rounded-xl bg-black/30 border border-white/15 px-4 py-2.5 text-sm outline-none focus:border-orange-400"
            />
          </div>

          <div>
            <label className="block text-xs text-gray-400 mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl bg-black/30 border border-white/15 px-4 py-2.5 text-sm outline-none focus:border-orange-400"
            >
              <option value="HSC" className="bg-[#0a1512]">HSC</option>
              <option value="SSC" className="bg-[#0a1512]">SSC</option>
              <option value="Admission" className="bg-[#0a1512]">Admission</option>
            </select>
          </div>

          <div>
            <label className="block text-xs text-gray-400 mb-1">Subject</label>
            <input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. Physics"
              className="w-full rounded-xl bg-black/30 border border-white/15 px-4 py-2.5 text-sm outline-none focus:border-orange-400"
            />
          </div>

          <div>
            <label
              htmlFor="course-batch"
              className="block text-xs text-gray-400 mb-1"
            >
              Class / Batch
            </label>
            <input
              id="course-batch"
              value={batch}
              onChange={(e) => setBatch(e.target.value)}
              list="course-batch-options"
              placeholder="e.g. HSC 28 (defaults to category)"
              className="w-full rounded-xl bg-black/30 border border-white/15 px-4 py-2.5 text-sm outline-none focus:border-orange-400"
            />
            <datalist id="course-batch-options">
              <option value="HSC 26" />
              <option value="HSC 27" />
              <option value="HSC 28" />
              <option value="SSC 27" />
              <option value="SSC 28" />
              <option value="Admission" />
            </datalist>
          </div>

          <div>
            <label className="block text-xs text-gray-400 mb-1">Access type</label>
            <select
              value={access}
              onChange={(e) =>
                setAccess(e.target.value as "free" | "paid" | "approval")
              }
              className="w-full rounded-xl bg-black/30 border border-white/15 px-4 py-2.5 text-sm outline-none focus:border-orange-400"
            >
              <option value="free" className="bg-[#0a1512]">Free</option>
              <option value="approval" className="bg-[#0a1512]">Approval required</option>
              <option value="paid" className="bg-[#0a1512]">Paid</option>
            </select>
          </div>

          <div>
            <span className="block text-xs text-gray-400 mb-1">Card badge</span>
            <label className="flex w-full cursor-pointer items-center gap-3 rounded-xl border border-white/15 bg-black/30 px-4 py-2.5 text-sm">
              <input
                type="checkbox"
                checked={isUpdated}
                onChange={(e) => setIsUpdated(e.target.checked)}
                className="h-4 w-4 accent-orange-500"
              />
              Show &quot;Updated&quot; badge
            </label>
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="course-syllabus"
              className="block text-xs text-gray-400 mb-1"
            >
              Syllabus
            </label>
            <textarea
              id="course-syllabus"
              value={syllabus}
              onChange={(e) => setSyllabus(e.target.value)}
              rows={6}
              maxLength={SYLLABUS_MAX_LENGTH}
              aria-describedby="course-syllabus-hint"
              placeholder={
                "One topic per line, e.g.\nChapter 1: Introduction\nChapter 2: Core concepts"
              }
              className="w-full resize-y rounded-xl bg-black/30 border border-white/15 px-4 py-2.5 text-sm leading-relaxed outline-none focus:border-orange-400 focus-visible:ring-2 focus-visible:ring-orange-400/40"
            />
            <p
              id="course-syllabus-hint"
              className="mt-1 text-[11px] text-gray-500"
            >
              One topic per line. Shown in the Syllabus tab on the course page.
            </p>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs text-gray-400 mb-1">
              Thumbnail image URL
            </label>
            <input
              value={image}
              onChange={(e) => setImage(e.target.value)}
              placeholder="https://example.com/thumbnail.jpg"
              className="w-full rounded-xl bg-black/30 border border-white/15 px-4 py-2.5 text-sm outline-none focus:border-orange-400"
            />
          </div>
        </div>

        {image && (
          <div className="mt-4">
            <span className="text-xs text-gray-400 block mb-1">Preview:</span>
            <img
              src={image}
              alt="Course preview"
              className="h-28 w-48 rounded-xl border border-white/15 object-cover bg-white/10"
            />
          </div>
        )}

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={saving}
            className="glass-button-orange rounded-full px-5 py-2.5 text-sm font-bold disabled:opacity-50"
          >
            {saving ? "Saving..." : editingId ? "Update course" : "Add course"}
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

      {/* COURSE LIST */}
      {loading ? (
        <p className="text-sm text-gray-400">Loading courses...</p>
      ) : courses.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-white/[0.04] py-10 text-center text-sm text-gray-400">
          No courses yet. Add one above.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => (
            <div
              key={course.id}
              className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04]"
            >
              <div
                className="h-36 bg-cover bg-center"
                style={{ backgroundImage: `url("${course.image}")` }}
              />
              <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-bold">
                      {course.title}
                    </h3>
                    <p className="text-[11px] text-gray-400 truncate">
                      {course.creator} • {course.subject} • {course.duration}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full border border-white/15 bg-black/40 px-2 py-0.5 text-[10px]">
                    {course.batch || course.category}
                  </span>
                </div>

                <p className="mt-2 text-[11px]">
                  {course.access === "free" && (
                    <span className="text-emerald-400">● Free</span>
                  )}
                  {course.access === "approval" && (
                    <span className="text-yellow-400">● Approval</span>
                  )}
                  {course.access === "paid" && (
                    <span className="text-orange-400">● Paid</span>
                  )}
                </p>

                <p className="mt-1 text-[11px] text-gray-400">
                  {course.syllabus.length > 0
                    ? `Syllabus: ${course.syllabus.length} ${
                        course.syllabus.length === 1 ? "topic" : "topics"
                      }`
                    : "Syllabus: not added"}
                </p>

                <div className="mt-4 flex flex-wrap gap-2">
                  <Link
                    href={`/admin/courses/${course.id}`}
                    className="glass-button-orange flex-1 rounded-full px-3 py-1.5 text-center text-xs font-bold"
                  >
                    Lessons
                  </Link>
                  <button
                    onClick={() => handleEdit(course)}
                    className="glass-button rounded-full px-3 py-1.5 text-xs"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(course.id, course.title)}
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
