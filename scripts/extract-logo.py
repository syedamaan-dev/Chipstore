"""
Extracts the official CHIPSTORE logo from the client-supplied brand board
(the board is the only supplied source of the logo). The logo is cropped and
upscaled only - shape, text, colours and proportions are NOT altered.

Replace public/brand/*.png with the client's original vector/PNG master files
as soon as they are supplied (see docs/PRODUCTION_READINESS.md).
"""
import sys
from pathlib import Path
from PIL import Image

src = Path(sys.argv[1])
out = Path(__file__).resolve().parent.parent / "public" / "brand"
out.mkdir(parents=True, exist_ok=True)
im = Image.open(src).convert("RGB")

def save(box, name, scale=4):
    c = im.crop(box)
    c = c.resize((c.width * scale, c.height * scale), Image.LANCZOS)
    c.save(out / f"{name}.png", optimize=True)
    # transparent variant: only near-pure-white background pixels become transparent
    rgba = c.convert("RGBA")
    px = rgba.load()
    for y in range(rgba.height):
        for x in range(rgba.width):
            r, g, b, a = px[x, y]
            m = min(r, g, b)
            if m > 238:
                px[x, y] = (r, g, b, 0)
            elif m > 215:
                px[x, y] = (r, g, b, int(255 * (238 - m) / 23))
    rgba.save(out / f"{name}-transparent.png", optimize=True)
    print(name, c.size)

save((40, 14, 340, 132), "chipstore-logo")
save((44, 14, 129, 132), "chipstore-mark")
