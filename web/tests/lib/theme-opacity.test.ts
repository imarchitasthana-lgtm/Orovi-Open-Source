import { describe, expect, it } from "vitest";
import postcss from "postcss";
import tailwind from "tailwindcss";
import config from "@/tailwind.config";

// Exercise the real CSS compiler: a theme variable containing a complete hex
// color must retain /10 alpha, otherwise active labels become invisible.
describe("theme color opacity", () => {
  it("preserves translucent backgrounds and borders for themed utilities", async () => {
    const result = await postcss([
      tailwind({
        ...config,
        safelist: [],
        content: [
          { raw: '<a class="bg-primary/10 text-primary border-primary/30 bg-card/60"></a>' },
        ],
      }),
    ]).process("@tailwind utilities;", { from: undefined });
    const declarations: string[] = [];
    result.root.walkDecls("background-color", (declaration) => {
      declarations.push(declaration.value);
    });
    expect(declarations).toContain(
      "color-mix(in srgb, var(--primary) calc(0.1 * 100%), transparent)",
    );
    expect(declarations).toContain("color-mix(in srgb, var(--card) calc(0.6 * 100%), transparent)");
    const borderValues: string[] = [];
    result.root.walkDecls("border-color", (declaration) => {
      borderValues.push(declaration.value);
    });
    expect(borderValues).toContain(
      "color-mix(in srgb, var(--primary) calc(0.3 * 100%), transparent)",
    );
  });
});
