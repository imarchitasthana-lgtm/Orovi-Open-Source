import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AdaptivePlanner } from "@/components/planner";
import { listPlans, proposeDay, type DayPlan } from "@/lib/api/planner";

vi.mock("@/lib/api/planner", () => ({
  listPlans: vi.fn(), proposeDay: vi.fn(), acceptDay: vi.fn(), undoDay: vi.fn(),
}));
const today = new Date();
const day = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
const plan: DayPlan = {
  id: "bfa4356b-8a59-4d44-9110-1521ee42a776", state: "proposed", input_revision: "1",
  settings: { date: day, start: "09:00", end: "17:00", timezone: "UTC" },
  blocks: [{ task_id: "task", title: "Write proposal", start_at: `${day}T09:00:00Z`, end_at: `${day}T10:00:00Z`, reason: "Fits" }],
  unscheduled: [],
};
function mount() {
  render(<QueryClientProvider client={new QueryClient()}><AdaptivePlanner /></QueryClientProvider>);
}
beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(listPlans).mockResolvedValue([]);
  vi.mocked(proposeDay).mockResolvedValue(plan);
});
describe("adaptive planner", () => {
  it("waits for saved plans before allowing a proposal", async () => {
    let finish!: (plans: DayPlan[]) => void;
    vi.mocked(listPlans).mockReturnValue(new Promise(resolve => { finish = resolve; }));
    mount();
    expect(screen.getByRole("button", { name: "Suggest a plan" })).toBeDisabled();
    await act(async () => finish([]));
    expect(screen.getByRole("button", { name: "Suggest a plan" })).toBeEnabled();
  });
  it("keeps an accepted preview visible while a timezone is partially typed", async () => {
    vi.mocked(listPlans).mockResolvedValue([{ ...plan, state: "accepted" }]);
    mount();
    await screen.findByText("Write proposal");
    fireEvent.change(screen.getByLabelText("Timezone"), { target: { value: "America/" } });
    expect(screen.getByText("Write proposal")).toBeInTheDocument();
    expect(screen.getByText(/Enter a valid timezone/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Suggest a plan" })).toBeDisabled();
  });
  it("discards a proposal when its planning hours change", async () => {
    mount();
    await waitFor(() => expect(screen.getByRole("button", { name: "Suggest a plan" })).toBeEnabled());
    fireEvent.click(screen.getByRole("button", { name: "Suggest a plan" }));
    await screen.findByRole("button", { name: "Approve these time blocks" });
    fireEvent.change(screen.getByLabelText("End"), { target: { value: "08:00" } });
    expect(screen.queryByRole("button", { name: "Approve these time blocks" })).not.toBeInTheDocument();
    expect(screen.getByText("End time must be after start time.")).toBeInTheDocument();
  });
});
