export const SYLLABUS_MAX_LENGTH = 6000;

const LIST_MARKER = /^\s*(?:[-*•]\s+|\d+[.)]\s+)/;

function cleanTopic(value: string): string {
  return value.replace(LIST_MARKER, "").trim();
}

export function parseSyllabus(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map(cleanTopic)
    .filter(Boolean);
}

export function normalizeSyllabus(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value
      .filter((item): item is string => typeof item === "string")
      .map(cleanTopic)
      .filter(Boolean);
  }

  if (typeof value === "string") {
    return parseSyllabus(value);
  }

  return [];
}
