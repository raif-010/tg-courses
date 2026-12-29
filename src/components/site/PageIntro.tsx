import type { LucideIcon } from "lucide-react";

type PageIntroProps = {
  eyebrow: string;
  title: string;
  description: string;
  icon: LucideIcon;
};

export default function PageIntro({
  eyebrow,
  title,
  description,
  icon: Icon,
}: PageIntroProps) {
  return (
    <section className="mx-auto max-w-6xl px-4 pt-5 sm:px-6">
      <div className="glass-panel p-6 sm:p-8">
        <p className="inline-flex items-center gap-2 font-display text-xs font-semibold uppercase tracking-[0.22em] text-primary">
          <Icon className="h-4 w-4" aria-hidden="true" />
          {eyebrow}
        </p>
        <h1 className="mt-3 max-w-2xl font-display text-3xl font-extrabold leading-[1.1] tracking-tight text-foreground text-balance sm:text-4xl">
          {title}
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted text-pretty sm:text-base">
          {description}
        </p>
      </div>
    </section>
  );
}
