import type { Metadata, Viewport } from "next";
import { Anton, Geist, Geist_Mono } from "next/font/google";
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
  themeColor: "#020a08",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${anton.variable} h-full bg-[#020a08] antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
