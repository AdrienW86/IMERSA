import type { Materiau, Meuble, Piece } from "@/lib/maison/types";
import { boite, meuble, ph } from "./commun";

/**
 * Section « jour » : séjour-salle à manger (20,82 m²) et cuisine ouverte
 * (9,99 m²). Cotes du plan ; mobilier placé et dimensionné d'après les photos.
 */

export const materiaux: Record<string, Materiau> = {};

/** Chaise de salle à manger : simili gris matelassé sur pied chromé ; dossier côté -x. */
function chaise(id: string, x: number, z: number, rotation: number): Meuble {
  return meuble(
    id,
    "Chaise pivotante",
    [x, z],
    [
      { forme: "cylindre", rayon: 0.24, hauteur: 0.02, materiau: "chrome", decalage: [0, 0.01, 0] },
      { forme: "cylindre", rayon: 0.028, hauteur: 0.46, materiau: "chrome", decalage: [0, 0.25, 0] },
      boite([0.46, 0.09, 0.46], "simili-gris", [0, 0.52, 0]),
      boite([0.06, 0.6, 0.44], "simili-gris", [-0.22, 0.85, 0]),
      boite([0.07, 0.62, 0.015], "chrome", [-0.22, 0.85, 0.225]),
      boite([0.07, 0.62, 0.015], "chrome", [-0.22, 0.85, -0.225]),
    ],
    { rotation },
  );
}

const sejour: Piece = {
  id: "sejour",
  nom: "Séjour / salle à manger",
  contour: [
    [0.34, 0.34],
    [7.1, 0.34],
    [7.1, 3.52],
    [0.34, 3.52],
  ],
  sol: "carrelage",
  plafond: "plafond",
  meubles: [
    // Retombée de poutre « S.P » entre séjour et cuisine / entrée (visible sur les photos).
    meuble("poutre", "Retombée de poutre", [2.405, 3.52], [boite([4.13, 0.2, 0.22], "blanc", [0, 2.41, 0])], { bloquant: false }),

    // Canapé d'angle : grand côté nord-sud (dos à la salle à manger) et méridienne le long du mur sud.
    meuble("canape", "Canapé d'angle (grand côté)", [4.47, 2.2], [
      boite([0.95, 0.26, 2.5], "simili-noir", [0, 0.13, 0]),
      boite([0.76, 0.17, 2.3], "tissu-gris", [0.08, 0.345, 0.05]),
      boite([0.2, 0.68, 2.5], "simili-noir", [-0.375, 0.34, 0]),
      boite([0.18, 0.34, 2.28], "tissu-gris", [-0.2, 0.6, 0.06]),
      boite([0.95, 0.56, 0.2], "simili-noir", [0, 0.28, -1.15]),
      // Coussins (noirs, gris et rose clair sur les photos).
      boite([0.14, 0.42, 0.42], "simili-noir", [-0.07, 0.68, -0.75]),
      boite([0.14, 0.44, 0.44], "tissu-rose", [-0.05, 0.68, -0.25]),
      boite([0.14, 0.42, 0.42], "simili-noir", [-0.07, 0.68, 0.3]),
      boite([0.14, 0.42, 0.42], "tissu-gris-clair", [-0.07, 0.68, 0.8]),
    ]),
    meuble("meridienne", "Canapé d'angle (méridienne)", [5.7, 2.98], [
      boite([1.5, 0.26, 1.0], "simili-noir", [0, 0.13, 0]),
      boite([1.3, 0.17, 0.82], "tissu-gris", [-0.1, 0.345, -0.05]),
      boite([1.5, 0.68, 0.2], "simili-noir", [0, 0.34, 0.4]),
      boite([1.3, 0.34, 0.18], "tissu-gris", [-0.1, 0.6, 0.22]),
      boite([0.2, 0.56, 1.0], "simili-noir", [0.65, 0.28, 0]),
      boite([0.42, 0.42, 0.14], "simili-noir", [0.2, 0.68, 0.1]),
      boite([0.42, 0.42, 0.14], "simili-noir", [-0.3, 0.68, 0.1]),
    ]),
    // Table basse ovale blanche sur pieds bois.
    meuble("table-basse", "Table basse ovale", [5.75, 1.85], [
      { forme: "cylindre", rayon: 0.3, hauteur: 0.03, materiau: "laque-blanc", decalage: [0, 0.42, 0], etirement: [1.5, 1, 1] },
      { forme: "cylindre", rayon: 0.018, hauteur: 0.42, materiau: "bois-clair", decalage: [-0.3, 0.2, -0.15] },
      { forme: "cylindre", rayon: 0.018, hauteur: 0.42, materiau: "bois-clair", decalage: [0.3, 0.2, -0.15] },
      { forme: "cylindre", rayon: 0.018, hauteur: 0.42, materiau: "bois-clair", decalage: [0, 0.2, 0.2] },
    ]),
    // Télévision murale sur le mur est (cloison de la buanderie).
    meuble("tv", "Téléviseur", [7.06, 1.45], [
      boite([0.05, 0.72, 1.25], "ecran-noir", [0, 1.62, 0]),
      boite([0.2, 0.03, 0.3], "noir-mat", [-0.08, 1.1, 0]),
    ], { bloquant: false }),
    // Lampadaire chromé à abat-jour blanc, angle nord-est.
    meuble("lampadaire", "Lampadaire", [6.75, 0.62], [
      { forme: "sphere", rayon: 0.17, materiau: "laque-blanc", decalage: [0, 0.17, 0] },
      { forme: "sphere", rayon: 0.12, materiau: "chrome", decalage: [0, 0.45, 0] },
      { forme: "sphere", rayon: 0.09, materiau: "chrome", decalage: [0, 0.65, 0] },
      { forme: "cylindre", rayon: 0.015, hauteur: 0.7, materiau: "chrome", decalage: [0, 1.05, 0] },
      { forme: "cylindre", rayon: 0.17, hauteur: 0.5, materiau: "abat-jour", decalage: [0, 1.55, 0] },
    ]),
    // Miroir décoratif à facettes au-dessus de la méridienne.
    meuble("miroir-sejour", "Miroir à facettes", [6.0, 3.505], [boite([1.0, 0.75, 0.02], "miroir", [0, 1.75, 0])], { bloquant: false }),
    // Horloge noire sur le pignon, au-dessus de la table.
    meuble("horloge", "Horloge murale", [0.36, 2.3], [
      { forme: "cylindre", rayon: 0.25, hauteur: 0.03, materiau: "noir-mat", decalage: [0, 2.0, 0], rotation: [0, 0, 90] },
    ], { bloquant: false }),
    // Étagère échelle noire près de la baie ouest.
    meuble("etagere-echelle", "Étagère échelle", [0.55, 0.62], [
      boite([0.03, 1.6, 0.03], "noir-mat", [-0.2, 0.8, 0.12]),
      boite([0.03, 1.6, 0.03], "noir-mat", [0.2, 0.8, 0.12]),
      boite([0.42, 0.02, 0.35], "noir-mat", [0, 0.3, 0]),
      boite([0.42, 0.02, 0.28], "noir-mat", [0, 0.7, 0.03]),
      boite([0.42, 0.02, 0.2], "noir-mat", [0, 1.1, 0.06]),
      { forme: "sphere", rayon: 0.11, materiau: "noir-mat", decalage: [0, 0.42, 0] },
    ]),

    // Table en verre (plateau 140 × 80) à piètement métal, perpendiculaire à la baie.
    meuble("table", "Table en verre", [2.1, 1.75], [
      boite([0.8, 0.012, 1.4], "verre", [0, 0.755, 0]),
      boite([0.03, 0.73, 0.03], "anthracite", [-0.33, 0.365, -0.6]),
      boite([0.03, 0.73, 0.03], "anthracite", [0.33, 0.365, -0.6]),
      boite([0.03, 0.73, 0.03], "anthracite", [-0.33, 0.365, 0.6]),
      boite([0.03, 0.73, 0.03], "anthracite", [0.33, 0.365, 0.6]),
      boite([0.7, 0.02, 0.02], "anthracite", [0, 0.72, -0.6]),
      boite([0.7, 0.02, 0.02], "anthracite", [0, 0.72, 0.6]),
      boite([0.02, 0.02, 1.2], "anthracite", [0, 0.3, 0]),
      // Corbeille de fruits.
      { forme: "cylindre", rayon: 0.16, hauteur: 0.08, materiau: "fruits", decalage: [0.05, 0.8, 0.2] },
    ]),
    chaise("chaise-1", 1.58, 1.4, 0),
    chaise("chaise-2", 1.58, 2.1, 0),
    chaise("chaise-3", 2.62, 1.4, 180),
    chaise("chaise-4", 2.62, 2.1, 180),
    // Suspension deux globes en verre au-dessus de la table.
    meuble("suspension", "Suspension deux globes", [2.1, 1.75], [
      boite([0.06, 0.04, 0.5], "noir-mat", [0, 2.47, 0]),
      { forme: "sphere", rayon: 0.07, materiau: "ampoule", decalage: [0, 2.33, -0.18] },
      { forme: "sphere", rayon: 0.07, materiau: "ampoule", decalage: [0, 2.33, 0.18] },
    ], { bloquant: false }),

    // Voilages clairs et rideaux gris des baies.
    meuble("voilage-ouest", "Voilages baie ouest", [2.05, 0.42], [
      boite([0.55, 2.2, 0.02], "rideau", [-0.95, 1.12, 0]),
      boite([0.55, 2.2, 0.02], "rideau", [0.95, 1.12, 0]),
      boite([2.6, 0.03, 0.03], "noir-mat", [0, 2.24, 0]),
    ], { bloquant: false }),
    meuble("voilage-est", "Voilages baie est", [5.45, 0.42], [
      boite([0.55, 2.2, 0.02], "rideau", [-0.95, 1.12, 0]),
      boite([0.55, 2.2, 0.02], "rideau", [0.95, 1.12, 0]),
      boite([2.6, 0.03, 0.03], "noir-mat", [0, 2.24, 0]),
    ], { bloquant: false }),
  ],
  lumieres: [
    { type: "plafonnier", position: [2.1, 2.2, 1.75], intensite: 0.5, portee: 6 },
    { type: "plafonnier", position: [5.4, 2.3, 1.9], intensite: 0.5, portee: 6 },
  ],
  vues: [
    { id: "canape-vers-cuisine", photo: ph("canape-vers-cuisine"), position: [4.4, 1.3, 1.6], cible: [0.6, 1.0, 4.6], fov: 58 },
    { id: "salle-a-manger-vers-cuisine", photo: ph("salle-a-manger-vers-cuisine"), position: [3.5, 1.45, 1.2], cible: [1.2, 0.9, 6.4], fov: 58 },
    { id: "canape-meridienne", photo: ph("canape-meridienne"), position: [6.6, 1.55, 3.3], cible: [1.0, 0.7, 1.6], fov: 58 },
    { id: "sejour-vers-salle-a-manger", photo: ph("sejour-vers-salle-a-manger"), position: [6.9, 1.45, 2.4], cible: [0.4, 1.2, 2.7], fov: 60 },
    { id: "salle-a-manger-baie", photo: ph("salle-a-manger-baie"), position: [2.0, 1.5, 4.6], cible: [2.1, 1.1, 0.3], fov: 58 },
    { id: "salon-tv", photo: ph("salon-tv"), position: [3.7, 1.6, 1.5], cible: [7.1, 1.0, 2.0], fov: 60 },
    { id: "salle-a-manger-vers-entree", photo: ph("salle-a-manger-vers-entree"), position: [2.0, 1.6, 0.9], cible: [3.7, 0.7, 8.0], fov: 58 },
    { id: "salle-a-manger-vers-escalier", photo: ph("salle-a-manger-vers-escalier"), position: [2.2, 1.65, 0.8], cible: [3.9, 0.9, 8.2], fov: 58 },
  ],
};

const cuisine: Piece = {
  id: "cuisine",
  nom: "Cuisine",
  contour: [
    [0.34, 3.52],
    [2.94, 3.52],
    [2.94, 7.26],
    [0.34, 7.26],
  ],
  sol: "carrelage",
  plafond: "plafond",
  meubles: [
    // Colonne anthracite (four encastré, réfrigérateur) contre le pignon.
    meuble("colonne", "Colonne four et réfrigérateur", [0.65, 4.32], [
      boite([0.6, 2.2, 1.2], "anthracite-mat", [0, 1.1, 0]),
      boite([0.02, 0.6, 0.58], "inox", [0.31, 1.3, -0.3]),
      boite([0.022, 0.42, 0.5], "verre-noir", [0.315, 1.25, -0.3]),
      boite([0.02, 0.008, 1.18], "anthracite", [0.311, 1.62, 0]),
      boite([0.02, 0.008, 1.18], "anthracite", [0.311, 0.98, 0]),
      boite([0.02, 0.28, 0.015], "inox", [0.32, 0.8, -0.03]),
      boite([0.02, 0.28, 0.015], "inox", [0.32, 0.8, 0.27]),
      boite([0.02, 0.008, 0.2], "inox", [0.32, 1.66, -0.3]),
    ]),
    // Linéaire du pignon : plaque, crédence inox, hotte.
    meuble("linéaire-ouest", "Meubles bas et plaque", [0.64, 5.79], [
      boite([0.6, 0.82, 1.74], "beton-clair", [0, 0.47, 0]),
      boite([0.58, 0.08, 1.72], "plinthe", [0.0, 0.04, 0]),
      boite([0.64, 0.04, 1.74], "plan-travail", [0.02, 0.9, 0]),
      boite([0.5, 0.008, 0.58], "verre-noir", [0, 0.925, -0.2]),
      boite([0.01, 0.62, 0.9], "inox", [-0.29, 1.23, -0.2]),
      boite([0.48, 0.05, 0.9], "inox", [-0.05, 1.58, -0.2]),
      boite([0.25, 0.85, 0.25], "inox", [-0.17, 2.05, -0.2]),
      boite([0.02, 0.008, 1.7], "anthracite", [0.311, 0.62, 0]),
    ]),
    // Linéaire sous la fenêtre : évier noir.
    meuble("lineaire-sud", "Meubles bas et évier", [1.32, 6.96], [
      boite([1.96, 0.82, 0.6], "beton-clair", [0, 0.47, 0]),
      boite([1.94, 0.08, 0.58], "plinthe", [0, 0.04, 0]),
      boite([1.96, 0.04, 0.64], "plan-travail", [0, 0.9, -0.02]),
      boite([0.55, 0.012, 0.42], "noir-mat", [0.2, 0.922, -0.02]),
      { forme: "cylindre", rayon: 0.012, hauteur: 0.3, materiau: "chrome", decalage: [0.2, 1.07, 0.2] },
    ]),
    // Retour en presqu'île avec niches ouvertes côté entrée.
    meuble("presquile", "Presqu'île à niches", [2.6, 6.18], [
      boite([0.6, 0.88, 2.16], "beton-clair", [0, 0.44, 0]),
      boite([0.64, 0.04, 2.2], "plan-travail", [0.0, 0.9, -0.02]),
      boite([0.01, 0.02, 2.0], "anthracite-mat", [0.301, 0.33, 0]),
      boite([0.01, 0.6, 0.02], "beton-clair", [0.305, 0.5, -0.36]),
      boite([0.012, 0.66, 2.0], "anthracite-mat", [0.296, 0.5, 0]),
      boite([0.01, 0.02, 2.0], "beton-clair", [0.306, 0.55, 0]),
      boite([0.01, 0.66, 0.03], "beton-clair", [0.306, 0.5, 0.33]),
      boite([0.01, 0.66, 0.03], "beton-clair", [0.306, 0.5, -0.36]),
      // Figurines dorées.
      boite([0.08, 0.16, 0.08], "laiton", [0.2, 0.64, -0.6]),
      boite([0.08, 0.22, 0.06], "laiton", [0.2, 0.67, 0.0]),
      boite([0.1, 0.14, 0.1], "laiton", [0.2, 0.42, 0.55]),
    ]),
    // Radiateur gris en bout de presqu'île.
    meuble("radiateur-cuisine", "Radiateur", [2.6, 5.02], [boite([0.45, 0.78, 0.1], "anthracite", [0, 0.47, 0])]),
    // Ampoule nue au plafond.
    meuble("ampoule-cuisine", "Ampoule", [1.5, 5.8], [{ forme: "sphere", rayon: 0.05, materiau: "ampoule", decalage: [0, 2.4, 0] }], { bloquant: false }),
  ],
  lumieres: [{ type: "plafonnier", position: [1.5, 2.3, 5.8], intensite: 0.5, portee: 5 }],
  vues: [
    { id: "cuisine", photo: ph("cuisine"), position: [3.4, 1.5, 2.6], cible: [0.9, 1.0, 6.8], fov: 60 },
    { id: "cuisine-bar", photo: ph("cuisine-bar"), position: [3.75, 1.65, 6.0], cible: [0.4, 0.75, 5.4], fov: 62 },
  ],
};

export const pieces: Piece[] = [sejour, cuisine];
