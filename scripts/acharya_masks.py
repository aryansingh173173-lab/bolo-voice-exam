"""Cut each Acharya out of their photo, so they can stand in their own scene.

    python scripts/acharya_masks.py            # all five
    python scripts/acharya_masks.py dev        # just one

Reads assets/mahacharya-photo.jpg and assets/acharyas/<id>.jpg, writes
assets/masks/<id>.png (white = the Acharya, black = the old background).
scripts/acharya_photos.py then puts each one in front of assets/scenes/<id>.jpg.

Needs opencv-python-headless and numpy. It uses GrabCut, seeded by hand: the
seeds below are placed for these particular photos (where the face, neck and
shoulders are), so a new photo needs its seeds moved. Check the result in
assets/masks/check/<id>.jpg (magenta = cut away; not kept in git).
"""
import sys
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'assets' / 'masks'
SURE_FG, MAYBE_FG, MAYBE_BG, SURE_BG = cv2.GC_FGD, cv2.GC_PR_FGD, cv2.GC_PR_BGD, cv2.GC_BGD

# The four other Acharyas: centre x, top of the head cloth, shoulder line (all 1024x1280, waist-up).
HELPERS = {'meera': (515, 75, 570), 'tapan': (512, 60, 560), 'dev': (515, 75, 600), 'ananya': (512, 70, 570)}

# Parts GrabCut takes for the bookshelf behind, traced by hand along their edge in the photo and
# added back. Ananya: without these her right ear is gone, so her cheek seems to fade into the
# scene, and the top of her left ear is bitten off (Aryan, 23 Dec 2026: "she's fading from one side").
# Meera: the hair between her head cloth and her ear, with the tip of the cloth and the top of the
# ear, was a hole the garden showed through; and a small step in the cloth at the top of her head.
TRACED = {
    'meera': [
        [(355, 392), (358, 402), (361, 411), (364, 420), (366, 427), (367, 434), (372, 444), (395, 444), (395, 385), (368, 385)],
        [(548, 77), (556, 78), (564, 80), (574, 83), (584, 86), (584, 96), (548, 96)],
    ],
    'ananya': [
        [(648, 340), (664, 346), (680, 364), (685, 364), (690, 365), (694, 368), (696, 373), (696, 382), (694, 391), (691, 400), (687, 410),
         (685, 420), (682, 430), (680, 440), (677, 447), (676, 455), (674, 460), (671, 465), (667, 468), (660, 471), (654, 469), (640, 470), (640, 400)],
        [(395, 355), (368, 361), (363, 360), (358, 361), (353, 364), (350, 370), (349, 378), (350, 386), (352, 394), (355, 401), (357, 408),
         (359, 416), (360, 424), (362, 432), (364, 440), (367, 448), (372, 456), (395, 456)],
    ],
}


def fill_holes(m):
    h, w = m.shape
    ff = m.copy()
    cv2.floodFill(ff, np.zeros((h + 2, w + 2), np.uint8), (0, 0), 255)
    return m | cv2.bitwise_not(ff)


def largest(m):
    n, lab, st, _ = cv2.connectedComponentsWithStats(m)
    if n <= 1:
        return m
    return np.where(lab == 1 + np.argmax(st[1:, cv2.CC_STAT_AREA]), 255, 0).astype(np.uint8)


def helper_seeds(name, h, w):
    cx, top, shoulder = HELPERS[name]
    m = np.full((h, w), MAYBE_BG, np.uint8)
    m[:, :30] = SURE_BG
    m[:, w - 30:] = SURE_BG
    m[:max(top - 25, 5), :] = SURE_BG
    m[:shoulder, :cx - 215] = SURE_BG  # beside the head, above the shoulders: the bookshelves
    m[:shoulder, cx + 215:] = SURE_BG
    cv2.ellipse(m, (cx, top + 260), (195, 265), 0, 0, 360, MAYBE_FG, -1)  # head and cloth
    cv2.ellipse(m, (cx, top + 270), (135, 200), 0, 0, 360, SURE_FG, -1)
    m[shoulder + 60:, 120:w - 120] = MAYBE_FG
    m[top + 380:shoulder + 90, cx - 85:cx + 85] = SURE_FG  # the neck joins head and body
    m[shoulder + 120:, cx - 300:cx + 300] = SURE_FG
    if name == 'dev':  # his face is close in colour to the books behind him
        cv2.ellipse(m, (515, 455), (160, 150), 0, 0, 360, SURE_FG, -1)
    return m


def mahacharya_seeds(h, w):
    """His real photo: standing, full length, in front of a plain beige wall."""
    m = np.full((h, w), SURE_BG, np.uint8)
    m[85:1000, 300:720] = MAYBE_BG
    cv2.ellipse(m, (511, 160), (75, 80), 0, 0, 360, MAYBE_FG, -1)
    cv2.ellipse(m, (511, 200), (50, 62), 0, 0, 360, SURE_FG, -1)
    m[318:560, 408:612] = SURE_FG  # chest and belly, clear of the shoulder line
    m[285:318, 450:570] = SURE_FG  # collar
    m[540:900, 462:560] = SURE_FG  # the white cloth hanging in front
    m[560:700, 430:600] = SURE_FG  # clasped hands
    m[300:600, 350:400] = MAYBE_FG  # sleeves
    m[300:600, 625:675] = MAYBE_FG
    # the wall between his head and shoulders, traced along the shoulder line
    left = [(300, 85), (438, 85), (440, 235), (452, 274), (426, 283), (394, 297), (370, 324), (346, 354), (300, 358)]
    right = [(720, 85), (582, 85), (578, 235), (568, 272), (620, 284), (646, 310), (654, 332), (720, 338)]
    cv2.fillPoly(m, [np.array(left), np.array(right)], SURE_BG)
    return m


def cut(name):
    src = ROOT / 'assets' / ('mahacharya-photo.jpg' if name == 'mahacharya' else f'acharyas/{name}.jpg')
    img = cv2.imread(str(src))
    h, w = img.shape[:2]
    m = mahacharya_seeds(h, w) if name == 'mahacharya' else helper_seeds(name, h, w)
    bgd, fgd = np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64)
    cv2.grabCut(img, m, None, bgd, fgd, 10, cv2.GC_INIT_WITH_MASK)
    a = largest(np.where((m == SURE_FG) | (m == MAYBE_FG), 255, 0).astype(np.uint8))
    a = largest(cv2.morphologyEx(a, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))))
    a = cv2.morphologyEx(fill_holes(a), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
    for part in TRACED.get(name, []):
        cv2.fillPoly(a, [np.array(part)], 255)
    OUT.mkdir(parents=True, exist_ok=True)
    cv2.imwrite(str(OUT / f'{name}.png'), a)
    check = img.copy()
    check[a == 0] = (180, 0, 180)
    (OUT / 'check').mkdir(exist_ok=True)
    cv2.imwrite(str(OUT / 'check' / f'{name}.jpg'), cv2.resize(check, (w // 2, h // 2)), [cv2.IMWRITE_JPEG_QUALITY, 70])
    print(f'assets/masks/{name}.png')


if __name__ == '__main__':
    for n in sys.argv[1:] or ['mahacharya', *HELPERS]:
        cut(n)
