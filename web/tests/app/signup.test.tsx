import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
const { signUp, push, replace } = vi.hoisted(() => ({
  signUp: vi.fn(),
  push: vi.fn(),
  replace: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, replace }) }));
vi.mock("@/components/providers/auth-provider", () => ({
  useAuth: () => ({ ready: true, principal: null, signUp }),
}));
vi.mock("@/lib/api/auth", async () => ({
  ...(await vi.importActual("@/lib/api/auth")),
  isSupabaseConfigured: true,
}));
import { Wrapper } from "../wrapper";
import SignUpPage from "@/app/(auth)/signup/page";
import { SupabaseAuthError } from "@/lib/api/auth";
beforeEach(() => vi.resetAllMocks());
function fill(email = "test@example.test", password = "long-password", confirmation = password) {
  fireEvent.change(screen.getByLabelText("Email"), { target: { value: email } });
  fireEvent.change(screen.getByLabelText("Password"), { target: { value: password } });
  fireEvent.change(screen.getByLabelText("Confirm password"), { target: { value: confirmation } });
  fireEvent.click(screen.getByRole("checkbox"));
  fireEvent.click(screen.getByRole("button", { name: "Create free account" }));
}
describe("signup", () => {
  it("requires an unchecked legal acknowledgement before signup", () => {
    render(<SignUpPage />, { wrapper: Wrapper });
    expect(screen.getByRole("checkbox")).not.toBeChecked();
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "test@example.test" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "long-password" } });
    fireEvent.change(screen.getByLabelText("Confirm password"), {
      target: { value: "long-password" },
    });
    fireEvent.submit(screen.getByRole("button", { name: "Create free account" }).closest("form")!);
    expect(signUp).not.toHaveBeenCalled();
    expect(screen.getByText(/Please confirm your age/)).toBeInTheDocument();
  });
  it("validates email before sending a registration request", async () => {
    render(<SignUpPage />, { wrapper: Wrapper });
    fill("broken-address");
    expect(await screen.findByText("Enter a valid email address.")).toBeInTheDocument();
    expect(signUp).not.toHaveBeenCalled();
  });
  it("keeps email confirmation on screen and prevents duplicate signup", async () => {
    signUp.mockResolvedValue({ awaitingEmailConfirmation: true });
    render(<SignUpPage />, { wrapper: Wrapper });
    fill(" Test@Example.test ");
    await screen.findByRole("button", { name: "Check your inbox" });
    expect(signUp).toHaveBeenCalledWith(
      "test@example.test",
      "long-password",
      expect.objectContaining({ terms_version: "2026-10-03", adult_confirmed: true }),
    );
    expect(screen.getByRole("button", { name: "Check your inbox" })).toBeDisabled();
    expect(push).not.toHaveBeenCalled();
  });
  it("opens onboarding only after the auth handshake succeeds", async () => {
    signUp.mockResolvedValue({ awaitingEmailConfirmation: false });
    render(<SignUpPage />, { wrapper: Wrapper });
    fill();
    await waitFor(() => expect(push).toHaveBeenCalledWith("/onboarding"));
  });
  it("shows password guidance for a 422 weak-password error", async () => {
    signUp.mockRejectedValue(
      new SupabaseAuthError({ status: 422, code: "weak_password", message: "weak" }),
    );
    render(<SignUpPage />, { wrapper: Wrapper });
    fill();
    expect(await screen.findByText(/Choose a stronger password/)).toBeInTheDocument();
    expect(screen.queryByText(/email looks malformed/)).not.toBeInTheDocument();
  });
  it("rejects mismatched passwords without a signup request", () => {
    render(<SignUpPage />, { wrapper: Wrapper });
    fill("test@example.test", "long-password", "different-password");
    expect(screen.getByText("Passwords do not match.")).toBeInTheDocument();
    expect(signUp).not.toHaveBeenCalled();
  });
});
