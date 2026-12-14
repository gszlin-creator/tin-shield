#!/usr/bin/env python3
"""Write the vertical-slice MagicaVoxel models.

Run from the repo root: python3 scripts/models/build_vox.py
The .vox files land in public/models/. Edit this script and run it again.
"""

import json
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2] / "public" / "models"

# Palette index 0 is empty. Indices 12 and 13 glow.
PALETTE = {
    1: (138, 132, 122, 255),  # stone
    2: (98, 92, 84, 255),
    3: (242, 228, 204, 255),  # cream plaster
    4: (214, 196, 166, 255),
    5: (92, 52, 28, 255),  # timber
    6: (58, 32, 16, 255),
    7: (158, 52, 44, 255),  # roof
    8: (112, 36, 32, 255),
    9: (74, 42, 24, 255),  # door
    10: (58, 122, 56, 255),  # ivy
    11: (40, 90, 42, 255),
    12: (255, 214, 140, 255),  # window
    13: (255, 168, 64, 255),  # lantern
    14: (232, 214, 180, 255),  # sign face
    15: (90, 58, 32, 255),
    16: (106, 168, 64, 255),  # goblin
    17: (82, 140, 48, 255),
    18: (90, 58, 36, 255),  # tunic / hood
    19: (58, 36, 22, 255),
    20: (28, 18, 12, 255),  # eyes
    21: (244, 232, 200, 255),  # eye light
    22: (214, 220, 228, 255),  # blade
    23: (154, 160, 168, 255),  # helmet
    24: (196, 164, 96, 255),  # shield boss
    25: (122, 78, 42, 255),  # shield wood
    27: (255, 120, 40, 255),  # forge fire (glows)
    28: (120, 255, 150, 255),  # alchemy glow (glows)
    29: (196, 98, 62, 255),  # terracotta
    30: (170, 80, 50, 255),
    31: (220, 130, 86, 255),
    32: (84, 98, 124, 255),  # slate
    33: (66, 78, 102, 255),
    34: (178, 158, 130, 255),  # warm stone
    35: (152, 134, 110, 255),
    36: (112, 98, 82, 255),  # mortar
    37: (228, 190, 124, 255),  # ochre plaster
    38: (140, 170, 196, 255),  # blue plaster
    39: (216, 154, 134, 255),  # rose plaster
    40: (70, 114, 80, 255),  # shutters
    41: (204, 62, 60, 255),  # flowers
    42: (238, 142, 172, 255),
    43: (74, 122, 58, 255),  # leaves
    44: (98, 162, 142, 255),  # copper
    45: (232, 186, 82, 255),  # gold
    46: (54, 76, 134, 255),  # banner
    47: (180, 58, 50, 255),  # awning
    48: (238, 222, 188, 255),
    49: (152, 104, 64, 255),  # light wood
    50: (58, 56, 62, 255),  # iron
    51: (152, 72, 54, 255),  # brick
    52: (128, 60, 46, 255),
    53: (22, 18, 16, 255),  # dark opening
    54: (255, 222, 150, 255),  # candle (glows)
    55: (228, 222, 208, 255),  # white stone
    56: (232, 142, 42, 255),  # produce
    57: (122, 172, 62, 255),
    58: (242, 212, 82, 255),
    26: (222, 128, 112, 255),  # blush
    59: (226, 206, 92, 255),  # yellow eye
    60: (150, 34, 30, 255),  # red pupil
    61: (92, 118, 52, 255),  # wart
    62: (226, 214, 176, 255),  # tusk
}


def write_vox(path: Path, sx: int, sy: int, sz: int, grid: dict, meta: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    voxels = [(x, y, z, c) for (x, y, z), c in grid.items() if c]
    palette = bytearray(256 * 4)
    for index, color in PALETTE.items():
        palette[index * 4 : index * 4 + 4] = bytes(color)
    for i in range(256):
        if palette[i * 4 + 3] == 0:
            palette[i * 4 + 3] = 255

    def chunk(tag: bytes, content: bytes, children: bytes = b"") -> bytes:
        return tag + struct.pack("<ii", len(content), len(children)) + content + children

    size = struct.pack("<iii", sx, sy, sz)
    xyzi = struct.pack("<i", len(voxels)) + b"".join(struct.pack("<BBBB", *v) for v in voxels)
    rgba = bytearray(256 * 4)
    for i in range(255):
        rgba[i * 4 : (i + 1) * 4] = palette[(i + 1) * 4 : (i + 2) * 4]
    rgba[255 * 4 : 256 * 4] = palette[0:4]
    main = chunk(b"SIZE", size) + chunk(b"XYZI", xyzi) + chunk(b"RGBA", bytes(rgba))
    data = b"VOX " + struct.pack("<i", 150) + chunk(b"MAIN", b"", main)
    path.write_bytes(data)
    path.with_suffix(".json").write_text(json.dumps(meta, indent=2) + "\n")
    print(f"{path.relative_to(ROOT.parent.parent)}  {len(voxels)} voxels")


class Grid:
    def __init__(self, sx: int, sy: int, sz: int):
        self.sx, self.sy, self.sz = sx, sy, sz
        self.cells: dict[tuple[int, int, int], int] = {}

    def set(self, x: int, y: int, z: int, color: int) -> None:
        if 0 <= x < self.sx and 0 <= y < self.sy and 0 <= z < self.sz and color:
            self.cells[(x, y, z)] = color

    def fill(self, x0, y0, z0, x1, y1, z1, color: int) -> None:
        for z in range(z0, z1):
            for y in range(y0, y1):
                for x in range(x0, x1):
                    self.set(x, y, z, color)

    def carve(self, x0, y0, z0, x1, y1, z1) -> None:
        for z in range(z0, z1):
            for y in range(y0, y1):
                for x in range(x0, x1):
                    self.cells.pop((x, y, z), None)


def inn() -> None:
    sx, sy, sz = 40, 28, 36
    g = Grid(sx, sy, sz)
    front = sy - 2
    # Stone base, two voxels thick at the front so the door can recess.
    for z in range(0, 10):
        for y in range(2, front + 1):
            for x in range(1, sx - 1):
                edge = x < 3 or x > sx - 4 or y < 4
                brick = 2 if (x + z) % 3 == 0 or edge else 1
                if y >= front - 1 or y <= 3 or x <= 2 or x >= sx - 3:
                    g.set(x, y, z, brick)
    # Cream upper floor.
    for z in range(10, 22):
        for y in range(3, front + 1):
            for x in range(2, sx - 2):
                if y >= front - 1 or y <= 4 or x <= 3 or x >= sx - 4:
                    shade = 4 if (x + z) % 5 == 0 else 3
                    g.set(x, y, z, shade)
    # Half-timber on the street face.
    for x in (2, 8, 16, 24, 32, 37):
        g.fill(x, front, 10, x + 1, front + 1, 22, 5)
    for z in (10, 16, 21):
        g.fill(2, front, z, sx - 2, front + 1, z + 1, 6)
    # Arched door.
    g.carve(15, front - 1, 0, 25, front + 1, 12)
    for i, width in enumerate((10, 8, 6, 4)):
        x0 = 20 - width // 2
        g.fill(x0, front, 11 + i, x0 + width, front + 1, 12 + i, 2)
    g.fill(15, front - 1, 0, 16, front, 11, 6)
    g.fill(24, front - 1, 0, 25, front, 11, 6)
    g.fill(16, front - 1, 0, 24, front, 10, 9)
    # Windows with a timber frame and a glowing pane.
    for x0, z0 in ((6, 12), (28, 12), (6, 17), (28, 17)):
        g.fill(x0 - 1, front, z0 - 1, x0 + 5, front + 1, z0 + 5, 5)
        g.fill(x0, front, z0, x0 + 4, front + 1, z0 + 4, 12)
    # Stepped roof with a one-voxel overhang.
    for step in range(8):
        color = 8 if step % 2 else 7
        g.fill(1 - 0 + step, 1 + step, 22 + step, sx - step, sy - 1 - step, 23 + step, color)
    # Chimney.
    g.fill(30, 6, 22, 35, 11, 33, 2)
    g.fill(29, 5, 32, 36, 12, 34, 1)
    # Hanging sign and lantern, proud of the facade.
    g.fill(5, front + 1, 15, 6, sy, 16, 6)
    g.fill(5, sy - 1, 13, 16, sy, 21, 15)
    g.fill(6, sy - 1, 14, 15, sy, 20, 14)
    g.fill(9, sy - 1, 11, 12, sy, 14, 13)
    # Ivy on the left jamb.
    for z in range(2, 16):
        if z % 2 == 0:
            g.set(1, front, z, 10)
            g.set(2, front, z, 11 if z % 4 == 0 else 10)
    meta = {"emissive": [12, 13]}
    write_vox(ROOT / "buildings" / "tavern-1.vox", sx, sy, sz, g.cells, meta)


def round_box(g: Grid, x0, y0, z0, x1, y1, z1, color: int, cut: int = 1) -> None:
    """A box with its vertical edges chamfered by `cut` voxels."""
    for z in range(z0, z1):
        for y in range(y0, y1):
            for x in range(x0, x1):
                dx = min(x - x0, x1 - 1 - x)
                dy = min(y - y0, y1 - 1 - y)
                if dx + dy >= cut:
                    g.set(x, y, z, color)


def goblin() -> None:
    """Slim, cute goblin: about three heads tall, thin limbs, big eyes and ears.

    The arms, legs, and head are cut out at run time by the boxes in `parts`,
    so the body walks. Keep each limb inside its box when you edit it.
    """
    sx, sy, sz = 18, 10, 28
    g = Grid(sx, sy, sz)
    face = 8
    # Feet and boots, toes a little forward.
    for x0 in (5, 10):
        g.fill(x0, 3, 0, x0 + 3, 9, 1, 20)
        g.fill(x0, 3, 1, x0 + 3, 8, 3, 19)
    # Thin green legs.
    for x0 in (6, 10):
        g.fill(x0, 4, 3, x0 + 2, 6, 8, 17)
    # Tunic, belt, buckle.
    round_box(g, 5, 3, 8, 13, 8, 15, 18, 1)
    g.fill(4, 3, 8, 14, 8, 9, 19)
    g.fill(5, 3, 10, 13, 8, 11, 19)
    g.set(9, 7, 10, 24)
    # Arms: sleeve, green forearm, a fist.
    for x0 in (3, 13):
        g.fill(x0, 4, 12, x0 + 2, 7, 15, 18)
        g.fill(x0, 4, 9, x0 + 2, 6, 12, 16)
        g.fill(x0, 4, 7, x0 + 2, 8, 9, 17)
        g.set(x0 + (0 if x0 < 9 else 1), 8, 8, 62)  # a claw
    # Big lumpy head, pushed forward a little (a hunch), with a heavy jaw.
    round_box(g, 4, 2, 15, 14, 9, 25, 16, 2)
    round_box(g, 5, 3, 25, 13, 8, 26, 16, 2)
    g.fill(5, 3, 15, 13, 10, 18, 17)  # jaw juts past the face
    g.fill(6, 3, 14, 12, 7, 15, 17)  # neck stoop
    # Ears: long, drooping at the tips, with a notch bitten out of the left.
    for z, reach in ((18, 2), (19, 4), (20, 5), (21, 4), (22, 2)):
        g.fill(4 - reach, 4, z, 4, 6, z + 1, 16)
        g.fill(14, 4, z, 14 + reach, 6, z + 1, 16)
    g.set(0, 4, 18, 16)
    g.set(0, 5, 18, 16)
    g.set(17, 4, 18, 16)
    g.cells.pop((1, 4, 20), None)
    g.cells.pop((1, 5, 20), None)
    g.fill(2, 5, 19, 4, 6, 22, 17)
    g.fill(14, 5, 19, 16, 6, 22, 17)
    # Scruffy cap, slumped to one side.
    round_box(g, 5, 2, 24, 13, 8, 26, 18, 2)
    round_box(g, 6, 3, 26, 10, 7, 27, 18, 1)
    g.set(6, 4, 27, 18)
    g.set(5, 4, 27, 18)
    # Uneven eyes: a big yellow one with a red pupil, a squinting smaller one.
    g.fill(5, face, 20, 8, face + 1, 23, 59)
    g.fill(6, face, 21, 7, face + 1, 23, 60)
    g.fill(10, face, 21, 12, face + 1, 22, 59)
    g.set(11, face, 21, 60)
    g.fill(5, face, 23, 8, face + 1, 24, 17)  # heavy brow
    g.fill(10, face, 22, 13, face + 1, 23, 17)
    # Long hooked nose, drooping over the lip.
    g.fill(8, face, 18, 10, face + 1, 21, 17)
    g.fill(8, face + 1, 18, 10, face + 2, 20, 17)
    g.fill(8, face + 2, 17, 10, face + 3, 19, 17)
    g.set(9, face + 3, 17, 17)
    # Wide mouth with an underbite: two tusks poke up past the upper lip.
    g.fill(7, face + 1, 16, 12, face + 2, 17, 20)
    g.set(7, face + 1, 17, 62)
    g.set(11, face + 1, 17, 62)
    g.set(11, face + 1, 18, 62)
    # Warts.
    g.set(12, face, 19, 61)
    g.set(5, face, 18, 61)
    g.set(13, 6, 24, 61)
    # Stretch it lankier, closer to the reference: legs four voxels longer,
    # the arms two longer, the head about a third of the height.
    lift = 4
    stretched = {}
    for (x, y, z), c in g.cells.items():
        if z >= 8:
            stretched[(x, y, z + lift)] = c
        else:
            stretched[(x, y, z)] = c
    for x0 in (6, 10):
        for z in range(8, 8 + lift):
            for x in range(x0, x0 + 2):
                for y in range(4, 6):
                    stretched[(x, y, z)] = 17
    # Redraw the arms at the new length: sleeve, long green forearm, big hand, a claw.
    for key in [k for k in stretched if (k[0] < 5 or k[0] >= 13) and k[2] < 20]:
        del stretched[key]
    for x0 in (3, 13):
        for x in range(x0, x0 + 2):
            for z in range(16, 19):
                for y in range(4, 7):
                    stretched[(x, y, z)] = 18
            for z in range(11, 16):
                for y in range(4, 6):
                    stretched[(x, y, z)] = 16
            for z in range(9, 11):
                for y in range(4, 8):
                    stretched[(x, y, z)] = 17
        stretched[(x0 + (0 if x0 < 9 else 1), 8, 10)] = 62
    g.cells = stretched
    sz += lift
    g.sz = sz
    meta = {
        "emissive": [],
        "sockets": {
            "handR": [3, 5, 10],
            "handL": [14, 5, 10],
            "head": [9, 5, 29],
        },
        "parts": {
            "legR": {"box": [5, 0, 0, 9, 10, 12], "pivot": [7, 5, 12]},
            "legL": {"box": [9, 0, 0, 14, 10, 12], "pivot": [11, 5, 12]},
            "armR": {"box": [2, 0, 8, 5, 10, 19], "pivot": [4, 5, 18]},
            "armL": {"box": [13, 0, 8, 16, 10, 19], "pivot": [14, 5, 18]},
            "head": {"box": [0, 0, 18, 18, 11, 32], "pivot": [9, 5, 19]},
        },
    }
    write_vox(ROOT / "heroes" / "goblin.vox", sx, sy, sz, g.cells, meta)


def knife() -> None:
    """A short sword, oversized so it reads at phone size."""
    g = Grid(5, 4, 15)
    g.fill(1, 1, 0, 4, 3, 1, 24)  # pommel
    g.fill(2, 1, 1, 3, 3, 4, 19)  # grip
    g.fill(2, 1, 2, 3, 3, 3, 15)
    g.fill(0, 1, 4, 5, 3, 5, 24)  # guard
    g.fill(2, 1, 5, 3, 3, 14, 22)  # blade
    g.fill(2, 2, 5, 3, 3, 14, 23)
    g.fill(2, 1, 14, 3, 2, 15, 22)  # tip
    write_vox(ROOT / "gear" / "knife.vox", 5, 4, 15, g.cells, {"origin": [2, 2, 2], "rotation": [0.45, 0, 0]})


def shield() -> None:
    g = Grid(11, 3, 11)
    for z in range(11):
        for x in range(11):
            dx, dz = x - 5, z - 5
            r2 = dx * dx + dz * dz
            if r2 <= 28:
                rim = r2 > 18
                g.set(x, 1, z, 23 if rim else (25 if x % 3 else 15))
                g.set(x, 2, z, 23 if rim else (25 if x % 3 else 15))
    g.fill(4, 2, 4, 7, 3, 7, 24)
    g.fill(4, 0, 4, 7, 1, 7, 19)  # strap
    write_vox(ROOT / "gear" / "shield.vox", 11, 3, 11, g.cells, {"origin": [5, -2, 5]})


def helmet() -> None:
    g = Grid(12, 10, 6)
    round_box(g, 0, 0, 0, 12, 10, 1, 2, 2)  # brim
    for z, inset in zip(range(1, 6), (1, 1, 2, 2, 3)):
        round_box(g, inset, inset, z, 12 - inset, 10 - inset, z + 1, 23, 2)
    g.fill(1, 8, 1, 11, 9, 2, 2)  # band
    for x in (3, 6, 9):
        g.set(x, 9, 1, 24)
    write_vox(ROOT / "gear" / "helmet.vox", 12, 10, 6, g.cells, {"origin": [6, 5, 0]})


if __name__ == "__main__":
    # The other species are drawn by build_heroes.py on the goblin's skeleton.
    # Buildings, including the tavern, come from build_town.py now. inn() stays as the first sketch.
    goblin()
    knife()
    shield()
    helmet()
