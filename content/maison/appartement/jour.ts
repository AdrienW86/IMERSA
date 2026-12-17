import type { Materiau, Piece } from "@/lib/maison/types";
import { ph, vantail, radiateur } from "./commun";

/**
 * Section « jour » : fichier de l'agent de conception de cette section.
 * Il ne modifie que ce fichier ; les murs sont dans commun.ts.
 */

/** Matériaux propres à la section (s'ajoutent à ceux de commun.ts). */
export const materiaux: Record<string, Materiau> = {};

export const pieces: Piece[] = [
  {
    id: "sejour",
    nom: "Séjour et cuisine ouverte",
    contour: [
      [0, 0],
      [6, 0],
      [6, 4.8],
      [0, 4.8],
    ],
    sol: "carrelage",
    plafond: "plafond",
    meubles: [
      // Cuisine le long du mur ouest : éléments bas noirs, évier, four colonne.
      {
        id: "cuisine-bas",
        nom: "Meubles bas noirs + plan de travail",
        position: [0.3, 2.95],
        rotation: 90,
        estime: true,
        parties: [
          {
            forme: "boite",
            taille: [2.0, 0.78, 0.58],
            materiau: "noir-brillant",
            decalage: [0, 0.47, 0],
          },
          {
            forme: "boite",
            taille: [2.0, 0.04, 0.6],
            materiau: "verre-noir",
            decalage: [0, 0.88, 0],
          },
          {
            forme: "boite",
            taille: [0.8, 0.03, 0.45],
            materiau: "inox",
            decalage: [-0.45, 0.905, 0],
          },
        ],
      },
      {
        id: "four-colonne",
        nom: "Colonne four blanche",
        position: [0.3, 1.6],
        rotation: 90,
        estime: true,
        parties: [
          {
            forme: "boite",
            taille: [0.62, 1.95, 0.6],
            materiau: "laque-blanc",
            decalage: [0, 0.975, 0],
          },
          {
            forme: "boite",
            taille: [0.56, 0.58, 0.02],
            materiau: "verre-noir",
            decalage: [0, 1.25, 0.305],
          },
        ],
      },
      {
        id: "hotte",
        nom: "Hotte",
        position: [0.25, 2.95],
        rotation: 90,
        bloquant: false,
        estime: true,
        parties: [
          {
            forme: "boite",
            taille: [0.6, 0.12, 0.45],
            materiau: "noir-brillant",
            decalage: [0, 1.85, 0],
          },
        ],
      },
      {
        id: "refrigerateur",
        nom: "Réfrigérateur",
        position: [0.35, 4.4],
        rotation: 90,
        estime: true,
        parties: [
          {
            forme: "boite",
            taille: [0.6, 1.8, 0.62],
            materiau: "laque-blanc",
            decalage: [0, 0.9, 0],
          },
        ],
      },
      // Bar en granit gris clair, plateau bois, parallèle à la cuisine.
      {
        id: "bar",
        nom: "Bar",
        position: [1.65, 2.9],
        rotation: 90,
        estime: true,
        parties: [
          {
            forme: "boite",
            taille: [2.0, 1.06, 0.3],
            materiau: "granit",
            decalage: [0, 0.53, 0],
          },
          {
            forme: "boite",
            taille: [2.05, 0.04, 0.45],
            materiau: "bois-clair",
            decalage: [0, 1.08, -0.05],
          },
        ],
      },
      radiateur("radiateur-1", 3.1, 0.18, 0.75),
      radiateur("radiateur-2", 4.6, 0.18, 0.75),
      vantail("porte-chambre-brune", 6.44, 2.52, 0, "porte-noire"),
    ],
    lumieres: [
      {
        type: "spot",
        position: [1.0, 2.45, 2.6],
        intensite: 0.6,
        couleur: "#fff0dc",
      },
      {
        type: "spot",
        position: [3.4, 2.45, 2.2],
        intensite: 0.6,
        couleur: "#fff0dc",
      },
    ],
    vues: [
      {
        id: "sejour-fenetres",
        photo: ph("sejour-fenetres"),
        position: [3.4, 1.45, 4.5],
        cible: [3.6, 1.15, 0],
        fov: 50,
      },
      {
        id: "sejour-cuisine",
        photo: ph("sejour-cuisine"),
        position: [5.4, 1.45, 1.0],
        cible: [0, 1.0, 3.2],
        fov: 50,
      },
      {
        id: "sejour-porte-chambre",
        photo: ph("sejour-porte-chambre"),
        position: [2.2, 1.45, 0.6],
        cible: [6, 1.1, 3.6],
        fov: 50,
      },
      {
        id: "sejour-vers-entree",
        photo: ph("sejour-vers-entree"),
        position: [4.6, 1.45, 0.6],
        cible: [2.6, 1.1, 4.8],
        fov: 50,
      },
    ],
  },
];
