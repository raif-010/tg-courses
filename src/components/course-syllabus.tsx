"use client";

type CourseSyllabusProps = {
  syllabus: string[];
  isAdmin: boolean;
  onOpenAdmin?: () => void;
};

export default function CourseSyllabus({
  syllabus,
  isAdmin,
  onOpenAdmin,
}: CourseSyllabusProps) {
  return (
    <section
      aria-labelledby="course-syllabus-heading"
      className="overflow-hidden rounded-[22px] border border-white/10 bg-white/[0.04]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4 sm:px-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-orange-300">
            Syllabus
          </p>
          <h2
            id="course-syllabus-heading"
            className="mt-1 text-lg font-bold text-white"
          >
            What this course covers
          </h2>
        </div>

        {syllabus.length > 0 && (
          <span className="rounded-full border border-emerald-300/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold text-emerald-200">
            {syllabus.length} {syllabus.length === 1 ? "topic" : "topics"}
          </span>
        )}
      </div>

      {syllabus.length === 0 ? (
        <div className="px-5 py-10 text-center sm:px-6">
          {isAdmin ? (
            <>
              <p className="text-sm font-semibold text-white">
                No syllabus added yet
              </p>
              <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-gray-400">
                Add one topic per line so students can see what this course
                covers before they start.
              </p>
              {onOpenAdmin && (
                <button
                  type="button"
                  onClick={onOpenAdmin}
                  className="glass-button-orange mt-4 rounded-full px-4 py-2 text-xs font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
                >
                  Add syllabus in Admin tab
                </button>
              )}
            </>
          ) : (
            <>
              <p className="text-sm font-semibold text-white">
                Syllabus coming soon
              </p>
              <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-gray-400">
                The syllabus for this course has not been published yet. Check
                back soon.
              </p>
            </>
          )}
        </div>
      ) : (
        <ol className="grid gap-2 p-4 sm:grid-cols-2 sm:p-5">
          {syllabus.map((topic, index) => (
            <li
              key={`${index}-${topic}`}
              className="flex items-start gap-3 rounded-xl border border-white/10 bg-black/20 px-3 py-3"
            >
              <span
                aria-hidden="true"
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-orange-300/40 bg-orange-500/15 text-[11px] font-bold text-orange-200"
              >
                {index + 1}
              </span>
              <span className="text-sm leading-relaxed text-gray-100">
                {topic}
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
