"use client";

import { ChevronDown, LogOut } from "lucide-react";
import { usePreferences } from "@/components/preferences-provider";
import {
  ACCENT_COLORS,
  SPEED_OPTIONS,
  type ExamPreference,
} from "@/lib/preferences";

type SettingsPanelProps = {
  lastSyncLabel: string;
  onSignOut: () => void;
};

const selectClass =
  "appearance-none rounded-full border border-white/10 bg-night py-2 pl-4 pr-9 text-[12.5px] font-semibold text-white outline-none transition hover:border-white/25 focus-visible:ring-2 focus-visible:ring-white/60";

function SelectControl({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  return (
    <div className="relative shrink-0">
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        style={{ colorScheme: "dark" }}
        className={selectClass}
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-mist"
        aria-hidden="true"
      />
    </div>
  );
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
        checked ? "bg-brand" : "bg-white/20"
      }`}
    >
      <span
        className={`inline-block h-[18px] w-[18px] rounded-full bg-white shadow transition-transform ${
          checked ? "translate-x-[23px]" : "translate-x-[3px]"
        }`}
      />
    </button>
  );
}

function Row({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3.5">
      <div className="min-w-0">
        <p className="text-[13.5px] font-semibold text-white">{title}</p>
        {description && (
          <p className="mt-0.5 text-[12px] leading-5 text-mist">{description}</p>
        )}
      </div>
      {children}
    </div>
  );
}

function SectionHeading({ id, children }: { id: string; children: string }) {
  return (
    <h2
      id={id}
      className="mb-3 text-[19px] font-bold tracking-tight text-white"
    >
      {children}
    </h2>
  );
}

export default function SettingsPanel({
  lastSyncLabel,
  onSignOut,
}: SettingsPanelProps) {
  const { prefs, saveError, updatePreferences } = usePreferences();

  return (
    <div className="mt-10">
      <div className="grid gap-x-6 gap-y-9 lg:grid-cols-2 lg:items-start">
        <div className="space-y-9">
          <section aria-labelledby="playback-heading">
            <SectionHeading id="playback-heading">Playback</SectionHeading>
            <div className="divide-y divide-white/5 overflow-hidden rounded-2xl border border-white/5 bg-coal">
              <Row title="Play the next lesson by itself">
                <Toggle
                  label="Play the next lesson by itself"
                  checked={prefs.autoplay}
                  onChange={(autoplay) => void updatePreferences({ autoplay })}
                />
              </Row>
              <Row
                title="Speed"
                description="For every video, until you change it in the player."
              >
                <SelectControl
                  label="Playback speed"
                  value={String(prefs.speed)}
                  onChange={(value) =>
                    void updatePreferences({ speed: Number(value) })
                  }
                >
                  {SPEED_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </SelectControl>
              </Row>
            </div>
          </section>

          <section aria-labelledby="courses-heading">
            <SectionHeading id="courses-heading">Courses</SectionHeading>
            <div className="divide-y divide-white/5 overflow-hidden rounded-2xl border border-white/5 bg-coal">
              <Row
                title="Exam"
                description="Home and Courses show only courses for it."
              >
                <SelectControl
                  label="Exam"
                  value={prefs.exam}
                  onChange={(value) =>
                    void updatePreferences({ exam: value as ExamPreference })
                  }
                >
                  <option value="HSC">HSC</option>
                  <option value="SSC">SSC</option>
                  <option value="all">Both</option>
                </SelectControl>
              </Row>
            </div>
          </section>

          <section aria-labelledby="account-heading">
            <SectionHeading id="account-heading">Your account</SectionHeading>
            <div className="divide-y divide-white/5 overflow-hidden rounded-2xl border border-white/5 bg-coal">
              <Row
                title="Sync"
                description="Progress, note pages, your list and settings."
              >
                <span className="shrink-0 text-right text-[12px] text-mist">
                  {lastSyncLabel}
                </span>
              </Row>
              <button
                type="button"
                onClick={onSignOut}
                className="flex w-full items-center gap-2 px-4 py-4 text-left text-[13.5px] font-semibold text-white transition hover:bg-white/[0.04] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white"
              >
                <LogOut className="h-4 w-4 text-mist" aria-hidden="true" />
                Sign out
              </button>
            </div>
          </section>
        </div>

        <section aria-labelledby="look-heading">
          <SectionHeading id="look-heading">Look</SectionHeading>
          <div className="divide-y divide-white/5 overflow-hidden rounded-2xl border border-white/5 bg-coal">
            <Row title="Light or dark">
              <SelectControl
                label="Light or dark"
                value={prefs.theme}
                onChange={() => {}}
              >
                <option value="dark">Dark</option>
                <option value="light" disabled>
                  Light (coming soon)
                </option>
              </SelectControl>
            </Row>

            <Row title="Pure black" description="Saves power on OLED screens.">
              <Toggle
                label="Pure black"
                checked={prefs.pureBlack}
                onChange={(pureBlack) => void updatePreferences({ pureBlack })}
              />
            </Row>

            <Row
              title="Size of everything"
              description="Hold Ctrl and press – to fit more on the screen, or + to make it larger."
            />

            <div className="px-4 py-4">
              <p className="text-[13.5px] font-semibold text-white">
                Accent colour
              </p>
              <div
                role="group"
                aria-label="Accent colour"
                className="mt-3 flex flex-wrap gap-2.5"
              >
                {ACCENT_COLORS.map((choice) => {
                  const selected =
                    prefs.accent?.toLowerCase() === choice.value.toLowerCase();
                  return (
                    <button
                      key={choice.value}
                      type="button"
                      title={choice.name}
                      aria-label={`${choice.name} accent`}
                      aria-pressed={selected}
                      onClick={() =>
                        void updatePreferences({ accent: choice.value })
                      }
                      style={{ backgroundColor: choice.value }}
                      className={`h-7 w-7 rounded-full transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                        selected
                          ? "ring-2 ring-white ring-offset-2 ring-offset-coal"
                          : "ring-1 ring-white/10 hover:scale-105"
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </div>

      {saveError && (
        <p role="status" className="mt-4 text-[12px] text-red-300">
          Couldn&apos;t save your settings. Try again.
        </p>
      )}
    </div>
  );
}
