"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";
import UserAvatar from "@/components/user-avatar";
import EditProfileDialog from "@/components/profile/edit-profile-dialog";
import {
  formatWatched,
  type ProfileRecord,
} from "@/lib/profile";

type ProfileHeaderProps = {
  profile: ProfileRecord;
  finishedLessons: number;
  watchedSeconds: number;
  onSaved: (profile: ProfileRecord) => void;
};

export default function ProfileHeader({
  profile,
  finishedLessons,
  watchedSeconds,
  onSaved,
}: ProfileHeaderProps) {
  const [editing, setEditing] = useState(false);

  const statsLabel = `${finishedLessons} ${
    finishedLessons === 1 ? "lesson" : "lessons"
  } finished, ${formatWatched(watchedSeconds)} watched`;

  return (
    <section aria-labelledby="profile-heading">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
        <div className="flex items-center gap-4 sm:gap-6">
          <UserAvatar
            photoURL={profile.photoURL}
            name={profile.displayName}
            email={profile.email}
            className="h-[92px] w-[92px] text-3xl sm:h-[130px] sm:w-[130px] sm:text-5xl"
          />
          <div className="min-w-0">
            <h1
              id="profile-heading"
              className="break-words text-[30px] font-bold leading-none tracking-[-0.02em] text-white sm:text-[40px]"
            >
              {profile.displayName || "Your profile"}
            </h1>
            <p className="mt-2.5 truncate text-[13px] text-mist sm:text-[13.5px]">
              {profile.email}
            </p>
            <p className="mt-2.5 text-[12.5px] font-semibold text-frost sm:text-[13px]">
              {statsLabel}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setEditing(true)}
          className="inline-flex w-fit shrink-0 items-center gap-2 rounded-xl border border-white/10 bg-coal px-4 py-2.5 text-[13px] font-semibold text-white transition hover:border-white/25 hover:bg-ash focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
          Edit profile
        </button>
      </div>

      <EditProfileDialog
        open={editing}
        profile={profile}
        onClose={() => setEditing(false)}
        onSaved={onSaved}
      />
    </section>
  );
}
