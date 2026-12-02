import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

describe("Accordion", () => {
  it("toggles content when trigger is clicked", async () => {
    render(
      <Accordion type="single" collapsible defaultValue="one">
        <AccordionItem value="one">
          <AccordionTrigger>First</AccordionTrigger>
          <AccordionContent>First content</AccordionContent>
        </AccordionItem>
        <AccordionItem value="two">
          <AccordionTrigger>Second</AccordionTrigger>
          <AccordionContent>Second content</AccordionContent>
        </AccordionItem>
      </Accordion>,
    );

    expect(screen.getByText("First content")).toBeVisible();
    expect(screen.queryByText("Second content")).not.toBeInTheDocument();

    await userEvent.click(screen.getByText("Second"));
    expect(await screen.findByText("Second content")).toBeInTheDocument();
  });
});
