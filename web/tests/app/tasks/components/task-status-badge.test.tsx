import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";

import { TaskStatusBadge } from "@/app/(app)/tasks/components/task-status-badge";

describe("TaskStatusBadge", () => {
  it.each([
    ["pending", "Pending"],
    ["in_progress", "In progress"],
    ["completed", "Completed"],
    ["archived", "Archived"],
  ] as const)("renders label for status %s", (status, expected) => {
    render(<TaskStatusBadge status={status} />);
    expect(screen.getByText(expected)).toBeInTheDocument();
  });
});
