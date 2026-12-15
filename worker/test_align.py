"""Test du redressement sur une scène synthétique : python -m unittest test_align"""

import tempfile
import unittest
from pathlib import Path

import numpy as np

from align import Image, align_model, qvec_to_rotmat, read_images, read_points, rotmat_to_qvec, write_images, write_points


def look_rotation(forward: np.ndarray, up: np.ndarray) -> np.ndarray:
    """Rotation monde -> caméra (convention COLMAP : x droite, y bas, z avant)."""
    z = forward / np.linalg.norm(forward)
    x = np.cross(z, up)  # droite = avant × haut (Y vers le bas dans l'image)
    x /= np.linalg.norm(x)
    y = np.cross(z, x)
    return np.array([x, y, z])


class AlignTest(unittest.TestCase):
    def test_quaternion_round_trip(self):
        rng = np.random.default_rng(1)
        for _ in range(100):
            q = rng.normal(size=4)
            q /= np.linalg.norm(q)
            q = q if q[0] >= 0 else -q
            np.testing.assert_allclose(rotmat_to_qvec(qvec_to_rotmat(q)), q, atol=1e-9)

    def test_scene_is_upright_metric_and_consistent(self):
        rng = np.random.default_rng(7)
        # Scène réelle (mètres, Y haut) : pièce 6 x 4 m, téléphone à 1,45 m qui avance vers +X.
        cams = []
        for i in range(40):
            pos = np.array([i * 0.1, 1.45 + rng.normal(0, 0.03), 1.0 + rng.normal(0, 0.05)])
            fwd = np.array([1.0, rng.normal(0, 0.1), rng.normal(0, 0.2)])
            cams.append((pos, look_rotation(fwd, np.array([0.0, 1.0, 0.0]))))
        floor = np.c_[rng.uniform(-1, 6, 3000), np.zeros(3000), rng.uniform(-1, 3, 3000)]
        ceiling = np.c_[rng.uniform(-1, 6, 1000), np.full(1000, 2.6), rng.uniform(-1, 3, 1000)]
        world = np.vstack([floor, ceiling])

        # Repère COLMAP arbitraire : rotation, échelle 0,37 et décalage quelconques.
        a, _ = np.linalg.qr(rng.normal(size=(3, 3)))
        if np.linalg.det(a) < 0:
            a[:, 0] *= -1
        k, off = 0.37, np.array([5.0, -2.0, 11.0])
        to_colmap = lambda x: k * x @ a.T + off  # noqa: E731

        images = []
        for i, (pos, r_true) in enumerate(cams):
            r = r_true @ a.T  # caméra dans le repère COLMAP
            c = to_colmap(pos)
            images.append(Image(i + 1, rotmat_to_qvec(r), -r @ c, 1, f"{i + 1:04d}.jpg", ""))
        pts = to_colmap(world)

        with tempfile.TemporaryDirectory() as tmp:
            d = Path(tmp)
            write_images(d / "images.txt", images)
            write_points(d / "points3D.txt", [[str(i), "0", "0", "0", "128", "128", "128", "0.5"] for i in range(len(pts))], pts)
            align = align_model(d)
            new_images = read_images(d / "images.txt")
            _, new_pts = read_points(d / "points3D.txt")

        # Sol à 0, plafond à 2,6 m : échelle et verticale retrouvées.
        self.assertAlmostEqual(float(np.percentile(new_pts[:3000, 1], 50)), 0.0, delta=0.05)
        self.assertAlmostEqual(float(np.median(new_pts[3000:, 1])), 2.6, delta=0.1)
        # Première caméra à l'origine (au sol), regard initial vers -Z.
        r0 = qvec_to_rotmat(new_images[0].q)
        c0 = -r0.T @ new_images[0].t
        self.assertAlmostEqual(c0[0], 0, delta=1e-6)
        self.assertAlmostEqual(c0[2], 0, delta=1e-6)
        self.assertAlmostEqual(c0[1], 1.45, delta=0.1)
        fwd = r0[2]
        self.assertLess(fwd[2], -0.9)
        # Le trajet (6 m vers +X réel) devient un déplacement de 3,9 m vers -Z.
        cl = -qvec_to_rotmat(new_images[-1].q).T @ new_images[-1].t
        self.assertAlmostEqual(float(np.hypot(cl[0], cl[2])), 3.9, delta=0.2)
        # Les projections sont inchangées (à l'échelle près) : les photos restent cohérentes.
        for old, new in zip(images, new_images):
            r, r2 = qvec_to_rotmat(old.q), qvec_to_rotmat(new.q)
            p, p2 = pts @ r.T + old.t, new_pts @ r2.T + new.t
            front = p[:, 2] > 0.2  # points devant la caméra (les autres ne sont pas visibles)
            np.testing.assert_allclose(
                p[front, :2] / p[front, 2:], p2[front, :2] / p2[front, 2:], rtol=1e-5, atol=1e-5
            )
        self.assertEqual(align.view["yaw"], 0.0)
        self.assertEqual(align.view["start"], [0.0, 1.6, 0.0])


if __name__ == "__main__":
    unittest.main()
