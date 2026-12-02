import type { SearchHit } from "./search";

/**
 * Orovi — Search preview metadata contract.
 *
 * The backend will eventually provide a dedicated preview endpoint
 * (see B-95). Until then, the frontend derives a realistic preview
 * from the hit metadata so the preview panel has data to render.
 */

export interface SearchPreviewField {
  label: string;
  value: string;
}

export interface SearchPreviewDetails {
  title: string;
  category: string;
  description: string;
  fields: SearchPreviewField[];
}

/**
 * Return a lightweight preview summary for a search hit.
 *
 * This is a frontend-only convenience while the backend preview
 * endpoint is not yet available. The real endpoint should accept
 * `{ id, category }` and return a similar shape.
 */
export function getPreviewDetails(hit: SearchHit): SearchPreviewDetails {
  const base = {
    title: hit.title,
    category: hit.category,
    description: hit.preview ?? "",
    fields: [] as SearchPreviewField[],
  };

  switch (hit.category) {
    case "Tasks":
      return {
        ...base,
        fields: [
          { label: "Status", value: hit.status ?? "No status" },
          { label: "Project", value: hit.breadcrumbs?.[1] ?? "Personal" },
          { label: "Updated", value: formatDate(hit.lastUpdated) },
        ],
      };
    case "Projects":
      return {
        ...base,
        fields: [
          { label: "Status", value: hit.status ?? "Active" },
          { label: "Updated", value: formatDate(hit.lastUpdated) },
        ],
      };
    case "Goals":
      return {
        ...base,
        fields: [
          { label: "Status", value: hit.status ?? "On track" },
          { label: "Deadline", value: "Dec 31, 2026" },
          { label: "Updated", value: formatDate(hit.lastUpdated) },
        ],
      };
    case "Journal":
      return {
        ...base,
        fields: [
          { label: "Date", value: hit.subtitle ?? formatDate(hit.lastUpdated) },
          { label: "Updated", value: formatDate(hit.lastUpdated) },
        ],
      };
    case "Reading":
      return {
        ...base,
        fields: [
          { label: "Author", value: hit.subtitle ?? "Unknown" },
          { label: "Status", value: hit.status ?? "Reading" },
          { label: "Updated", value: formatDate(hit.lastUpdated) },
        ],
      };
    case "Statistics":
      return {
        ...base,
        fields: [
          { label: "Period", value: "Weekly" },
          { label: "Updated", value: formatDate(hit.lastUpdated) },
        ],
      };
    case "AI Chats":
      return {
        ...base,
        fields: [
          { label: "Last message", value: formatDate(hit.lastUpdated) },
        ],
      };
    case "Settings":
      return {
        ...base,
        fields: [
          { label: "Section", value: hit.breadcrumbs?.[0] ?? "General" },
          { label: "Updated", value: formatDate(hit.lastUpdated) },
        ],
      };
    default:
      return {
        ...base,
        fields: [{ label: "Updated", value: formatDate(hit.lastUpdated) }],
      };
  }
}

function formatDate(value?: string): string {
  if (!value) return "—";
  try {
    return new Intl.DateTimeFormat(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(new Date(value));
  } catch {
    return value;
  }
}
