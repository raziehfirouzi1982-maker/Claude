"""Generate label textures (front/back) for the NanoEx outer pouch, plus normal maps.
Units: millimetres, rendered at PX px/mm. Pouch is 174 x 136 mm (landscape)."""
import math, random, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import qrcode

OUT = sys.argv[1] if len(sys.argv) > 1 else "/tmp/pkg/tex"
PX = 16
W, H = 174, 136   # layout box (content drawn here)
FW, FH = 193, 150  # final pouch size
SX, SY = 10.0, 6.0  # seal widths: short ends / long sides (measured from photos)
SEAL = 7.0
RED = (198, 22, 52)
BLK = (28, 28, 30)
GRY = (95, 95, 98)
BG = (244, 244, 241)

GOTHIC_D = "/tmp/fonts/URWGothic-Demi.otf"
GOTHIC_B = "/tmp/fonts/URWGothic-Book.otf"
SANS = "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf"
SANS_B = "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"
MONO = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"
DEJ = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
DEJ_B = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

_fc = {}
def F(path, cap_mm):
    """font whose cap height is ~cap_mm"""
    key = (path, cap_mm)
    if key not in _fc:
        size = int(cap_mm * PX / 0.72)
        _fc[key] = ImageFont.truetype(path, max(size, 6))
    return _fc[key]

def p(x):
    return int(round(x * PX))

def text(d, x, y, s, font, fill=BLK, anchor="ls"):
    d.text((p(x), p(y)), s, font=font, fill=fill, anchor=anchor)
    return d.textlength(s, font=font) / PX

def runs(d, x, y, parts):
    """parts: list of (string, font, color)"""
    for s, f, c in parts:
        x += text(d, x, y, s, f, c)
    return x

def watermark(size_px):
    """faint diagonal repeating AKTISCHICHT pattern printed under the label (seen on the real pouch)"""
    Wp, Hp = size_px
    big = Image.new("L", (int(Wp * 1.6), int(Hp * 1.6)), 0)
    d = ImageDraw.Draw(big)
    f = F(SANS_B, 2.2)
    s = "AKTISCHICHT"
    step_x, step_y = p(26), p(9)
    for row, y in enumerate(range(0, big.size[1], step_y)):
        off = (row % 2) * step_x // 2
        for x in range(-step_x, big.size[0], step_x):
            d.text((x + off, y), s, font=f, fill=255)
    big = big.rotate(28, resample=Image.BICUBIC)
    l = (big.size[0] - Wp) // 2; tp = (big.size[1] - Hp) // 2
    return big.crop((l, tp, l + Wp, tp + Hp))

def canvas():
    im = Image.new("RGB", (p(W), p(H)), BG)
    return im, ImageDraw.Draw(im)

def seal_tint(d):
    # sealed border is slightly greyer / pearlescent
    c = (232, 232, 230)
    d.rectangle([0, 0, p(W), p(SEAL)], fill=c)
    d.rectangle([0, p(H - SEAL), p(W), p(H)], fill=c)
    d.rectangle([0, 0, p(SEAL), p(H)], fill=c)
    d.rectangle([p(W - SEAL), 0, p(W), p(H)], fill=c)

def registered(d, x, y, r):
    d.ellipse([p(x - r), p(y - r), p(x + r), p(y + r)], outline=BLK, width=max(2, p(r * 0.18)))
    text(d, x, y + r * 0.02, "R", F(SANS_B, r * 1.0), BLK, anchor="mm")

def logo(d, x, y, cap):
    f = F(GOTHIC_D, cap)
    w = text(d, x, y, "NanoEx", f, BLK)
    registered(d, x + w + cap * 0.22, y - cap * 0.92, cap * 0.18)
    text(d, x + 0.2, y + cap * 0.75, "by", F(SANS_B, cap * 0.30), BLK)
    # AKTISCHICHT with taller first and last letter (small caps look)
    xx = x + cap * 0.62
    yb = y + cap * 0.75
    big, small = F(SANS_B, cap * 0.52), F(SANS_B, cap * 0.42)
    xx += text(d, xx, yb, "A", big, RED)
    xx += text(d, xx, yb, "KTISCHICH", small, RED)
    text(d, xx, yb, "T", big, RED)

def ce_mark(d, x, y, h, num=True):
    """CE mark, (x,y)=top-left, h = height mm"""
    lw = max(3, p(h * 0.13))
    r = h / 2
    # C
    d.arc([p(x), p(y), p(x + h), p(y + h)], 45, 315, fill=RED, width=lw)
    # E as arc + bar
    ex = x + h * 0.95
    d.arc([p(ex), p(y), p(ex + h), p(y + h)], 90, 270, fill=RED, width=lw)
    d.line([p(ex + r * 0.15), p(y + r), p(ex + r * 0.95), p(y + r)], fill=RED, width=lw)
    if num:
        text(d, x + h * 0.15, y + h + h * 0.62, "2975", F(SANS, h * 0.48), RED)

def size_icon(d, x, y, s):
    d.rectangle([p(x), p(y), p(x + s), p(y + s * 1.25)], outline=BLK, width=p(0.3))
    d.line([p(x), p(y + s), p(x + s), p(y + s)], fill=BLK, width=p(0.25))
    c = (x + s / 2, y + s / 2)
    for sx in (-1, 1):
        for sy in (-1, 1):
            a = (c[0] + sx * s * 0.08, c[1] + sy * s * 0.08)
            b = (c[0] + sx * s * 0.36, c[1] + sy * s * 0.36)
            d.line([p(a[0]), p(a[1]), p(b[0]), p(b[1])], fill=BLK, width=p(0.3))
            # arrow head
            h1 = (b[0] - sx * s * 0.12, b[1])
            h2 = (b[0], b[1] - sy * s * 0.12)
            d.polygon([(p(b[0]), p(b[1])), (p(h1[0]), p(h1[1])), (p(h2[0]), p(h2[1]))], fill=BLK)
    f = F(SANS, s * 0.085)
    text(d, x + s / 2, y + s * 1.10, "10 x 10 cm", f, BLK, "ms")
    text(d, x + s / 2, y + s * 1.21, "4 x 4 INCH", f, BLK, "ms")

def sterile_oval(d, cx, cy, w, h, label="STERILE R"):
    d.ellipse([p(cx - w / 2), p(cy - h / 2), p(cx + w / 2), p(cy + h / 2)], outline=RED, width=p(0.35))
    d.ellipse([p(cx - w / 2 + 0.7), p(cy - h / 2 + 0.7), p(cx + w / 2 - 0.7), p(cy + h / 2 - 0.7)], outline=RED, width=p(0.18))
    d.rectangle([p(cx - w * 0.36), p(cy - h * 0.17), p(cx + w * 0.36), p(cy + h * 0.17)], outline=RED, width=p(0.2))
    text(d, cx, cy + h * 0.09, label, F(SANS_B, h * 0.15), RED, "ms")

def barcode(d, x, y, w, h, seed=7):
    rnd = random.Random(seed)
    xx = x
    mod = w / 95.0
    pattern = [1, 0, 1] + [rnd.randint(0, 1) for _ in range(42)] + [0, 1, 0, 1, 0] + [rnd.randint(0, 1) for _ in range(42)] + [1, 0, 1]
    for i, b in enumerate(pattern):
        if b:
            guard = i < 3 or 45 <= i < 50 or i >= 92
            d.rectangle([p(xx), p(y), p(xx + mod) - 1, p(y + h + (1.2 if guard else 0))], fill=BLK)
        xx += mod
    text(d, x + w / 2, y + h + 2.6, "4 260743 960011", F(SANS, 1.5), BLK, "ms")

def ruler(d, x, y_bottom, cm=12, width=8.0):
    # vertical ruler: 0 at bottom
    d.line([p(x), p(y_bottom + 1), p(x), p(y_bottom - cm * 10 - 1)], fill=GRY, width=p(0.15))
    f = F(SANS, 1.5)
    for mm in range(cm * 10 + 1):
        yy = y_bottom - mm
        L = 3.2 if mm % 10 == 0 else (2.2 if mm % 5 == 0 else 1.3)
        d.line([p(x), p(yy), p(x + L), p(yy)], fill=BLK, width=max(1, p(0.12)))
        if mm % 10 == 0:
            text(d, x + 4.9, yy, str(mm // 10), f, BLK, "mm")
    text(d, x + 4.9, y_bottom - cm * 10 - 2.6, "cm", f, BLK, "mm")

def front():
    im, d = canvas()
    logo(d, 15.5, 27.0, 10.5)
    runs(d, 15.5, 43.5, [("CE", F(SANS_B, 2.7), RED), (" : Sterile Wound Dressing", F(SANS_B, 2.7), BLK)])
    runs(d, 15.5, 48.8, [("FSC", F(SANS_B, 2.7), RED), (" : Cavity Wound Dressing", F(SANS_B, 2.7), BLK)])
    runs(d, 15.5, 53.0, [("Performance: ", F(SANS_B, 1.5), RED), ("Interactive Regenerating Wound Dressing Matrix", F(SANS_B, 1.5), BLK)])
    lines = [
        "sterile | antibacterial | anti-biofilm | transparent | flexible | degradable |",
        "Exposed tendons and bones | Partial and full-thickness wounds |",
        "adjustable to the shape of the wound bed | porous | permeable |",
        "applicable on joints | 3D structure similar to extracellular matrix",
    ]
    f = F(SANS, 2.3)
    for i, s in enumerate(lines):
        # colour the separators red like the print
        x = 15.5
        y = 63.0 + i * 3.9
        for j, seg in enumerate(s.split("|")):
            if j:
                x += text(d, x, y, "|", f, RED)
            x += text(d, x, y, seg, f, BLK)
    ce_mark(d, 16.0, 93.0, 8.0)
    size_icon(d, 126.0, 15.0, 15.0)
    sterile_oval(d, 133.5, 40.5, 10.0, 6.0)
    barcode(d, 112.0, 107.0, 24.0, 10.5)
    ruler(d, 150.0, 129.0)
    # small peel chevron in top-right seal
    d.polygon([(p(W - 3.5), p(1.5)), (p(W - 1.5), p(3.5)), (p(W - 3.5), p(5.5))], fill=GRY)
    return im

def warn(d, x, y, s, col=RED):
    d.polygon([(p(x + s / 2), p(y)), (p(x + s), p(y + s * 0.88)), (p(x), p(y + s * 0.88))], outline=col, width=p(0.3))
    text(d, x + s / 2, y + s * 0.78, "!", F(SANS_B, s * 0.5), col, "ms")

def circ_x(d, cx, cy, r, inner=""):
    d.ellipse([p(cx - r), p(cy - r), p(cx + r), p(cy + r)], outline=RED, width=p(0.3))
    a = r * 0.7
    d.line([p(cx - a), p(cy - a), p(cx + a), p(cy + a)], fill=RED, width=p(0.3))
    if inner:
        text(d, cx, cy + r * 0.2, inner, F(SANS_B, min(r * 0.6, 1.5 * r / max(1, len(inner)) )), RED, "ms")

def qr(im, x, y, s):
    q = qrcode.QRCode(border=0, box_size=10)
    q.add_data("https://aktischicht.ch")
    q.make()
    img = q.make_image(fill_color=BLK, back_color=BG).convert("RGB").resize((p(s), p(s)), Image.NEAREST)
    im.paste(img, (p(x), p(y)))

def back():
    im, d = canvas()
    logo(d, 14.8, 22.6, 10.0)
    runs(d, 14.2, 39.8, [("Performance: ", F(SANS_B, 1.6), RED), ("Interactive Regenerating Wound Dressing Matrix", F(SANS_B, 1.6), BLK)])
    f = F(DEJ, 1.45)
    for i, s in enumerate([
        "Steriler Wundverband / Apósito Estéril para Heridas / Medicazione Sterile per Ferite /",
        "Pensos esterilizados para feridas / Pansement Stérile pour Plaies / Pansament Steril",
        "pentru Răni / Sterile Wound Dressing / Steril Yara Örtüsü",
    ]):
        text(d, 14.4, 43.3 + i * 3.6, s, f, BLK)
    text(d, 14.4, 58.8, "INDICATIONS", F(SANS_B, 1.5), RED)
    f = F(SANS, 1.6)
    for i, s in enumerate(["Diabetic foot ulcer (DFU)", "Decubitus / bedsores / pressure ulcer", "Burn wounds", "Traumatic wounds", "Skin grafts/donor sites"]):
        text(d, 14.6, 62.4 + i * 3.6, s, f, BLK)
    for i, s in enumerate(["Surgical wounds", "Cavity wounds", "Infected and non-infected wounds", "Wounds with low to", "moderate exudation (wound discharge)"]):
        text(d, 73.7, 61.5 + i * 3.6, s, f, BLK)
    text(d, 14.4, 90.0, "REMARKS", F(SANS_B, 1.5), RED)
    f = F(SANS, 1.35)
    rem = ["Use of this product must be by, or on the order of a physician (or properly licensed practitioner).",
           "Training before application is recommended.",
           "This dressing is a sterile and limited to single-use product.",
           "Do not use if there is evidence of packaging damage, or after the expiration date.",
           "Please refer to the IFU and carefully and precisely follow them.",
           "Storage: +5 °C to +35 °C. Protect from sunlight and moisture."]
    for i, s in enumerate(rem):
        y = 93.0 + i * 3.05
        warn(d, 14.4, y - 1.7, 1.9)
        text(d, 17.8, y, s, f, BLK)
    # factory icon + LOT
    d.rectangle([p(14.5), p(112.5), p(18.6), p(115.0)], outline=BLK, width=p(0.25))
    d.line([p(14.5), p(112.5), p(16), p(111.3), p(16), p(112.5), p(17.4), p(111.3), p(17.4), p(112.5)], fill=BLK, width=p(0.25))
    d.rectangle([p(13.8), p(118.0), p(20.2), p(122.0)], outline=BLK, width=p(0.3))
    text(d, 17.0, 121.2, "LOT", F(SANS_B, 1.6), BLK, "ms")
    inkjet = (70, 70, 74)
    text(d, 24.5, 118.6, "2026.11.08", F(MONO, 3.0), inkjet)
    text(d, 24.5, 123.6, "EX26110801", F(MONO, 3.0), inkjet)
    # hourglass
    hx, hy = 72.0, 108.6
    d.rectangle([p(hx), p(hy), p(hx + 3), p(hy + 4.4)], outline=BLK, width=p(0.25))
    d.polygon([(p(hx + 0.4), p(hy + 0.5)), (p(hx + 2.6), p(hy + 0.5)), (p(hx + 1.5), p(hy + 2.2))], fill=BLK)
    d.polygon([(p(hx + 0.4), p(hy + 3.9)), (p(hx + 2.6), p(hy + 3.9)), (p(hx + 1.5), p(hy + 2.2))], fill=BLK)
    text(d, 81.4, 112.4, "3 Years After Production", F(SANS, 1.7), BLK)
    f = F(SANS_B, 1.05)
    for i, s in enumerate(["Nano Fanavaran Narin Teb", "AKTISCHICHT Nano F. N. Teb ACTA1 holding, No.1462",
                           "Pharmaceutical Incubator Center of Tehran University", "of Medical Sciences, North Kargar St., Tehran, Iran"]):
        text(d, 109.5, 98.5 + i * 2.05, s, f, BLK)
    # manufacturer icon
    mx, my = 155.0, 99.0
    d.polygon([(p(mx), p(my + 5)), (p(mx), p(my + 2)), (p(mx + 1.5), p(my + 1)), (p(mx + 1.5), p(my + 2)), (p(mx + 3), p(my + 1)), (p(mx + 3), p(my + 2)),
               (p(mx + 4.3), p(my + 0.8)), (p(mx + 4.3), p(my - 0.5)), (p(mx + 5.6), p(my - 0.5)), (p(mx + 5.6), p(my + 5))], fill=BLK)
    for i, s in enumerate(["AKTISCHICHT & ADLER GmbH", "Ernst Abbe Str. 12,", "60438 Frankfurt am Main, GERMANY"]):
        text(d, 111.8, 108.8 + i * 2.2, s, f, BLK)
    for i, s in enumerate(["ACTA1 GmbH,", "Zollikerstrasse 204", "CH 8008 Zurich, SWITZERLAND"]):
        text(d, 111.8, 115.9 + i * 2.1, s, f, BLK)
    for (yy, a) in ((108.2, "EU"), (115.3, "CH")):
        d.rectangle([p(150.0), p(yy), p(161.0), p(yy + 3.5)], outline=BLK, width=p(0.25))
        d.line([p(155.0), p(yy), p(155.0), p(yy + 3.5)], fill=BLK, width=p(0.25))
        text(d, 152.5, yy + 2.5, a, F(SANS_B, 1.3), BLK, "ms")
        text(d, 158.0, yy + 2.5, "REP", F(SANS_B, 1.3), BLK, "ms")
    # right column
    qr(im, 141.0, 12.6, 16.5)
    text(d, 149.6, 33.3, "aktischicht.ch", F(SANS, 1.6), BLK, "ms")
    text(d, 149.6, 37.6, "IFU", F(SANS, 2.2), BLK, "ms")
    warn(d, 142.6, 43.3, 5.0)
    d.rectangle([p(150.8), p(43.2), p(158.0), p(48.0)], outline=RED, width=p(0.3))
    d.line([p(154.4), p(43.2), p(154.4), p(48.0)], fill=RED, width=p(0.25))
    text(d, 156.2, 47.0, "i", F(SANS_B, 2.6), RED, "ms")
    # row 2: do-not-resterilize-ish + umbrella
    d.rectangle([p(143.3), p(51.5), p(147.6), p(55.0)], outline=RED, width=p(0.25))
    d.line([p(142.6), p(50.5), p(148.2), p(56.0)], fill=RED, width=p(0.3))
    d.line([p(148.2), p(50.5), p(142.6), p(56.0)], fill=RED, width=p(0.3))
    d.pieslice([p(151.0), p(50.4), p(157.4), p(56.8)], 180, 360, fill=RED)
    d.line([p(154.2), p(53.6), p(154.2), p(57.0)], fill=RED, width=p(0.3))
    # row 3
    circ_x(d, 145.2, 61.0, 2.8)
    d.polygon([(p(151.4), p(62.0)), (p(154.2), p(60.0)), (p(157.0), p(62.0)), (p(157.0), p(64.0)), (p(151.4), p(64.0))], fill=RED)
    for k in range(8):
        a = k * math.pi / 4
        d.line([p(154.2 + math.cos(a) * 0.7), p(58.0 + math.sin(a) * 0.7), p(154.2 + math.cos(a) * 1.5), p(58.0 + math.sin(a) * 1.5)], fill=RED, width=p(0.18))
    # REF
    d.rectangle([p(143.5), p(70.6), p(148.8), p(74.1)], outline=RED, width=p(0.25))
    text(d, 146.15, 73.2, "REF", F(SANS_B, 1.5), RED, "ms")
    text(d, 151.0, 73.2, "EX/01/01", F(SANS_B, 1.3), RED)
    circ_x(d, 145.2, 80.5, 3.0, "STERILIZE")
    circ_x(d, 154.8, 80.5, 3.0, "2")
    sterile_oval(d, 146.5, 90.3, 8.5, 4.4)
    # temperature limit
    d.line([p(154.5), p(93.5), p(156.8), p(93.5), p(156.8), p(86.8), p(159.0), p(86.8)], fill=RED, width=p(0.3))
    d.line([p(155.6), p(93.5), p(156.4), p(87.4)], fill=RED, width=p(0.5))
    text(d, 159.2, 87.2, "+35", F(SANS, 0.9), RED)
    text(d, 152.8, 94.0, "+5", F(SANS, 0.9), RED)
    return im

def height_to_normal(h, strength):
    gy, gx = np.gradient(h.astype(np.float32))
    nx, ny, nz = -gx * strength, gy * strength, np.ones_like(h, dtype=np.float32)
    l = np.sqrt(nx * nx + ny * ny + nz * nz)
    n = np.stack([nx / l, ny / l, nz / l], -1)
    return Image.fromarray(((n * 0.5 + 0.5) * 255).astype(np.uint8))

def rib_normal(w_mm, h_mm, sx, sy, px=8, period=0.85):
    """parallel heat-seal ribs running along each edge (as on the real pouch)"""
    Wp, Hp = int(w_mm * px), int(h_mm * px)
    yy, xx = np.mgrid[0:Hp, 0:Wp] / px
    ex = np.minimum(xx, w_mm - xx); ey = np.minimum(yy, h_mm - yy)
    in_x = (ex < sx - 0.6) & (ex > 0.5); in_y = (ey < sy - 0.6) & (ey > 0.5)
    rib_x = 0.5 + 0.5 * np.sin(xx * 2 * math.pi / period)
    rib_y = 0.5 + 0.5 * np.sin(yy * 2 * math.pi / period)
    h = np.where(in_x, rib_x, np.where(in_y, rib_y, 0.0))
    h = np.asarray(Image.fromarray((h * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6)), np.float32) / 255
    return height_to_normal(h, 2.5)

def seal_normal(w_mm, h_mm, seal_mm, px=8):
    """crimp crosshatch in seal border, flat elsewhere"""
    Wp, Hp = int(w_mm * px), int(h_mm * px)
    yy, xx = np.mgrid[0:Hp, 0:Wp] / px
    pat = 0.5 + 0.25 * np.sin((xx + yy) * 2 * math.pi / 0.9) + 0.25 * np.sin((xx - yy) * 2 * math.pi / 0.9)
    edge = np.minimum.reduce([xx, yy, w_mm - xx, h_mm - yy])
    m = np.clip((seal_mm - 0.6 - edge) / 0.4, 0, 1) * np.clip(edge / 0.4, 0, 1)
    h = pat * m
    return height_to_normal(h, 3.0)

def foil_normal(size=2048, seed=3):
    """crinkled aluminium foil: sum of random ridges + fine brushing"""
    rng = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:size, 0:size] / size
    h = np.zeros((size, size), np.float32)
    for _ in range(70):
        a = rng.uniform(0, math.pi)
        c = rng.uniform(-1, 1.5)
        dist = (xx * math.cos(a) + yy * math.sin(a) - c)
        wdt = rng.uniform(0.004, 0.02)
        h += rng.uniform(0.3, 1.0) * np.exp(-(dist / wdt) ** 2)
    img = Image.fromarray((h / h.max() * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2))
    h = np.asarray(img, np.float32) / 255.0
    h += rng.normal(0, 1, (size, 1)).astype(np.float32) * 0.004  # brushing along x
    return height_to_normal(h, 22.0)

if __name__ == "__main__":
    for nm, fn in (("front", front), ("back", back)):
        content = fn()
        big = Image.new("RGB", (p(FW), p(FH)), BG)
        big.paste(content.crop((p(SEAL), p(SEAL), p(W - SEAL), p(H - SEAL))), (p((FW - W) / 2 + SEAL), p((FH - H) / 2 + SEAL)))
        d = ImageDraw.Draw(big)
        c = (232, 232, 230)
        for box in ([0, 0, FW, SY], [0, FH - SY, FW, FH], [0, 0, SX, FH], [FW - SX, 0, FW, FH]):
            d.rectangle([p(v) for v in box], fill=c)
        if nm == "front":
            d.polygon([(p(FW - 3.5), p(1.5)), (p(FW - 1.5), p(3.5)), (p(FW - 3.5), p(5.5))], fill=GRY)
        arr = np.asarray(big).astype(np.float32)
        bgm = (np.abs(arr - np.array(BG)).sum(-1) < 6) | (np.abs(arr - np.array((232, 232, 230))).sum(-1) < 6)
        wm = np.asarray(watermark(big.size), np.float32)[..., None] / 255 * bgm[..., None] * 0.55
        arr = arr * (1 - wm) + np.array((228, 228, 226), np.float32) * wm
        Image.fromarray(arr.astype(np.uint8)).save(f"{OUT}/pouch_{nm}_basecolor.png", optimize=True)
    rib_normal(FW, FH, SX, SY).save(f"{OUT}/pouch_seal_normal.png", optimize=True)
    foil_normal().save(f"{OUT}/foil_crinkle_normal.png", optimize=True)
    print("ok")
