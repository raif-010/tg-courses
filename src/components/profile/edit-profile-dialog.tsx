"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { doc, setDoc } from "firebase/firestore";
import { X } from "lucide-react";
import { auth, db } from "@/lib/firebase";
import type { ProfileRecord } from "@/lib/profile";

type EditProfileDialogProps = {
  open: boolean;
  profile: ProfileRecord;
  onClose: () => void;
  onSaved: (profile: ProfileRecord) => void;
};

const inputClass =
  "w-full rounded-xl border border-white/10 bg-night px-3 py-2 text-[13px] text-white outline-none transition placeholder:text-mist/60 focus:border-brand focus-visible:ring-2 focus-visible:ring-white/40";

export default function EditProfileDialog({
  open,
  profile,
  onClose,
  onSaved,
}: EditProfileDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [photoURL, setPhotoURL] = useState(profile.photoURL);
  const [phone, setPhone] = useState(profile.phone);
  const [school, setSchool] = useState(profile.school);
  const [className, setClassName] = useState(profile.className);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    setDisplayName(profile.displayName);
    setPhotoURL(profile.photoURL);
    setPhone(profile.phone);
    setSchool(profile.school);
    setClassName(profile.className);
    setError("");
  }, [open, profile]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const user = auth.currentUser;
    if (!user) {
      setError("You need to be signed in to edit your profile.");
      return;
    }

    setSaving(true);
    setError("");
    const next: ProfileRecord = {
      ...profile,
      displayName: displayName.trim(),
      photoURL: photoURL.trim(),
      phone: phone.trim(),
      school: school.trim(),
      className: className.trim(),
    };

    try {
      await setDoc(
        doc(db, "users", user.uid),
        {
          displayName: next.displayName,
          photoURL: next.photoURL,
          phone: next.phone,
          school: next.school,
          className: next.className,
        },
        { merge: true }
      );
      onSaved(next);
      onClose();
    } catch (err) {
      console.error("Failed to save profile:", err);
      setError("Couldn't save your profile. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onCancel={onClose}
      aria-labelledby="edit-profile-title"
      className="m-auto w-[min(calc(100vw-2rem),26rem)] rounded-2xl border border-white/10 bg-coal p-0 text-frost shadow-2xl backdrop:bg-black/70"
    >
      <form onSubmit={handleSubmit} className="p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 id="edit-profile-title" className="text-[18px] font-bold text-white">
            Edit profile
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close edit profile"
            className="grid h-8 w-8 place-items-center rounded-full text-mist transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid gap-3.5">
          <div>
            <label htmlFor="edit-name" className="mb-1 block text-[12px] text-mist">
              Display name
            </label>
            <input
              id="edit-name"
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              placeholder="e.g. Raif Shahriar"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="edit-photo" className="mb-1 block text-[12px] text-mist">
              Profile picture URL
            </label>
            <input
              id="edit-photo"
              value={photoURL}
              onChange={(event) => setPhotoURL(event.target.value)}
              placeholder="https://..."
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="edit-phone" className="mb-1 block text-[12px] text-mist">
              Phone
            </label>
            <input
              id="edit-phone"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="Optional"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="edit-school" className="mb-1 block text-[12px] text-mist">
              School / College
            </label>
            <input
              id="edit-school"
              value={school}
              onChange={(event) => setSchool(event.target.value)}
              placeholder="Optional"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="edit-class" className="mb-1 block text-[12px] text-mist">
              Class / Batch
            </label>
            <input
              id="edit-class"
              value={className}
              onChange={(event) => setClassName(event.target.value)}
              placeholder="e.g. HSC 26"
              className={inputClass}
            />
          </div>
        </div>

        {error && (
          <p role="alert" className="mt-3 text-[12px] text-red-300">
            {error}
          </p>
        )}

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-ash px-4 py-2 text-[13px] font-semibold text-white transition hover:bg-[#2e2e2e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-brand px-4 py-2 text-[13px] font-bold text-[color:var(--brand-ink)] transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save profile"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
