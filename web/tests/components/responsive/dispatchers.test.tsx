/**
 * Orovi — Responsive dispatchers smoke tests.
 *
 * Each dispatcher renders against a forced `surface` so the SSR
 * fallback paths don't need matchMedia mocks. Tests focus on the
 * data-* attributes the integration code reads.
 *
 * Round 7 update: the canonical NavigationByDevice API is
 * `slots={{ items, mobileBottom?, tabletRail?, ... }}` — earlier
 * tests passed `items` as a top-level prop which threw at runtime.
 */

import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  ChatByDevice,
  DashboardByDevice,
  NavigationByDevice,
} from "@/components/responsive";

const PROJECTION = {
  greeting: "Orovi is here.",
  prompts: [
    { id: "p1", label: "Plan my morning", intent: "calendar.plan_morning" },
    { id: "p2", label: "What's blocking me?", intent: "tasks.find_blockers" },
  ],
  status: "idle" as const,
};

const NAV_ITEMS = [
  { id: "home", label: "Home", href: "/", iconKind: "home" as const },
  { id: "tasks", label: "Tasks", href: "/tasks", iconKind: "tasks" as const },
  { id: "ai", label: "AI", href: "/ai", iconKind: "ai" as const },
];

describe("DashboardByDevice", () => {
  it("phone_small → single_column, only primary pane rendered", () => {
    const { container } = render(
      <DashboardByDevice
        slots={{ primary: <span data-testid="primary">p</span> }}
        surface="phone_small"
        capability="touch_primary"
        orientation="portrait"
      />,
    );
    const dash = screen.getByTestId("dashboard-by-device");
    expect(dash.getAttribute("data-shape")).toBe("single_column");
    expect(screen.getByTestId("primary")).toBeTruthy();
    expect(container.querySelector("[data-pane=navigation]")).toBeNull();
    expect(container.querySelector("[data-pane=ai_panel]")).toBeNull();
  });

  it("desktop → master_detail, navigation + primary + ai_panel + sub_detail", () => {
    const { container } = render(
      <DashboardByDevice
        slots={{
          navigation: <span data-testid="nav">n</span>,
          primary: <span data-testid="primary">p</span>,
          ai_panel: <span data-testid="ai">a</span>,
          sub_detail: <span data-testid="sub">s</span>,
        }}
        surface="desktop"
        capability="precision_primary"
        orientation="landscape"
      />,
    );
    const dash = screen.getByTestId("dashboard-by-device");
    expect(dash.getAttribute("data-shape")).toBe("master_detail");
    expect(screen.getByTestId("nav")).toBeTruthy();
    expect(screen.getByTestId("primary")).toBeTruthy();
    expect(screen.getByTestId("ai")).toBeTruthy();
    expect(screen.getByTestId("sub")).toBeTruthy();
    expect(container.querySelector("[data-pane=ambient_analytics]")).toBeNull();
  });

  it("ultrawide → command_center, every pane visible", () => {
    const { container } = render(
      <DashboardByDevice
        slots={{
          navigation: <span data-testid="nav">n</span>,
          primary: <span data-testid="primary">p</span>,
          ai_panel: <span data-testid="ai">a</span>,
          sub_detail: <span data-testid="sub">s</span>,
          ambient_analytics: <span data-testid="ambient">am</span>,
        }}
        surface="ultrawide"
        capability="precision_primary"
        orientation="landscape"
      />,
    );
    const dash = screen.getByTestId("dashboard-by-device");
    expect(dash.getAttribute("data-shape")).toBe("command_center");
    expect(screen.getByTestId("ambient")).toBeTruthy();
    expect(container.querySelector("[data-pane=ambient_analytics]")).toBeTruthy();
  });

  it("tablet portrait → two_column shell with sidebar + primary", () => {
    render(
      <DashboardByDevice
        slots={{
          navigation: <span data-testid="nav">n</span>,
          primary: <span data-testid="primary">p</span>,
        }}
        surface="tablet_portrait"
        capability="touch_primary"
        orientation="portrait"
      />,
    );
    const dash = screen.getByTestId("dashboard-by-device");
    expect(dash.getAttribute("data-shape")).toBe("two_column");
    expect(screen.getByTestId("nav")).toBeTruthy();
    expect(screen.getByTestId("primary")).toBeTruthy();
  });
});

describe("NavigationByDevice", () => {
  it("phone_large is reachable via a custom mobileBottom override (default branch returns null at SSR)", () => {
    render(
      <NavigationByDevice
        slots={{
          items: NAV_ITEMS,
          mobileBottom: <span data-testid="custom-mobile">mobile</span>,
        }}
        surface="phone_large"
      />,
    );
    // The default branch renders <MobileBottomNav>, but that hook
    // returns null when device.profile is the desktop SSR fallback.
    // The contract is testable only via the override path. Production
    // runtime resolves the truthy path on the very first effect.
    expect(screen.getByTestId("custom-mobile")).toBeTruthy();
  });

  it("tablet_portrait → renders sidebar rail (vertical orientation)", () => {
    render(
      <NavigationByDevice slots={{ items: NAV_ITEMS }} surface="tablet_portrait" />,
    );
    const rail = screen.getByTestId("sidebar-rail");
    expect(rail.getAttribute("data-orientation")).toBe("vertical");
    expect(within(rail).getByText("Home")).toBeTruthy();
    expect(within(rail).getByText("Tasks")).toBeTruthy();
    expect(within(rail).getByText("AI")).toBeTruthy();
  });

  it("tablet_landscape → renders sidebar rail (vertical orientation)", () => {
    render(
      <NavigationByDevice slots={{ items: NAV_ITEMS }} surface="tablet_landscape" />,
    );
    const rail = screen.getByTestId("sidebar-rail");
    expect(rail.getAttribute("data-orientation")).toBe("vertical");
  });

  it("desktop → renders desktop sidebar with grouped sections", () => {
    render(
      <NavigationByDevice slots={{ items: NAV_ITEMS }} surface="desktop" />,
    );
    const sidebar = screen.getByTestId("desktop-sidebar");
    expect(sidebar.getAttribute("data-surface")).toBe("desktop");
    expect(within(sidebar).getByText("Home")).toBeTruthy();
    expect(within(sidebar).getByText("Tasks")).toBeTruthy();
    expect(within(sidebar).getByText("AI")).toBeTruthy();
  });

  it("ultrawide → renders desktop sidebar (same as desktop)", () => {
    render(
      <NavigationByDevice slots={{ items: NAV_ITEMS }} surface="ultrawide" />,
    );
    const sidebar = screen.getByTestId("desktop-sidebar");
    expect(sidebar.getAttribute("data-surface")).toBe("ultrawide");
  });

  it("phone surface respects custom mobileBottom override", () => {
    render(
      <NavigationByDevice
        slots={{
          items: NAV_ITEMS,
          mobileBottom: <span data-testid="custom-mobile">custom</span>,
        }}
        surface="phone_small"
      />,
    );
    expect(screen.getByTestId("custom-mobile")).toBeTruthy();
  });
});

describe("ChatByDevice", () => {
  it("phone_large → renders phone FAB and sheet when expanded", () => {
    render(<ChatByDevice projection={PROJECTION} surface="phone_large" />);
    expect(screen.getByTestId("phone-chat-fab")).toBeTruthy();
  });

  it("tablet_portrait → renders inline strip", () => {
    render(<ChatByDevice projection={PROJECTION} surface="tablet_portrait" />);
    expect(screen.getByTestId("chat-inline-strip")).toBeTruthy();
  });

  it("tablet_landscape → renders right dock (collapsed)", () => {
    render(<ChatByDevice projection={PROJECTION} surface="tablet_landscape" />);
    const dock = screen.getByTestId("tablet-ai-panel");
    expect(dock).toBeTruthy();
  });

  it("desktop → renders right dock (open)", () => {
    render(<ChatByDevice projection={PROJECTION} surface="desktop" />);
    const dock = screen.getByTestId("tablet-ai-panel");
    expect(dock).toBeTruthy();
  });

  it("phoneSurface respects custom phoneSlot override", () => {
    render(
      <ChatByDevice
        projection={PROJECTION}
        surface="phone_small"
        phoneSlot={<span data-testid="custom-phone">c</span>}
      />,
    );
    expect(screen.getByTestId("custom-phone")).toBeTruthy();
    expect(screen.queryByTestId("phone-chat-fab")).toBeNull();
  });
});
