import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Wrapper } from "../../wrapper";
const { getPersonalAI, savePersonalAI, removePersonalAI, testPersonalAI } = vi.hoisted(() => ({
  getPersonalAI: vi.fn(),
  savePersonalAI: vi.fn(),
  removePersonalAI: vi.fn(),
  testPersonalAI: vi.fn(),
}));
vi.mock("@/lib/api/personal-ai", () => ({
  getPersonalAI,
  savePersonalAI,
  removePersonalAI,
  testPersonalAI,
}));
import { PersonalKeySettings } from "@/app/(app)/settings/ai/personal-key-settings";
const empty = {
  available: true,
  configured: false,
  enabled: false,
  provider: null,
  model: null,
  max_tokens: 1024,
  verified_at: null,
  revision: 0,
};
beforeEach(() => {
  vi.resetAllMocks();
  getPersonalAI.mockResolvedValue(empty);
});
describe("personal key settings", () => {
  it("clears an unsaved key when changing providers without sending it", async () => {
    render(<PersonalKeySettings onChanged={vi.fn()} />, { wrapper: Wrapper });
    const input = await screen.findByLabelText("API key");
    fireEvent.change(input, { target: { value: "dummy-unsaved-key" } });
    expect(input).toHaveValue("dummy-unsaved-key");
    fireEvent.change(screen.getByLabelText("Provider"), { target: { value: "nvidia" } });
    expect(input).toHaveValue("");
    expect(savePersonalAI).not.toHaveBeenCalled();
    expect(testPersonalAI).not.toHaveBeenCalled();
  });
  it("saves a password field only on request and clears it after saving", async () => {
    savePersonalAI.mockResolvedValue({
      ...empty,
      configured: true,
      enabled: true,
      provider: "openrouter",
      model: "test/model",
      revision: 1,
    });
    render(<PersonalKeySettings onChanged={vi.fn()} />, { wrapper: Wrapper });
    const input = await screen.findByLabelText("API key");
    expect(input).toHaveAttribute("type", "password");
    fireEvent.change(screen.getByLabelText("Model identifier"), {
      target: { value: "test/model" },
    });
    fireEvent.change(input, { target: { value: "test-key-only" } });
    expect(savePersonalAI).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Save key settings" }));
    await waitFor(() =>
      expect(savePersonalAI).toHaveBeenCalledWith(
        expect.objectContaining({ api_key: "test-key-only", model: "test/model", revision: 0 }),
      ),
    );
    await waitFor(() => expect(screen.getByLabelText("API key")).toHaveValue(""));
    expect(screen.getByText("Key saved; connection not verified.")).toBeInTheDocument();
  });
  it("tests only saved settings and exposes provider charges before the request", async () => {
    getPersonalAI.mockResolvedValue({
      ...empty,
      configured: true,
      enabled: true,
      provider: "groq",
      model: "test-model",
      revision: 2,
    });
    testPersonalAI.mockResolvedValue({
      ...empty,
      configured: true,
      enabled: true,
      provider: "groq",
      model: "test-model",
      revision: 3,
      verified_at: "2026-10-03T12:00:00Z",
    });
    render(<PersonalKeySettings onChanged={vi.fn()} />, { wrapper: Wrapper });
    const test = await screen.findByRole("button", { name: "Test connection" });
    expect(screen.getByText(/may incur a small provider charge/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Model identifier"), { target: { value: "changed" } });
    expect(test).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Model identifier"), {
      target: { value: "test-model" },
    });
    fireEvent.click(test);
    await waitFor(() => expect(testPersonalAI).toHaveBeenCalledOnce());
    expect(savePersonalAI).not.toHaveBeenCalled();
  });
  it("keeps key removal available when secure storage is temporarily unavailable", async () => {
    getPersonalAI.mockResolvedValue({
      ...empty,
      available: false,
      configured: true,
      enabled: true,
      provider: "nvidia",
      model: "test-model",
      revision: 4,
    });
    removePersonalAI.mockResolvedValue({ ...empty, available: false, revision: 5 });
    render(<PersonalKeySettings onChanged={vi.fn()} />, { wrapper: Wrapper });
    fireEvent.click(await screen.findByRole("button", { name: "Remove key" }));
    await waitFor(() => expect(removePersonalAI).toHaveBeenCalledWith(4));
    expect(screen.getByRole("button", { name: "Save key settings" })).toBeDisabled();
  });
});
