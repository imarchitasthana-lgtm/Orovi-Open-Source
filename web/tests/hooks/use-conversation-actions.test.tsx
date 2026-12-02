import { act, renderHook } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import { useDeleteConversation, useRenameConversation } from "@/hooks/use-ai-chat";
import { deleteConversation, renameConversation } from "@/lib/api/ai-chat";
import { queryKeys } from "@/lib/api/query-keys";

vi.mock("@/lib/api/ai-chat", async () => ({
  ...await vi.importActual("@/lib/api/ai-chat"), deleteConversation: vi.fn(), renameConversation: vi.fn(),
}));
vi.mock("@/components/ui/toast-helpers", () => ({ toast: { error: vi.fn() } }));
const row = { id: "test-chat", profile_id: "owner", title: "Old title", created_at: null, updated_at: null };
function setup() {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  client.setQueryData(queryKeys.ai.conversations(), [row]);
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  return { client, wrapper };
}
beforeEach(() => vi.resetAllMocks());
describe("persisted chat actions", () => {
  it("uses the rename API before updating the conversation list", async () => {
    vi.mocked(renameConversation).mockResolvedValue({ ...row, title: "New title" });
    const { client, wrapper } = setup();
    const { result } = renderHook(() => useRenameConversation(), { wrapper });
    await act(async () => { await result.current.mutateAsync({ id: row.id, title: "New title" }); });
    expect(renameConversation).toHaveBeenCalledWith(row.id, "New title");
    expect(client.getQueryData(queryKeys.ai.conversations())).toEqual([{ ...row, title: "New title" }]);
  });
  it("keeps the conversation visible when deletion fails", async () => {
    vi.mocked(deleteConversation).mockRejectedValue(new Error("Unavailable"));
    const { client, wrapper } = setup();
    const { result } = renderHook(() => useDeleteConversation(), { wrapper });
    await act(async () => { await expect(result.current.mutateAsync({ id: row.id })).rejects.toThrow(); });
    expect(client.getQueryData(queryKeys.ai.conversations())).toEqual([row]);
  });
  it("removes list and detail cache only after a successful delete", async () => {
    vi.mocked(deleteConversation).mockResolvedValue();
    const { client, wrapper } = setup();
    client.setQueryData(queryKeys.ai.conversation(row.id), { conversation: row });
    const { result } = renderHook(() => useDeleteConversation(), { wrapper });
    await act(async () => { await result.current.mutateAsync({ id: row.id }); });
    expect(deleteConversation).toHaveBeenCalledWith(row.id);
    expect(client.getQueryData(queryKeys.ai.conversations())).toEqual([]);
    expect(client.getQueryData(queryKeys.ai.conversation(row.id))).toBeUndefined();
  });
});
