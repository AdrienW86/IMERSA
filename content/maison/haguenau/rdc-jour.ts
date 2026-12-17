import type { Materiau, Meuble, Piece } from "@/lib/maison/types";
import { boite, meuble, ph } from "./commun";

/**
 * Section « jour » : séjour-salle à manger (20,82 m²) et cuisine ouverte
 * (9,99 m²). Cotes du plan ; mobilier placé et dimensionné d'après les photos.
 */

export const materiaux: Record<string, Materiau> = {
  "miroir-facettes": { couleur: "#c9ced2", rugosite: 0.3, metal: 0 },
  "coussin-mauve": { couleur: "#9e909c", rugosite: 1 },
  "coussin-mauve-clair": { couleur: "#b4aab2", rugosite: 1 },
};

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

    // Canapé d'angle (photos) : retour nord-sud de 1,90 dos à la salle à manger, accoudoir au nord ;
    // grand côté de 2,95 le long du mur sud, dossier jusqu'à x≈5,95 puis méridienne sans dossier jusqu'au mur est.
    meuble("canape", "Canapé d'angle (retour)", [4.47, 2.4], [
      boite([0.95, 0.26, 2.1], "simili-noir", [0, 0.13, 0]),
      boite([0.73, 0.17, 1.7], "tissu-gris", [0.11, 0.345, 0.0]),
      boite([0.22, 0.68, 2.1], "simili-noir", [-0.365, 0.34, 0]),
      boite([0.95, 0.56, 0.2], "simili-noir", [0, 0.28, -0.95]),
      boite([0.73, 0.68, 0.22], "simili-noir", [0.115, 0.34, 0.94]),
      // Coussins contre le dossier, du sud au nord : noir, gris clair, mauve, noir.
      boite([0.15, 0.44, 0.46], "simili-noir", [-0.18, 0.64, 0.55]),
      boite([0.16, 0.5, 0.52], "coussin-mauve-clair", [-0.18, 0.66, 0.08]),
      boite([0.16, 0.5, 0.52], "coussin-mauve", [-0.18, 0.66, -0.4]),
      boite([0.15, 0.42, 0.44], "simili-noir", [-0.18, 0.64, -0.78]),
    ]),
    meuble("meridienne", "Canapé d'angle (grand côté et méridienne)", [5.725, 2.975], [
      boite([1.55, 0.26, 0.95], "simili-noir", [0, 0.13, 0]),
      boite([1.55, 0.17, 0.75], "tissu-gris", [0.0, 0.345, -0.1]),
      boite([0.55, 0.68, 0.22], "simili-noir", [-0.5, 0.34, 0.365]),
      // Méridienne sans dossier jusqu'à 0,60 du mur est.
      boite([1.0, 0.17, 0.2], "tissu-gris", [0.275, 0.345, 0.375]),
      // Coussins noirs contre le dossier sud.
      boite([0.46, 0.44, 0.15], "simili-noir", [-1.3, 0.64, 0.17]),
      boite([0.46, 0.44, 0.15], "simili-noir", [-0.85, 0.64, 0.17]),
      boite([0.42, 0.42, 0.15], "simili-noir", [-0.42, 0.64, 0.17]),
    ]),
    // Table basse ovale blanche sur pieds bois.
    meuble("table-basse", "Table basse ovale", [5.45, 1.85], [
      { forme: "cylindre", rayon: 0.3, hauteur: 0.03, materiau: "laque-blanc", decalage: [0, 0.42, 0], etirement: [1.5, 1, 1] },
      { forme: "cylindre", rayon: 0.018, hauteur: 0.42, materiau: "bois-clair", decalage: [-0.3, 0.2, -0.15] },
      { forme: "cylindre", rayon: 0.018, hauteur: 0.42, materiau: "bois-clair", decalage: [0.3, 0.2, -0.15] },
      { forme: "cylindre", rayon: 0.018, hauteur: 0.42, materiau: "bois-clair", decalage: [0, 0.2, 0.2] },
    ]),
    // Télévision murale sur le mur est (cloison de la buanderie).
    meuble("tv", "Téléviseur", [7.06, 1.95], [
      boite([0.05, 0.75, 1.32], "ecran-noir", [0, 1.7, 0]),
      boite([0.2, 0.03, 0.35], "noir-mat", [-0.08, 1.28, 0]),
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
    meuble("miroir-sejour", "Miroir à facettes", [5.05, 3.505], [boite([1.1, 0.8, 0.02], "miroir-facettes", [0, 1.55, 0])], { bloquant: false }),
    // Horloge noire sur le pignon, au-dessus de la table.
    meuble("horloge", "Horloge murale", [0.36, 2.1], [
      { forme: "cylindre", rayon: 0.25, hauteur: 0.03, materiau: "noir-mat", decalage: [0, 1.9, 0], rotation: [0, 0, 90] },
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
    meuble("table", "Table en verre", [1.85, 2.2], [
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
    chaise("chaise-1", 1.33, 1.85, 0),
    chaise("chaise-2", 1.33, 2.55, 0),
    chaise("chaise-3", 2.37, 1.85, 180),
    chaise("chaise-4", 2.37, 2.55, 180),
    // Suspension deux globes en verre au-dessus de la table.
    meuble("suspension", "Suspension deux globes", [1.85, 2.2], [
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
    { type: "plafonnier", position: [1.85, 2.2, 2.2], intensite: 0.5, portee: 6 },
    { type: "plafonnier", position: [5.4, 2.3, 1.9], intensite: 0.5, portee: 6 },
  ],
  vues: [
    { id: "canape-vers-cuisine", photo: ph("canape-vers-cuisine"), position: [4.62, 1.45, 1.46], cible: [2.23, 0.74, 3.14], fov: 55 },
    { id: "salle-a-manger-vers-cuisine", photo: ph("salle-a-manger-vers-cuisine"), position: [4.31, 1.45, 1.35], cible: [2.38, 0.85, 3.57], fov: 55 },
    { id: "canape-meridienne", photo: ph("canape-meridienne"), position: [5.9, 1.45, 0.8], cible: [3.23, 0.5, 2.16], fov: 55 },
    { id: "sejour-vers-salle-a-manger", photo: ph("sejour-vers-salle-a-manger"), position: [6.6, 1.45, 0.75], cible: [3.95, 0.6, 2.16], fov: 55 },
    { id: "salle-a-manger-baie", photo: ph("salle-a-manger-baie"), position: [1.7, 1.1, 4.9], cible: [1.42, 0.8, 1.9], fov: 52 },
    { id: "salon-tv", photo: ph("salon-tv"), position: [3.03, 1.45, 1.52], cible: [5.68, 0.48, 2.55], fov: 65 },
    { id: "salle-a-manger-vers-entree", photo: ph("salle-a-manger-vers-entree"), position: [0.75, 1.4, 0.9], cible: [2.68, 0.6, 3.2], fov: 58 },
    { id: "salle-a-manger-vers-escalier", photo: ph("salle-a-manger-vers-escalier"), position: [0.75, 1.5, 0.9], cible: [2.47, 0.6, 3.36], fov: 58 },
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
    meuble("colonne", "Colonne four et réfrigérateur", [0.64, 4.46], [
      boite([0.6, 2.2, 1.8], "anthracite-mat", [0, 1.1, 0]),
      boite([0.02, 0.6, 0.58], "inox", [0.31, 1.3, 0]),
      boite([0.022, 0.42, 0.5], "verre-noir", [0.315, 1.25, 0]),
      boite([0.02, 0.008, 1.78], "anthracite", [0.311, 1.62, 0]),
      boite([0.02, 0.008, 1.78], "anthracite", [0.311, 0.98, 0]),
      boite([0.02, 2.18, 0.008], "anthracite", [0.311, 1.1, -0.3]),
      boite([0.02, 2.18, 0.008], "anthracite", [0.311, 1.1, 0.3]),
      boite([0.02, 0.28, 0.015], "inox", [0.32, 0.8, -0.33]),
      boite([0.02, 0.28, 0.015], "inox", [0.32, 0.8, 0.33]),
      boite([0.02, 0.008, 0.2], "inox", [0.32, 1.66, 0]),
    ]),
    // Linéaire du pignon : plaque, crédence inox, hotte.
    meuble("linéaire-ouest", "Meubles bas et plaque", [0.64, 6.01], [
      boite([0.6, 0.82, 1.3], "beton-clair", [0, 0.47, 0]),
      boite([0.58, 0.08, 1.28], "plinthe", [0.0, 0.04, 0]),
      boite([0.64, 0.04, 1.3], "plan-travail", [0.02, 0.9, 0]),
      boite([0.5, 0.008, 0.58], "verre-noir", [0, 0.925, 0.12]),
      boite([0.01, 0.62, 0.9], "inox", [-0.29, 1.23, 0.12]),
      boite([0.48, 0.05, 0.9], "inox", [-0.05, 1.58, 0.12]),
      boite([0.25, 0.85, 0.25], "inox", [-0.17, 2.05, 0.12]),
      boite([0.3, 0.025, 0.45], "bois-clair", [0.1, 0.93, -0.38]),
      boite([0.02, 0.008, 1.26], "anthracite", [0.311, 0.62, 0]),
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
    meuble("presquile", "Presqu'île à niches ouvertes côté entrée", [2.6, 6.18], [
      boite([0.3, 0.88, 2.16], "beton-clair", [-0.15, 0.44, 0]),
      boite([0.3, 0.1, 2.16], "beton-clair", [0.15, 0.05, 0]),
      boite([0.3, 0.04, 2.16], "beton-clair", [0.15, 0.86, 0]),
      boite([0.3, 0.88, 0.03], "beton-clair", [0.15, 0.44, -1.08]),
      boite([0.3, 0.88, 0.03], "beton-clair", [0.15, 0.44, -0.36]),
      boite([0.3, 0.88, 0.03], "beton-clair", [0.15, 0.44, 0.36]),
      boite([0.3, 0.88, 0.03], "beton-clair", [0.15, 0.44, 1.08]),
      // Tablettes anthracite des niches (deux dans la niche sud).
      boite([0.29, 0.025, 0.69], "anthracite-mat", [0.15, 0.45, -0.72]),
      boite([0.29, 0.025, 0.69], "anthracite-mat", [0.15, 0.45, 0]),
      boite([0.29, 0.025, 0.69], "anthracite-mat", [0.15, 0.32, 0.72]),
      boite([0.29, 0.025, 0.69], "anthracite-mat", [0.15, 0.6, 0.72]),
      boite([0.64, 0.04, 2.2], "plan-travail", [0.0, 0.9, -0.02]),
      // Figurines dorées.
      boite([0.08, 0.16, 0.08], "laiton", [0.15, 0.54, -0.6]),
      boite([0.08, 0.22, 0.06], "laiton", [0.15, 0.57, 0.0]),
      boite([0.1, 0.14, 0.1], "laiton", [0.15, 0.2, 0.55]),
      boite([0.08, 0.12, 0.08], "laiton", [0.15, 0.39, 0.85]),
    ]),
    // Radiateur gris en bout de presqu'île.
    meuble("radiateur-cuisine", "Radiateur", [2.6, 5.02], [boite([0.45, 0.78, 0.1], "anthracite", [0, 0.47, 0])]),
    // Ampoule nue au plafond.
    meuble("ampoule-cuisine", "Ampoule", [1.5, 5.8], [{ forme: "sphere", rayon: 0.05, materiau: "ampoule", decalage: [0, 2.4, 0] }], { bloquant: false }),
  ],
  lumieres: [{ type: "plafonnier", position: [1.5, 2.3, 5.8], intensite: 0.5, portee: 5 }],
  vues: [
    { id: "cuisine", photo: ph("cuisine"), position: [4.44, 1.45, 1.78], cible: [2.31, 0.79, 3.79], fov: 55 },
    { id: "cuisine-bar", photo: ph("cuisine-bar"), position: [4.6, 1.65, 6.0], cible: [0.96, 0.7, 5.36], fov: 62 },
  ],
};

export const pieces: Piece[] = [sejour, cuisine];
