export type ExamPreference = "all" | "HSC" | "SSC";

export type UserPreferences = {
  autoplay: boolean;
  speed: number;
  exam: ExamPreference;
  theme: "dark";
  pureBlack: boolean;
  /** null means "follow the accent chosen in the admin panel". */
  accent: string | null;
};

export type AccentChoice = {
  name: string;
  value: string;
};

export const ACCENT_COLORS: AccentChoice[] = [
  { name: "Red", value: "#e5202c" },
  { name: "Blue", value: "#3b82f6" },
  { name: "Teal", value: "#14b8a6" },
  { name: "Green", value: "#22c55e" },
  { name: "Violet", value: "#8b5cf6" },
  { name: "Purple", value: "#d946ef" },
  { name: "Pink", value: "#ec4899" },
  { name: "Amber", value: "#f59e0b" },
  { name: "Orange", value: "#fb923c" },
  { name: "Brown", value: "#8b5a3c" },
  { name: "Stone", value: "#e7e5e4" },
  { name: "Blush", value: "#f9a8b4" },
  { name: "Crimson", value: "#ef4444" },
];

export const SPEED_OPTIONS: { label: string; value: number }[] = [
  { label: "0.75×", value: 0.75 },
  { label: "Normal", value: 1 },
  { label: "1.25×", value: 1.25 },
  { label: "1.5×", value: 1.5 },
  { label: "2×", value: 2 },
];

export const DEFAULT_PREFERENCES: UserPreferences = {
  autoplay: true,
  speed: 1,
  exam: "all",
  theme: "dark",
  pureBlack: false,
  accent: null,
};

const HEX_COLOR = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;

function readableInk(hex: string) {
  const match = HEX_COLOR.exec(hex.trim());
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

export function normalizePreferences(
  raw: Partial<UserPreferences> | undefined | null
): UserPreferences {
  const speed = Number(raw?.speed);
  const exam = raw?.exam;
  const accent = raw?.accent;
  return {
    autoplay: raw?.autoplay !== false,
    speed: SPEED_OPTIONS.some((option) => option.value === speed)
      ? speed
      : DEFAULT_PREFERENCES.speed,
    exam: exam === "HSC" || exam === "SSC" || exam === "all" ? exam : "all",
    theme: "dark",
    pureBlack: raw?.pureBlack === true,
    accent:
      typeof accent === "string" && HEX_COLOR.test(accent.trim())
        ? accent.trim()
        : null,
  };
}

export function applyPreferences(prefs: UserPreferences, siteAccent?: string) {
  const root = document.documentElement;
  const accent = prefs.accent ?? siteAccent ?? "#e5202c";
  root.style.setProperty("--brand", accent);
  root.style.setProperty("--brand-ink", readableInk(accent));
  root.style.setProperty("--night", prefs.pureBlack ? "#000000" : "#0b0b0b");
  root.dataset.pureBlack = prefs.pureBlack ? "true" : "false";
}
