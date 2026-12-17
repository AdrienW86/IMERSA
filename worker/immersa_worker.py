"""Programme de calcul des visites Immersa.

Tourne sur un PC avec carte graphique (testé pour une RTX 3060). Il attend les
visites envoyées par les agences, les calcule avec des outils libres, puis publie
le scan 3D. Rien d'autre à installer côté agence.

    vidéo découpée en photos (navigateur de l'agence)
      -> COLMAP : position de chaque photo (BSD)
      -> redressement : sol, verticale, mètres (align.py)
      -> Brush : entraînement du scan 3D Gaussian splatting (Apache-2.0)
      -> splat-transform : nettoyage et compression .spz (MIT)
      -> publication dans Supabase, visite « prête »

Configuration : fichier .env à côté de ce script (voir config.example.env).
Lancement : python immersa_worker.py          (attend les visites en continu)
            python immersa_worker.py --once   (traite au plus une visite)
"""

from __future__ import annotations

import argparse
import logging
import os
import platform
import shlex
import shutil
import subprocess
import sys
import threading
import time
import traceback
from pathlib import Path

import requests

from align import align_model

HERE = Path(__file__).resolve().parent
log = logging.getLogger("immersa")


def load_env(path: Path) -> None:
    if not path.exists():
        return
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


load_env(HERE / ".env")


def env(name: str, default: str | None = None) -> str:
    value = os.environ.get(name, default)
    if value is None or value == "":
        sys.exit(f"Variable manquante : {name} (voir worker/config.example.env)")
    return value


SUPABASE_URL = env("SUPABASE_URL").rstrip("/")
SERVICE_KEY = env("SUPABASE_SERVICE_ROLE_KEY")
WORKER_NAME = os.environ.get("WORKER_NAME") or platform.node() or "pc"
WORK_DIR = Path(os.environ.get("WORK_DIR") or HERE / "work")
POLL_SECONDS = int(os.environ.get("POLL_SECONDS", "30"))
KEEP_WORK = os.environ.get("KEEP_WORK", "0") == "1"

COLMAP = os.environ.get("COLMAP", "colmap")
# « colmap mapper » (par défaut) ou « glomap mapper », plus rapide sur les longues vidéos.
MAPPER = os.environ.get("MAPPER", f"{COLMAP} mapper")
BRUSH = os.environ.get("BRUSH", "brush")
SPLAT_TRANSFORM = os.environ.get("SPLAT_TRANSFORM", "npx -y @playcanvas/splat-transform@3.13.1")

TRAIN_STEPS = int(os.environ.get("TRAIN_STEPS", "30000"))
MAX_SPLATS = int(os.environ.get("MAX_SPLATS", "1500000"))
SH_DEGREE = int(os.environ.get("SH_DEGREE", "1"))
TRAIN_MINUTES = float(os.environ.get("TRAIN_MINUTES_ESTIMATE", "35"))  # pour la barre d'avancement
MAX_UPLOAD_MB = float(os.environ.get("MAX_UPLOAD_MB", "48"))  # limite du stockage gratuit : 50 Mo par fichier
MIN_REGISTERED = 0.5  # part minimale des photos que COLMAP doit réussir à placer

session = requests.Session()
session.headers["apikey"] = SERVICE_KEY
if SERVICE_KEY.startswith("eyJ"):  # ancienne clé service_role (JWT)
    session.headers["Authorization"] = f"Bearer {SERVICE_KEY}"


class TourFailure(Exception):
    """Échec expliqué à l'agence (message en français)."""


# --- Supabase ---------------------------------------------------------------


def api(method: str, path: str, **kwargs) -> requests.Response:
    for attempt in range(5):
        try:
            res = session.request(method, f"{SUPABASE_URL}{path}", timeout=120, **kwargs)
        except requests.RequestException as error:
            if attempt == 4:
                raise
            log.warning("Réseau indisponible (%s), nouvel essai…", error)
            time.sleep(5 * 2**attempt)
            continue
        if res.status_code >= 500 and attempt < 4:
            time.sleep(5 * 2**attempt)
            continue
        if res.status_code >= 400:
            raise RuntimeError(f"{method} {path} -> {res.status_code} {res.text[:300]}")
        return res
    raise RuntimeError("inaccessible")


def claim() -> dict | None:
    rows = api("POST", "/rest/v1/rpc/claim_tour", json={"worker_name": WORKER_NAME}).json()
    return rows[0] if rows else None


def update(tour_id: str, **fields) -> None:
    api("PATCH", f"/rest/v1/tours?id=eq.{tour_id}", json=fields, headers={"Prefer": "return=minimal"})


def tour_exists(tour_id: str) -> bool:
    return bool(api("GET", f"/rest/v1/tours?id=eq.{tour_id}&select=id").json())


def frame_name(index: int) -> str:
    return f"{index + 1:04d}.jpg"


def download_frames(tour: dict, dest: Path) -> int:
    dest.mkdir(parents=True, exist_ok=True)
    ok = 0
    for i in range(tour["frame_count"]):
        target = dest / frame_name(i)
        if target.exists() and target.stat().st_size > 0:
            ok += 1
            continue
        path = f"/storage/v1/object/captures/{tour['owner']}/{tour['id']}/{frame_name(i)}"
        try:
            target.write_bytes(api("GET", path).content)
            ok += 1
        except RuntimeError as error:
            log.warning("Photo %s manquante : %s", frame_name(i), error)
    return ok


def storage_list(bucket: str, prefix: str) -> list[dict]:
    items, offset = [], 0
    while True:
        page = api(
            "POST",
            f"/storage/v1/object/list/{bucket}",
            json={"prefix": prefix, "limit": 1000, "offset": offset, "sortBy": {"column": "name", "order": "asc"}},
        ).json()
        items += page
        if len(page) < 1000:
            return items
        offset += 1000


def storage_delete(bucket: str, paths: list[str]) -> None:
    for i in range(0, len(paths), 500):
        api("DELETE", f"/storage/v1/object/{bucket}", json={"prefixes": paths[i : i + 500]})


def delete_captures(tour: dict) -> None:
    prefix = f"{tour['owner']}/{tour['id']}"
    names = [f"{prefix}/{item['name']}" for item in storage_list("captures", prefix)]
    if names:
        storage_delete("captures", names)


def upload_scan(tour_id: str, file: Path) -> str:
    path = f"{tour_id}/scene.spz"
    with file.open("rb") as fh:
        api(
            "POST",
            f"/storage/v1/object/scans/{path}",
            data=fh,
            headers={"Content-Type": "application/octet-stream", "x-upsert": "true", "Cache-Control": "max-age=31536000"},
        )
    # Le paramètre de version évite qu'un ancien scan reste en cache après un nouveau calcul.
    return f"{SUPABASE_URL}/storage/v1/object/public/scans/{path}?v={int(time.time())}"


def cleanup_orphans() -> None:
    """Supprime les fichiers des visites effacées par les agences (stockage gratuit limité)."""
    ids = {row["id"] for row in api("GET", "/rest/v1/tours?select=id").json()}
    for item in storage_list("scans", ""):
        folder = item["name"]
        if item.get("id") is None and folder not in ids:
            files = [f"{folder}/{f['name']}" for f in storage_list("scans", folder)]
            if files:
                log.info("Nettoyage du scan d'une visite supprimée : %s", folder)
                storage_delete("scans", files)
    for owner in storage_list("captures", ""):
        for tour in storage_list("captures", owner["name"]):
            if tour.get("id") is None and tour["name"] not in ids:
                prefix = f"{owner['name']}/{tour['name']}"
                files = [f"{prefix}/{f['name']}" for f in storage_list("captures", prefix)]
                if files:
                    log.info("Nettoyage des photos d'une visite supprimée : %s", prefix)
                    storage_delete("captures", files)


# --- Calcul -----------------------------------------------------------------


def split_cmd(cmd: str) -> list[str]:
    """Découpe une commande configurée (chemins Windows compris)."""
    parts = shlex.split(cmd, posix=os.name != "nt")
    return [p.strip('"') for p in parts]


def run(cmd: str | list[str], step_log: Path, cwd: Path | None = None) -> None:
    args = split_cmd(cmd) if isinstance(cmd, str) else list(cmd)
    exe = shutil.which(args[0])
    if not exe:
        raise RuntimeError(f"Programme introuvable : {args[0]} (voir worker/README.md)")
    args[0] = exe
    log.info("$ %s", " ".join(args))
    with step_log.open("a", encoding="utf-8") as out:
        out.write(f"\n$ {' '.join(args)}\n")
        out.flush()
        proc = subprocess.run(args, cwd=cwd, stdout=out, stderr=subprocess.STDOUT)
    if proc.returncode != 0:
        tail = step_log.read_text(encoding="utf-8", errors="replace")[-1500:]
        raise RuntimeError(f"{Path(args[0]).name} a échoué (code {proc.returncode}).\n{tail}")


class Progress:
    """Étapes affichées à l'agence, avec une avance estimée pendant les longues étapes."""

    def __init__(self, tour_id: str):
        self.tour_id = tour_id
        self._stop = threading.Event()
        self._thread: threading.Thread | None = None

    def stage(self, label: str, start: float, end: float | None = None, minutes: float | None = None) -> None:
        self.stop()
        update(self.tour_id, stage=label, progress=round(start, 3))
        if end is None or not minutes:
            return
        self._stop = threading.Event()
        began = time.monotonic()
        stop = self._stop

        def tick():
            while not stop.wait(60):
                ratio = min(0.95, (time.monotonic() - began) / (minutes * 60))
                try:
                    update(self.tour_id, progress=round(start + (end - start) * ratio, 3))
                except Exception:  # l'avancement n'est qu'indicatif
                    pass

        self._thread = threading.Thread(target=tick, daemon=True)
        self._thread.start()

    def stop(self) -> None:
        self._stop.set()


def count_images(model: Path) -> int:
    images = model / "images.txt"
    lines = [l for l in images.read_text(encoding="utf-8").splitlines() if l and not l.startswith("#")]
    return len(lines) // 2


SfmResult = tuple[Path, Path, int]  # modèle COLMAP texte, dossier des photos, photos placées
UNREGISTERED = (
    "Les photos n'ont pas pu être reliées entre elles (vidéo trop rapide, floue ou trop sombre). "
    "Refilmez en marchant plus lentement, lumières allumées."
)


def sfm_colmap_cli(frames: Path, work: Path, step_log: Path, progress: "Progress") -> SfmResult:
    """Positions des photos avec le programme COLMAP installé sur le PC."""
    progress.stage("Analyse des photos", 0.06, 0.14, minutes=4)
    db = work / "colmap.db"
    db.unlink(missing_ok=True)
    run(
        [
            *split_cmd(COLMAP), "feature_extractor",
            "--database_path", str(db),
            "--image_path", str(frames),
            "--ImageReader.single_camera", "1",
            "--ImageReader.camera_model", "OPENCV",
        ],
        step_log,
    )
    progress.stage("Mise en correspondance", 0.14, 0.22, minutes=5)
    run(
        [*split_cmd(COLMAP), "sequential_matcher", "--database_path", str(db), "--SequentialMatching.overlap", "15"],
        step_log,
    )

    progress.stage("Reconstruction de l'espace", 0.22, 0.35, minutes=10)
    sparse = work / "sparse"
    if sparse.exists():
        shutil.rmtree(sparse)
    sparse.mkdir(parents=True)
    run([*split_cmd(MAPPER), "--database_path", str(db), "--image_path", str(frames), "--output_path", str(sparse)], step_log)

    # Plusieurs morceaux possibles : on garde le plus grand.
    best, best_count = None, 0
    for part in sorted(p for p in sparse.iterdir() if p.is_dir()):
        txt = work / "txt" / part.name
        txt.mkdir(parents=True, exist_ok=True)
        run([*split_cmd(COLMAP), "model_converter", "--input_path", str(part), "--output_path", str(txt), "--output_type", "TXT"], step_log)
        n = count_images(txt)
        if n > best_count:
            best, best_count = txt, n
    if not best:
        raise TourFailure(UNREGISTERED)
    return best, frames, best_count


def train_brush(dataset: Path, work: Path, step_log: Path) -> Path:
    """Entraînement du scan avec Brush (dossier COLMAP : images/ et sparse/0/)."""
    exports = work / "exports"
    if exports.exists():
        shutil.rmtree(exports)
    run(
        [
            *split_cmd(BRUSH), str(dataset),
            "--total-train-iters", str(TRAIN_STEPS),
            "--max-splats", str(MAX_SPLATS),
            "--sh-degree", str(SH_DEGREE),
            "--max-resolution", "1600",
            "--eval-every", str(TRAIN_STEPS + 1),
            "--export-every", str(TRAIN_STEPS),
            "--export-path", str(exports),
            "--export-name", "scene.ply",
        ],
        step_log,
    )
    ply = exports / "scene.ply"
    if not ply.exists():
        plys = sorted(exports.rglob("*.ply"), key=lambda p: p.stat().st_mtime)
        if not plys:
            raise RuntimeError("Brush n'a produit aucun fichier.")
        ply = plys[-1]
    return ply


def process(tour: dict, sfm=sfm_colmap_cli, train=train_brush) -> None:
    """Calcule une visite. `sfm` et `train` changent selon la machine (PC ou Modal)."""
    tour_id = tour["id"]
    work = WORK_DIR / tour_id
    frames = work / "frames"
    dataset = work / "dataset"
    step_log = work / "calcul.log"
    work.mkdir(parents=True, exist_ok=True)
    progress = Progress(tour_id)

    try:
        progress.stage("Réception des photos", 0.02)
        got = download_frames(tour, frames)
        if got < max(20, tour["frame_count"] * 0.8):
            raise TourFailure("Une partie des photos n'a pas été reçue. Renvoyez la vidéo.")

        try:
            model_txt, images, placed = sfm(frames, work, step_log, progress)
        except TourFailure:
            raise
        except Exception as error:
            log.error("Reconstruction impossible : %s", error)
            raise TourFailure(UNREGISTERED) from error
        if placed < got * MIN_REGISTERED:
            raise TourFailure(UNREGISTERED)
        log.info("%d photos sur %d positionnées", placed, got)

        # Jeu de données au format COLMAP, redressé (sol, verticale, mètres).
        if dataset.exists():
            shutil.rmtree(dataset)
        shutil.copytree(model_txt, dataset / "sparse" / "0")
        shutil.copytree(images, dataset / "images")
        align = align_model(dataset / "sparse" / "0")
        log.info("Redressement : échelle %.3f, zone %s", align.scale, align.view["bounds"])

        progress.stage("Création de la visite 3D", 0.35, 0.92, minutes=TRAIN_MINUTES)
        ply = train(dataset, work, step_log)

        progress.stage("Compression", 0.93)
        spz = compress(ply, align.crop, work, step_log)

        progress.stage("Publication", 0.97)
        url = upload_scan(tour_id, spz)
        if not tour_exists(tour_id):  # supprimée par l'agence pendant le calcul
            storage_delete("scans", [f"{tour_id}/scene.spz"])
            return
        update(
            tour_id,
            status="ready",
            progress=1,
            stage=None,
            scan_url=url,
            view=align.view,
            ready_at=time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        )
        log.info("Visite prête : %s", tour.get("title"))
        try:
            delete_captures(tour)
        except Exception as error:  # rattrapé par le nettoyage suivant
            log.warning("Photos non supprimées : %s", error)
    finally:
        progress.stop()
        if not KEEP_WORK:
            # On garde le journal et le modèle redressé (légers) pour comprendre un problème.
            for heavy in ("exports", "frames", "undistorted", "best", "sparse", "txt", "scene-light.ply", "colmap.db"):
                target = work / heavy
                if target.is_dir():
                    shutil.rmtree(target, ignore_errors=True)
                else:
                    target.unlink(missing_ok=True)
            shutil.rmtree(dataset / "images", ignore_errors=True)


def compress(ply: Path, crop: list[float], work: Path, step_log: Path) -> Path:
    """Nettoyage (valeurs invalides, hors du lieu) et compression .spz, sous la limite de taille."""
    spz = work / "scene.spz"
    # splat-transform applique ses filtres dans son propre repère (X et Y inversés
    # par rapport au fichier .ply) : la boîte est convertie en conséquence.
    min_x, min_y, min_z, max_x, max_y, max_z = crop
    box = ",".join(str(v) for v in (-max_x, -max_y, min_z, -min_x, -min_y, max_z))
    base = [*split_cmd(SPLAT_TRANSFORM), "-w"]
    run([*base, str(ply), "-N", "-B", box, str(spz), "--spz-version", "3"], step_log)
    size_mb = spz.stat().st_size / 1e6
    if size_mb > MAX_UPLOAD_MB:
        # Trop lourd pour le stockage gratuit : on simplifie le scan proportionnellement.
        keep = max(10, int(100 * MAX_UPLOAD_MB / size_mb * 0.92))
        log.info("Scan de %.0f Mo : simplification à %d %%", size_mb, keep)
        light = work / "scene-light.ply"
        run([*base, str(ply), "-N", "-B", box, str(light), "--decimate-adaptive", f"{keep}%"], step_log)
        run([*base, str(light), str(spz), "--spz-version", "3"], step_log)
    log.info("Scan compressé : %.1f Mo", spz.stat().st_size / 1e6)
    return spz


# --- Boucle -----------------------------------------------------------------


def handle(tour: dict, **steps) -> None:
    log.info("Visite « %s » (%s), %s photos", tour.get("title"), tour["id"], tour["frame_count"])
    try:
        process(tour, **steps)
    except TourFailure as failure:
        log.error("Échec : %s", failure)
        update(tour["id"], status="failed", stage=None, error=str(failure))
    except Exception as error:
        log.error("Erreur pendant le calcul : %s", error)
        traceback.print_exc()
        update(
            tour["id"],
            status="failed",
            stage=None,
            error="Le calcul a rencontré un problème technique. L'équipe IMERSA est prévenue ; vous pouvez renvoyer la vidéo.",
        )
        (WORK_DIR / tour["id"]).mkdir(parents=True, exist_ok=True)
        (WORK_DIR / tour["id"] / "erreur.txt").write_text(traceback.format_exc(), encoding="utf-8")


def main() -> None:
    parser = argparse.ArgumentParser(description="Calcul des visites Immersa")
    parser.add_argument("--once", action="store_true", help="traite au plus une visite puis s'arrête")
    parser.add_argument("--cleanup", action="store_true", help="supprime seulement les fichiers des visites effacées")
    args = parser.parse_args()
    logging.basicConfig(level=logging.INFO, format="%(asctime)s  %(message)s", datefmt="%d/%m %H:%M:%S")
    WORK_DIR.mkdir(parents=True, exist_ok=True)

    if args.cleanup:
        cleanup_orphans()
        return

    log.info("Programme de calcul Immersa démarré (%s). En attente de visites…", WORKER_NAME)
    last_cleanup = 0.0
    while True:
        if time.time() - last_cleanup > 6 * 3600:
            try:
                cleanup_orphans()
            except Exception as error:
                log.warning("Nettoyage impossible : %s", error)
            last_cleanup = time.time()
        try:
            tour = claim()
        except Exception as error:
            log.warning("Supabase injoignable : %s", error)
            tour = None
        if tour:
            handle(tour)
            if args.once:
                return
            continue
        if args.once:
            log.info("Aucune visite en attente.")
            return
        time.sleep(POLL_SECONDS)


if __name__ == "__main__":
    main()
