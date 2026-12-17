import type { Materiau, Meuble, Piece } from "@/lib/maison/types";
import { ph, vantail } from "./commun";

/**
 * Section « jour » : fichier de l'agent de conception de cette section.
 * Il ne modifie que ce fichier ; les murs sont dans commun.ts.
 *
 * Recalage du tour 1 (toutes cotes ESTIMÉES, aucun plan coté) :
 * les quatre photos du séjour ont été recalées ensemble (focale commune
 * ≈ 520 px pour 640 × 480, soit un champ vertical ≈ 50°, hauteur sous
 * plafond 2,50 m, carreaux ≈ 33 cm vérifiés sur la vue vers l'entrée).
 * Résultat (faces intérieures) : séjour ≈ 5,45 m (est-ouest) × 7,60 m
 * (nord-sud) ; la cuisine, le long du mur ouest, se prolonge en alcôve
 * jusqu'à ≈ 8,30 m du mur des fenêtres.
 *
 * Repère du fichier = axes des murs demandés à l'orchestrateur :
 * façade nord z = 0 et mur ouest x = 0 (faces intérieures à 0,125),
 * cloison est x = 5,6, mur gris sud z = 7,75 (de x = 2,72 à 5,6),
 * alcôve cuisine : mur du fond en retrait (face intérieure x = -0,70,
 * axe -0,825) de z = 5,1 à 8,45, fermée au sud en z = 8,45 (x -0,825 → 2,72).
 */

/** Matériaux propres à la section (s'ajoutent à ceux de commun.ts). */
export const materiaux: Record<string, Materiau> = {
  // Gris moyen légèrement bleuté des murs nord et sud du séjour.
  "gris-sejour": { couleur: "#7b7f83", rugosite: 0.9 },
  // Crépi moucheté gris-beige du bar.
  "crepi-bar": { couleur: "#a39e95", rugosite: 0.97 },
  // Dessus sombre du bar et plan de travail de la cuisine.
  "plan-sombre": { couleur: "#3a3b3d", rugosite: 0.35 },
  // Radiateurs crème.
  "radiateur-creme": { couleur: "#ebe3cd", rugosite: 0.45 },
  // Crédence blanche (petits carreaux).
  credence: { couleur: "#f4f4f2", rugosite: 0.2 },
};

/** Face intérieure des murs nord et ouest (axes en 0, épaisseur 0,25). */
const F = 0.125;
/** Face intérieure du mur du fond de l'alcôve cuisine (en retrait de 0,8 m). */
const K = -0.7;

/** Radiateur crème ≈ 1,05 × 0,47 m, posé à 0,10 m du sol, contre le mur nord. */
function radiateurNord(id: string, x: number): Meuble {
  return {
    id,
    nom: "Radiateur",
    position: [x, F + 0.06],
    estime: true,
    parties: [
      {
        forme: "boite",
        taille: [1.05, 0.47, 0.1],
        materiau: "radiateur-creme",
        decalage: [0, 0.335, 0],
      },
    ],
  };
}

/** Petit carreau noir de la crédence (mur ouest). */
function carreauNoir(dz: number, y: number) {
  return {
    forme: "boite" as const,
    taille: [0.012, 0.1, 0.1] as [number, number, number],
    materiau: "noir-brillant",
    decalage: [-0.29, y, dz] as [number, number, number],
  };
}

export const pieces: Piece[] = [
  {
    id: "sejour",
    nom: "Séjour et cuisine ouverte",
    contour: [
      [0, 0],
      [5.6, 0],
      [5.6, 7.75],
      [2.72, 7.75],
      [2.72, 8.45],
      [-0.825, 8.45],
      [-0.825, 5.1],
      [0, 5.1],
    ],
    sol: "carrelage",
    plafond: "plafond",
    meubles: [
      // --- Cuisine le long du mur ouest (du nord au sud : colonne four,
      // plaque, évier, réfrigérateur dans l'angle sud-ouest de l'alcôve).
      {
        id: "four-colonne",
        nom: "Colonne four blanche",
        position: [K + 0.3, 5.42],
        estime: true,
        parties: [
          {
            forme: "boite",
            taille: [0.6, 1.45, 0.6],
            materiau: "laque-blanc",
            decalage: [0, 0.725, 0],
          },
          // Porte basse noire laquée.
          {
            forme: "boite",
            taille: [0.012, 0.68, 0.54],
            materiau: "noir-brillant",
            decalage: [0.305, 0.44, 0],
          },
          // Four encastré : façade inox, porte vitrée noire.
          {
            forme: "boite",
            taille: [0.012, 0.58, 0.54],
            materiau: "inox",
            decalage: [0.305, 1.08, 0],
          },
          {
            forme: "boite",
            taille: [0.016, 0.36, 0.44],
            materiau: "verre-noir",
            decalage: [0.308, 1.02, 0],
          },
          // Bandeau noir brillant en haut de colonne.
          {
            forme: "boite",
            taille: [0.62, 0.08, 0.6],
            materiau: "noir-brillant",
            decalage: [0.01, 1.41, 0],
          },
        ],
      },
      {
        id: "cuisine-bas",
        nom: "Meubles bas noirs laqués + plan de travail",
        position: [K + 0.29, 7.065],
        estime: true,
        parties: [
          {
            forme: "boite",
            taille: [0.58, 0.76, 2.69],
            materiau: "noir-brillant",
            decalage: [0, 0.5, 0],
          },
          // Socle en retrait (pieds).
          {
            forme: "boite",
            taille: [0.5, 0.12, 2.69],
            materiau: "verre-noir",
            decalage: [-0.04, 0.06, 0],
          },
          {
            forme: "boite",
            taille: [0.62, 0.035, 2.69],
            materiau: "plan-sombre",
            decalage: [0.02, 0.9, 0],
          },
          // Évier inox (côté réfrigérateur).
          {
            forme: "boite",
            taille: [0.45, 0.02, 0.8],
            materiau: "inox",
            decalage: [0.02, 0.925, 0.15],
          },
          // Plaque de cuisson vitrocéramique (côté colonne).
          {
            forme: "boite",
            taille: [0.5, 0.012, 0.58],
            materiau: "verre-noir",
            decalage: [0.02, 0.922, -0.77],
          },
        ],
      },
      {
        id: "credence",
        nom: "Crédence blanche à petits carreaux noirs",
        position: [K + 0.3, 7.065],
        bloquant: false,
        estime: true,
        parties: [
          {
            forme: "boite",
            taille: [0.01, 0.62, 2.69],
            materiau: "credence",
            decalage: [-0.295, 1.23, 0],
          },
          carreauNoir(-1.0, 1.42),
          carreauNoir(-0.55, 1.18),
          carreauNoir(-0.1, 1.42),
          carreauNoir(0.35, 1.2),
          carreauNoir(0.8, 1.4),
          carreauNoir(1.15, 1.15),
        ],
      },
      {
        id: "hotte",
        nom: "Hotte noire",
        position: [K + 0.25, 6.3],
        bloquant: false,
        estime: true,
        parties: [
          {
            forme: "boite",
            taille: [0.5, 0.1, 0.6],
            materiau: "noir-brillant",
            decalage: [0, 2.08, 0],
          },
        ],
      },
      {
        id: "etageres",
        nom: "Deux étagères noires",
        position: [K + 0.11, 7.4],
        bloquant: false,
        estime: true,
        parties: [
          {
            forme: "boite",
            taille: [0.22, 0.025, 0.7],
            materiau: "noir-brillant",
            decalage: [0, 1.64, 0],
          },
          {
            forme: "boite",
            taille: [0.22, 0.025, 0.7],
            materiau: "noir-brillant",
            decalage: [0, 1.87, 0],
          },
        ],
      },
      {
        id: "refrigerateur",
        nom: "Réfrigérateur blanc (contre le mur sud de l'alcôve, porte vers le nord)",
        position: [2.15, 8.09],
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
      // --- Bar (≈ 3,0 m nord-sud, 1,10 m de haut, 0,44 m de large) :
      // muret en crépi côté séjour (est) et bout nord, meubles noirs côté
      // cuisine (ouest), plateau bois à chant orangé, dessus sombre.
      {
        id: "bar",
        nom: "Bar",
        position: [2.745, 5.915],
        estime: true,
        parties: [
          {
            forme: "boite",
            taille: [0.14, 1.06, 3.0],
            materiau: "crepi-bar",
            decalage: [0.15, 0.53, 0],
          },
          {
            forme: "boite",
            taille: [0.44, 1.06, 0.14],
            materiau: "crepi-bar",
            decalage: [0, 0.53, -1.43],
          },
          {
            forme: "boite",
            taille: [0.3, 0.9, 2.86],
            materiau: "noir-brillant",
            decalage: [-0.07, 0.45, 0.07],
          },
          {
            forme: "boite",
            taille: [0.49, 0.04, 3.03],
            materiau: "bois-clair",
            decalage: [0, 1.08, -0.015],
          },
          {
            forme: "boite",
            taille: [0.45, 0.006, 2.99],
            materiau: "plan-sombre",
            decalage: [-0.01, 1.103, 0.005],
          },
        ],
      },
      radiateurNord("radiateur-1", 1.93),
      radiateurNord("radiateur-2", 3.98),
      // Vantail noir de la porte est (charnière côté sud), ouvert vers la chambre.
      vantail("porte-chambre-brune", 6.04, 5.12, 0, "porte-noire"),
    ],
    lumieres: [
      {
        type: "spot",
        position: [1.3, 2.45, 6.5],
        intensite: 0.6,
        couleur: "#fff0dc",
      },
      {
        type: "spot",
        position: [3.4, 2.45, 2.8],
        intensite: 0.6,
        couleur: "#fff0dc",
      },
      {
        type: "spot",
        position: [4.2, 2.45, 6.0],
        intensite: 0.5,
        couleur: "#fff0dc",
      },
    ],
    // Points de vue recalés conjointement sur les quatre photos
    // (focale ≈ 520 px → champ vertical ≈ 50°).
    vues: [
      {
        id: "sejour-fenetres",
        photo: ph("sejour-fenetres"),
        position: [4.23, 1.21, 6.34],
        cible: [3.2, 0.73, 2.5],
        fov: 50,
      },
      {
        id: "sejour-cuisine",
        photo: ph("sejour-cuisine"),
        position: [5.24, 1.07, 1.76],
        cible: [2.24, 0.48, 4.33],
        fov: 50,
      },
      {
        id: "sejour-porte-chambre",
        photo: ph("sejour-porte-chambre"),
        position: [1.02, 1.56, 1.25],
        cible: [4.07, 0.58, 3.65],
        fov: 50,
      },
      {
        id: "sejour-vers-entree",
        photo: ph("sejour-vers-entree"),
        position: [3.19, 1.2, 2.0],
        cible: [4.54, 0.63, 5.72],
        fov: 50,
      },
    ],
  },
];
