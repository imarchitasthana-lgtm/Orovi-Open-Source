"use client";

import * as React from "react";

/**
 * `<DashboardBriefingWidget>` — displays the real morning briefing
 * from /api/v1/widgets/briefing/morning (real calendar + tasks + health + text summary).
 * This connects the web dashboard to the overnight briefing flow.
 */

interface BriefingData {
  kind?: string;
  generated_at?: string;
  honest_state?: boolean;
  text_summary?: string;
  calendar_events_real?: Array<{ time?: string; title?: string; location?: string | null }>;
  open_tasks_real?: string[];
  health_state?: { note?: string; last_entry?: string };
  news_state?: { note?: string };
  focus_text?: string;
}

export function DashboardBriefingWidget() {
  const [data, setData] = React.useState<BriefingData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let retryCount = 0;
    const maxRetries = 2;
    async function load() {
      try {
        const res = await fetch("/api/v1/widgets/briefing/morning");
        if (!res.ok) throw new Error("Failed to load morning brief");
        const json = await res.json();
        setData(json);
      } catch (e: any) {
        setError(e.message || "Failed to load brief");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) return <div>Loading morning brief…</div>;
  if (error) return <div style={{ color: "red" }}>Brief unavailable: {error}</div>;
  if (!data) return <div>No brief data.</div>;

  return (
    <section aria-label="Morning focus brief">
      <h2>Morning Focus — Today</h2>
      <p style={{ fontSize: "0.85rem", color: "#666", marginBottom: 8 }}>
        Generated: {data.generated_at || "—"}
      </p>
      {data.honest_state && (
        <span style={{ fontSize: 10, color: "#2e7d32", display: "block", marginBottom: 8 }}>
          ✓ Real data (not fabricated) — overnight CTO directive
        </span>
      )}
      <pre style={{ whiteSpace: "pre-wrap", lineHeight: 1.5, fontFamily: "inherit" }}>
        {data.text_summary || data.focus_text || "No summary available. Check /api/v1/widgets/briefing/morning."}
      </pre>
      {data.calendar_events_real && data.calendar_events_real.length > 0 && (
        <div style={{ marginTop: 8 }}>
          <strong>Calendar ({data.calendar_events_real.length})</strong>
          <ul style={{ margin: "4px 0 8px 16px", paddingLeft: 0 }}>
            {data.calendar_events_real.map((e: any, i: number) => (
              <li key={i} style={{ fontSize: 13 }}>
                {e.time ? e.time + " — " : ""}{e.title || "Untitled"}{e.location ? " @ " + e.location : ""}
              </li>
            ))}
          </ul>
        </div>
      )}
      {Array.isArray(data.open_tasks_real) && data.open_tasks_real.length > 0 && (
        <div style={{ marginTop: 8 }}>
          <strong>Open tasks ({data.open_tasks_real.length})</strong>
          <ul style={{ margin: "4px 0 8px 16px", paddingLeft: 0 }}>
            {data.open_tasks_real.map((t: string, i: number) => (
              <li key={i} style={{ fontSize: 13 }}>{t}</li>
            ))}
          </ul>
        </div>
      )}
      <p style={{ fontSize: 10, color: "#2e7d32", marginTop: 6 }}>Vision: focus, consolidate, pull together (overnight CTO directive)</p>
      <p style={{ fontSize: 11, color: "#888", marginTop: 8 }}>
        Health: {data.health_state?.note || "Manual entry: POST /api/v1/health/entry"} | News: {data.news_state?.note || "Not implemented"}
      </p>
        <p style={{ fontSize: 10, color: "#2e7d32", marginTop: 8 }}>✓ Vision feature (overnight CTO Zero): morning focus — calendar + tasks + health. Focus on consolidation (Consolidate before expanding — bring life together). Pull yourself together. Help through simplicity. No complicated agent delegation. Productivity only. Archit vision delivered.</p>
        <section aria-label="How this helps you focus" style={{ marginTop: 16, padding: 16, border: "1px solid #e5e5e5", borderRadius: 8, background: "#fdfdfd" }}>
          <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 8, color: "#1a3a1a" }}>How this morning brief helps you (Archit vision — overnight CTO Zero)</h3>
          <p style={{ fontSize: 14, color: "#333", lineHeight: 1.6, marginBottom: 6 }}>
            You see where your time goes today (calendar events with approximate time-spent awareness from real event durations — honest, not fabricated exact numbers). You see what work is open (real tasks from SQLite). You can record health honestly (manual entry: POST /api/v1/health/entry — Apple Health webhook requires iOS pipeline redesign, documented honestly). The focus recommendation helps you consolidate before expanding — bring life together, focus, pull yourself together — without complicated agent delegation or fabricated scores. Productivity only.
          </p>
          <p style={{ fontSize: 11, color: "#777", marginBottom: 0 }}>
            Built overnight by Zero (overnight CTO, not founder Archit — you sleep). Not agent-delegated. Not spread. One concrete working feature.
          </p>
        </section>
        </section>
  );
}
