import { act, cleanup, renderHook, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { clearToken, writePrincipal } from "@/lib/auth/session";
import { useRecentSearches } from "@/hooks/use-search";
import { usePinnedResults, useSearchHistory, useRecentCommands } from "@/hooks/use-search-collections";
import { RequireAuth } from "@/components/auth/require-auth";

const auth = vi.hoisted(() => ({ principal: null as { profile_id: string } | null }));
vi.mock("@/components/providers/auth-provider", () => ({
  useAuth: () => ({ principal: auth.principal, ready: true }),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

function account(id: string | null) {
  auth.principal = id ? { profile_id: id } : null;
  clearToken();
  if (id) writePrincipal({ kind: "device", profile_id: id, household_id: null,
    device_id: id, device_name: "browser", device_platform: "web" });
}

const hit = { id: "private-journal", title: "Private journal title", preview: "Private journal text",
  category: "journal", href: "/journal/private" };
const command = { id: "private-command", label: "Private command", href: "/journal" };

function collections() {
  return { recent: useRecentSearches(), pinned: usePinnedResults(),
    history: useSearchHistory(), commands: useRecentCommands() };
}

beforeEach(() => { localStorage.clear(); account("account-a"); });
afterEach(() => { cleanup(); localStorage.clear(); account(null); });

describe("search account boundaries", () => {
  it("hides A's results immediately on B login and preserves each owner's persistence", () => {
    const { result, rerender, unmount } = renderHook(collections);
    act(() => {
      result.current.recent.addRecentSearch(hit);
      result.current.pinned.pin(hit);
      result.current.history.addToHistory(hit);
      result.current.commands.addCommand(command);
    });
    expect(result.current.recent.recent).toEqual([hit]);
    account("account-b");
    rerender();
    expect(result.current.recent.recent).toEqual([]);
    expect(result.current.pinned.pinned).toEqual([]);
    expect(result.current.history.history).toEqual([]);
    expect(result.current.commands.commands).toEqual([]);
    unmount();
    account("account-a");
    const restored = renderHook(collections);
    expect(restored.result.current.recent.recent).toEqual([hit]);
    expect(restored.result.current.pinned.pinned).toEqual([hit]);
    expect(restored.result.current.history.history).toEqual([hit]);
    expect(restored.result.current.commands.commands).toEqual([command]);
  });

  it("discards legacy results whose owner cannot be established", () => {
    const keys = ["orovi:search:recent", "orovi:search:pinned", "orovi:search:history", "orovi:search:commands"];
    for (const key of keys) localStorage.setItem(key, JSON.stringify([hit]));
    const { result } = renderHook(collections);
    expect(result.current.recent.recent).toEqual([]);
    expect(result.current.pinned.pinned).toEqual([]);
    expect(result.current.history.history).toEqual([]);
    expect(result.current.commands.commands).toEqual([]);
    for (const key of keys) expect(localStorage.getItem(key)).toBeNull();
  });

  it("rejects a late callback captured under the previous identity", () => {
    const { result, rerender } = renderHook(collections);
    const lateAdd = result.current.recent.addRecentSearch;
    account("account-b");
    rerender();
    act(() => lateAdd(hit));
    expect(result.current.recent.recent).toEqual([]);
    expect(localStorage.getItem("orovi:search:recent:account-b")).toBeNull();
    expect(localStorage.getItem("orovi:search:recent:account-a")).toBeNull();
  });

  it("remounts protected in-memory state when identity changes without an intervening null render", () => {
    function PrivateState() {
      const [text, setText] = useState("");
      return <button onClick={() => setText("A private state")}>{text || "Empty"}</button>;
    }
    const tree = () => <RequireAuth><PrivateState /></RequireAuth>;
    const { rerender } = render(tree());
    act(() => screen.getByRole("button").click());
    expect(screen.getByText("A private state")).toBeInTheDocument();
    account("account-b");
    rerender(tree());
    expect(screen.queryByText("A private state")).not.toBeInTheDocument();
    expect(screen.getByText("Empty")).toBeInTheDocument();
  });
});
