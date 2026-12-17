import type { Materiau, Piece } from "@/lib/maison/types";
import { ph, radiateur } from "./commun";

/**
 * Section « nuit » : fichier de l'agent de conception de cette section.
 * Il ne modifie que ce fichier ; les murs sont dans commun.ts.
 */

/** Matériaux propres à la section (s'ajoutent à ceux de commun.ts). */
export const materiaux: Record<string, Materiau> = {};

export const pieces: Piece[] = [
  {
    id: "chambre-brune",
    nom: "Chambre (mur brun)",
    contour: [
      [6, 0],
      [9.4, 0],
      [9.4, 3.8],
      [6, 3.8],
    ],
    sol: "parquet",
    plafond: "plafond",
    meubles: [radiateur("radiateur-ch1", 7.7, 0.18, 0.6)],
    lumieres: [
      { type: "plafonnier", position: [7.7, 2.4, 1.9], intensite: 0.4 },
    ],
    vues: [
      {
        id: "chambre-brune",
        photo: ph("chambre-brune"),
        position: [8.6, 1.45, 3.4],
        cible: [7.4, 1.1, 0],
        fov: 50,
      },
    ],
  },
  {
    id: "chambre-bleue",
    nom: "Chambre (mur bleu)",
    contour: [
      [6, 3.8],
      [9.4, 3.8],
      [9.4, 7.4],
      [6, 7.4],
    ],
    sol: "parquet",
    plafond: "plafond",
    meubles: [
      radiateur("radiateur-ch2", 9.22, 5.6, 0.6, 90),
      {
        id: "suspension-boule",
        nom: "Suspension boule papier",
        position: [7.7, 5.6],
        bloquant: false,
        parties: [
          {
            forme: "sphere",
            rayon: 0.2,
            materiau: "laque-blanc",
            decalage: [0, 2.15, 0],
          },
        ],
      },
    ],
    lumieres: [
      { type: "plafonnier", position: [7.7, 2.0, 5.6], intensite: 0.4 },
    ],
    vues: [
      {
        id: "chambre-bleue",
        photo: ph("chambre-bleue"),
        position: [6.4, 1.45, 4.2],
        cible: [9.4, 1.1, 6.2],
        fov: 50,
      },
    ],
  },
];
