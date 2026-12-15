# Création de visites par les agences

Une agence crée sa visite avec Immersa seul, sans application à installer :

1. Elle se connecte à **/espace** et ouvre **Nouvelle visite** sur son téléphone. Le navigateur ouvre
   l'appareil photo ; elle filme le bien en marchant (1 à 6 minutes).
2. Le navigateur découpe la vidéo en photos nettes (environ 2 par seconde, 1600 px) et envoie seulement
   ces photos (`lib/capture/extract-frames.ts`). La visite passe « en attente de calcul ».
3. Le **programme de calcul** (`worker/`), sur un PC avec carte graphique, prend la visite, la calcule
   (30 à 60 minutes avec une RTX 3060) et publie le scan 3D.
4. La visite est « prête » dans l'espace agence : lien de partage `/v/<id>` et code d'intégration
   (iframe) pour le site de l'agence.

Tout repose sur des offres gratuites et des outils libres utilisables commercialement.

| Brique | Rôle | Licence / offre |
| --- | --- | --- |
| Supabase | comptes, base, stockage des photos et des scans | offre gratuite |
| COLMAP | position de chaque photo | BSD |
| Brush | entraînement du scan Gaussian splatting | Apache-2.0 |
| splat-transform (PlayCanvas) | nettoyage et compression `.spz` | MIT |
| Spark | affichage dans le navigateur | MIT |

Le code d'origine du Gaussian splatting (Inria) n'est **pas** utilisé : sa licence interdit l'usage commercial.

## 1. Projet Supabase

1. Créer un projet « Immersa » (région Europe).
2. **SQL Editor** : exécuter `supabase/migrations/20261215000000_visites_agences.sql`. Il crée les tables
   `members` et `tours`, les règles d'accès et les espaces de stockage `captures` (privé) et `scans` (public).
3. **Authentication > Sign In / Providers > Email** : l'envoi d'e-mails intégré à Supabase est limité à
   quelques messages par heure. Pour les essais, désactiver « Confirm email ». Pour la production,
   brancher un SMTP (Resend : 3 000 e-mails par mois gratuits) dans **Authentication > Emails > SMTP**.
4. **Authentication > URL Configuration** : Site URL = l'adresse du site (et `http://localhost:3000` pour
   le développement).

### Valider une agence

Une agence qui crée un compte ne peut pas encore créer de visite : le calcul tourne sur une seule machine.
Pour l'activer : **Table Editor > members**, cocher `approved` sur sa ligne.

## 2. Site (Vercel)

Variables d'environnement (Project Settings > API dans Supabase) :

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<clé publique : anon ou sb_publishable_…>
```

La clé secrète (service_role) ne va **jamais** sur le site : seulement dans `worker/.env`.

## 3. Programme de calcul (PC Windows avec carte Nvidia)

À installer une fois :

1. **Pilote Nvidia** à jour.
2. **Python 3.10+** (python.org, cocher « Add to PATH »), puis dans le dossier `worker` :
   `pip install -r requirements.txt`.
3. **Node.js 20+** (nodejs.org) : utilisé pour la compression (`npx @playcanvas/splat-transform`).
4. **COLMAP** : page *Releases* de github.com/colmap/colmap, archive Windows **CUDA**, à décompresser
   (par exemple dans `C:\Outils\colmap`).
5. **Brush** : page *Releases* de github.com/ArthurBrussee/brush, archive Windows (`x86_64-pc-windows-msvc`),
   à décompresser (par exemple dans `C:\Outils\brush`).
6. Copier `worker/config.example.env` en `worker/.env` et le remplir (adresse Supabase, clé secrète,
   chemins de COLMAP et de Brush).

Essai : `python immersa_worker.py --once` traite la plus ancienne visite en attente puis s'arrête.
Fonctionnement normal : `start-windows.bat` (le relance en cas d'arrêt). Pour qu'il démarre avec Windows,
placer un raccourci vers ce fichier dans le dossier ouvert par `Win + R` puis `shell:startup`.

Le PC doit être allumé pour que les visites soient calculées ; une visite envoyée pendant qu'il est éteint
attend simplement dans la file. Une visite interrompue (PC éteint en plein calcul) est reprise
automatiquement au bout de 4 heures.

### Étapes du calcul (`worker/immersa_worker.py`)

1. Téléchargement des photos.
2. COLMAP : extraction des points caractéristiques, mise en correspondance séquentielle (vidéo),
   reconstruction. On garde le plus grand morceau ; au moins la moitié des photos doit être placée,
   sinon la visite échoue avec un conseil pour refilmer.
3. Redressement (`worker/align.py`) : verticale, sol à 0, mètres (téléphone supposé à 1,45 m du sol),
   départ sous la première photo, regard initial vers l'avant. Calcule aussi la zone praticable.
   Test : `python -m unittest test_align`.
4. Brush : 30 000 étapes, 1,5 million de points au plus, harmoniques sphériques de degré 1.
5. splat-transform : suppression des valeurs invalides et de ce qui est loin du lieu, compression `.spz`
   (simplification automatique si le fichier dépasse 48 Mo, limite de l'offre gratuite).
6. Publication dans `scans/<id>/scene.spz`, visite « prête », suppression des photos.

Les fichiers des visites supprimées par les agences sont effacés toutes les 6 heures
(`python immersa_worker.py --cleanup` pour le faire tout de suite).

Journal de chaque calcul : `worker/work/<id>/calcul.log` (et `erreur.txt` en cas de problème technique).

## Limites de la version gratuite

- **Stockage Supabase : 1 Go**, soit environ 40 à 80 visites (10 à 25 Mo chacune). Les photos sont
  supprimées après calcul.
- **Bande passante Supabase : 5 Go par mois**, soit environ 200 à 400 ouvertures de visites. Au-delà,
  déplacer les scans vers Cloudflare R2 (10 Go gratuits, bande passante gratuite) : seule la fonction
  `upload_scan` du programme de calcul change.
- Un projet Supabase gratuit se met en pause après une semaine sans activité.
- **Vercel Hobby** est réservé à un usage non commercial : passer en Pro quand le service est vendu.
- Une visite à la fois sur le PC, soit une vingtaine par jour au maximum.
