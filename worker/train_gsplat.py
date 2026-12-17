"""Entraînement du scan 3D (Gaussian splatting) avec gsplat (Apache-2.0), sur GPU Nvidia.

Utilisé par le calcul sur Modal. Reprend la recette de référence de gsplat
(examples/simple_trainer.py, densification « DefaultStrategy », perte L1 + SSIM)
sans ses dépendances d'interface. Le scan reste dans le repère du modèle COLMAP
(déjà redressé par align.py) : pas de normalisation.

    python train_gsplat.py <modèle COLMAP texte PINHOLE> <photos> <sortie.ply>
"""

from __future__ import annotations

import argparse
import math
import time
from pathlib import Path

import numpy as np

from align import qvec_to_rotmat, read_images

SH_C0 = 0.28209479177387814


def read_cameras(path: Path) -> dict[int, tuple[int, int, np.ndarray]]:
    cams = {}
    for line in path.read_text(encoding="utf-8").splitlines():
        if not line or line.startswith("#"):
            continue
        parts = line.split()
        cam_id, model, w, h = int(parts[0]), parts[1], int(parts[2]), int(parts[3])
        p = [float(v) for v in parts[4:]]
        if model == "PINHOLE":
            fx, fy, cx, cy = p
        elif model == "SIMPLE_PINHOLE":
            fx = fy = p[0]
            cx, cy = p[1], p[2]
        else:
            raise ValueError(f"Modèle de caméra {model} : les photos doivent être corrigées (PINHOLE).")
        cams[cam_id] = (w, h, np.array([[fx, 0, cx], [0, fy, cy], [0, 0, 1]], np.float32))
    return cams


def read_points(path: Path) -> tuple[np.ndarray, np.ndarray]:
    xyz, rgb = [], []
    for line in path.read_text(encoding="utf-8").splitlines():
        if not line or line.startswith("#"):
            continue
        p = line.split()
        xyz.append([float(p[1]), float(p[2]), float(p[3])])
        rgb.append([int(p[4]), int(p[5]), int(p[6])])
    return np.array(xyz, np.float32).reshape(-1, 3), np.array(rgb, np.float32).reshape(-1, 3) / 255.0


def ssim(a, b):
    """SSIM moyen (fenêtre gaussienne 11 px) ; images [1, 3, H, W] dans [0, 1]."""
    import torch
    import torch.nn.functional as F

    g = torch.exp(-((torch.arange(11, device=a.device) - 5.0) ** 2) / (2 * 1.5**2))
    g = (g / g.sum())[:, None] @ (g / g.sum())[None, :]
    w = g.expand(3, 1, 11, 11)
    blur = lambda x: F.conv2d(x, w, padding=5, groups=3)  # noqa: E731
    mu_a, mu_b = blur(a), blur(b)
    var_a = blur(a * a) - mu_a**2
    var_b = blur(b * b) - mu_b**2
    cov = blur(a * b) - mu_a * mu_b
    c1, c2 = 0.01**2, 0.03**2
    s = ((2 * mu_a * mu_b + c1) * (2 * cov + c2)) / ((mu_a**2 + mu_b**2 + c1) * (var_a + var_b + c2))
    return s.mean()


def train(model: Path, images_dir: Path, out: Path, steps: int, sh_degree: int, max_splats: int) -> None:
    import torch
    import torch.nn.functional as F
    from gsplat import export_splats, rasterization
    from gsplat.strategy import DefaultStrategy
    from PIL import Image
    from scipy.spatial import cKDTree

    dev = torch.device("cuda")
    torch.manual_seed(0)
    cams = read_cameras(model / "cameras.txt")
    views = []
    for im in read_images(model / "images.txt"):
        w, h, k = cams[im.camera_id]
        rgb = Image.open(images_dir / im.name).convert("RGB")
        if rgb.size != (w, h):
            rgb = rgb.resize((w, h), Image.LANCZOS)
        viewmat = np.eye(4, dtype=np.float32)
        viewmat[:3, :3] = qvec_to_rotmat(im.q)
        viewmat[:3, 3] = im.t
        views.append(
            (
                torch.from_numpy(np.asarray(rgb)).to(dev),  # uint8 [H, W, 3] gardé sur le GPU
                torch.from_numpy(viewmat).to(dev),
                torch.from_numpy(k).to(dev),
                w,
                h,
            )
        )
    centers = np.array([-qvec_to_rotmat(im.q).T @ im.t for im in read_images(model / "images.txt")])
    scene_scale = float(np.linalg.norm(centers - centers.mean(0), axis=1).max()) * 1.1 or 1.0
    print(f"{len(views)} photos, échelle de la scène {scene_scale:.2f} m", flush=True)

    xyz, rgb = read_points(model / "points3D.txt")
    if len(xyz) < 100:
        raise RuntimeError("Trop peu de points pour initialiser le scan.")
    dist, _ = cKDTree(xyz).query(xyz, k=4)
    scales = np.log(np.sqrt((dist[:, 1:] ** 2).mean(1)).clip(1e-4, None))[:, None].repeat(3, 1)
    n = len(xyz)
    colors = torch.zeros((n, (sh_degree + 1) ** 2, 3))
    colors[:, 0] = (torch.from_numpy(rgb) - 0.5) / SH_C0
    splats = torch.nn.ParameterDict(
        {
            "means": torch.nn.Parameter(torch.from_numpy(xyz)),
            "scales": torch.nn.Parameter(torch.from_numpy(scales.astype(np.float32))),
            "quats": torch.nn.Parameter(torch.rand((n, 4))),
            "opacities": torch.nn.Parameter(torch.logit(torch.full((n,), 0.1))),
            "sh0": torch.nn.Parameter(colors[:, :1].clone()),
            "shN": torch.nn.Parameter(colors[:, 1:].clone()),
        }
    ).to(dev)
    lrs = {"means": 1.6e-4 * scene_scale, "scales": 5e-3, "quats": 1e-3, "opacities": 5e-2, "sh0": 2.5e-3, "shN": 2.5e-3 / 20}
    optimizers = {
        k: torch.optim.Adam([{"params": splats[k], "lr": lr, "name": k}], eps=1e-15) for k, lr in lrs.items()
    }
    # Le pas de position décroît jusqu'à 1 % sur l'entraînement.
    sched = torch.optim.lr_scheduler.ExponentialLR(optimizers["means"], gamma=0.01 ** (1.0 / steps))

    strategy = DefaultStrategy(verbose=False, refine_stop_iter=min(15_000, steps // 2))
    strategy.check_sanity(splats, optimizers)
    state = strategy.initialize_state(scene_scale=scene_scale)

    order = np.random.default_rng(0).permutation(len(views))
    began = time.time()
    for step in range(steps):
        pixels, viewmat, k, w, h = views[order[step % len(views)]]
        if step % len(views) == len(views) - 1:
            order = np.random.default_rng(step).permutation(len(views))
        sh = min(step // 1000, sh_degree)
        render, _, info = rasterization(
            means=splats["means"],
            quats=splats["quats"],
            scales=torch.exp(splats["scales"]),
            opacities=torch.sigmoid(splats["opacities"]),
            colors=torch.cat([splats["sh0"], splats["shN"]], 1),
            viewmats=viewmat[None],
            Ks=k[None],
            width=w,
            height=h,
            sh_degree=sh,
            packed=False,
            absgrad=strategy.absgrad,
        )
        target = pixels.float()[None] / 255.0
        strategy.step_pre_backward(splats, optimizers, state, step, info)
        l1 = (render - target).abs().mean()
        loss = 0.8 * l1 + 0.2 * (1 - ssim(render.permute(0, 3, 1, 2), target.permute(0, 3, 1, 2)))
        loss.backward()
        for opt in optimizers.values():
            opt.step()
            opt.zero_grad(set_to_none=True)
        sched.step()
        strategy.step_post_backward(splats, optimizers, state, step, info, packed=False)
        # Plafond du nombre de points (taille du fichier et mémoire des téléphones).
        if len(splats["means"]) > max_splats and strategy.refine_stop_iter > step:
            strategy.refine_stop_iter = step + 1
        if step % 1000 == 0 or step == steps - 1:
            print(
                f"étape {step}/{steps}  perte {loss.item():.4f}  points {len(splats['means'])}  "
                f"{(time.time() - began) / 60:.1f} min",
                flush=True,
            )

    out.parent.mkdir(parents=True, exist_ok=True)
    with torch.no_grad():
        export_splats(
            means=splats["means"],
            scales=splats["scales"],
            quats=F.normalize(splats["quats"], dim=-1),
            opacities=splats["opacities"],
            sh0=splats["sh0"],
            shN=splats["shN"],
            format="ply",
            save_to=str(out),
        )
    print(f"Scan enregistré : {out} ({len(splats['means'])} points, {(time.time() - began) / 60:.1f} min)", flush=True)


def main() -> None:
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("model", type=Path)
    p.add_argument("images", type=Path)
    p.add_argument("out", type=Path)
    p.add_argument("--steps", type=int, default=30_000)
    p.add_argument("--sh-degree", type=int, default=1)
    p.add_argument("--max-splats", type=int, default=1_500_000)
    a = p.parse_args()
    if not math.isfinite(a.steps) or a.steps < 1000:
        raise SystemExit("--steps doit valoir au moins 1000")
    train(a.model, a.images, a.out, a.steps, a.sh_degree, a.max_splats)


if __name__ == "__main__":
    main()
