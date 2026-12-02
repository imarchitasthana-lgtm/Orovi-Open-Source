import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

import { VoicePrivacyCard } from "@/components/voice/voice-privacy-card";
import { DEFAULT_VOICE_PRIVACY } from "@/lib/voice/privacy";

describe("VoicePrivacyCard", () => {
  it("renders the toggles and select with default values", () => {
    render(
      <VoicePrivacyCard prefs={DEFAULT_VOICE_PRIVACY} onChange={vi.fn()} />,
    );
    const storeCheckbox = screen.getByRole("checkbox", {
      name: /Store transcripts/i,
    });
    expect(storeCheckbox).toBeChecked();
    expect(
      screen.getByRole("checkbox", { name: /Prefer local/i }),
    ).not.toBeChecked();
    const select = screen.getByRole("combobox", { name: /Retention window/i });
    expect(select).toHaveValue("30");
  });

  it("fires onChange with the partial merge on toggle", () => {
    const onChange = vi.fn();
    render(
      <VoicePrivacyCard prefs={DEFAULT_VOICE_PRIVACY} onChange={onChange} />,
    );
    fireEvent.click(
      screen.getByRole("checkbox", { name: /Prefer local/i }),
    );
    expect(onChange).toHaveBeenCalledWith({ preferLocal: true });
  });

  it("fires onChange on retention selection", () => {
    const onChange = vi.fn();
    render(
      <VoicePrivacyCard prefs={DEFAULT_VOICE_PRIVACY} onChange={onChange} />,
    );
    const select = screen.getByRole("combobox", { name: /Retention window/i });
    fireEvent.change(select, { target: { value: "60" } });
    expect(onChange).toHaveBeenCalledWith({ retentionDays: 60 });
  });

  it("renders the policy summary copy + retention-window option", () => {
    render(
      <VoicePrivacyCard prefs={DEFAULT_VOICE_PRIVACY} onChange={vi.fn()} />,
    );
    // Both the summary paragraph and the retention <select> option
    // contain "30 days" — assert at least one is present.
    const matches = screen.getAllByText(/30 days?/i);
    expect(matches.length).toBeGreaterThanOrEqual(1);
  });
});
