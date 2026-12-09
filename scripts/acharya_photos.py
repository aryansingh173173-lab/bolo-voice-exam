"""Make the web portraits and app icons from the Acharya photos.

    python scripts/acharya_photos.py

Reads:
  assets/mahacharya-photo.jpg   Mahacharya Ji's real photo (1024x1280, standing, centred)
  assets/acharyas/<id>.jpg      the four other Acharyas (1024x1280 waist-up portraits)

Writes to public/:
  acharyas/<id>.webp            4:5 portrait cards, all framed alike (head near the top, waist at the bottom)
  acharyas/<id>-face.webp       square head shots for round avatars (subject tiles, the brand)
  icon-512.png, icon-192.png, icon-maskable-512.png, apple-touch-icon.png, favicon.png

Needs Pillow. The crop boxes below are placed for these particular photos; a new
photo needs its box moved so the head sits where the others' do.
"""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / 'assets'
PUBLIC = ROOT / 'public'
OUT = PUBLIC / 'acharyas'

CARD = (560, 700)  # 4:5

# Crop boxes (left, top, right, bottom) in source pixels, all 4:5.
MAHACHARYA_CARD = (316, 71, 701, 552)  # his face about a third of the width, like the others
MAHACHARYA_HEAD = (373, 50, 643, 320)  # square, cloth to chin
MAHACHARYA_ICON = (333, 20, 683, 370)  # square with room for the maskable safe zone
HELPER_CARD = (0, 0, 1024, 1280)
HELPER_HEAD = (222, 40, 802, 620)  # square, head cloth to chin

HELPERS = ['meera', 'tapan', 'dev', 'ananya']


def save_webp(img, path, quality=80):
    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path, 'WEBP', quality=quality, method=6)
    print(f'{path.relative_to(ROOT)}  {img.size[0]}x{img.size[1]}  {path.stat().st_size // 1024} KB')


def main():
    photo = Image.open(ASSETS / 'mahacharya-photo.jpg').convert('RGB')
    card = photo.crop(MAHACHARYA_CARD).resize(CARD, Image.LANCZOS)  # a full-length photo, so this one is enlarged
    save_webp(card.filter(ImageFilter.UnsharpMask(radius=1.2, percent=60, threshold=2)), OUT / 'mahacharya.webp', 84)
    save_webp(photo.crop(MAHACHARYA_HEAD).resize((256, 256), Image.LANCZOS), OUT / 'mahacharya-face.webp', 82)

    for name in HELPERS:
        img = Image.open(ASSETS / 'acharyas' / f'{name}.jpg').convert('RGB')
        save_webp(img.crop(HELPER_CARD).resize(CARD, Image.LANCZOS), OUT / f'{name}.webp', 78)
        save_webp(img.crop(HELPER_HEAD).resize((256, 256), Image.LANCZOS), OUT / f'{name}-face.webp', 80)

    # App icons: his real face. The OS rounds the corners; the maskable one keeps
    # the face inside the central safe circle.
    head = photo.crop(MAHACHARYA_HEAD)
    icon_src = photo.crop(MAHACHARYA_ICON)
    for size, name, src in [
        (512, 'icon-512.png', head),
        (192, 'icon-192.png', head),
        (180, 'apple-touch-icon.png', head),
        (512, 'icon-maskable-512.png', icon_src),
    ]:
        src.resize((size, size), Image.LANCZOS).save(PUBLIC / name, optimize=True)
        print(f'public/{name}')

    # Round favicon for browser tabs.
    fav = head.resize((64, 64), Image.LANCZOS).convert('RGBA')
    mask = Image.new('L', (256, 256), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, 255, 255), fill=255)
    fav.putalpha(mask.resize((64, 64), Image.LANCZOS))
    fav.save(PUBLIC / 'favicon.png', optimize=True)
    print('public/favicon.png')


if __name__ == '__main__':
    main()
