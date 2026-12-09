"""Make the web images and app icons of Mahacharya Ji from his photo.

    python scripts/mahacharya_photo.py [photo] [public-dir]

Defaults: assets/mahacharya-photo.jpg -> public/. Needs OpenCV (cv2), numpy and Pillow.

The background is removed with OpenCV GrabCut. The seed shapes below (turban, face,
shirt, trousers) are placed for this particular photo (1024x1280, standing, centred);
a different photo needs them moved, or pass in a PNG that already has a transparent
background and the cut-out step is skipped.

Writes:
  mahacharya-bust.webp   turban to chest, transparent background (home, quiz room, results)
  mahacharya-face.webp   square head shot, transparent background (round avatars, tiles)
  icon-512.png, icon-192.png, apple-touch-icon.png, icon-maskable-512.png, favicon.png
"""
import os
import sys

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

src = sys.argv[1] if len(sys.argv) > 1 else 'assets/mahacharya-photo.jpg'
out = sys.argv[2] if len(sys.argv) > 2 else 'public'


def cut_out(path):
    img = cv2.imread(path, cv2.IMREAD_UNCHANGED)
    if img.shape[2] == 4:  # already transparent
        return img
    h, w = img.shape[:2]
    mask = np.full((h, w), cv2.GC_BGD, np.uint8)
    mask[88:1232, 300:700] = cv2.GC_PR_BGD
    body = np.zeros((h, w), np.uint8)
    cv2.ellipse(body, (510, 150), (72, 58), 0, 0, 360, 255, -1)  # turban
    cv2.ellipse(body, (508, 215), (62, 75), 0, 0, 360, 255, -1)  # face
    cv2.rectangle(body, (470, 250), (550, 300), 255, -1)  # neck
    cv2.fillPoly(body, [np.array([[400, 290], [630, 290], [680, 470], [670, 600], [350, 600], [345, 470]])], 255)
    cv2.fillPoly(body, [np.array([[400, 590], [635, 590], [645, 1150], [345, 1150]])], 255)
    cv2.rectangle(body, (318, 1135), (445, 1222), 255, -1)
    cv2.rectangle(body, (538, 1135), (652, 1222), 255, -1)
    mask[body > 0] = cv2.GC_PR_FGD
    core = np.zeros((h, w), np.uint8)
    cv2.ellipse(core, (508, 215), (38, 50), 0, 0, 360, 255, -1)
    cv2.ellipse(core, (510, 145), (50, 35), 0, 0, 360, 255, -1)
    cv2.rectangle(core, (430, 320), (600, 560), 255, -1)
    cv2.rectangle(core, (420, 640), (600, 1100), 255, -1)
    mask[core > 0] = cv2.GC_FGD
    bgd = np.zeros((1, 65), np.float64)
    fgd = np.zeros((1, 65), np.float64)
    cv2.grabCut(img, mask, None, bgd, fgd, 8, cv2.GC_INIT_WITH_MASK)
    alpha = np.where((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)
    n, labels, stats, _ = cv2.connectedComponentsWithStats(alpha)
    if n > 1:
        alpha = np.where(labels == 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA])), 255, 0).astype(np.uint8)
    alpha = cv2.morphologyEx(alpha, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
    alpha = cv2.GaussianBlur(alpha, (5, 5), 0)
    rgba = cv2.cvtColor(img, cv2.COLOR_BGR2BGRA)
    rgba[:, :, 3] = alpha
    return rgba


rgba = cut_out(src)
ys, xs = np.where(rgba[:, :, 3] > 10)
person = Image.fromarray(cv2.cvtColor(rgba[ys.min():ys.max() + 1, xs.min():xs.max() + 1], cv2.COLOR_BGRA2RGBA))
W, H = person.size

# Turban to chest, a little wider than tall, so his face reads at the same size as the drawn faces.
bust_h = round(W / 0.92)
bust = person.crop((0, 0, W, min(H, bust_h)))
bust.save(os.path.join(out, 'mahacharya-bust.webp'), quality=88, method=6)

# Head shot: find the face from the top of the turban, keep a little shoulder.
top_rows = np.where(np.array(person)[:, :, 3].max(axis=1) > 10)[0]
head_top = int(top_rows.min())
side = round(W * 0.66)
cx = W // 2 + round(W * 0.02)
face = person.crop((cx - side // 2, head_top - round(side * 0.04), cx + side // 2, head_top - round(side * 0.04) + side))
face = face.resize((320, 320), Image.LANCZOS)
face.save(os.path.join(out, 'mahacharya-face.webp'), quality=90, method=6)


def icon(size, fill):
    """Mahacharya Ji's head on a warm sun, for the home screen."""
    bg = Image.new('RGB', (size, size), (255, 143, 69))
    d = ImageDraw.Draw(bg)
    for r in range(size, 0, -2):  # radial gradient, light in the middle
        t = r / size
        col = tuple(int(a + (b - a) * t) for a, b in zip((255, 233, 166), (255, 143, 69)))
        d.ellipse((size / 2 - r * 0.75, size * 0.42 - r * 0.75, size / 2 + r * 0.75, size * 0.42 + r * 0.75), fill=col)
    bg = bg.filter(ImageFilter.GaussianBlur(size / 60))
    f = face.resize((round(size * fill), round(size * fill)), Image.LANCZOS)
    # Fade the shoulders out towards the bottom corners so the crop has no hard edges.
    soft = Image.new('L', f.size, 0)
    ImageDraw.Draw(soft).ellipse((f.width * 0.04, -f.height * 0.2, f.width * 0.96, f.height * 1.08), fill=255)
    soft = soft.filter(ImageFilter.GaussianBlur(f.width / 14))
    a = Image.fromarray((np.array(f.getchannel('A'), np.float32) * np.array(soft, np.float32) / 255).astype(np.uint8))
    f.putalpha(a)
    bg.paste(f, ((size - f.width) // 2, size - f.height), f)
    return bg


icon(512, 0.92).save(os.path.join(out, 'icon-512.png'))
icon(192, 0.92).save(os.path.join(out, 'icon-192.png'))
icon(180, 0.92).save(os.path.join(out, 'apple-touch-icon.png'))
icon(512, 0.68).save(os.path.join(out, 'icon-maskable-512.png'))
icon(64, 0.95).save(os.path.join(out, 'favicon.png'))
print('bust', bust.size, 'face', face.size, '-> written to', out)
