import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
const { setValue } = vi.hoisted(() => ({ setValue: vi.fn() }));
vi.mock("@/app/(app)/settings/hooks/use-preference-save", () => ({
  usePreferenceSave: () => ({ value: "", setValue, status: "idle" }),
}));
import { PrivacyUpdateNotice } from "@/app/(app)/privacy-update-notice";
import { PrivacySettingsClient } from "@/app/(app)/settings/privacy/privacy-settings-client";
import legal from "@/content/legal.json";

describe("privacy disclosures", () => {
  it("makes the possible sale of journals visible to existing users without recording sale consent", () => {
    render(<PrivacyUpdateNotice />);
    expect(screen.getByText(/including personal journals and chats/)).toBeInTheDocument();
    expect(screen.getByText(/not consent to a sale/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Dismiss notice" }));
    expect(setValue).toHaveBeenCalledWith(legal.version);
  });
  it("explains provider copies and keeps account deletion as a contact request", () => {
    render(<PrivacySettingsClient />);
    expect(screen.getByText(/cannot inspect or control the provider/)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Message Orovi to delete your account" }),
    ).toHaveAttribute(
      "href",
      "mailto:orovilife@gmail.com?subject=Orovi%20account%20deletion%20request",
    );
  });
});
