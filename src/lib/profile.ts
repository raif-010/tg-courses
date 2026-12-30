export type ProfileRecord = {
  displayName: string;
  email: string;
  photoURL: string;
  phone: string;
  school: string;
  className: string;
};

export type CourseAccessEntry = {
  courseId: string;
  courseTitle: string;
  courseImage: string;
  status: string;
  accessType: string;
};

export type ProgressEntry = {
  id: string;
  courseId: string;
  courseTitle: string;
  courseImage: string;
  lessonId: string;
  lessonTitle: string;
  lessonOrder?: number;
  currentTime: number;
  duration: number;
  updatedAtMs: number;
};

export function isLessonCompleted(item: ProgressEntry) {
  return item.duration > 0 && item.currentTime >= item.duration * 0.98;
}

export function lessonLabel(item: ProgressEntry) {
  const base = item.lessonTitle.trim() || item.courseTitle || "Lesson";
  if (item.lessonOrder && !/\blecture\b/i.test(base)) {
    return `${base} Lecture ${item.lessonOrder}`;
  }
  return base;
}

export function formatWatched(seconds: number) {
  const totalMinutes = Math.max(0, Math.round(seconds / 60));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

export function formatClockTime(ms: number) {
  const date = new Date(ms);
  const hours24 = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const suffix = hours24 >= 12 ? "pm" : "am";
  const hours12 = hours24 % 12 || 12;
  return `${hours12}:${minutes} ${suffix}`;
}

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

export function formatDayLabel(ms: number, now = Date.now()) {
  const day = startOfDay(new Date(ms));
  const today = startOfDay(new Date(now));
  const dayMs = 24 * 60 * 60 * 1000;
  if (day === today) return "Today";
  if (day === today - dayMs) return "Yesterday";
  return new Date(ms).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatLastSync(ms: number | null) {
  if (!ms) return "Not synced yet";
  return `${formatDayLabel(ms)} at ${formatClockTime(ms)}`;
}

export function groupProgressByDay(items: ProgressEntry[]) {
  const groups: { key: string; label: string; items: ProgressEntry[] }[] = [];
  for (const item of items) {
    const ms = item.updatedAtMs || 0;
    const key = ms ? String(startOfDay(new Date(ms))) : "unknown";
    const label = ms ? formatDayLabel(ms) : "Earlier";
    const last = groups[groups.length - 1];
    if (last && last.key === key) {
      last.items.push(item);
    } else {
      groups.push({ key, label, items: [item] });
    }
  }
  return groups;
}
