"use client";

import { onAuthStateChanged } from "firebase/auth";
import { useEffect, useMemo, useState } from "react";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
} from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { usePreferences } from "@/components/preferences-provider";
import { useSiteSettings } from "@/components/settings-provider";
import { isSiteSettingsId } from "@/lib/site-settings";
import ContinueWatching, {
  type ContinueWatchingItem,
} from "@/components/continue-watching";
import ExamPicker, { type ExamFilter } from "@/components/exam-picker";
import FullCourses from "@/components/full-courses";
import HeroBanner, { type HeroBannerData } from "@/components/hero-banner";
import InstitutesShelf from "@/components/institutes-shelf";
import SiteFooter from "@/components/site-footer";
import SiteHeader from "@/components/site-header";
import SubjectShelf from "@/components/subject-shelf";
import {
  buildSubjects,
  fetchCourses,
  fetchCreators,
  type Course,
  type Creator,
} from "@/lib/catalog";

type Account = {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
};

type ProgressItem = ContinueWatchingItem & {
  updatedAt?: { toMillis?: () => number };
};

export default function Home() {
  const { prefs } = usePreferences();
  const { settings } = useSiteSettings();
  const [examChoice, setExamChoice] = useState<ExamFilter | null>(null);
  const exam: ExamFilter = examChoice ?? prefs.exam;

  const [courses, setCourses] = useState<Course[]>([]);
  const [loadingCourses, setLoadingCourses] = useState(true);

  const [creators, setCreators] = useState<Creator[]>([]);
  const [loadingCreators, setLoadingCreators] = useState(true);

  const [banners, setBanners] = useState<HeroBannerData[]>([]);
  const [loadingBanners, setLoadingBanners] = useState(true);

  const [user, setUser] = useState<Account | null>(null);
  const [progressList, setProgressList] = useState<ProgressItem[]>([]);

  useEffect(() => {
    let cancelled = false;
    const unsub = onAuthStateChanged(auth, async (u) => {
      if (!u) {
        setUser(null);
        setProgressList([]);
        return;
      }
      setUser({
        uid: u.uid,
        displayName: u.displayName ?? "",
        email: u.email ?? "",
        photoURL: u.photoURL ?? "",
      });

      try {
        const profileSnap = await getDoc(doc(db, "users", u.uid));
        if (!cancelled && profileSnap.exists()) {
          const profile = profileSnap.data();
          setUser((prev) =>
            prev && prev.uid === u.uid
              ? {
                  ...prev,
                  displayName: profile.displayName ?? prev.displayName,
                  photoURL: profile.photoURL ?? prev.photoURL,
                }
              : prev
          );
        }
      } catch (err) {
        console.error("Failed to load profile:", err);
      }

      try {
        const snap = await getDocs(collection(db, "users", u.uid, "progress"));
        const list: ProgressItem[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            courseId: data.courseId ?? d.id,
            courseTitle: data.courseTitle ?? "Course",
            courseImage: data.courseImage ?? "",
            lessonId: data.lessonId ?? "",
            lessonTitle: data.lessonTitle ?? "",
            lessonOrder:
              Number(data.lessonOrder) > 0
                ? Number(data.lessonOrder)
                : undefined,
            currentTime: Number(data.currentTime ?? 0),
            duration: Number(data.duration ?? 0),
            updatedAt: data.updatedAt,
          };
        });
        list.sort((a, b) => {
          const at = a.updatedAt?.toMillis?.() ?? 0;
          const bt = b.updatedAt?.toMillis?.() ?? 0;
          return bt - at;
        });

        // Older progress docs did not store the lesson order, so resolve it
        // from the course lessons for the cards shown in Continue watching.
        const recent = await Promise.all(
          list.slice(0, 8).map(async (item) => {
            if (item.lessonOrder || !item.lessonId) return item;
            try {
              const lessonsSnap = await getDocs(
                query(
                  collection(db, "courses", item.courseId, "lessons"),
                  orderBy("order", "asc")
                )
              );
              const index = lessonsSnap.docs.findIndex(
                (lessonDoc) => lessonDoc.id === item.lessonId
              );
              if (index === -1) return item;
              const order = Number(lessonsSnap.docs[index].data().order);
              return {
                ...item,
                lessonOrder: order > 0 ? order : index + 1,
              };
            } catch {
              return item;
            }
          })
        );
        if (cancelled) return;
        setProgressList(recent);
      } catch (err) {
        console.error("Failed to load continue watching:", err);
      }
    });
    return () => {
      cancelled = true;
      unsub();
    };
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

    async function loadBanners() {
      try {
        const snap = await getDocs(collection(db, "banners"));
        const list: HeroBannerData[] = snap.docs
          .filter((docSnap) => !isSiteSettingsId(docSnap.id))
          .map((docSnap) => {
            const data = docSnap.data();
            return {
              id: docSnap.id,
              title: data.title ?? "",
              highlight: data.highlight ?? "",
              subtitle: data.subtitle ?? "",
              details: data.details ?? "",
              tag: data.tag ?? "",
              course: data.course ?? "",
              image: data.image ?? "",
            };
          });
        if (alive) setBanners(list);
      } catch (err) {
        console.error("Failed to load banners:", err);
      } finally {
        if (alive) setLoadingBanners(false);
      }
    }
    loadBanners();

    return () => {
      alive = false;
    };
  }, []);

  const examCourses = useMemo(() => {
    if (exam === "all") return courses;
    return courses.filter((course) => {
      const category = course.category.trim().toUpperCase();
      const batch = course.batch.trim().toUpperCase();
      return category === exam || batch.startsWith(exam);
    });
  }, [courses, exam]);

  const subjects = useMemo(() => buildSubjects(examCourses), [examCourses]);

  const progressByCourse = useMemo(() => {
    const map: Record<string, number> = {};
    for (const item of progressList) {
      if (item.duration && item.duration > 0) {
        map[item.courseId] = Math.max(
          0,
          Math.min(
            100,
            Math.round(((item.currentTime || 0) / item.duration) * 100)
          )
        );
      }
    }
    return map;
  }, [progressList]);

  const showHero = settings.home.heroEnabled;
  const showOverlayHeader =
    showHero && (loadingBanners || banners.length > 0);

  return (
    <main className="min-h-screen overflow-x-hidden bg-night text-white">
      <SiteHeader active="home" overlay={showOverlayHeader} />

      {showHero && (
        <HeroBanner
          banners={banners}
          loading={loadingBanners}
          signedIn={!!user}
          autoplayMs={settings.home.heroAutoplaySeconds * 1000}
        />
      )}

      <div className="mx-auto w-full max-w-[1340px] px-5 pt-5 sm:px-10">
        <div className="space-y-8 sm:space-y-9">
          {settings.home.examPickerEnabled && (
            <ExamPicker
              value={exam}
              onChange={setExamChoice}
              title={
                settings.home.examPickerTitle.trim() ||
                "Are you here for HSC or SSC?"
              }
              description={settings.home.examPickerText}
            />
          )}

          {user &&
            progressList.length > 0 &&
            settings.home.continueWatchingEnabled && (
              <ContinueWatching items={progressList} courses={courses} />
            )}

          <FullCourses
            title={settings.home.coursesTitle}
            courses={examCourses}
            loading={loadingCourses}
            signedIn={!!user}
            progressByCourse={progressByCourse}
          />

          <SubjectShelf
            title={settings.home.subjectsTitle}
            subjects={subjects}
            variant="row"
            href="/courses#subjects"
            loading={loadingCourses}
          />

          <InstitutesShelf
            creators={creators}
            loading={loadingCreators}
            title={settings.home.institutesTitle}
          />
        </div>
      </div>

      <SiteFooter />
    </main>
  );
}
