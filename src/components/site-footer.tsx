import Link from "next/link";

const FOOTER_LINKS = [
  { label: "Help", href: "mailto:support@tgcourses.com" },
  { label: "Contact", href: "mailto:support@tgcourses.com" },
  { label: "Terms", href: "/legal#terms" },
  { label: "Privacy", href: "/legal#privacy" },
  { label: "Cookies", href: "/legal#cookies" },
  { label: "DMCA & Copyright", href: "/legal#dmca" },
];

export default function SiteFooter() {
  return (
    <footer className="mt-14 border-t border-white/10">
      <div className="mx-auto w-full max-w-[1340px] px-5 py-9 sm:px-10">
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
          {FOOTER_LINKS.map((link) => (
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
          TG Courses hosts and owns none of the videos or notes. They all come
          from external providers. We only put them in order. If something here
          is yours, we take it down when you ask.
        </p>

        <p className="mt-4 text-[12px] text-mist">© 2026 TG Courses</p>
      </div>
    </footer>
  );
}
