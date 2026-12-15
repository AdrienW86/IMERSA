# Programme de calcul des visites

Transforme les vidéos envoyées par les agences en visites 3D, sur un PC équipé d'une carte
graphique (RTX 3060 ou mieux). Installation et réglages : [docs/CREATION-VISITES.md](../docs/CREATION-VISITES.md).

```
pip install -r requirements.txt
copy config.example.env .env     # puis le remplir
python immersa_worker.py --once  # traite une visite puis s'arrête (essai)
start-windows.bat                # fonctionnement continu
python -m unittest test_align    # test du redressement de scène
```
