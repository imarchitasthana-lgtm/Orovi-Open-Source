import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";

import { TaskPriorityBadge } from "@/app/(app)/tasks/components/task-priority-badge";

describe("TaskPriorityBadge", () => {
  it.each([
    ["low", "Low"],
    ["medium", "Medium"],
    ["high", "High"],
  ] as const)("renders label for priority %s", (priority, expected) => {
    render(<TaskPriorityBadge priority={priority} />);
    expect(screen.getByText(expected)).toBeInTheDocument();
  });
});
