import type { Metadata } from "next";
import Link from "next/link";
import {
  BookOpen,
  ChevronDown,
  Gift,
  Mail,
  ShieldCheck,
} from "lucide-react";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import PageIntro from "@/components/site/PageIntro";
import ContactForm from "@/components/contact/ContactForm";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Get in touch with the TG Courses team for help with courses, access requests, payments or technical issues.",
};

const supportEmail = "support@tgcourses.com";

const quickLinks = [
  {
    href: "/dashboard",
    label: "Track an access request",
    hint: "See approvals and continue learning",
    icon: ShieldCheck,
  },
  {
    href: "/courses",
    label: "Browse every course",
    hint: "HSC, SSC and admission programs",
    icon: BookOpen,
  },
  {
    href: "/free",
    label: "Start a free course",
    hint: "No payment or approval needed",
    icon: Gift,
  },
];

const faqs = [
  {
    question: "How do I get access to a course?",
    answer:
      "Courses marked \"Approval required\" need a quick review. Open the course, choose Request access, then track the status from your student dashboard.",
  },
  {
    question: "Are free courses really free?",
    answer:
      "Yes. Courses marked Free open straight away — no payment and no approval needed. Every free course lives on the Free courses page.",
  },
  {
    question: "Does my progress sync across devices?",
    answer:
      "Once you are signed in, your watch progress is saved to your account and follows you on every device.",
  },
  {
    question: "I paid for a course but it is still locked. What now?",
    answer:
      "After a payment is confirmed, our team activates your access. If the course still shows as locked, email us with your payment reference and we will sort it out.",
  },
];

export default function ContactPage() {
  return (
    <>
      <SiteHeader />

      <main className="flex-1 pb-4">
        <PageIntro
          eyebrow="Contact"
          title="We are here to help"
          description="Questions about a course, an access request or a payment? Send the team a message and we will get back to you."
          icon={Mail}
        />

        <section className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
          <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
            <div className="flex flex-col gap-4">
              <a
                href={`mailto:${supportEmail}`}
                className="glass-card block p-6"
              >
                <span
                  className="glass-icon-btn h-11 w-11 text-primary"
                  aria-hidden="true"
                >
                  <Mail className="h-5 w-5" />
                </span>
                <h2 className="mt-4 font-display text-lg font-semibold text-foreground">
                  Email support
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">
                  The fastest way to reach us. Include the course name and the
                  email you signed up with so we can help quicker.
                </p>
                <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-primary">
                  {supportEmail}
                </span>
              </a>

              <div className="glass-panel p-6">
                <h2 className="font-display text-lg font-semibold text-foreground">
                  Quick help
                </h2>
                <ul className="mt-4 flex flex-col gap-2.5">
                  {quickLinks.map((item) => {
                    const Icon = item.icon;
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          className="flex items-center gap-3 rounded-2xl border border-foreground/10 bg-foreground/[0.03] px-4 py-3 text-sm text-muted transition-colors hover:border-primary/40 hover:text-foreground"
                        >
                          <Icon
                            className="h-4 w-4 shrink-0 text-primary"
                            aria-hidden="true"
                          />
                          <span className="min-w-0">
                            <span className="block font-medium text-foreground">
                              {item.label}
                            </span>
                            <span className="mt-0.5 block text-xs text-muted">
                              {item.hint}
                            </span>
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div className="glass-panel p-6">
                <h2 className="font-display text-lg font-semibold text-foreground">
                  Frequently asked
                </h2>
                <div className="mt-4 flex flex-col gap-2.5">
                  {faqs.map((item) => (
                    <details
                      key={item.question}
                      className="group rounded-2xl border border-foreground/10 bg-foreground/[0.03] px-4 py-3"
                    >
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-medium text-foreground [&::-webkit-details-marker]:hidden">
                        {item.question}
                        <ChevronDown
                          className="h-4 w-4 shrink-0 text-muted transition-transform group-open:rotate-180"
                          aria-hidden="true"
                        />
                      </summary>
                      <p className="mt-2 text-sm leading-relaxed text-muted">
                        {item.answer}
                      </p>
                    </details>
                  ))}
                </div>
              </div>
            </div>

            <ContactForm />
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
