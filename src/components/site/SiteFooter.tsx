import Link from "next/link";
import { Mail } from "lucide-react";
import Brand from "@/components/ui/Brand";
import CopyrightYear from "@/components/ui/CopyrightYear";

const exploreLinks = [
  { label: "Home", href: "/" },
  { label: "All courses", href: "/courses" },
  { label: "Free courses", href: "/free" },
  { label: "Contact", href: "/contact" },
  { label: "Student dashboard", href: "/dashboard" },
  { label: "Log in", href: "/login" },
];

export default function SiteFooter() {
  return (
    <footer className="mt-auto px-4 pb-6 pt-14 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="glass-panel grid gap-8 p-6 sm:p-8 md:grid-cols-[1.4fr_1fr_1fr]">
          <div className="space-y-4">
            <Brand />
            <p className="max-w-sm text-sm leading-relaxed text-muted text-pretty">
              A focused learning space for HSC, SSC and admission students —
              expert creators, structured video lessons and progress that
              follows you across devices.
            </p>
            <p className="font-display text-xs font-semibold uppercase tracking-[0.24em] text-primary">
              Learn • Grow • Succeed
            </p>
          </div>

          <nav aria-label="Explore">
            <h2 className="font-display text-sm font-semibold text-foreground">
              Explore
            </h2>
            <ul className="mt-4 space-y-3 text-sm text-muted">
              {exploreLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="transition-colors hover:text-foreground"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <h2 className="font-display text-sm font-semibold text-foreground">
              Contact
            </h2>
            <ul className="mt-4 space-y-3 text-sm text-muted">
              <li>
                <a
                  href="mailto:support@tgcourses.com"
                  className="inline-flex items-center gap-2 transition-colors hover:text-foreground"
                >
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  support@tgcourses.com
                </a>
              </li>
              <li className="leading-relaxed">
                Need help with a course or an access request? Email us and our
                team will get back to you.
              </li>
              <li>
                <Link
                  href="/contact"
                  className="font-medium text-primary transition-colors hover:text-foreground"
                >
                  Visit the contact page
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-5 flex flex-col items-center justify-between gap-2 px-1 text-xs text-muted sm:flex-row">
          <p>
            © <CopyrightYear /> TG Courses. All rights reserved.
          </p>
          <p className="inline-flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
            Built for serious learners
          </p>
        </div>
      </div>
    </footer>
  );
}
