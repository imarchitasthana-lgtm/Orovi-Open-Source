import { describe, expect, it } from "vitest";

import { deriveSecurityView } from "@/lib/trust/derive-security-summary";

import { TRUST_TEST_FIXTURE_NOW, makeInputs, makeSecurityEvent, testIsoOffset } from "./_factories";

const NOW = new Date(TRUST_TEST_FIXTURE_NOW);

describe("deriveSecurityView", () => {
  it("counts suspicious attempts deterministically", () => {
    const inputs = makeInputs({
      security_events: [
        makeSecurityEvent({
          id: "evt-1",
          kind: "suspicious_login_observed",
          severity: "alert",
          occurred_at_iso: testIsoOffset(-24 * 2),
        }),
        makeSecurityEvent({
          id: "evt-2",
          kind: "login_success",
          severity: "info",
          occurred_at_iso: testIsoOffset(-1),
        }),
      ],
    });
    const view = deriveSecurityView(inputs, NOW);
    expect(view.suspicious_attempts).toBe(1);
    expect(view.recent_events.length).toBe(2);
  });

  it("respects the rolling 90-day window", () => {
    const inputs = makeInputs({
      security_events: [
        makeSecurityEvent({
          id: "evt-old",
          occurred_at_iso: testIsoOffset(-24 * 200),
        }),
      ],
    });
    const view = deriveSecurityView(inputs, NOW);
    expect(view.recent_events.length).toBe(0);
  });
});
