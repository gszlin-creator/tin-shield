#!/usr/bin/env python3
"""Write the Drowned Cellars monsters as MagicaVoxel models.

Run from the repo root: python3 scripts/models/build_monsters.py
Files land in public/models/monsters/<id>.vox with a .json beside each.

Every monster faces +Y with +Z up, like the heroes, and is built at the
hero's density (one voxel is the same size as one goblin voxel), so sizes
compare directly. `parts` in the .json are the pieces the dungeon panel
animates. Palette indices in EMISSIVE glow.
"""

import json
import math
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2] / "public" / "models" / "monsters"

PALETTE = {
    1: (86, 72, 64, 255),  # rat fur
    2: (62, 52, 48, 255),  # rat fur dark
    3: (128, 110, 94, 255),  # rat belly
    4: (226, 150, 150, 255),  # pink skin (ears, tail, paws)
    5: (190, 112, 116, 255),  # pink shade
    6: (236, 220, 150, 255),  # yellow teeth
    7: (232, 64, 52, 255),  # red eye (glows)
    8: (24, 18, 16, 255),  # black
    9: (110, 190, 90, 255),  # slime
    10: (78, 150, 66, 255),  # slime dark
    11: (170, 230, 130, 255),  # slime highlight
    12: (120, 80, 46, 255),  # cask wood
    13: (88, 56, 32, 255),  # cask wood dark
    14: (120, 120, 124, 255),  # iron hoop
    15: (150, 176, 160, 255),  # drowned skin
    16: (112, 140, 128, 255),  # drowned skin shade
    17: (52, 64, 80, 255),  # coat navy
    18: (36, 44, 58, 255),  # coat dark
    19: (40, 32, 28, 255),  # hat / boots
    20: (200, 206, 214, 255),  # steel
    21: (255, 190, 90, 255),  # lantern flame (glows)
    22: (180, 150, 70, 255),  # brass
    23: (200, 220, 236, 255),  # eye pale
    24: (100, 64, 36, 255),  # crate
    25: (140, 96, 56, 255),  # crate light
    26: (176, 48, 56, 255),  # tongue
    27: (60, 20, 24, 255),  # maw
    28: (58, 92, 96, 255),  # eel back
    29: (96, 150, 140, 255),  # eel side
    30: (196, 214, 170, 255),  # eel belly
    31: (210, 160, 60, 255),  # rusted gold crown
    32: (150, 100, 44, 255),  # crown rust
    33: (130, 40, 54, 255),  # royal robe
    34: (96, 28, 40, 255),  # robe shade
    35: (150, 240, 220, 255),  # wisp core (glows)
    36: (90, 180, 170, 255),  # wisp flame (glows)
    37: (64, 70, 74, 255),  # dark iron
    38: (96, 104, 110, 255),  # iron
    39: (136, 146, 150, 255),  # iron light
    40: (210, 200, 170, 255),  # barnacle
    41: (66, 110, 70, 255),  # weed
    42: (120, 240, 210, 255),  # warden eye (glows)
    43: (44, 54, 50, 255),  # wisp cage
    44: (90, 72, 52, 255),  # halberd shaft
    # Sunken Chapel
    45: (70, 84, 96, 255),  # habit slate
    46: (52, 62, 74, 255),  # habit dark
    47: (226, 216, 196, 255),  # bone / wax
    48: (255, 214, 120, 255),  # candle flame (glows)
    49: (255, 246, 210, 255),  # flame core (glows)
    50: (150, 110, 46, 255),  # bell bronze
    51: (104, 80, 38, 255),  # bronze shade
    52: (88, 140, 120, 255),  # verdigris
    53: (200, 90, 60, 255),  # crab shell
    54: (150, 60, 44, 255),  # crab shell dark
    55: (110, 70, 44, 255),  # pew wood
    56: (80, 50, 30, 255),  # pew wood dark
    57: (140, 120, 170, 255),  # abbess veil lilac
    58: (100, 84, 130, 255),  # veil shade
    63: (180, 230, 255, 255),  # pale glow eye (glows)
    64: (236, 228, 214, 255),  # wimple
}

EMISSIVE = [7, 21, 35, 36, 42, 48, 49, 63]


def write_vox(name: str, grid: "Grid", meta: dict) -> None:
    ROOT.mkdir(parents=True, exist_ok=True)
    path = ROOT / f"{name}.vox"
    voxels = [(x, y, z, c) for (x, y, z), c in sorted(grid.cells.items()) if c]

    def chunk(tag: bytes, content: bytes, children: bytes = b"") -> bytes:
        return tag + struct.pack("<ii", len(content), len(children)) + content + children

    size = struct.pack("<iii", grid.sx, grid.sy, grid.sz)
    xyzi = struct.pack("<i", len(voxels)) + b"".join(struct.pack("<BBBB", *v) for v in voxels)
    rgba = bytearray(256 * 4)
    # MagicaVoxel stores palette index i at slot i - 1.
    for index, color in PALETTE.items():
        rgba[(index - 1) * 4 : index * 4] = bytes(color)
    for i in range(256):
        if rgba[i * 4 + 3] == 0:
            rgba[i * 4 + 3] = 255
    main = chunk(b"SIZE", size) + chunk(b"XYZI", xyzi) + chunk(b"RGBA", bytes(rgba))
    path.write_bytes(b"VOX " + struct.pack("<i", 150) + chunk(b"MAIN", b"", main))
    meta = {"emissive": EMISSIVE, **meta}
    path.with_suffix(".json").write_text(json.dumps(meta, indent=2) + "\n")
    print(f"public/models/monsters/{name}.vox  {grid.sx}x{grid.sy}x{grid.sz}  {len(voxels)} voxels")


class Grid:
    def __init__(self, sx: int, sy: int, sz: int):
        self.sx, self.sy, self.sz = sx, sy, sz
        self.cells: dict[tuple[int, int, int], int] = {}

    def set(self, x, y, z, color: int) -> None:
        x, y, z = int(x), int(y), int(z)
        if 0 <= x < self.sx and 0 <= y < self.sy and 0 <= z < self.sz and color:
            self.cells[(x, y, z)] = color

    def get(self, x, y, z) -> int:
        return self.cells.get((int(x), int(y), int(z)), 0)

    def fill(self, x0, y0, z0, x1, y1, z1, color) -> None:
        for z in range(int(z0), int(z1)):
            for y in range(int(y0), int(y1)):
                for x in range(int(x0), int(x1)):
                    self.set(x, y, z, color(x, y, z) if callable(color) else color)

    def carve(self, x0, y0, z0, x1, y1, z1) -> None:
        for z in range(int(z0), int(z1)):
            for y in range(int(y0), int(y1)):
                for x in range(int(x0), int(x1)):
                    self.cells.pop((x, y, z), None)

    def blob(self, cx, cy, cz, rx, ry, rz, color) -> None:
        """Ellipsoid centred on (cx, cy, cz). `color` may take (x, y, z, d) where d is 0 at the centre and 1 at the skin."""
        for z in range(int(cz - rz - 1), int(cz + rz + 2)):
            for y in range(int(cy - ry - 1), int(cy + ry + 2)):
                for x in range(int(cx - rx - 1), int(cx + rx + 2)):
                    d = ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 + ((z + 0.5 - cz) / rz) ** 2
                    if d <= 1:
                        self.set(x, y, z, color(x, y, z, d) if callable(color) else color)

    def line(self, a, b, color, r=0.0) -> None:
        """A rod from a to b, r voxels thick about its axis (0 means a single voxel line)."""
        steps = int(max(abs(b[i] - a[i]) for i in range(3)) * 2) + 1
        for s in range(steps + 1):
            t = s / steps
            p = [a[i] + (b[i] - a[i]) * t for i in range(3)]
            if r <= 0:
                self.set(round(p[0]), round(p[1]), round(p[2]), color)
            else:
                self.blob(p[0], p[1], p[2], r, r, r, color)


def part(box, pivot) -> dict:
    return {"box": list(box), "pivot": list(pivot)}


def fur(dark: int, light: int, seed: int = 0):
    return lambda x, y, z, d=0: dark if (x * 3 + y * 5 + z * 7 + seed) % 5 == 0 else light


# ---------------------------------------------------------------- bilge rat


def rat() -> None:
    """A fat, scruffy bilge rat. Faces +Y. Head bobs to bite, tail swishes."""
    g = Grid(14, 34, 16)
    body = fur(2, 1, 1)
    g.blob(7, 13, 6, 5.2, 8, 5, lambda x, y, z, d: 3 if z < 4 and d > 0.4 and 4 < x < 10 else body(x, y, z))
    # Haunches, so it sits low and wide at the back.
    g.blob(4, 9, 4, 2.6, 4, 3.4, body)
    g.blob(10, 9, 4, 2.6, 4, 3.4, body)
    # Scruff along the spine.
    for y in range(6, 20, 2):
        g.set(7, y, 11 + (y // 2) % 2, 2)
    # Head, a wedge toward the snout.
    g.blob(7, 23, 7, 4, 4.5, 3.8, body)
    g.blob(7, 27, 6, 2.4, 3, 2.4, body)
    g.fill(6, 29, 5, 8, 31, 7, 4)  # nose
    g.set(6, 31, 6, 8)
    g.set(7, 31, 6, 8)
    # Buck teeth.
    g.fill(6, 29, 3, 8, 30, 5, 6)
    # Mean red eyes, one bigger than the other.
    g.fill(3, 25, 8, 5, 27, 10, 7)
    g.fill(10, 25, 8, 11, 26, 9, 7)
    g.set(10, 26, 9, 8)
    # Ears: round, pink inside, one notched.
    for side, x0 in ((-1, 2), (1, 10)):
        g.fill(x0, 21, 10, x0 + 3, 22, 14, 1)
        g.fill(x0 + (1 if side < 0 else 0), 22, 11, x0 + (3 if side < 0 else 2), 23, 13, 4)
    g.carve(12, 21, 13, 13, 23, 14)
    # Whiskers.
    for x0, x1 in ((4, 1), (10, 13)):
        g.line((x0, 29, 6), (x1, 30, 7), 8)
    # Paws.
    for x in (3, 10):
        g.fill(x, 18, 0, x + 2, 21, 2, 4)
        g.fill(x, 7, 0, x + 2, 10, 2, 4)
    # Tail, a long pink curl out the back.
    pts = [(7, 5, 4), (7, 2, 3), (8, 0, 4)]
    g.line(pts[0], pts[1], 4, 0.7)
    g.line(pts[1], pts[2], 5, 0.5)
    meta = {
        "parts": {
            "head": part((0, 20, 0, 14, 34, 16), (7, 20, 7)),
            "tail": part((0, 0, 0, 14, 5, 16), (7, 5, 4)),
        }
    }
    write_vox("rat", g, meta)


# ---------------------------------------------------------------- cask slime


def slime() -> None:
    """A slime that ate a cask and kept the staves. Squashes as it hops."""
    g = Grid(22, 22, 20)

    def goo(x, y, z, d):
        if d > 0.82 and z > 10 and (x + z) % 4 == 0:
            return 11
        if z < 3:
            return 10
        return 9

    g.blob(11, 11, 8, 10, 10, 8.5, goo)
    g.blob(11, 11, 3, 10.6, 10.6, 3, 10)  # wide puddle base
    # Cask staves sticking out of the top and sides, with an iron hoop.
    for i, (x, y) in enumerate(((5, 4), (16, 5), (4, 15), (17, 16))):
        g.fill(x, y, 10, x + 2, y + 1, 18 + (i % 2), 12 if i % 2 else 13)
    for x in range(3, 19):
        g.set(x, 2, 13, 14)
    g.fill(2, 2, 12, 3, 20, 13, 14)
    # A floating bung and a fish skeleton inside.
    g.fill(14, 9, 9, 16, 11, 11, 13)
    g.line((5, 12, 6), (10, 12, 6), 23)
    for x in (6, 8):
        g.set(x, 12, 7, 23)
        g.set(x, 12, 5, 23)
    # Two googly eyes and a wide mouth on the front.
    for x0 in (6, 13):
        g.fill(x0, 19, 10, x0 + 3, 21, 13, 23)
        g.fill(x0 + 1, 21, 10, x0 + 2, 22, 12, 8)
    g.fill(7, 20, 6, 15, 22, 7, 27)
    g.fill(8, 20, 7, 14, 21, 8, 27)
    write_vox("slime", g, {"parts": {}})


# ---------------------------------------------------------------- drowned smuggler


def smuggler() -> None:
    """A drowned smuggler: sea-pale, tricorn, cutlass, a lantern that still burns."""
    g = Grid(20, 12, 32)
    cx = 10
    # Boots and legs.
    for x0 in (6, 11):
        g.fill(x0, 4, 0, x0 + 3, 9, 3, 19)
        g.fill(x0, 5, 3, x0 + 3, 8, 10, 18)
    # Coat: long, ragged hem.
    g.fill(5, 3, 9, 15, 9, 20, lambda x, y, z: 18 if x in (5, 14) or z == 9 else 17)
    for x in range(5, 15, 3):
        g.carve(x, 3, 9, x + 1, 9, 10)
    g.fill(9, 8, 10, 11, 9, 20, 16)  # open shirt, skin
    g.fill(5, 3, 14, 15, 9, 15, 19)  # belt
    g.set(cx, 9, 14, 22)
    # Weed hanging off the shoulders.
    for x, z in ((6, 17), (13, 16), (8, 18)):
        g.fill(x, 9, z - 3, x + 1, 10, z, 41)
    # Arms.
    g.fill(2, 4, 12, 5, 8, 20, 17)
    g.fill(15, 4, 12, 18, 8, 20, 17)
    g.fill(2, 4, 10, 5, 8, 12, 15)
    g.fill(15, 4, 10, 18, 8, 12, 15)
    # Cutlass in the right hand (x low side), blade up and forward.
    g.fill(3, 6, 10, 4, 10, 11, 22)
    g.line((3, 8, 11), (3, 10, 19), 20)
    g.line((3, 9, 11), (3, 11, 18), 20)
    # Lantern in the left hand.
    g.fill(15, 6, 6, 18, 9, 7, 22)
    g.fill(15, 6, 7, 18, 9, 9, 21)
    g.fill(15, 6, 9, 18, 9, 10, 22)
    g.set(16, 7, 10, 37)
    # Head: gaunt, pale, one eye socket empty.
    g.fill(6, 2, 20, 14, 10, 27, lambda x, y, z: 16 if (x + z) % 4 == 0 else 15)
    g.fill(7, 10, 23, 9, 11, 25, 23)
    g.set(8, 11, 24, 8)
    g.fill(11, 10, 23, 13, 11, 25, 8)
    g.fill(8, 10, 21, 12, 11, 22, 8)  # grim mouth
    g.set(9, 10, 21, 6)
    # Tricorn.
    g.fill(4, 1, 27, 16, 11, 28, 19)
    g.fill(6, 3, 28, 14, 9, 31, 19)
    g.carve(4, 1, 27, 6, 3, 28)
    g.carve(14, 1, 27, 16, 3, 28)
    g.set(cx, 10, 28, 22)
    meta = {
        "parts": {
            "legR": part((5, 0, 0, 10, 12, 9), (7, 6, 9)),
            "legL": part((10, 0, 0, 15, 12, 9), (12, 6, 9)),
            "armR": part((0, 0, 5, 5, 12, 20), (4, 6, 19)),
            "armL": part((15, 0, 5, 20, 12, 20), (16, 6, 19)),
            "head": part((3, 0, 20, 17, 12, 32), (10, 6, 20)),
        }
    }
    write_vox("smuggler", g, meta)


# ---------------------------------------------------------------- crate mimic


def mimic() -> None:
    """A smuggler's crate that bites. The lid opens on a hinge at the back."""
    g = Grid(20, 18, 20)

    def plank(x, y, z):
        edge = x in (1, 18) or y in (1, 16) or z in (0, 10)
        if edge:
            return 24
        return 25 if (z // 3) % 2 == 0 else 24

    # Box, hollow, open at the top.
    g.fill(1, 1, 0, 19, 17, 11, plank)
    g.carve(3, 3, 3, 17, 15, 11)
    g.fill(3, 3, 3, 17, 15, 5, 27)  # dark inside
    g.fill(5, 8, 5, 15, 15, 6, 26)  # tongue
    g.fill(8, 14, 6, 12, 18, 7, 26)  # tongue lolling over the front
    g.fill(9, 17, 3, 11, 18, 6, 26)
    # Teeth along the bottom rim.
    for x in range(3, 17, 2):
        g.set(x, 15, 10, 6)
        g.set(x, 15, 9, 6)
    # Iron corners and a stencil mark.
    for x in (1, 18):
        for y in (1, 16):
            g.fill(x, y, 0, x + 1, y + 1, 11, 14)
    g.fill(6, 17, 3, 8, 18, 5, 23)
    # Lid, separate part, with upper teeth and two eyes in the gap.
    g.fill(0, 0, 11, 20, 18, 14, plank)
    g.fill(1, 1, 14, 19, 17, 15, 24)
    for x in range(4, 17, 2):
        g.set(x, 16, 10, 6)
    g.fill(4, 15, 11, 7, 16, 13, 7)
    g.fill(13, 15, 11, 16, 16, 13, 7)
    g.fill(9, 17, 11, 11, 18, 13, 14)  # lock hasp
    g.carve(4, 16, 11, 16, 18, 12)
    meta = {"parts": {"lid": part((0, 0, 11, 20, 18, 16), (10, 1, 11))}}
    write_vox("mimic", g, meta)


# ---------------------------------------------------------------- sump eel


def eel() -> None:
    """An eel rising out of the sump water, mouth open. Sways from its base."""
    g = Grid(14, 20, 34)

    def skin(x, y, z, d):
        if y > 12 + (z // 10) and d > 0.35:
            return 30
        return 28 if x < 5 or x > 8 else 29

    # The body is an S-curve of discs from the waterline up.
    for z in range(0, 26):
        t = z / 26
        cy = 9 + math.sin(t * math.pi * 1.6) * 3.5
        r = 3.3 - t * 0.7
        g.blob(7, cy, z, r, r, 1.0, lambda x, y, zz, d: skin(x, y, zz, d))
    # Fin along the back.
    for z in range(4, 26, 2):
        t = z / 26
        cy = 9 + math.sin(t * math.pi * 1.6) * 3.5
        g.fill(7, int(cy - 4), z, 8, int(cy - 3), z + 2, 41)
    # Head, jutting forward with a gaping jaw.
    g.blob(7, 13, 27, 3.6, 5.5, 3.2, lambda x, y, z, d: 30 if z < 26 else (28 if x < 5 or x > 8 else 29))
    g.carve(4, 15, 25, 11, 20, 27)
    g.fill(4, 14, 25, 10, 18, 26, 27)
    for x in range(4, 10, 2):
        g.set(x, 17, 26, 6)
        g.set(x, 17, 24, 6)
    g.fill(3, 15, 28, 5, 17, 30, 23)
    g.fill(9, 15, 28, 11, 17, 30, 23)
    g.set(3, 16, 29, 8)
    g.set(10, 16, 29, 8)
    meta = {"parts": {"head": part((0, 0, 22, 14, 20, 34), (7, 11, 23))}}
    write_vox("eel", g, meta)


# ---------------------------------------------------------------- the cellar king


def king() -> None:
    """The Cellar King: a bloated rat-thing on its haunches, in a rusted crown and a rotten robe."""
    g = Grid(30, 26, 38)
    body = fur(2, 1, 3)

    def belly(x, y, z, d):
        if y > 15 and 9 < x < 21 and 6 < z < 20:
            return 3
        return body(x, y, z)

    # Bloated pear body, sitting.
    g.blob(15, 12, 12, 12, 10, 11, belly)
    # Robe over the shoulders and down the back.
    g.blob(15, 10, 17, 12.5, 9.5, 6, lambda x, y, z, d: 34 if (x + z) % 5 == 0 else 33)
    g.carve(9, 16, 10, 21, 26, 24)  # open at the front so the belly shows
    g.blob(15, 13, 13, 10, 9, 9, belly)
    for x in range(3, 28, 2):
        g.set(x, 14, 11, 40)  # moth-eaten ermine trim, now barnacled
    # Hind feet and a thick tail.
    for x0 in (5, 20):
        g.fill(x0, 18, 0, x0 + 5, 25, 3, 4)
        for i in range(3):
            g.set(x0 + i * 2, 25, 1, 6)
    g.line((15, 2, 3), (15, 0, 2), 4, 2)
    g.line((15, 0, 2), (24, 0, 1), 5, 1.5)
    # Arms; the sceptre arm is its own part.
    g.blob(5, 16, 15, 2.5, 3, 5, body)
    g.fill(3, 17, 10, 6, 21, 12, 4)
    g.blob(25, 16, 15, 2.5, 3, 5, body)
    g.fill(24, 17, 10, 27, 21, 12, 4)
    # Sceptre: a bent boathook with a bell of rust.
    g.line((25, 19, 8), (25, 21, 30), 44, 0.5)
    g.blob(25, 21, 31, 1.8, 1.8, 1.8, 31)
    g.set(26, 22, 31, 32)
    # Head.
    g.blob(15, 15, 27, 7.5, 7, 6.5, body)
    g.blob(15, 21, 25, 4, 4.5, 3.5, body)
    g.fill(14, 25, 25, 17, 26, 27, 4)  # nose
    g.fill(13, 24, 21, 18, 25, 23, 6)  # teeth
    g.fill(14, 25, 21, 17, 26, 22, 27)
    # Eyes: one huge, one squinting, both red.
    g.fill(9, 20, 28, 12, 22, 31, 7)
    g.set(10, 22, 29, 8)
    g.fill(19, 20, 29, 22, 21, 30, 7)
    # Ears, torn.
    g.fill(6, 13, 31, 10, 15, 37, 1)
    g.fill(7, 15, 32, 9, 16, 36, 4)
    g.fill(19, 13, 31, 23, 15, 36, 1)
    g.fill(20, 15, 32, 22, 16, 35, 4)
    g.carve(19, 13, 34, 21, 16, 36)
    # Crown: a tilted ring of points.
    for i in range(16):
        a = i / 16 * math.tau
        x = 15 + math.cos(a) * 5
        y = 15 + math.sin(a) * 4.5
        h = 3 if i % 4 == 0 else 2
        tilt = int(round(math.cos(a)))
        for dz in range(h):
            g.set(x, y, 33 + dz + tilt, 31 if (i + dz) % 3 else 32)
    g.set(15, 20, 35, 7)  # the crown's last ruby
    meta = {
        "parts": {
            "head": part((4, 6, 21, 23, 26, 38), (15, 14, 22)),
            "armR": part((23, 13, 7, 30, 26, 38), (25, 16, 19)),
        }
    }
    write_vox("king", g, meta)


# ---------------------------------------------------------------- lamp wisp


def wisp() -> None:
    """A drowned lantern that drifts on its own, a cold flame inside a rusted cage."""
    g = Grid(14, 14, 22)
    g.blob(7, 7, 10, 4.2, 4.2, 6, lambda x, y, z, d: 35 if d < 0.35 else 36)
    # Rusted cage bars and cap.
    for x, y in ((2, 2), (11, 2), (2, 11), (11, 11)):
        g.fill(x, y, 4, x + 1, y + 1, 17, 43)
    g.fill(2, 2, 17, 12, 12, 18, 43)
    g.fill(4, 4, 18, 10, 10, 19, 43)
    g.fill(6, 6, 19, 8, 8, 21, 22)
    g.fill(2, 2, 3, 12, 12, 4, 43)
    # Two empty eyes in the flame.
    g.fill(4, 12, 10, 6, 13, 12, 8)
    g.fill(8, 12, 10, 10, 13, 12, 8)
    # Wispy tail drips below.
    for x, y, h in ((6, 6, 3), (8, 7, 2), (7, 8, 1)):
        g.fill(x, y, 3 - h, x + 1, y + 1, 3, 36)
    write_vox("wisp", g, {"parts": {}})


# ---------------------------------------------------------------- gate warden


def warden() -> None:
    """The armour of an old gate guard, still standing watch, barnacled and green-lit inside."""
    g = Grid(26, 14, 40)

    def plate(x, y, z):
        if (x * 7 + y * 3 + z * 5) % 23 == 0:
            return 40
        if (x + z) % 9 == 0:
            return 41
        return 38 if z % 4 else 37

    # Greaves and sabatons.
    for x0 in (7, 14):
        g.fill(x0, 4, 0, x0 + 5, 11, 3, 37)
        g.fill(x0, 5, 3, x0 + 5, 10, 13, plate)
        g.fill(x0, 9, 7, x0 + 5, 11, 9, 39)  # knee
    # Faulds and cuirass, broad.
    g.fill(6, 3, 12, 20, 11, 17, lambda x, y, z: 37 if z % 2 else 38)
    g.fill(5, 2, 17, 21, 12, 28, plate)
    g.fill(9, 12, 20, 17, 13, 26, 39)
    # Pauldrons.
    g.blob(5, 7, 27, 3.5, 4, 2.5, 39)
    g.blob(21, 7, 27, 3.5, 4, 2.5, 39)
    # Arms.
    g.fill(2, 5, 17, 5, 10, 26, plate)
    g.fill(21, 5, 17, 24, 10, 26, plate)
    g.fill(2, 5, 15, 5, 10, 17, 37)
    g.fill(21, 5, 15, 24, 10, 17, 37)
    # Halberd in the right hand: long shaft, axe head at the top.
    g.fill(3, 9, 2, 4, 10, 40, 44)
    g.fill(4, 8, 33, 8, 11, 38, 39)
    g.fill(8, 9, 34, 9, 10, 37, 39)
    g.fill(3, 9, 38, 4, 10, 40, 20)
    g.fill(0, 9, 34, 3, 10, 36, 38)
    # Helm: a bucket with a slit full of green light.
    g.fill(8, 3, 28, 18, 12, 37, plate)
    g.fill(9, 12, 31, 17, 13, 33, 42)
    g.fill(8, 12, 30, 18, 13, 31, 37)
    g.fill(12, 12, 28, 14, 13, 30, 37)
    g.fill(12, 6, 37, 14, 10, 40, 41)  # weed plume
    meta = {
        "parts": {
            "legR": part((6, 0, 0, 13, 14, 12), (9, 7, 12)),
            "legL": part((13, 0, 0, 20, 14, 12), (16, 7, 12)),
            "armL": part((21, 0, 14, 26, 14, 27), (22, 7, 25)),
            "head": part((7, 0, 28, 19, 14, 40), (13, 7, 28)),
        }
    }
    write_vox("warden", g, meta)


# ================================================================ the Sunken Chapel


def acolyte() -> None:
    """A drowned acolyte in a slate habit, crusted with barnacles, swinging a censer."""
    g = Grid(20, 12, 32)

    def habit(x, y, z):
        if (x * 5 + y * 3 + z * 7) % 17 == 0:
            return 40
        return 46 if x in (5, 14) else 45

    # A long habit to the floor, flared at the hem.
    for z in range(0, 20):
        w = 5 - min(z, 12) // 6
        g.fill(10 - w, 6 - 3, z, 10 + w, 6 + 3, z + 1, habit)
    g.fill(6, 2, 14, 14, 10, 20, habit)
    g.fill(6, 2, 13, 14, 10, 14, 19)  # rope belt
    g.fill(12, 9, 8, 13, 10, 13, 19)
    # Sleeves and pale hands.
    g.fill(2, 4, 12, 6, 9, 20, habit)
    g.fill(14, 4, 12, 18, 9, 20, habit)
    g.fill(3, 5, 10, 5, 8, 12, 15)
    g.fill(15, 5, 10, 17, 8, 12, 15)
    # Censer on a chain from the right hand.
    g.line((4, 7, 10), (4, 9, 5), 37)
    g.blob(4, 9, 3.5, 1.6, 1.6, 1.6, 50)
    g.set(4, 10, 4, 48)
    # Hood, deep, with two pale eyes in the dark.
    g.fill(5, 2, 20, 15, 11, 30, habit)
    g.fill(6, 3, 30, 14, 10, 31, 46)
    g.carve(7, 8, 21, 13, 11, 28)
    g.fill(7, 7, 21, 13, 8, 28, 8)
    g.set(8, 8, 25, 63)
    g.set(11, 8, 25, 63)
    g.fill(8, 8, 22, 12, 9, 23, 47)  # a grin of teeth
    for x, z in ((6, 26), (13, 22), (9, 29)):
        g.set(x, 11 if z < 28 else 10, z, 40)
    meta = {
        "parts": {
            "armR": part((0, 0, 1, 6, 12, 20), (4, 6, 19)),
            "armL": part((14, 0, 9, 20, 12, 20), (16, 6, 19)),
            "head": part((4, 0, 20, 16, 12, 32), (10, 6, 20)),
        }
    }
    write_vox("acolyte", g, meta)


def candlewisp() -> None:
    """A lump of chapel candles fused together, walking on drips, flames for hair."""
    g = Grid(16, 14, 24)
    # A fused cluster of candles of different heights.
    for (x, y, h, r) in ((8, 7, 16, 3.2), (4, 6, 11, 2.2), (12, 6, 13, 2.4), (6, 10, 9, 2.0), (11, 10, 10, 2.0)):
        for z in range(2, h):
            g.blob(x, y, z, r, r, 0.6, lambda xx, yy, zz, d: 47 if d < 0.8 else 4)
        # Flames on top.
        g.fill(x, y, h, x + 1, y + 1, h + 2, 48)
        g.set(x, y, h + 2, 49)
    # Wax drips running down and stubby feet.
    for x, y, z in ((5, 9, 3), (10, 11, 5), (12, 9, 4), (7, 3, 6)):
        g.fill(x, y, z - 3, x + 1, y + 1, z, 47)
    g.fill(5, 5, 0, 8, 9, 2, 47)
    g.fill(9, 5, 0, 12, 9, 2, 47)
    # A face pressed into the wax.
    g.fill(6, 10, 11, 8, 11, 13, 8)
    g.fill(9, 10, 11, 11, 11, 13, 8)
    g.fill(7, 10, 8, 10, 11, 9, 8)
    write_vox("candlewisp", g, {"parts": {}})


def bellmimic() -> None:
    """A fallen chapel bell that learned to walk. The clapper is its tongue; it hops and rings."""
    g = Grid(22, 22, 24)

    def bronze(x, y, z, d=0):
        if (x * 3 + z * 5) % 11 == 0:
            return 52
        return 51 if z < 4 else 50

    # Bell: a hollow flared shell.
    for z in range(2, 20):
        t = z / 20
        r = 9.5 - t * 4.5 + (1.2 if z < 4 else 0)
        for y in range(22):
            for x in range(22):
                d = math.hypot(x + 0.5 - 11, y + 0.5 - 11)
                if r - 1.6 <= d <= r:
                    g.set(x, y, z, bronze(x, y, z))
    g.blob(11, 11, 20, 5.2, 5.2, 2.2, bronze)
    g.fill(9, 9, 21, 13, 13, 24, 51)  # crown loop
    g.carve(10, 10, 22, 12, 12, 23)
    # Clapper hanging out the front like a tongue, and teeth on the lip.
    g.fill(9, 9, 2, 13, 13, 18, 8)
    g.line((11, 11, 16), (11, 19, 3), 37, 0.6)
    g.blob(11, 20, 2, 1.8, 1.8, 1.8, 26)
    for a in range(0, 360, 30):
        x = 11 + math.cos(math.radians(a)) * 9
        y = 11 + math.sin(math.radians(a)) * 9
        if y > 12:
            g.set(x, y, 4, 47)
            g.set(x, y, 5, 47)
    # Eyes cast into the bronze.
    g.fill(6, 18, 12, 9, 19, 15, 7)
    g.fill(13, 18, 12, 16, 19, 15, 7)
    # Stubby bronze feet.
    for x in (5, 15):
        g.fill(x, 9, 0, x + 3, 14, 2, 51)
    write_vox("bellmimic", g, {"parts": {"head": part((0, 0, 12, 22, 22, 24), (11, 11, 12))}})


def pewcrab() -> None:
    """A hermit crab that wears a broken pew. Snaps its big claw."""
    g = Grid(28, 18, 18)
    # The pew it lives in: seat, back, carved end.
    g.fill(2, 2, 6, 26, 14, 8, lambda x, y, z: 56 if x % 6 == 0 else 55)
    g.fill(2, 2, 8, 26, 4, 17, lambda x, y, z: 56 if z % 3 == 0 else 55)
    g.fill(1, 2, 6, 2, 14, 16, 56)
    g.fill(26, 2, 6, 27, 14, 16, 56)
    g.set(14, 3, 15, 50)
    # The crab under it.
    g.blob(14, 9, 5, 8, 5, 3, lambda x, y, z, d: 54 if d > 0.7 else 53)
    for i, x in enumerate((7, 11, 17, 21)):
        g.line((x, 6, 4), (x - 2 if x < 14 else x + 2, 3, 0), 54, 0.5)
        g.line((x, 12, 4), (x - 2 if x < 14 else x + 2, 15, 0), 54, 0.5)
    # Stalk eyes.
    for x in (11, 17):
        g.fill(x, 13, 6, x + 1, 14, 10, 53)
        g.fill(x - 1, 13, 10, x + 2, 15, 12, 47)
        g.set(x, 15, 11, 8)
    # One huge claw out front, one small.
    g.blob(20, 15, 5, 3, 2.5, 2.5, 53)
    g.fill(18, 16, 4, 24, 18, 5, 53)
    g.fill(19, 16, 7, 23, 18, 8, 53)
    g.blob(8, 15, 4, 1.6, 1.6, 1.6, 53)
    meta = {"parts": {"armR": part((16, 13, 0, 28, 18, 18), (19, 13, 5))}}
    write_vox("pewcrab", g, meta)


def abbess() -> None:
    """The Drowned Abbess: tall, veiled, hauling the chapel's great bell on a chain."""
    g = Grid(34, 20, 46)

    def robe(x, y, z):
        if (x * 3 + y * 7 + z * 5) % 19 == 0:
            return 40
        return 58 if x in (10, 23) or z % 7 == 0 else 57

    # Long robe, wide at the hem, a few torn points.
    for z in range(0, 30):
        w = 7 - min(z, 20) // 8
        g.fill(17 - w, 10 - 4, z, 17 + w, 10 + 4, z + 1, robe)
    for x in range(10, 24, 3):
        g.carve(x, 6, 0, x + 1, 14, 2)
    g.fill(12, 13, 10, 22, 14, 28, 64)  # white scapular down the front
    g.fill(16, 14, 18, 18, 15, 24, 50)  # bronze pendant
    # Arms: the left holds a book, the right drags the bell chain.
    g.fill(8, 7, 18, 12, 13, 29, robe)
    g.fill(22, 7, 18, 26, 13, 29, robe)
    g.fill(9, 9, 16, 11, 12, 18, 15)
    g.fill(23, 9, 16, 25, 12, 18, 15)
    g.fill(7, 11, 14, 12, 15, 18, 33)  # hymnal, red
    # The bell, slung beside her on a chain.
    g.line((24, 10, 17), (29, 10, 14), 37, 0.6)
    for z in range(2, 13):
        r = 5 - z * 0.25 + (1 if z < 3 else 0)
        for y in range(20):
            for x in range(34):
                d = math.hypot(x + 0.5 - 29, y + 0.5 - 10)
                if r - 1.4 <= d <= r:
                    g.set(x, y, z, 52 if (x + z) % 5 == 0 else 50)
    g.blob(29, 10, 13, 3, 3, 1.5, 50)
    # Head: a wimple and a long veil, a pale face with glowing eyes.
    g.fill(12, 5, 29, 22, 15, 40, 64)
    g.fill(13, 13, 31, 21, 15, 38, 15)
    g.fill(14, 14, 35, 16, 15, 36, 63)
    g.fill(18, 14, 35, 20, 15, 36, 63)
    g.fill(15, 14, 32, 19, 15, 33, 16)
    g.fill(11, 3, 34, 23, 13, 44, robe)
    g.fill(11, 3, 22, 23, 6, 34, robe)
    g.carve(13, 13, 31, 21, 15, 41)
    g.fill(12, 13, 40, 22, 15, 42, 58)
    # Barnacles and weed along the hem and shoulders.
    for x, y, z in ((10, 14, 2), (22, 13, 4), (14, 14, 1), (24, 8, 26), (9, 8, 27)):
        g.set(x, y, z, 40)
        g.set(x, y, z + 1, 41)
    meta = {
        "parts": {
            "head": part((10, 0, 29, 24, 20, 46), (17, 10, 29)),
            "armR": part((22, 0, 1, 34, 20, 29), (24, 10, 28)),
            "armL": part((6, 0, 14, 12, 20, 29), (10, 10, 28)),
        }
    }
    write_vox("abbess", g, meta)


if __name__ == "__main__":
    rat()
    slime()
    smuggler()
    mimic()
    eel()
    king()
    wisp()
    warden()
    acolyte()
    candlewisp()
    bellmimic()
    pewcrab()
    abbess()
