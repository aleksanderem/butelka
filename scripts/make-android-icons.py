# Buduje ikony Androida i Google Play z jednej grafiki (ikona.png: neonowa karta „Ty” w przezroczystym squircle).
# Wynik: pełne kwadraty bez zaokrągleń (Google Play i Android same nakładają maskę).
#   icon-full-1024.png          ikona legacy (Android < 8) i źródło pozostałych
#   icon-512.png                ikona hi-res do wpisu w Google Play
#   adaptive-foreground-1024.png  pierwszy plan ikony adaptacyjnej (Android 8+), grafika w strefie widocznej 72/108 dp
import sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

src, out = sys.argv[1], sys.argv[2]


def blur(x: np.ndarray, r: float) -> np.ndarray:
    return np.stack([np.asarray(gaussian_filter(x[..., i], r), dtype=np.float64) for i in range(x.shape[-1])], -1)


def extend(rgb: np.ndarray, a: np.ndarray) -> np.ndarray:
    """Wypełnia piksele z a==0 kolorem przedłużonym z sąsiedztwa (rozmycie ważone, coraz szersze)."""
    res = rgb * a
    done = a.copy()
    for r in (8, 20, 45, 100, 200):
        est = blur(rgb * a, r) / np.maximum(blur(a, r), 1e-9)
        take = (done == 0) & (blur(a, r) > 1e-6)
        res = np.where(take, est, res)
        done = np.where(take, 1.0, done)
    res = np.where(a == 1, rgb, res)
    # wygładź tylko dopisany obszar, żeby nie było pasów
    sm = blur(res, 6)
    return np.clip(np.where(a == 1, rgb, sm), 0, 1)


im = Image.open(src).convert('RGBA')
bb = im.split()[3].getbbox()
assert bb is not None, "pusta grafika"
inset = 10  # zdejmuje wygładzoną krawędź squircle
x0, y0, x1, y1 = bb[0] + inset, bb[1] + inset, bb[2] - inset, bb[3] - inset
s = max(x1 - x0, y1 - y0)
cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
art = np.asarray(im.crop((cx - s // 2, cy - s // 2, cx - s // 2 + s, cy - s // 2 + s))).astype(np.float64) / 255
a = np.where(art[..., 3:] > 0.97, 1.0, 0.0)
full_arr = extend(art[..., :3], a)
full = Image.fromarray((full_arr * 255).round().astype(np.uint8), 'RGB').resize((1024, 1024), Image.Resampling.LANCZOS)
full.save(f'{out}/icon-full-1024.png')
# Google Play wymaga 32-bitowego PNG (RGBA); kanał alfa pełny (255), kwadrat bez przezroczystości
full.resize((512, 512), Image.Resampling.LANCZOS).convert('RGBA').save(f'{out}/icon-512.png')

k = round(1024 * 72 / 108)
canvas = np.zeros((1024, 1024, 3))
ca = np.zeros((1024, 1024, 1))
o = (1024 - k) // 2
canvas[o:o + k, o:o + k] = np.asarray(full.resize((k, k), Image.Resampling.LANCZOS)).astype(np.float64) / 255
ca[o:o + k, o:o + k] = 1
fg = extend(canvas, ca)
Image.fromarray((fg * 255).round().astype(np.uint8), 'RGB').save(f'{out}/adaptive-foreground-1024.png')
print('square', s, 'adaptive art px', k)
