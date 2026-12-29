import Link from "next/link";

export default function Brand({ href = "/" }: { href?: string }) {
  return (
    <Link
      href={href}
      className="group inline-flex shrink-0 items-center gap-2.5"
      aria-label="TG Courses home"
    >
      <span className="grid h-10 w-10 place-items-center rounded-[14px] border border-white/15 bg-linear-to-br from-white/[0.16] to-white/[0.03] shadow-[inset_0_1px_0_rgba(255,255,255,0.25)] backdrop-blur-xl transition-colors group-hover:border-primary/60">
        <span className="font-display text-[15px] font-extrabold leading-none tracking-tight text-primary">
          TG
        </span>
      </span>
      <span className="font-display text-[1.05rem] font-bold tracking-tight text-foreground">
        TG Courses
      </span>
    </Link>
  );
}
