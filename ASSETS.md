# Ressources et licences

Les attributions sont aussi affichées sur la page `/credits` du site (source : `content/panoramas.json`).

## Panoramas 360° (`public/tour`)

Photographies panoramiques de lieux réels publiées par [Poly Haven](https://polyhaven.com) sous licence **CC0 1.0**
(domaine public, usage commercial libre, attribution non requise mais affichée). La liste exacte, avec l'auteur et la
page de chaque image, est dans `content/panoramas.json` (mise à jour automatiquement par le script).

Fichiers générés par `npm run assets:panoramas` (`scripts/fetch-panoramas.mjs`, Sharp) à partir de la version
« Tonemapped JPG » pleine résolution :

| Fichier | Taille | Usage |
| --- | --- | --- |
| `<id>-6k.webp` | 6144 × 3072 | Ordinateurs |
| `<id>-4k.webp` | 4096 × 2048 | Mobiles, tablettes, GPU limités |
| `<id>-preview.webp` | 1024 × 512 | Affichage immédiat |
| `<id>-poster.webp` | 1920 × 1080 | Vue à plat (parcours sans WebGL) |
| `public/images/og.jpg` | 1200 × 630 | Partage (Open Graph) |

## Créations originales

Moteur de visite, shaders, transitions, logotype et identité IMERSA.

## Polices

Instrument Serif et Inter Tight (Google Fonts, SIL Open Font License), auto-hébergées par `next/font`.
