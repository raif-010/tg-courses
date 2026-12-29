"use client";

import { useState, type FormEvent } from "react";
import { Send } from "lucide-react";

const supportEmail = "support@tgcourses.com";

const topics = [
  "Course access & approval",
  "Payment or billing",
  "Technical issue",
  "Something else",
];

export default function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState(topics[0]);
  const [message, setMessage] = useState("");
  const [opened, setOpened] = useState(false);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const subject = `[TG Courses] ${topic} — ${name.trim()}`;
    const body = [
      `Name: ${name.trim()}`,
      `Email: ${email.trim()}`,
      `Topic: ${topic}`,
      "",
      message.trim(),
    ].join("\n");

    window.location.href = `mailto:${supportEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setOpened(true);
  };

  return (
    <div className="glass-panel p-6 sm:p-8">
      <h2 className="font-display text-xl font-semibold tracking-tight text-foreground">
        Send a message
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        Fill in the form and we&apos;ll open your email app with everything
        ready to send to {supportEmail}.
      </p>

      <form className="mt-6 flex flex-col gap-4" onSubmit={handleSubmit}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="contact-name" className="field-label">
              Full name
            </label>
            <input
              id="contact-name"
              name="name"
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Your name"
              autoComplete="name"
              required
              className="glass-input"
            />
          </div>
          <div>
            <label htmlFor="contact-email" className="field-label">
              Email address
            </label>
            <input
              id="contact-email"
              name="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              required
              className="glass-input"
            />
          </div>
        </div>

        <div>
          <label htmlFor="contact-topic" className="field-label">
            Topic
          </label>
          <select
            id="contact-topic"
            name="topic"
            value={topic}
            onChange={(event) => setTopic(event.target.value)}
            className="glass-input"
          >
            {topics.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="contact-message" className="field-label">
            Message
          </label>
          <textarea
            id="contact-message"
            name="message"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            rows={5}
            required
            placeholder="Tell us what you need help with — include the course name if it is about a specific course."
            className="glass-input resize-y"
          />
        </div>

        <button type="submit" className="glass-btn-primary w-full py-3.5">
          <Send className="h-4 w-4" aria-hidden="true" />
          Open email draft
        </button>

        <p className="text-xs leading-relaxed text-muted">
          Prefer to write directly? Email{" "}
          <a
            href={`mailto:${supportEmail}`}
            className="font-semibold text-primary hover:underline"
          >
            {supportEmail}
          </a>
          .
        </p>

        {opened && (
          <p
            role="status"
            className="rounded-2xl border border-accent/40 bg-accent/10 px-4 py-3 text-sm leading-relaxed text-foreground"
          >
            Your email app should open with the message ready to send. If
            nothing happened, email us directly at {supportEmail}.
          </p>
        )}
      </form>
    </div>
  );
}
