import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient } from "@tanstack/react-query";

import { JournalSearch } from "@/app/(app)/journal/components/journal-search";
import { Wrapper } from "@/tests/wrapper";
import { queryKeys } from "@/lib/api/query-keys";

describe("JournalSearch", () => {
  it("shows a prompt when no query is present", () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <Wrapper client={client}>
        <JournalSearch initialQuery="" />
      </Wrapper>,
    );

    expect(screen.getByText("Search your journal")).toBeInTheDocument();
  });

  it("renders hits and highlights matching tokens", () => {
    const query = "running";
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    client.setQueryData(queryKeys.journal.search(query), {
      query,
      hits: [
        {
          entry_id: "550e8400-e29b-41d4-a716-446655440004",
          date: "2026-07-28",
          snippet: "Started <<running>> again this morning.",
          score: -3.45,
          tags: ["habit"],
          entry_metadata: null,
        },
      ],
    });

    render(
      <Wrapper client={client}>
        <JournalSearch initialQuery={query} />
      </Wrapper>,
    );

    expect(screen.getByText("1 result for “running”")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Jul 28, 2026/i })).toHaveAttribute(
      "href",
      "/journal/550e8400-e29b-41d4-a716-446655440004",
    );
    expect(screen.getByText((_, element) => element?.tagName.toLowerCase() === "mark" && element.textContent === "running")).toBeInTheDocument();
  });

  it("shows recent searches from localStorage", () => {
    localStorage.setItem("orovi:journal:recent-searches", JSON.stringify(["morning", "running"]));

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <Wrapper client={client}>
        <JournalSearch initialQuery="" />
      </Wrapper>,
    );

    expect(screen.getByText("Recent searches")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "morning" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "running" })).toBeInTheDocument();
  });

  it("renders available tags as filters", () => {
    const query = "running";
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    client.setQueryData(queryKeys.journal.search(query), {
      query,
      hits: [
        {
          entry_id: "550e8400-e29b-41d4-a716-446655440004",
          date: "2026-07-28",
          snippet: "Started <<running>> again this morning.",
          score: -3.45,
          tags: ["habit", "health"],
          entry_metadata: null,
        },
      ],
    });

    render(
      <Wrapper client={client}>
        <JournalSearch initialQuery={query} />
      </Wrapper>,
    );

    expect(screen.getByRole("button", { name: "habit" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "health" })).toBeInTheDocument();
  });
});
