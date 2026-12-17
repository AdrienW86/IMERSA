# Maison 3D depuis un plan et des photos

Page `/maison?m=<id>` : une maison décrite en données (`content/maison/<id>.ts`,
enregistrée dans `content/maison/index.ts`),
construite en Three.js et parcourue à la première personne (souris + Z Q S D,
tactile sur mobile), avec collisions contre les murs et le mobilier.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `lib/maison/types.ts` | Format de description (repère, unités, champs). |
| `content/maison/<id>.ts` | La maison : murs, ouvertures, pièces, matériaux, meubles, lumières, points de vue des photos, sections. |
| `lib/maison/build.ts` | Construction de la scène et des obstacles à partir des données. |
| `lib/maison/engine.ts` | Rendu, lumière du jour, déplacement et collisions. |
| `public/maison/<id>/photos/` | Photos de référence (une par point de vue). |
| `scripts/maison-capture.mjs` | Planches « photo / rendu » pour l'agent critique. |

Toutes les cotes sont en mètres et viennent du plan. Une valeur qui n'y figure
pas (déduite d'une photo ou d'une échelle) porte `estime: true` et finit dans
la liste des écarts.

## Cycle conception / critique

La maison est découpée en **sections** (`maison.sections`), par exemple
« séjour + cuisine », « nuit », « salles d'eau ». Chaque section a :

- un **agent de conception** qui ne modifie que les pièces et murs de sa
  section dans le fichier du modèle ;
- un **agent critique indépendant** qui ne voit que les planches de
  comparaison et les photos, jamais le raisonnement du concepteur.

Un tour de cycle pour une section :

1. **Points de vue.** Pour chaque photo de la section, le concepteur déclare
   un `PointDeVue` (position de l'appareil, point visé, champ de vision) qui
   recale le rendu sur la photo.
2. **Variantes.** Le concepteur propose 2 versions de la pièce (ex. teinte du
   parquet, hauteur du plan de travail) en branches de fichier ou blocs
   alternatifs.
3. **Captures.** `npm run dev`, puis
   `node scripts/maison-capture.mjs <idModele> http://localhost:3000 <idVue…>`
   produit `maison-captures/<idModele>/<idVue>-comparaison.png` (photo à gauche, rendu à droite).
4. **Critique.** Le critique note chaque variante sur 10 selon cinq critères
   (géométrie et proportions, matériaux et couleurs, mobilier et placement,
   lumière, détails), **choisit la meilleure**, et rend :
   - l'écart le plus important (un seul, précis et mesurable : « le plan de
     travail est 10 cm trop bas », pas « la cuisine ne ressemble pas ») ;
   - la note par critère.
5. **Correction.** Le concepteur corrige cet écart sur la version retenue.
6. **Arrêt.** On reboucle tant que la note progresse. On s'arrête quand deux
   tours de suite n'améliorent plus la note, ou sur demande.

Les cotes du plan priment toujours sur une photo : le critique peut signaler
un écart de géométrie, mais le concepteur ne change une cote du plan que si
le plan est manifestement illisible, et il la marque alors `estime: true`.

## Limites connues de l'approche

- Mobilier en volumes simples tant qu'aucun modèle glTF n'est fourni
  (forme `modele`, sous `public/`).
- Pas de textures photographiques : sols, carrelages et crédences en couleur
  unie, sauf texture ajoutée sous `public/maison/`.
- Lumière calculée en temps réel (pas d'éclairage précalculé) : ombres
  douces mais pas de rebonds de lumière colorée.
