import { collection, getCountFromServer, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";

export type Access = "free" | "paid" | "approval";

export type Course = {
  id: string;
  title: string;
  creator: string;
  initial: string;
  duration: string;
  category: string;
  subject: string;
  batch: string;
  access: Access;
  image: string;
  isUpdated: boolean;
  chapters: number;
};

export type Creator = {
  id?: string;
  name: string;
  initial: string;
  color: string;
  logo?: string;
};

export const FALLBACK_COURSE_IMAGE =
  "https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=700";

export async function fetchCourses(): Promise<Course[]> {
  const snap = await getDocs(collection(db, "courses"));
  const baseList: Course[] = snap.docs
    .filter((docSnap) => docSnap.data().status !== "draft")
    .map((docSnap) => {
      const data = docSnap.data();
      const category = data.category ?? "HSC";
      const batch =
        (typeof data.batch === "string" && data.batch.trim()) || category;
      const syllabusCount = Array.isArray(data.syllabus)
        ? data.syllabus.length
        : 0;
      return {
        id: docSnap.id,
        title: data.title ?? "Untitled course",
        creator: data.creator ?? "",
        initial: data.initial ?? "",
        duration: data.duration ?? "",
        category,
        subject: (data.subject ?? "").trim(),
        batch,
        access: (data.access ?? "free") as Access,
        image: data.image || FALLBACK_COURSE_IMAGE,
        isUpdated: data.isUpdated === true,
        chapters: syllabusCount,
      };
    });

  return Promise.all(
    baseList.map(async (course) => {
      try {
        const countSnap = await getCountFromServer(
          collection(db, "courses", course.id, "lessons")
        );
        const lessonCount = countSnap.data().count;
        return {
          ...course,
          chapters: lessonCount > 0 ? lessonCount : course.chapters,
        };
      } catch {
        return course;
      }
    })
  );
}

export async function fetchCreators(): Promise<Creator[]> {
  const snap = await getDocs(collection(db, "creators"));
  return snap.docs.map((docSnap) => {
    const data = docSnap.data();
    return {
      id: docSnap.id,
      name: data.name ?? "",
      initial: data.initial ?? "",
      color: data.color ?? "#10a878",
      logo: data.logo ?? "",
    };
  });
}

export function batchRank(batch: string) {
  const prefix = batch.trim().split(/\s+/)[0]?.toUpperCase();
  if (prefix === "HSC") return 0;
  if (prefix === "SSC") return 1;
  if (prefix === "ADMISSION") return 2;
  return 3;
}

export function sortBatches(batches: string[]) {
  return [...batches].sort((a, b) => {
    const rankDiff = batchRank(a) - batchRank(b);
    if (rankDiff !== 0) return rankDiff;
    return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
  });
}

export function courseHref(courseId: string, signedIn: boolean) {
  return signedIn ? `/courses/${courseId}` : `/login?course=${courseId}`;
}

export function readableTextColor(hex: string) {
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) return "#ffffff";
  let value = match[1];
  if (value.length === 3) {
    value = value
      .split("")
      .map((char) => char + char)
      .join("");
  }
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6 ? "#0b0b0b" : "#ffffff";
}

export type SubjectIconKey =
  | "atom"
  | "flask"
  | "function"
  | "dna"
  | "book"
  | "languages"
  | "monitor"
  | "calculator"
  | "layers"
  | "compass"
  | "globe"
  | "bookmark"
  | "sprout"
  | "sparkles";

const SUBJECT_THEMES: Record<
  string,
  { color: string; icon: SubjectIconKey }
> = {
  physics: { color: "#1d3f91", icon: "atom" },
  chemistry: { color: "#5a2a67", icon: "flask" },
  "higher math": { color: "#7a3f1c", icon: "function" },
  "higher mathematics": { color: "#7a3f1c", icon: "function" },
  mathematics: { color: "#7a3f1c", icon: "function" },
  math: { color: "#7a3f1c", icon: "function" },
  biology: { color: "#17603d", icon: "dna" },
  bangla: { color: "#6d2650", icon: "book" },
  english: { color: "#34347a", icon: "languages" },
  ict: { color: "#0f4c68", icon: "monitor" },
  "general math": { color: "#7a3f1c", icon: "calculator" },
  "general mathematics": { color: "#7a3f1c", icon: "calculator" },
  extras: { color: "#6d2650", icon: "layers" },
  orientation: { color: "#1e4a8a", icon: "compass" },
  "bangladesh & global studies": { color: "#46501a", icon: "globe" },
  "bangladesh and global studies": { color: "#46501a", icon: "globe" },
  "islam & moral education": { color: "#5a5312", icon: "bookmark" },
  "islam and moral education": { color: "#5a5312", icon: "bookmark" },
  "agriculture studies": { color: "#2f4f1f", icon: "sprout" },
  "ai hedoya program": { color: "#4a2668", icon: "sparkles" },
};

const FALLBACK_THEMES: { color: string; icon: SubjectIconKey }[] = [
  { color: "#1d3f91", icon: "atom" },
  { color: "#5a2a67", icon: "flask" },
  { color: "#7a3f1c", icon: "function" },
  { color: "#17603d", icon: "dna" },
  { color: "#6d2650", icon: "book" },
  { color: "#34347a", icon: "languages" },
  { color: "#0f4c68", icon: "monitor" },
];

export function subjectTheme(name: string) {
  const key = name.trim().toLowerCase();
  if (SUBJECT_THEMES[key]) return SUBJECT_THEMES[key];
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) {
    hash = (hash * 31 + key.charCodeAt(i)) % 9973;
  }
  return FALLBACK_THEMES[hash % FALLBACK_THEMES.length];
}

export type SubjectSummary = {
  name: string;
  slug: string;
  color: string;
  icon: SubjectIconKey;
  category: string;
  chapters: number;
  courseCount: number;
  image: string;
};

export function subjectSlug(name: string) {
  return name
    .trim()
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function buildSubjects(courses: Course[]): SubjectSummary[] {
  const groups = new Map<
    string,
    {
      name: string;
      chapters: number;
      courseCount: number;
      image: string;
      categories: Record<string, number>;
    }
  >();

  for (const course of courses) {
    const name = course.subject.trim() || "General";
    const key = name.toLowerCase();
    const group = groups.get(key) ?? {
      name,
      chapters: 0,
      courseCount: 0,
      image: "",
      categories: {},
    };
    group.chapters += course.chapters;
    group.courseCount += 1;
    if (!group.image && course.image) group.image = course.image;
    group.categories[course.category] = (group.categories[course.category] ?? 0) + 1;
    groups.set(key, group);
  }

  return Array.from(groups.values())
    .map((group) => {
      const theme = subjectTheme(group.name);
      const category =
        Object.entries(group.categories).sort((a, b) => b[1] - a[1])[0]?.[0] ??
        "HSC";
      return {
        name: group.name,
        slug: subjectSlug(group.name),
        color: theme.color,
        icon: theme.icon,
        category,
        chapters: group.chapters,
        courseCount: group.courseCount,
        image: group.image,
      };
    })
    .sort((a, b) => {
      if (b.chapters !== a.chapters) return b.chapters - a.chapters;
      return a.name.localeCompare(b.name);
    });
}
