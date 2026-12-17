import type { Materiau, Piece } from "@/lib/maison/types";
import { ph } from "./commun";

/**
 * Section « eau » : fichier de l'agent de conception de cette section.
 * Il ne modifie que ce fichier ; les murs sont dans commun.ts.
 */

/** Matériaux propres à la section (s'ajoutent à ceux de commun.ts). */
export const materiaux: Record<string, Materiau> = {};

export const pieces: Piece[] = [
  {
    id: "salle-eau",
    nom: "Salle d’eau",
    contour: [
      [3.6, 5.8],
      [4.9, 5.8],
      [4.9, 7.4],
      [3.6, 7.4],
    ],
    sol: "carrelage",
    plafond: "plafond",
    meubles: [
      {
        id: "douche",
        nom: "Cabine de douche",
        position: [4.4, 6.95],
        estime: true,
        parties: [
          {
            forme: "boite",
            taille: [0.8, 0.1, 0.8],
            materiau: "laque-blanc",
            decalage: [0, 0.05, 0],
          },
          {
            forme: "boite",
            taille: [0.8, 1.9, 0.8],
            materiau: "verre-noir",
            decalage: [0, 1.0, 0],
          },
        ],
      },
      {
        id: "lavabo",
        nom: "Meuble lavabo",
        position: [3.85, 6.5],
        rotation: 90,
        estime: true,
        parties: [
          {
            forme: "boite",
            taille: [0.5, 0.85, 0.4],
            materiau: "laque-blanc",
            decalage: [0, 0.425, 0],
          },
        ],
      },
    ],
    lumieres: [
      { type: "plafonnier", position: [4.25, 2.4, 6.6], intensite: 0.4 },
    ],
    vues: [
      {
        id: "salle-eau",
        photo: ph("salle-eau"),
        position: [4.2, 1.45, 5.9],
        cible: [4.2, 1.0, 7.4],
        fov: 50,
      },
    ],
  },
  {
    id: "wc",
    nom: "WC",
    contour: [
      [4.9, 5.8],
      [6, 5.8],
      [6, 7.4],
      [4.9, 7.4],
    ],
    sol: "carrelage",
    plafond: "plafond",
    meubles: [
      {
        id: "cuvette",
        nom: "WC",
        position: [5.45, 7.1],
        estime: true,
        parties: [
          {
            forme: "cylindre",
            rayon: 0.19,
            hauteur: 0.4,
            materiau: "laque-blanc",
            decalage: [0, 0.2, 0],
          },
          {
            forme: "boite",
            taille: [0.4, 0.38, 0.18],
            materiau: "laque-blanc",
            decalage: [0, 0.6, 0.15],
          },
        ],
      },
    ],
    vues: [
      {
        id: "wc",
        photo: ph("wc"),
        position: [5.45, 1.45, 5.7],
        cible: [5.45, 0.6, 7.3],
        fov: 50,
      },
    ],
  },
];
