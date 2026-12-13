# Architecture de la visite immersive

La page d'accueil est une visite virtuelle pilotée par le scroll. Chaque pièce est une photographie panoramique
à 360° (équirectangulaire) ; le moteur oriente le regard dans la pièce, puis fait avancer le visiteur vers la suivante.

## Vue d'ensemble

```
scroll (GSAP ScrollTrigger) ──► experienceStore.target (0 → 1)
                                       │
                         TourEngine (lib/tour/engine.ts), à chaque image :
                           progression lissée (vitesse plafonnée)
                           frameAt(progress) → pose de la caméra (lib/tour/layout.ts)
                           regard libre (glisser), inertie, retour au regard guidé
                           pièces voisines en haute définition (lib/tour/textures.ts)
                           rendu (lib/tour/renderer.ts)
                                       │
                         experienceStore.progress / stopIndex
                                       │
                 texte narratif (GSAP), rail de navigation, repère de passage
```

Une seule source de vérité : la progression effective, calculée par le moteur. Le texte ne peut pas se
désynchroniser de l'image.

## Parcours (`content/tour.ts`, `lib/tour/layout.ts`)

- Chaque étape a un **poids** (sa part de la longueur de scroll). Elle se compose d'un **arrêt**, pendant lequel le
  regard suit une suite de caps (`path`, spline de Catmull-Rom), puis d'un **déplacement** vers l'étape suivante
  (`TRANSITION_SHARE` de sa longueur).
- Le dernier cap de l'arrêt fait face à la sortie (`exit.yaw`) ; le premier cap de la pièce suivante est la direction
  de marche à l'arrivée. Le regard ne tourne jamais pendant le déplacement : seule la position avance.
- Angles en degrés : cap 0 = centre de l'image équirectangulaire, positif vers la droite ; inclinaison positive vers le
  haut. Ils se règlent avec `?tour-debug`, qui affiche le cap et l'inclinaison courants.

## Rendu (`lib/tour/renderer.ts`)

Un seul triangle plein écran ; pour chaque pixel, le shader calcule le rayon de vue et lit le panorama.

- **Au repos**, l'objectif est au point de prise de vue : l'image est exactement la photographie.
- **Pendant un déplacement**, l'objectif s'éloigne du point de prise de vue. Chaque rayon est intersecté avec le volume
  approximatif de la pièce (`room` : sol, plafond, murs cylindriques), puis relu depuis le point de prise de vue. Le sol
  défile sous la caméra et les murs se rapprochent comme en marchant ; la pièce d'arrivée est traitée de la même façon
  (l'objectif part en arrière de son point de prise de vue et le rejoint), et les deux images se fondent.
- Filtrage trilinéaire et anisotrope, couture du panorama corrigée (`textureGrad`), léger vignettage.
- Aucun rendu n'est fait quand l'image ne change pas (batterie).

## Chargement (`lib/tour/textures.ts`)

- Aperçu 1024 px de chaque pièce : chargé au démarrage, affichable immédiatement.
- Haute définition (6144 px sur ordinateur, 4096 px sur mobile ou GPU limité) pour la pièce affichée et ses voisines,
  décodée hors du fil principal (`createImageBitmap`) puis téléversée au GPU **par bandes de 256 lignes, une par
  image** : pas de saccade. Elle remplace l'aperçu en fondu. Les pièces éloignées sont libérées.
- Verrou : le déplacement n'entre pas dans une pièce dont l'aperçu n'est pas chargé.

## Interaction

- Glisser (souris ou doigt) : regarder autour de soi, avec inertie. Sur mobile, un geste vertical reste un scroll.
- Dès que le visiteur avance, le regard revient doucement au regard guidé ; dans la dernière pièce, il reste libre.
- Repère au sol vers la sortie : un clic fait défiler jusqu'à la pièce suivante (le déplacement est joué).
- Rail de navigation et « Passer l'introduction » : raccord masqué par un fondu au noir.
- `prefers-reduced-motion` : pas de déplacement ni de rotation continue, simples fondus entre les vues.

## Remplacer les images

Les panoramas sont décrits dans `content/panoramas.json` (identifiant, source, licence, cadrage de la vue à plat).
`npm run assets:panoramas` télécharge les originaux Poly Haven ; `npm run assets:panoramas -- --from <dossier>` utilise
vos propres photos 360° (`<dossier>/<id>.jpg`, équirectangulaires 2:1, idéalement 8K). Après un changement d'image,
régler `path`, `exit` et `room` de la pièce dans `content/tour.ts` avec `?tour-debug`.
