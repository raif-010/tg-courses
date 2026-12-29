export function cn(
  ...classes: Array<string | false | null | undefined>
): string {
  return classes.filter(Boolean).join(" ");
}

export const COURSE_CATEGORIES = ["HSC", "SSC", "Admission"] as const;

export function formatTime(sec?: number) {
  const s0 = Math.max(0, Math.floor(sec || 0));
  const s = s0 % 60;
  const m = Math.floor((s0 / 60) % 60);
  const h = Math.floor(s0 / 3600);
  if (h > 0) {
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function formatPct(currentTime?: number, duration?: number) {
  if (!duration || duration <= 0) return 0;
  return Math.min(
    100,
    Math.max(0, Math.round(((currentTime || 0) / duration) * 100))
  );
}

export function extractYoutubeId(input: string) {
  const value = input.trim();
  if (!value) return "";
  if (!value.includes("/") && !value.includes(".")) return value;

  try {
    const url = new URL(value);
    if (url.hostname.includes("youtu.be")) {
      return url.pathname.split("/").filter(Boolean)[0] ?? "";
    }
    const v = url.searchParams.get("v");
    if (v) return v;
    const parts = url.pathname.split("/").filter(Boolean);
    return parts[parts.length - 1] ?? "";
  } catch {
    return value;
  }
}
