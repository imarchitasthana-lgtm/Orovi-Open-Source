/**
 * Orovi — Responsive primitives smoke tests.
 *
 * Mounts each primitive with a forced `surface` override so the
 * SSR-safe fallback paths don't need a matchMedia mock. The data-*
 * attributes the dispatchers read are prominently asserted so the
 * contracts are easy to scan.
 *
 * Round 13 rewrite: InlineCluster's gap rule flipped — touch now
 * gets LOOSE gap, precision gets TIGHT. The tests pin that
 * contract so future drift is caught immediately.
 */

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  AdaptiveGrid,
  CascadingStack,
  DeviceSwitch,
  InlineCluster,
  ResponsiveCard,
  ResponsiveTable,
} from "@/components/responsive";
import type { DeviceSurfaceProfile } from "@/lib/responsive";

describe("AdaptiveGrid", () => {
  it("renders 1 column on phone_small", () => {
    render(
      <AdaptiveGrid surface="phone_small">
        <div>a</div>
        <div>b</div>
      </AdaptiveGrid>,
    );
    const grid = screen.getByTestId("adaptive-grid");
    expect(grid.getAttribute("data-surface")).toBe("phone_small");
    expect(grid.getAttribute("data-cols")).toBe("1");
    expect(grid.className).toContain("grid-cols-1");
  });

  it("renders 3 columns on laptop", () => {
    render(
      <AdaptiveGrid surface="laptop" minColumns={3} maxColumns={3}>
        <div>a</div>
        <div>b</div>
        <div>c</div>
      </AdaptiveGrid>,
    );
    const grid = screen.getByTestId("adaptive-grid");
    expect(grid.getAttribute("data-cols")).toBe("3");
    expect(grid.className).toContain("grid-cols-3");
  });

  it("renders 5 columns on ultrawide", () => {
    render(
      <AdaptiveGrid surface="ultrawide" minColumns={5} maxColumns={5}>
        <div>a</div>
        <div>b</div>
        <div>c</div>
        <div>d</div>
        <div>e</div>
      </AdaptiveGrid>,
    );
    const grid = screen.getByTestId("adaptive-grid");
    expect(grid.getAttribute("data-cols")).toBe("5");
    expect(grid.className).toContain("grid-cols-5");
  });

  it("clamps to the maxColumns bound", () => {
    render(
      <AdaptiveGrid surface="ultrawide" minColumns={2} maxColumns={3}>
        <div>a</div>
      </AdaptiveGrid>,
    );
    const grid = screen.getByTestId("adaptive-grid");
    expect(grid.getAttribute("data-cols")).toBe("3");
  });

  it("clamps to the minColumns bound", () => {
    render(
      <AdaptiveGrid surface="phone_small" minColumns={2} maxColumns={3}>
        <div>a</div>
      </AdaptiveGrid>,
    );
    const grid = screen.getByTestId("adaptive-grid");
    expect(grid.getAttribute("data-cols")).toBe("2");
  });

  it("renders nothing without children, but still emits the surface data attribute", () => {
    render(<AdaptiveGrid surface="laptop" />);
    const grid = screen.getByTestId("adaptive-grid");
    expect(grid.getAttribute("data-surface")).toBe("laptop");
    expect(grid.children.length).toBe(0);
  });
});

describe("CascadingStack", () => {
  it("stacks vertically on phone portrait", () => {
    render(
      <CascadingStack surface="phone_large" profile="mobile" orientation="portrait">
        <div>a</div>
        <div>b</div>
      </CascadingStack>,
    );
    const stack = screen.getByTestId("cascading-stack");
    expect(stack.getAttribute("data-direction")).toBe("vertical");
    expect(stack.className).toContain("flex-col");
  });

  it("flows horizontally on tablet landscape", () => {
    render(
      <CascadingStack surface="tablet_landscape" profile="tablet" orientation="landscape">
        <div>a</div>
        <div>b</div>
      </CascadingStack>,
    );
    const stack = screen.getByTestId("cascading-stack");
    expect(stack.getAttribute("data-direction")).toBe("horizontal");
    expect(stack.className).toContain("flex-row");
  });

  it("flows horizontally on phone landscape (override rule)", () => {
    render(
      <CascadingStack surface="phone_large" profile="mobile" orientation="landscape">
        <div>a</div>
        <div>b</div>
      </CascadingStack>,
    );
    const stack = screen.getByTestId("cascading-stack");
    expect(stack.getAttribute("data-direction")).toBe("horizontal");
  });

  it("honors gap tokens", () => {
    render(
      <CascadingStack surface="tablet_landscape" profile="tablet" orientation="landscape" gap="xl">
        <div>a</div>
      </CascadingStack>,
    );
    const stack = screen.getByTestId("cascading-stack");
    expect(stack.className).toContain("gap-8");
  });
});

describe("ResponsiveCard", () => {
  it("applies compact padding on phone_small", () => {
    render(
      <ResponsiveCard surface="phone_small">
        <p>Today</p>
      </ResponsiveCard>,
    );
    const card = screen.getByTestId("responsive-card");
    expect(card.getAttribute("data-surface")).toBe("phone_small");
    expect(card.getAttribute("data-size")).toBe("compact");
    expect(card.className).toContain("p-3");
  });

  it("applies standard padding on tablet_landscape", () => {
    render(
      <ResponsiveCard surface="tablet_landscape">
        <p>Today</p>
      </ResponsiveCard>,
    );
    const card = screen.getByTestId("responsive-card");
    expect(card.getAttribute("data-size")).toBe("standard");
    expect(card.className).toContain("p-5");
  });

  it("applies hero padding on ultrawide", () => {
    render(
      <ResponsiveCard surface="ultrawide">
        <p>Today</p>
      </ResponsiveCard>,
    );
    const card = screen.getByTestId("responsive-card");
    expect(card.getAttribute("data-size")).toBe("hero");
    expect(card.className).toContain("p-6");
  });

  it("explicit size overrides the surface-driven default", () => {
    render(
      <ResponsiveCard surface="phone_small" size="hero">
        <p>Today</p>
      </ResponsiveCard>,
    );
    const card = screen.getByTestId("responsive-card");
    expect(card.getAttribute("data-size")).toBe("hero");
  });
});

describe("ResponsiveTable", () => {
  type Row = { id: string; name: string; date: string };

  const columns = [
    { key: "name", label: "Name", value: (r: Row) => r.name },
    { key: "date", label: "Date", value: (r: Row) => r.date, include_when_compact: true },
    { key: "secret", label: "Secret", value: (r: Row) => "—", include_when_compact: false },
  ] as const;

  const rows: Row[] = [
    { id: "1", name: "Alice", date: "2026-08-12" },
    { id: "2", name: "Bob", date: "2026-08-11" },
  ];

  it("renders compact card-list on phone (touch)", () => {
    render(
      <ResponsiveTable
        columns={columns as unknown as Parameters<typeof ResponsiveTable>[0]["columns"]}
        rows={rows}
        rowKey={(r: Row) => r.id}
        surface="phone_large"
      />,
    );
    expect(screen.getByTestId("responsive-table-compact")).toBeTruthy();
    expect(screen.queryByTestId("responsive-table-full")).toBeNull();
  });

  it("renders full table on desktop", () => {
    render(
      <ResponsiveTable
        columns={columns as unknown as Parameters<typeof ResponsiveTable>[0]["columns"]}
        rows={rows}
        rowKey={(r: Row) => r.id}
        surface="desktop"
      />,
    );
    expect(screen.getByTestId("responsive-table-full")).toBeTruthy();
    expect(screen.queryByTestId("responsive-table-compact")).toBeNull();
  });

  it("force= table overrides phone surface", () => {
    render(
      <ResponsiveTable
        columns={columns as unknown as Parameters<typeof ResponsiveTable>[0]["columns"]}
        rows={rows}
        rowKey={(r: Row) => r.id}
        surface="phone_small"
        force="table"
      />,
    );
    expect(screen.getByTestId("responsive-table-full")).toBeTruthy();
  });

  it("renders empty slot when zero rows", () => {
    render(
      <ResponsiveTable
        columns={columns as unknown as Parameters<typeof ResponsiveTable>[0]["columns"]}
        rows={[]}
        rowKey={(r: Row) => r.id}
        empty={<p data-testid="empty">Empty</p>}
        surface="desktop"
      />,
    );
    expect(screen.getByTestId("empty")).toBeTruthy();
  });
});

describe("DeviceSwitch", () => {
  it("renders the matching slot", () => {
    render(
      <DeviceSwitch
        surface={"phone_large" as DeviceSurfaceProfile}
        slots={{
          phone_small: <span data-testid="slot-phone-small">ph</span>,
          phone_large: <span data-testid="slot-phone-large">pl</span>,
          desktop: <span data-testid="slot-desktop">d</span>,
        }}
      />,
    );
    expect(screen.getByTestId("slot-phone-large")).toBeTruthy();
    expect(screen.queryByTestId("slot-phone-small")).toBeNull();
  });

  it("falls back through ordered slots (now leans up via tablet_landscape)", () => {
    render(
      <DeviceSwitch
        surface="phone_small"
        slots={{
          tablet_landscape: <span data-testid="slot-tablet-landscape">tl</span>,
          desktop: <span data-testid="slot-desktop">d</span>,
        }}
      />,
    );
    expect(screen.getByTestId("slot-tablet-landscape")).toBeTruthy();
  });

  it("falls back explicitly when no slot matches", () => {
    render(
      <DeviceSwitch surface="ultrawide" slots={{ fallback: <span data-testid="slot-fallback">fb</span> }} />,
    );
    expect(screen.getByTestId("slot-fallback")).toBeTruthy();
  });
});

describe("InlineCluster", () => {
  it("uses tight gap on a precision (desktop) surface at tight density", () => {
    render(
      <InlineCluster surface="desktop" density="tight">
        <span>a</span>
        <span>b</span>
      </InlineCluster>,
    );
    const cluster = screen.getByTestId("inline-cluster");
    expect(cluster.className).toContain("gap-1");
  });

  it("uses loose gap on a touch (phone) surface even at tight density", () => {
    render(
      <InlineCluster surface="phone_large" density="tight">
        <span>a</span>
        <span>b</span>
      </InlineCluster>,
    );
    const cluster = screen.getByTestId("inline-cluster");
    expect(cluster.className).toContain("gap-3");
  });

  it("uses loose gap when density is loose (any surface)", () => {
    render(
      <InlineCluster surface="desktop" density="loose">
        <span>a</span>
        <span>b</span>
      </InlineCluster>,
    );
    const cluster = screen.getByTestId("inline-cluster");
    expect(cluster.className).toContain("gap-3");
  });
});
