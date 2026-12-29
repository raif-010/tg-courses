"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { collection, getDocs, query, where } from "firebase/firestore";
import {
  ArrowUpRight,
  BookOpen,
  CreditCard,
  GraduationCap,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import { db } from "@/lib/firebase";
import AdminPageHeader from "@/components/admin/AdminPageHeader";

type StatCard = {
  label: string;
  value: number;
  Icon: LucideIcon;
  href: string;
  hint: string;
};

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    courses: 0,
    creators: 0,
    users: 0,
    pending: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [coursesSnap, creatorsSnap, usersSnap, pendingSnap] =
          await Promise.all([
            getDocs(collection(db, "courses")),
            getDocs(collection(db, "creators")),
            getDocs(collection(db, "users")),
            getDocs(
              query(
                collection(db, "accessRequests"),
                where("status", "==", "pending")
              )
            ),
          ]);

        setStats({
          courses: coursesSnap.size,
          creators: creatorsSnap.size,
          users: usersSnap.size,
          pending: pendingSnap.size,
        });
      } catch (err) {
        console.error("Failed to load stats:", err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const cards: StatCard[] = [
    {
      label: "Courses",
      value: stats.courses,
      Icon: BookOpen,
      href: "/admin/courses",
      hint: "Course library",
    },
    {
      label: "Creators",
      value: stats.creators,
      Icon: UsersRound,
      href: "/admin/creators",
      hint: "Profiles and logos",
    },
    {
      label: "Users",
      value: stats.users,
      Icon: GraduationCap,
      href: "/admin/users",
      hint: "Students and their courses",
    },
    {
      label: "Pending Payments",
      value: stats.pending,
      Icon: CreditCard,
      href: "/admin/payments",
      hint: "Requests to review",
    },
  ];

  return (
    <div>
      <AdminPageHeader
        eyebrow="Admin overview"
        title="Dashboard"
        description="Overview of TG Courses."
      />

      <div className="grid grid-cols-1 gap-3 min-[430px]:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <Link
            key={card.label}
            href={card.href}
            className="glass-card group p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-2xl border border-foreground/15 bg-foreground/[0.06] text-primary">
                <card.Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <ArrowUpRight
                className="h-4 w-4 text-muted transition-colors group-hover:text-primary"
                aria-hidden="true"
              />
            </div>
            <p className="mt-4 font-display text-3xl font-bold leading-none tabular-nums text-foreground">
              {loading ? "—" : card.value}
            </p>
            <p className="mt-2 font-display text-sm font-semibold text-foreground">
              {card.label}
            </p>
            <p className="mt-0.5 text-xs text-muted">{card.hint}</p>
          </Link>
        ))}
      </div>

      {!loading && stats.pending > 0 && (
        <div className="glass-panel mt-5 flex flex-wrap items-center justify-between gap-3 border-primary/30 p-5">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-primary/35 bg-primary/15 text-primary">
              <CreditCard className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="font-display text-sm font-semibold text-foreground">
                {stats.pending} pending{" "}
                {stats.pending === 1 ? "request needs" : "requests need"} review
              </p>
              <p className="mt-0.5 text-xs text-muted">
                Approve or reject student access requests.
              </p>
            </div>
          </div>
          <Link href="/admin/payments" className="glass-btn-primary px-5 py-2.5 text-xs">
            Review requests
          </Link>
        </div>
      )}
    </div>
  );
}
