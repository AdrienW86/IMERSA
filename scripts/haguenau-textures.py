"""Textures procédurales de la maison de Haguenau (public/maison/haguenau/textures).

Couleurs relevées sur les photos. Usage : python3 scripts/haguenau-textures.py
"""
import numpy as np
from PIL import Image, ImageFilter

OUT = "public/maison/haguenau/textures/"
rng = np.random.default_rng(7)


def bruit(n, echelle, amp):
    petit = rng.normal(0, 1, (max(2, n // echelle), max(2, n // echelle)))
    im = Image.fromarray(((petit - petit.min()) / (np.ptp(petit) + 1e-9) * 255).astype(np.uint8))
    return (np.asarray(im.resize((n, n), Image.BICUBIC), dtype=np.float32) / 255 - 0.5) * amp


def sauver(arr, nom):
    Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)).save(OUT + nom, quality=88)


# Carrelage gris 60 x 60, joints clairs fins : texture de 1,2 m (2 x 2 carreaux).
N = 1024
base = np.array([132, 127, 122], np.float32)
img = np.ones((N, N, 3), np.float32) * base
for ty in range(2):
    for tx in range(2):
        v = rng.normal(0, 4)
        sl = (slice(ty * N // 2, (ty + 1) * N // 2), slice(tx * N // 2, (tx + 1) * N // 2))
        img[sl] += v
img += (bruit(N, 8, 14) + bruit(N, 64, 10))[..., None]
j = 3
for k in range(0, N + 1, N // 2):
    img[max(0, k - j):k + j, :] = [176, 172, 166]
    img[:, max(0, k - j):k + j] = [176, 172, 166]
sauver(img, "carrelage-gris.jpg")

# Carrelage imitation bois foncé (salle de bain), lames 20 x 120, texture 1,2 m.
img = np.zeros((N, N, 3), np.float32)
lame_h = N // 6
for r in range(6):
    dec = int(rng.integers(0, N))
    for seg in range(2):
        x0 = (dec + seg * N // 1) % N
        teinte = np.array([78, 52, 38], np.float32) * rng.uniform(0.75, 1.2)
        y0, y1 = r * lame_h, (r + 1) * lame_h
        fibres = np.repeat(rng.normal(0, 1, (y1 - y0, 1)), N, axis=1)
        fibres = np.asarray(Image.fromarray(((fibres + 3) * 40).clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.5)), np.float32) / 40 - 3
        bloc = teinte + (fibres * 9)[..., None] + bruit(N, 16, 30)[y0:y1, :, None]
        cols = np.arange(N)
        masque = ((cols - x0) % N) < N if seg == 0 else np.zeros(N, bool)
        img[y0:y1, masque] = bloc[:, masque]
    # joints verticaux décalés
    xj = int(rng.integers(0, N))
    img[r * lame_h:(r + 1) * lame_h, xj:xj + 3] = [40, 30, 24]
    img[r * lame_h:r * lame_h + 3, :] = [40, 30, 24]
sauver(img, "bois-fonce.jpg")

# Façades cuisine aspect béton clair.
N2 = 512
img = np.ones((N2, N2, 3), np.float32) * np.array([212, 208, 200], np.float32)
img += (bruit(N2, 4, 16) + bruit(N2, 32, 22) + bruit(N2, 128, 10))[..., None]
sauver(img, "beton-clair.jpg")

# Plan de travail gris anthracite moucheté.
img = np.ones((N2, N2, 3), np.float32) * np.array([70, 70, 72], np.float32)
img += (bruit(N2, 2, 26) + bruit(N2, 24, 18))[..., None]
sauver(img, "plan-travail.jpg")

# Noyer des meubles vasques.
img = np.zeros((N2, N2, 3), np.float32)
fibres = np.repeat(rng.normal(0, 1, (1, N2)), N2, axis=0) + bruit(N2, 64, 1.5)
fibres = np.asarray(Image.fromarray(((fibres + 3) * 40).clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2)), np.float32) / 40 - 3
img[:] = np.array([128, 80, 48], np.float32)
img += (fibres * 12)[..., None] + bruit(N2, 8, 10)[..., None]
sauver(img, "noyer.jpg")
print("ok")
