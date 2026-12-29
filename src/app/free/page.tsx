import type { Metadata } from "next";
import { Gift } from "lucide-react";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import PageIntro from "@/components/site/PageIntro";
import CourseLibrary from "@/components/courses/CourseLibrary";

export const metadata: Metadata = {
  title: "Free Courses",
  description:
    "Learn for free on TG Courses. Start full lessons with no payment and no approval required.",
};

export default function FreeCoursesPage() {
  return (
    <>
      <SiteHeader />

      <main className="flex-1 pb-4">
        <PageIntro
          eyebrow="Free courses"
          title="Learn for free, no strings attached"
          description="Courses marked free open straight away — no payment and no approval needed. Pick a subject and start learning today."
          icon={Gift}
        />

        <section className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
          <CourseLibrary mode="free" />
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
