import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Skeleton, SkeletonText } from "@/components/ui";
import { CardSkeleton } from "@/components/ui/skeleton-card";

describe("Skeleton family", () => {
  it("sets aria-busy=true on the base Skeleton", () => {
    render(<Skeleton className="h-4 w-32" data-testid="skeleton" />);
    const node = screen.getByTestId("skeleton");
    expect(node).toHaveAttribute("aria-busy", "true");
  });

  it("SkeletonText renders N skeleton lines", () => {
    render(<SkeletonText lines={4} />);
    // The wrapper acts as the single status region for the block of
    // placeholder lines. We assert the lines are rendered visually.
    const wrapper = screen.getByRole("status");
    expect(wrapper).toHaveAttribute("aria-busy", "true");
    expect(wrapper.querySelectorAll(".skeleton-pulse").length).toBe(4);
  });

  it("CardSkeleton renders inside a Card and stays aria-hidden", () => {
    const { container } = render(<CardSkeleton />);
    // The card itself is hidden from assistive technology so screen
    // readers do not announce each pulsing bar.
    const card = container.querySelector('[aria-hidden="true"]');
    expect(card).not.toBeNull();
    expect(container.querySelectorAll(".skeleton-pulse").length).toBeGreaterThan(0);
  });
});
