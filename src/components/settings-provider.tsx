"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  DEFAULT_SITE_SETTINGS,
  subscribeSiteSettings,
  type SiteSettings,
} from "@/lib/site-settings";

type SiteSettingsContextValue = {
  settings: SiteSettings;
  ready: boolean;
};

const SiteSettingsContext = createContext<SiteSettingsContextValue>({
  settings: DEFAULT_SITE_SETTINGS,
  ready: false,
});

export function useSiteSettings() {
  return useContext(SiteSettingsContext);
}

export default function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<SiteSettings>(
    DEFAULT_SITE_SETTINGS
  );
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const unsubscribe = subscribeSiteSettings((next) => {
      setSettings(next);
      setReady(true);
    });
    return () => unsubscribe();
  }, []);

  const value = useMemo(() => ({ settings, ready }), [settings, ready]);

  return (
    <SiteSettingsContext.Provider value={value}>
      {children}
    </SiteSettingsContext.Provider>
  );
}
