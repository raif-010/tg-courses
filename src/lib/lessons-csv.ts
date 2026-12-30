import { parseCsv } from "./csv";

export const LESSON_DESCRIPTION_MAX_LENGTH = 1000;

export type LessonCsvRow = {
  title: string;
  youtubeId: string;
  order: number;
  duration: string;
  description: string;
};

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

function isHeaderRow(row: string[]) {
  const first = (row[0] ?? "").trim().toLowerCase();
  const second = (row[1] ?? "").trim().toLowerCase();
  return (
    (first === "title" || first === "lesson" || first === "lesson title") &&
    (second.includes("youtube") ||
      second.includes("video") ||
      second.includes("url") ||
      second === "id")
  );
}

export function parseLessonsCsv(
  text: string,
  startingOrder: number
): { lessons: LessonCsvRow[]; errors: string[] } {
  const rows = parseCsv(text);
  const lessons: LessonCsvRow[] = [];
  const errors: string[] = [];
  let nextOrder = startingOrder;

  rows.forEach((row, index) => {
    if (index === 0 && isHeaderRow(row)) return;
    if (row.every((cell) => !cell.trim())) return;

    const rowNumber = index + 1;
    const title = (row[0] ?? "").trim();
    const youtubeId = extractYoutubeId(row[1] ?? "");
    const description = (row[4] ?? "").trim().slice(0, LESSON_DESCRIPTION_MAX_LENGTH);

    if (!title || !youtubeId) {
      errors.push(`Row ${rowNumber}: missing lesson title or YouTube link/ID.`);
      return;
    }

    if (!description) {
      errors.push(
        `Row ${rowNumber}: missing lesson description (what this lesson teaches).`
      );
      return;
    }

    const parsedOrder = Number.parseInt((row[2] ?? "").trim(), 10);
    const order =
      Number.isFinite(parsedOrder) && parsedOrder > 0 ? parsedOrder : nextOrder;
    nextOrder = Math.max(nextOrder, order + 1);

    lessons.push({
      title,
      youtubeId,
      order,
      duration: (row[3] ?? "").trim(),
      description,
    });
  });

  return { lessons, errors };
}
