#!/usr/bin/env python3
"""
Token Build Script
Generates CSS custom properties, Tailwind v4 @theme, and Tailwind v3 config
from the single source of truth: tokens.json (Design Tokens Format Module 2025.10)
"""

from __future__ import annotations

import json
import sys
from pathlib import Path
from typing import Any

ROOT = Path(__file__).parent.parent
TOKENS_FILE = ROOT / "tokens.json"
WEB_DIR = ROOT / "web"
DESKTOP_DIR = ROOT / "desktop"

# Output files
TOKENS_CSS = WEB_DIR / "app" / "tokens.generated.css"
THEME_CSS = ROOT / "theme.css"
TAILWIND_CONFIG = WEB_DIR / "tailwind.config.ts"


def load_tokens() -> dict[str, Any]:
    """Load and validate tokens.json"""
    with open(TOKENS_FILE) as f:
        data = json.load(f)

    # Validate required sections
    required = ["color", "spacing", "rounded", "typography"]
    for section in required:
        if section not in data:
            raise ValueError(f"Missing required section in tokens.json: {section}")

    return data


def format_color_value(value: dict[str, Any]) -> str:
    """Format a Design Token color value to CSS"""
    if "hex" in value:
        return value["hex"]
    # Fallback for component-based colors
    components = value.get("components", [])
    if components:
        return f"rgb({components[0]*255:.0f}, {components[1]*255:.0f}, {components[2]*255:.0f})"
    return "transparent"


def generate_css_variables(tokens: dict[str, Any]) -> str:
    """Generate CSS custom properties from tokens"""
    lines = [":root,", "[data-theme=\"dark\"] {", "  /* Dark mode (default) */"]

    # Colors
    colors = tokens.get("color", {})
    for name, value in colors.items():
        if isinstance(value, dict) and "$value" in value:
            css_value = format_color_value(value["$value"])
            css_name = name.replace(".", "-")
            lines.append(f"  --color-{css_name}: {css_value};")

    # Spacing
    spacing = tokens.get("spacing", {})
    for name, value in spacing.items():
        if isinstance(value, dict) and "$value" in value:
            val = value["$value"]
            css_value = f"{val['value']}{val['unit']}"
            lines.append(f"  --spacing-{name}: {css_value};")

    # Rounded
    rounded = tokens.get("rounded", {})
    for name, value in rounded.items():
        if isinstance(value, dict) and "$value" in value:
            val = value["$value"]
            css_value = f"{val['value']}{val['unit']}"
            lines.append(f"  --radius-{name}: {css_value};")

    # Typography - font families
    typo = tokens.get("typography", {})
    font_families = set()
    for name, value in typo.items():
        if isinstance(value, dict) and "$value" in value:
            v = value["$value"]
            if "fontFamily" in v:
                font_families.add(v["fontFamily"])

    for fam in sorted(font_families):
        css_name = fam.lower().replace(" ", "-")
        lines.append(f"  --font-{css_name}: \"{fam}\";")

    lines.append("}")
    lines.append("")

    # Light mode
    lines.append("[data-theme=\"light\"] {")
    lines.append("  /* Light mode overrides */")
    lines.append("  --color-bg-deep: #EFEBE1;")
    lines.append("  --color-bg-base: #F4F1EA;")
    lines.append("  --color-bg-surface: #EFEBE1;")
    lines.append("  --color-bg-elevated: #FAF9F6;")
    lines.append("  --color-bg-hover: #EDE9E0;")
    lines.append("  --color-bg-input: #FFFFFF;")
    lines.append("  --color-border-subtle: rgba(23,32,28,0.06);")
    lines.append("  --color-border-default: #DDE2DD;")
    lines.append("  --color-border-strong: #C8D0C8;")
    lines.append("  --color-border-accent: rgba(57,127,104,0.35);")
    lines.append("  --color-text-primary: #17201C;")
    lines.append("  --color-text-secondary: #5F6D66;")
    lines.append("  --color-text-muted: #5F6D66;")
    lines.append("  --color-text-disabled: #B4BCB6;")
    lines.append("  --color-text-on-accent: #FAF9F6;")
    lines.append("  --color-accent: #326F5B;")
    lines.append("  --color-accent-hover: #2E6B57;")
    lines.append("  --color-accent-active: #265A49;")
    lines.append("  --color-accent-light: #D8F0E6;")
    lines.append("  --color-accent-glow: rgba(57,127,104,0.15);")
    lines.append("  --color-accent-subtle: rgba(57,127,104,0.08);")
    lines.append("  --color-accent-strong: rgba(57,127,104,0.20);")
    lines.append("  --color-warning: #B08A2E;")
    lines.append("  --color-error: #B45656;")
    lines.append("  --color-error-bg: rgba(180,86,86,0.08);")
    lines.append("  --color-info: #3F6D91;")
    lines.append("  --color-info-bg: rgba(63,109,145,0.08);")
    lines.append("  --color-success: #3E8C63;")
    lines.append("  --color-success-foreground: #FFFFFF;")
    lines.append("  --color-warning-foreground: #FFFFFF;")
    lines.append("  --color-destructive: #B4565B;")
    lines.append("  --color-destructive-foreground: #FFFFFF;")
    lines.append("}")

    return "\n".join(lines)


def generate_tailwind_v4_theme(tokens: dict[str, Any]) -> str:
    """Generate Tailwind v4 @theme syntax"""
    lines = ["@theme {"]

    # Colors
    colors = tokens.get("color", {})
    color_map = {
        "bg-deep": "--color-bg-deep",
        "bg-base": "--color-bg-base",
        "bg-surface": "--color-bg-surface",
        "bg-elevated": "--color-bg-elevated",
        "bg-hover": "--color-bg-hover",
        "bg-input": "--color-bg-input",
        "border-subtle": "--color-border-subtle",
        "border-default": "--color-border-default",
        "border-strong": "--color-border-strong",
        "border-accent": "--color-border-accent",
        "text-primary": "--color-text-primary",
        "text-secondary": "--color-text-secondary",
        "text-muted": "--color-text-muted",
        "text-disabled": "--color-text-disabled",
        "text-on-accent": "--color-text-on-accent",
        "accent": "--color-accent",
        "accent-hover": "--color-accent-hover",
        "accent-active": "--color-accent-active",
        "accent-light": "--color-accent-light",
        "accent-glow": "--color-accent-glow",
        "accent-subtle": "--color-accent-subtle",
        "accent-strong": "--color-accent-strong",
        "warning": "--color-warning",
        "warning-bg": "--color-warning-bg",
        "warning-text": "--color-warning-text",
        "error": "--color-error",
        "error-bg": "--color-error-bg",
        "error-text": "--color-error-text",
        "success": "--color-success",
        "info": "--color-info",
        "info-bg": "--color-info-bg",
        "info-text": "--color-info-text",
        "light-bg": "--color-light-bg",
        "light-surface": "--color-light-surface",
        "light-border": "--color-light-border",
        "light-text-primary": "--color-light-text-primary",
        "light-text-secondary": "--color-light-text-secondary",
        "light-text-muted": "--color-light-text-muted",
        "light-accent": "--color-light-accent",
        "light-accent-soft": "--color-light-accent-soft",
    }

    for token_name, css_var in color_map.items():
        if token_name in colors:
            value = colors[token_name]
            if isinstance(value, dict) and "$value" in value:
                css_value = format_color_value(value["$value"])
                lines.append(f"  --color-{token_name}: {css_value};")

    # Spacing
    spacing = tokens.get("spacing", {})
    for name, value in spacing.items():
        if isinstance(value, dict) and "$value" in value:
            val = value["$value"]
            css_value = f"{val['value']}{val['unit']}"
            lines.append(f"  --spacing-{name}: {css_value};")

    # Rounded
    rounded = tokens.get("rounded", {})
    radius_map = {
        "sm": "--radius-sm",
        "md": "--radius-md",
        "lg": "--radius-lg",
        "xl": "--radius-xl",
        "full": "--radius-full",
    }
    for token_name, css_var in radius_map.items():
        if token_name in rounded:
            value = rounded[token_name]
            if isinstance(value, dict) and "$value" in value:
                val = value["$value"]
                css_value = f"{val['value']}{val['unit']}"
                lines.append(f"  {css_var}: {css_value};")

    # Typography
    typo = tokens.get("typography", {})
    for name, value in typo.items():
        if isinstance(value, dict) and "$value" in value:
            v = value["$value"]
            if "fontFamily" in v:
                css_name = f"--font-{name.replace('_', '-')}"
                lines.append(f"  {css_name}: \"{v['fontFamily']}\";")
            if "fontSize" in v:
                fs = v["fontSize"]
                lines.append(f"  --text-{name}: {fs['value']}{fs['unit']};")
            if "fontWeight" in v:
                lines.append(f"  --font-weight-{name}: {v['fontWeight']};")
            if "letterSpacing" in v:
                ls = v["letterSpacing"]
                lines.append(f"  --tracking-{name}: {ls['value']}{ls['unit']};")

    lines.append("}")
    return "\n".join(lines)


def generate_tailwind_v3_config(tokens: dict[str, Any]) -> str:
    """Generate Tailwind v3 config (TypeScript)"""
    colors = tokens.get("color", {})
    spacing = tokens.get("spacing", {})
    rounded = tokens.get("rounded", {})
    typo = tokens.get("typography", {})

    def get_color(name: str) -> str:
        if name in colors and isinstance(colors[name], dict) and "$value" in colors[name]:
            return format_color_value(colors[name]["$value"])
        return "transparent"

    def get_spacing(name: str) -> str:
        if name in spacing and isinstance(spacing[name], dict) and "$value" in spacing[name]:
            val = spacing[name]["$value"]
            return f"{val['value']}{val['unit']}"
        return "0px"

    def get_radius(name: str) -> str:
        if name in rounded and isinstance(rounded[name], dict) and "$value" in rounded[name]:
            val = rounded[name]["$value"]
            return f"{val['value']}{val['unit']}"
        return "0px"

    # Build color object for themeColor function
    color_entries = []
    for token_name in [
        "border", "input", "ring", "background", "foreground",
        "primary", "primary-foreground", "secondary", "secondary-foreground",
        "destructive", "destructive-foreground", "muted", "muted-foreground",
        "accent", "accent-foreground", "popover", "popover-foreground",
        "card", "card-foreground",
    ]:
        css_var = f"--{token_name.replace('-', '-')}"
        # Map to actual CSS variables
        pass

    # Simplified - we'll use the themeColor function approach
    config = '''import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

/** Keep hex/rgba theme variables compatible with Tailwind opacity modifiers. */
function themeColor(variable: string): string {
  return `color-mix(in srgb, var(${variable}) calc(<alpha-value> * 100%), transparent)`;
}

/**
 * Orovi design tokens for Tailwind v3 — maps CSS custom properties from globals.css
 * Source of truth: tokens.json (Design Tokens Format Module 2025.10)
 * GENERATED BY scripts/build-tokens.py — DO NOT EDIT MANUALLY
 */
const config: Config = {
  darkMode: ["class", '[data-theme="dark"]'],
  content: [
    "./app/**/*.{ts,tsx,mdx}",
    "./components/**/*.{ts,tsx}",
    "./hooks/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    container: {
      center: true,
      padding: "1rem",
      screens: {
        sm: "640px",
        md: "1024px",
        lg: "1280px",
        xl: "1440px",
      },
    },
    extend: {
      colors: {
        border: themeColor("--border"),
        input: themeColor("--input"),
        ring: themeColor("--ring"),
        background: themeColor("--background"),
        foreground: themeColor("--foreground"),
        primary: {
          DEFAULT: themeColor("--primary"),
          foreground: themeColor("--primary-foreground"),
        },
        secondary: {
          DEFAULT: themeColor("--muted"),
          foreground: themeColor("--muted-foreground"),
        },
        destructive: {
          DEFAULT: themeColor("--destructive"),
          foreground: themeColor("--destructive-foreground"),
          hover: themeColor("--destructive-hover"),
          active: themeColor("--destructive-active"),
        },
        error: {
          DEFAULT: themeColor("--error"),
          bg: themeColor("--error-bg"),
        },
        info: {
          DEFAULT: themeColor("--info"),
          bg: themeColor("--info-bg"),
        },
        muted: {
          DEFAULT: themeColor("--muted"),
          foreground: themeColor("--muted-foreground"),
        },
        accent: {
          DEFAULT: themeColor("--accent"),
          foreground: themeColor("--accent-foreground"),
        },
        popover: {
          DEFAULT: themeColor("--popover"),
          foreground: themeColor("--popover-foreground"),
        },
        card: {
          DEFAULT: themeColor("--card"),
          foreground: themeColor("--card-foreground"),
        },
        success: {
          DEFAULT: themeColor("--success"),
          foreground: themeColor("--success-foreground"),
        },
        warning: {
          DEFAULT: themeColor("--warning"),
          foreground: themeColor("--warning-foreground"),
        },
        focus: {
          DEFAULT: themeColor("--focus"),
          foreground: themeColor("--focus-foreground"),
        },
        "bg-deep": themeColor("--color-bg-deep"),
        "bg-base": themeColor("--color-bg-base"),
        "bg-surface": themeColor("--color-bg-surface"),
        "bg-elevated": themeColor("--color-bg-elevated"),
        "bg-hover": themeColor("--color-bg-hover"),
        "bg-input": themeColor("--color-bg-input"),
        "text-primary": themeColor("--text-primary"),
        "text-secondary": themeColor("--text-secondary"),
        "text-muted": themeColor("--text-muted"),
        "text-disabled": themeColor("--text-disabled"),
        "text-on-accent": themeColor("--text-on-accent"),
        "accent-hover": themeColor("--accent-hover"),
        "accent-active": themeColor("--accent-active"),
        "accent-light": themeColor("--accent-light"),
        "accent-glow": themeColor("--accent-glow"),
        "accent-subtle": themeColor("--accent-subtle"),
        "accent-strong": themeColor("--accent-strong"),
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
        xl: "var(--radius-lg)",
        "2xl": "var(--radius-xl)",
        full: "var(--radius-full)",
      },
      fontFamily: {
        sans: [
          "var(--font-sans)",
          "Geist Variable",
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
        mono: ["var(--font-mono)", "Geist Mono", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      fontSize: {
        "2xs": ["0.6875rem", { lineHeight: "1rem", letterSpacing: "0.025em" }],
        xs: ["0.75rem", { lineHeight: "1rem" }],
        sm: ["0.875rem", { lineHeight: "1.25rem" }],
        base: ["1rem", { lineHeight: "1.5rem" }],
        lg: ["1.125rem", { lineHeight: "1.75rem" }],
        xl: ["1.25rem", { lineHeight: "1.75rem" }],
        "2xl": ["1.5rem", { lineHeight: "2rem" }],
        "3xl": ["1.875rem", { lineHeight: "2.25rem" }],
        "4xl": ["2.25rem", { lineHeight: "2.5rem" }],
        "5xl": ["3rem", { lineHeight: "1.1", letterSpacing: "-0.02em" }],
        "6xl": ["3.75rem", { lineHeight: "1.05", letterSpacing: "-0.025em" }],
        "7xl": ["4.5rem", { lineHeight: "1.02", letterSpacing: "-0.03em" }],
        "display-xl": ["4.5rem", { lineHeight: "1.0", letterSpacing: "-0.035em" }],
        "display-lg": ["3.5rem", { lineHeight: "1.0", letterSpacing: "-0.03em" }],
        display: ["3rem", { lineHeight: "1.05", letterSpacing: "-0.025em" }],
      },
      spacing: {
        "4.5": "1.125rem",
        "5.5": "1.375rem",
        "18": "4.5rem",
      },
      boxShadow: {
        subtle: "var(--shadow-subtle)",
        card: "var(--shadow-card)",
        elevated: "var(--shadow-elevated)",
        modal: "var(--shadow-modal)",
        focus: "var(--shadow-focus)",
        elevation1: "var(--shadow-1)",
        elevation2: "var(--shadow-2)",
        elevation3: "var(--shadow-3)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        "fade-in": { from: { opacity: "0" }, to: { opacity: "1" } },
        "fade-out": { from: { opacity: "1" }, to: { opacity: "0" } },
        "slide-up": {
          from: { transform: "translateY(8px)", opacity: "0" },
          to: { transform: "translateY(0)", opacity: "1" },
        },
        "slide-down": {
          from: { transform: "translateY(-8px)", opacity: "0" },
          to: { transform: "translateY(0)", opacity: "1" },
        },
        pulse: { "0%,100%": { opacity: "1" }, "50%": { opacity: "0.7" } },
        breathe: {
          "0%,100%": { opacity: "1", transform: "scale(1)" },
          "50%": { opacity: "0.85", transform: "scale(1.02)" },
        },
        "orovi-shimmer": {
          "0%": { backgroundPosition: "200% 0" },
          "100%": { backgroundPosition: "-200% 0" },
        },
        "orovi-drift": {
          "0%,100%": { transform: "translate3d(0,0,0)" },
          "50%": { transform: "translate3d(-2%, 1%, 0)" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "fade-in": "fade-in 200ms ease-out",
        "fade-out": "fade-out 150ms ease-in",
        "slide-up": "slide-up 240ms cubic-bezier(0.4, 0, 0.2, 1)",
        "slide-down": "slide-down 240ms cubic-bezier(0.4, 0, 0.2, 1)",
        pulse: "pulse 1200ms cubic-bezier(0.4, 0, 0.6, 1) infinite",
        breathe: "breathe 6s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        shimmer: "orovi-shimmer 1500ms linear infinite",
        "orovi-drift": "orovi-drift 18s ease-in-out infinite",
      },
      transitionDuration: {
        "0": "0ms",
        "75": "75ms",
        "100": "100ms",
        "120": "120ms",
        "150": "150ms",
        "200": "200ms",
        "300": "300ms",
        "500": "500ms",
        "700": "700ms",
        "1000": "1000ms",
      },
      transitionTimingFunction: {
        standard: "cubic-bezier(0.2, 0, 0.38, 0.9)",
        emphasized: "cubic-bezier(0.05, 0.7, 0.1, 1.0)",
        decelerate: "cubic-bezier(0, 0, 0.38, 0.9)",
      },
    },
  },
  plugins: [animate],
  safelist: [
    { pattern: /^grid-cols-(1|2|3|4|6|12)$/ },
    { pattern: /^grid-cols-(1|2|3|4|6|12)$/, variants: ["sm", "md", "lg", "xl"] },
    { pattern: /^text-(display|display-lg|display-xl)$/ },
    { pattern: /^shadow-(subtle|card|elevated|modal|focus)$/ },
    {
      pattern:
        /^(bg|text|border)-(bg-deep|bg-base|bg-surface|bg-elevated|bg-hover|bg-input|text-primary|text-secondary|text-muted|text-disabled|text-on-accent|accent-light)$/,
    },
  ],
};

export default config;'''

    return config


def write_file(path: Path, content: str, header: str = "") -> None:
    """Write file with optional header comment"""
    if header:
        content = header + "\n" + content
    path.write_text(content.rstrip() + "\n")
    print(f"Generated: {path.relative_to(ROOT)}")


def main() -> int:
    print("Building tokens from tokens.json...")

    try:
        tokens = load_tokens()
    except Exception as e:
        print(f"Error loading tokens: {e}", file=sys.stderr)
        return 1

    # Generate palette only; never overwrite the handwritten application stylesheet.
    css_content = generate_css_variables(tokens)
    header = """/*
 * Orovi Design Tokens — Generated from tokens.json
 * Source of truth: tokens.json (Design Tokens Format Module 2025.10)
 * GENERATED BY scripts/build-tokens.py — DO NOT EDIT MANUALLY
 */
"""
    write_file(TOKENS_CSS, css_content, header)

    # Generate theme.css (Tailwind v4 @theme)
    theme_content = generate_tailwind_v4_theme(tokens)
    header = """/*
 * Orovi Tailwind v4 Theme — Generated from tokens.json
 * Source of truth: tokens.json (Design Tokens Format Module 2025.10)
 * GENERATED BY scripts/build-tokens.py — DO NOT EDIT MANUALLY
 */
"""
    write_file(THEME_CSS, theme_content, header)

    # Generate tailwind.config.ts (Tailwind v3)
    tailwind_content = generate_tailwind_v3_config(tokens)
    write_file(TAILWIND_CONFIG, tailwind_content)

    print("\n✅ Token build complete!")
    print("Generated files:")
    print(f"  - {TOKENS_CSS.relative_to(ROOT)}")
    print(f"  - {THEME_CSS.relative_to(ROOT)}")
    print(f"  - {TAILWIND_CONFIG.relative_to(ROOT)}")

    return 0


if __name__ == "__main__":
    sys.exit(main())
