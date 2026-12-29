import { Gift, ShieldCheck, Sparkles } from "lucide-react";
import type { CourseAccess } from "@/lib/types";
import { cn } from "@/lib/utils";

const config: Record<
  CourseAccess,
  { label: string; short: string; tone: string; Icon: typeof Gift }
> = {
  free: {
    label: "Free access",
    short: "Free",
    tone: "border-accent/40 bg-accent/15 text-accent",
    Icon: Gift,
  },
  approval: {
    label: "Approval required",
    short: "Approval",
    tone: "border-foreground/25 bg-foreground/10 text-foreground",
    Icon: ShieldCheck,
  },
  paid: {
    label: "Paid course",
    short: "Paid",
    tone: "border-primary/45 bg-primary/15 text-primary",
    Icon: Sparkles,
  },
};

export default function AccessBadge({
  access,
  short = false,
  className,
}: {
  access: CourseAccess;
  short?: boolean;
  className?: string;
}) {
  const item = config[access] ?? config.free;
  const Icon = item.Icon;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md",
        item.tone,
        className
      )}
    >
      <Icon className="h-3 w-3" aria-hidden="true" />
      {short ? item.short : item.label}
    </span>
  );
}
