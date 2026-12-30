import { Suspense } from "react";
import CourseView from "./CourseView";

export default function CoursePage() {
  return (
    <Suspense fallback={<CoursePageFallback />}>
      <CourseView />
    </Suspense>
  );
}

function CoursePageFallback() {
  return (
    <main className="grid min-h-screen place-items-center bg-[#020a08] px-4 text-white">
      <p className="text-sm text-gray-400">Loading course...</p>
    </main>
  );
}
