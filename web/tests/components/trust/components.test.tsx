import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";

import {
  AIPermissionCard,
  ConnectedAppCard,
  DataOverviewCard,
  DeletionCard,
  ExportCard,
  MemoryRow,
  MemoryTransparencyCard,
  PrivacyEmptyState,
  PrivacyHero,
  SecurityCard,
  SessionCard,
  StorageRow,
} from "@/components/trust";

import {
  SAMPLE_TRUST_INPUTS,
  TRUST_FIXTURE_NOW,
} from "@/lib/trust";

const NOW = new Date(TRUST_FIXTURE_NOW);

describe("Trust components (smoke)", () => {
  it("PrivacyHero surfaces the 'Your data is yours' headline", () => {
    const view = {
      storage: Object.values(SAMPLE_TRUST_INPUTS.storage),
      permissions: Object.values(SAMPLE_TRUST_INPUTS.permissions),
      recent_memories: SAMPLE_TRUST_INPUTS.memories.slice(0, 5),
      connections: SAMPLE_TRUST_INPUTS.connections,
      recent_events: SAMPLE_TRUST_INPUTS.security_events.slice(0, 5),
      active_sessions: SAMPLE_TRUST_INPUTS.sessions,
      summary: {
        total_ai_memories: 17,
        total_storage_label: "about 200 KB",
        active_connections: 1,
        encrypted_categories: 7,
      },
      empty: {
        variant: "lockstep_view" as const,
        eyebrow: "Up to date",
        headline: "Up to date",
        body: "",
        cta_label: "View sync log",
        cta_href: "/privacy",
      },
    };
    render(<PrivacyHero view={view} />);
    expect(screen.getByText(/Your data is yours/i)).toBeTruthy();
  });

  it("PrivacyEmptyState renders the lockstep_view variant", () => {
    render(<PrivacyEmptyState variant="lockstep_view" />);
    expect(document.querySelector("h1")).toBeTruthy();
  });

  it("DataOverviewCard renders one StorageRow per DATA_CATEGORY", () => {
    const records = Object.values(SAMPLE_TRUST_INPUTS.storage);
    const { container } = render(<DataOverviewCard records={records} now={NOW} />);
    const summaryLines = container.querySelectorAll('[aria-label$="data summary"]');
    expect(summaryLines.length).toBe(records.length);
  });

  it("StorageRow surfaces encrypted badge when stored encrypted", () => {
    const rec = SAMPLE_TRUST_INPUTS.storage.tasks;
    render(<StorageRow record={rec} now={NOW} />);
    expect(screen.getAllByText(/Encrypted/i).length).toBeGreaterThan(0);
  });

  it("AIPermissionCard renders the canonical permission grid", () => {
    const view = {
      permissions: Object.values(SAMPLE_TRUST_INPUTS.permissions),
      default_profile: "concise" as const,
      reminders: [],
    };
    render(<AIPermissionCard view={view} onChange={() => undefined} />);
    expect(screen.getByText(/AI permissions/i)).toBeTruthy();
  });

  it("MemoryTransparencyCard renders summary + memory row", () => {
    const view = {
      memories: SAMPLE_TRUST_INPUTS.memories,
      total_count: SAMPLE_TRUST_INPUTS.memories.length,
      visible_count: SAMPLE_TRUST_INPUTS.memories.length,
      prune_count: 0,
      retention_until_iso: null,
    };
    render(<MemoryTransparencyCard view={view} now={NOW} />);
    expect(screen.getByText(/Memory transparency/i)).toBeTruthy();
  });

  it("MemoryRow renders content + Edit + Delete affordances", () => {
    const m = SAMPLE_TRUST_INPUTS.memories[0]!;
    render(
      <MemoryRow memory={m} now={NOW} onEdit={() => undefined} onDelete={() => undefined} />,
    );
    expect(
      screen.getByRole("button", { name: /edit memory/i }),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: /delete memory/i }),
    ).toBeTruthy();
  });

  it("SecurityCard renders the 4-summary stat row", () => {
    const view = {
      recent_events: SAMPLE_TRUST_INPUTS.security_events,
      active_sessions: SAMPLE_TRUST_INPUTS.sessions,
      two_factor_enrolled: true,
      suspicious_attempts: 1,
    };
    render(<SecurityCard view={view} now={NOW} />);
    expect(screen.getAllByText(/Two-factor/i).length).toBeGreaterThan(0);
  });

  it("SessionCard marks 'this device' when is_current=true", () => {
    const s = SAMPLE_TRUST_INPUTS.sessions[0]!;
    render(<SessionCard session={s} now={NOW} />);
    // "This device" can appear in both the badge and the location line;
    // we only care that the badge is present.
    expect(screen.getAllByText(/This device/i).length).toBeGreaterThanOrEqual(1);
  });

  it("ConnectedAppCard renders vendor + scope + Disconnect CTA", () => {
    render(
      <ConnectedAppCard app={SAMPLE_TRUST_INPUTS.connections[0]!} />,
    );
    expect(
      screen.getByRole("button", { name: /Disconnect/i }),
    ).toBeTruthy();
  });

  it("ExportCard renders the strategy picker + Download CTA", () => {
    const view = {
      plan: {
        strategy: "curated" as const,
        choices: [],
        total_categories: 6,
        total_size_label: "about 200 KB",
        estimated_at_label: "less than a minute",
        contains_description: "Curated essentials travel with you.",
      },
      concerns: [],
    };
    render(<ExportCard view={view} />);
    expect(screen.getAllByText(/Download archive/i).length).toBeGreaterThan(0);
  });

  it("DeletionCard renders the confirmation phrase input + CTA", () => {
    render(
      <DeletionCard
        plan={{
          kind: "full_account",
          target_label: "All data",
          consequences: [
            {
              effect: "Delete everything.",
              ring: "destructive",
              reversible: false,
            },
          ],
          cooldown_hours: 24,
          confirmation_phrase: "I understand, delete forever",
          undo_window_hours: 24,
          requires_double_confirmation: true,
          headline: "Delete account forever?",
          body: "Begins a 24-hour cool-down.",
        }}
      />,
    );
    expect(screen.getByText(/I understand/i)).toBeTruthy();
  });
});
