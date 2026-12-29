import { FastForward, Rewind } from "lucide-react";

type PlayerSeekFeedbackProps = {
  direction: "back" | "forward";
  seconds: number;
};

export default function PlayerSeekFeedback({
  direction,
  seconds,
}: PlayerSeekFeedbackProps) {
  const Icon = direction === "back" ? Rewind : FastForward;

  return (
    <div
      className="tg-seek-feedback"
      data-direction={direction}
      role="status"
      aria-live="polite"
    >
      <span className="tg-seek-badge" aria-hidden="true">
        <Icon className="h-5 w-5" aria-hidden="true" />
        <span className="tg-seek-seconds">{seconds} seconds</span>
      </span>
      <span className="sr-only">
        {direction === "back"
          ? `Skipped back ${seconds} seconds`
          : `Skipped forward ${seconds} seconds`}
      </span>
    </div>
  );
}
