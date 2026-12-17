import type { Materiau, Piece } from "@/lib/maison/types";
import { ph, vantail } from "./commun";

/**
 * Section « circulations » : fichier de l'agent de conception de cette section.
 * Il ne modifie que ce fichier ; les murs sont dans commun.ts.
 */

/** Matériaux propres à la section (s'ajoutent à ceux de commun.ts). */
export const materiaux: Record<string, Materiau> = {};

export const pieces: Piece[] = [
  {
    id: "entree",
    nom: "Entrée et dégagement",
    contour: [
      [1.6, 4.8],
      [6, 4.8],
      [6, 5.8],
      [3.6, 5.8],
      [3.6, 6.6],
      [1.6, 6.6],
    ],
    sol: "carrelage",
    plafond: "plafond",
    meubles: [
      {
        id: "placard-entree",
        nom: "Placard coulissant",
        position: [3.1, 6.53],
        bloquant: false,
        estime: true,
        parties: [
          {
            forme: "boite",
            taille: [0.9, 2.4, 0.03],
            materiau: "placard",
            decalage: [0, 1.2, 0],
          },
        ],
      },
      {
        id: "placard-degagement",
        nom: "Placard coulissant",
        position: [4.6, 4.87],
        bloquant: false,
        estime: true,
        parties: [
          {
            forme: "boite",
            taille: [1.6, 2.4, 0.03],
            materiau: "placard",
            decalage: [0, 1.2, 0],
          },
        ],
      },
      {
        ...vantail("porte-palier", 2.15, 6.6, 0, "porte-noire"),
        bloquant: true,
      },
    ],
    lumieres: [
      { type: "plafonnier", position: [3.8, 2.4, 5.3], intensite: 0.4 },
    ],
    vues: [
      {
        id: "entree",
        photo: ph("entree"),
        position: [3.2, 1.45, 5.2],
        cible: [1.6, 1.1, 6.6],
        fov: 50,
      },
      {
        id: "degagement",
        photo: ph("degagement"),
        position: [2.4, 1.45, 5.3],
        cible: [6, 1.1, 5.3],
        fov: 50,
      },
    ],
  },
  {
    id: "cellier",
    nom: "Cellier",
    contour: [
      [0, 4.8],
      [1.6, 4.8],
      [1.6, 6.6],
      [0, 6.6],
    ],
    sol: "carrelage",
    plafond: "plafond",
    vues: [
      {
        id: "cellier",
        photo: ph("cellier"),
        position: [2.2, 1.45, 5.6],
        cible: [0, 1.2, 5.4],
        fov: 50,
      },
    ],
  },
];
