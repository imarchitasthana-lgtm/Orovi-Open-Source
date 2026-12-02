import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useMockPreferenceSave } from "@/app/(app)/settings/hooks/use-mock-preference-save";

vi.mock("@/components/ui/toast-helpers", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
    info: vi.fn(),
  },
}));

describe("useMockPreferenceSave", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.runOnlyPendingTimers();
    vi.useRealTimers();
  });

  it("returns the initial value", () => {
    const { result } = renderHook(() =>
      useMockPreferenceSave({ initialValue: "a", label: "Test" }),
    );

    expect(result.current.value).toBe("a");
    expect(result.current.status).toBe("idle");
  });

  it("updates value and transitions to saved", () => {
    const { result } = renderHook(() =>
      useMockPreferenceSave({ initialValue: "a", label: "Test", delay: 300, failureRate: 0 }),
    );

    act(() => {
      result.current.setValue("b");
    });

    expect(result.current.value).toBe("b");
    expect(result.current.status).toBe("saving");

    act(() => {
      vi.advanceTimersByTime(300);
    });

    expect(result.current.status).toBe("saved");
  });

  it("rolls back value on a mocked failure", () => {
    const { result } = renderHook(() =>
      useMockPreferenceSave({
        initialValue: "a",
        label: "Test",
        delay: 300,
        failureRate: 1,
      }),
    );

    act(() => {
      result.current.setValue("b");
    });

    act(() => {
      vi.advanceTimersByTime(300);
    });

    expect(result.current.status).toBe("error");
    expect(result.current.value).toBe("a");
  });
});
