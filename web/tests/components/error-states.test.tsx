import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";

import {
  ApiErrorState,
  OfflineState,
  PermissionState,
  RateLimitState,
  TimeoutState,
  UnexpectedErrorState,
} from "@/components/ui/error-states";
import { ApiError } from "@/lib/api/errors";

describe("OfflineState", () => {
  it("renders the offline message", () => {
    render(<OfflineState />);
    expect(screen.getByText("You're offline")).toBeInTheDocument();
  });
});

describe("PermissionState", () => {
  it("renders the permission message", () => {
    render(<PermissionState />);
    expect(screen.getByText("Access denied")).toBeInTheDocument();
  });
});

describe("RateLimitState", () => {
  it("renders the rate limit message", () => {
    render(<RateLimitState />);
    expect(screen.getByText("Slow down")).toBeInTheDocument();
  });
});

describe("TimeoutState", () => {
  it("renders the timeout message", () => {
    render(<TimeoutState />);
    expect(screen.getByText("Request timed out")).toBeInTheDocument();
  });
});

describe("UnexpectedErrorState", () => {
  it("renders the generic message", () => {
    render(<UnexpectedErrorState code="internal_error" message="Boom" />);
    expect(screen.getByText("Boom")).toBeInTheDocument();
  });
});

describe("ApiErrorState", () => {
  it("returns null when no error is provided", () => {
    const { container } = render(<ApiErrorState error={null} />);
    expect(container.firstChild).toBeNull();
  });

  it("maps a permission error to PermissionState", () => {
    const error = new ApiError({
      code: "missing_token",
      category: "AUTH",
      message: "No token",
      status: 401,
    });
    render(<ApiErrorState error={error} />);
    expect(screen.getByText("Access denied")).toBeInTheDocument();
  });
});
