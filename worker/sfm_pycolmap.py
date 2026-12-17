"""Positions des photos avec pycolmap (COLMAP en bibliothèque Python, BSD).

Utilisé par le calcul sur Modal (pas de programme COLMAP à installer). Les photos
sont ensuite corrigées de la déformation de l'objectif (modèle PINHOLE), format
attendu par l'entraînement gsplat.
"""

from __future__ import annotations

import logging
import shutil
from pathlib import Path

import pycolmap

log = logging.getLogger("immersa")


def run_sfm(frames: Path, work: Path, global_mapper: bool = True) -> tuple[Path, Path, int]:
    """Renvoie (modèle COLMAP texte, dossier des photos corrigées, nombre de photos placées)."""
    db = work / "colmap.db"
    db.unlink(missing_ok=True)
    sparse = work / "sparse"
    shutil.rmtree(sparse, ignore_errors=True)
    sparse.mkdir(parents=True)

    reader = pycolmap.ImageReaderOptions()
    reader.camera_model = "OPENCV"
    pycolmap.extract_features(db, frames, camera_mode=pycolmap.CameraMode.SINGLE, reader_options=reader)

    pairing = pycolmap.SequentialPairingOptions()
    pairing.overlap = 15
    pairing.quadratic_overlap = True
    pycolmap.match_sequential(db, pairing_options=pairing)

    if global_mapper:
        try:
            recs = pycolmap.global_mapping(db, frames, sparse)
        except Exception as error:  # repli sur la méthode classique
            log.warning("Reconstruction globale impossible (%s), méthode incrémentale", error)
            recs = {}
    else:
        recs = {}
    if not recs:
        shutil.rmtree(sparse, ignore_errors=True)
        sparse.mkdir(parents=True)
        recs = pycolmap.incremental_mapping(db, frames, sparse)
    if not recs:
        raise RuntimeError("aucune reconstruction")

    best = max(recs.values(), key=lambda r: r.num_reg_images())
    best_dir = work / "best"
    shutil.rmtree(best_dir, ignore_errors=True)
    best_dir.mkdir()
    best.write_binary(best_dir)

    undist = work / "undistorted"
    shutil.rmtree(undist, ignore_errors=True)
    pycolmap.undistort_images(undist, best_dir, frames)
    model = work / "model_txt"
    shutil.rmtree(model, ignore_errors=True)
    model.mkdir()
    pycolmap.Reconstruction(undist / "sparse").write_text(model)
    return model, undist / "images", best.num_reg_images()
