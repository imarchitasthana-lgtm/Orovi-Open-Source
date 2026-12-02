import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { FeedbackLabClient } from "@/app/(feedback)/feedback-lab/feedback-lab-client";
import { writeSupabaseSession } from "@/lib/auth/session";

const auth = vi.hoisted(() => ({
  principal: { kind: "user", profile_id: "profile-a", household_id: null } as { kind: string; profile_id: string; household_id: null } | null,
  validating: false, ready: true, signOut: vi.fn(),
}));
vi.mock("@/components/providers/auth-provider", () => ({ useAuth: () => auth }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
const router = { replace: vi.fn() };
const fetchMock = vi.fn();
const userId = "b716f4bf-ff34-4b46-8af2-d023ef71a0c1";
beforeEach(() => {
  localStorage.clear();
  auth.principal = { kind: "user", profile_id: "profile-a", household_id: null };
  auth.validating = false; auth.ready = true;
  router.replace.mockReset(); fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
function storedSession(id = userId) {
  writeSupabaseSession({ version: 1, access_token: "supabase-token", refresh_token: "refresh-token",
    expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id } });
}
async function form() {
  storedSession();
  fetchMock.mockResolvedValueOnce(Response.json({ accountId: userId }));
  render(<FeedbackLabClient />);
  return await screen.findByRole("form", { name: "Send feedback" });
}

describe("signed-in feedback form", () => {
  it("redirects signed-out visitors through the existing login return path", async () => {
    auth.principal = null; render(<FeedbackLabClient />);
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/login?next=/feedback-lab"));
    expect(screen.queryByRole("form")).toBeNull();
  });
  it("works with a verified Orovi account without a hub principal", async () => {
    auth.principal = null; await form();
    expect(screen.getByLabelText("What happened?")).toBeRequired();
    expect(screen.getByLabelText(/What would make it better/)).not.toBeRequired();
    expect(screen.queryByTitle("Orovi Feedback Lab")).toBeNull();
  });
  it("cannot unlock the form with only a cached principal", async () => {
    render(<FeedbackLabClient />);
    expect(await screen.findByText("Sign in to your Orovi account to send feedback.")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.queryByRole("form")).toBeNull();
  });
  it("waits for auth validation and a positive server verification", async () => {
    storedSession(); auth.validating = true;
    const view = render(<FeedbackLabClient />);
    expect(fetchMock).not.toHaveBeenCalled();
    auth.validating = false;
    let resolve!: (response: Response) => void;
    fetchMock.mockReturnValue(new Promise<Response>(done => { resolve = done; }));
    view.rerender(<FeedbackLabClient />);
    expect(screen.queryByRole("form")).toBeNull();
    await act(async () => resolve(Response.json({ accountId: userId })));
    expect(await screen.findByRole("form")).toBeInTheDocument();
  });
  it("does not show the form to rejected sessions", async () => {
    storedSession();
    fetchMock.mockResolvedValue(Response.json({ error: "Your session has expired." }, { status: 401 }));
    render(<FeedbackLabClient />);
    expect(await screen.findByRole("button", { name: "Sign in again" })).toBeInTheDocument();
    expect(screen.queryByRole("form")).toBeNull();
  });
  it("hides the previous account's form immediately when the account changes", async () => {
    storedSession(); fetchMock.mockResolvedValueOnce(Response.json({ accountId: userId }));
    const view = render(<FeedbackLabClient />);
    await screen.findByRole("form");
    fetchMock.mockReturnValue(new Promise(() => {}));
    storedSession("df915032-5d55-42e3-89cb-1f572613013c");
    view.rerender(<FeedbackLabClient />);
    expect(screen.queryByRole("form")).toBeNull();
  });
  it("sends a complaint without requiring extra fields and shows success only after it is saved", async () => {
    const user = userEvent.setup();
    await form();
    expect(screen.getByRole("button", { name: "Send feedback" })).toBeDisabled();
    await user.type(screen.getByLabelText("What happened?"), "My task did not save.");
    fetchMock.mockResolvedValueOnce(Response.json({ sent: true }, { status: 201 }));
    await user.click(screen.getByRole("button", { name: "Send feedback" }));
    expect(await screen.findByText("Feedback sent.")).toBeInTheDocument();
    const options = fetchMock.mock.calls[1]![1];
    expect(options.method).toBe("POST");
    expect(options.headers.Authorization).toBe("Bearer supabase-token");
    expect(JSON.parse(options.body)).toEqual({ id: expect.any(String), message: "My task did not save.", suggestion: "" });
    await user.click(screen.getByRole("button", { name: "Send another" }));
    expect(screen.getByLabelText("What happened?")).toHaveValue("");
  });
  it("keeps the complaint after a storage error and reuses the report ID on retry", async () => {
    const user = userEvent.setup(); await form();
    await user.type(screen.getByLabelText("What happened?"), "Calendar is broken.");
    fetchMock.mockResolvedValueOnce(Response.json({ error: "Please retry." }, { status: 503 }));
    await user.click(screen.getByRole("button", { name: "Send feedback" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Please retry.");
    expect(screen.getByLabelText("What happened?")).toHaveValue("Calendar is broken.");
    expect(screen.queryByText("Feedback sent.")).toBeNull();
    const firstId = JSON.parse(fetchMock.mock.calls[1]![1].body).id;
    fetchMock.mockResolvedValueOnce(Response.json({ sent: true }, { status: 201 }));
    await user.click(screen.getByRole("button", { name: "Send feedback" }));
    await screen.findByText("Feedback sent.");
    expect(JSON.parse(fetchMock.mock.calls[2]![1].body).id).toBe(firstId);
  });
  it("prevents duplicate submissions while a save is in progress", async () => {
    const user = userEvent.setup(); const element = await form();
    await user.type(screen.getByLabelText("What happened?"), "A bug");
    let resolve!: (response: Response) => void;
    fetchMock.mockReturnValueOnce(new Promise<Response>(done => { resolve = done; }));
    fireEvent.submit(element); fireEvent.submit(element);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(screen.getByRole("button", { name: "Sending…" })).toBeDisabled();
    await act(async () => resolve(Response.json({ sent: true }, { status: 201 })));
    await screen.findByText("Feedback sent.");
  });
});
