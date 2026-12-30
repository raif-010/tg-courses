"use client";

import { useState } from "react";

type UserAvatarProps = {
  photoURL?: string | null;
  name?: string | null;
  email?: string | null;
  className?: string;
};

export default function UserAvatar({
  photoURL,
  name,
  email,
  className = "",
}: UserAvatarProps) {
  const [failed, setFailed] = useState(false);

  const initial = (name?.trim() || email?.trim() || "?").charAt(0).toUpperCase();
  const showImage = Boolean(photoURL) && !failed;

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-amber-300 to-orange-600 font-bold text-black ${className}`}
    >
      {showImage ? (
        <img
          src={photoURL!}
          alt=""
          onError={() => setFailed(true)}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
        />
      ) : (
        <span aria-hidden="true">{initial}</span>
      )}
    </span>
  );
}
