"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import { useEffect, useMemo, useState } from "react";
import FullCourses from "@/components/full-courses";
import InstitutesShelf from "@/components/institutes-shelf";
import SubjectShelf from "@/components/subject-shelf";
import { auth } from "@/lib/firebase";
import { usePreferences } from "@/components/preferences-provider";
import {
  buildSubjects,
  fetchCourses,
  fetchCreators,
  type Course,
  type Creator,
} from "@/lib/catalog";

export default function CoursesCatalog() {
  const searchParams = useSearchParams();
  const { prefs } = usePreferences();
  const q = (searchParams.get("q") ?? "").trim();
  const subjectParam = (searchParams.get("subject") ?? "").trim();
  const institute = (searchParams.get("institute") ?? "").trim();
  const freeOnly = searchParams.get("access") === "free";

  const [courses, setCourses] = useState<Course[]>([]);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [creators, setCreators] = useState<Creator[]>([]);
  const [loadingCreators, setLoadingCreators] = useState(true);
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => setSignedIn(!!u));
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    let alive = true;

    fetchCourses()
      .then((list) => {
        if (alive) setCourses(list);
      })
      .catch((err) => console.error("Failed to load courses:", err))
      .finally(() => {
        if (alive) setLoadingCourses(false);
      });

    fetchCreators()
      .then((list) => {
        if (alive) setCreators(list);
      })
      .catch((err) => console.error("Failed to load creators:", err))
      .finally(() => {
        if (alive) setLoadingCreators(false);
      });

    return () => {
      alive = false;
    };
  }, []);

  const subjects = useMemo(() => buildSubjects(courses), [courses]);

  const activeSubject = subjects.find(
    (subject) => subject.slug.toLowerCase() === subjectParam.toLowerCase()
  );

  const visibleCourses = useMemo(() => {
    const queryText = q.toLowerCase();
    const instituteKey = institute.toLowerCase();
    const subjectKey = (activeSubject?.name ?? subjectParam).toLowerCase();

    return courses.filter((course) => {
      if (prefs.exam !== "all") {
        const category = course.category.trim().toUpperCase();
        const batch = course.batch.trim().toUpperCase();
        if (category !== prefs.exam && !batch.startsWith(prefs.exam)) {
          return false;
        }
      }
      if (freeOnly && course.access !== "free") return false;
      if (
        instituteKey &&
        course.creator.trim().toLowerCase() !== instituteKey
      ) {
        return false;
      }
      if (subjectParam) {
        if (!subjectKey) return false;
        if (course.subject.trim().toLowerCase() !== subjectKey) return false;
      }
      if (queryText) {
        const haystack = `${course.title} ${course.creator} ${course.subject} ${course.batch}`.toLowerCase();
        if (!haystack.includes(queryText)) return false;
      }
      return true;
    });
  }, [courses, q, freeOnly, institute, subjectParam, activeSubject, prefs.exam]);

  const totalChapters = useMemo(
    () => courses.reduce((sum, course) => sum + course.chapters, 0),
    [courses]
  );

  const progressByCourse = useMemo(() => ({}), []);

  const activeFilters = [
    q ? `Search: “${q}”` : "",
    subjectParam ? `Subject: ${activeSubject?.name ?? subjectParam}` : "",
    institute ? `Institute: ${institute}` : "",
    freeOnly ? "Free courses" : "",
  ].filter(Boolean);

  return (
    <div className="mx-auto w-full max-w-[1340px] px-5 pb-4 pt-6 sm:px-10 sm:pt-8">
      <h1 className="text-[28px] font-bold leading-tight tracking-tight text-white">
        Courses
      </h1>
      <p className="mt-1.5 text-[13px] text-mist">
        {loadingCourses
          ? "Loading courses…"
          : `${courses.length} courses and ${totalChapters} chapters`}
      </p>

      {activeFilters.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {activeFilters.map((filter) => (
            <span
              key={filter}
              className="rounded-lg border border-white/10 bg-coal px-3 py-1.5 text-[12px] font-medium leading-none text-frost"
            >
              {filter}
            </span>
          ))}
          <Link
            href="/courses"
            className="rounded-lg px-2 py-1.5 text-[12px] font-semibold leading-none text-white/80 underline decoration-white/30 underline-offset-4 transition hover:text-white"
          >
            Clear filters
          </Link>
        </div>
      )}

      <div className="mt-8 space-y-8 sm:mt-10 sm:space-y-9">
        <FullCourses
          title="Full courses"
          courses={visibleCourses}
          loading={loadingCourses}
          signedIn={signedIn}
          progressByCourse={progressByCourse}
        />

        <SubjectShelf
          id="subjects"
          title="Subjects"
          subjects={subjects}
          variant="grid"
          loading={loadingCourses}
        />

        <InstitutesShelf
          id="institutes"
          creators={creators}
          loading={loadingCreators}
        />
      </div>
    </div>
  );
}
