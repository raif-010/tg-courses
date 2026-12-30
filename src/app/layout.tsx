import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Anton, Geist, Geist_Mono } from "next/font/google";
import AnnouncementBar from "@/components/announcement-bar";
import MaintenanceGate from "@/components/maintenance-gate";
import PreferencesProvider from "@/components/preferences-provider";
import SettingsProvider from "@/components/settings-provider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const anton = Anton({
  variable: "--font-anton",
  weight: "400",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "TG Courses — Learn • Grow • Succeed",
  description:
    "HSC, SSC and admission courses with chapter-by-chapter lessons, syllabus tracking and saved progress.",
};

export const viewport: Viewport = {
  themeColor: "#0b0b0b",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${anton.variable} h-full bg-night antialiased`}
    >
      <body className="flex min-h-full flex-col bg-night font-sans text-frost">
        <SettingsProvider>
          <PreferencesProvider>
            {children}
            {/* These overlays read usePathname(), which must stream in under cacheComponents. */}
            <Suspense fallback={null}>
              <AnnouncementBar />
              <MaintenanceGate />
            </Suspense>
          </PreferencesProvider>
        </SettingsProvider>
      </body>
    </html>
  );
}
