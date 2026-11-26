"""Generate the full favicon set from public/交错之翼.png.

Run with the bundled Python (Pillow):

    python scripts/make_favicons.py
"""

from __future__ import annotations

import base64
import io
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public"
SRC = ROOT / "scripts" / "assets" / "wing-source.png"
FAVICONS = PUBLIC / "favicons"
FAVICON_IO = PUBLIC / "favicon_io"

BLUE = "#008cfe"
PAPER = "#f2f1ee"


def load_source() -> Image.Image:
    image = Image.open(SRC).convert("RGBA")
    if image.width != image.height:
        side = max(image.width, image.height)
        square = Image.new("RGBA", (side, side), (0, 0, 0, 0))
        square.paste(
            image,
            ((side - image.width) // 2, (side - image.height) // 2),
        )
        image = square
    return image


SOURCE = load_source()


def icon(size: int) -> Image.Image:
    # Hamming avoids the alpha ringing/halo that Lanczos adds around the wing
    # at 16–32px, and keeps the source blue unchanged.
    return SOURCE.resize((size, size), Image.Resampling.HAMMING)


def write_png(path: Path, size: int) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    icon(size).save(path, format="PNG", optimize=True)


def write_ico(path: Path, sizes: tuple[int, ...]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    largest = max(sizes)
    frames = [icon(size) for size in sizes if size != largest]
    icon(largest).save(
        path,
        format="ICO",
        sizes=[(size, size) for size in sizes],
        append_images=frames,
    )


def write_svg(path: Path, size: int = 64) -> None:
    buffer = io.BytesIO()
    icon(size).save(buffer, format="PNG", optimize=True)
    payload = base64.b64encode(buffer.getvalue()).decode("ascii")
    path.write_text(
        '<svg xmlns="http://www.w3.org/2000/svg" '
        f'viewBox="0 0 {size} {size}" role="img" aria-label="XEPHYRUS">'
        f'<image width="{size}" height="{size}" '
        f'href="data:image/png;base64,{payload}"/></svg>',
        encoding="utf-8",
    )


def write_manifest(path: Path, base: str, sizes: tuple[int, ...]) -> None:
    icons = [
        {
            "src": f"{base}/android-icon-{size}x{size}.png"
            if base == "/favicons"
            else f"{base}/android-chrome-{size}x{size}.png",
            "sizes": f"{size}x{size}",
            "type": "image/png",
        }
        for size in sizes
    ]
    path.write_text(
        json.dumps(
            {
                "name": "XEPHYRUS",
                "short_name": "XEPHYRUS",
                "icons": icons,
                "theme_color": BLUE,
                "background_color": PAPER,
                "display": "standalone",
            },
            ensure_ascii=False,
            indent=1,
        )
        + "\n",
        encoding="utf-8",
    )


def main() -> None:
    # Standard browser + Android set (transparent).
    for size in (16, 32, 96):
        write_png(FAVICONS / f"favicon-{size}x{size}.png", size)
    for size in (36, 48, 72, 96, 144, 192, 512):
        write_png(FAVICONS / f"android-icon-{size}x{size}.png", size)

    # Apple touch icons.
    for size in (57, 60, 72, 76, 114, 120, 144, 152, 180):
        write_png(FAVICONS / f"apple-icon-{size}x{size}.png", size)
    write_png(FAVICONS / "apple-icon.png", 180)
    write_png(FAVICONS / "apple-icon-precomposed.png", 180)

    # Windows tiles.
    for size in (70, 144, 150, 310):
        write_png(FAVICONS / f"ms-icon-{size}x{size}.png", size)

    write_ico(FAVICONS / "favicon.ico", (16, 32, 48, 64, 128, 256))
    write_manifest(
        FAVICONS / "manifest.json",
        "/favicons",
        (36, 48, 72, 96, 144, 192, 512),
    )

    (FAVICONS / "browserconfig.xml").write_text(
        '<?xml version="1.0" encoding="utf-8"?>\n'
        "<browserconfig><msapplication><tile>"
        '<square70x70logo src="/favicons/ms-icon-70x70.png"/>'
        '<square150x150logo src="/favicons/ms-icon-150x150.png"/>'
        '<square310x310logo src="/favicons/ms-icon-310x310.png"/>'
        f"<TileColor>{PAPER}</TileColor>"
        "</tile></msapplication></browserconfig>\n",
        encoding="utf-8",
    )

    # favicon.io drop-in set.
    write_png(FAVICON_IO / "favicon-16x16.png", 16)
    write_png(FAVICON_IO / "favicon-32x32.png", 32)
    write_png(FAVICON_IO / "android-chrome-192x192.png", 192)
    write_png(FAVICON_IO / "android-chrome-512x512.png", 512)
    write_png(FAVICON_IO / "apple-touch-icon.png", 180)
    write_ico(FAVICON_IO / "favicon.ico", (16, 32, 48))
    write_manifest(
        FAVICON_IO / "site.webmanifest",
        "/favicon_io",
        (192, 512),
    )

    # Root icons used directly by BaseHead.
    write_ico(PUBLIC / "favicon.ico", (16, 32, 48, 64, 128, 256))
    write_svg(PUBLIC / "favicon.svg")

    print(f"source: {SRC} {SOURCE.size}")
    print(f"wrote favicons -> {FAVICONS}")
    print(f"wrote favicon_io -> {FAVICON_IO}")
    print(f"wrote root favicon.ico / favicon.svg")


if __name__ == "__main__":
    main()
