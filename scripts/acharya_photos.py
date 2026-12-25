"""Put each Acharya in their own scene, and make the web pictures and app icons.

    python scripts/acharya_masks.py     # once, or after changing a photo: the cut-outs
    python scripts/acharya_photos.py            # everything
    python scripts/acharya_photos.py ananya     # just one Acharya's pictures

Reads:
  assets/mahacharya-photo.jpg   Mahacharya Ji's real photo (1024x1280, standing, centred)
  assets/acharyas/<id>.jpg      the four other Acharyas (1024x1280 waist-up portraits)
  assets/masks/<id>.png         each one cut out of their photo (scripts/acharya_masks.py)
  assets/scenes/<id>.jpg        each one's corner of the KarmYog Ashram, empty, 1536x1024, all made to
                                one brief (20 Dec 2026, bright for children): clear sunny late morning,
                                light from the upper left, vivid sunshine yellow, marigold, leaf green,
                                sky blue, turquoise; marigold garlands, turquoise pillars, alpana, plants;
                                camera at chest height, a table across the bottom with their things at
                                its two ends, and a soft, out-of-focus middle distance behind
  assets/scenes/<id>-2.jpg … -5.jpg   four more places for each of the four other Acharyas, already
                                standing in them, 1248x832 (Aryan, 25 Dec 2026: other places, clothes and
                                faces, "chemistry in a lab coat, physics in the universe"). Made in Gemini
                                from the portraits above: these four are invented people. Mahacharya Ji
                                is a real person, so he has only his real photo.
  assets/scenes/home-wide.jpg   the ashram courtyard (home page backdrop), and home-tall.jpg for phones

Writes to public/:
  acharyas/<id>.webp            4:5 cards (home page fan, Meet the Acharyas): the Acharya in their scene
  acharyas/<id>-scene.webp      3:2 wide view: the talk screen on a wide screen, the closing turn
  acharyas/<id>-tall.webp       4:5 upright view: the talk screen on a phone held upright
  acharyas/<id>-2-scene.webp, <id>-2-tall.webp … -5-…   the same two views of the other places
  acharyas/<id>-wash.webp       a tiny blurred scene, stretched behind the quiz room
  acharyas/<id>-face.webp       square head shots for round avatars (subject tiles, the brand)
  icon-512.png, icon-192.png, icon-maskable-512.png, apple-touch-icon.png, favicon.png

Every Acharya is placed alike: eyes on the same line, faces the same width, standing
just behind the table (the table is drawn back over them). Needs Pillow and numpy.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / 'assets'
PUBLIC = ROOT / 'public'
OUT = PUBLIC / 'acharyas'

W, H = 1536, 1024  # the scenes
EYE_Y, FACE_X, FACE_W = 372, 768, 180  # where every Acharya's eyes go, and how wide their face is

# In each photo: eye line y, face centre x, face width (cheek to cheek).
# In each scene: y of the table's back edge (the Acharya stands just behind it).
# `wrap`: how much of the scene's light glows over their edges. Ananya's is low: green cloth in
# front of green leaves and blue sky looked as if it was fading away. So is Meera's: the bright
# window behind her washed out her ears and the edge of her face.
PLACE = {
    'mahacharya': dict(eye=192, cx=510, face=112, table=775),
    'meera': dict(eye=380, cx=520, face=290, table=723, wrap=0.12),
    'tapan': dict(eye=360, cx=516, face=300, table=704),
    'dev': dict(eye=375, cx=517, face=295, table=701),
    'ananya': dict(eye=400, cx=525, face=300, table=760, wrap=0.12),
}

CARD_W, CARD_H = 656, 820  # 4:5 round the Acharya, down to a strip of their table
CARD = (560, 700)
WIDE_BOX = (128, 20, 1408, 873)  # 3:2, a little in from the scene's edges so the face reads bigger
WIDE = (1600, 1066)
TALL_W, TALL_H, TALL = 720, 900, (800, 1000)  # the Acharya large, with their world above and around
WASH = (96, 64)

# The other places (see SHOTS): in each picture, eye line y, face width (cheek to cheek) and the top
# of the head cloth. Everyone stands at x = 624. The views put the eyes where the first picture has
# them; the maker's small mark (x from 1100, y from 686) stays outside both.
SHOT_X, MARK_X, MARK_Y = 624, 1100, 686
SHOTS = {
    'meera': [(240, 155, 78), (252, 160, 84), (258, 155, 84), (256, 155, 84)],
    'tapan': [(262, 197, 76), (260, 200, 68), (352, 137, 238), (217, 177, 56)],
    'dev': [(278, 135, 144), (246, 209, 46), (326, 153, 176), (294, 131, 182)],
    'ananya': [(306, 167, 128), (296, 147, 144), (332, 165, 158), (274, 181, 90)],
}
SHOT_EYE = 0.41  # eyes this far down the view
WIDE_FACE, TALL_FACE = 0.14, 0.21  # a face is about this much of the view's width (upright: a phone shows only its middle, so more of the place)

# Head shots for the round avatars, from the original photos (left, top, right, bottom).
MAHACHARYA_HEAD = (373, 50, 643, 320)  # square, cloth to chin
MAHACHARYA_ICON = (333, 20, 683, 370)  # square with room for the maskable safe zone
HELPER_HEAD = (222, 40, 802, 620)


def save_webp(img, path, quality=80):
    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path, 'WEBP', quality=quality, method=6)
    print(f'{path.relative_to(ROOT)}  {img.size[0]}x{img.size[1]}  {path.stat().st_size // 1024} KB')


def photo_of(name):
    return ASSETS / ('mahacharya-photo.jpg' if name == 'mahacharya' else f'acharyas/{name}.jpg')


def compose(name):
    """The Acharya standing in their scene, behind their table."""
    p = PLACE[name]
    scene = Image.open(ASSETS / 'scenes' / f'{name}.jpg').convert('RGB').resize((W, H), Image.LANCZOS)
    person = Image.open(photo_of(name)).convert('RGB')
    person.putalpha(Image.open(ASSETS / 'masks' / f'{name}.png').convert('L'))

    s = FACE_W / p['face']
    size = (round(person.width * s), round(person.height * s))
    person = person.convert('RGBa').resize(size, Image.LANCZOS).convert('RGBA')  # premultiplied: no dark fringe
    x0, y0 = round(FACE_X - p['cx'] * s), round(EYE_Y - p['eye'] * s)
    layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    layer.alpha_composite(person, (max(x0, 0), max(y0, 0)), (max(-x0, 0), max(-y0, 0)))

    rgb = np.asarray(layer.convert('RGB'), np.float32)
    # Pull the cut in by a pixel and feather it, so no old background shows at the edge.
    alpha = layer.split()[3].filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.1))
    a = np.asarray(alpha, np.float32) / 255
    bg = np.asarray(scene, np.float32)

    # The scene's light: move the Acharya's colour a little toward the scene around them.
    inside = a > 0.5
    around = (np.asarray(alpha.filter(ImageFilter.MaxFilter(61)), np.float32) / 255 > 0.5) & ~inside
    for c in range(3):
        rgb[..., c] += 0.28 * (bg[..., c][around].mean() - rgb[..., c][inside].mean())
    # A soft glow of the scene round their edges ("light wrap"), so they sit in it rather than on it.
    glow = np.asarray(scene.filter(ImageFilter.GaussianBlur(18)), np.float32)
    core = np.asarray(alpha.filter(ImageFilter.MinFilter(9)).filter(ImageFilter.GaussianBlur(4)), np.float32) / 255
    edge = (np.clip(1 - core, 0, 1) * a)[..., None] * p.get('wrap', 0.45)
    rgb = rgb * (1 - edge) + glow * edge

    out = bg * (1 - a[..., None]) + np.clip(rgb, 0, 255) * a[..., None]
    t = p['table'] + 2
    out[t:] = bg[t:]  # the table is in front of them
    return Image.fromarray(out.round().astype(np.uint8)), scene


def view(img, shot, size, face_share):
    """One view of a picture with the Acharya already in it: eyes and face as in the first picture."""
    eye, face, cloth = shot
    ratio = size[0] / size[1]
    h = face / face_share / ratio
    # Not below the picture's foot; and the mark stays out, past the right edge or below the foot.
    h = min(h, (img.height - eye) / (1 - SHOT_EYE))
    if SHOT_X + h * ratio / 2 > MARK_X:
        h = min(h, max((MARK_Y - eye) / (1 - SHOT_EYE), (MARK_X - SHOT_X) * 2 / ratio))
    w, top = h * ratio, eye - SHOT_EYE * h
    if top < 0:
        # More room above the head: the soft strip over the head cloth, stretched upwards (the
        # talk screen keeps this part above the edge of the screen).
        pad, strip = round(-top), max(8, round(cloth * 0.6))
        taller = Image.new('RGB', (img.width, img.height + pad))
        taller.paste(img, (0, pad))
        taller.paste(img.crop((0, 0, img.width, strip)).resize((img.width, strip + pad), Image.BICUBIC), (0, 0))
        img, top = taller, 0
    box = (max(SHOT_X - w / 2, 0), top, min(SHOT_X + w / 2, img.width), min(top + h, img.height))
    return img.resize(size, Image.LANCZOS, box=box).filter(ImageFilter.UnsharpMask(1.2, 45, 2))


def others(name):
    """The other places this Acharya is seen in."""
    for i, shot in enumerate(SHOTS.get(name, []), start=2):
        img = Image.open(ASSETS / 'scenes' / f'{name}-{i}.jpg').convert('RGB')
        save_webp(view(img, shot, WIDE, WIDE_FACE), OUT / f'{name}-{i}-scene.webp', 72)
        save_webp(view(img, shot, TALL, TALL_FACE), OUT / f'{name}-{i}-tall.webp', 74)


def main(only=()):
    for name in only or PLACE:
        img, scene = compose(name)
        top = min(max(PLACE[name]['table'] + 100 - CARD_H, 0), H - CARD_H)
        box = (FACE_X - CARD_W // 2, top, FACE_X + CARD_W // 2, top + CARD_H)
        save_webp(img.crop(box).resize(CARD, Image.LANCZOS), OUT / f'{name}.webp', 78)
        save_webp(img.crop(WIDE_BOX).resize(WIDE, Image.LANCZOS), OUT / f'{name}-scene.webp', 74)
        top = min(max(PLACE[name]['table'] + 130 - TALL_H, 0), H - TALL_H)
        tall = (FACE_X - TALL_W // 2, top, FACE_X + TALL_W // 2, top + TALL_H)
        save_webp(img.crop(tall).resize(TALL, Image.LANCZOS), OUT / f'{name}-tall.webp', 76)
        save_webp(scene.resize(WASH, Image.LANCZOS).filter(ImageFilter.GaussianBlur(2.5)), OUT / f'{name}-wash.webp', 70)
        head = MAHACHARYA_HEAD if name == 'mahacharya' else HELPER_HEAD
        save_webp(Image.open(photo_of(name)).convert('RGB').crop(head).resize((256, 256), Image.LANCZOS), OUT / f'{name}-face.webp', 82)
        others(name)

    if only:
        return

    # The home page: the ashram courtyard behind the five cards (wide screens; -tall for phones
    # held upright), and a tiny blurred copy that shows at once while the real one loads. A
    # little soft, like a background out of focus: the cards stay sharp in front, and the file
    # is half the size (about 85 KB wide, 70 KB tall; a phone loads only one).
    for kind, size, soft, wash, q in [('wide', (1536, 864), 1.6, (48, 27), 60), ('tall', (720, 1080), 1.0, (24, 36), 58)]:
        src = Image.open(ASSETS / 'scenes' / f'home-{kind}.jpg').convert('RGB')
        save_webp(src.resize(size, Image.LANCZOS).filter(ImageFilter.GaussianBlur(soft)), PUBLIC / 'ashram' / f'courtyard-{kind}.webp', q)
        save_webp(src.resize(wash, Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.2)), PUBLIC / 'ashram' / f'courtyard-{kind}-wash.webp', 70)

    # App icons: his real face. The OS rounds the corners; the maskable one keeps
    # the face inside the central safe circle.
    photo = Image.open(photo_of('mahacharya')).convert('RGB')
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
    main(sys.argv[1:])
