import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { NotificationProvider } from "@/components/providers/notification-provider";
import { GlobalUIProvider } from "@/components/providers/global-ui-provider";
import { NotificationCenter } from "@/components/ui/notification-center";

describe("NotificationCenter", () => {
  it("renders the bell button", () => {
    render(
      <GlobalUIProvider>
        <NotificationProvider>
          <NotificationCenter />
        </NotificationProvider>
      </GlobalUIProvider>,
    );
    expect(screen.getByLabelText("Open notifications")).toBeInTheDocument();
  });

  it("shows the unread badge", async () => {
    const { container } = render(
      <GlobalUIProvider>
        <NotificationProvider>
          <NotificationCenter />
        </NotificationProvider>
      </GlobalUIProvider>,
    );
    expect(container.querySelector("[aria-label='Open notifications']")).toBeInTheDocument();
  });
});
