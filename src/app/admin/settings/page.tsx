"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { RotateCcw, Save } from "lucide-react";
import {
  AdminPanel,
  Field,
  Notice,
  PageHeading,
  Toggle,
  btnPrimary,
  btnSecondary,
  inputClass,
  selectClass,
} from "@/components/admin/ui";
import {
  DEFAULT_SITE_SETTINGS,
  fetchSiteSettings,
  logAdminAction,
  normalizeSiteSettings,
  saveSiteSettings,
  type SiteSettings,
} from "@/lib/site-settings";

function errorMessage(err: unknown) {
  const code = (err as { code?: string } | null)?.code ?? "";
  if (code === "permission-denied") {
    return "Firestore rejected the save. Make sure the signed-in account is listed as an admin in users/{uid}.role.";
  }
  return "Could not save settings. Check your connection and try again.";
}

export default function AdminSettingsPage() {
  const [saved, setSaved] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [draft, setDraft] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const settings = await fetchSiteSettings();
    setSaved(settings);
    setDraft(settings);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const dirty = useMemo(
    () => JSON.stringify(saved) !== JSON.stringify(draft),
    [saved, draft]
  );

  function update<Key extends keyof SiteSettings>(
    section: Key,
    patch: Partial<SiteSettings[Key]>
  ) {
    setDraft((prev) => ({ ...prev, [section]: { ...prev[section], ...patch } }));
    setStatus("");
  }

  async function handleSave() {
    if (saving) return;
    setSaving(true);
    setError("");
    setStatus("");
    try {
      const next = await saveSiteSettings(draft);
      setSaved(next);
      setDraft(next);
      await logAdminAction(
        "Site settings updated",
        "Brand, homepage, announcement, access or maintenance controls changed"
      );
      setStatus("Settings saved. They are live on the site now.");
    } catch (err) {
      console.error("Failed to save site settings:", err);
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleDefaults() {
    if (
      !window.confirm(
        "Reset every site setting to the built-in defaults? This is applied to the form, then you still have to save."
      )
    ) {
      return;
    }
    setDraft(normalizeSiteSettings(DEFAULT_SITE_SETTINGS));
    setStatus("Defaults loaded into the form. Choose Save changes to apply them.");
    setError("");
  }

  if (loading) {
    return (
      <div>
        <PageHeading title="Site settings" description="Loading site controls…" />
        <div className="space-y-4">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-2xl border border-white/10 bg-white/[0.03]"
            />
          ))}
        </div>
      </div>
    );
  }

  const announcementPreview = draft.announcement;

  return (
    <div className="pb-24">
      <PageHeading
        title="Site settings"
        description="Control how the public site looks and behaves. Every field here is read live by the site — no deploy needed."
        actions={
          <>
            <button type="button" onClick={handleDefaults} className={btnSecondary}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Load defaults
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || !dirty}
              className={btnPrimary}
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              {saving ? "Saving…" : "Save changes"}
            </button>
          </>
        }
      />

      {(error || status) && (
        <div className="mb-5 space-y-2">
          {error && <Notice tone="danger">{error}</Notice>}
          {status && <Notice tone="success">{status}</Notice>}
        </div>
      )}

      <div className="space-y-5">
        <AdminPanel
          title="Brand & theme"
          description="Shown in the header, the maintenance screen and the footer."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Site name" htmlFor="brand-name">
              <input
                id="brand-name"
                value={draft.brand.name}
                onChange={(e) => update("brand", { name: e.target.value })}
                className={inputClass}
                placeholder="TGCourses"
              />
            </Field>
            <Field label="Tagline" htmlFor="brand-tagline">
              <input
                id="brand-tagline"
                value={draft.brand.tagline}
                onChange={(e) => update("brand", { tagline: e.target.value })}
                className={inputClass}
                placeholder="Learn • Grow • Succeed"
              />
            </Field>
            <Field
              label="Default accent colour"
              htmlFor="brand-accent"
              hint="Used for buttons and highlights until a student picks their own colour in their profile."
            >
              <div className="flex items-center gap-3">
                <input
                  id="brand-accent"
                  type="color"
                  value={draft.brand.accent}
                  onChange={(e) => update("brand", { accent: e.target.value })}
                  className="h-11 w-14 cursor-pointer rounded-xl border border-white/12 bg-black/40 p-1"
                />
                <input
                  aria-label="Accent colour hex value"
                  value={draft.brand.accent}
                  onChange={(e) => update("brand", { accent: e.target.value })}
                  className={inputClass}
                  placeholder="#e5202c"
                />
              </div>
            </Field>
            <Field label="Contact email" htmlFor="brand-contact">
              <input
                id="brand-contact"
                type="email"
                value={draft.footer.contactEmail}
                onChange={(e) =>
                  update("footer", { contactEmail: e.target.value })
                }
                className={inputClass}
                placeholder="support@tgcourses.com"
              />
            </Field>
            <Field label="Footer copyright" htmlFor="brand-copyright">
              <input
                id="brand-copyright"
                value={draft.footer.copyright}
                onChange={(e) => update("footer", { copyright: e.target.value })}
                className={inputClass}
                placeholder="© 2026 TG Courses"
              />
            </Field>
            <Field
              label="Footer disclaimer"
              htmlFor="brand-disclaimer"
              className="sm:col-span-2"
            >
              <textarea
                id="brand-disclaimer"
                rows={3}
                value={draft.footer.disclaimer}
                onChange={(e) =>
                  update("footer", { disclaimer: e.target.value })
                }
                className={`${inputClass} resize-y leading-relaxed`}
              />
            </Field>
          </div>
        </AdminPanel>

        <AdminPanel
          title="Announcement bar"
          description="A floating notice shown at the bottom of every public page. Students can dismiss it."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Toggle
                id="announcement-enabled"
                checked={draft.announcement.enabled}
                onChange={(next) => update("announcement", { enabled: next })}
                label="Show announcement bar"
                description="Turn off to hide the bar everywhere on the site."
              />
            </div>
            <Field label="Message" htmlFor="announcement-text">
              <input
                id="announcement-text"
                value={draft.announcement.text}
                onChange={(e) => update("announcement", { text: e.target.value })}
                className={inputClass}
                placeholder="HSC 26 crash course is now live"
              />
            </Field>
            <Field
              label="Link (optional)"
              htmlFor="announcement-href"
              hint="Internal path like /courses or a full https:// link."
            >
              <input
                id="announcement-href"
                value={draft.announcement.href}
                onChange={(e) => update("announcement", { href: e.target.value })}
                className={inputClass}
                placeholder="/courses"
              />
            </Field>
            <Field label="Tone" htmlFor="announcement-tone">
              <select
                id="announcement-tone"
                value={draft.announcement.tone}
                onChange={(e) =>
                  update("announcement", {
                    tone: e.target.value === "neutral" ? "neutral" : "brand",
                  })
                }
                className={selectClass}
              >
                <option value="brand" className="bg-coal">
                  Brand accent
                </option>
                <option value="neutral" className="bg-coal">
                  Neutral dark
                </option>
              </select>
            </Field>
          </div>

          <div className="mt-4">
            <p className="mb-2 text-[11.5px] font-semibold uppercase tracking-[0.12em] text-white/50">
              Preview
            </p>
            <div
              className={`flex items-center gap-3 rounded-full border px-4 py-2 text-[12.5px] font-medium ${
                announcementPreview.tone === "brand"
                  ? "border-brand/40 bg-brand text-[color:var(--brand-ink)]"
                  : "border-white/15 bg-coal text-frost"
              }`}
            >
              <span className="truncate">
                {announcementPreview.text.trim() || "Your announcement text appears here"}
              </span>
              {announcementPreview.href.trim() && (
                <span
                  className={`ml-auto shrink-0 rounded-full px-3 py-1 text-[11.5px] font-semibold ${
                    announcementPreview.tone === "brand"
                      ? "bg-black/25"
                      : "bg-white/10"
                  }`}
                >
                  Open
                </span>
              )}
            </div>
            {!announcementPreview.enabled && (
              <p className="mt-2 text-[11.5px] text-white/40">
                Currently hidden — turn the toggle on to show it.
              </p>
            )}
          </div>
        </AdminPanel>

        <AdminPanel
          title="Homepage sections"
          description="Reorder the content students see first by switching sections on or off and renaming their headings."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Toggle
              id="home-hero"
              checked={draft.home.heroEnabled}
              onChange={(next) => update("home", { heroEnabled: next })}
              label="Featured hero slider"
              description="The large banner carousel at the top of the home page."
            />
            <Toggle
              id="home-continue"
              checked={draft.home.continueWatchingEnabled}
              onChange={(next) =>
                update("home", { continueWatchingEnabled: next })
              }
              label="Continue watching row"
              description="Resume cards for signed-in students who started a lesson."
            />
            <Field
              label="Slider autoplay (seconds)"
              htmlFor="home-autoplay"
              hint="Between 3 and 20 seconds."
            >
              <input
                id="home-autoplay"
                type="number"
                min={3}
                max={20}
                value={draft.home.heroAutoplaySeconds}
                onChange={(e) =>
                  update("home", {
                    heroAutoplaySeconds: Number(e.target.value),
                  })
                }
                className={inputClass}
              />
            </Field>
            <Field label="Courses heading" htmlFor="home-courses-title">
              <input
                id="home-courses-title"
                value={draft.home.coursesTitle}
                onChange={(e) => update("home", { coursesTitle: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field label="Subjects heading" htmlFor="home-subjects-title">
              <input
                id="home-subjects-title"
                value={draft.home.subjectsTitle}
                onChange={(e) => update("home", { subjectsTitle: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field label="Institutes heading" htmlFor="home-institutes-title">
              <input
                id="home-institutes-title"
                value={draft.home.institutesTitle}
                onChange={(e) =>
                  update("home", { institutesTitle: e.target.value })
                }
                className={inputClass}
              />
            </Field>
            <div className="sm:col-span-2">
              <Toggle
                id="home-exam-picker"
                checked={draft.home.examPickerEnabled}
                onChange={(next) => update("home", { examPickerEnabled: next })}
                label="HSC / SSC exam picker"
                description="Lets new students filter the catalog by exam."
              />
            </div>
            <Field
              label="Exam picker heading"
              htmlFor="home-exam-title"
              className={draft.home.examPickerEnabled ? "" : "opacity-50"}
            >
              <input
                id="home-exam-title"
                disabled={!draft.home.examPickerEnabled}
                value={draft.home.examPickerTitle}
                onChange={(e) =>
                  update("home", { examPickerTitle: e.target.value })
                }
                className={inputClass}
              />
            </Field>
            <Field
              label="Exam picker helper text"
              htmlFor="home-exam-text"
              className={draft.home.examPickerEnabled ? "" : "opacity-50"}
            >
              <input
                id="home-exam-text"
                disabled={!draft.home.examPickerEnabled}
                value={draft.home.examPickerText}
                onChange={(e) =>
                  update("home", { examPickerText: e.target.value })
                }
                className={inputClass}
              />
            </Field>
          </div>
        </AdminPanel>

        <AdminPanel
          title="Access control"
          description="Decide whether new students can register and whether existing students can ask for paid or approval-only courses."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Toggle
              id="access-signups"
              checked={draft.access.signupsEnabled}
              onChange={(next) => update("access", { signupsEnabled: next })}
              label="Allow new sign-ups"
              description="When off, the login page hides account creation and shows the message below."
            />
            <Toggle
              id="access-requests"
              checked={draft.access.requestsEnabled}
              onChange={(next) => update("access", { requestsEnabled: next })}
              label="Accept access requests"
              description="When off, students cannot request paid or approval-only courses."
            />
            <Field label="Sign-up closed message" htmlFor="access-signup-msg">
              <input
                id="access-signup-msg"
                value={draft.access.signupMessage}
                onChange={(e) =>
                  update("access", { signupMessage: e.target.value })
                }
                className={inputClass}
              />
            </Field>
            <Field label="Requests closed message" htmlFor="access-request-msg">
              <input
                id="access-request-msg"
                value={draft.access.requestsMessage}
                onChange={(e) =>
                  update("access", { requestsMessage: e.target.value })
                }
                className={inputClass}
              />
            </Field>
          </div>
        </AdminPanel>

        <AdminPanel
          title="Maintenance mode"
          description="Hold the site while you work on it. Admins signed in with an admin account keep full access."
        >
          <div className="grid gap-4">
            <Toggle
              id="maintenance-enabled"
              checked={draft.maintenance.enabled}
              onChange={(next) => update("maintenance", { enabled: next })}
              label="Turn on maintenance mode"
              description="Visitors see a maintenance screen instead of the site. /login and /admin stay reachable."
            />
            <Field label="Maintenance message" htmlFor="maintenance-message">
              <input
                id="maintenance-message"
                value={draft.maintenance.message}
                onChange={(e) =>
                  update("maintenance", { message: e.target.value })
                }
                className={inputClass}
              />
            </Field>
            {draft.maintenance.enabled && (
              <Notice tone="warning">
                Maintenance mode will be active as soon as you save. Only
                accounts with the admin role can browse the site.
              </Notice>
            )}
          </div>
        </AdminPanel>
      </div>

      {dirty && (
        <div className="fixed inset-x-0 bottom-4 z-[80] flex justify-center px-4">
          <div className="flex items-center gap-3 rounded-full border border-white/12 bg-coal/95 px-4 py-2.5 shadow-[0_16px_40px_rgba(0,0,0,0.5)] backdrop-blur-xl">
            <span className="text-[12.5px] font-medium text-white/75">
              Unsaved changes
            </span>
            <button
              type="button"
              onClick={() => {
                setDraft(saved);
                setStatus("");
                setError("");
              }}
              className={btnSecondary}
            >
              Discard
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className={btnPrimary}
            >
              {saving ? "Saving…" : "Save changes"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
