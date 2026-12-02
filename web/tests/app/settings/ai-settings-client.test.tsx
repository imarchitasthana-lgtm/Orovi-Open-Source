import { Wrapper } from "../../wrapper";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AiSettingsClient } from "@/app/(app)/settings/ai/ai-settings-client";
import { getAiSettings, type AISettings } from "@/lib/api/ai-settings";

vi.mock("@/app/(app)/settings/ai/personal-key-settings", () => ({
  PersonalKeySettings: () => <p>Personal key settings</p>,
}));
vi.mock("@/lib/api/ai-settings", () => ({ getAiSettings: vi.fn() }));
vi.mock("@/app/(app)/settings/hooks/use-preference-save", () => ({
  usePreferenceSave: () => ({ value: true, setValue: vi.fn(), status: "idle" }),
}));
const settings: AISettings = {
  profile_id: "bfa4356b-8a59-4d44-9110-1521ee42a776",
  active_model: "cloud:test-model",
  fallback_models: [],
  temperature: 0.7,
  max_tokens: 4096,
  proactive_enabled: true,
  morning_plan_time: null,
  cloud_ai_enabled: true,
  cloud_ai_default_model: "test-model",
};
beforeEach(() => vi.resetAllMocks());
describe("cloud AI settings", () => {
  it("shows the configured cloud assistant and processing disclosure", async () => {
    vi.mocked(getAiSettings).mockResolvedValue(settings);
    render(<AiSettingsClient />, { wrapper: Wrapper });
    await screen.findByText("Cloud AI is configured");
    expect(screen.getByText("test-model")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Manage memory and privacy" })).toHaveAttribute(
      "href",
      "/settings/privacy",
    );
    expect(screen.queryByText(/local/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  });
  it("explains that core productivity still works when AI is unavailable", async () => {
    vi.mocked(getAiSettings).mockResolvedValue({ ...settings, cloud_ai_enabled: false });
    render(<AiSettingsClient />, { wrapper: Wrapper });
    await screen.findByText("AI is unavailable");
    expect(
      screen.getByText(/Your tasks, calendar, and journal are still available/),
    ).toBeInTheDocument();
  });
  it("lets the user recover a failed availability check", async () => {
    vi.mocked(getAiSettings)
      .mockRejectedValueOnce(new Error("Network"))
      .mockResolvedValueOnce(settings);
    render(<AiSettingsClient />, { wrapper: Wrapper });
    fireEvent.click(await screen.findByRole("button", { name: "Try again" }));
    await screen.findByText("Cloud AI is configured");
    expect(getAiSettings).toHaveBeenCalledTimes(2);
  });
});
