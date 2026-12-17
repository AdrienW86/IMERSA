# Calcul des visites

Transforme les vidéos envoyées par les agences en visites 3D. Installation : [docs/CREATION-VISITES.md](../docs/CREATION-VISITES.md).

| Fichier | Rôle |
| --- | --- |
| `modal_app.py` | calcul sur Modal (recommandé) : déployé par `.github/workflows/modal-deploy.yml` |
| `immersa_worker.py` | file d'attente, étapes du calcul, publication ; programme du PC Windows |
| `sfm_pycolmap.py` | positions des photos avec pycolmap (Modal) |
| `align.py` | redressement de la scène (sol, verticale, mètres) |
| `train_gsplat.py` | entraînement du scan avec gsplat (Modal) |

```
python -m unittest test_align   # test du redressement
```
