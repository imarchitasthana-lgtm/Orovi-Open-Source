"use client";

import { useCallback, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { InlineError } from "@/components/ui/inline-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  GOAL_AREA_LABEL,
  GOAL_AREAS,
  type GoalArea,
} from "@/lib/goals/types";
import type { GoalWire, MilestoneCreateInput } from "@/lib/api/goals";

export interface GoalFormData {
  title: string;
  description: string;
  motivation: string;
  area: GoalArea;
  custom_area_label: string;
  importance: "1" | "2" | "3" | "4" | "5";
  target_date: string;
  milestones: { title: string; target_date: string }[];
}

export interface GoalFormProps {
  goal?: GoalWire;
  onSubmit: (data: GoalFormData) => void;
  onCancel?: () => void;
  submitLabel?: string;
  loading?: boolean;
}

const IMPORTANCES = ["1", "2", "3", "4", "5"] as const;
const IMPORTANCE_LABEL: Record<(typeof IMPORTANCES)[number], string> = {
  "1": "1 — Low",
  "2": "2",
  "3": "3 — Medium",
  "4": "4",
  "5": "5 — High",
};

function toLocalInputValue(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  // Pad to a full local datetime-local value (minutes precision).
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function validateForm(data: GoalFormData): Record<keyof GoalFormData, string | undefined> {
  const errors = {} as Record<keyof GoalFormData, string | undefined>;
  const title = data.title.trim();

  if (title.length === 0) {
    errors.title = "Title is required.";
  } else if (title.length > 200) {
    errors.title = "Title must be 200 characters or fewer.";
  }

  if (data.target_date) {
    const date = new Date(data.target_date);
    if (Number.isNaN(date.getTime())) {
      errors.target_date = "Please choose a valid date and time.";
    }
  }

  if (data.area === "custom" && data.custom_area_label.trim().length === 0) {
    errors.custom_area_label = "Add a label for your custom area.";
  }

  return errors;
}

export function GoalForm({
  goal,
  onSubmit,
  onCancel,
  submitLabel = "Save",
  loading = false,
}: GoalFormProps) {
  const [formData, setFormData] = useState<GoalFormData>({
    title: goal?.title ?? "",
    description: goal?.description ?? "",
    motivation: goal?.motivation ?? "",
    area: goal?.area ?? "career",
    custom_area_label: goal?.custom_area_label ?? "",
    importance: String(goal?.importance ?? 3) as GoalFormData["importance"],
    target_date: toLocalInputValue(goal?.target_date),
    milestones:
      goal?.milestones?.map((m) => ({
        title: m.title,
        target_date: toLocalInputValue(m.target_date),
      })) ?? [],
  });
  const [touched, setTouched] = useState<Partial<Record<keyof GoalFormData, boolean>>>({});

  const errors = useMemo(() => validateForm(formData), [formData]);

  const updateField = useCallback(<K extends keyof GoalFormData>(field: K, value: GoalFormData[K]) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setTouched((prev) => ({ ...prev, [field]: true }));
  }, []);

  const updateMilestone = useCallback((index: number, field: "title" | "target_date", value: string) => {
    setFormData((prev) => ({
      ...prev,
      milestones: prev.milestones.map((m, i) => (i === index ? { ...m, [field]: value } : m)),
    }));
  }, []);

  const addMilestone = useCallback(() => {
    setFormData((prev) => ({
      ...prev,
      milestones: [...prev.milestones, { title: "", target_date: "" }],
    }));
  }, []);

  const removeMilestone = useCallback((index: number) => {
    setFormData((prev) => ({
      ...prev,
      milestones: prev.milestones.filter((_, i) => i !== index),
    }));
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({
      title: true,
      description: true,
      motivation: true,
      area: true,
      custom_area_label: true,
      importance: true,
      target_date: true,
      milestones: true,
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
          placeholder="What do you want to become better at?"
          disabled={loading}
          required
          aria-invalid={touched.title && Boolean(errors.title) ? "true" : "false"}
          aria-describedby={touched.title && errors.title ? "title-error" : undefined}
        />
        {touched.title && errors.title ? <InlineError message={errors.title} fieldId="title" /> : null}
      </div>

      <div className="space-y-2">
        <Label htmlFor="motivation">Why it matters</Label>
        <Textarea
          id="motivation"
          value={formData.motivation}
          onChange={(e) => updateField("motivation", e.target.value)}
          placeholder="The reason you'll come back to on hard days..."
          disabled={loading}
          rows={3}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          value={formData.description}
          onChange={(e) => updateField("description", e.target.value)}
          placeholder="Add context, links, or notes..."
          disabled={loading}
          rows={3}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="area">Area</Label>
          <Select
            value={formData.area}
            onValueChange={(value) => updateField("area", value as GoalArea)}
            disabled={loading}
          >
            <SelectTrigger id="area">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {GOAL_AREAS.map((area) => (
                <SelectItem key={area} value={area}>
                  {GOAL_AREA_LABEL[area]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="importance">Importance</Label>
          <Select
            value={formData.importance}
            onValueChange={(value) => updateField("importance", value as GoalFormData["importance"])}
            disabled={loading}
          >
            <SelectTrigger id="importance">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {IMPORTANCES.map((i) => (
                <SelectItem key={i} value={i}>
                  {IMPORTANCE_LABEL[i]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {formData.area === "custom" ? (
        <div className="space-y-2">
          <Label htmlFor="custom_area_label">Custom area label</Label>
          <Input
            id="custom_area_label"
            value={formData.custom_area_label}
            onChange={(e) => updateField("custom_area_label", e.target.value)}
            placeholder="e.g. Relationships"
            disabled={loading}
            aria-invalid={touched.custom_area_label && Boolean(errors.custom_area_label) ? "true" : "false"}
            aria-describedby={touched.custom_area_label && errors.custom_area_label ? "custom_area_label-error" : undefined}
          />
          {touched.custom_area_label && errors.custom_area_label ? (
            <InlineError message={errors.custom_area_label} fieldId="custom_area_label" />
          ) : null}
        </div>
      ) : null}

      <div className="space-y-2">
        <Label htmlFor="target_date">Target date</Label>
        <Input
          id="target_date"
          type="datetime-local"
          value={formData.target_date}
          onChange={(e) => updateField("target_date", e.target.value)}
          disabled={loading}
          aria-invalid={touched.target_date && Boolean(errors.target_date) ? "true" : "false"}
          aria-describedby={touched.target_date && errors.target_date ? "target_date-error" : undefined}
        />
        {touched.target_date && errors.target_date ? (
          <InlineError message={errors.target_date} fieldId="target_date" />
        ) : null}
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label htmlFor="milestones">Milestones</Label>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addMilestone}
            disabled={loading}
          >
            Add milestone
          </Button>
        </div>
        {formData.milestones.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Optional — break the goal into checkpoints so Orovi can track momentum.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {formData.milestones.map((milestone, index) => (
              <div key={index} className="flex items-start gap-3 rounded-xl border border-border/60 bg-card/40 p-3">
                <div className="flex-1 space-y-2">
                  <Input
                    value={milestone.title}
                    onChange={(e) => updateMilestone(index, "title", e.target.value)}
                    placeholder="Milestone title"
                    disabled={loading}
                    aria-label={`Milestone ${index + 1} title`}
                  />
                  <Input
                    type="datetime-local"
                    value={milestone.target_date}
                    onChange={(e) => updateMilestone(index, "target_date", e.target.value)}
                    disabled={loading}
                    aria-label={`Milestone ${index + 1} target date`}
                  />
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => removeMilestone(index)}
                  disabled={loading}
                  aria-label={`Remove milestone ${index + 1}`}
                >
                  Remove
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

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

/** Convert GoalFormData to the create-goal wire body. */
export function toGoalCreateInput(data: GoalFormData): {
  title: string;
  description: string | null;
  motivation: string | null;
  area: GoalArea;
  custom_area_label: string | null;
  importance: 1 | 2 | 3 | 4 | 5;
  target_date: string | null;
  milestones: MilestoneCreateInput[];
} {
  return {
    title: data.title.trim(),
    description: data.description.trim() || null,
    motivation: data.motivation.trim() || null,
    area: data.area,
    custom_area_label:
      data.area === "custom" && data.custom_area_label.trim()
        ? data.custom_area_label.trim()
        : null,
    importance: Number(data.importance) as 1 | 2 | 3 | 4 | 5,
    target_date: data.target_date ? new Date(data.target_date).toISOString() : null,
    milestones: data.milestones
      .filter((m) => m.title.trim().length > 0)
      .map((m, i) => ({
        title: m.title.trim(),
        target_date: m.target_date ? new Date(m.target_date).toISOString() : null,
        sort_order: i,
      })),
  };
}
