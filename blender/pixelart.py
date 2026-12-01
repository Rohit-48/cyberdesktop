"""Original pixel-art textures for the Retro Desk diorama (numpy only).

Every image here is an original design: invented game titles, the "Pip"
mascot, a bolt-symbol block, a slime enemy, a night city. Arrays are
uint8 RGBA, row 0 = TOP (flip before handing to Blender).
"""
import numpy as np

# ----------------------------------------------------------------- 5x7 font
_F = {
    'A': [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
    'B': ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
    'C': [".###.", "#...#", "#....", "#....", "#....", "#...#", ".###."],
    'D': ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
    'E': ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
    'F': ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
    'G': [".###.", "#...#", "#....", "#.###", "#...#", "#...#", ".####"],
    'H': ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
    'I': [".###.", "..#..", "..#..", "..#..", "..#..", "..#..", ".###."],
    'J': ["..###", "...#.", "...#.", "...#.", "...#.", "#..#.", ".##.."],
    'K': ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
    'L': ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
    'M': ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
    'N': ["#...#", "#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#"],
    'O': [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
    'P': ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
    'Q': [".###.", "#...#", "#...#", "#...#", "#.#.#", "#..#.", ".##.#"],
    'R': ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
    'S': [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
    'T': ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
    'U': ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
    'V': ["#...#", "#...#", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
    'W': ["#...#", "#...#", "#...#", "#.#.#", "#.#.#", "#.#.#", ".#.#."],
    'X': ["#...#", "#...#", ".#.#.", "..#..", ".#.#.", "#...#", "#...#"],
    'Y': ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."],
    'Z': ["#####", "....#", "...#.", "..#..", ".#...", "#....", "#####"],
    '0': [".###.", "#...#", "#..##", "#.#.#", "##..#", "#...#", ".###."],
    '1': ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
    '2': [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
    '3': ["#####", "...#.", "..#..", "...#.", "....#", "#...#", ".###."],
    '4': ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
    '5': ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
    '6': ["..##.", ".#...", "#....", "####.", "#...#", "#...#", ".###."],
    '7': ["#####", "....#", "...#.", "..#..", ".#...", ".#...", ".#..."],
    '8': [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
    '9': [".###.", "#...#", "#...#", ".####", "....#", "...#.", ".##.."],
    ':': [".....", "..#..", "..#..", ".....", "..#..", "..#..", "....."],
    '-': [".....", ".....", ".....", "#####", ".....", ".....", "....."],
    '!': ["..#..", "..#..", "..#..", "..#..", "..#..", ".....", "..#.."],
    'x': [".....", ".....", "#...#", ".#.#.", "..#..", ".#.#.", "#...#"],
    ' ': ["....."] * 7,
}

# ----------------------------------------------------------------- sprites
# Pip - the original mascot. Hooded explorer with fox-ish ears.
PIP_PALETTE = {
    'O': '#ff8a3a', 'D': '#c45a1a', 'C': '#ffe0b0', 'K': '#1a1020',
    'T': '#2ec4b6', 't': '#1a8a80', 'B': '#5a3020',
}
PIP = [
    "..O......O..",
    ".OD......DO.",
    ".OOOOOOOOOO.",
    "OOOOOOOOOOOO",
    "OOCCCCCCCCOO",
    "OCCKCCCCKCCO",
    "OCCKCCCCKCCO",
    "OCCCCCCCCCCO",
    ".OCCCKKCCCO.",
    "..DOOOOOOD..",
    "..TTTTTTTT..",
    ".CTTTTTTTTC.",
    "..TTtTTtTT..",
    "..TTT..TTT..",
    "..BB....BB..",
    ".BBB....BBB.",
]

BOLT = [
    "....##..",
    "...##...",
    "..##....",
    ".######.",
    "....##..",
    "...##...",
    "..##....",
    ".##.....",
]

SLIME = [
    "...GGGG...",
    ".GGGGGGGG.",
    "GGGKGGKGGG",
    "GGGKGGKGGG",
    "GGGGGGGGGG",
    "GgGGGGGGgG",
    ".gggggggg.",
]

GEM = ["...#...", "..#W#..", ".#WW##.", "#######", ".#####.", "..###..", "...#..."]

MOTH = [
    ".##.........##.",
    "####..#.#..####",
    "#####.###.#####",
    ".#####.#.#####.",
    "..####.#.####..",
    "..###..#..###..",
    ".###...#...###.",
    ".##.........##.",
]


def hx(h):
    h = h.lstrip('#')
    return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)] + [255], np.uint8)


def canvas(w, h, col):
    a = np.zeros((h, w, 4), np.uint8)
    a[:] = hx(col)
    return a


def rect(a, x, y, w, h, col):
    H, W = a.shape[:2]
    x0, y0, x1, y1 = max(x, 0), max(y, 0), min(x + w, W), min(y + h, H)
    if x1 > x0 and y1 > y0:
        a[y0:y1, x0:x1] = hx(col)


def disc(a, cx, cy, r, col, mask_fn=None):
    yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]
    m = (xx - cx) ** 2 + (yy - cy) ** 2 <= r * r
    if mask_fn is not None:
        m &= mask_fn(xx, yy)
    a[m] = hx(col)


def vgrad(a, y0, y1, c0, c1):
    c0, c1 = hx(c0).astype(float), hx(c1).astype(float)
    for y in range(y0, y1):
        t = (y - y0) / max(1, y1 - y0 - 1)
        a[y, :] = (c0 * (1 - t) + c1 * t).astype(np.uint8)


def text(a, x, y, s, col, scale=1, shadow=None):
    if shadow:
        text(a, x + scale, y + scale, s, shadow, scale)
    c = hx(col)
    for ch in s:
        g = _F.get(ch, _F[' '])
        for r, row in enumerate(g):
            for k, p in enumerate(row):
                if p == '#':
                    a[y + r * scale:y + (r + 1) * scale, x + k * scale:x + (k + 1) * scale] = c
        x += 6 * scale


def text_w(s, scale=1):
    return len(s) * 6 * scale - scale


def text_c(a, y, s, col, scale=1, shadow=None):
    text(a, (a.shape[1] - text_w(s, scale)) // 2, y, s, col, scale, shadow)


def sprite(a, x, y, rows, pal):
    for r, row in enumerate(rows):
        for k, ch in enumerate(row):
            if ch in pal:
                a[y + r, x + k] = hx(pal[ch])


def border(a, col, t=2):
    rect(a, 0, 0, a.shape[1], t, col); rect(a, 0, a.shape[0] - t, a.shape[1], t, col)
    rect(a, 0, 0, t, a.shape[0], col); rect(a, a.shape[1] - t, 0, t, a.shape[0], col)


# ----------------------------------------------------------------- posters (96x132)
def poster_moth_rider():
    a = canvas(96, 132, '#1a0a2a')
    vgrad(a, 0, 92, '#2a1050', '#e0507a')
    disc(a, 48, 82, 26, '#ffd040', lambda x, y: y < 92)
    disc(a, 48, 82, 26, '#ff8a3a', lambda x, y: (y > 76) & (y < 92))
    for y in range(80, 92, 3):
        a[y, 20:76][(a[y, 20:76, 0] > 200)] = hx('#d04070')
    rect(a, 0, 92, 96, 40, '#1a0a2a')
    for x0 in range(-80, 180, 14):           # perspective ground lines
        for y in range(92, 118):
            x = int(48 + (x0 - 48) * (y - 92) / 26)
            if 0 <= x < 96:
                a[y, x] = hx('#c03aa0')
    for k in range(1, 6):
        rect(a, 0, 92 + k * k, 96, 1, '#c03aa0')
    sprite(a, 41, 64, MOTH, {'#': '#1a0a2a'})
    rect(a, 0, 116, 96, 16, '#120620')
    text_c(a, 8, "MOTH", '#ffd040', 2, shadow='#1a0a2a')
    text_c(a, 26, "RIDER", '#ff8a3a', 1, shadow='#1a0a2a')
    text_c(a, 121, "ARCADE 88", '#e0d0ff')
    border(a, '#ffd040')
    return a


def poster_castle_byte():
    a = canvas(96, 132, '#101838')
    vgrad(a, 0, 120, '#0a1030', '#30428a')
    rng = np.random.default_rng(3)
    for _ in range(60):
        a[rng.integers(4, 70), rng.integers(4, 92)] = hx('#e8e8ff')
    disc(a, 72, 46, 10, '#f0e6b0')
    disc(a, 76, 43, 9, '#30428a', lambda x, y: y < 70)  # crescent
    dk = '#0a0a1a'
    rect(a, 18, 92, 60, 28, dk)
    rect(a, 14, 68, 16, 52, dk); rect(a, 66, 68, 16, 52, dk); rect(a, 38, 58, 20, 62, dk)
    for x in range(14, 30, 4): rect(a, x, 64, 2, 4, dk)
    for x in range(66, 82, 4): rect(a, x, 64, 2, 4, dk)
    for x in range(38, 58, 4): rect(a, x, 54, 2, 4, dk)
    for (x, y) in [(20, 76), (72, 76), (46, 66), (46, 80), (26, 98), (66, 98)]:
        rect(a, x, y, 3, 4, '#ffd060')
    rect(a, 44, 104, 8, 16, '#2a1a10')
    rect(a, 0, 120, 96, 12, '#06060e')
    text_c(a, 8, "CASTLE", '#ffd060', 2, shadow='#000000')
    text_c(a, 26, "BYTE", '#7ad8ff', 1, shadow='#000000')
    text_c(a, 123, "PRESS START", '#c0c8ff')
    border(a, '#7ad8ff')
    return a


def poster_neon_drift():
    a = canvas(96, 132, '#120424')
    hy = 74
    vgrad(a, 0, hy, '#120424', '#5a1a6a')
    disc(a, 48, hy, 22, '#ff5aa0', lambda x, y: y < hy)
    disc(a, 48, hy, 22, '#ffd040', lambda x, y: y < hy - 12)
    for y in range(hy - 10, hy, 3):
        a[y, :][(a[y, :, 0] > 200)] = hx('#5a1a6a')
    rect(a, 0, hy, 96, 58, '#0a0218')
    for k in range(1, 9):
        y = hy + int(k * k * 0.75)
        if y < 118: rect(a, 0, y, 96, 1, '#30e0ff')
    for x0 in range(-140, 240, 16):
        for y in range(hy, 118):
            x = int(48 + (x0 - 48) * (y - hy) / (118 - hy))
            if 0 <= x < 96: a[y, x] = hx('#30e0ff')
    rect(a, 40, 100, 16, 6, '#1a0a2a'); rect(a, 42, 96, 12, 4, '#1a0a2a')   # car
    rect(a, 41, 102, 3, 2, '#ff3050'); rect(a, 52, 102, 3, 2, '#ff3050')
    rect(a, 0, 118, 96, 14, '#0a0218')
    text_c(a, 8, "NEON", '#30e0ff', 2, shadow='#ff3aa0')
    text_c(a, 26, "DRIFT", '#ff8ad0', 1)
    text_c(a, 122, "2 PLAYER", '#30e0ff')
    border(a, '#ff3aa0')
    return a


def poster_star_puff():
    a = canvas(96, 132, '#1a6a7a')
    vgrad(a, 0, 132, '#1a5a7a', '#3ab0a8')
    w = '#ffffff'
    for (cx, cy, r) in [(34, 74, 16), (52, 64, 20), (68, 76, 14), (48, 82, 16)]:
        disc(a, cx, cy, r, w)
    rect(a, 40, 70, 3, 6, '#1a1020'); rect(a, 56, 70, 3, 6, '#1a1020')
    rect(a, 36, 78, 4, 2, '#ff8ab0'); rect(a, 59, 78, 4, 2, '#ff8ab0')
    rect(a, 46, 82, 6, 2, '#1a1020')
    for (x, y) in [(14, 50), (80, 46), (20, 104), (78, 102), (86, 76)]:
        rect(a, x, y - 3, 1, 7, '#ffd040'); rect(a, x - 3, y, 7, 1, '#ffd040')
    text_c(a, 8, "STAR", '#ffffff', 2, shadow='#0a3a4a')
    text_c(a, 26, "PUFF", '#ffd040', 1, shadow='#0a3a4a')
    text_c(a, 120, "1-2 PLAYERS", '#e0ffff')
    border(a, '#ffffff')
    return a


# ----------------------------------------------------------------- CRT game frame (256x224)
def _cloud(a, cx, cy):
    for (dx, dy, r) in [(-11, 0, 8), (0, -5, 11), (12, 0, 8)]:
        disc(a, cx + dx, cy + dy, r, '#ffffff')
    rect(a, cx - 18, cy, 38, 8, '#ffffff')
    rect(a, cx - 18, cy + 7, 38, 1, '#c8e4ff')


def _block(a, x, y, kind):
    if kind == 'stone':
        rect(a, x, y, 16, 16, '#7a5aa0'); rect(a, x, y, 16, 2, '#a08ac8')
        rect(a, x, y + 14, 16, 2, '#4a3470'); rect(a, x + 14, y, 2, 16, '#4a3470')
        rect(a, x, y + 7, 16, 1, '#4a3470'); rect(a, x + 7, y, 1, 7, '#4a3470'); rect(a, x + 3, y + 8, 1, 6, '#4a3470')
    else:
        rect(a, x, y, 16, 16, '#a06010'); rect(a, x + 1, y + 1, 14, 14, '#f0b030')
        rect(a, x + 1, y + 1, 14, 1, '#ffe080')
        sprite(a, x + 4, y + 4, BOLT, {'#': '#5a2a0a'})


def crt_frame():
    a = canvas(256, 224, '#78c0ff')
    vgrad(a, 0, 192, '#5aa8ff', '#b0dcff')
    for (cx, cy) in [(44, 54), (150, 40), (222, 74)]:
        _cloud(a, cx, cy)
    disc(a, 60, 206, 42, '#3aa070'); disc(a, 196, 210, 32, '#2e8a60')
    disc(a, 60, 206, 42, '#2e8a60', lambda x, y: (x + y) % 9 == 0)
    rect(a, 0, 192, 256, 32, '#9a5a30')
    for ty in range(196, 224, 8):
        for tx in range(0, 256, 16):
            off = 8 if (ty // 8) % 2 else 0
            rect(a, tx + off, ty, 1, 8, '#6a3a1a')
        rect(a, 0, ty, 256, 1, '#6a3a1a')
    rect(a, 0, 192, 256, 4, '#4ac04a'); rect(a, 0, 196, 256, 1, '#2e8a2e')
    for i, x in enumerate(range(96, 176, 16)):
        _block(a, x, 128, 'bolt' if i == 2 else 'stone')
    _block(a, 208, 96, 'bolt')
    for (x, y) in [(100, 112), (148, 112), (212, 80)]:
        sprite(a, x, y, GEM, {'#': '#30c8f0', 'W': '#d8f8ff'})
    sprite(a, 56, 176, PIP, PIP_PALETTE)
    sprite(a, 182, 185, SLIME, {'G': '#60d060', 'g': '#38a038', 'K': '#1a1020'})
    text(a, 8, 8, "SCORE 004200", '#ffffff', shadow='#203060')
    text(a, 108, 8, "GEMS x07", '#ffffff', shadow='#203060')
    text(a, 256 - 8 - text_w("ZONE 3"), 8, "ZONE 3", '#ffffff', shadow='#203060')
    return a


# ----------------------------------------------------------------- window city (256x160)
def city():
    rng = np.random.default_rng(7)
    a = canvas(256, 160, '#050a24')
    vgrad(a, 0, 160, '#050a24', '#24388a')
    for _ in range(40):
        a[rng.integers(0, 50), rng.integers(0, 256)] = hx('#a0b0ff')
    lit = ['#ffd27a', '#7ad8ff', '#ff7ad0', '#c0e0ff']
    for layer, (col, hmin, hmax, p) in enumerate([('#14245a', 50, 120, 0.25), ('#0a1236', 25, 80, 0.35)]):
        x = -rng.integers(0, 20)
        while x < 256:
            w = int(rng.integers(14, 34)); h = int(rng.integers(hmin, hmax))
            rect(a, x, 160 - h, w, h, col)
            for wy in range(160 - h + 4, 158, 5):
                for wx in range(x + 3, x + w - 3, 4):
                    if rng.random() < p:
                        rect(a, wx, wy, 2, 2, lit[int(rng.integers(0, 4))])
            if layer == 1 and rng.random() < 0.25:
                rect(a, x + 3, 160 - h - 6, w - 6, 4, ['#ff3aa0', '#30e0ff'][int(rng.integers(0, 2))])
            x += w + int(rng.integers(0, 4))
    return a


# ----------------------------------------------------------------- small screens
def clock_face(s="12:47"):
    a = canvas(64, 18, '#04060c')
    text(a, 3, 2, "88:88", '#0c2630', 2)
    text(a, 3, 2, s, '#40e0ff', 2)
    return a


def handheld_screen():
    a = canvas(48, 40, '#8bac0f')
    rect(a, 0, 32, 48, 8, '#306230'); rect(a, 0, 31, 48, 1, '#0f380f')
    pal = {k: '#0f380f' for k in "OD"}; pal.update({k: '#306230' for k in "TtB"}); pal['C'] = '#9bbc0f'; pal['K'] = '#0f380f'
    sprite(a, 8, 15, PIP, pal)
    rect(a, 28, 18, 8, 8, '#306230'); sprite(a, 28, 18, BOLT, {'#': '#0f380f'})
    text(a, 2, 2, "004200", '#0f380f')
    return a


def cart_label():
    a = canvas(48, 28, '#2a1a50')
    text(a, 3, 3, "PIP", '#ffd040', 1)
    text(a, 3, 12, "QUEST", '#ff8a3a', 1)
    sprite(a, 34, 10, PIP, PIP_PALETTE)
    border(a, '#ffd040', 1)
    return a


# ================================================================= v2 additions
PIP_JUMP = [
    "..O......O..",
    ".OD......DO.",
    ".OOOOOOOOOO.",
    "OOOOOOOOOOOO",
    "OOCCCCCCCCOO",
    "OCCKCCCCKCCO",
    "OCCKCCCCKCCO",
    "OCCCCCCCCCCO",
    ".OCCKKKKCCO.",
    "..DOOOOOOD..",
    "C.TTTTTTTT.C",
    "C.TTTTTTTT.C",
    "..TTtTTtTT..",
    ".TTT....TTT.",
    ".BB......BB.",
    ".B........B.",
]

# "Bit" - small original desk robot
ROBOT_PALETTE = {'B': '#3a7ad8', 'b': '#24508a', 'C': '#7ae8ff', 'K': '#10162a', 'G': '#9aa0b0', 'O': '#ff8a3a'}
ROBOT = [
    "..K....K..",
    "..G....G..",
    ".BBBBBBBB.",
    ".BCCCCCCB.",
    ".BCKCCKCB.",
    ".BCCCCCCB.",
    ".bBBBBBBb.",
    "...bbbb...",
    "GBBBBBBBBG",
    "GBBBOOBBBG",
    "GBBBBBBBBG",
    "..BBBBBB..",
    "..bb..bb..",
    ".GGG..GGG.",
]

CLOUD = [
    "....WWWW......",
    "..WWWWWWWW.WW.",
    ".WWWWWWWWWWWWW",
    "WWWWWWWWWWWWWW",
    ".LLLLLLLLLLLL.",
]


def poster_pixel_pirates():
    a = canvas(96, 132, '#0a2a3a')
    vgrad(a, 0, 96, '#0a2a4a', '#2a7aa0')
    disc(a, 70, 36, 9, '#f0e6b0')
    rect(a, 0, 96, 96, 36, '#08304a')
    for y in range(98, 120, 4):
        for x in range((y // 4) % 2 * 4, 96, 8):
            rect(a, x, y, 4, 1, '#3a8ab0')
    # ship
    rect(a, 22, 82, 52, 10, '#3a2010'); rect(a, 26, 92, 44, 4, '#2a1408')
    rect(a, 46, 40, 2, 42, '#2a1408')
    rect(a, 32, 46, 30, 18, '#f0ead8'); rect(a, 36, 66, 22, 12, '#f0ead8')
    rect(a, 44, 52, 6, 6, '#1a1020'); rect(a, 45, 53, 1, 1, '#f0ead8'); rect(a, 48, 53, 1, 1, '#f0ead8')
    rect(a, 48, 36, 10, 5, '#ff3050')
    rect(a, 0, 120, 96, 12, '#061a2a')
    text_c(a, 8, "PIXEL", '#ffd040', 2, shadow='#061a2a')
    text_c(a, 26, "PIRATES", '#ff8a3a', 1, shadow='#061a2a')
    text_c(a, 123, "INSERT COIN", '#c0f0ff')
    border(a, '#ffd040')
    return a
