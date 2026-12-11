"""Draw the Ridged Ant Shelter as an exploded isometric assembly diagram.

Every outline comes from the laser-cut SVGs inside the kit zip, so the parts
keep their real shapes and proportions (all units are millimetres). Run:

    python3 scripts/exploded-diagram.py

It reads public/shelter/ridged-shelter-laser-files.zip and writes
public/shelter/ridged-shelter-exploded.svg (static) and
public/shelter/ridged-shelter-assembly.svg (parts that slide together, used by
the Shelter tab's Assemble button).
"""
import math
import re
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ZIP = ROOT / "public/shelter/ridged-shelter-laser-files.zip"
OUT = ROOT / "public/shelter/ridged-shelter-exploded.svg"

PLY = 6.0   # plywood thickness
ACR = 3.0   # acrylic thickness


def outlines(name):
    """Return [outer, *holes] as lists of (x, y) from one laser SVG."""
    with zipfile.ZipFile(ZIP) as z:
        svg = z.read(f"Laser/SVG/{name}.svg").decode()
    polys = re.findall(r'points="([^"]+)"', svg)
    return [[tuple(map(float, p.split(","))) for p in poly.split()] for poly in polys]


# ---------- Dimetric projection (7° / 42°): viewer in front, a little right and above ----------
# x (across) runs 7° below horizontal at full length; z (depth) runs 42° up and
# back at half length; y is vertical. Lengths along x and y stay true scale.
AX = (math.cos(math.radians(7)), math.sin(math.radians(7)))
AZ = (0.5 * math.cos(math.radians(42)), -0.5 * math.sin(math.radians(42)))
# The direction that projects to a single point (towards the viewer).
_c = -AX[0] / AZ[0]
VIEW = (1.0, AX[1] + _c * AZ[1], _c)


def proj(p):
    x, y, z = p
    return (x * AX[0] + z * AZ[0], x * AX[1] + z * AZ[1] - y)


def depth(p):
    return p[0] * VIEW[0] + p[1] * VIEW[1] + p[2] * VIEW[2]  # bigger = nearer


def add(p, q):
    return (p[0] + q[0], p[1] + q[1], p[2] + q[2])


def scale(v, k):
    return (v[0] * k, v[1] * k, v[2] * k)


class Plate:
    """A flat part: a 2D outline placed in 3D and extruded by its thickness."""

    def __init__(self, num, shape, to3d, normal, thick, offset, kind="wood"):
        self.num, self.kind = num, kind
        outer, *holes = shape
        near = [add(to3d(u, v), offset) for u, v in outer]
        self.thick = scale(normal, -thick)  # extrude away from the viewer
        self.normal = normal
        self.near = near
        self.far = [add(p, self.thick) for p in near]
        self.holes = [[add(to3d(u, v), offset) for u, v in h] for h in holes]
        self.to3d = lambda u, v: add(to3d(u, v), offset)

    def centre(self):
        n = len(self.near)
        return tuple(sum(p[i] for p in self.near) / n for i in range(3))

    def svg(self, T):
        fill, side, stroke = {
            "wood": ("#FFFFFF", "#E4E4E4", "#111111"),
            "clear": ("#EAF4F9", "#C9DFEA", "#3F6F86"),
        }[self.kind]
        out = []
        # Side walls that face the viewer, farthest first.
        n = len(self.near)
        quads = []
        for i in range(n):
            a, b = self.near[i], self.near[(i + 1) % n]
            a2, b2 = self.far[i], self.far[(i + 1) % n]
            e = (b[0] - a[0], b[1] - a[1], b[2] - a[2])
            # Outward normal of this edge, then keep it only if it faces us.
            c = self.centre()
            m = ((a[0] + b[0]) / 2 - c[0], (a[1] + b[1]) / 2 - c[1], (a[2] + b[2]) / 2 - c[2])
            nrm = cross(e, self.normal)
            if dot(nrm, m) < 0:
                nrm = scale(nrm, -1)
            if dot(nrm, VIEW) <= 0:
                continue
            quads.append((depth(a) + depth(b), [a, b, b2, a2]))
        for _, q in sorted(quads, key=lambda t: t[0]):
            out.append(poly(q, T, side, stroke, 1.6))
        out.append(poly(self.near, T, fill, stroke, 2.6, opacity=0.92 if self.kind == "clear" else None))
        for h in self.holes:
            out.append(poly(h, T, "#F2F2F2" if self.kind == "wood" else "#FFFFFF", stroke, 1.6))
        return "\n".join(out)


def cross(a, b):
    return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


def dot(a, b):
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def poly(pts, T, fill, stroke, w, opacity=None):
    d = " ".join(f"{T(p)[0]:.1f},{T(p)[1]:.1f}" for p in pts)
    op = f' fill-opacity="{opacity}"' if opacity else ""
    return f'<polygon points="{d}" fill="{fill}"{op} stroke="{stroke}" stroke-width="{w}" stroke-linejoin="round"/>'


# ---------- Assembled geometry (mm). x across, y up, z from front to back ----------
# Rails run front to back. Each arch sits on a 12 mm tenon against the rail
# shoulder, so the front arch spans z 6-12 and the rear arch z 120-126.
front, rear, rail, panel, sign = (outlines(n) for n in (
    "01-front-arch", "02-rear-arch-with-sign-tab", "03-side-rail", "04-clear-roof-panel", "05-ant-nest-sign"))

SLOPE = math.atan2(25.2, 90.0)            # arch shoulder slope
SIN, COS = math.sin(SLOPE), math.cos(SLOPE)
RIDGE = (90.0, 153.0)                     # peak of the roof line (front arch top)

# Exploded offsets: arches slide off the rails, roof and sign lift straight up.
DZ_FRONT = (0.0, 0.0, -120.0)
DZ_REAR = (0.0, 0.0, 110.0)
UP_SIGN = add(DZ_REAR, (0.0, 140.0, 0.0))
UP_ROOF_R = (0.0, 120.0, 0.0)
UP_ROOF_L = (0.0, 120.0, 0.0)

PLACE = [
    lambda u, v: (u, 153.0 - v, 6.0),
    lambda u, v: (u, 182.0 - v, 120.0),
    lambda u, v: (14.0, 100.0 - v, u),
    lambda u, v: (172.0, 100.0 - v, u),
    lambda u, v: (RIDGE[0] - u * COS - ACR * SIN, RIDGE[1] - u * SIN + ACR * COS, v - 3.0),
    lambda u, v: (RIDGE[0] + u * COS + ACR * SIN, RIDGE[1] - u * SIN + ACR * COS, v - 3.0),
    lambda u, v: (33.0 + u, 272.0 - v, 117.0),
]
OUTLINE_SRC = [front, rear, rail, rail, panel, panel, sign]
THICK = [PLY, PLY, PLY, PLY, ACR, ACR, ACR]

parts = [
    Plate(1, front, lambda u, v: (u, 153.0 - v, 6.0), (0, 0, -1), PLY, DZ_FRONT),
    Plate(2, rear, lambda u, v: (u, 182.0 - v, 120.0), (0, 0, -1), PLY, DZ_REAR),
    Plate(3, rail, lambda u, v: (14.0, 100.0 - v, u), (1, 0, 0), PLY, (0, 0, 0)),
    Plate(3, rail, lambda u, v: (172.0, 100.0 - v, u), (1, 0, 0), PLY, (0, 0, 0)),
    Plate(4, panel, lambda u, v: (RIDGE[0] - u * COS - ACR * SIN, RIDGE[1] - u * SIN + ACR * COS, v - 3.0),
          (-SIN, COS, 0), ACR, UP_ROOF_L, kind="clear"),
    Plate(4, panel, lambda u, v: (RIDGE[0] + u * COS + ACR * SIN, RIDGE[1] - u * SIN + ACR * COS, v - 3.0),
          (SIN, COS, 0), ACR, UP_ROOF_R, kind="clear"),
    Plate(5, sign, lambda u, v: (33.0 + u, 272.0 - v, 117.0), (0, 0, -1), ACR, UP_SIGN),
]

# ---------- Fit to the page ----------
pts = [proj(p) for part in parts for p in part.near + part.far]
minx, maxx = min(p[0] for p in pts), max(p[0] for p in pts)
miny, maxy = min(p[1] for p in pts), max(p[1] for p in pts)
W, PAD, TOP = 900, 80, 40
K = (W - 2 * PAD) / (maxx - minx)
H = TOP + (maxy - miny) * K + 70


def T(p):
    x, y = proj(p)
    return ((x - minx) * K + PAD, (y - miny) * K + TOP)


def line(a, b, dash=True, w=2, color="#111111", arrow=False):
    (x1, y1), (x2, y2) = T(a), T(b)
    d = ' stroke-dasharray="10 8"' if dash else ""
    m = ' marker-end="url(#arrow)"' if arrow else ""
    return f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{color}" stroke-width="{w}"{d}{m}/>'


svg = []
# Alignment lines: rail tenons into the arch slots, sign bolts into the tab.
for x in (11.0, 169.0):
    svg.append(line((x, 90.0, 0.0), add((x, 90.0, -12.0), DZ_FRONT)))
    svg.append(line((x, 90.0, 132.0), add((x, 90.0, 140.0), DZ_REAR)))
for x in (83.0, 97.0):
    svg.append(line(add((x, 170.0, 117.0), UP_SIGN), add((x, 170.0, 117.0), DZ_REAR)))
# Roof panels drop straight down onto the arch slopes.
for x in (28.0, 152.0):
    y = 153.0 - abs(90.0 - x) * SIN / COS + 120.0
    svg.append(line((x, y - 8.0, -3.0), (x, y - 58.0, -3.0), dash=False, w=3, arrow=True))

# Parts, farthest first.
N_LINES = len(svg)
for part in sorted(parts, key=lambda p: depth(p.centre())):
    svg.append(part.svg(T))
N_PARTS_END = len(svg)

# Sign lettering and QR space, drawn in the sign's own plane.
o = T(add((33.0, 272.0, 117.0), UP_SIGN))
m = f"matrix({AX[0] * K:.4f},{AX[1] * K:.4f},0,{K:.4f},{o[0]:.1f},{o[1]:.1f})"
svg.append(
    f'<g transform="{m}"><text x="57" y="19" text-anchor="middle" font-family="Montserrat, Arial, sans-serif" '
    f'font-size="13" font-weight="700" fill="#111">ANT NEST</text>'
    f'<rect x="21" y="26" width="72" height="72" fill="none" stroke="#111" stroke-width="0.6" stroke-dasharray="3 2"/>'
    f'<text x="57" y="66" text-anchor="middle" font-family="Montserrat, Arial, sans-serif" font-size="9" fill="#555">QR code</text></g>'
)

# Dimension lines along true-length axes.
def dim(a, b, label, off):
    a2, b2 = add(a, off), add(b, off)
    (x1, y1), (x2, y2) = T(a2), T(b2)
    mx, my = (x1 + x2) / 2, (y1 + y2) / 2
    ang = math.degrees(math.atan2(y2 - y1, x2 - x1))
    return (
        line(a, a2, dash=False, w=1.4, color="#666") + line(b, b2, dash=False, w=1.4, color="#666")
        + f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="#666" stroke-width="1.8" '
        f'marker-start="url(#tick)" marker-end="url(#tick)"/>'
        f'<text transform="translate({mx:.1f} {my:.1f}) rotate({ang:.1f})" y="-10" text-anchor="middle" '
        f'font-family="Montserrat, Arial, sans-serif" font-size="26" font-weight="600" fill="#444">{label}</text>'
    )

svg.append(dim(add((0, 0, 6), DZ_FRONT), add((180, 0, 6), DZ_FRONT), "180 mm", (0, 0, -30)))
svg.append(dim((172, 80, 0), (172, 80, 132), "132 mm", (0, -34, 0)))
svg.append(dim(add((147, 158, 117), UP_SIGN), add((147, 272, 117), UP_SIGN), "114 mm", (22, 0, 0)))

# Numbered callouts.
CALL = [
    (1, add((2, 110, 6), DZ_FRONT), (-48, 0)),
    (2, add((178, 115, 120), DZ_REAR), (48, 0)),
    (3, (172, 100, 100), (44, -30)),
    (4, add((176, 128, 100), UP_ROOF_R), (48, -10)),
    (4, add((4, 128, 30), UP_ROOF_L), (-48, 0)),
    (5, add((33, 240, 117), UP_SIGN), (-48, 0)),
]
for n, p, (dx, dy) in CALL:
    x, y = T(p)
    cx, cy = x + dx, y + dy
    svg.append(f'<line x1="{x:.1f}" y1="{y:.1f}" x2="{cx:.1f}" y2="{cy:.1f}" stroke="#111" stroke-width="2"/>')
    svg.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="5" fill="#111"/>')
    svg.append(f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="27" fill="#fff" stroke="#111" stroke-width="3"/>')
    svg.append(f'<text x="{cx:.1f}" y="{cy + 10:.1f}" text-anchor="middle" font-family="Montserrat, Arial, sans-serif" '
               f'font-size="28" font-weight="700" fill="#111">{n}</text>')

defs = (
    '<defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">'
    '<path d="M0 0 L10 5 L0 10 z" fill="#111"/></marker>'
    '<marker id="tick" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="8" markerHeight="8" orient="auto">'
    '<path d="M5 0 V10" stroke="#666" stroke-width="1.5"/></marker></defs>'
)
title = "Ridged Ant Shelter, exploded view: two plywood arches slide onto two side rails, two clear roof panels drop onto the arch slopes, and the ANT NEST sign bolts to the tab on the rear arch. Drawn to scale from the laser-cut files."
OUT.write_text(
    f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H:.0f}" role="img" aria-label="{title}">'
    f"<title>{title}</title>{defs}<rect width=\"100%\" height=\"100%\" fill=\"#fff\"/>\n" + "\n".join(svg) + "\n</svg>\n"
)
print(f"wrote {OUT.relative_to(ROOT)}  {W}x{H:.0f}  scale {K:.3f} px/mm")

# ---------- Animated version for the Shelter tab ----------
# Same drawing, but each part is drawn where it sits when assembled and wrapped
# in a group that CSS can slide by --dx/--dy back out to its exploded spot.
# Exploding is a pure 3D move, so on screen it is a plain 2D translation.
ANIM = ROOT / "public/shelter/ridged-shelter-assembly.svg"
OFFSETS = [DZ_FRONT, DZ_REAR, (0, 0, 0), (0, 0, 0), UP_ROOF_L, UP_ROOF_R, UP_SIGN]
order = sorted(range(len(parts)), key=lambda i: depth(parts[i].centre()))
anim = []
for i in order:
    p = parts[i]
    off = OFFSETS[i]
    flat = Plate(p.num, OUTLINE_SRC[i], PLACE[i], p.normal, THICK[i], (0, 0, 0), kind=p.kind)
    dx, dy = proj(off)
    body = flat.svg(T)
    if p.num == 5:
        o5 = T((33.0, 272.0, 117.0))
        m5 = f"matrix({AX[0] * K:.4f},{AX[1] * K:.4f},0,{K:.4f},{o5[0]:.1f},{o5[1]:.1f})"
        body += (f'<g transform="{m5}"><text x="57" y="19" text-anchor="middle" font-family="Montserrat, Arial, sans-serif" '
                 f'font-size="13" font-weight="700" fill="#111">ANT NEST</text>'
                 f'<rect x="21" y="26" width="72" height="72" fill="none" stroke="#111" stroke-width="0.6" stroke-dasharray="3 2"/></g>')
    anim.append(f'<g class="part part--{p.num}" style="--dx:{dx * K:.1f}px;--dy:{dy * K:.1f}px">{body}</g>')
ANIM.parent.mkdir(exist_ok=True)
ANIM.write_text(
    f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H:.0f}" role="img" aria-label="{title}">'
    f"{defs}<rect width=\"100%\" height=\"100%\" fill=\"#fff\"/>\n"
    f'<g class="notes">{"".join(svg[:N_LINES])}</g>\n' + "\n".join(anim)
    # Skip the exploded sign lettering right after the parts: the sign group has its own.
    + f'\n<g class="notes">{"".join(svg[N_PARTS_END + 1:])}</g>\n</svg>\n'
)
print(f"wrote {ANIM.relative_to(ROOT)}")
