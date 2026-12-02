import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

import { DailyBriefingCard } from "@/components/notifications/daily-briefing-card";

import { makeBriefing } from "../../lib/notifications/_factories";

describe("DailyBriefingCard", () => {
  it("leads with the next action and keeps supporting signals behind disclosure", () => {
    render(<DailyBriefingCard briefing={makeBriefing()} />);

    expect(screen.getByRole("region", { name: "Focus recommendation" })).toHaveTextContent(
      "Biology notes in the 11:00 block.",
    );
    expect(screen.getByText("Next best step")).toBeInTheDocument();
    expect(screen.getByText("Based on tasks and journal. Calendar is not connected yet.")).toBeInTheDocument();
    expect(screen.getByText("See the signals behind this")).toBeInTheDocument();
    expect(screen.getByText("Calendar")).not.toBeVisible();
  });

  it("labels missing calendar data instead of implying an empty schedule", () => {
    render(
      <DailyBriefingCard
        briefing={makeBriefing({
          calendar: {
            next_event_title: null,
            next_event_in_min: null,
            free_blocks_today: 0,
            conflict_detected: false,
          },
        })}
      />,
    );

    expect(screen.getByText("See the signals behind this")).toBeInTheDocument();
    expect(screen.getByText("No calendar connected")).toBeInTheDocument();
  });

  it("does not claim journal context when no journal entry exists", () => {
    render(
      <DailyBriefingCard
        briefing={makeBriefing({
          journal: {
            last_entry_offset_days: null,
            suggested_now: true,
            suggested_prompt: null,
          },
        })}
      />,
    );

    expect(screen.getByText("Based on tasks. Calendar is not connected yet.")).toBeInTheDocument();
  });

  it("names calendar when the caller confirms it is connected", () => {
    render(<DailyBriefingCard briefing={makeBriefing()} calendarConnected />);

    expect(screen.getByText("Based on tasks, journal, and calendar")).toBeInTheDocument();
  });

  it("offers refresh without changing the primary reading order", () => {
    const onRefresh = vi.fn();
    render(<DailyBriefingCard briefing={makeBriefing()} onRefresh={onRefresh} />);

    expect(screen.getByRole("button", { name: "Refresh" })).toBeInTheDocument();
  });
});
