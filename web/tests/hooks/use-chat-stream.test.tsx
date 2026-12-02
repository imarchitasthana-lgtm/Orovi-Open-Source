import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from "vitest";

import { chatStream } from "@/lib/api/ai-chat";
import { useChatStream } from "@/hooks/use-ai-chat";
import { Wrapper } from "@/tests/wrapper";

vi.mock("@/lib/api/ai-chat", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api/ai-chat")>("@/lib/api/ai-chat");
  return {
    ...actual,
    chatStream: vi.fn(),
  };
});

const FINAL_CONVERSATION_ID = "11111111-1111-4111-8111-111111111111";
const FINAL_MESSAGE_ID = "22222222-2222-4222-8222-222222222222";

function buildFinalResponseLine(overrides: { content?: string } = {}) {
  return JSON.stringify({
    done: true,
    delta: null,
    response: {
      conversation_id: FINAL_CONVERSATION_ID,
      model: "test-model",
      message: {
        id: FINAL_MESSAGE_ID,
        conversation_id: FINAL_CONVERSATION_ID,
        role: "assistant",
        content: overrides.content ?? "Hello there.",
        model: "test-model",
        prompt_tokens: 1,
        completion_tokens: 2,
        token_count: 3,
        created_at: "2026-07-30T10:00:00Z",
      },
      prompt_eval_count: null,
      eval_count: null,
      total_duration_ns: null,
    },
    error: null,
  });
}

/**
 * Build a `Response` whose body emits the given NDJSON lines, one per
 * `pull()`. Once all lines are consumed, the stream closes naturally.
 */
function fakeStreamResponse(lines: string[]): Response {
  const encoder = new TextEncoder();
  let index = 0;
  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (index >= lines.length) {
        controller.close();
        return;
      }
      controller.enqueue(encoder.encode(lines[index] + "\n"));
      index += 1;
    },
  });
  return new Response(stream, {
    status: 200,
    headers: { "Content-Type": "application/x-ndjson" },
  });
}

/**
 * Build a chatStream implementation that returns a Promise which:
 *   - "complete": resolves immediately with a real Response that emits `lines`.
 *   - "hang-on-abort": never resolves — only rejects with AbortError when the
 *     signal aborts. This mirrors fetch's behavior under cancellation.
 */
function deferredChatStream(mode: "complete", lines: string[]): Mock<typeof chatStream>;
function deferredChatStream(mode: "hang-on-abort"): Mock<typeof chatStream>;
function deferredChatStream(
  mode: "complete" | "hang-on-abort",
  lines: string[] = [],
): Mock<typeof chatStream> {
  if (mode === "complete") {
    return vi.fn<typeof chatStream>(async (input, signal) => {
      if (signal?.aborted) {
        throw new DOMException("Aborted", "AbortError");
      }
      void input;
      return fakeStreamResponse(lines);
    });
  }
  return vi.fn<typeof chatStream>(
    (_input, signal) =>
      new Promise<Response>((_resolve, reject) => {
        const onAbort = () => reject(new DOMException("The operation was aborted.", "AbortError"));
        if (signal?.aborted) {
          onAbort();
          return;
        }
        signal?.addEventListener("abort", onAbort, { once: true });
        // Intentionally never resolves.
      }),
  );
}

describe("useChatStream", () => {
  beforeEach(() => {
    vi.mocked(chatStream).mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("accumulates deltas into streamedText and resolves with the final ChatResponse on a single send", async () => {
    vi.mocked(chatStream).mockImplementationOnce(
      deferredChatStream("complete", [
        JSON.stringify({ done: false, delta: "Hello", response: null, error: null }),
        JSON.stringify({ done: false, delta: " there.", response: null, error: null }),
        buildFinalResponseLine({ content: "Hello there." }),
      ]),
    );

    const { result } = renderHook(() => useChatStream(), { wrapper: Wrapper });

    let resolved: Awaited<ReturnType<typeof result.current.send>> | undefined;
    await act(async () => {
      resolved = await result.current.send({ user_message: "Hi" });
    });

    await waitFor(() => {
      expect(result.current.isStreaming).toBe(false);
    });

    // streamedText accumulates ONLY chunk deltas, not the final message.
    expect(result.current.streamedText).toBe("Hello there.");
    // The send() Promise resolves with the full ChatResponse.
    expect(resolved).toMatchObject({
      conversation_id: FINAL_CONVERSATION_ID,
      model: "test-model",
      message: { id: FINAL_MESSAGE_ID, content: "Hello there.", role: "assistant" },
    });
    expect(resolved?.message.content).toBe("Hello there.");
    expect(result.current.error).toBeNull();
    expect(result.current.isCancelled).toBe(false);
  });

  it("does not surface an error when a stream is superseded by a newer send (race condition fix)", async () => {
    // First send's chatStream will hang forever unless aborted.
    vi.mocked(chatStream).mockImplementationOnce(deferredChatStream("hang-on-abort"));
    // Second send's chatStream completes normally with the final response.
    vi.mocked(chatStream).mockImplementationOnce(
      deferredChatStream("complete", [buildFinalResponseLine({ content: "Second wins." })]),
    );

    const { result } = renderHook(() => useChatStream(), { wrapper: Wrapper });

    let firstResult: Awaited<ReturnType<typeof result.current.send>> | undefined;
    act(() => {
      // Fire and forget — collect the eventual resolution from the first
      // send. We do NOT await it because the second send fires before
      // the first can settle.
      void result.current.send({ user_message: "First" }).then((res: Awaited<ReturnType<typeof result.current.send>>) => {
        firstResult = res;
      });
    });

    // Allow the first stream's chatStream mock to register its abort listener.
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    // The first stream is now in flight; the second send should abort it.
    await act(async () => {
      await result.current.send({ user_message: "Second" });
    });

    await waitFor(() => {
      expect(result.current.isStreaming).toBe(false);
    });

    // First promise resolves with a minimal response (no error) because
    // the hook silently absorbs the abort when superseded. This is the
    // core invariant of the race condition fix — no unhandled rejection.
    expect(firstResult).not.toBeUndefined();
    expect(firstResult?.message.content).toBe("");
    expect(result.current.error).toBeNull();
    expect(result.current.isCancelled).toBe(false);
  });

  it("reports isCancelled=true when the user calls cancel() and suppresses the error", async () => {
    vi.mocked(chatStream).mockImplementation(deferredChatStream("hang-on-abort"));

    const { result } = renderHook(() => useChatStream(), { wrapper: Wrapper });

    let sendError: unknown = null;
    act(() => {
      void result.current.send({ user_message: "Cancellable" }).catch((err: unknown) => {
        sendError = err;
      });
    });

    // Yield so the inner Promise reaches the abort-listener registration.
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(result.current.isStreaming).toBe(true);

    act(() => {
      result.current.cancel();
    });

    await waitFor(() => {
      expect(result.current.isStreaming).toBe(false);
    });

    // Critical: the catch must NOT set error state (user cancelled, not an error).
    expect(result.current.error).toBeNull();
    expect(result.current.isCancelled).toBe(true);
    expect(sendError).not.toBeNull();
    expect((sendError as Error).name).toBe("AbortError");
  });

  it("surfaces error state when the stream fails with a parsing/network error (not aborted)", async () => {
    vi.mocked(chatStream).mockImplementation(async () => {
      throw new Error("Bad gateway");
    });

    const { result } = renderHook(() => useChatStream(), { wrapper: Wrapper });

    let sendError: unknown = null;
    await act(async () => {
      try {
        await result.current.send({ user_message: "Boom" });
      } catch (err) {
        sendError = err;
      }
    });

    await waitFor(() => {
      expect(result.current.isStreaming).toBe(false);
    });

    expect(sendError).not.toBeNull();
    expect((sendError as Error).message).toBe("Bad gateway");
    expect(result.current.error).not.toBeNull();
    expect(result.current.error?.message).toBe("Bad gateway");
    expect(result.current.isCancelled).toBe(false);
  });

  it("does not flip isCancelled=true when a previous stream was cancelled then immediately superseded", async () => {
    // First send hangs; user cancels it; then a new send supersedes.
    vi.mocked(chatStream).mockImplementationOnce(deferredChatStream("hang-on-abort"));
    vi.mocked(chatStream).mockImplementationOnce(
      deferredChatStream("complete", [buildFinalResponseLine({ content: "Continues cleanly." })]),
    );

    const { result } = renderHook(() => useChatStream(), { wrapper: Wrapper });

    act(() => {
      void result.current.send({ user_message: "First" }).catch(() => {});
    });
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    act(() => {
      result.current.cancel();
    });

    // isCancelled should briefly be true after cancel().
    await waitFor(() => {
      expect(result.current.isCancelled).toBe(true);
    });

    // A subsequent send must reset cancellation state and finish cleanly.
    let secondResolved: Awaited<ReturnType<typeof result.current.send>> | undefined;
    await act(async () => {
      secondResolved = await result.current.send({ user_message: "Second" });
    });

    await waitFor(() => {
      expect(result.current.isStreaming).toBe(false);
    });

    expect(result.current.error).toBeNull();
    expect(result.current.isCancelled).toBe(false);
    // The second stream has no delta chunks; streamedText stays empty.
    expect(result.current.streamedText).toBe("");
    // The final response is delivered via the resolved Promise.
    expect(secondResolved?.message.content).toBe("Continues cleanly.");
  });

  it("aborts the in-flight stream when the component unmounts", async () => {
    let observedAbortFired = false;
    vi.mocked(chatStream).mockImplementation(
      (_input: unknown, signal: AbortSignal | undefined) =>
        new Promise<Response>((_resolve, reject) => {
          const onAbort = () => {
            observedAbortFired = true;
            reject(new DOMException("The operation was aborted.", "AbortError"));
          };
          if (signal?.aborted) {
            onAbort();
            return;
          }
          signal?.addEventListener("abort", onAbort, { once: true });
        }),
    );

    const { result, unmount } = renderHook(() => useChatStream(), { wrapper: Wrapper });

    let sendError: unknown = null;
    act(() => {
      void result.current.send({ user_message: "Will-unmount" }).catch((err: unknown) => {
        sendError = err;
      });
    });
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(result.current.isStreaming).toBe(true);

    // Unmount the hook — the cleanup effect must abort the in-flight controller.
    unmount();

    // Yield so the abort listener's reject runs synchronously.
    await act(async () => {
      await Promise.resolve();
    });

    // The cleanup effect's abort() must have triggered the chatStream mock's
    // abort listener, and the rejection must have propagated to the catch
    // handler attached to the send() Promise. After normalizeError, both
    // DOMException and Error paths preserve the abort name — jsdom vs.
    // browser divergence is handled by the helper.
    expect(observedAbortFired).toBe(true);
    expect(sendError).not.toBeNull();
    expect((sendError as { name?: string }).name).toBe("AbortError");
  });
});
