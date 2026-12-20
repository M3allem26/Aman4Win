"""Generate Aman app icons (icon.png, tray.png, icon.ico) with Pillow."""
import os
from PIL import Image, ImageDraw, ImageFilter

here = os.path.dirname(os.path.abspath(__file__))
out = os.path.join(here, "..", "assets")
os.makedirs(out, exist_ok=True)

S = 1024  # supersampled canvas
GOLD = (232, 195, 122, 255)
GOLD_LIGHT = (248, 224, 168, 255)
GREEN_DARK = (6, 26, 20, 255)
GREEN_LIGHT = (16, 74, 56, 255)


def gradient(size, top, bottom):
    img = Image.new("RGBA", (size, size))
    px = img.load()
    for y in range(size):
        t = y / max(1, size - 1)
        r = int(top[0] + (bottom[0] - top[0]) * t)
        g = int(top[1] + (bottom[1] - top[1]) * t)
        b = int(top[2] + (bottom[2] - top[2]) * t)
        for x in range(size):
            px[x, y] = (r, g, b, 255)
    return img


def make_icon(size=1024):
    # rounded background with vertical gradient
    bg = gradient(size, GREEN_LIGHT, GREEN_DARK)
    radius = int(size * 0.225)
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, size - 1, size - 1], radius=radius, fill=255)
    bg.putalpha(mask)

    # subtle inner glow ring
    ring = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    rd = ImageDraw.Draw(ring)
    pad = int(size * 0.085)
    rd.rounded_rectangle(
        [pad, pad, size - pad, size - pad],
        radius=int(radius * 0.8),
        outline=(232, 195, 122, 46),
        width=int(size * 0.012),
    )
    bg = Image.alpha_composite(bg, ring)

    # crescent: gold disc minus an offset disc
    crescent = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(crescent)
    cx, cy = size * 0.47, size * 0.50
    r = size * 0.265
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=GOLD)
    cx2, cy2 = cx + r * 0.52, cy - r * 0.20
    r2 = r * 0.86
    # erase with transparent to carve the crescent
    cut = Image.new("L", (size, size), 0)
    ImageDraw.Draw(cut).ellipse([cx2 - r2, cy2 - r2, cx2 + r2, cy2 + r2], fill=255)
    alpha = crescent.split()[3]
    from PIL import ImageChops
    alpha = ImageChops.subtract(alpha, cut)
    crescent.putalpha(alpha)

    # soft glow behind crescent
    glow = crescent.filter(ImageFilter.GaussianBlur(size * 0.03))
    glow_rgba = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    glow_rgba.paste(GOLD, mask=glow.split()[3].point(lambda a: int(a * 0.35)))
    bg = Image.alpha_composite(bg, glow_rgba)
    bg = Image.alpha_composite(bg, crescent)

    # 8-pointed star in the crescent's opening
    star = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    sd = ImageDraw.Draw(star)
    sx, sy = size * 0.685, size * 0.365
    sr1, sr2 = size * 0.085, size * 0.032
    import math
    pts = []
    for i in range(16):
        ang = -math.pi / 2 + i * math.pi / 8
        rr = sr1 if i % 2 == 0 else sr2
        pts.append((sx + rr * math.cos(ang), sy + rr * math.sin(ang)))
    sd.polygon(pts, fill=GOLD_LIGHT)
    bg = Image.alpha_composite(bg, star)

    # small 4-point sparkle top-left
    spark = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    sp = ImageDraw.Draw(spark)
    px, py = size * 0.30, size * 0.265
    pq = [(px, py - size * 0.045), (px + size * 0.012, py - size * 0.012),
          (px + size * 0.045, py), (px + size * 0.012, py + size * 0.012),
          (px, py + size * 0.045), (px - size * 0.012, py + size * 0.012),
          (px - size * 0.045, py), (px - size * 0.012, py - size * 0.012)]
    sp.polygon(pq, fill=(248, 224, 168, 210))
    bg = Image.alpha_composite(bg, spark)

    return bg.resize((size, size), Image.LANCZOS) if size == S else bg.resize((size, size), Image.LANCZOS)


big = make_icon(S)

# main icon PNG (512)
big.resize((512, 512), Image.LANCZOS).save(os.path.join(out, "icon.png"))
# tray icons (32 + 16)
big.resize((32, 32), Image.LANCZOS).save(os.path.join(out, "tray.png"))
big.resize((16, 16), Image.LANCZOS).save(os.path.join(out, "tray-16.png"))
# windows .ico (multi-size)
big.save(os.path.join(out, "icon.ico"), sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
print("icons written to", os.path.abspath(out))
for f in os.listdir(out):
    print(" ", f, os.path.getsize(os.path.join(out, f)))
