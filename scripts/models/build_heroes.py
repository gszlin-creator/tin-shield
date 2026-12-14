#!/usr/bin/env python3
"""Write the voxel heroes for every species and their five tiers of race-styled kit.

Run from the repo root: python3 scripts/models/build_heroes.py

Every hero shares the goblin's skeleton (see build_vox.py): the same part boxes,
the same hand, head, chest and shoulder sockets, so gear and the walk line up.
Heroes face +Y, up is +Z.

Kit lands in public/models/gear/<species>/:
  weapon-<tier>.vox   socket handR (grip at the origin, blade up)
  shield-<tier>.vox   socket handL (face toward +Y)
  helm-<tier>.vox     socket head (sits on the crown of the head)
  chest-<tier>.vox    socket chest (front and back plates over the tunic)
  pauldron-<tier>.vox sockets shoulderL and shoulderR (tiers 2 and up)

Tiers: 1 scrap (wood, rope, leather), 2 iron, 3 cellar-steel, 4 crown
(gloomsteel and gold), 5 drowned (tide-teal scale and glowing pearls).
"""

import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_vox  # noqa: E402
from build_vox import Grid, round_box, write_vox  # noqa: E402

ROOT = build_vox.ROOT

# Palette slots 64 and up. build_vox's 1-62 stay as they are.
build_vox.PALETTE.update(
    {
        # Human
        64: (236, 184, 142, 255),
        65: (206, 148, 112, 255),
        66: (96, 58, 34, 255),
        67: (58, 92, 150, 255),
        68: (40, 64, 112, 255),
        69: (84, 54, 34, 255),
        # Burrowkin (badger)
        70: (122, 106, 92, 255),
        71: (78, 66, 58, 255),
        72: (238, 232, 220, 255),
        73: (34, 30, 30, 255),
        74: (184, 134, 58, 255),
        75: (214, 140, 140, 255),
        # Corvi (crow)
        76: (40, 42, 58, 255),
        77: (70, 78, 112, 255),
        78: (236, 160, 60, 255),
        79: (176, 104, 34, 255),
        80: (250, 214, 74, 255),
        81: (112, 54, 96, 255),
        # Mirefolk (frog)
        82: (110, 176, 82, 255),
        83: (66, 124, 58, 255),
        84: (220, 226, 160, 255),
        85: (240, 196, 60, 255),
        86: (178, 150, 96, 255),
        87: (52, 98, 52, 255),
        # Stonebound
        88: (146, 148, 152, 255),
        89: (96, 98, 106, 255),
        90: (188, 190, 192, 255),
        91: (92, 140, 70, 255),
        92: (96, 255, 220, 255),  # rune glow
        93: (62, 62, 70, 255),
        # Tier 1: scrap
        100: (150, 106, 62, 255),
        101: (104, 70, 40, 255),
        102: (134, 92, 56, 255),
        103: (204, 176, 120, 255),
        # Tier 2: iron
        104: (150, 154, 160, 255),
        105: (92, 96, 104, 255),
        106: (204, 208, 214, 255),
        # Tier 3: cellar-steel
        107: (172, 190, 214, 255),
        108: (104, 122, 150, 255),
        109: (70, 120, 190, 255),
        # Tier 4: crown (gloomsteel and gold)
        110: (64, 62, 78, 255),
        111: (38, 36, 48, 255),
        112: (240, 190, 70, 255),
        113: (178, 124, 40, 255),
        114: (255, 70, 90, 255),  # ruby, glows
        # Tier 5: drowned
        115: (26, 150, 156, 255),
        116: (14, 84, 100, 255),
        117: (170, 255, 236, 255),  # pearl, glows
        118: (72, 214, 196, 255),
        # Race accents
        120: (170, 50, 40, 255),  # goblin rag
        121: (236, 226, 196, 255),  # bone
        122: (52, 86, 168, 255),  # heraldic blue
        123: (196, 52, 52, 255),  # heraldic red
        124: (214, 164, 70, 255),  # brass
        125: (255, 226, 120, 255),  # miner's lamp, glows
        126: (30, 30, 44, 255),  # crow feather
        127: (250, 214, 74, 255),  # crow yellow
        128: (90, 170, 80, 255),  # lily pad
        129: (244, 120, 120, 255),  # coral
        130: (170, 140, 255, 255),  # crystal, glows
        131: (96, 140, 66, 255),  # moss
    }
)

GLOW = {12, 13, 92, 114, 117, 125, 130}

SPECIES = ["goblin", "human", "burrowkin", "corvi", "mirefolk", "stonebound"]

# The shared skeleton. Same boxes as the goblin, so the walk and gear agree.
SIZE = (18, 12, 32)
PARTS = {
    "legR": {"box": [5, 0, 0, 9, 12, 12], "pivot": [7, 5, 12]},
    "legL": {"box": [9, 0, 0, 14, 12, 12], "pivot": [11, 5, 12]},
    "armR": {"box": [1, 0, 8, 5, 12, 19], "pivot": [4, 5, 18]},
    "armL": {"box": [13, 0, 8, 17, 12, 19], "pivot": [14, 5, 18]},
    "head": {"box": [0, 0, 19, 18, 12, 32], "pivot": [9, 5, 19]},
}
SOCKETS = {
    "handR": [3, 5, 10],
    "handL": [14, 5, 10],
    "head": [9, 5, 29],
    "chest": [9, 8, 12],
    "shoulderR": [3, 5, 18],
    "shoulderL": [14, 5, 18],
}


def sockets(species: str) -> dict:
    out = {k: list(v) for k, v in SOCKETS.items()}
    out["head"][2] = HEAD_SOCKET[species]
    return out


def meta_for(cells: dict, extra: dict) -> dict:
    used = {c for c in cells.values()}
    out = {"emissive": sorted(GLOW & used)}
    out.update(extra)
    return out


def body(g: Grid, skin: int, skin2: int, cloth: int, cloth2: int, boot: int, *, wide: bool = False) -> None:
    """Legs, torso and arms on the shared skeleton. The head is drawn per species."""
    # Boots and legs.
    for x0 in (5, 10):
        g.fill(x0, 3, 0, x0 + 3, 9, 1, boot)
        g.fill(x0, 3, 1, x0 + 3, 8, 3, boot)
    for x0 in (6, 10):
        g.fill(x0, 4, 3, x0 + 2, 6, 12, skin2)
        g.fill(x0, 4, 9, x0 + 2, 7, 12, cloth2)  # short breeches
    # Torso, belt.
    x0, x1 = (4, 14) if wide else (5, 13)
    round_box(g, x0, 3, 12, x1, 8, 19, cloth, 1)
    g.fill(x0, 3, 12, x1, 8, 13, cloth2)
    g.fill(x0 + 1, 3, 14, x1 - 1, 8, 15, cloth2)
    g.set(9, 7, 14, 24)
    # Arms: sleeve, forearm, hand.
    for ax in (3, 13):
        w0 = ax - 1 if wide and ax == 3 else ax
        w1 = ax + 3 if wide and ax == 13 else ax + 2
        g.fill(w0, 4, 16, w1, 7, 19, cloth)
        g.fill(w0, 4, 11, w1, 6, 16, skin)
        g.fill(w0, 4, 9, w1, 8, 11, skin2)


def human() -> None:
    g = Grid(*SIZE)
    body(g, 64, 65, 67, 68, 69)
    # Round head, a little big, neat hair with a fringe.
    round_box(g, 4, 2, 19, 14, 9, 29, 64, 2)
    round_box(g, 5, 3, 29, 13, 8, 30, 64, 2)
    face = 8
    g.fill(4, 2, 25, 14, 9, 30, 66)  # hair cap
    g.carve(5, 8, 25, 13, 9, 27)
    g.fill(5, 8, 25, 13, 9, 27, 64)
    g.fill(5, face, 27, 9, face + 1, 28, 66)  # fringe swept to one side
    g.fill(4, 2, 21, 5, 7, 28, 66)  # sideburns and back
    g.fill(13, 2, 21, 14, 7, 28, 66)
    g.fill(4, 2, 19, 14, 3, 28, 66)
    # Eyes, brows, nose, smile, ears.
    g.fill(6, face, 23, 8, face + 1, 25, 20)
    g.set(6, face, 24, 21)
    g.fill(10, face, 23, 12, face + 1, 25, 20)
    g.set(10, face, 24, 21)
    g.fill(6, face, 25, 8, face + 1, 26, 66)
    g.fill(10, face, 25, 12, face + 1, 26, 66)
    g.fill(8, face + 1, 22, 10, face + 2, 24, 65)
    g.fill(7, face, 20, 11, face + 1, 21, 65)
    g.set(6, face, 21, 26)
    g.set(11, face, 21, 26)
    g.fill(3, 4, 22, 4, 6, 25, 65)
    g.fill(14, 4, 22, 15, 6, 25, 65)
    write_vox(ROOT / "heroes" / "human.vox", *SIZE, g.cells, meta_for(g.cells, {"sockets": sockets("human"), "parts": PARTS}))


def burrowkin() -> None:
    g = Grid(*SIZE)
    body(g, 70, 71, 74, 101, 73, wide=True)
    # Broad badger head: grey-brown, a white stripe, black masks, small round ears, a snout.
    round_box(g, 3, 2, 19, 15, 9, 28, 70, 2)
    round_box(g, 4, 3, 28, 14, 8, 29, 70, 2)
    face = 8
    g.fill(8, 2, 19, 10, face + 1, 30, 72)  # stripe over the top
    g.fill(5, face, 22, 8, face + 1, 27, 73)  # masks
    g.fill(10, face, 22, 13, face + 1, 27, 73)
    g.fill(4, face, 19, 14, face + 1, 22, 72)  # pale cheeks and chin
    g.set(6, face, 25, 21)  # a glint in each mask
    g.set(11, face, 25, 21)
    g.fill(7, face + 1, 20, 11, face + 3, 23, 72)  # snout
    g.fill(8, face + 3, 21, 10, face + 4, 23, 73)  # nose
    g.fill(8, face + 1, 20, 10, face + 2, 21, 75)
    for ex in (3, 13):
        g.fill(ex, 4, 27, ex + 2, 6, 30, 73)
        g.fill(ex, 5, 27, ex + 2, 6, 29, 75)
    # Claws.
    for hx in (2, 13):
        g.fill(hx, 8, 9, hx + 3, 9, 10, 121)
    write_vox(ROOT / "heroes" / "burrowkin.vox", *SIZE, g.cells, meta_for(g.cells, {"sockets": sockets("burrowkin"), "parts": PARTS}))


def corvi() -> None:
    g = Grid(*SIZE)
    body(g, 76, 126, 81, 76, 79)
    # Feathered cape over the shoulders.
    g.fill(4, 2, 15, 14, 3, 19, 76)
    g.fill(5, 1, 12, 13, 2, 17, 77)
    # Round crow head, a big beak, a crest.
    round_box(g, 4, 2, 19, 14, 9, 29, 76, 2)
    face = 8
    g.fill(5, face, 26, 13, face + 1, 28, 77)  # sheen on the brow
    g.fill(5, face, 23, 8, face + 1, 26, 80)  # yellow eyes, ringed dark
    g.fill(6, face, 24, 7, face + 1, 25, 20)
    g.fill(10, face, 23, 13, face + 1, 26, 80)
    g.fill(11, face, 24, 12, face + 1, 25, 20)
    g.fill(7, face, 20, 11, face + 2, 23, 78)  # beak
    g.fill(8, face + 2, 20, 10, face + 3, 23, 78)
    g.fill(8, face + 3, 20, 10, face + 4, 22, 79)
    g.set(9, face + 4, 20, 79)
    g.fill(7, face + 1, 20, 11, face + 2, 21, 79)
    # Crest of three feathers sweeping back.
    for i, (x, h) in enumerate(((8, 3), (9, 4), (10, 2))):
        g.fill(x, 4 - i, 29, x + 1, 6 - i, 29 + h, 77 if i % 2 else 76)
    # Wing-tip fingers on the hands.
    for hx in (3, 13):
        g.fill(hx, 7, 9, hx + 2, 8, 11, 77)
    write_vox(ROOT / "heroes" / "corvi.vox", *SIZE, g.cells, meta_for(g.cells, {"sockets": sockets("corvi"), "parts": PARTS}))


def mirefolk() -> None:
    g = Grid(*SIZE)
    body(g, 82, 83, 86, 87, 83)
    g.fill(7, 7, 15, 11, 8, 18, 84)  # pale belly where the vest gapes
    # Wide flat frog head, eyes bulging on top, a long mouth.
    round_box(g, 3, 2, 19, 15, 9, 26, 82, 2)
    round_box(g, 4, 3, 26, 14, 8, 27, 82, 2)
    face = 8
    g.fill(4, face, 19, 14, face + 1, 22, 84)  # pale throat
    g.fill(4, face, 22, 14, face + 1, 23, 87)  # mouth line
    g.set(4, face, 23, 87)
    g.set(13, face, 23, 87)
    for ex in (4, 10):
        round_box(g, ex, 4, 26, ex + 4, 9, 30, 82, 1)
        g.fill(ex + 1, face, 27, ex + 3, face + 1, 29, 85)
        g.set(ex + 1 if ex < 9 else ex + 2, face, 28, 20)
    # Spots.
    for x, y, z in ((5, 2, 24), (12, 2, 22), (7, 3, 26), (14, 5, 21), (3, 5, 23), (6, 3, 16), (11, 3, 14)):
        g.set(x, y, z, 87)
    # Webbed hands and long feet.
    for hx in (3, 13):
        g.fill(hx - 1 if hx < 9 else hx, 6, 9, hx + 2 if hx < 9 else hx + 3, 9, 10, 82)
    for fx in (5, 10):
        g.fill(fx - 1 if fx < 9 else fx, 6, 0, fx + 3 if fx < 9 else fx + 4, 11, 1, 83)
    write_vox(ROOT / "heroes" / "mirefolk.vox", *SIZE, g.cells, meta_for(g.cells, {"sockets": sockets("mirefolk"), "parts": PARTS}))


def stonebound() -> None:
    g = Grid(*SIZE)
    body(g, 88, 89, 89, 93, 93, wide=True)
    # Stone slabs over the torso, moss in the cracks, a rune on the chest.
    for (x, z) in ((5, 13), (8, 16), (11, 13), (6, 17), (12, 17)):
        g.set(x, 8, z, 90)
    g.fill(4, 3, 18, 14, 8, 19, 131)
    g.set(9, 8, 15, 92)
    g.set(9, 8, 16, 92)
    # Block head, heavy brow, glowing eye slits, a crack.
    round_box(g, 4, 2, 19, 14, 9, 28, 88, 1)
    round_box(g, 3, 2, 25, 15, 10, 27, 89, 1)  # brow ledge
    face = 8
    g.fill(5, face, 23, 8, face + 1, 24, 92)
    g.fill(10, face, 23, 13, face + 1, 24, 92)
    g.fill(6, face + 1, 20, 12, face + 2, 22, 90)  # jaw slab
    g.set(11, face, 26, 93)
    g.set(12, face, 25, 93)
    g.set(12, face, 24, 93)
    g.fill(4, 2, 28, 10, 9, 29, 131)  # moss on the crown
    g.set(6, 6, 29, 131)
    # Knuckles.
    for hx in (2, 13):
        g.fill(hx, 4, 8, hx + 3, 8, 9, 90)
    write_vox(ROOT / "heroes" / "stonebound.vox", *SIZE, g.cells, meta_for(g.cells, {"sockets": sockets("stonebound"), "parts": PARTS}))


def goblin_rig() -> None:
    """The goblin stays as build_vox.py draws it; give it the chest and shoulder sockets too."""
    import json

    path = ROOT / "heroes" / "goblin.json"
    meta = json.loads(path.read_text())
    meta["sockets"].update({"chest": SOCKETS["chest"], "shoulderR": SOCKETS["shoulderR"], "shoulderL": SOCKETS["shoulderL"]})
    meta["sockets"]["head"] = [9, 5, HEAD_SOCKET["goblin"]]
    path.write_text(json.dumps(meta, indent=2) + "\n")


# ---------------------------------------------------------------- kit


def mats(tier: int) -> dict:
    """Main, shade, trim and glow colours for a tier."""
    return {
        1: {"main": 100, "shade": 101, "trim": 103, "soft": 102, "glow": 0},
        2: {"main": 104, "shade": 105, "trim": 106, "soft": 102, "glow": 0},
        3: {"main": 107, "shade": 108, "trim": 109, "soft": 105, "glow": 0},
        4: {"main": 110, "shade": 111, "trim": 112, "soft": 113, "glow": 114},
        5: {"main": 115, "shade": 116, "trim": 118, "soft": 118, "glow": 117},
    }[tier]


ACCENT = {"goblin": 120, "human": 122, "burrowkin": 124, "corvi": 126, "mirefolk": 128, "stonebound": 131}
ACCENT2 = {"goblin": 121, "human": 123, "burrowkin": 125, "corvi": 127, "mirefolk": 129, "stonebound": 130}


def out(species: str, name: str) -> Path:
    return ROOT / "gear" / species / f"{name}.vox"


def grip(g: Grid, cx: int, z0: int, z1: int, m: dict) -> None:
    for z in range(z0, z1):
        g.set(cx, 1, z, m["soft"] if z % 2 else 101)
        g.set(cx, 2, z, m["soft"] if z % 2 else 101)


def weapon(species: str, tier: int) -> None:
    m = mats(tier)
    acc, acc2 = ACCENT[species], ACCENT2[species]
    W, D, H = 11, 4, 30
    g = Grid(W, D, H)
    cx = 5
    blade = m["main"] if tier > 1 else 104
    edge = m["trim"] if tier >= 3 else 106

    if species == "goblin":
        # A jagged cleaver that gets wider and meaner.
        length = 7 + tier * 2
        width = 2 + (tier >= 3) + (tier >= 5)
        g.fill(cx - 1, 1, 0, cx + 2, 3, 1, 121)  # bone pommel
        grip(g, cx, 1, 4, m)
        g.fill(cx - 2, 1, 4, cx + 3, 3, 5, m["shade"] if tier > 1 else 121)
        for z in range(5, 5 + length):
            for x in range(cx, cx + width):
                g.set(x, 1, z, blade)
                g.set(x, 2, z, blade)
            if z % 3 == 0:
                g.set(cx + width, 1, z, edge)  # teeth on the back edge
            g.set(cx - 1, 2, z, edge)
        if tier >= 2:
            g.fill(cx, 1, 5 + length, cx + width - 1, 3, 6 + length, edge)
        g.set(cx - 2, 1, 3, acc)  # rag tied at the guard
        g.set(cx - 3, 1, 2, acc)
        if m["glow"]:
            g.set(cx + 1, 2, 8, m["glow"])
    elif species == "human":
        length = 8 + tier * 2
        g.fill(cx - 1, 1, 0, cx + 2, 3, 1, m["trim"] if tier >= 4 else 105)
        grip(g, cx, 1, 4, m)
        guard = 2 + (tier >= 3) + (tier >= 4)
        g.fill(cx - guard, 1, 4, cx + guard + 1, 3, 5, m["trim"] if tier >= 2 else 101)
        for z in range(5, 5 + length):
            g.set(cx, 1, z, blade)
            g.set(cx, 2, z, edge)
            if tier >= 3:
                g.set(cx - 1, 1, z, blade)
                g.set(cx + 1, 1, z, blade)
        g.set(cx, 1, 5 + length, edge)
        g.set(cx, 1, 6, acc)  # blue ricasso tassel
        if m["glow"]:
            g.set(cx, 2, 4, m["glow"])
            g.set(cx, 1, 0, m["glow"])
    elif species == "burrowkin":
        # A miner's war-pick: long haft, hammer face on one side, spike on the other.
        haft = 10 + tier
        grip(g, cx, 0, haft, m)
        hw = 2 + tier // 2
        g.fill(cx - hw, 0, haft, cx + 2, 4, haft + 3, m["main"] if tier > 1 else 105)
        for i in range(hw + 1):
            g.set(cx + 2 + i, 1, haft + 1, edge)
            g.set(cx + 2 + i, 2, haft + 1, edge)
        g.set(cx + 3 + hw, 1, haft, edge)
        g.fill(cx - 1, 1, haft - 1, cx + 1, 3, haft, 124)  # brass collar
        if m["glow"]:
            g.set(cx - hw, 1, haft + 1, m["glow"])
    elif species == "corvi":
        # A curved sickle-sword that sweeps back like a wing.
        length = 8 + tier * 2
        grip(g, cx, 0, 3, m)
        g.fill(cx - 1, 1, 3, cx + 2, 3, 4, acc2)
        for i in range(length):
            z = 4 + i
            bend = int(round((i / max(1, length - 1)) ** 2 * (2 + tier * 0.6)))
            x = cx + bend
            g.set(x, 1, z, blade)
            g.set(x, 2, z, edge)
            if tier >= 3 and i < length - 2:
                g.set(x - 1, 1, z, blade)
        for f in range(1 + tier // 2):
            g.set(cx - 1 - f, 1, 2 - (f % 2), 126)  # feathers off the pommel
        if m["glow"]:
            g.set(cx, 2, 6, m["glow"])
    elif species == "mirefolk":
        # A reed spear that becomes a trident.
        shaft = 16 + tier * 2
        for z in range(0, shaft):
            g.set(cx, 1, z, 128 if tier == 1 else m["soft"] if z % 4 else m["shade"])
        top = shaft
        if tier <= 2:
            g.fill(cx, 1, top, cx + 1, 3, top + 3, blade)
            g.set(cx, 1, top + 3, edge)
        else:
            g.fill(cx - 2, 1, top, cx + 3, 2, top + 1, m["shade"])
            for x in (cx - 2, cx, cx + 2):
                g.fill(x, 1, top + 1, x + 1, 2, top + 3 + (x == cx), blade)
                g.set(x, 1, top + 3 + (x == cx), edge)
        g.set(cx + 1, 1, top - 1, 129)  # coral bead
        if m["glow"]:
            g.set(cx, 2, top, m["glow"])
    else:
        # Stonebound: a short maul with a block head.
        haft = 7 + tier
        grip(g, cx, 0, haft, m)
        s = 2 + tier // 2
        head_col = 89 if tier == 1 else m["main"]
        g.fill(cx - s, 0, haft, cx + s + 1, 4, haft + 2 + s, head_col)
        g.fill(cx - s, 0, haft + 1 + s, cx + s + 1, 4, haft + 2 + s, m["shade"] if tier > 1 else 88)
        g.set(cx, 3, haft + 1, 130 if tier >= 3 else 92)  # rune
        if tier >= 4:
            g.fill(cx - s, 3, haft, cx + s + 1, 4, haft + 1, m["trim"])
    write_vox(out(species, f"weapon-{tier}"), W, D, H, g.cells, meta_for(g.cells, {"origin": [cx, 2, 2], "rotation": [0.45, 0, 0]}))


def shield(species: str, tier: int) -> None:
    m = mats(tier)
    acc, acc2 = ACCENT[species], ACCENT2[species]
    r = 3 + tier // 2 + (tier >= 5)
    W, H = 2 * r + 3, 2 * r + 5
    g = Grid(W, 4, H)
    cx, cz = W // 2, H // 2
    face = m["main"] if tier > 1 else 100
    rim = m["trim"] if tier >= 2 else 101

    def inside(x: int, z: int) -> tuple[bool, bool]:
        dx, dz = x - cx, z - cz
        if species in ("goblin", "burrowkin"):
            d = dx * dx + dz * dz
            return d <= r * r + 1, d > (r - 1) * (r - 1)
        if species == "human":
            # Heater: flat top, pointed bottom.
            if dz >= 0:
                return abs(dx) <= r and dz <= r, abs(dx) == r or dz == r
            half = r - int((-dz) * r / (r + 2))
            return abs(dx) <= half and -dz <= r + 2, abs(dx) >= half - 0
        if species == "corvi":
            # Kite: wide shoulder, long point.
            if dz >= r // 2:
                w = r - (dz - r // 2)
            else:
                w = int(r * (1 - (r // 2 - dz) / (r + 3)))
            return abs(dx) <= max(0, w) and -r - 3 <= dz <= r, abs(dx) >= max(0, w) - 0
        if species == "mirefolk":
            # Turtle shell: an oval.
            d = (dx / (r + 0.5)) ** 2 + (dz / (r + 1.5)) ** 2
            return d <= 1.0, d > 0.62
        # Stonebound: a tablet.
        return abs(dx) <= r and abs(dz) <= r + 1, abs(dx) == r or abs(dz) == r + 1

    for z in range(H):
        for x in range(W):
            ok, edge = inside(x, z)
            if not ok:
                continue
            c = rim if edge else face
            if tier == 1 and not edge and x % 3 == 0:
                c = 101  # planks
            g.set(x, 2, z, c)
            if edge or tier >= 3:
                g.set(x, 1, z, m["shade"] if not edge else rim)
    # Race motif on the face.
    if species == "goblin":
        g.fill(cx - 1, 3, cz - 1, cx + 2, 4, cz + 2, 121)  # a skull-ish boss
        g.set(cx - 1, 3, cz, 20)
        g.set(cx + 1, 3, cz, 20)
        if tier >= 3:
            for dx, dz in ((-r + 1, 0), (r - 1, 0), (0, r - 1), (0, -r + 1)):
                g.set(cx + dx, 3, cz + dz, m["trim"])
    elif species == "human":
        g.fill(cx, 3, cz - r, cx + 1, 4, cz + r, acc)
        g.fill(cx - r + 1, 3, cz + 1, cx + r, 4, cz + 2, 123 if tier >= 2 else acc)
    elif species == "burrowkin":
        g.fill(cx - 1, 3, cz - 1, cx + 2, 4, cz + 2, 124)
        g.set(cx, 3, cz, 125 if tier >= 2 else 124)
    elif species == "corvi":
        for i in range(r):
            g.set(cx - i // 2, 3, cz + r - 1 - i, 126)
            g.set(cx + i // 2, 3, cz + r - 1 - i, 126)
        g.set(cx, 3, cz, 127)
    elif species == "mirefolk":
        for dz in range(-r, r + 1, 2):
            for dx in range(-r + 1, r, 3):
                if inside(cx + dx, cz + dz)[0] and not inside(cx + dx, cz + dz)[1]:
                    g.set(cx + dx, 3, cz + dz, 128 if tier < 4 else m["trim"])
        g.set(cx, 3, cz, 129)
    else:
        g.fill(cx, 3, cz - 2, cx + 1, 4, cz + 3, 92 if tier < 3 else 130)
        g.fill(cx - 1, 3, cz, cx + 2, 4, cz + 1, 92 if tier < 3 else 130)
    if m["glow"]:
        g.set(cx, 3, cz + 1, m["glow"])
    g.fill(cx - 1, 0, cz - 1, cx + 2, 1, cz + 2, 19)  # strap
    write_vox(out(species, f"shield-{tier}"), W, 4, H, g.cells, meta_for(g.cells, {"origin": [cx, -2, cz]}))


# Head envelopes (x0, x1, y0, y1) per species, from the drawings above, and the
# height of the helm's skirt below the crown. The head socket (in each hero's
# .json) is the lowest voxel of the helm, at the brow.
HEAD = {
    "goblin": (4, 14, 2, 10, 3),
    "human": (4, 14, 2, 9, 3),
    "burrowkin": (3, 15, 2, 9, 2),
    "corvi": (4, 14, 2, 9, 3),
    "mirefolk": (3, 15, 3, 8, 0),
    "stonebound": (3, 15, 2, 10, 2),
}
HEAD_SOCKET = {"goblin": 28, "human": 26, "burrowkin": 27, "corvi": 26, "mirefolk": 30, "stonebound": 27}


def helm(species: str, tier: int) -> None:
    m = mats(tier)
    x0, x1, y0, y1, skirt = HEAD[species]
    W, D, H = (x1 - x0) + 2, (y1 - y0) + 2, 14
    g = Grid(W, D, H)
    ox, oy = 9 - x0 + 1, 5 - y0 + 1
    shell = m["main"] if tier > 1 else 102
    shade = m["shade"] if tier > 1 else 101
    trim = m["trim"] if tier > 1 else 103
    front = D - 1

    if species == "stonebound":
        # Stone folk wear circlets of crystal, not hats.
        g.fill(0, 0, 0, W, D, 2, shell if tier > 1 else 89)
        g.carve(1, 1, 0, W - 1, D - 1, 2)
        for i, x in enumerate(range(1, W - 1, 2)):
            h = 1 + (i % 2) + tier // 2
            g.fill(x, front, 2, x + 1, D, 2 + h, 130 if tier >= 3 else 90)
        if tier >= 4:
            g.fill(0, front, 1, W, D, 2, trim)
        if m["glow"]:
            g.set(W // 2, front, 1, m["glow"])
        write_vox(out(species, f"helm-{tier}"), W, D, H, g.cells, meta_for(g.cells, {"origin": [ox, oy, 0]}))
        return

    # The skirt: a ring round the head, open over the face.
    for z in range(skirt):
        for y in range(D):
            for x in range(W):
                edge = x in (0, W - 1) or y in (0, front)
                if not edge:
                    continue
                if y == front and 1 < x < W - 2 and z < skirt - 1:
                    continue  # leave the face open below the band
                g.set(x, y, z, shell)
    # The dome over the crown.
    dome = 1 + (tier + 1) // 2
    for i in range(dome):
        inset = i // 2 + (1 if i == dome - 1 and dome > 2 else 0)
        round_box(g, inset, inset, skirt + i, W - inset, D - inset, skirt + i + 1, shell if i < dome - 1 or tier < 3 else shade, 2)
    top = skirt + dome
    cx, cy = W // 2, D // 2

    if tier == 1:
        g.fill(0, front, skirt - 1 if skirt else 0, W, D, skirt if skirt else 1, 103)  # rope band
    if tier >= 2:
        g.fill(0, front, max(0, skirt - 1), W, D, max(1, skirt), trim)  # band
        for x in range(1, W, 3):
            g.set(x, 0, max(0, skirt - 1), trim)
    if tier == 2 and species in ("human", "goblin", "corvi"):
        # Kettle brim.
        for x in range(-1, W + 1):
            g.set(x, front + 1, max(0, skirt - 1), shade) if 0 <= x < W else None
    if tier >= 3 and species in ("human", "goblin"):
        # Cheek guards and a nasal.
        g.fill(0, front - 2, 0, 1, front + 1, skirt, shell)
        g.fill(W - 1, front - 2, 0, W, front + 1, skirt, shell)
        g.fill(cx, front, 0, cx + 1, D, skirt, trim)

    if species == "goblin":
        if tier == 1:
            g.fill(cx - 2, cy, top, cx, cy + 1, top + 1, 102)  # a floppy tip
            g.set(cx - 3, cy, top - 1, 102)
        else:
            n = tier
            for i in range(n):
                sx = 1 + round(i * (W - 3) / max(1, n - 1))
                g.fill(sx, cy, top - 1, sx + 1, cy + 1, top + 1 + (i % 2), trim if tier >= 4 else 121)
        if tier >= 4:
            for hx, step in ((0, -1), (W - 1, 1)):
                for i in range(4):
                    if 0 <= hx + step * (i // 2) < W:
                        g.set(hx + step * (i // 2), cy, skirt + i, 121)
    elif species == "human":
        if tier >= 4:
            for i in range(2 + tier):
                g.fill(cx, max(0, cy - i // 2), top + min(i, 3), cx + 1, max(1, cy - i // 2 + 2), top + min(i, 3) + 1, 123)
        elif tier == 3:
            g.fill(cx, 1, top - 1, cx + 1, D - 1, top, trim)
    elif species == "burrowkin":
        g.fill(cx - 1, front, skirt, cx + 2, D, skirt + 2, 124)  # miner's lamp
        g.set(cx, front, skirt + 1, 125)
        if tier >= 3:
            g.fill(cx - 1, cy, top, cx + 2, cy + 1, top + 1, trim)
    elif species == "corvi":
        for i in range(2 + tier):
            g.set(cx, max(0, cy - i // 2), top + i // 2, 126 if i % 2 else 127)
            if tier >= 3:
                g.set(cx + 1, max(0, cy - i // 2 - 1), top + i // 2, 126)
    elif species == "mirefolk":
        if tier == 1:
            g.cells.clear()
            round_box(g, -1, -1, 0, W + 1, D + 1, 1, 128, 3)
            g.carve(cx, cy, 0, cx + 3, cy + 1, 1)
            g.set(cx, cy, 1, 129)
        else:
            for x in range(1, W - 1, 2):
                g.fill(x, cy, top - 1, x + 1, cy + 1, top + (x % 4 == 1), 129 if tier < 4 else trim)
    if tier >= 4 and species not in ("mirefolk", "burrowkin"):
        g.fill(cx - 1, front, skirt, cx + 2, D, skirt + 1, trim)
    if m["glow"]:
        g.set(cx, front, skirt if species != "burrowkin" else skirt + 2, m["glow"])
    write_vox(out(species, f"helm-{tier}"), W, D, H, g.cells, meta_for(g.cells, {"origin": [ox, oy, 0]}))


def chest(species: str, tier: int) -> None:
    """Front and back plates over the tunic. The origin sits on the chest socket (front, belt height)."""
    m = mats(tier)
    acc, acc2 = ACCENT[species], ACCENT2[species]
    wide = species in ("burrowkin", "stonebound")
    tx0, tx1 = (4, 14) if wide else (5, 13)
    W, D, H = tx1 - tx0 + 2, 9, 9
    g = Grid(W, D, H)
    front, back = 7, 1
    base = {1: 102, 2: 102, 3: m["main"], 4: m["main"], 5: m["main"]}[tier]
    for z in range(0, 7):
        for x in range(1, W - 1):
            c = base
            if tier == 1 and (x % 3 == 0 or z == 3):
                c = 103  # quilted seams
            if tier == 2 and z in (1, 4):
                c = 101  # straps
            if tier == 3 and z % 2 == 1:
                c = m["shade"]  # mail rows
            if tier == 5 and (x + 2 * z) % 3 == 0:
                c = m["soft"]  # scales
            g.set(x, front, z, c)
            g.set(x, back, z, m["shade"] if tier >= 3 else 101)
    if tier == 2:
        for x in range(1, W - 1, 2):
            g.set(x, front, 6, 106)
    if tier >= 4:
        g.fill(1, front, 6, W - 1, front + 1, 7, m["trim"])  # gilt collar
        g.fill(1, front, 0, W - 1, front + 1, 1, m["trim"])
    # Race detail down the middle.
    mid = W // 2
    if species == "human":
        g.fill(mid - 1, front + 1, 0, mid + 1, front + 2, 6, 122)  # tabard
        g.fill(mid - 1, front + 1, 3, mid + 1, front + 2, 4, 123)
    elif species == "goblin":
        g.fill(mid - 1, front + 1, 0, mid + 2, front + 2, 2, 120)  # rag sash
        g.set(mid - 2, front + 1, 2, 120)
        g.set(mid + 2, front + 1, 3, 121)
    elif species == "burrowkin":
        g.fill(1, front + 1, 3, W - 1, front + 2, 4, 101)  # harness
        g.set(mid, front + 1, 3, 124)
    elif species == "corvi":
        for z in range(1, 6, 2):
            g.set(mid, front + 1, z, 126)
    elif species == "mirefolk":
        g.fill(mid - 1, front + 1, 2, mid + 1, front + 2, 4, 128)
    else:
        g.fill(mid, front + 1, 2, mid + 1, front + 2, 5, 131)
    if m["glow"]:
        g.fill(mid - (tier == 5), front + 1, 3, mid + 1, front + 2, 5, m["glow"])
    origin = [9 - tx0 + 1, front - 0, 0]
    write_vox(out(species, f"chest-{tier}"), W, D, H, g.cells, meta_for(g.cells, {"origin": origin}))


def pauldron(species: str, tier: int) -> None:
    m = mats(tier)
    acc = ACCENT[species]
    W, D, H = 5, 6, 4
    g = Grid(W, D, H)
    round_box(g, 0, 0, 0, W, D, 2, m["main"], 1)
    round_box(g, 1, 1, 2, W - 1, D - 1, 3, m["main"] if tier < 4 else m["trim"], 1)
    g.fill(0, 0, 0, W, D, 1, m["shade"])
    if species == "corvi":
        for y in range(0, D, 2):
            g.set(0, y, 1, 126)
            g.set(W - 1, y, 1, 126)
    elif species == "goblin" and tier >= 3:
        g.set(W // 2, D // 2, 3, 121)  # a bone spike
    elif species == "mirefolk":
        g.set(W // 2, D // 2, 2, 129)
    elif species == "human":
        g.set(W // 2, D - 1, 1, acc)
    elif species == "stonebound":
        g.set(W // 2, D // 2, 3, 130 if tier >= 3 else 131)
    if tier >= 5:
        g.fill(0, D // 2, 2, W, D // 2 + 1, 3, 118)  # a fin
        g.set(W // 2, D - 1, 1, m["glow"])
    write_vox(out(species, f"pauldron-{tier}"), W, D, H, g.cells, meta_for(g.cells, {"origin": [W // 2, D // 2, 0]}))


def kit() -> None:
    for species in SPECIES:
        for tier in range(1, 6):
            weapon(species, tier)
            shield(species, tier)
            helm(species, tier)
            chest(species, tier)
            if tier >= 2:
                pauldron(species, tier)


if __name__ == "__main__":
    human()
    burrowkin()
    corvi()
    mirefolk()
    stonebound()
    goblin_rig()
    kit()
