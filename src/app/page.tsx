"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import {
  collection,
  onSnapshot,
  query,
  type Unsubscribe,
} from "firebase/firestore";
import { ArrowRight, Gift } from "lucide-react";
import { auth, db } from "@/lib/firebase";
import type { Banner, Course, Creator, ProgressItem } from "@/lib/types";
import {
  fallbackBanners,
  fallbackCourses,
  fallbackCreators,
} from "@/lib/fallbacks";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import HeroCarousel from "@/components/home/HeroCarousel";
import CreatorsRail from "@/components/home/CreatorsRail";
import ContinueWatching from "@/components/home/ContinueWatching";
import CourseCard from "@/components/courses/CourseCard";

const PREVIEW_COUNT = 8;

export default function HomePage() {
  const router = useRouter();
  const [user, setUser] = useState<{ uid: string } | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [creators, setCreators] = useState<Creator[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [progress, setProgress] = useState<ProgressItem[]>([]);

  const [coursesLoading, setCoursesLoading] = useState(true);
  const [creatorsLoading, setCreatorsLoading] = useState(true);
  const [bannersLoading, setBannersLoading] = useState(true);

  const progressUnsubRef = useRef<Unsubscribe | null>(null);

  useEffect(() => {
    const unsubCourses = onSnapshot(
      collection(db, "courses"),
      (snapshot) => {
        const list = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Course, "id">),
        }));
        setCourses(list.length > 0 ? list : fallbackCourses);
        setCoursesLoading(false);
      },
      (error) => {
        console.error("[v0] courses listener failed:", error);
        setCourses(fallbackCourses);
        setCoursesLoading(false);
      }
    );

    const unsubCreators = onSnapshot(
      collection(db, "creators"),
      (snapshot) => {
        const list = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Creator, "id">),
        }));
        setCreators(list.length > 0 ? list : fallbackCreators);
        setCreatorsLoading(false);
      },
      (error) => {
        console.error("[v0] creators listener failed:", error);
        setCreators(fallbackCreators);
        setCreatorsLoading(false);
      }
    );

    const unsubBanners = onSnapshot(
      collection(db, "banners"),
      (snapshot) => {
        const list = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Banner, "id">),
        }));
        setBanners(list.length > 0 ? list : fallbackBanners);
        setBannersLoading(false);
      },
      (error) => {
        console.error("[v0] banners listener failed:", error);
        setBanners(fallbackBanners);
        setBannersLoading(false);
      }
    );

    return () => {
      unsubCourses();
      unsubCreators();
      unsubBanners();
    };
  }, []);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (u) => {
      setUser(u ? { uid: u.uid } : null);
      setProgress([]);

      progressUnsubRef.current?.();
      progressUnsubRef.current = null;

      if (!u) return;

      const progressQuery = query(collection(db, "users", u.uid, "progress"));
      progressUnsubRef.current = onSnapshot(
        progressQuery,
        (snapshot) => {
          const items = snapshot.docs.map((d) => {
            const data = d.data() as Omit<ProgressItem, "id">;
            return {
              ...data,
              id: d.id,
              courseId: data.courseId ?? d.id,
            } as ProgressItem;
          });

          items.sort(
            (a, b) =>
              (b.updatedAt?.toMillis?.() ?? 0) -
              (a.updatedAt?.toMillis?.() ?? 0)
          );

          setProgress(items);
        },
        (error) => console.error("[v0] progress listener failed:", error)
      );
    });

    return () => {
      unsubAuth();
      progressUnsubRef.current?.();
    };
  }, []);

  const previewCourses = useMemo(
    () => courses.slice(0, PREVIEW_COUNT),
    [courses]
  );

  const openCreatorCourses = (name: string) => {
    router.push(`/courses?creator=${encodeURIComponent(name)}`);
  };

  return (
    <>
      <SiteHeader />

      <main className="flex-1 pb-4">
        <HeroCarousel banners={banners} loading={bannersLoading} />

        {user && <ContinueWatching items={progress} />}

        <CreatorsRail
          creators={creators}
          loading={creatorsLoading}
          activeCreator={null}
          onSelect={openCreatorCourses}
        />

        <section className="mx-auto max-w-6xl px-4 pt-12 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-display text-xs font-semibold uppercase tracking-[0.22em] text-primary">
                Course library
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Find your next course
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link href="/free" className="glass-btn">
                <Gift className="h-4 w-4" aria-hidden="true" />
                Free courses
              </Link>
              <Link href="/courses" className="glass-btn-primary">
                All courses
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 min-[430px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {coursesLoading
              ? Array.from({ length: PREVIEW_COUNT }).map((_, i) => (
                  <div
                    key={i}
                    className="glass overflow-hidden rounded-3xl"
                    aria-hidden="true"
                  >
                    <div className="aspect-[4/5] animate-pulse bg-foreground/[0.05]" />
                    <div className="flex flex-col gap-2 px-4 py-3.5">
                      <div className="h-4 w-2/3 animate-pulse rounded-full bg-foreground/10" />
                      <div className="h-3 w-1/3 animate-pulse rounded-full bg-foreground/[0.07]" />
                    </div>
                  </div>
                ))
              : previewCourses.map((course, index) => (
                  <CourseCard key={course.id} course={course} index={index} />
                ))}
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
