import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BetaSignupForm } from "@/components/waitlist/beta-signup-form";
const fetchMock = vi.fn();
afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});
function submit() {
  fireEvent.change(screen.getByLabelText("Email address"), {
    target: { value: " Person@Example.com " },
  });
  fireEvent.submit(screen.getByRole("form"));
}
describe("beta signup", () => {
  it("saves an email without requiring a name or palette; voting is optional afterward", async () => {
    vi.stubGlobal("fetch", (url: string, options: RequestInit) =>
      url === "/api/beta-events"
        ? Promise.resolve(new Response(null, { status: 204 }))
        : fetchMock(url, options),
    );
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 201 }));
    render(<BetaSignupForm />);
    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
    submit();
    expect(await screen.findByRole("status")).toHaveTextContent("You’re on the beta list.");
    expect(
      JSON.parse(fetchMock.mock.calls.find(([url]) => url === "/api/waitlist")![1].body),
    ).toEqual({
      email: "person@example.com",
      website: "",
    });
    fireEvent.click(screen.getByRole("button", { name: /colours \(optional\)/ }));
    expect(screen.getByLabelText("Email address")).toHaveValue("person@example.com");
  });
  it("preserves the email and never shows success after a failure", async () => {
    vi.stubGlobal("fetch", (url: string, options: RequestInit) =>
      url === "/api/beta-events"
        ? Promise.resolve(new Response(null, { status: 204 }))
        : fetchMock(url, options),
    );
    fetchMock.mockRejectedValue(new Error("offline"));
    render(<BetaSignupForm />);
    submit();
    expect(await screen.findByRole("alert")).toHaveTextContent("couldn’t confirm");
    expect(screen.getByLabelText("Email address")).toHaveValue("Person@Example.com");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
  it("rejects a response that does not confirm storage", async () => {
    vi.stubGlobal("fetch", (url: string, options: RequestInit) =>
      url === "/api/beta-events"
        ? Promise.resolve(new Response(null, { status: 204 }))
        : fetchMock(url, options),
    );
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ ok: false })));
    render(<BetaSignupForm />);
    submit();
    expect(await screen.findByRole("alert")).toHaveTextContent("couldn’t save");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
