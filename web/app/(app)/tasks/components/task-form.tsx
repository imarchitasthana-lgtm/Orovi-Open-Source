"use client";

import { useCallback, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { InlineError } from "@/components/ui/inline-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toLocalDateTimeInput } from "@/lib/utils/tasks";
import type { Task, TaskPriority, TaskStatus } from "@/lib/api/tasks";

export interface TaskFormData {
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  deadline: string;
  estimated_minutes: string;
  recurrence_freq: string;
  recurrence_timezone: string;
}

export interface TaskFormProps {
  task?: Task;
  onSubmit: (data: TaskFormData) => void;
  onCancel?: () => void;
  submitLabel?: string;
  loading?: boolean;
}

const priorities: TaskPriority[] = ["low", "medium", "high"];
const statuses: TaskStatus[] = ["pending", "in_progress", "completed", "archived"];

function validateForm(data: TaskFormData): Record<keyof TaskFormData, string | undefined> {
  const errors = {} as Record<keyof TaskFormData, string | undefined>;
  const title = data.title.trim();

  if (title.length === 0) {
    errors.title = "Title is required.";
  } else if (title.length > 200) {
    errors.title = "Title must be 200 characters or fewer.";
  }

  if (data.deadline) {
    const date = new Date(data.deadline);
    if (Number.isNaN(date.getTime())) {
      errors.deadline = "Please choose a valid date and time.";
    }
  }

  if (data.recurrence_freq !== "none" && !data.deadline)
    errors.deadline = "Choose a deadline for this recurring task.";
  if (data.recurrence_freq !== "none") {
    try {
      new Intl.DateTimeFormat("en", { timeZone: data.recurrence_timezone }).format();
    } catch {
      errors.recurrence_timezone = "Choose a valid timezone, such as America/New_York.";
    }
  }
  if (data.estimated_minutes) {
    const minutes = Number(data.estimated_minutes);
    if (Number.isNaN(minutes) || minutes < 0 || !Number.isInteger(minutes)) {
      errors.estimated_minutes = "Estimate must be a whole number of minutes.";
    }
  }

  return errors;
}

export function TaskForm({
  task,
  onSubmit,
  onCancel,
  submitLabel = "Save",
  loading = false,
}: TaskFormProps) {
  const [formData, setFormData] = useState<TaskFormData>({
    title: task?.title ?? "",
    description: task?.description ?? "",
    priority: task?.priority ?? "medium",
    status: task?.status ?? "pending",
    deadline: task?.deadline ? toLocalDateTimeInput(task.deadline) : "",
    estimated_minutes: task?.estimated_minutes?.toString() ?? "",
    recurrence_freq: task?.recurrence_freq ?? "none",
    recurrence_timezone:
      task?.recurrence_timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone ?? "UTC",
  });
  const [touched, setTouched] = useState<Partial<Record<keyof TaskFormData, boolean>>>({});

  const errors = useMemo(() => validateForm(formData), [formData]);

  const updateField = useCallback(
    <K extends keyof TaskFormData>(field: K, value: TaskFormData[K]) => {
      setFormData((prev) => ({ ...prev, [field]: value }));
      setTouched((prev) => ({ ...prev, [field]: true }));
    },
    [],
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({
      title: true,
      description: true,
      priority: true,
      status: true,
      deadline: true,
      estimated_minutes: true,
      recurrence_freq: true,
      recurrence_timezone: true,
    });
    if (Object.values(errors).some(Boolean)) return;
    onSubmit(formData);
  };

  const canSubmit = useMemo(
    () => !Object.values(errors).some(Boolean) && formData.title.trim().length > 0,
    [errors, formData.title],
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-6" aria-busy={loading}>
      <div className="space-y-2">
        <Label htmlFor="title">Title</Label>
        <Input
          id="title"
          value={formData.title}
          onChange={(e) => updateField("title", e.target.value)}
          placeholder="What needs to be done?"
          disabled={loading}
          required
          aria-invalid={touched.title && Boolean(errors.title) ? "true" : "false"}
          aria-describedby={touched.title && errors.title ? "title-error" : undefined}
        />
        {touched.title && errors.title ? (
          <InlineError message={errors.title} fieldId="title" />
        ) : null}
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          value={formData.description}
          onChange={(e) => updateField("description", e.target.value)}
          placeholder="Add context, links, or notes..."
          disabled={loading}
          rows={4}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="priority">Priority</Label>
          <Select
            value={formData.priority}
            onValueChange={(value) => updateField("priority", value as TaskPriority)}
            disabled={loading}
          >
            <SelectTrigger id="priority">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {priorities.map((p) => (
                <SelectItem key={p} value={p}>
                  {p.charAt(0).toUpperCase() + p.slice(1)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="status">Status</Label>
          <Select
            value={formData.status}
            onValueChange={(value) => updateField("status", value as TaskStatus)}
            disabled={loading}
          >
            <SelectTrigger id="status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {statuses.map((s) => (
                <SelectItem key={s} value={s}>
                  {s.replace("_", " ").replace(/\b\w/g, (c) => c.toUpperCase())}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="deadline">Deadline</Label>
          <Input
            id="deadline"
            type="datetime-local"
            value={formData.deadline}
            onChange={(e) => updateField("deadline", e.target.value)}
            disabled={loading}
            aria-invalid={touched.deadline && Boolean(errors.deadline) ? "true" : "false"}
            aria-describedby={touched.deadline && errors.deadline ? "deadline-error" : undefined}
          />
          {touched.deadline && errors.deadline ? (
            <InlineError message={errors.deadline} fieldId="deadline" />
          ) : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="estimated_minutes">Estimated minutes</Label>
          <Input
            id="estimated_minutes"
            type="number"
            min={0}
            value={formData.estimated_minutes}
            onChange={(e) => updateField("estimated_minutes", e.target.value)}
            placeholder="30"
            disabled={loading}
            aria-invalid={
              touched.estimated_minutes && Boolean(errors.estimated_minutes) ? "true" : "false"
            }
            aria-describedby={
              touched.estimated_minutes && errors.estimated_minutes
                ? "estimated_minutes-error"
                : undefined
            }
          />
          {touched.estimated_minutes && errors.estimated_minutes ? (
            <InlineError message={errors.estimated_minutes} fieldId="estimated_minutes" />
          ) : null}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="recurrence">Repeat</Label>
          <select
            id="recurrence"
            className="h-10 w-full rounded-md border bg-background px-3"
            value={formData.recurrence_freq}
            disabled={loading}
            onChange={(e) => updateField("recurrence_freq", e.target.value)}
          >
            {[
              ["none", "Never"],
              ["daily", "Daily"],
              ["weekly", "Weekly"],
              ["monthly", "Monthly"],
            ].map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        {formData.recurrence_freq !== "none" && (
          <div className="space-y-2">
            <Label htmlFor="recurrence-timezone">Repeat timezone</Label>
            <Input
              id="recurrence-timezone"
              value={formData.recurrence_timezone}
              disabled={loading}
              onChange={(e) => updateField("recurrence_timezone", e.target.value)}
              aria-invalid={Boolean(errors.recurrence_timezone)}
            />
            {errors.recurrence_timezone && (
              <InlineError message={errors.recurrence_timezone} fieldId="recurrence-timezone" />
            )}
          </div>
        )}
      </div>
      {formData.recurrence_freq !== "none" && (
        <p className="text-sm text-muted-foreground">
          Completing this task creates the next occurrence with a fresh checklist. Dates advance
          from the scheduled deadline. Monthly tasks return to their original day when possible.
        </p>
      )}

      <div className="flex items-center justify-end gap-3 pt-2">
        {onCancel ? (
          <Button type="button" variant="secondary" onClick={onCancel} disabled={loading}>
            Cancel
          </Button>
        ) : null}
        <Button type="submit" disabled={loading || !canSubmit}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
