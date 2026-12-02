import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";

import {
  ActionPicker,
  AutomationCard,
  AutomationEmptyState,
  AutomationSettings,
  FlowDiagram,
  PermissionCard,
  SuggestionCard,
  TemplateGrid,
  TriggerPicker,
} from "@/components/automation";
import {
  AUTOMATION_TEMPLATE_LABEL,
  AUTOMATION_TEMPLATES,
  SAMPLE_AUTOMATION_INPUTS,
  SAMPLE_AUTOMATION_SUGGESTIONS,
} from "@/lib/automation";

const SAMPLE_AUTOMATION = SAMPLE_AUTOMATION_INPUTS.automations[0]!;
const SAMPLE_SUGGESTION = SAMPLE_AUTOMATION_SUGGESTIONS[0]!;

describe("Automation components (smoke)", () => {
  it("AutomationCard surfaces name + status badge", () => {
    render(
      <AutomationCard
        automation={SAMPLE_AUTOMATION}
        lint={{ issues: [], verdict: "clean" }}
        lastRun={null}
      />,
    );
    expect(screen.getByText(/Sunday weekly review/i)).toBeTruthy();
  });

  it("FlowDiagram renders the trigger/conditions/actions row labels", () => {
    render(<FlowDiagram automation={SAMPLE_AUTOMATION} />);
    expect(screen.getAllByText(/Trigger/i)[0]).toBeTruthy();
    expect(screen.getAllByText(/Conditions/i)[0]).toBeTruthy();
    expect(screen.getAllByText(/Actions/i)[0]).toBeTruthy();
  });

  it("PermissionCard surfaces reads + writes rows", () => {
    render(<PermissionCard automation={SAMPLE_AUTOMATION} />);
    expect(screen.getByText(/Reads/i)).toBeTruthy();
    expect(screen.getByText(/Writes/i)).toBeTruthy();
  });

  it("SuggestionCard surfaces rationale + Approve CTA", () => {
    render(
      <SuggestionCard
        suggestion={SAMPLE_SUGGESTION}
        onApprove={() => undefined}
        onDismiss={() => undefined}
      />,
    );
    expect(screen.getByText(/Approve/i)).toBeTruthy();
    expect(screen.getByText(/3 weeks in a row/i)).toBeTruthy();
  });

  it("TemplateGrid renders one card per template", () => {
    render(<TemplateGrid />);
    // Match by the rendered label, not by id-transforming ids to
    // spaces — some labels (e.g. "Goal check-in") diverge from the
    // id naming and we don't want a brittle string transform.
    for (const t of AUTOMATION_TEMPLATES) {
      const expectedLabel = AUTOMATION_TEMPLATE_LABEL[t];
      expect(
        screen.getAllByLabelText(
          new RegExp(`Pick ${expectedLabel.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&")} template`, "i"),
        ).length,
      ).toBeGreaterThan(0);
    }
  });

  it("AutomationEmptyState renders eyebrow + headline for blank variant", () => {
    render(<AutomationEmptyState variant="blank" />);
    expect(document.querySelector("h1")).toBeTruthy();
  });

  it("TriggerPicker renders three labelled groups", () => {
    render(
      <TriggerPicker
        value={{
          kind: "schedule.weekly",
          cadence: { weekday: 0, hour: 9 },
          label: "Weekly",
        }}
        onChange={() => undefined}
      />,
    );
    expect(screen.getByText(/^Schedule$/i)).toBeTruthy();
    expect(screen.getByText(/^Event-driven$/i)).toBeTruthy();
    expect(screen.getByText(/^State-driven$/i)).toBeTruthy();
  });

  it("ActionPicker renders Safe / Visible writes / Destructive groups", () => {
    render(<ActionPicker selected={[]} onChange={() => undefined} />);
    expect(screen.getByText(/^Safe$/i)).toBeTruthy();
    expect(screen.getByText(/Visible writes/i)).toBeTruthy();
    expect(screen.getByText(/Destructive/i)).toBeTruthy();
  });

  it("AutomationSettings renders destructive / undo / quiet hours cards", () => {
    render(<AutomationSettings preferences={SAMPLE_AUTOMATION_INPUTS.preferences} />);
    expect(screen.getAllByText(/destructive/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Undo window/i)).toBeTruthy();
    expect(screen.getByText(/Quiet hours/i)).toBeTruthy();
  });
});
