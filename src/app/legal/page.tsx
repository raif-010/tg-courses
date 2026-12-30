import type { Metadata } from "next";
import SiteFooter from "@/components/site-footer";
import SiteHeader from "@/components/site-header";

export const metadata: Metadata = {
  title: "Legal — TG Courses",
  description:
    "Terms of use, privacy, cookies and copyright information for TG Courses.",
};

const SECTIONS = [
  {
    id: "terms",
    title: "Terms of use",
    paragraphs: [
      "TG Courses lists and orders courses, chapters and lessons that are hosted by external providers. We do not claim ownership of any video, note or other study material shown on the site.",
      "By using the site you agree to use it for personal study only, and not to redistribute, resell or re-upload any course material you find here.",
      "Access to paid or approval-based courses is granted per account. Sharing an account or access link may result in the account being removed.",
    ],
  },
  {
    id: "privacy",
    title: "Privacy",
    paragraphs: [
      "We store the email address and name attached to your sign-in account so you can log in and keep your course progress.",
      "Watch progress is saved to your account so you can resume lessons on any device. We do not sell personal data.",
      "If you want your account and saved progress removed, email us from the address linked to your account.",
    ],
  },
  {
    id: "cookies",
    title: "Cookies",
    paragraphs: [
      "TG Courses uses browser storage that is strictly necessary to keep you signed in and to remember your session.",
      "We do not run advertising trackers or third-party analytics profiles on this site.",
    ],
  },
  {
    id: "dmca",
    title: "DMCA & copyright",
    paragraphs: [
      "TG Courses hosts and owns none of the videos or notes. They all come from external providers, and we only put them in order.",
      "If something here is yours and you want it removed, email us the link to the page along with a short description of the material. We take it down when you ask.",
    ],
  },
];

export default function LegalPage() {
  return (
    <main className="flex min-h-screen flex-col bg-night text-white">
      <SiteHeader />

      <div className="mx-auto w-full max-w-[1340px] px-5 pb-4 pt-6 sm:px-10 sm:pt-8">
        <h1 className="text-[28px] font-bold leading-tight tracking-tight text-white">
          Legal
        </h1>
        <p className="mt-1.5 text-[13px] text-mist">
          Terms, privacy, cookies and copyright for TG Courses.
        </p>

        <div className="mt-8 max-w-[720px] space-y-9">
          {SECTIONS.map((section) => (
            <section
              key={section.id}
              id={section.id}
              aria-labelledby={`${section.id}-heading`}
              className="scroll-mt-24"
            >
              <h2
                id={`${section.id}-heading`}
                className="text-[16px] font-bold tracking-tight text-white"
              >
                {section.title}
              </h2>
              <div className="mt-3 space-y-3">
                {section.paragraphs.map((paragraph) => (
                  <p
                    key={paragraph}
                    className="text-[13px] leading-6 text-mist"
                  >
                    {paragraph}
                  </p>
                ))}
              </div>
            </section>
          ))}

          <p className="text-[13px] leading-6 text-mist">
            Questions about any of this? Email{" "}
            <a
              href="mailto:support@tgcourses.com"
              className="font-medium text-white underline decoration-white/30 underline-offset-4 transition hover:decoration-white"
            >
              support@tgcourses.com
            </a>
            .
          </p>
        </div>
      </div>

      <SiteFooter />
    </main>
  );
}
