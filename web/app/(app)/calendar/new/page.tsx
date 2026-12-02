"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CalendarPlus, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PageHeader } from "@/components/ui/page-header";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Container, Section, Stack } from "@/components/layout";
import { createEvent, type CalendarEventKind } from "@/lib/api/calendar";

/**
 * `/calendar/new` — create a real household event.
 *
 * The hub stores the row (`POST /api/v1/calendar/events`); on success
 * the user lands back on their week with the event visible. There is
 * no natural-language composer behind this route, so the form says
 * exactly what it does and nothing more.
 */

const KIND_OPTIONS: Array<{ value: CalendarEventKind; label: string }> = [
  { value: "meeting", label: "Meeting" },
  { value: "class", label: "Class" },
  { value: "school_work", label: "School work" },
  { value: "appointment", label: "Appointment" },
  { value: "personal", label: "Personal" },
  { value: "reminder", label: "Reminder" },
  { value: "blocked", label: "Focus block" },
];

function toIso(date: string, time: string): string {
  return new Date(`${date}T${time}`).toISOString();
}

export default function CalendarNewPage() {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [kind, setKind] = useState<CalendarEventKind>("personal");
  const [location, setLocation] = useState("");
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("10:00");
  const [allDay, setAllDay] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    if (!title.trim()) {
      setFormError("Give the event a title.");
      return;
    }
    if (!date) {
      setFormError("Pick a date.");
      return;
    }
    if (!allDay && endTime <= startTime) {
      setFormError("The end time must be after the start time.");
      return;
    }

    setSubmitting(true);
    try {
      await createEvent({
        title: title.trim(),
        description: description.trim() ? description.trim() : null,
        kind,
        location: location.trim() ? location.trim() : null,
        start_at: allDay ? toIso(date, "00:00") : toIso(date, startTime),
        end_at: allDay ? toIso(date, "23:59") : toIso(date, endTime),
        all_day: allDay,
      });
      router.push("/calendar");
    } catch {
      setFormError("We couldn't save the event. Check your connection and try again.");
      setSubmitting(false);
    }
  }

  return (
    <Container>
      <Section density="comfortable">
        <Stack gap="lg">
          <PageHeader
            title="Create event"
            description="Adds a real event to your household calendar."
            action={
              <Button asChild variant="ghost" size="sm">
                <Link href="/calendar">
                  <ArrowLeft aria-hidden="true" className="mr-1 h-4 w-4" />
                  Back to calendar
                </Link>
              </Button>
            }
          />

          <Card className="mx-auto w-full max-w-xl">
            <CardHeader>
              <CardTitle>Event details</CardTitle>
              <CardDescription>
                Saved to the household calendar; Orovi plans around it.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                <div className="space-y-2">
                  <Label htmlFor="event-title">Title</Label>
                  <Input
                    id="event-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Dentist appointment"
                    maxLength={200}
                    required
                  />
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="event-date">Date</Label>
                    <Input
                      id="event-date"
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="event-kind">Type</Label>
                    <Select value={kind} onValueChange={(v) => setKind(v as CalendarEventKind)}>
                      <SelectTrigger id="event-kind" aria-label="Event type">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {KIND_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={allDay}
                    onChange={(e) => setAllDay(e.target.checked)}
                    className="h-4 w-4 rounded border-border"
                  />
                  All day
                </label>

                {!allDay ? (
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="event-start">Starts</Label>
                      <Input
                        id="event-start"
                        type="time"
                        value={startTime}
                        onChange={(e) => setStartTime(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="event-end">Ends</Label>
                      <Input
                        id="event-end"
                        type="time"
                        value={endTime}
                        onChange={(e) => setEndTime(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                ) : null}

                <div className="space-y-2">
                  <Label htmlFor="event-location">Location (optional)</Label>
                  <Input
                    id="event-location"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Pearle Vision, Room 4B, Zoom…"
                    maxLength={200}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="event-description">Notes (optional)</Label>
                  <Input
                    id="event-description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Bring insurance card"
                    maxLength={800}
                  />
                </div>

                {formError ? (
                  <p role="alert" className="text-sm text-destructive">
                    {formError}
                  </p>
                ) : null}

                <div className="flex items-center justify-end gap-3">
                  <Button asChild variant="ghost" type="button">
                    <Link href="/calendar">Cancel</Link>
                  </Button>
                  <Button type="submit" disabled={submitting}>
                    {submitting ? (
                      <Loader2 aria-hidden="true" className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <CalendarPlus aria-hidden="true" className="mr-2 h-4 w-4" />
                    )}
                    {submitting ? "Saving…" : "Save event"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </Stack>
      </Section>
    </Container>
  );
}
