# Création de visites par les agences

Une agence crée sa visite avec Immersa seul, sans application à installer :

1. Elle se connecte à **/espace** et ouvre **Nouvelle visite** sur son téléphone. Le navigateur ouvre
   l'appareil photo ; elle filme le bien en marchant (1 à 6 minutes).
2. Le navigateur découpe la vidéo en photos nettes (environ 2 par seconde, 1600 px) et n'envoie que ces
   photos (`lib/capture/extract-frames.ts`). La visite passe « en attente de calcul ».
3. Le **calcul** prend la visite, reconstruit le lieu en 3D (Gaussian splatting) et publie le scan.
   Deux façons de le faire tourner, au choix ou ensemble :
   - **Modal** (recommandé) : cartes graphiques louées à la seconde, aucun PC à laisser allumé ;
   - **un PC Windows** avec carte Nvidia (RTX 3060 ou mieux).
4. La visite est « prête » dans l'espace agence : lien de partage `/v/<id>` et code d'intégration
   (iframe) pour le site de l'agence.

| Brique | Rôle | Licence / offre |
| --- | --- | --- |
| Supabase | comptes, base, stockage des photos et des scans | offre gratuite |
| Modal | calcul à la demande (processeurs + carte graphique L4) | 30 $ de crédit offerts par mois |
| COLMAP / pycolmap | position de chaque photo | BSD |
| gsplat (Modal) / Brush (PC) | entraînement du scan Gaussian splatting | Apache-2.0 |
| splat-transform (PlayCanvas) | nettoyage et compression `.spz` | MIT |
| Spark | affichage dans le navigateur | MIT |

Le code d'origine du Gaussian splatting (Inria) n'est **pas** utilisé : sa licence interdit l'usage commercial.

---

## Installation pas à pas

### Étape 1 — Supabase (10 minutes)

1. Sur supabase.com, créer une organisation et un projet **Immersa**, région **Europe (Paris ou Francfort)**.
   Noter le mot de passe de la base dans un gestionnaire de mots de passe (il ne sert pas au site).
2. Menu **SQL Editor** > **New query** : coller tout le contenu de
   `supabase/migrations/20261215000000_visites_agences.sql`, puis **Run**. Le message doit être « Success ».
3. Menu **Authentication** > **Sign In / Providers** > **Email** : pour les essais, décocher
   **Confirm email** (l'envoi d'e-mails intégré est limité à quelques messages par heure). En production,
   brancher un SMTP (Resend : 3 000 e-mails par mois gratuits) dans **Authentication** > **Emails** > **SMTP**,
   puis recocher la confirmation.
4. Menu **Authentication** > **URL Configuration** : **Site URL** = l'adresse du site
   (par exemple `https://immersa.vercel.app`).
5. Menu **Project Settings** > **API Keys** : garder sous la main
   - l'**URL du projet** (`https://xxxx.supabase.co`, aussi dans **Project Settings** > **Data API**) ;
   - la clé **publishable** (ou `anon`) : elle va sur le site, elle peut être publique ;
   - la clé **secret** (ou `service_role`) : elle va **uniquement** dans Modal ou dans `worker/.env`.
     Ne jamais la coller dans le site, dans une discussion ou dans un fichier du dépôt.

### Étape 2 — Site (Vercel, 5 minutes)

Vercel > projet **immersa** > **Settings** > **Environment Variables**, pour Production et Preview :

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<clé publishable ou anon>
```

Puis **Deployments** > dernier déploiement > **Redeploy** pour qu'elles soient prises en compte.

### Étape 3 — Calcul sur Modal (10 minutes, sans rien installer)

1. Créer un compte sur modal.com (offre **Starter**, 30 $ de crédit par mois).
2. **Secrets** > **Create new secret** > **Custom**, nommé exactement `immersa-supabase`, avec deux valeurs :
   - `SUPABASE_URL` = l'URL du projet Supabase ;
   - `SUPABASE_SERVICE_ROLE_KEY` = la clé **secret** de Supabase.
3. **Settings** > **API Tokens** > **New Token** : Modal affiche un `Token ID` et un `Token Secret`.
4. Sur GitHub, dépôt **IMERSA** > **Settings** > **Secrets and variables** > **Actions** >
   **New repository secret** : créer `MODAL_TOKEN_ID` et `MODAL_TOKEN_SECRET` avec ces deux valeurs.
5. Le déploiement se fait tout seul à chaque modification du dossier `worker/` sur `master`
   (`.github/workflows/modal-deploy.yml`). Pour le lancer à la main : onglet **Actions** >
   **Calcul des visites (Modal)** > **Run workflow**.

La première fois, Modal prépare la machine à carte graphique (compilation de gsplat) : comptez
15 à 20 minutes, une seule fois.

Ensuite, toutes les 5 minutes, Modal regarde s'il y a des visites en attente et les calcule, plusieurs à la
fois si besoin. Suivi des calculs et des dépenses : modal.com > **Apps** > `immersa-visites`.

*Variante en ligne de commande*, depuis un ordinateur avec Python :

```
pip install modal
modal setup
modal deploy worker/modal_app.py
modal run worker/modal_app.py    # lance tout de suite le calcul des visites en attente
```

**Coût estimé par visite** (à confirmer au premier vrai calcul) : 20 à 40 minutes de carte L4
(environ 0,80 $/h) et 15 minutes de processeurs, soit 0,40 à 0,80 $. Dix visites par mois restent
sous le crédit gratuit de 30 $.

### Étape 4 — Valider le compte agence

Créer son compte sur **/espace** (« Créer un compte agence »), puis dans Supabase :
**Table Editor** > `members` > cocher `approved` sur la ligne, **Save**. Même chose pour chaque agence
qui s'inscrit : sans validation, elle ne peut pas lancer de calcul.

### Étape 5 — Premier essai

Sur le téléphone : **/espace** > **Nouvelle visite** > filmer, puis **Envoyer**, et garder la page
ouverte jusqu'au message « Vidéo envoyée ». La visite apparaît dans l'espace, avec l'avancement du calcul.

---

## Bien filmer (c'est ce qui fait le réalisme)

- Lumière : toutes les lampes allumées, volets ouverts, pas de contre-jour direct face à une fenêtre.
- Téléphone tenu droit à hauteur de poitrine, mode vidéo normal (pas grand-angle 0,5×, pas de mode portrait).
- Marcher lentement, sans geste brusque ; pivoter doucement.
- Dans chaque pièce, faire le tour en filmant vers le centre, puis passer à la suivante par la porte en continuant
  de filmer : les pièces doivent être reliées par la vidéo.
- Personne dans le champ, rien qui bouge (rideaux, animaux, écrans allumés).
- 1 à 3 minutes pour un appartement, jusqu'à 6 minutes pour une maison.

Ce qui reste difficile pour cette technique : miroirs et grandes vitres, surfaces très brillantes, murs blancs
unis sans aucun détail, et les endroits jamais filmés (ils apparaissent flous).

---

## Calcul sur un PC Windows (variante)

À installer une fois :

1. **Pilote Nvidia** à jour.
2. **Python 3.10+** (python.org, cocher « Add to PATH »), puis dans le dossier `worker` :
   `pip install -r requirements.txt`.
3. **Node.js 22+** (nodejs.org) : utilisé pour la compression (`npx @playcanvas/splat-transform`).
4. **COLMAP** : page *Releases* de github.com/colmap/colmap, archive Windows **CUDA**, à décompresser
   (par exemple dans `C:\Outils\colmap`).
5. **Brush** : page *Releases* de github.com/ArthurBrussee/brush, archive Windows (`x86_64-pc-windows-msvc`),
   à décompresser (par exemple dans `C:\Outils\brush`).
6. Copier `worker/config.example.env` en `worker/.env` et le remplir.

Essai : `python immersa_worker.py --once`. Fonctionnement continu : `start-windows.bat` (raccourci dans
`shell:startup` pour un démarrage avec Windows). Le PC et Modal peuvent fonctionner ensemble : chaque
visite n'est prise que par l'un des deux.

---

## Fonctionnement du calcul

1. Téléchargement des photos.
2. Positions des photos : COLMAP (PC) ou pycolmap avec la reconstruction globale (Modal). On garde le plus
   grand morceau ; au moins la moitié des photos doit être placée, sinon la visite échoue avec un conseil
   pour refilmer.
3. Redressement (`worker/align.py`) : verticale, sol à 0, mètres (téléphone supposé à 1,45 m du sol),
   départ sous la première photo, regard initial vers l'avant, zone praticable.
   Test : `python -m unittest test_align`.
4. Entraînement du scan : gsplat (`worker/train_gsplat.py`, Modal) ou Brush (PC). 30 000 étapes,
   1,5 million de points au plus, harmoniques sphériques de degré 1.
5. splat-transform : suppression des valeurs invalides et de ce qui est loin du lieu, compression `.spz`
   (simplification automatique au-delà de 48 Mo, limite de l'offre gratuite Supabase).
6. Publication dans `scans/<id>/scene.spz`, visite « prête », suppression des photos.

Une visite interrompue (machine arrêtée en plein calcul) est reprise automatiquement au bout de 4 heures.
Les fichiers des visites supprimées par les agences sont effacés toutes les 6 heures.

## Limites des offres gratuites

- **Stockage Supabase : 1 Go**, soit environ 40 à 80 visites (10 à 25 Mo chacune).
- **Bande passante Supabase : 5 Go par mois**, soit environ 200 à 400 ouvertures de visites. Au-delà,
  déplacer les scans vers Cloudflare R2 (10 Go gratuits, bande passante gratuite) : seule la fonction
  `upload_scan` du programme de calcul change.
- Un projet Supabase gratuit se met en pause après une semaine sans activité.
- **Modal** : 30 $ de crédit par mois, non reportable ; l'offre peut évoluer.
- **Vercel Hobby** est réservé à un usage non commercial : passer en Pro quand le service est vendu.
