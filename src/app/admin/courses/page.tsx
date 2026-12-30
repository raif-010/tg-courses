"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  addDoc,
  updateDoc,
  writeBatch,
} from "firebase/firestore";
import { Copy, Eye, EyeOff, Pencil, Plus, Search, Trash2 } from "lucide-react";
import {
  AdminPanel,
  Badge,
  EmptyState,
  Field,
  Notice,
  PageHeading,
  btnDanger,
  btnPrimary,
  btnSecondary,
  inputClass,
  selectClass,
} from "@/components/admin/ui";
import { db } from "@/lib/firebase";
import { FALLBACK_COURSE_IMAGE } from "@/lib/catalog";
import { logAdminAction } from "@/lib/site-settings";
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

type Access = "free" | "paid" | "approval";
type Status = "published" | "draft";

type Course = {
  id: string;
  title: string;
  creator: string;
  initial: string;
  duration: string;
  category: string;
  subject: string;
  batch: string;
  access: Access;
  image: string;
  isUpdated: boolean;
  syllabus: string[];
  status: Status;
};

type SortKey = "title" | "category" | "access" | "topics";

const ACCESS_LABEL: Record<Access, string> = {
  free: "Free",
  approval: "Approval",
  paid: "Paid",
};

const ACCESS_TONE: Record<Access, "success" | "warning" | "brand"> = {
  free: "success",
  approval: "warning",
  paid: "brand",
};

export default function AdminCoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [creators, setCreators] = useState<Creator[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Filters
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [accessFilter, setAccessFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortKey, setSortKey] = useState<SortKey>("title");

  // Selection
  const [selected, setSelected] = useState<string[]>([]);
  const [bulkBusy, setBulkBusy] = useState(false);

  // Form states
  const [title, setTitle] = useState("");
  const [creatorName, setCreatorName] = useState("");
  const [duration, setDuration] = useState("");
  const [category, setCategory] = useState("HSC");
  const [subject, setSubject] = useState("");
  const [batch, setBatch] = useState("");
  const [isUpdated, setIsUpdated] = useState(false);
  const [access, setAccess] = useState<Access>("free");
  const [image, setImage] = useState("");
  const [syllabus, setSyllabus] = useState("");
  const [status, setStatus] = useState<Status>("published");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [rowBusyId, setRowBusyId] = useState<string | null>(null);

  const [seeding, setSeeding] = useState(false);
  const [seedMessage, setSeedMessage] = useState("");
  const [seedError, setSeedError] = useState("");

  const loadData = useCallback(async () => {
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
          access: (data.access ?? "free") as Access,
          image: data.image ?? "",
          isUpdated: data.isUpdated === true,
          syllabus: normalizeSyllabus(data.syllabus),
          status: data.status === "draft" ? "draft" : "published",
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
      setCreatorName((prev) =>
        prev || (creatorsList.length > 0 ? creatorsList[0].name : "")
      );
    } catch (err) {
      console.error(err);
      setError("Failed to load courses or creators.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const categories = useMemo(() => {
    const set = new Set<string>(["HSC", "SSC", "Admission"]);
    courses.forEach((course) => set.add(course.category));
    return Array.from(set);
  }, [courses]);

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase();
    const list = courses.filter((course) => {
      if (categoryFilter !== "all" && course.category !== categoryFilter) {
        return false;
      }
      if (accessFilter !== "all" && course.access !== accessFilter) return false;
      if (statusFilter !== "all" && course.status !== statusFilter) return false;
      if (!query) return true;
      return (
        course.title.toLowerCase().includes(query) ||
        course.creator.toLowerCase().includes(query) ||
        course.subject.toLowerCase().includes(query) ||
        course.batch.toLowerCase().includes(query)
      );
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      if (sortKey === "category") return a.category.localeCompare(b.category);
      if (sortKey === "access") return a.access.localeCompare(b.access);
      if (sortKey === "topics") return b.syllabus.length - a.syllabus.length;
      return a.title.localeCompare(b.title);
    });
    return sorted;
  }, [courses, search, categoryFilter, accessFilter, statusFilter, sortKey]);

  // Selections that fell out of the current filter should not count or show.
  const selectedVisible = useMemo(
    () => selected.filter((id) => visible.some((course) => course.id === id)),
    [selected, visible]
  );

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
    setStatus("published");
    setEditingId(null);
    setError("");
    if (creators.length > 0) setCreatorName(creators[0].name);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setNotice("");

    if (!title.trim() || !creatorName.trim()) {
      setError("Title and creator are required.");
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
        status,
        image: image.trim() || FALLBACK_COURSE_IMAGE,
        syllabus: parseSyllabus(syllabus),
      };

      if (editingId) {
        await updateDoc(doc(db, "courses", editingId), payload);
        await logAdminAction(
          "Course updated",
          `${payload.title} · ${ACCESS_LABEL[payload.access]} · ${payload.status}`
        );
        setNotice(`Saved “${payload.title}”.`);
      } else {
        await addDoc(collection(db, "courses"), payload);
        await logAdminAction(
          "Course created",
          `${payload.title} · ${ACCESS_LABEL[payload.access]} · ${payload.status}`
        );
        setNotice(`Added “${payload.title}”.`);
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
    setStatus(course.status);
    setError("");
    setNotice("");
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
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
        batch.set(doc(collection(db, "courses")), {
          ...sample,
          status: "published",
        });
      }
      await batch.commit();
      setSeedMessage(
        `Added ${count} sample ${count === 1 ? "course" : "courses"}.`
      );
      await logAdminAction(
        "Sample courses added",
        `${count} sample ${count === 1 ? "course" : "courses"} seeded`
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

  async function setCourseStatus(course: Course, next: Status) {
    if (rowBusyId) return;
    setRowBusyId(course.id);
    setError("");
    setNotice("");
    try {
      await updateDoc(doc(db, "courses", course.id), { status: next });
      await logAdminAction(
        next === "published" ? "Course published" : "Course moved to draft",
        course.title
      );
      setNotice(
        next === "published"
          ? `“${course.title}” is now visible on the site.`
          : `“${course.title}” is now a draft and hidden from students.`
      );
      await loadData();
    } catch (err) {
      console.error(err);
      setError("Failed to update course status.");
    } finally {
      setRowBusyId(null);
    }
  }

  async function handleDuplicate(course: Course) {
    if (rowBusyId) return;
    setRowBusyId(course.id);
    setError("");
    setNotice("");
    try {
      await addDoc(collection(db, "courses"), {
        title: `${course.title} (copy)`,
        creator: course.creator,
        initial: course.initial,
        duration: course.duration,
        category: course.category,
        subject: course.subject,
        batch: course.batch,
        isUpdated: course.isUpdated,
        access: course.access,
        image: course.image,
        syllabus: course.syllabus,
        status: "draft",
      });
      await logAdminAction("Course duplicated", `${course.title} (copy)`);
      setNotice(`Duplicated “${course.title}” as a draft.`);
      await loadData();
    } catch (err) {
      console.error(err);
      setError("Failed to duplicate the course.");
    } finally {
      setRowBusyId(null);
    }
  }

  async function handleDelete(course: Course) {
    const ok = window.confirm(
      `Delete “${course.title}”? Lessons inside it stay in Firestore but the course disappears from the site.`
    );
    if (!ok) return;

    setRowBusyId(course.id);
    setError("");
    setNotice("");
    try {
      await deleteDoc(doc(db, "courses", course.id));
      await logAdminAction("Course deleted", course.title);
      setNotice(`Deleted “${course.title}”.`);
      await loadData();
    } catch (err) {
      console.error(err);
      setError("Failed to delete course.");
    } finally {
      setRowBusyId(null);
    }
  }

  function toggleSelected(id: string) {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function toggleSelectAll() {
    setSelected((prev) =>
      selectedVisible.length === visible.length
        ? prev.filter((id) => !visible.some((course) => course.id === id))
        : Array.from(new Set([...prev, ...visible.map((course) => course.id)]))
    );
  }

  async function applyBulk(nextStatus: Status | "delete") {
    if (selectedVisible.length === 0 || bulkBusy) return;
    const targets = courses.filter((course) =>
      selectedVisible.includes(course.id)
    );
    if (targets.length === 0) return;

    if (nextStatus === "delete") {
      const ok = window.confirm(
        `Delete ${targets.length} selected ${targets.length === 1 ? "course" : "courses"}? This cannot be undone.`
      );
      if (!ok) return;
    }

    setBulkBusy(true);
    setError("");
    setNotice("");
    try {
      for (let i = 0; i < targets.length; i += 400) {
        const batch = writeBatch(db);
        for (const course of targets.slice(i, i + 400)) {
          const ref = doc(db, "courses", course.id);
          if (nextStatus === "delete") batch.delete(ref);
          else batch.update(ref, { status: nextStatus });
        }
        await batch.commit();
      }

      if (nextStatus === "delete") {
        await logAdminAction(
          "Courses deleted",
          `${targets.length} ${targets.length === 1 ? "course" : "courses"} removed`
        );
        setNotice(
          `Deleted ${targets.length} ${targets.length === 1 ? "course" : "courses"}.`
        );
      } else {
        await logAdminAction(
          nextStatus === "published"
            ? "Courses published"
            : "Courses moved to draft",
          `${targets.length} ${targets.length === 1 ? "course" : "courses"} updated`
        );
        setNotice(
          `${targets.length} ${targets.length === 1 ? "course" : "courses"} set to ${nextStatus}.`
        );
      }

      setSelected([]);
      await loadData();
    } catch (err) {
      console.error(err);
      setError("Bulk update failed. Try again.");
    } finally {
      setBulkBusy(false);
    }
  }

  const publishedCount = courses.filter((c) => c.status === "published").length;

  return (
    <div>
      <PageHeading
        title="Courses"
        description="Create, publish, duplicate and retire courses. Drafts stay hidden from students until you publish them."
        actions={
          <>
            <button
              type="button"
              onClick={() => {
                resetForm();
                if (typeof window !== "undefined") {
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }
              }}
              className={btnSecondary}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              New course
            </button>
          </>
        }
      />

      {error && (
        <div className="mb-4">
          <Notice tone="danger">{error}</Notice>
        </div>
      )}
      {notice && !error && (
        <div className="mb-4">
          <Notice tone="success">{notice}</Notice>
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="order-2 min-w-0 space-y-4 xl:order-1">
          <AdminPanel
            title={`Catalog · ${visible.length} of ${courses.length}`}
            description={`${publishedCount} published · ${courses.length - publishedCount} draft`}
          >
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="relative sm:col-span-2 lg:col-span-1">
                <label htmlFor="course-search" className="sr-only">
                  Search courses
                </label>
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/35"
                  aria-hidden="true"
                />
                <input
                  id="course-search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search title, creator, subject"
                  className={`${inputClass} pl-9`}
                />
              </div>
              <div>
                <label htmlFor="course-filter-category" className="sr-only">
                  Filter by category
                </label>
                <select
                  id="course-filter-category"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className={selectClass}
                >
                  <option value="all" className="bg-coal">
                    All categories
                  </option>
                  {categories.map((item) => (
                    <option key={item} value={item} className="bg-coal">
                      {item}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="course-filter-access" className="sr-only">
                  Filter by access
                </label>
                <select
                  id="course-filter-access"
                  value={accessFilter}
                  onChange={(e) => setAccessFilter(e.target.value)}
                  className={selectClass}
                >
                  <option value="all" className="bg-coal">
                    Any access
                  </option>
                  <option value="free" className="bg-coal">
                    Free
                  </option>
                  <option value="approval" className="bg-coal">
                    Approval
                  </option>
                  <option value="paid" className="bg-coal">
                    Paid
                  </option>
                </select>
              </div>
              <div>
                <label htmlFor="course-filter-status" className="sr-only">
                  Filter by status
                </label>
                <select
                  id="course-filter-status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className={selectClass}
                >
                  <option value="all" className="bg-coal">
                    Any status
                  </option>
                  <option value="published" className="bg-coal">
                    Published
                  </option>
                  <option value="draft" className="bg-coal">
                    Draft
                  </option>
                </select>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <input
                  id="course-select-all"
                  type="checkbox"
                  checked={
                    visible.length > 0 &&
                    selectedVisible.length === visible.length
                  }
                  onChange={toggleSelectAll}
                  className="h-4 w-4 accent-[var(--brand)]"
                />
                <label
                  htmlFor="course-select-all"
                  className="text-[12px] text-white/60"
                >
                  Select all shown
                </label>
              </div>
              <div className="flex items-center gap-2">
                <label
                  htmlFor="course-sort"
                  className="text-[12px] text-white/45"
                >
                  Sort
                </label>
                <select
                  id="course-sort"
                  value={sortKey}
                  onChange={(e) => setSortKey(e.target.value as SortKey)}
                  className={`${selectClass} w-auto py-2`}
                >
                  <option value="title" className="bg-coal">
                    Title
                  </option>
                  <option value="category" className="bg-coal">
                    Category
                  </option>
                  <option value="access" className="bg-coal">
                    Access
                  </option>
                  <option value="topics" className="bg-coal">
                    Most topics
                  </option>
                </select>
              </div>
            </div>

            {selectedVisible.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-white/12 bg-black/30 px-3.5 py-2.5">
                <span className="text-[12px] font-semibold text-white">
                  {selectedVisible.length} selected
                </span>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => applyBulk("published")}
                  className={`${btnSecondary} ml-auto`}
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  Publish
                </button>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => applyBulk("draft")}
                  className={btnSecondary}
                >
                  <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                  Draft
                </button>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() => applyBulk("delete")}
                  className={btnDanger}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Delete
                </button>
              </div>
            )}

            <div className="mt-4">
              {loading ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  {[0, 1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="h-40 animate-pulse rounded-2xl border border-white/10 bg-white/[0.03]"
                    />
                  ))}
                </div>
              ) : visible.length === 0 ? (
                <EmptyState
                  title={
                    courses.length === 0
                      ? "No courses yet"
                      : "No courses match these filters"
                  }
                  description={
                    courses.length === 0
                      ? "Add a course with the form on the right, or seed the sample library below."
                      : "Try clearing the search box or switching the filters."
                  }
                />
              ) : (
                <ul className="grid gap-3 sm:grid-cols-2">
                  {visible.map((course) => {
                    const isSelected = selectedVisible.includes(course.id);
                    const busy = rowBusyId === course.id;
                    return (
                      <li
                        key={course.id}
                        className={`flex flex-col overflow-hidden rounded-2xl border bg-white/[0.03] transition ${
                          isSelected
                            ? "border-brand/50"
                            : "border-white/10 hover:border-white/20"
                        }`}
                      >
                        <div
                          className="relative h-28 shrink-0 bg-cover bg-center"
                          style={{
                            backgroundImage: `url("${course.image || FALLBACK_COURSE_IMAGE}")`,
                          }}
                        >
                          <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
                          <label className="absolute left-2.5 top-2.5 flex h-6 w-6 items-center justify-center rounded-md border border-white/25 bg-black/50">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleSelected(course.id)}
                              aria-label={`Select ${course.title}`}
                              className="h-4 w-4 accent-[var(--brand)]"
                            />
                          </label>
                          <div className="absolute right-2.5 top-2.5 flex gap-1.5">
                            {course.status === "draft" && (
                              <Badge tone="warning">Draft</Badge>
                            )}
                            {course.isUpdated && (
                              <Badge tone="brand">Updated</Badge>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-1 flex-col p-4">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="min-w-0 truncate text-[13.5px] font-bold text-white">
                              {course.title}
                            </h3>
                            <Badge tone={ACCESS_TONE[course.access]}>
                              {ACCESS_LABEL[course.access]}
                            </Badge>
                          </div>

                          <p className="mt-1 truncate text-[11.5px] text-mist">
                            {course.creator} · {course.subject} ·{" "}
                            {course.batch || course.category}
                          </p>

                          <p className="mt-2 text-[11.5px] text-white/45">
                            {course.syllabus.length > 0
                              ? `${course.syllabus.length} ${
                                  course.syllabus.length === 1
                                    ? "topic"
                                    : "topics"
                                } in syllabus`
                              : "No syllabus yet"}
                          </p>

                          <div className="mt-auto flex flex-wrap gap-2 pt-4">
                            <Link
                              href={`/admin/courses/${course.id}`}
                              className={`${btnPrimary} flex-1`}
                            >
                              Lessons
                            </Link>
                            <button
                              type="button"
                              onClick={() => handleEdit(course)}
                              className={btnSecondary}
                              aria-label={`Edit ${course.title}`}
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                setCourseStatus(
                                  course,
                                  course.status === "published"
                                    ? "draft"
                                    : "published"
                                )
                              }
                              aria-label={
                                course.status === "published"
                                  ? `Move ${course.title} to draft`
                                  : `Publish ${course.title}`
                              }
                              title={
                                course.status === "published"
                                  ? "Move to draft"
                                  : "Publish"
                              }
                              className={btnSecondary}
                            >
                              {course.status === "published" ? (
                                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                              ) : (
                                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleDuplicate(course)}
                              aria-label={`Duplicate ${course.title}`}
                              title="Duplicate as draft"
                              className={btnSecondary}
                            >
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleDelete(course)}
                              aria-label={`Delete ${course.title}`}
                              title="Delete course"
                              className={btnDanger}
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </AdminPanel>

          <AdminPanel
            title="Sample course library"
            description="Ready-made demo courses across HSC, SSC and Admission batches with subjects, syllabi and mixed access types."
          >
            <p className="text-[12.5px] text-mist" aria-live="polite">
              {creators.length === 0
                ? "Add at least one creator first so samples can be assigned to a creator."
                : sampleCoursesToAdd.length === 0
                  ? "All sample courses have already been added."
                  : `${sampleCoursesToAdd.length} sample ${
                      sampleCoursesToAdd.length === 1 ? "course is" : "courses are"
                    } not in your catalog yet. Creators are assigned round-robin from your creator list.`}
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleAddSampleCourses}
                disabled={
                  loading ||
                  seeding ||
                  creators.length === 0 ||
                  sampleCoursesToAdd.length === 0
                }
                className={btnSecondary}
              >
                {seeding
                  ? "Adding sample courses…"
                  : creators.length === 0
                    ? "Add a creator first"
                    : sampleCoursesToAdd.length === 0
                      ? "All samples added"
                      : `Add ${sampleCoursesToAdd.length} sample ${
                          sampleCoursesToAdd.length === 1 ? "course" : "courses"
                        }`}
              </button>
              <Link href="/admin/creators" className="text-[12px] text-brand hover:underline">
                Manage creators
              </Link>
            </div>

            {seedMessage && (
              <p role="status" className="mt-3 text-[12.5px] text-emerald-300">
                {seedMessage}
              </p>
            )}
            {seedError && (
              <p role="alert" className="mt-3 text-[12.5px] text-red-300">
                {seedError}
              </p>
            )}
          </AdminPanel>
        </div>

        <div className="order-1 xl:order-2">
          <div className="xl:sticky xl:top-6 xl:max-h-[calc(100vh-3rem)] xl:overflow-y-auto xl:pr-1">
            <AdminPanel
              title={editingId ? "Edit course" : "Add a course"}
              description={
                editingId
                  ? "Update the details and save. Changes go live immediately."
                  : "New courses appear on the site as soon as they are published."
              }
            >
              <form onSubmit={handleSave} className="space-y-4">
                <Field label="Title" htmlFor="course-title">
                  <input
                    id="course-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Engineering Mathematics"
                    className={inputClass}
                  />
                </Field>

                <Field label="Creator" htmlFor="course-creator">
                  <select
                    id="course-creator"
                    value={creatorName}
                    onChange={(e) => setCreatorName(e.target.value)}
                    className={selectClass}
                  >
                    {creators.length === 0 && (
                      <option value="">No creators yet</option>
                    )}
                    {creators.map((c) => (
                      <option key={c.id} value={c.name} className="bg-coal">
                        {c.name}
                      </option>
                    ))}
                  </select>
                </Field>

                <div className="grid grid-cols-2 gap-3">
                  <Field label="Category" htmlFor="course-category">
                    <select
                      id="course-category"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className={selectClass}
                    >
                      <option value="HSC" className="bg-coal">
                        HSC
                      </option>
                      <option value="SSC" className="bg-coal">
                        SSC
                      </option>
                      <option value="Admission" className="bg-coal">
                        Admission
                      </option>
                    </select>
                  </Field>
                  <Field label="Access" htmlFor="course-access">
                    <select
                      id="course-access"
                      value={access}
                      onChange={(e) => setAccess(e.target.value as Access)}
                      className={selectClass}
                    >
                      <option value="free" className="bg-coal">
                        Free
                      </option>
                      <option value="approval" className="bg-coal">
                        Approval
                      </option>
                      <option value="paid" className="bg-coal">
                        Paid
                      </option>
                    </select>
                  </Field>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Field label="Subject" htmlFor="course-subject">
                    <input
                      id="course-subject"
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="Physics"
                      className={inputClass}
                    />
                  </Field>
                  <Field label="Duration" htmlFor="course-duration">
                    <input
                      id="course-duration"
                      value={duration}
                      onChange={(e) => setDuration(e.target.value)}
                      placeholder="12h 30m"
                      className={inputClass}
                    />
                  </Field>
                </div>

                <Field
                  label="Class / Batch"
                  htmlFor="course-batch"
                  hint="Defaults to the category when left empty."
                >
                  <input
                    id="course-batch"
                    value={batch}
                    onChange={(e) => setBatch(e.target.value)}
                    list="course-batch-options"
                    placeholder="e.g. HSC 28"
                    className={inputClass}
                  />
                  <datalist id="course-batch-options">
                    <option value="HSC 26" />
                    <option value="HSC 27" />
                    <option value="HSC 28" />
                    <option value="SSC 27" />
                    <option value="SSC 28" />
                    <option value="Admission" />
                  </datalist>
                </Field>

                <Field label="Visibility" htmlFor="course-status">
                  <select
                    id="course-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as Status)}
                    className={selectClass}
                  >
                    <option value="published" className="bg-coal">
                      Published — visible to students
                    </option>
                    <option value="draft" className="bg-coal">
                      Draft — hidden from students
                    </option>
                  </select>
                </Field>

                <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/25 px-4 py-3">
                  <label
                    htmlFor="course-updated"
                    className="cursor-pointer text-[13px] font-semibold text-white"
                  >
                    Show &quot;Updated&quot; badge
                  </label>
                  <input
                    id="course-updated"
                    type="checkbox"
                    checked={isUpdated}
                    onChange={(e) => setIsUpdated(e.target.checked)}
                    className="h-4 w-4 accent-[var(--brand)]"
                  />
                </div>

                <Field
                  label="Syllabus"
                  htmlFor="course-syllabus"
                  hint={`One topic per line. Shown in the Syllabus tab. ${parseSyllabus(syllabus).length} topics · ${syllabus.length}/${SYLLABUS_MAX_LENGTH}`}
                >
                  <textarea
                    id="course-syllabus"
                    value={syllabus}
                    onChange={(e) => setSyllabus(e.target.value)}
                    rows={5}
                    maxLength={SYLLABUS_MAX_LENGTH}
                    placeholder={"Chapter 1: Introduction\nChapter 2: Core concepts"}
                    className={`${inputClass} resize-y leading-relaxed`}
                  />
                </Field>

                <Field
                  label="Thumbnail image URL"
                  htmlFor="course-image"
                  hint="Leave empty to use the default thumbnail."
                >
                  <input
                    id="course-image"
                    value={image}
                    onChange={(e) => setImage(e.target.value)}
                    placeholder="https://example.com/thumbnail.jpg"
                    className={inputClass}
                  />
                </Field>

                {image && (
                  <img
                    src={image}
                    alt="Course preview"
                    className="h-24 w-full rounded-xl border border-white/12 object-cover"
                  />
                )}

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="submit"
                    disabled={saving}
                    className={`${btnPrimary} flex-1`}
                  >
                    {saving
                      ? "Saving…"
                      : editingId
                        ? "Update course"
                        : "Add course"}
                  </button>
                  {editingId && (
                    <button
                      type="button"
                      onClick={resetForm}
                      className={btnSecondary}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </AdminPanel>

            {editingId && (
              <div className="mt-3">
                <Link
                  href={`/admin/courses/${editingId}`}
                  className="block rounded-2xl border border-white/10 bg-white/[0.025] px-4 py-3 text-center text-[12.5px] font-semibold text-white transition hover:bg-white/[0.06]"
                >
                  Manage lessons for this course →
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
