import type { Metadata } from "next";
import SiteFooter from "@/components/site-footer";
import SiteHeader from "@/components/site-header";
import InstitutesList from "./institutes-list";

export const metadata: Metadata = {
  title: "Institutes — TG Courses",
  description: "Browse every institute and creator on TG Courses.",
};

export default function InstitutesPage() {
  return (
    <main className="flex min-h-screen flex-col bg-night text-white">
      <SiteHeader />
      <InstitutesList />
      <SiteFooter />
    </main>
  );
}
