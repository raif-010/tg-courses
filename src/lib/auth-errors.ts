type FirebaseLikeError = { code?: unknown; message?: unknown };

function getErrorCode(err: unknown): string {
  if (err && typeof err === "object" && "code" in err) {
    const code = (err as FirebaseLikeError).code;
    if (typeof code === "string") return code;
  }
  return "";
}

export function isAuthErrorCode(err: unknown, ...codes: string[]) {
  return codes.includes(getErrorCode(err));
}

export function describeAuthError(err: unknown, fallback: string): string {
  const code = getErrorCode(err);
  const host =
    typeof window !== "undefined" ? window.location.host : "this site";

  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Incorrect email or password. Check both and try again.";
    case "auth/invalid-email":
      return "That email address doesn't look right. Check it and try again.";
    case "auth/missing-password":
      return "Enter your password to continue.";
    case "auth/weak-password":
      return "Choose a password with at least 6 characters.";
    case "auth/email-already-in-use":
      return "An account with that email already exists. Log in instead.";
    case "auth/user-disabled":
      return "This account has been disabled. Contact support if you need help.";
    case "auth/too-many-requests":
      return "Too many attempts. Wait a minute and try again.";
    case "auth/network-request-failed":
      return "Couldn't reach the sign-in service. Check your connection and try again.";
    case "auth/popup-blocked":
      return "Your browser blocked the Google sign-in popup. Allow popups for this site and try again.";
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "Google sign-in was cancelled.";
    case "auth/operation-not-allowed":
      return "This sign-in method isn't enabled for TG Courses yet.";
    case "auth/operation-not-supported-in-this-environment":
      return `Google sign-in isn't available in this window. Open ${host} in a new tab, or log in with email and password.`;
    case "auth/unauthorized-domain":
      return `Google sign-in isn't enabled for ${host} yet. Add it under Firebase Console → Authentication → Settings → Authorized domains, or log in with email and password.`;
    case "auth/internal-error":
      return "Sign-in failed because of a server error. Try again in a moment.";
    default: {
      const message =
        err && typeof err === "object" && "message" in err
          ? (err as FirebaseLikeError).message
          : "";
      return typeof message === "string" && message ? message : fallback;
    }
  }
}
