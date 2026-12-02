import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Pagination } from "@/components/ui/pagination";

describe("Pagination", () => {
  it("calls onPageChange when a page is clicked", async () => {
    const handleChange = vi.fn();
    render(<Pagination page={1} totalPages={5} onPageChange={handleChange} />);

    await userEvent.click(screen.getByLabelText("Page 3"));
    expect(handleChange).toHaveBeenCalledWith(3);
  });

  it("renders nothing for single page", () => {
    const { container } = render(
      <Pagination page={1} totalPages={1} onPageChange={() => {}} />,
    );
    expect(container.firstChild).toBeNull();
  });

  it("truncates large page counts", () => {
    render(<Pagination page={5} totalPages={20} onPageChange={() => {}} />);
    expect(screen.getByLabelText("Page 1")).toBeInTheDocument();
    expect(screen.queryByLabelText("Page 10")).not.toBeInTheDocument();
  });

  it("renders all pages when count is small", () => {
    render(<Pagination page={1} totalPages={5} onPageChange={() => {}} />);
    for (let i = 1; i <= 5; i++) {
      expect(screen.getByLabelText(`Page ${i}`)).toBeInTheDocument();
    }
  });

  it("disables previous on first page and next on last page", () => {
    const { rerender } = render(
      <Pagination page={1} totalPages={5} onPageChange={() => {}} />,
    );
    expect(screen.getByLabelText("Previous page")).toBeDisabled();
    expect(screen.getByLabelText("Next page")).not.toBeDisabled();

    rerender(<Pagination page={5} totalPages={5} onPageChange={() => {}} />);
    expect(screen.getByLabelText("Previous page")).not.toBeDisabled();
    expect(screen.getByLabelText("Next page")).toBeDisabled();
  });
});
