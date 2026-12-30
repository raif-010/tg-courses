"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { useSiteSettings } from "@/components/settings-provider";
import {
  DEFAULT_PREFERENCES,
  applyPreferences,
  normalizePreferences,
  type UserPreferences,
} from "@/lib/preferences";

type PreferencesContextValue = {
  prefs: UserPreferences;
  ready: boolean;
  saveError: boolean;
  updatePreferences: (patch: Partial<UserPreferences>) => Promise<void>;
};

const PreferencesContext = createContext<PreferencesContextValue>({
  prefs: DEFAULT_PREFERENCES,
  ready: false,
  saveError: false,
  updatePreferences: async () => {},
});

export function usePreferences() {
  return useContext(PreferencesContext);
}

export default function PreferencesProvider({
  children,
}: {
  children: ReactNode;
}) {
  const { settings } = useSiteSettings();
  const siteAccent = settings.brand.accent;
  const [prefs, setPrefs] = useState<UserPreferences>(DEFAULT_PREFERENCES);
  const [ready, setReady] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const prefsRef = useRef(prefs);
  prefsRef.current = prefs;

  useEffect(() => {
    let cancelled = false;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        if (!cancelled) {
          setPrefs(DEFAULT_PREFERENCES);
          setReady(true);
        }
        return;
      }
      try {
        const snap = await getDoc(doc(db, "users", user.uid));
        if (cancelled) return;
        const stored = snap.exists() ? snap.data().prefs : undefined;
        setPrefs(normalizePreferences(stored));
      } catch (err) {
        console.error("Failed to load preferences:", err);
        if (!cancelled) setPrefs(DEFAULT_PREFERENCES);
      } finally {
        if (!cancelled) setReady(true);
      }
    });
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    applyPreferences(prefs, siteAccent);
  }, [prefs, siteAccent]);

  const updatePreferences = useCallback(
    async (patch: Partial<UserPreferences>) => {
      const previous = prefsRef.current;
      const next = normalizePreferences({ ...previous, ...patch });
      prefsRef.current = next;
      setPrefs(next);
      setSaveError(false);

      const user = auth.currentUser;
      if (!user) return;
      try {
        await setDoc(
          doc(db, "users", user.uid),
          { prefs: next },
          { merge: true }
        );
      } catch (err) {
        console.error("Failed to save preferences:", err);
        if (prefsRef.current !== next) return;
        prefsRef.current = previous;
        setPrefs(previous);
        setSaveError(true);
      }
    },
    []
  );

  const value = useMemo(
    () => ({ prefs, ready, saveError, updatePreferences }),
    [prefs, ready, saveError, updatePreferences]
  );

  return (
    <PreferencesContext.Provider value={value}>
      {children}
    </PreferencesContext.Provider>
  );
}
