"""Redressement d'une reconstruction COLMAP pour la marche libre.

COLMAP place la scène dans un repère quelconque : pas de « haut », pas d'unité.
On la remet dans le repère attendu par le lecteur de visites d'Immersa, AVANT
l'entraînement du scan 3D (le scan hérite donc directement du bon repère) :

- Y vers le haut : la verticale est la moyenne des axes « haut » des photos
  (le téléphone est tenu droit pendant qu'on filme) ;
- sol à Y = 0 : bas du nuage de points situé sous les caméras ;
- mètres : le téléphone est supposé tenu à CAMERA_HEIGHT du sol ;
- origine sous la première photo, regard initial vers -Z (cap 0 du lecteur).

Fichiers COLMAP au format texte (cameras.txt, images.txt, points3D.txt).
"""

from __future__ import annotations

import json
import math
from dataclasses import dataclass
from pathlib import Path

import numpy as np

CAMERA_HEIGHT = 1.45  # hauteur moyenne du téléphone pendant le tournage (m)
EYE_HEIGHT = 1.6  # hauteur des yeux du visiteur au départ (m)
WALK_MARGIN = 1.0  # marge autour du trajet filmé pour la zone praticable (m)


@dataclass
class Image:
    id: int
    q: np.ndarray  # qw, qx, qy, qz (monde -> caméra)
    t: np.ndarray
    camera_id: int
    name: str
    points2d: str  # seconde ligne d'images.txt, conservée telle quelle


def qvec_to_rotmat(q: np.ndarray) -> np.ndarray:
    w, x, y, z = q / np.linalg.norm(q)
    return np.array(
        [
            [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)],
            [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)],
            [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)],
        ]
    )


def rotmat_to_qvec(r: np.ndarray) -> np.ndarray:
    # Méthode de Shepperd, stable numériquement.
    m = r
    tr = np.trace(m)
    if tr > 0:
        s = math.sqrt(tr + 1.0) * 2
        q = [0.25 * s, (m[2, 1] - m[1, 2]) / s, (m[0, 2] - m[2, 0]) / s, (m[1, 0] - m[0, 1]) / s]
    elif m[0, 0] > m[1, 1] and m[0, 0] > m[2, 2]:
        s = math.sqrt(1.0 + m[0, 0] - m[1, 1] - m[2, 2]) * 2
        q = [(m[2, 1] - m[1, 2]) / s, 0.25 * s, (m[0, 1] + m[1, 0]) / s, (m[0, 2] + m[2, 0]) / s]
    elif m[1, 1] > m[2, 2]:
        s = math.sqrt(1.0 + m[1, 1] - m[0, 0] - m[2, 2]) * 2
        q = [(m[0, 2] - m[2, 0]) / s, (m[0, 1] + m[1, 0]) / s, 0.25 * s, (m[1, 2] + m[2, 1]) / s]
    else:
        s = math.sqrt(1.0 + m[2, 2] - m[0, 0] - m[1, 1]) * 2
        q = [(m[1, 0] - m[0, 1]) / s, (m[0, 2] + m[2, 0]) / s, (m[1, 2] + m[2, 1]) / s, 0.25 * s]
    q = np.array(q)
    q /= np.linalg.norm(q)
    return q if q[0] >= 0 else -q


def read_images(path: Path) -> list[Image]:
    lines = [l for l in path.read_text(encoding="utf-8").splitlines() if not l.startswith("#")]
    images = []
    for i in range(0, len(lines) - 1, 2):
        head = lines[i].split()
        if len(head) < 10:
            continue
        images.append(
            Image(
                id=int(head[0]),
                q=np.array([float(v) for v in head[1:5]]),
                t=np.array([float(v) for v in head[5:8]]),
                camera_id=int(head[8]),
                name=" ".join(head[9:]),
                points2d=lines[i + 1],
            )
        )
    return images


def write_images(path: Path, images: list[Image]) -> None:
    out = ["# Image list with two lines of data per image:", "#   IMAGE_ID, QW, QX, QY, QZ, TX, TY, TZ, CAMERA_ID, NAME", "#   POINTS2D[] as (X, Y, POINT3D_ID)"]
    for im in images:
        q = " ".join(f"{v:.12g}" for v in im.q)
        t = " ".join(f"{v:.12g}" for v in im.t)
        out.append(f"{im.id} {q} {t} {im.camera_id} {im.name}")
        out.append(im.points2d)
    path.write_text("\n".join(out) + "\n", encoding="utf-8")


def read_points(path: Path) -> tuple[list[list[str]], np.ndarray]:
    rows = [l.split() for l in path.read_text(encoding="utf-8").splitlines() if l and not l.startswith("#")]
    xyz = np.array([[float(r[1]), float(r[2]), float(r[3])] for r in rows]).reshape(-1, 3)
    return rows, xyz


def write_points(path: Path, rows: list[list[str]], xyz: np.ndarray) -> None:
    out = ["# 3D point list with one line of data per point:", "#   POINT3D_ID, X, Y, Z, R, G, B, ERROR, TRACK[] as (IMAGE_ID, POINT2D_IDX)"]
    for r, p in zip(rows, xyz):
        out.append(" ".join([r[0], f"{p[0]:.9g}", f"{p[1]:.9g}", f"{p[2]:.9g}", *r[4:]]))
    path.write_text("\n".join(out) + "\n", encoding="utf-8")


@dataclass
class Alignment:
    rotation: np.ndarray  # A : monde COLMAP -> monde Immersa (rotation)
    scale: float
    origin: np.ndarray  # point COLMAP envoyé à l'origine
    view: dict  # réglages du lecteur : start, yaw, bounds
    crop: list[float]  # boîte de rognage du scan [minX, minY, minZ, maxX, maxY, maxZ]

    def point(self, x: np.ndarray) -> np.ndarray:
        return self.scale * (x - self.origin) @ self.rotation.T


def compute_alignment(images: list[Image], points: np.ndarray) -> Alignment:
    if len(images) < 3:
        raise ValueError("Trop peu de photos positionnées pour redresser la scène.")
    images = sorted(images, key=lambda im: im.name)
    rots = [qvec_to_rotmat(im.q) for im in images]
    centers = np.array([-r.T @ im.t for r, im in zip(rots, images)])

    # Verticale : l'axe Y d'une photo pointe vers le bas de l'image.
    up = -np.mean([r[1] for r in rots], axis=0)
    up /= np.linalg.norm(up)

    # Regard initial : axe optique de la première photo, ramené à l'horizontale.
    forward = rots[0][2] - np.dot(rots[0][2], up) * up
    if np.linalg.norm(forward) < 1e-6:  # première photo filmée à la verticale
        forward = np.cross(up, [1.0, 0.0, 0.0]) if abs(up[0]) < 0.9 else np.cross(up, [0.0, 0.0, 1.0])
    forward /= np.linalg.norm(forward)
    z_axis = -forward
    x_axis = np.cross(up, z_axis)
    rotation = np.array([x_axis, up, z_axis])

    # Sol : bas des points situés sous les caméras (on écarte les points aberrants).
    cam_h = centers @ up
    pts_h = points @ up if len(points) else np.array([])
    below = pts_h[pts_h < np.median(cam_h)]
    eye = float(np.median(cam_h) - np.percentile(below, 3)) if len(below) >= 50 else 0.0
    if eye <= 1e-9:
        # Pas de sol visible : on garde l'échelle de COLMAP, sol supposé sous les caméras.
        spread = float(np.ptp(centers, axis=0).max()) or 1.0
        scale = 4.0 / spread
        floor = float(np.median(cam_h)) - CAMERA_HEIGHT / scale
    else:
        scale = CAMERA_HEIGHT / eye
        floor = float(np.median(cam_h)) - eye

    origin = centers[0] - (float(centers[0] @ up) - floor) * up
    align = Alignment(rotation=rotation, scale=scale, origin=origin, view={}, crop=[])

    c = align.point(centers)
    min_x, min_z = c[:, 0].min() - WALK_MARGIN, c[:, 2].min() - WALK_MARGIN
    max_x, max_z = c[:, 0].max() + WALK_MARGIN, c[:, 2].max() + WALK_MARGIN
    align.view = {
        "start": [0.0, EYE_HEIGHT, 0.0],
        "yaw": 0.0,
        "bounds": [round(float(v), 3) for v in (min_x, min_z, max_x, max_z)],
    }
    # Le scan garde une bonne marge au-delà du trajet (murs, jardin vu par une fenêtre).
    align.crop = [round(float(v), 3) for v in (min_x - 4, -0.8, min_z - 4, max_x + 4, 7.0, max_z + 4)]
    return align


def apply_alignment(images: list[Image], align: Alignment) -> list[Image]:
    """Caméras : X = Aᵀ X'/s + o  =>  R' = R Aᵀ,  t' = s (R o + t)."""
    out = []
    for im in images:
        r = qvec_to_rotmat(im.q)
        r2 = r @ align.rotation.T
        t2 = align.scale * (r @ align.origin + im.t)
        out.append(Image(im.id, rotmat_to_qvec(r2), t2, im.camera_id, im.name, im.points2d))
    return out


def align_model(model_dir: Path) -> Alignment:
    """Redresse sur place un modèle COLMAP texte et renvoie les réglages du lecteur."""
    images = read_images(model_dir / "images.txt")
    rows, xyz = read_points(model_dir / "points3D.txt")
    align = compute_alignment(images, xyz)
    write_images(model_dir / "images.txt", apply_alignment(images, align))
    write_points(model_dir / "points3D.txt", rows, align.point(xyz) if len(xyz) else xyz)
    (model_dir / "immersa_alignment.json").write_text(
        json.dumps(
            {
                "rotation": align.rotation.tolist(),
                "scale": align.scale,
                "origin": align.origin.tolist(),
                "view": align.view,
                "crop": align.crop,
            },
            indent=2,
        ),
        encoding="utf-8",
    )
    return align
