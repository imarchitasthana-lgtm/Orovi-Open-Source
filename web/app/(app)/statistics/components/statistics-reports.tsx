"use client";

import { CalendarDays, CalendarRange, Calendar } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Grid } from "@/components/layout";
import type { StatisticsOverview } from "@/lib/api/statistics";

interface StatisticsReportsProps {
  data: StatisticsOverview;
}

/**
 * Statistics reports panel.
 *
 * Placeholder surface for weekly, monthly, and yearly reports. The backend
 * does not yet expose `/api/v1/statistics/reports`, so the cards show
 * high-level placeholders and explain that report generation will move to the
 * server once the endpoint is available.
 */
export function StatisticsReports({ data }: StatisticsReportsProps) {
  return (
    <Grid cols={[1, 1, 3]} gap="md">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <CalendarDays aria-hidden="true" className="h-4 w-4 text-muted-foreground" />
            <CardTitle className="text-sm font-medium">Weekly Report</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-2xl font-bold">{data.tasks.completed}</p>
          <p className="text-xs text-muted-foreground">Tasks completed (selected period)</p>
          <p className="mt-2 text-xs text-muted-foreground">
            Full weekly summaries require backend report generation.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <CalendarRange aria-hidden="true" className="h-4 w-4 text-muted-foreground" />
            <CardTitle className="text-sm font-medium">Monthly Report</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-2xl font-bold">{data.journal.entries_count}</p>
          <p className="text-xs text-muted-foreground">Journal entries (selected period)</p>
          <p className="mt-2 text-xs text-muted-foreground">
            Monthly aggregations will be served by the analytics API.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Calendar aria-hidden="true" className="h-4 w-4 text-muted-foreground" />
            <CardTitle className="text-sm font-medium">Yearly Report</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-2xl font-bold">{data.reading.books_finished}</p>
          <p className="text-xs text-muted-foreground">Books finished (selected period)</p>
          <p className="mt-2 text-xs text-muted-foreground">
            Year-over-year comparisons need backend historical data.
          </p>
        </CardContent>
      </Card>
    </Grid>
  );
}
