"use client";

import { useEffect, useState } from "react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    courses: 0,
    creators: 0,
    users: 0,
    pending: 0,
  });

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
      }
    }
    load();
  }, []);

  const cards = [
    { label: "Courses", value: stats.courses, icon: "📚" },
    { label: "Creators", value: stats.creators, icon: "👤" },
    { label: "Users", value: stats.users, icon: "🎓" },
    { label: "Pending Payments", value: stats.pending, icon: "💳" },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold mb-1">Dashboard</h1>
      <p className="text-sm text-gray-400 mb-6">
        Overview of TG Courses.
      </p>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {cards.map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-white/10 bg-white/[0.04] p-5"
          >
            <div className="text-3xl">{card.icon}</div>
            <p className="mt-3 text-2xl font-black">{card.value}</p>
            <p className="text-xs text-gray-400 mt-1">{card.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}