import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Drawer, DrawerContent, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";

describe("Drawer", () => {
  it("renders trigger and content", () => {
    render(
      <Drawer>
        <DrawerTrigger>Open</DrawerTrigger>
        <DrawerContent>
          <DrawerTitle>Panel</DrawerTitle>
        </DrawerContent>
      </Drawer>,
    );

    expect(screen.getByText("Open")).toBeInTheDocument();
  });
});
