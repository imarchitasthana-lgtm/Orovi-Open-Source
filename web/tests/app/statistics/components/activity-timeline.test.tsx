import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ActivityTimeline } from "@/app/(app)/statistics/components/activity-timeline";
import type { TimelineItem } from "@/lib/api/statistics";

const items: TimelineItem[] = [
  {
    id: "t1",
    timestamp: "2026-07-28T10:00:00Z",
    domain: "tasks",
    title: "Task completed",
    description: "Reviewed designs",
  },
  {
    id: "j1",
    timestamp: "2026-07-27T08:00:00Z",
    domain: "journal",
    title: "Journal entry",
    description: "2026-07-27",
  },
];

describe("ActivityTimeline", () => {
  it("renders timeline items", () => {
    render(<ActivityTimeline items={items} />);

    expect(screen.getByText("Task completed")).toBeInTheDocument();
    expect(screen.getByText("Journal entry")).toBeInTheDocument();
  });

  it("renders an empty message when there are no items", () => {
    render(<ActivityTimeline items={[]} />);

    expect(screen.getByText(/No activity yet/i)).toBeInTheDocument();
  });
});
