"""Calcul des visites Immersa sur Modal (GPU loué à la seconde, sans PC allumé).

Toutes les 5 minutes, une petite fonction regarde s'il y a des visites en attente.
Pour chacune :
  - une machine à processeurs (8 cœurs) télécharge les photos, retrouve leurs
    positions (pycolmap) et redresse la scène ;
  - une carte graphique L4 entraîne le scan 3D (gsplat), seule étape facturée au tarif GPU ;
  - la machine à processeurs compresse le scan (.spz) et publie la visite.

Mise en route (une fois, depuis n'importe quel ordinateur avec Python) :
    pip install modal
    modal setup                                  # relie l'ordinateur au compte Modal
    modal secret create immersa-supabase SUPABASE_URL=https://xxxx.supabase.co SUPABASE_SERVICE_ROLE_KEY=...
    modal deploy worker/modal_app.py

Essai sans attendre les 5 minutes :  modal run worker/modal_app.py
Voir docs/CREATION-VISITES.md.
"""

from __future__ import annotations

import modal

GPU = "L4"  # 24 Go, ≈ 0,80 $/h ; « A10G » ou « L40S » pour aller plus vite
TRAIN_STEPS = 30_000
SH_DEGREE = 1
MAX_SPLATS = 1_500_000

app = modal.App("immersa-visites")
work = modal.Volume.from_name("immersa-work", create_if_missing=True)
supabase = modal.Secret.from_name("immersa-supabase")
WORK = "/work"
SOURCES = ("immersa_worker", "align", "sfm_pycolmap", "train_gsplat")

# Machine à processeurs : pycolmap (COLMAP sans GPU) et compression (Node 22).
cpu_image = (
    modal.Image.from_registry("node:22-bookworm-slim", add_python="3.11")
    .apt_install("libgl1", "libglib2.0-0")
    .pip_install("pycolmap==4.2.1", "numpy>=1.24,<3", "requests>=2.31")
    .run_commands("npm install -g @playcanvas/splat-transform@3.13.1")
    .env(
        {
            "WORK_DIR": WORK,
            "SPLAT_TRANSFORM": "splat-transform",
            "TRAIN_MINUTES_ESTIMATE": "35",
            "WORKER_NAME": "modal",
        }
    )
    .add_local_python_source(*SOURCES)
)

# Carte graphique : PyTorch + gsplat compilé pour les cartes A10G (8.6), L4 et L40S (8.9).
gpu_image = (
    modal.Image.from_registry("nvidia/cuda:12.4.1-devel-ubuntu22.04", add_python="3.11")
    .apt_install("git", "build-essential", "ninja-build")
    .pip_install("torch==2.4.1", index_url="https://download.pytorch.org/whl/cu124")
    .pip_install("numpy<2", "scipy", "pillow", "jaxtyping", "rich", "ninja", "setuptools", "wheel")
    .env({"TORCH_CUDA_ARCH_LIST": "8.6;8.9", "MAX_JOBS": "8"})
    .run_commands("pip install --no-build-isolation git+https://github.com/nerfstudio-project/gsplat.git@v1.5.3")
    .env({"WORK_DIR": WORK})
    .add_local_python_source(*SOURCES)
)


@app.function(image=gpu_image, gpu=GPU, volumes={WORK: work}, timeout=3 * 3600)
def train_gpu(tour_id: str) -> None:
    from pathlib import Path

    from train_gsplat import train

    work.reload()
    base = Path(WORK) / tour_id
    dataset = base / "dataset"
    train(dataset / "sparse" / "0", dataset / "images", base / "exports" / "scene.ply", TRAIN_STEPS, SH_DEGREE, MAX_SPLATS)
    work.commit()


@app.function(image=cpu_image, secrets=[supabase], volumes={WORK: work}, cpu=8, memory=16384, timeout=230 * 60)
def handle_tour(tour: dict) -> None:
    import logging
    from pathlib import Path

    import immersa_worker as w
    from sfm_pycolmap import run_sfm

    logging.basicConfig(level=logging.INFO, format="%(asctime)s  %(message)s", datefmt="%d/%m %H:%M:%S")

    def sfm(frames: Path, base: Path, step_log: Path, progress: w.Progress):
        progress.stage("Reconstruction de l'espace", 0.06, 0.35, minutes=15)
        return run_sfm(frames, base)

    def train(dataset: Path, base: Path, step_log: Path) -> Path:
        work.commit()  # le jeu de données redressé devient visible pour la carte graphique
        train_gpu.remote(tour["id"])
        work.reload()
        ply = base / "exports" / "scene.ply"
        if not ply.exists():
            raise RuntimeError("L'entraînement n'a produit aucun fichier.")
        return ply

    w.handle(tour, sfm=sfm, train=train)
    work.commit()


@app.function(image=cpu_image, secrets=[supabase], schedule=modal.Period(minutes=5), timeout=300)
def poll() -> int:
    """Prend les visites en attente et lance leur calcul (en parallèle)."""
    import immersa_worker as w

    started = 0
    while started < 5:
        tour = w.claim()
        if not tour:
            break
        handle_tour.spawn(tour)
        started += 1
    return started


@app.function(image=cpu_image, secrets=[supabase], schedule=modal.Period(hours=6), timeout=900)
def cleanup() -> None:
    """Efface les fichiers des visites supprimées par les agences."""
    import immersa_worker as w

    w.cleanup_orphans()


@app.local_entrypoint()
def main() -> None:
    # Appelle la version déployée (une exécution « modal run » s'arrêterait avec ce programme).
    deployed = modal.Function.from_name("immersa-visites", "poll")
    print(f"{deployed.remote()} visite(s) lancée(s). Suivi : https://modal.com/apps")
