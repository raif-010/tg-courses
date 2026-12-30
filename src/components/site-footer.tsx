"use client";

import Link from "next/link";
import { useSiteSettings } from "@/components/settings-provider";

export default function SiteFooter() {
  const { settings } = useSiteSettings();
  const contactEmail = settings.footer.contactEmail;
  const brandName = settings.brand.name;

  const links = [
    { label: "Help", href: `mailto:${contactEmail}` },
    { label: "Contact", href: `mailto:${contactEmail}` },
    { label: "Terms", href: "/legal#terms" },
    { label: "Privacy", href: "/legal#privacy" },
    { label: "Cookies", href: "/legal#cookies" },
    { label: "DMCA & Copyright", href: "/legal#dmca" },
  ];

  const copyright =
    settings.footer.copyright.trim() || `© ${new Date().getFullYear()} ${brandName}`;

  return (
    <footer className="mt-14 border-t border-white/10">
      <div className="mx-auto w-full max-w-[1340px] px-5 py-9 sm:px-10">
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
          {links.map((link) => (
            <Link
              key={link.label}
              href={link.href}
              className="text-[12px] font-medium text-white/85 transition hover:text-white"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <p className="mt-5 max-w-[600px] text-[12px] leading-5 text-mist">
          {settings.footer.disclaimer}
        </p>

        <p className="mt-4 text-[12px] text-mist">{copyright}</p>
      </div>
    </footer>
  );
}
