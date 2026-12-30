"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { onAuthStateChanged, signOut, User } from "firebase/auth";
import {
  collection,
  getDocs,
  doc,
  getDoc,
  updateDoc,
  setDoc,
  query,
  where,
} from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import UserAvatar from "@/components/user-avatar";

type Enrollment = {
  courseId: string;
  courseTitle: string;
  status: string;
  accessType: string;
};

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  const [displayName, setDisplayName] = useState("");
  const [photoURL, setPhotoURL] = useState("");
  const [phone, setPhone] = useState("");
  const [school, setSchool] = useState("");
  const [className, setClassName] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState("");

  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthChecked(true);
      if (!u) {
        router.replace("/login");
      }
    });
    return () => unsub();
  }, [router]);

  const loadDashboard = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      // Load profile
      const userRef = doc(db, "users", user.uid);
      const userSnap = await getDoc(userRef);
      if (userSnap.exists()) {
        const d = userSnap.data();
        setDisplayName(d.displayName ?? user.displayName ?? "");
        setPhotoURL(d.photoURL ?? user.photoURL ?? "");
        setPhone(d.phone ?? "");
        setSchool(d.school ?? "");
        setClassName(d.className ?? "");
      } else {
        // Create user doc if missing
        await setDoc(userRef, {
          email: user.email ?? "",
          displayName: user.displayName ?? "",
          photoURL: user.photoURL ?? "",
          role: "student",
        });
        setDisplayName(user.displayName ?? "");
        setPhotoURL(user.photoURL ?? "");
      }

      // Pending requests stay in accessRequests until an admin approves them
      // and creates the enrollment doc, so load both sources.
      const [enrollSnap, requestSnap] = await Promise.all([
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

      const byCourse = new Map<string, Enrollment>();
      enrollSnap.docs.forEach((d) => {
        const data = d.data();
        byCourse.set(d.id, {
          courseId: d.id,
          courseTitle: data.courseTitle ?? d.id,
          status: data.status ?? "pending",
          accessType: data.accessType ?? "",
        });
      });

      requestSnap?.docs.forEach((d) => {
        const data = d.data();
        const requestCourseId = data.courseId ?? "";
        if (!requestCourseId) return;
        const status = data.status ?? "pending";
        const existing = byCourse.get(requestCourseId);
        if (!existing) {
          byCourse.set(requestCourseId, {
            courseId: requestCourseId,
            courseTitle: data.courseTitle ?? requestCourseId,
            status,
            accessType: data.accessType ?? "",
          });
        } else if (existing.status === "pending" && status !== "pending") {
          existing.status = status;
        }
      });

      setEnrollments([...byCourse.values()]);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (authChecked && user) {
      loadDashboard();
    }
  }, [authChecked, user, loadDashboard]);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setSavingProfile(true);
    setProfileMsg("");
    try {
      await updateDoc(doc(db, "users", user.uid), {
        displayName: displayName.trim(),
        photoURL: photoURL.trim(),
        phone: phone.trim(),
        school: school.trim(),
        className: className.trim(),
      });
      setProfileMsg("Profile saved!");
    } catch (err) {
      console.error(err);
      setProfileMsg("Failed to save profile.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleLogout() {
    await signOut(auth);
    router.push("/");
  }

  if (!authChecked || loading) {
    return (
      <main className="min-h-screen bg-[#020a08] text-white flex items-center justify-center">
        <p className="text-sm text-gray-400">Loading dashboard...</p>
      </main>
    );
  }

  const approved = enrollments.filter((e) => e.status === "approved");
  const pending = enrollments.filter((e) => e.status === "pending");

  return (
    <main className="min-h-screen bg-[#020a08] text-white">
      <div className="mx-auto max-w-[1100px] px-4 py-8 sm:px-8">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <UserAvatar
              photoURL={photoURL || user?.photoURL}
              name={displayName || user?.displayName}
              email={user?.email}
              className="h-12 w-12 text-lg ring-2 ring-amber-400/80 ring-offset-2 ring-offset-[#020a08]"
            />
            <div>
              <h1 className="text-2xl font-bold">My Dashboard</h1>
              <p className="text-sm text-gray-400">{user?.email}</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Link href="/" className="glass-button rounded-full px-4 py-2 text-sm">
              ← Home
            </Link>
            <button
              onClick={handleLogout}
              className="glass-button rounded-full px-4 py-2 text-sm text-red-300"
            >
              Log out
            </button>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          {/* Left: Courses */}
          <div className="space-y-6">
            <section>
              <h2 className="text-lg font-bold mb-3">My Courses</h2>
              {approved.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-6 text-sm text-gray-400">
                  No approved courses yet.{" "}
                  <Link href="/" className="text-orange-400 underline">
                    Browse courses
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {approved.map((e) => (
                    <div
                      key={e.courseId}
                      className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.04] p-4"
                    >
                      <div>
                        <p className="text-sm font-bold">{e.courseTitle}</p>
                        <p className="text-xs text-emerald-400">
                          Approved ({e.accessType})
                        </p>
                      </div>
                      <Link
                        href={`/courses/${e.courseId}`}
                        className="glass-button-orange rounded-full px-4 py-1.5 text-xs font-bold"
                      >
                        Open ›
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section>
              <h2 className="text-lg font-bold mb-3">Pending Requests</h2>
              {pending.length === 0 ? (
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-6 text-sm text-gray-400">
                  No pending requests.
                </div>
              ) : (
                <div className="space-y-3">
                  {pending.map((e) => (
                    <div
                      key={e.courseId}
                      className="flex items-center justify-between rounded-2xl border border-yellow-400/20 bg-yellow-500/[0.04] p-4"
                    >
                      <div>
                        <p className="text-sm font-bold">{e.courseTitle}</p>
                        <p className="text-xs text-yellow-400">
                          Waiting for admin approval ({e.accessType})
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Right: Profile */}
          <aside>
            <form
              onSubmit={handleSaveProfile}
              className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 space-y-4"
            >
              <h2 className="text-lg font-bold">Profile</h2>

              <div>
                <label
                  htmlFor="profile-photo"
                  className="block text-xs text-gray-400 mb-1"
                >
                  Profile picture URL
                </label>
                <div className="flex items-center gap-3">
                  <UserAvatar
                    photoURL={photoURL || user?.photoURL}
                    name={displayName || user?.displayName}
                    email={user?.email}
                    className="h-11 w-11 text-base"
                  />
                  <input
                    id="profile-photo"
                    value={photoURL}
                    onChange={(e) => setPhotoURL(e.target.value)}
                    placeholder="https://..."
                    className="w-full rounded-xl bg-black/30 border border-white/15 px-3 py-2 text-sm outline-none focus:border-orange-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-gray-400 mb-1">
                  Display Name
                </label>
                <input
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full rounded-xl bg-black/30 border border-white/15 px-3 py-2 text-sm outline-none focus:border-orange-400"
                />
              </div>

              <div>
                <label className="block text-xs text-gray-400 mb-1">
                  Phone
                </label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-xl bg-black/30 border border-white/15 px-3 py-2 text-sm outline-none focus:border-orange-400"
                />
              </div>

              <div>
                <label className="block text-xs text-gray-400 mb-1">
                  School / College
                </label>
                <input
                  value={school}
                  onChange={(e) => setSchool(e.target.value)}
                  className="w-full rounded-xl bg-black/30 border border-white/15 px-3 py-2 text-sm outline-none focus:border-orange-400"
                />
              </div>

              <div>
                <label className="block text-xs text-gray-400 mb-1">
                  Class / Batch
                </label>
                <input
                  value={className}
                  onChange={(e) => setClassName(e.target.value)}
                  placeholder="e.g. HSC 26"
                  className="w-full rounded-xl bg-black/30 border border-white/15 px-3 py-2 text-sm outline-none focus:border-orange-400"
                />
              </div>

              <button
                type="submit"
                disabled={savingProfile}
                className="glass-button-orange w-full rounded-full py-2.5 text-sm font-bold disabled:opacity-50"
              >
                {savingProfile ? "Saving..." : "Save Profile"}
              </button>

              {profileMsg && (
                <p className="text-xs text-center text-emerald-400">
                  {profileMsg}
                </p>
              )}
            </form>
          </aside>
        </div>
      </div>
    </main>
  );
}
