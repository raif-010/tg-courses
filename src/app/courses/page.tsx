import type { Metadata } from "next";
import { Suspense } from "react";
import SiteFooter from "@/components/site-footer";
import SiteHeader from "@/components/site-header";
import CoursesCatalog from "./courses-catalog";

export const metadata: Metadata = {
  title: "Courses — TG Courses",
  description:
    "All HSC, SSC and admission courses, subjects and institutes on TG Courses.",
};

export default function CoursesPage() {
  return (
    <main className="flex min-h-screen flex-col bg-night text-white">
      <SiteHeader active="courses" />
      <Suspense
        fallback={
          <div
            aria-hidden="true"
            className="mx-auto w-full max-w-[1340px] px-5 pt-8 sm:px-10"
          >
            <div className="h-8 w-40 animate-pulse rounded bg-white/[0.06]" />
            <div className="mt-10 h-5 w-28 animate-pulse rounded bg-white/[0.06]" />
            <div className="mt-6 grid grid-cols-1 gap-x-3 gap-y-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                <div
                  key={i}
                  className="aspect-video animate-pulse rounded-[10px] bg-white/[0.06]"
                />
              ))}
            </div>
          </div>
        }
      >
        <CoursesCatalog />
      </Suspense>
      <SiteFooter />
    </main>
  );
}
