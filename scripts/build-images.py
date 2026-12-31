"""
Builds optimised web assets from the generated campaign masters in
reference/generated-masters. Product images are cropped from the original
studio compositions (generic, unbranded devices — DEMO catalogue only).
Next.js <Image> serves AVIF/WebP variants automatically at runtime.
"""
from pathlib import Path
from PIL import Image, ImageOps

root = Path(__file__).resolve().parent.parent
src = root / "reference" / "generated-masters"
out = root / "public" / "images"
(out / "campaign").mkdir(parents=True, exist_ok=True)
(out / "products").mkdir(parents=True, exist_ok=True)

def save(img, path, max_w):
    img = img.convert("RGB")
    if img.width > max_w:
        img = img.resize((max_w, round(img.height * max_w / img.width)), Image.LANCZOS)
    img.save(path, "JPEG", quality=84, optimize=True, progressive=True)

for name, w in {
    "hero-desktop": 1920, "hero-mobile": 1080, "care-editorial": 1600, "care-booking": 1600,
    "support": 1600, "store-interior": 1600, "lifestyle-everyday": 1600,
    "cat-smartphones": 1024, "cat-accessories": 1024, "cat-wearables": 1024,
    "cat-tablets": 1024, "cat-phonecare": 1024, "cat-more": 1024,
}.items():
    save(Image.open(src / f"{name}.jpg"), out / "campaign" / f"{name}.jpg", w)

def square(img, box, bg=None):
    c = img.crop(box)
    s = max(c.size)
    if bg is None:
        bg = c.getpixel((2, 2))
    canvas = Image.new("RGB", (s, s), bg)
    canvas.paste(c, ((s - c.width) // 2, (s - c.height) // 2))
    return canvas.resize((900, 900), Image.LANCZOS)

phones = Image.open(src / "cat-smartphones.jpg").convert("RGB")
acc = Image.open(src / "cat-accessories.jpg").convert("RGB")
wear = Image.open(src / "cat-wearables.jpg").convert("RGB")
tab = Image.open(src / "cat-tablets.jpg").convert("RGB")
more = Image.open(src / "cat-more.jpg").convert("RGB")
hero = Image.open(src / "hero-mobile.jpg").convert("RGB")

crops = {
    "phone-blue": square(phones, (420, 220, 980, 780)),
    "phone-midnight": square(phones, (50, 180, 640, 770)),
    "phone-pair": phones.resize((900, 900), Image.LANCZOS),
    "case-navy": square(acc, (95, 135, 375, 655), (247, 247, 247)),
    "case-cloud": square(acc, (375, 135, 665, 655), (247, 247, 247)),
    "cable-usbc": square(acc, (640, 130, 950, 480), (247, 247, 247)),
    "charger-30w": square(acc, (200, 660, 500, 940), (247, 247, 247)),
    "powerbank": square(acc, (650, 495, 940, 905), (247, 247, 247)),
    "accessories-set": acc.resize((900, 900), Image.LANCZOS),
    "watch-sport": square(wear, (40, 230, 620, 810)),
    "band-fit": square(wear, (480, 230, 1020, 790)),
    "tablet": tab.resize((900, 900), Image.LANCZOS),
    "headphones": square(more, (50, 300, 650, 780)),
    "speaker": square(more, (590, 160, 930, 590)),
    "home-puck": square(more, (570, 550, 970, 930)),
    "phone-stand-scene": ImageOps.fit(hero, (900, 900), centering=(0.5, 0.75)),
}
for name, img in crops.items():
    save(img, out / "products" / f"{name}.jpg", 900)
print("built", len(crops), "product images")
