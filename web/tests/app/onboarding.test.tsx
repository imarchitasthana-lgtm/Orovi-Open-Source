import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Wrapper } from "../wrapper";
const { replace, getPreferences, savePreferences, createTask } = vi.hoisted(() => ({
  replace: vi.fn(),
  getPreferences: vi.fn(),
  savePreferences: vi.fn(),
  createTask: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));
vi.mock("@/components/providers/auth-provider", () => ({
  useAuth: () => ({ ready: true, principal: { profile_id: "owner" } }),
}));
vi.mock("@/lib/api/preferences", () => ({ getPreferences, savePreferences }));
vi.mock("@/lib/api/tasks", () => ({ createTask }));
import OnboardingPage from "@/app/(auth)/onboarding/page";
beforeEach(() => {
  vi.clearAllMocks();
  getPreferences.mockResolvedValue({});
  savePreferences.mockResolvedValue({});
  createTask.mockResolvedValue({});
});
describe("simple onboarding", () => {
  it("can skip the optional task and saves completion before navigation", async () => {
    render(<OnboardingPage />, { wrapper: Wrapper });
    const skip = await screen.findByRole("button", { name: "Skip task" });
    expect(skip).toBeDisabled();
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(skip);
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/growth-graph"));
    expect(savePreferences).toHaveBeenCalledWith(
      expect.objectContaining({ onboarding_completed: true }),
    );
    expect(createTask).not.toHaveBeenCalled();
  });
  it("saves one real first task before opening the workspace", async () => {
    render(<OnboardingPage />, { wrapper: Wrapper });
    fireEvent.change(await screen.findByLabelText("Your first task (optional)"), {
      target: { value: "  Start reading  " },
    });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: "Save task and start" }));
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/growth-graph"));
    expect(createTask).toHaveBeenCalledWith(expect.objectContaining({ title: "Start reading" }));
  });
  it("keeps a saved task from being duplicated if completing setup fails", async () => {
    savePreferences.mockRejectedValueOnce(new Error("Offline"));
    render(<OnboardingPage />, { wrapper: Wrapper });
    fireEvent.change(await screen.findByLabelText("Your first task (optional)"), {
      target: { value: "Start reading" },
    });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: "Save task and start" }));
    await screen.findByText("Offline");
    fireEvent.click(screen.getByRole("button", { name: "Save task and start" }));
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/growth-graph"));
    expect(createTask).toHaveBeenCalledOnce();
  });
});
