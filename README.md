# IMERSA

**L’immobilier prend une nouvelle dimension.**

IMERSA est une future plateforme SaaS de reconstruction 3D destinée aux agences immobilières, réseaux, promoteurs et
professionnels du prestige : elle transformera les captures de logements en environnements tridimensionnels navigables et
partageables.

Ce dépôt contient la **première étape** du projet : la page d’accueil immersive, une visite virtuelle pilotée par le
scroll, où le visiteur a le sentiment de parcourir lui-même les lieux :

> Villa → Salon → Loft → Château → IMERSA

Chaque pièce est une **photographie panoramique à 360°** d’un lieu réel. Le scroll guide le regard dans la pièce puis
fait **avancer** le visiteur vers la suivante (déplacement reprojeté sur le volume de la pièce et fondu), comme dans
les outils de visite professionnels. À tout moment, on peut faire glisser l’image pour regarder autour de soi.

---

## Démarrage

Prérequis : **Node.js ≥ 20.9** (développé avec Node 22) et npm.

```bash
npm install
npm run dev          # http://localhost:3000
```

| Commande                  | Rôle                                                                  |
| ------------------------- | --------------------------------------------------------------------- |
| `npm run dev`             | Serveur de développement (Turbopack)                                  |
| `npm run build`           | Build de production (inclut la vérification TypeScript)               |
| `npm run start`           | Sert le build de production                                           |
| `npm run lint`            | ESLint (configuration Next.js + règles React Hooks)                   |
| `npm run typecheck`       | TypeScript strict, sans émission                                      |
| `npm run check`           | Typecheck + lint + build                                              |
| `npm run assets:panoramas` | Télécharge et prépare les panoramas (`public/tour`, voir [ASSETS.md](./ASSETS.md)) |

### Variables d’environnement

Copier `.env.example` vers `.env.local` :

| Variable                   | Usage                                                                                                         |
| -------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`     | URL publique (métadonnées Open Graph).                                                                        |
| `DEMO_REQUEST_WEBHOOK_URL` | Webhook (POST JSON) qui reçoit les demandes de démonstration : CRM, Make, Zapier, Slack… Sans cette variable, le formulaire l’indique clairement à l’utilisateur (réponse 503) au lieu de perdre la demande. |

## Stack

| Domaine          | Choix                                                                 |
| ---------------- | --------------------------------------------------------------------- |
| Framework        | Next.js 16.4 (App Router, Turbopack), React 19.3                      |
| Langage          | TypeScript 5 en mode `strict`                                         |
| Styles           | Tailwind CSS 4                                                        |
| Visite           | Moteur WebGL 2 dédié (un shader plein écran, sans dépendance 3D)      |
| Animation        | GSAP 3.15 (ScrollTrigger, SplitText, `@gsap/react`)                   |
| État             | Zustand (store unique de l’expérience, hors cycle de rendu React)     |
| Qualité          | ESLint 9 (`eslint-config-next`), build Vercel                         |
| Pipeline d’assets| Sharp (script Node : redimensionnement, WebP, vues à plat)            |

## Structure

```
app/                      Routes App Router (accueil, /plateforme, /demo, /credits, API)
components/
  experience/             Visite : racine (scroll, détection), surface de rendu, texte narratif,
                          rail, chargement, parcours alternatif
  sections/ ui/ forms/    Sections commerciales, en-tête, pied de page, formulaire
lib/tour/                 Moteur : layout (parcours), engine (boucle, regard libre),
                          renderer (WebGL 2), textures (chargement progressif)
content/tour.ts           Les pièces du parcours : panorama, regard, sortie, texte
content/panoramas.json    Source et licence de chaque panorama
animations/               Timeline typographique GSAP synchronisée sur la visite
public/tour               Panoramas générés (6k, 4k, aperçu, vue à plat)
scripts/                  Préparation des panoramas
```

Le fonctionnement du moteur est décrit dans [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md). L’origine et la licence
de chaque image sont listées dans [ASSETS.md](./ASSETS.md) et sur la page `/credits` du site.

## Pourquoi des panoramas photographiques

La version précédente modélisait chaque pièce par code (boîtes, textures générées) : quel que soit le réglage, le
rendu restait celui d’un jeu vidéo. Les vrais outils de visite partent de **prises de vue réelles**. La visite affiche
donc des photographies à 360° ; le moteur ne fait que les projeter et animer le déplacement de l’une à l’autre. Le
rendu est photographique par nature, et le calcul est très léger (un seul triangle plein écran), donc fluide sur
mobile comme sur ordinateur.

## Accessibilité et appareils

- `prefers-reduced-motion` : la caméra ne se déplace plus en continu ; elle passe de point de vue en point de vue par
  fondus courts, et les animations d’ambiance sont figées.
- Navigation clavier : lien d’évitement, menu, rail de chapitres (boutons), « Passer l’introduction », formulaires.
- Les informations commerciales (Technologie, Fonctionnement, Contact, /plateforme, /demo) restent accessibles sans
  parcourir l’animation (menu et lien « Passer l’introduction »).
- Sans WebGL 2, en cas de perte de contexte, d’erreur de chargement ou de chargement trop long : **parcours
  alternatif** (mêmes chapitres, vue à plat de chaque pièce).
- Mobile : panoramas 4096 px, champ de vision élargi en portrait, parcours de scroll raccourci ; un geste vertical
  fait défiler la page, un geste horizontal fait tourner le regard.

## Outils de diagnostic

Paramètres d’URL (développement et recette) :

| Paramètre                  | Effet                                                                |
| -------------------------- | -------------------------------------------------------------------- |
| `?tour-debug`              | Affiche la pièce, le cap et l’inclinaison du regard (réglage des angles de `content/tour.ts`) |
| `?p=0.66`                  | Ouvre directement le parcours à une progression (0 → 1)              |

## Validation

Vérifié dans l’environnement de développement (Chromium headless, rendu logiciel SwiftShader), avec des pièces de
test synthétiques à la place des photographies :

- `npm run typecheck`, `npm run lint`, `npm run build` sans erreur ;
- chargement progressif (aperçu puis haute définition en fondu), libération des pièces éloignées ;
- regard guidé, repère de passage au sol, déplacement vers la pièce suivante, scroll dans les deux sens ;
- mise en page desktop et mobile portrait.

**À valider sur matériel réel** : fluidité sur GPU intégré et mobile, ressenti du geste tactile (iOS Safari, Android
Chrome), temps de chargement sur réseau mobile.

## Déploiement (Vercel)

Le projet est compatible Vercel sans configuration particulière (framework Next.js détecté automatiquement) :
importer le dépôt, définir les variables d’environnement, déployer. Les panoramas de `public/` sont servis avec un
cache CDN d’une semaine (voir `next.config.ts`). Aucun déploiement en production n’a été effectué.

## Feuille de route (non développée à ce stade)

Le découpage prévoit l’ajout ultérieur, sans refonte de l’expérience : authentification Supabase, tableau de bord
agences, reconstruction 3D, éditeur de visites, gestion des biens, abonnements.
