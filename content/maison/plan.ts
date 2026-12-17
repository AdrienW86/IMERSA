import type { Maison } from "@/lib/maison/types";

/**
 * EXEMPLE DE FORMAT — à remplacer par la maison réelle.
 *
 * Le plan et les photos n'ont pas encore été fournis. Cette pièce d'essai
 * (4 × 5 m, une porte, une fenêtre) sert uniquement à vérifier le moteur :
 * déplacement, collisions, éclairage. Aucune de ces cotes ne vient du plan.
 */
export const maison: Maison = {
  nom: "Pièce d’essai (en attente du plan)",
  source: "aucun plan fourni — valeurs de démonstration",
  hauteurSousPlafond: 2.5,
  materiaux: {
    platre: { couleur: "#ece8e1", rugosite: 0.92 },
    plafond: { couleur: "#f4f2ee", rugosite: 0.95 },
    parquet: { couleur: "#a77d55", rugosite: 0.6 },
    tissu: { couleur: "#7c8288", rugosite: 1 },
    chene: { couleur: "#8a6a48", rugosite: 0.55 },
    metal: { couleur: "#2b2b2b", rugosite: 0.4, metal: 1 },
  },
  murs: [
    { a: [0, 0], b: [4, 0], epaisseur: 0.2, faceDroite: "platre",
      ouvertures: [{ type: "fenetre", depuisA: 1.4, largeur: 1.2, hauteur: 1.35, allege: 0.9 }] },
    { a: [4, 0], b: [4, 5], epaisseur: 0.2, faceDroite: "platre" },
    { a: [4, 5], b: [0, 5], epaisseur: 0.2, faceDroite: "platre",
      ouvertures: [{ type: "porte", depuisA: 2.9, largeur: 0.83, hauteur: 2.04 }] },
    { a: [0, 5], b: [0, 0], epaisseur: 0.2, faceDroite: "platre" },
  ],
  pieces: [
    {
      id: "essai",
      nom: "Pièce d’essai",
      contour: [[0.1, 0.1], [3.9, 0.1], [3.9, 4.9], [0.1, 4.9]],
      sol: "parquet",
      plafond: "plafond",
      meubles: [
        {
          id: "canape",
          nom: "Canapé",
          position: [2, 3.9],
          rotation: 180,
          parties: [
            { forme: "boite", taille: [2.0, 0.42, 0.9], materiau: "tissu", decalage: [0, 0.21, 0] },
            { forme: "boite", taille: [2.0, 0.45, 0.2], materiau: "tissu", decalage: [0, 0.62, -0.35] },
          ],
        },
        {
          id: "table-basse",
          nom: "Table basse",
          position: [2, 2.6],
          parties: [
            { forme: "boite", taille: [1.1, 0.05, 0.6], materiau: "chene", decalage: [0, 0.4, 0] },
            { forme: "boite", taille: [1.0, 0.38, 0.5], materiau: "metal", decalage: [0, 0.19, 0] },
          ],
        },
      ],
      lumieres: [{ type: "plafonnier", position: [2, 2.4, 2.5], intensite: 8, couleur: "#ffe4c4" }],
      vues: [],
    },
  ],
  sections: [{ id: "essai", nom: "Pièce d’essai", pieces: ["essai"] }],
  depart: { position: [0.6, 4.4], cap: 0 },
  soleil: { azimut: 200, elevation: 35, intensite: 3 },
};
