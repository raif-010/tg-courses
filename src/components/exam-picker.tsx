"use client";

export type ExamFilter = "all" | "HSC" | "SSC";

const OPTIONS: { value: ExamFilter; label: string }[] = [
  { value: "HSC", label: "HSC" },
  { value: "SSC", label: "SSC" },
  { value: "all", label: "Show both" },
];

type ExamPickerProps = {
  value: ExamFilter;
  onChange: (value: ExamFilter) => void;
  title?: string;
  description?: string;
};

export default function ExamPicker({
  value,
  onChange,
  title = "Are you here for HSC or SSC?",
  description = "You will only see courses for your exam. You can change it on Courses or in your profile.",
}: ExamPickerProps) {
  return (
    <section aria-labelledby="exam-picker-heading">
      <div className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#191919] p-4 sm:p-5">
        <div className="min-w-0">
          <h2
            id="exam-picker-heading"
            className="text-[15px] font-bold text-white"
          >
            {title}
          </h2>
          <p className="mt-1 text-[12.5px] leading-5 text-mist">
            {description}
          </p>

          <div
            role="group"
            aria-label="Filter courses by exam"
            className="mt-3.5 flex flex-wrap gap-2"
          >
            {OPTIONS.map((option) => {
              const selected = value === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => onChange(option.value)}
                  aria-pressed={selected}
                  className={`rounded-lg px-4 py-2 text-[12.5px] font-semibold leading-none transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                    selected
                      ? "bg-snow text-ink"
                      : "bg-ash text-white hover:bg-[#2e2e2e]"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        <img
          src="/images/exam-mascot.png"
          alt=""
          aria-hidden="true"
          className="hidden h-[92px] w-auto shrink-0 select-none object-contain [mask-image:radial-gradient(120%_120%_at_50%_50%,black_64%,transparent_96%)] sm:block"
        />
      </div>
    </section>
  );
}
