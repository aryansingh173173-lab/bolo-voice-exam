"""Draw the Mahacharya app icon (a glass prism splitting a white beam into five colours) as PNGs."""
import os, sys
from PIL import Image, ImageDraw, ImageFilter

out = sys.argv[1]
os.makedirs(out, exist_ok=True)
BG = (21, 21, 23)
HUES = [(255, 107, 87), (255, 178, 36), (98, 210, 122), (61, 184, 255), (185, 140, 255)]


def draw(size, pad):
    S = size * 4  # supersample for smooth edges
    img = Image.new('RGB', (S, S), BG)
    inner = S * (1 - 2 * pad)
    o = S * pad

    def P(x, y):  # 0..1 inside the safe area -> pixels
        return (o + x * inner, o + y * inner)

    # soft glow behind the prism
    glow = Image.new('RGB', (S, S), BG)
    gd = ImageDraw.Draw(glow)
    cx, cy = P(0.55, 0.56)
    r = inner * 0.36
    gd.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(40, 70, 95))
    glow = glow.filter(ImageFilter.GaussianBlur(S * 0.06))
    img = Image.blend(img, glow, 0.9)
    d = ImageDraw.Draw(img, 'RGBA')

    top, right, left = P(0.56, 0.2), P(0.86, 0.74), P(0.26, 0.74)
    exit_ = P(0.41, 0.48)
    entry = P(0.71, 0.48)
    # rainbow fan leaving the left face
    for i, h in enumerate(HUES):
        y0 = 0.55 + i * 0.085
        d.polygon([exit_, P(-0.08, y0), P(-0.08, y0 + 0.07)], fill=h + (235,))
    # incoming white beam from the right
    d.line([P(1.1, 0.36), entry], fill=(255, 255, 255, 255), width=int(S * 0.022))
    d.line([entry, exit_], fill=(255, 255, 255, 200), width=int(S * 0.012))
    # glass
    d.polygon([top, right, left], fill=(255, 255, 255, 28))
    w = int(S * 0.026)
    for a, b in [(top, right), (right, left), (left, top)]:
        d.line([a, b], fill=(255, 255, 255, 245), width=w)
    for x, y in (top, right, left):  # round the corners
        d.ellipse((x - w / 2, y - w / 2, x + w / 2, y + w / 2), fill=(255, 255, 255, 245))
    return img.resize((size, size), Image.LANCZOS)


draw(512, 0.1).save(os.path.join(out, 'icon-512.png'))
draw(192, 0.1).save(os.path.join(out, 'icon-192.png'))
draw(180, 0.1).save(os.path.join(out, 'apple-touch-icon.png'))
draw(512, 0.2).save(os.path.join(out, 'icon-maskable-512.png'))  # extra margin for round/squircle masks
print('icons written')
