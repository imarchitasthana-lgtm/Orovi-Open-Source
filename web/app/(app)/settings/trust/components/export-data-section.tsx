"use client";

import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { listExports, requestExport, type DataExport } from "@/lib/api/privacy";
import { SettingsCard } from "../../components/settings-card";

export function exportText(item: DataExport): string {
  if (!item.content || item.format !== "json")
    throw new Error("This export has no downloadable records. Request a new JSON export.");
  return JSON.stringify(item.content, null, 2);
}

const scopes = [
  ["all", "All my data"],
  ["tasks", "Tasks"],
  ["calendar", "Calendar"],
  ["journal", "Journal"],
  ["goals", "Goals"],
  ["reading", "Reading"],
  ["records", "Notes, projects, and other records"],
  ["memories", "Memories"],
  ["conversations", "Conversations"],
  ["preferences", "Settings"],
] as const;

export function ExportDataSection() {
  const [scope, setScope] = useState("all");
  const [requesting, setRequesting] = useState(false);
  const [message, setMessage] = useState("");
  const busy = useRef(false);
  const client = useQueryClient();
  const exports = useQuery({
    queryKey: ["privacy", "exports"],
    queryFn: ({ signal }) => listExports(signal),
  });

  async function request() {
    if (busy.current) return;
    busy.current = true;
    setRequesting(true);
    setMessage("");
    try {
      const item = await requestExport(scope, "json");
      client.setQueryData<DataExport[]>(["privacy", "exports"], (old) => [item, ...(old ?? [])]);
      setMessage("Your export is ready. Choose Download below.");
    } catch {
      setMessage("We couldn't prepare the export. Your account data has not been changed.");
    } finally {
      busy.current = false;
      setRequesting(false);
    }
  }

  function download(item: DataExport) {
    try {
      const url = URL.createObjectURL(new Blob([exportText(item)], { type: "application/json" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `orovi-${item.scope}-${item.id}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Couldn't download this export.");
    }
  }

  return (
    <div className="space-y-6">
      <SettingsCard
        title="Export my data"
        description="Download supported workspace records as JSON, including related task details and conversation messages. Attached files are not bundled. Authentication, waitlist, support, and independent provider records may require a separate request."
      >
        <div className="flex flex-wrap items-end gap-4">
          <label className="grid flex-1 gap-2 text-sm">
            What to export
            <select
              disabled={requesting}
              value={scope}
              onChange={(e) => setScope(e.target.value)}
              className="min-h-11 rounded-lg border border-border bg-background p-2"
            >
              {scopes.map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <Button disabled={requesting} onClick={() => void request()}>
            {requesting ? "Preparing…" : "Prepare JSON export"}
          </Button>
        </div>
        {message && (
          <p role="status" className="mt-3 text-sm">
            {message}
          </p>
        )}
      </SettingsCard>
      <SettingsCard
        title="Recent exports"
        description="Each download is a snapshot from the time it was prepared."
      >
        {exports.isLoading && <p role="status">Loading exports…</p>}
        {exports.isError && (
          <div role="alert">
            <p>We couldn't load exports.</p>
            <Button onClick={() => void exports.refetch()} variant="outline">
              Try again
            </Button>
          </div>
        )}
        {exports.isSuccess && exports.data.length === 0 && (
          <p className="text-sm text-muted-foreground">No exports yet.</p>
        )}
        <ul className="divide-y divide-border">
          {(exports.data ?? []).map((item) => (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
              <div>
                <p className="text-sm font-medium">
                  {scopes.find(([id]) => id === item.scope)?.[1] ?? item.scope}
                </p>
                <p className="text-xs text-muted-foreground">
                  {new Date(item.created_at).toLocaleString()} · {item.status}
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                disabled={item.status !== "ready" || !item.content}
                onClick={() => download(item)}
              >
                Download
              </Button>
            </li>
          ))}
        </ul>
      </SettingsCard>
    </div>
  );
}
