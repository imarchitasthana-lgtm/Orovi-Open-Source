import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";

import {
  BestTimeChart,
  ConsistencyCard,
  FocusEmptyState,
  FocusHero,
  FocusInsightsStrip,
  RecentSessionsList,
} from "@/components/focus";
import {
  SAMPLE_EMPTY_STATES,
  SAMPLE_INSIGHTS,
  SAMPLE_RECENT_SESSIONS,
  SAMPLE_RECOMMENDATION_NO_ACTIVE,
  SAMPLE_STREAK,
} from "@/lib/focus/fixtures";

describe("Focus components (smoke)", () => {
  it("FocusHero surfaces recommendation headline + streak summary", () => {
    render(
      <FocusHero recommendation={SAMPLE_RECOMMENDATION_NO_ACTIVE} streak={SAMPLE_STREAK} />,
    );
    expect(screen.getByText(/90-minute window/i)).toBeTruthy();
    expect(screen.getByText(/12 of the last 14 days/i)).toBeTruthy();
  });

  it("FocusInsightsStrip renders one card per category", () => {
    render(<FocusInsightsStrip insights={SAMPLE_INSIGHTS} />);
    for (const insight of SAMPLE_INSIGHTS) {
      expect(screen.getByText(insight.headline)).toBeTruthy();
    }
  });

  it("FocusEmptyState renders the chosen variant's headline + CTA", () => {
    render(<FocusEmptyState variant="first_plan" />);
    expect(screen.getByText(SAMPLE_EMPTY_STATES.first_plan.headline)).toBeTruthy();
    expect(screen.getByText(SAMPLE_EMPTY_STATES.first_plan.cta_label)).toBeTruthy();
  });

  it("BestTimeChart emits progressbar roles per band", () => {
    render(<BestTimeChart sessions={SAMPLE_RECENT_SESSIONS} />);
    expect(screen.getAllByRole("progressbar").length).toBe(4);
  });

  it("ConsistencyCard surfaces density/peak without 🔥 language", () => {
    const { container } = render(
      <ConsistencyCard streak={SAMPLE_STREAK} sessionCount={3} />,
    );
    expect(container.textContent).not.toMatch(/🔥/);
  });

  it("RecentSessionsList renders the supplied sessions", () => {
    render(<RecentSessionsList sessions={SAMPLE_RECENT_SESSIONS} />);
    for (const session of SAMPLE_RECENT_SESSIONS) {
      const head = session.reflection.outcome.split(/[.;]/)[0]?.trim() ?? "";
      expect(head).toBeTruthy();
      // Use a function matcher to handle whitespace-tolerant matching.
      expect(
        screen.getAllByText((_, node) =>
          Boolean(node?.textContent?.includes(head)),
        ).length,
      ).toBeGreaterThan(0);
    }
  });

  it("FocusEmptyState 'no_history' surfaces calm intro", () => {
    render(<FocusEmptyState variant="no_history" />);
    expect(screen.getByText(SAMPLE_EMPTY_STATES.no_history.headline)).toBeTruthy();
  });
});
