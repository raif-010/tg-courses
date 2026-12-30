import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  type Unsubscribe,
} from "firebase/firestore";
import { auth, db } from "@/lib/firebase";

/**
 * Site settings live in the `banners` collection because the deployed
 * Firestore rules grant public read + admin write there. Keeping the document
 * in that collection means every setting can be saved without deploying new
 * rules. Banner listings skip this document id.
 */
export const SITE_SETTINGS_COLLECTION = "banners";
export const SITE_SETTINGS_ID = "site-settings";

export function isSiteSettingsId(id: string) {
  return id === SITE_SETTINGS_ID;
}

export function siteSettingsRef() {
  return doc(db, SITE_SETTINGS_COLLECTION, SITE_SETTINGS_ID);
}

export type AnnouncementTone = "brand" | "neutral";

export type SiteSettings = {
  brand: {
    name: string;
    tagline: string;
    accent: string;
  };
  announcement: {
    enabled: boolean;
    text: string;
    href: string;
    tone: AnnouncementTone;
  };
  home: {
    heroEnabled: boolean;
    heroAutoplaySeconds: number;
    examPickerEnabled: boolean;
    examPickerTitle: string;
    examPickerText: string;
    continueWatchingEnabled: boolean;
    coursesTitle: string;
    subjectsTitle: string;
    institutesTitle: string;
  };
  access: {
    signupsEnabled: boolean;
    signupMessage: string;
    requestsEnabled: boolean;
    requestsMessage: string;
  };
  maintenance: {
    enabled: boolean;
    message: string;
  };
  footer: {
    copyright: string;
    disclaimer: string;
    contactEmail: string;
  };
};

export type AuditEntry = {
  action: string;
  detail: string;
  by: string;
  at: string;
};

export const AUDIT_LIMIT = 60;

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  brand: {
    name: "TGCourses",
    tagline: "Learn • Grow • Succeed",
    accent: "#e5202c",
  },
  announcement: {
    enabled: false,
    text: "",
    href: "",
    tone: "brand",
  },
  home: {
    heroEnabled: true,
    heroAutoplaySeconds: 6,
    examPickerEnabled: true,
    examPickerTitle: "Are you here for HSC or SSC?",
    examPickerText:
      "You will only see courses for your exam. You can change it on Courses or in your profile.",
    continueWatchingEnabled: true,
    coursesTitle: "Full courses",
    subjectsTitle: "Browse by subject",
    institutesTitle: "Institutes",
  },
  access: {
    signupsEnabled: true,
    signupMessage: "New sign-ups are paused right now. Please check back soon.",
    requestsEnabled: true,
    requestsMessage:
      "Access requests are paused right now. Please contact support.",
  },
  maintenance: {
    enabled: false,
    message:
      "We are doing quick maintenance. Please check back in a few minutes.",
  },
  footer: {
    copyright: "© 2026 TG Courses",
    disclaimer:
      "TG Courses hosts and owns none of the videos or notes. They all come from external providers. We only put them in order. If something here is yours, we take it down when you ask.",
    contactEmail: "support@tgcourses.com",
  },
};

const HEX_COLOR = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;

function text(value: unknown, fallback: string) {
  return typeof value === "string" ? value : fallback;
}

function bool(value: unknown, fallback: boolean) {
  return typeof value === "boolean" ? value : fallback;
}

function safeAccent(value: unknown, fallback: string) {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  if (!HEX_COLOR.test(trimmed)) return fallback;
  return trimmed.startsWith("#") ? trimmed : `#${trimmed}`;
}

function clampSeconds(value: unknown, fallback: number) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return fallback;
  return Math.min(20, Math.max(3, Math.round(numeric)));
}

export function normalizeSiteSettings(
  raw: Partial<SiteSettings> | undefined | null
): SiteSettings {
  const d = DEFAULT_SITE_SETTINGS;
  return {
    brand: {
      name: text(raw?.brand?.name, d.brand.name).trim() || d.brand.name,
      tagline: text(raw?.brand?.tagline, d.brand.tagline),
      accent: safeAccent(raw?.brand?.accent, d.brand.accent),
    },
    announcement: {
      enabled: bool(raw?.announcement?.enabled, d.announcement.enabled),
      text: text(raw?.announcement?.text, d.announcement.text),
      href: text(raw?.announcement?.href, d.announcement.href),
      tone:
        raw?.announcement?.tone === "neutral"
          ? "neutral"
          : raw?.announcement?.tone === "brand"
            ? "brand"
            : d.announcement.tone,
    },
    home: {
      heroEnabled: bool(raw?.home?.heroEnabled, d.home.heroEnabled),
      heroAutoplaySeconds: clampSeconds(
        raw?.home?.heroAutoplaySeconds,
        d.home.heroAutoplaySeconds
      ),
      examPickerEnabled: bool(
        raw?.home?.examPickerEnabled,
        d.home.examPickerEnabled
      ),
      examPickerTitle: text(
        raw?.home?.examPickerTitle,
        d.home.examPickerTitle
      ).trim(),
      examPickerText: text(raw?.home?.examPickerText, d.home.examPickerText),
      continueWatchingEnabled: bool(
        raw?.home?.continueWatchingEnabled,
        d.home.continueWatchingEnabled
      ),
      coursesTitle:
        text(raw?.home?.coursesTitle, d.home.coursesTitle).trim() ||
        d.home.coursesTitle,
      subjectsTitle:
        text(raw?.home?.subjectsTitle, d.home.subjectsTitle).trim() ||
        d.home.subjectsTitle,
      institutesTitle:
        text(raw?.home?.institutesTitle, d.home.institutesTitle).trim() ||
        d.home.institutesTitle,
    },
    access: {
      signupsEnabled: bool(raw?.access?.signupsEnabled, d.access.signupsEnabled),
      signupMessage: text(raw?.access?.signupMessage, d.access.signupMessage),
      requestsEnabled: bool(
        raw?.access?.requestsEnabled,
        d.access.requestsEnabled
      ),
      requestsMessage: text(
        raw?.access?.requestsMessage,
        d.access.requestsMessage
      ),
    },
    maintenance: {
      enabled: bool(raw?.maintenance?.enabled, d.maintenance.enabled),
      message: text(raw?.maintenance?.message, d.maintenance.message),
    },
    footer: {
      copyright: text(raw?.footer?.copyright, d.footer.copyright),
      disclaimer: text(raw?.footer?.disclaimer, d.footer.disclaimer),
      contactEmail:
        text(raw?.footer?.contactEmail, d.footer.contactEmail).trim() ||
        d.footer.contactEmail,
    },
  };
}

export async function fetchSiteSettings(): Promise<SiteSettings> {
  try {
    const snap = await getDoc(siteSettingsRef());
    return normalizeSiteSettings(
      snap.exists() ? (snap.data() as Partial<SiteSettings>) : null
    );
  } catch (err) {
    console.error("Failed to load site settings:", err);
    return DEFAULT_SITE_SETTINGS;
  }
}

export function subscribeSiteSettings(
  onChange: (settings: SiteSettings) => void
): Unsubscribe {
  return onSnapshot(
    siteSettingsRef(),
    (snap) => {
      onChange(
        normalizeSiteSettings(
          snap.exists() ? (snap.data() as Partial<SiteSettings>) : null
        )
      );
    },
    (err) => {
      console.error("Failed to watch site settings:", err);
      onChange(DEFAULT_SITE_SETTINGS);
    }
  );
}

export async function saveSiteSettings(settings: SiteSettings) {
  const normalized = normalizeSiteSettings(settings);
  await setDoc(
    siteSettingsRef(),
    {
      ...normalized,
      updatedAt: serverTimestamp(),
      updatedBy: auth.currentUser?.email ?? "",
    },
    { merge: true }
  );
  return normalized;
}

export function normalizeAuditLog(raw: unknown): AuditEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((entry) => {
      const item = (entry ?? {}) as Partial<AuditEntry>;
      return {
        action: text(item.action, "Update"),
        detail: text(item.detail, ""),
        by: text(item.by, "admin"),
        at: text(item.at, ""),
      };
    })
    .filter((entry) => entry.at !== "")
    .slice(0, AUDIT_LIMIT);
}

export async function fetchAuditLog(): Promise<AuditEntry[]> {
  try {
    const snap = await getDoc(siteSettingsRef());
    return normalizeAuditLog(snap.exists() ? snap.data().auditLog : null);
  } catch (err) {
    console.error("Failed to load admin activity:", err);
    return [];
  }
}

export async function logAdminAction(action: string, detail: string) {
  const user = auth.currentUser;
  if (!user) return;
  try {
    const ref = siteSettingsRef();
    const snap = await getDoc(ref);
    const existing = normalizeAuditLog(snap.exists() ? snap.data().auditLog : null);
    const next: AuditEntry[] = [
      {
        action,
        detail,
        by: user.email ?? "admin",
        at: new Date().toISOString(),
      },
      ...existing,
    ].slice(0, AUDIT_LIMIT);
    await setDoc(ref, { auditLog: next }, { merge: true });
  } catch (err) {
    // Activity logging is best-effort and must never block the real action.
    console.warn("Could not record admin activity:", err);
  }
}
