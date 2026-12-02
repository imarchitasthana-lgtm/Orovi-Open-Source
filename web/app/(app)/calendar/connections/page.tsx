"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { apiCall } from "@/lib/api/client";
import { queryKeys } from "@/lib/api/query-keys";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Container, Section, Stack } from "@/components/layout";
import { toast } from "@/components/ui/toast-helpers";
const schema = z.object({
  providers: z.array(
    z.object({ provider: z.enum(["google", "microsoft"]), configured: z.boolean() }),
  ),
  connections: z.array(
    z.object({
      id: z.string(),
      provider: z.string(),
      status: z.string(),
      last_synced_at: z.string().nullable().optional(),
    }),
  ),
});
const names: Record<string, string> = { google: "Google Calendar", microsoft: "Microsoft Outlook" };
export default function CalendarConnectionsPage() {
  const client = useQueryClient();
  const status = useQuery({
    queryKey: ["calendar-connections"],
    queryFn: ({ signal }) => apiCall({ path: "/api/v1/calendar-connections", schema, signal }),
  });
  const connect = useMutation({
    mutationFn: (provider: string) =>
      apiCall({
        path: "/api/v1/calendar-connections/connect",
        method: "POST",
        body: { provider },
        schema: z.object({ authorization_url: z.string().url() }),
      }),
    onSuccess: (data) => {
      window.location.assign(data.authorization_url);
    },
    onError: (error) => toast.error("Couldn't connect calendar", { description: error.message }),
  });
  const action = useMutation({
    mutationFn: ({ id, remove }: { id: string; remove?: boolean }) =>
      apiCall({
        path: `/api/v1/calendar-connections/${id}${remove ? "" : "/sync"}`,
        method: remove ? "DELETE" : "POST",
        schema: z.unknown(),
      }),
    onSuccess: (_data, input) => {
      toast.success(input.remove ? "Calendar disconnected" : "Calendar synced");
      void client.invalidateQueries({ queryKey: ["calendar-connections"] });
      void client.invalidateQueries({ queryKey: queryKeys.calendar.all });
    },
    onError: (error) => toast.error("Couldn't update connection", { description: error.message }),
  });
  return (
    <Container>
      <Section>
        <Stack gap="lg">
          <PageHeader
            title="Connected calendars"
            backHref="/calendar"
            description="Import events from your primary Google or Outlook calendar to plan around your real availability."
          />
          <p className="text-sm text-muted-foreground">
            Sync is read-only and runs when you press Sync. It imports the past 30 days and next 90
            days, including recurring occurrences. Orovi doesn't edit your provider's calendar.
            Disconnecting removes imported events and stored credentials. For Outlook, also remove
            app consent in your Microsoft account to revoke provider access.
          </p>
          {status.isLoading && <p role="status">Loading connections…</p>}
          {status.error && (
            <p role="alert">
              {status.error.message} <Button onClick={() => status.refetch()}>Retry</Button>
            </p>
          )}
          {status.data?.providers.map((provider) => (
            <Card key={provider.provider}>
              <CardHeader>
                <CardTitle>{names[provider.provider]}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {!provider.configured && (
                  <p className="text-sm text-muted-foreground">
                    Not available yet. Orovi needs to finish this provider's setup.
                  </p>
                )}
                <Button
                  disabled={!provider.configured || connect.isPending || action.isPending}
                  onClick={() => connect.mutate(provider.provider)}
                >
                  Connect {names[provider.provider]}
                </Button>
                {status.data.connections
                  .filter((row) => row.provider === provider.provider)
                  .map((row) => (
                    <div key={row.id} className="space-y-2 border-t pt-3">
                      <p>
                        {row.status === "sync_failed"
                          ? "Last sync failed. Try again."
                          : "Connected"}{" "}
                        ·{" "}
                        {row.last_synced_at
                          ? `Last synced ${new Date(row.last_synced_at).toLocaleString()}`
                          : "Not synced yet"}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          disabled={action.isPending || !provider.configured}
                          onClick={() => action.mutate({ id: row.id })}
                        >
                          Sync now
                        </Button>
                        <Button
                          variant="outline"
                          disabled={action.isPending}
                          onClick={() => action.mutate({ id: row.id, remove: true })}
                        >
                          Disconnect and remove imports
                        </Button>
                      </div>
                    </div>
                  ))}
              </CardContent>
            </Card>
          ))}
        </Stack>
      </Section>
    </Container>
  );
}
