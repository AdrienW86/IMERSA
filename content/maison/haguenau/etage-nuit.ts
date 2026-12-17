import type { Materiau, Meuble, Piece } from "@/lib/maison/types";
import { boite, meuble, vantail } from "./commun";

/**
 * Section « nuit » de l'étage : trois chambres, dégagement et trémie.
 * AUCUNE PHOTO des chambres : seuls les lits 160 × 190 dessinés sur le plan
 * sont placés ; finitions supposées identiques au reste de la maison.
 */

export const materiaux: Record<string, Materiau> = {
  stratifie: { couleur: "#b79a7a", rugosite: 0.55 },
};

const N = "etage";

/** Lit 160 × 190 tête contre le mur ; local : longueur selon z, tête côté -z. */
function lit(id: string, x: number, z: number, rotation = 0): Meuble {
  return meuble(id, "Lit 160 × 190", [x, z], [
    boite([1.66, 0.32, 1.96], "anthracite-mat", [0, 0.16, 0]),
    boite([1.6, 0.22, 1.9], "linge-lit", [0, 0.43, 0]),
    boite([1.62, 0.06, 1.3], "tissu-bleu", [0, 0.56, 0.3]),
    boite([0.6, 0.14, 0.4], "linge-lit", [-0.42, 0.6, -0.68]),
    boite([0.6, 0.14, 0.4], "linge-lit", [0.42, 0.6, -0.68]),
    boite([1.7, 0.95, 0.06], "anthracite-mat", [0, 0.475, -1.0]),
    boite([0.45, 0.5, 0.4], "blanc", [-1.12, 0.25, -0.75]),
    boite([0.45, 0.5, 0.4], "blanc", [1.12, 0.25, -0.75]),
  ], { rotation, estime: false });
}

const chambre2: Piece = {
  id: "chambre-2",
  nom: "Chambre 2",
  niveau: N,
  contour: [
    [0.34, 0.34],
    [4.53, 0.34],
    [4.53, 3.67],
    [0.34, 3.67],
  ],
  sol: "stratifie",
  plafond: "plafond",
  meubles: [lit("lit-2", 2.05, 1.38), vantail("vantail-ch2", 4.17, 2.89, 0)],
  lumieres: [{ type: "plafonnier", position: [2.4, 2.4, 2.2], intensite: 0.35, portee: 5 }],
};

const chambre1: Piece = {
  id: "chambre-1",
  nom: "Chambre 1",
  niveau: N,
  contour: [
    [0.34, 3.74],
    [4.53, 3.74],
    [4.53, 7.26],
    [0.34, 7.26],
  ],
  sol: "stratifie",
  plafond: "plafond",
  meubles: [lit("lit-1", 2.05, 4.78), vantail("vantail-ch1", 4.17, 4.6, 0)],
  lumieres: [{ type: "plafonnier", position: [2.4, 2.4, 5.0], intensite: 0.35, portee: 5 }],
};

const chambre3: Piece = {
  id: "chambre-3",
  nom: "Chambre 3",
  niveau: N,
  contour: [
    [5.57, 2.81],
    [8.66, 2.81],
    [8.66, 7.26],
    [5.57, 7.26],
  ],
  sol: "stratifie",
  plafond: "plafond",
  meubles: [
    // Placard (case barrée du plan) le long de la cloison de la salle de bain.
    meuble("placard-ch3", "Placard", [7.11, 3.105], [boite([3.1, 2.4, 0.59], "porte-blanche", [0, 1.2, 0])], { estime: true }),
    lit("lit-3", 7.6, 4.9, 90),
  ],
  lumieres: [{ type: "plafonnier", position: [7.1, 2.4, 4.6], intensite: 0.35, portee: 5 }],
};

const degagement: Piece = {
  id: "degagement",
  nom: "Dégagement",
  niveau: N,
  contour: [
    [4.6, 2.81],
    [5.5, 2.81],
    [5.5, 4.64],
    [4.6, 4.64],
  ],
  sol: "stratifie",
  plafond: "plafond",
  meubles: [meuble("trappe", "Trappe de combles 50 × 50", [5.05, 3.4], [boite([0.5, 0.01, 0.5], "laque-blanc", [0, 2.505, 0])], { bloquant: false })],
  lumieres: [{ type: "plafonnier", position: [5.05, 2.4, 3.8], intensite: 0.3, portee: 4 }],
};

const tremie: Piece = {
  id: "tremie",
  nom: "Trémie de l'escalier",
  niveau: N,
  contour: [
    [4.6, 4.64],
    [5.5, 4.64],
    [5.5, 7.26],
    [4.6, 7.26],
  ],
  sol: "stratifie",
  sansSol: true,
  plafond: "plafond",
};

export const pieces: Piece[] = [chambre2, chambre1, chambre3, degagement, tremie];
