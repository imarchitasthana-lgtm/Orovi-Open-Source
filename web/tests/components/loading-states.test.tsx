import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";

import { PageLoading, SectionLoading, SkeletonCard, SkeletonList } from "@/components/ui/loading-states";

describe("PageLoading", () => {
  it("renders a status region", () => {
    render(<PageLoading label="Loading page" />);
    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(screen.getByText("Loading page")).toBeInTheDocument();
  });
});

describe("SectionLoading", () => {
  it("renders a status region", () => {
    render(<SectionLoading label="Loading section" />);
    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(screen.getByText("Loading section")).toBeInTheDocument();
  });
});

describe("SkeletonCard", () => {
  it("renders the skeleton rows", () => {
    const { container } = render(<SkeletonCard rows={2} />);
    expect(container.querySelectorAll("[class*='skeleton-pulse']").length).toBeGreaterThanOrEqual(2);
  });
});

describe("SkeletonList", () => {
  it("renders the list rows", () => {
    const { container } = render(<SkeletonList rows={3} />);
    expect(container.querySelectorAll("[class*='skeleton-pulse']").length).toBeGreaterThanOrEqual(3);
  });
});
