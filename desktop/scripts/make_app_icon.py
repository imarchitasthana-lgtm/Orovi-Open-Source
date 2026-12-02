"""Generate the canonical Orovi app icon from the shared rising-M mark.

Usage (from desktop/):
    python3 scripts/make_app_icon.py

The geometry and colors intentionally match web/public/orovi-icon.svg so
browser, PWA, desktop, and native bundle icons stay visually identical.
"""

from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw

SIZE = 1024
BACKGROUND = (20, 20, 20, 255)
CREAM = (244, 241, 234, 255)
MINT = (93, 202, 165, 255)


def build() -> Image.Image:
    image = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    draw.rounded_rectangle((0, 0, SIZE - 1, SIZE - 1), radius=224, fill=BACKGROUND)
    points = [(300, 700), (500, 370), (585, 505), (720, 300)]
    draw.line(points, fill=CREAM, width=54, joint="curve")
    radius = 34
    draw.ellipse(
        (585 - radius, 505 - radius, 585 + radius, 505 + radius),
        fill=MINT,
    )
    return image


def main() -> int:
    out = Path(__file__).resolve().parent.parent / "app-icon.png"
    build().save(out, format="PNG")
    print(f"wrote {out} ({SIZE}x{SIZE})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
