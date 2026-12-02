import { describe, expect, it } from "vitest";

import { deriveAIPermissionsView } from "@/lib/trust/derive-ai-permissions";

import { makeInputs } from "./_factories";

describe("deriveAIPermissionsView", () => {
  it("returns 8 permission toggles, no reminders by default defaults", () => {
    const inputs = makeInputs();
    const view = deriveAIPermissionsView(inputs);
    expect(view.permissions.length).toBe(8);
    expect(view.reminders.length).toBe(0);
  });

  it("emits a reminder when journal can_remember is true", () => {
    const inputs = makeInputs({
      permissions: {
        ...makeInputs().permissions,
        // Override journal permissions so can_remember=true
        journal: {
          category: "journal",
          can_read: true,
          can_suggest: true,
          can_remember: true,
          can_automate: false,
          audience: "private_only",
        },
      },
    });
    const view = deriveAIPermissionsView(inputs);
    const journalReminder = view.reminders.find(
      (r) => r.category === "journal",
    );
    expect(journalReminder).toBeDefined();
  });
});
