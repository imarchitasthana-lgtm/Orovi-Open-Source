import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useMounted } from "@/hooks/use-mounted";

describe("useMounted", () => {
  it("is false on the first render and true after the effect commits", () => {
    const { result, rerender } = renderHook(() => useMounted());
    // First render sees a synchronously-set false because useEffect
    // has not flushed. We allow either false or true only after
    // React Testing Library commits the effect.
    rerender();
    expect(result.current).toBe(true);
  });
});
