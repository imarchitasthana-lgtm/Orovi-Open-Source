import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ColourVoteForm } from "@/components/waitlist/colour-vote-form";
const fetchMock = vi.fn();
afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});
function fill() {
  fireEvent.click(screen.getByRole("radio", { name: /Charcoal & sage/ }));
  fireEvent.change(screen.getByLabelText("Your name"), { target: { value: " Alex " } });
  fireEvent.change(screen.getByLabelText("Email address"), {
    target: { value: "Voter@Example.com" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Join & cast my vote" }));
}
describe("waitlist colour vote", () => {
  it("sends the name, email and selected palette and confirms persistence", async () => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ ok: true, voteRecorded: true, alreadyRegistered: false }), {
        status: 201,
      }),
    );
    render(<ColourVoteForm />);
    fill();
    expect(await screen.findByText(/Your colour vote is saved/)).toBeInTheDocument();
    expect(JSON.parse(fetchMock.mock.calls[0]![1].body)).toEqual({
      name: "Alex",
      email: "voter@example.com",
      preferred_theme: "charcoal_sage",
      website: "",
    });
  });
  it("never claims a failed submission was saved and preserves the form for retry", async () => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockRejectedValue(new Error("offline"));
    render(<ColourVoteForm />);
    fill();
    expect(await screen.findByRole("alert")).toHaveTextContent("Your vote hasn’t been saved");
    expect(screen.getByLabelText("Your name")).toHaveValue(" Alex ");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
  it("explains repeat votes without claiming to replace the original", async () => {
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ ok: true, voteRecorded: false, alreadyRegistered: true })),
    );
    render(<ColourVoteForm />);
    fill();
    expect(await screen.findByText(/Your earlier colour vote is kept/)).toBeInTheDocument();
  });
});
