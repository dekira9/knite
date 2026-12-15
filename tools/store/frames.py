"""Build captioned store screenshots from raw iPhone screenshots.

Usage (from tools/store, inside the venv):
  python frames.py [raw_dir] [out_dir]

Defaults: screenshots/raw -> screenshots/ios (1320x2868, iPhone 6.9") and screenshots/play (1080x1920,
9:16 as Google asks for promotion, no device border). Raw files are named 01.png, 02.png, ... (one per SHOTS entry).
Fonts: Segoe UI (Windows).
"""
from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = Path(__file__).resolve().parent
FONT = "C:/Windows/Fonts/segoeuib.ttf"
# Share of the raw height taken by the iPhone status bar (clock, battery), cut off.
STATUS_BAR = 122 / 2796

CREAM, TEAL, SAGE = "#F1EAE4", "#0B7CA4", "#C9D8D8"
INK, WHITE = "#1F2A30", "#FFFFFF"

# raw file number, caption, background, caption color; strongest first (Play takes only the first 8)
SHOTS = [
    ("01", "Plan your\ntop-down raglan", CREAM, INK),
    ("06", "Count every row\nas you knit", TEAL, WHITE),
    ("04", "A knitting plan\nsized to you", SAGE, INK),
    ("02", "Crew, V-neck\nor scoop neck", CREAM, INK),
    ("05", "Clear charts\nfor every part", TEAL, WHITE),
    ("03", "From fitted\nto oversized", SAGE, INK),
    ("08", "Sleeve decreases\nworked out for you", CREAM, INK),
    ("09", "Pick up right\nwhere you stopped", TEAL, WHITE),
    ("07", "Row counters\nfrom any pattern", SAGE, INK),
    ("10", "Knit in\nyour language", CREAM, INK),
]

# out subdir: canvas size, screen width, caption font size, caption center y, screen top y, device border
TARGETS = {
    "ios": ((1320, 2868), 1060, 116, 300, 590, 15),
    "play": ((1080, 1920), 740, 84, 170, 330, 0),
}


# Store limits per listing.
MAX_SHOTS = {"ios": 10, "play": 8}
MAX_BYTES = 8 * 1024 * 1024  # Google Play limit


def rounded(img: Image.Image, radius: int) -> Image.Image:
    mask = Image.new("L", (img.width * 2, img.height * 2), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, mask.width - 1, mask.height - 1), radius * 2, fill=255)
    out = img.convert("RGBA")
    out.putalpha(mask.resize(img.size, Image.LANCZOS))
    return out


def build(raw: Path, caption: str, bg: str, fg: str, target) -> Image.Image:
    (w, h), screen_w, font_size, caption_y, top, border = target
    shot = Image.open(raw).convert("RGB")
    shot = shot.crop((0, round(shot.height * STATUS_BAR), shot.width, shot.height))
    shot = shot.resize((screen_w, round(shot.height * screen_w / shot.width)), Image.LANCZOS)
    radius = round(screen_w * 0.07)
    device = Image.new("RGB", (shot.width + 2 * border, shot.height + 2 * border), INK)
    device = rounded(device, radius + border)
    device.alpha_composite(rounded(shot, radius), (border, border))

    canvas = Image.new("RGBA", (w, h), bg)
    x = (w - device.width) // 2
    shadow = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    ImageDraw.Draw(shadow).rounded_rectangle(
        (x, top + 24, x + device.width, top + 24 + device.height), radius + border, fill=(0, 0, 0, 70))
    canvas.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(30)))
    canvas.alpha_composite(device, (x, top))

    draw = ImageDraw.Draw(canvas)
    draw.multiline_text((w / 2, caption_y), caption, font=ImageFont.truetype(FONT, font_size), fill=fg,
                        anchor="mm", align="center", spacing=round(font_size * 0.12))
    return canvas.convert("RGB")


def check(path: Path, size: tuple[int, int]) -> None:
    """Store rules: exact size, PNG without alpha, at most 8 MB."""
    with Image.open(path) as img:
        info = (img.size, img.format, img.mode)
    weight = path.stat().st_size
    if info != (size, "PNG", "RGB") or weight > MAX_BYTES:
        sys.exit(f"{path}: {info}, {weight} bytes does not meet the store rules")
    print(f"  ok {path.name} {size[0]}x{size[1]} PNG RGB no alpha {weight / 1024 / 1024:.2f} MB")


def main() -> None:
    raw_dir = Path(sys.argv[1]) if len(sys.argv) > 1 else HERE / "screenshots" / "raw"
    out_dir = Path(sys.argv[2]) if len(sys.argv) > 2 else HERE / "screenshots"
    raws = {p.stem: p for p in raw_dir.iterdir() if p.suffix.lower() == ".png"}
    for name, target in TARGETS.items():
        shots = SHOTS[:MAX_SHOTS[name]]
        (out_dir / name).mkdir(parents=True, exist_ok=True)
        for n, (stem, caption, bg, fg) in enumerate(shots, 1):
            path = out_dir / name / f"{n:02d}.png"
            build(raws[stem], caption, bg, fg, target).save(path, optimize=True)
            check(path, target[0])
        print(name, target[0], len(shots), "files")


if __name__ == "__main__":
    main()
