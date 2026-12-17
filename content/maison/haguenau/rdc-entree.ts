import type { Materiau, Piece } from "@/lib/maison/types";
import { boite, meuble, ph, vantail } from "./commun";

/**
 * Section « entrée » : entrée (8,49 m²) avec poêle à granulés, WC sous
 * l'escalier (1,26 m²), escalier quart tournant, buanderie et garage.
 */

export const materiaux: Record<string, Materiau> = {};

const entree: Piece = {
  id: "entree",
  nom: "Entrée",
  contour: [
    [2.94, 3.52],
    [4.47, 3.52],
    [4.47, 3.72],
    [4.53, 3.72],
    [4.53, 4.15],
    [5.49, 4.15],
    [5.49, 4.96],
    [4.52, 4.96],
    [4.52, 6.51],
    [4.59, 6.51],
    [4.59, 8.6],
    [4.28, 8.6],
    [2.94, 7.26],
  ],
  sol: "carrelage",
  plafond: "plafond",
  meubles: [
    // Placard (case barrée du plan) entre le séjour et le WC.
    meuble("placard", "Placard", [4.98, 3.935], [boite([0.9, 2.51, 0.43], "blanc", [0, 1.255, 0]), boite([0.01, 2.04, 0.4], "porte-blanche", [-0.455, 1.02, 0])], { estime: true }),
    // Poêle à granulés noir, contre le placard, conduit vers le plafond.
    meuble("poele", "Poêle à granulés", [4.24, 3.98], [
      boite([0.46, 0.98, 0.48], "noir-mat", [0, 0.49, 0]),
      boite([0.3, 0.32, 0.01], "verre-noir", [0, 0.6, 0.245]),
      { forme: "cylindre", rayon: 0.05, hauteur: 1.5, materiau: "noir-mat", decalage: [0, 1.75, -0.1] },
    ], { rotation: 90 }),
    // Porte d'entrée blanche (fermée) dans le pan coupé.
    meuble("porte-entree", "Porte d'entrée", [3.48, 8.06], [
      boite([0.9, 2.15, 0.06], "porte-blanche", [0, 1.075, 0]),
      boite([0.03, 0.3, 0.03], "inox", [0.33, 1.05, 0.05]),
    ], { rotation: -45 }),
    // Miroir étroit et tableau de clés au mur de l'entrée.
    meuble("miroir-entree", "Miroir étroit", [4.5, 5.6], [boite([0.02, 0.9, 0.3], "miroir", [0, 1.45, 0])], { bloquant: false }),
    vantail("vantail-wc", 4.62, 4.59, 90),
  ],
  lumieres: [{ type: "plafonnier", position: [3.8, 2.3, 5.8], intensite: 0.4, portee: 5 }],
};

const wc: Piece = {
  id: "wc",
  nom: "WC",
  contour: [
    [4.59, 4.99],
    [5.49, 4.99],
    [5.49, 6.44],
    [4.59, 6.44],
  ],
  sol: "carrelage",
  plafond: "plafond",
  sansPlafond: true,
  meubles: [
    meuble("cuvette-wc", "WC suspendu", [5.04, 6.18], [
      boite([0.5, 1.0, 0.14], "blanc", [0, 0.5, 0.12]),
      boite([0.22, 0.16, 0.01], "blanc-ceramique", [0, 0.88, 0.045]),
      { forme: "sphere", rayon: 0.2, materiau: "blanc-ceramique", decalage: [0, 0.38, -0.12], etirement: [0.9, 0.45, 1.3] },
    ]),
    meuble("lave-mains", "Lave-mains", [5.38, 5.55], [
      boite([0.22, 0.6, 0.4], "blanc", [0, 0.5, 0]),
      boite([0.24, 0.08, 0.42], "blanc-ceramique", [0, 0.84, 0]),
      { forme: "cylindre", rayon: 0.01, hauteur: 0.15, materiau: "chrome", decalage: [0.03, 0.95, -0.12] },
    ]),
    meuble("applique-wc", "Applique", [4.6, 5.9], [{ forme: "sphere", rayon: 0.08, materiau: "ampoule", decalage: [0.03, 1.85, 0], etirement: [0.4, 1, 1] }], { bloquant: false }),
  ],
  lumieres: [{ type: "lampe", position: [4.75, 1.8, 5.9], intensite: 0.25, portee: 3 }],
  vues: [{ id: "wc-rdc", photo: ph("wc-rdc"), position: [5.0, 1.6, 4.55], cible: [5.04, 0.7, 6.44], fov: 72 }],
};

const cageEscalier: Piece = {
  id: "escalier",
  nom: "Escalier",
  contour: [
    [4.59, 6.51],
    [5.49, 6.51],
    [5.49, 8.6],
    [4.59, 8.6],
  ],
  sol: "carrelage",
  plafond: "plafond",
  sansPlafond: true,
};

const buanderie: Piece = {
  id: "buanderie",
  nom: "Buanderie",
  contour: [
    [7.3, 0.2],
    [8.8, 0.2],
    [8.8, 3.52],
    [7.3, 3.52],
  ],
  sol: "carrelage",
  plafond: "plafond",
  meubles: [
    meuble("cet", "Chauffe-eau thermodynamique", [8.45, 0.6], [{ forme: "cylindre", rayon: 0.3, hauteur: 1.9, materiau: "laque-blanc", decalage: [0, 0.95, 0] }]),
    meuble("lave-linge", "Lave-linge", [8.5, 2.2], [boite([0.6, 0.85, 0.6], "laque-blanc", [0, 0.425, 0])]),
  ],
};

const garage: Piece = {
  id: "garage",
  nom: "Garage",
  contour: [
    [5.69, 3.72],
    [8.8, 3.72],
    [8.8, 8.6],
    [5.69, 8.6],
  ],
  sol: "beton",
  plafond: "plafond",
  meubles: [meuble("porte-garage", "Porte de garage sectionnelle", [7.25, 8.59], [boite([2.4, 2.0, 0.04], "laque-blanc", [0, 1.0, 0])], { bloquant: false })],
};

export const pieces: Piece[] = [entree, wc, cageEscalier, buanderie, garage];
