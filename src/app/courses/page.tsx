import type { Metadata } from "next";
import { BookOpen } from "lucide-react";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import PageIntro from "@/components/site/PageIntro";
import CourseLibrary from "@/components/courses/CourseLibrary";

export const metadata: Metadata = {
  title: "All Courses",
  description:
    "Browse every HSC, SSC and admission course on TG Courses. Filter by category or search by course, subject or creator.",
};

type CoursesPageProps = {
  searchParams: Promise<{ creator?: string | string[]; q?: string | string[] }>;
};

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export default async function CoursesPage({ searchParams }: CoursesPageProps) {
  const params = await searchParams;
  const initialSearch = firstValue(params.creator) || firstValue(params.q);

  return (
    <>
      <SiteHeader />

      <main className="flex-1 pb-4">
        <PageIntro
          eyebrow="Course library"
          title="Find your next course"
          description="Every HSC, SSC and admission course in one place. Filter by category or search by course, subject or creator."
          icon={BookOpen}
        />

        <section className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
          <CourseLibrary
            key={initialSearch}
            mode="all"
            initialSearch={initialSearch}
          />
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
