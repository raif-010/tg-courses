"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged, signOut } from "firebase/auth";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  where,
} from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import LastWatched from "@/components/profile/last-watched";
import MyCourses from "@/components/profile/my-courses";
import ProfileHeader from "@/components/profile/profile-header";
import QuickActions from "@/components/profile/quick-actions";
import SettingsPanel from "@/components/profile/settings-panel";
import SiteFooter from "@/components/site-footer";
import SiteHeader from "@/components/site-header";
import {
  formatLastSync,
  isLessonCompleted,
  type CourseAccessEntry,
  type ProfileRecord,
  type ProgressEntry,
} from "@/lib/profile";

function timestampToMs(value: unknown) {
  if (value && typeof value === "object") {
    const maybe = value as { toMillis?: () => number; seconds?: number };
    if (typeof maybe.toMillis === "function") return maybe.toMillis();
    if (typeof maybe.seconds === "number") return maybe.seconds * 1000;
  }
  return 0;
}

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<ProfileRecord | null>(null);
  const [progress, setProgress] = useState<ProgressEntry[]>([]);
  const [courses, setCourses] = useState<CourseAccessEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        router.replace("/login");
        return;
      }

      try {
        const userRef = doc(db, "users", user.uid);
        const snap = await getDoc(userRef);
        let data = snap.exists() ? snap.data() : null;
        if (!data) {
          data = {
            email: user.email ?? "",
            displayName:
              user.displayName ?? user.email?.split("@")[0] ?? "Student",
            photoURL: user.photoURL ?? "",
            role: "student",
          };
          await setDoc(userRef, data, { merge: true });
        }
        if (cancelled) return;
        setProfile({
          displayName: data.displayName ?? user.displayName ?? "",
          email: user.email ?? data.email ?? "",
          photoURL: data.photoURL ?? user.photoURL ?? "",
          phone: data.phone ?? "",
          school: data.school ?? "",
          className: data.className ?? "",
        });
      } catch (err) {
        console.error("Failed to load profile:", err);
        if (cancelled) return;
        setProfile({
          displayName: user.displayName ?? "",
          email: user.email ?? "",
          photoURL: user.photoURL ?? "",
          phone: "",
          school: "",
          className: "",
        });
      }

      try {
        const [snap, enrollSnap, requestSnap] = await Promise.all([
          getDocs(collection(db, "users", user.uid, "progress")),
          getDocs(collection(db, "users", user.uid, "enrollments")),
          getDocs(
            query(
              collection(db, "accessRequests"),
              where("uid", "==", user.uid)
            )
          ).catch((err) => {
            console.warn("Could not load access requests:", err);
            return null;
          }),
        ]);
        const list: ProgressEntry[] = snap.docs.map((docSnap) => {
          const data = docSnap.data();
          const order = Number(data.lessonOrder);
          return {
            id: docSnap.id,
            courseId: data.courseId ?? docSnap.id,
            courseTitle: data.courseTitle ?? "Course",
            courseImage: data.courseImage ?? "",
            lessonId: data.lessonId ?? "",
            lessonTitle: data.lessonTitle ?? "",
            lessonOrder: order > 0 ? order : undefined,
            currentTime: Number(data.currentTime ?? 0),
            duration: Number(data.duration ?? 0),
            updatedAtMs: timestampToMs(data.updatedAt),
          };
        });
        list.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
        if (!cancelled) setProgress(list);

        // Pending requests live in accessRequests until an admin approves
        // them and writes the enrollment doc, so merge both sources.
        const byCourse = new Map<string, CourseAccessEntry>();
        enrollSnap.docs.forEach((enrollDoc) => {
          const data = enrollDoc.data();
          byCourse.set(enrollDoc.id, {
            courseId: enrollDoc.id,
            courseTitle: data.courseTitle ?? enrollDoc.id,
            courseImage: data.courseImage ?? "",
            status: data.status ?? "pending",
            accessType: data.accessType ?? "",
          });
        });
        requestSnap?.docs.forEach((requestDoc) => {
          const data = requestDoc.data();
          const requestCourseId = data.courseId ?? "";
          if (!requestCourseId) return;
          const status = data.status ?? "pending";
          const existing = byCourse.get(requestCourseId);
          if (!existing) {
            byCourse.set(requestCourseId, {
              courseId: requestCourseId,
              courseTitle: data.courseTitle ?? requestCourseId,
              courseImage: data.courseImage ?? "",
              status,
              accessType: data.accessType ?? "",
            });
          } else if (existing.status === "pending" && status !== "pending") {
            existing.status = status;
          }
        });
        const visibleCourses = [...byCourse.values()].filter(
          (course) =>
            course.status === "approved" || course.status === "pending"
        );
        await Promise.all(
          visibleCourses.map(async (entry) => {
            try {
              const courseSnap = await getDoc(
                doc(db, "courses", entry.courseId)
              );
              if (!courseSnap.exists()) return;
              const courseData = courseSnap.data();
              if (courseData.image) entry.courseImage = courseData.image;
              if (courseData.title) entry.courseTitle = courseData.title;
            } catch {
              // Keep the enrollment snapshot if the course cannot be read.
            }
          })
        );
        if (!cancelled) setCourses(visibleCourses);
      } catch (err) {
        console.error("Failed to load watch history:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [router]);

  const stats = useMemo(() => {
    let finishedLessons = 0;
    let watchedSeconds = 0;
    for (const item of progress) {
      if (isLessonCompleted(item)) finishedLessons += 1;
      watchedSeconds += item.currentTime;
    }
    return { finishedLessons, watchedSeconds };
  }, [progress]);

  const lastSyncMs = progress[0]?.updatedAtMs || null;

  async function handleSignOut() {
    await signOut(auth);
    router.replace("/");
  }

  if (loading || !profile) {
    return (
      <main className="flex min-h-screen flex-col bg-night text-white">
        <SiteHeader />
        <div className="mx-auto w-full max-w-[1340px] flex-1 px-5 py-10 sm:px-10">
          <p className="sr-only" role="status">
            Loading profile
          </p>
          <div aria-hidden="true" className="animate-pulse">
            <div className="flex items-center gap-4 sm:gap-6">
              <div className="h-[92px] w-[92px] rounded-full bg-coal sm:h-[130px] sm:w-[130px]" />
              <div className="space-y-3">
                <div className="h-8 w-48 rounded-lg bg-coal sm:h-10 sm:w-64" />
                <div className="h-3.5 w-40 rounded bg-coal" />
                <div className="h-3.5 w-52 rounded bg-coal" />
              </div>
            </div>
            <div className="mt-10 h-5 w-32 rounded bg-coal" />
            <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
              {[0, 1, 2, 3].map((i) => (
                <div key={i}>
                  <div className="aspect-video rounded-[10px] bg-coal" />
                  <div className="mt-2.5 h-4 w-3/4 rounded bg-coal" />
                  <div className="mt-2 h-3 w-1/2 rounded bg-coal" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-night text-white">
      <SiteHeader />

      <div className="mx-auto w-full max-w-[1340px] px-5 pb-4 pt-7 sm:px-10 sm:pt-10">
        <ProfileHeader
          profile={profile}
          finishedLessons={stats.finishedLessons}
          watchedSeconds={stats.watchedSeconds}
          onSaved={(next) => setProfile(next)}
        />

        <MyCourses items={courses} />

        <LastWatched items={progress.slice(0, 4)} />

        <QuickActions items={progress} />

        <SettingsPanel
          lastSyncLabel={formatLastSync(lastSyncMs)}
          onSignOut={() => void handleSignOut()}
        />
      </div>

      <SiteFooter />
    </main>
  );
}
