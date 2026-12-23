#!/usr/bin/env python3
"""Make the small preview copies used by the cards on the Visual Guides page.

Usage: python3 scripts/guide-previews/build.py [guide-folder ...]
Needs Pillow (pip install pillow). With no names, every card's image is redone.

Each card points at <name>-240.webp (phones) and <name>-600.webp (laptops and
tablets, sharp enough for the larger picture shown on mouse rest). The full-size
PNG stays as it is, for "Open the image". Run this after adding or changing a
guide's image.
"""
import re
import sys
from pathlib import Path

from PIL import Image

GUIDES = Path(__file__).resolve().parents[2] / "guides"
WIDTHS = (240, 600)


def main():
    page = (GUIDES / "index.html").read_text(encoding="utf-8")
    names = re.findall(r'<img src="([^"]+-share)-600\.webp"', page)
    wanted = sys.argv[1:]
    for name in names:
        if wanted and Path(name).parent.name not in wanted:
            continue
        with Image.open((GUIDES / (name + ".png")).resolve()) as source:
            picture = source.convert("RGB")
        for width in WIDTHS:
            height = round(width * picture.height / picture.width)
            small = picture.resize((width, height), Image.LANCZOS)
            small.save((GUIDES / f"{name}-{width}.webp").resolve(), quality=82, method=6)
        print(name)


if __name__ == "__main__":
    main()
