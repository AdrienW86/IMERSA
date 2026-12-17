import type { Materiau, Meuble, Piece } from "@/lib/maison/types";
import { EXT, INT, ph } from "./commun";

/**
 * Section « nuit » : fichier de l'agent de conception de cette section.
 * Il ne modifie que ce fichier ; les murs sont dans commun.ts.
 *
 * Coordonnées absolues du plan d'ensemble (voir le commentaire au-dessus de
 * `murs` dans commun.ts). Toutes les cotes sont ESTIMÉES : cadrage des deux
 * photos recalé par moindres carrés (coins de pièce, lignes de sol, bords de
 * fenêtre), puis radiateurs, tuyaux, pans de couleur et taches de soleil
 * relevés sur la photo par lancer de rayon depuis ce cadrage.
 *
 * - Chambre brune : x 5,6 → 9,6, z 0 → 5,6 (axes), fenêtre nord collée à
 *   l'angle est, porte depuis le séjour sur le mur x = 5,6.
 * - Chambre bleue : x 2,72 → 5,87, z 12,85 → 17,75 (axes), WC en encoche
 *   dans l'angle nord-est, porte au nord-ouest, fenêtre sud contre l'angle
 *   est. Murs est et ouest blancs ; le bleu est peint sur le mur sud.
 */

// Chambre brune (axes des murs).
const B_X0 = 5.6;
const B_X1 = 9.6;
const B_Z0 = 0;
const B_Z1 = 5.6;
// Faces intérieures.
const bNord = B_Z0 + EXT / 2;
const bEst = B_X1 - EXT / 2;
const bOuest = B_X0 + INT / 2;

// Chambre bleue (axes des murs).
const C_X0 = 2.72;
const C_X1 = 5.87;
const C_Z0 = 12.85;
const C_Z1 = 17.75;
const WC_X = 4.77; // encoche WC : x 4,77 → 5,87, z 12,85 → 13,55
const WC_Z = 13.55;
// Faces intérieures.
const cOuest = C_X0 + EXT / 2;
const cEst = C_X1 - EXT / 2;
const cSud = C_Z1 - EXT / 2;
const cEstNord = WC_Z + INT / 2; // début du mur est (sous l'encoche WC)

/** Fenêtre de la chambre bleue (doit correspondre à commun.ts). */
const FEN_BLEUE = { x0: C_X1 - 0.17 - 1.58, allege: 0.95 };

/** Matériaux propres à la section (s'ajoutent à ceux de commun.ts). */
export const materiaux: Record<string, Materiau> = {
  // Stratifié beige-blanc chaud, lames courtes et étroites (≈ 10 cm).
  "nuit-stratifie": {
    couleur: "#f7ecdc",
    rugosite: 0.45,
    texture: {
      url: "/maison/appartement/textures/parquet.jpg",
      tailleM: [0.4, 0.8],
    },
  },
  // Bleu pétrole / turquoise du mur sud de la chambre bleue.
  "nuit-bleu": { couleur: "#1670a8", rugosite: 0.85 },
  "nuit-radiateur-beige": { couleur: "#efe6d2", rugosite: 0.4 },
  "nuit-radiateur-blanc": { couleur: "#f1efe8", rugosite: 0.35 },
  "nuit-tuyau-noir": { couleur: "#1a1816", rugosite: 0.5 },
  "nuit-tuyau-blanc": { couleur: "#e9e6df", rugosite: 0.5 },
  "nuit-plinthe": { couleur: "#e8dfd0", rugosite: 0.6 },
  "nuit-tache-soleil": {
    couleur: "#fff6e4",
    rugosite: 0.9,
    emission: "#8a7a5c",
  },
};

/** Boîte non bloquante (peinture, tuyau, plinthe, tache de lumière). */
function plaque(
  id: string,
  nom: string,
  x: number,
  z: number,
  taille: [number, number, number],
  y: number,
  materiau: string,
  rotation = 0,
): Meuble {
  return {
    id,
    nom,
    position: [x, z],
    rotation,
    bloquant: false,
    estime: true,
    parties: [{ forme: "boite", taille, materiau, decalage: [0, y, 0] }],
  };
}

/** Radiateur à ailettes verticales, posé contre un mur (face locale +z). */
function radiateurAilettes(
  id: string,
  x: number,
  z: number,
  largeur: number,
  hauteur: number,
  bas: number,
  rotation = 0,
): Meuble {
  const yc = bas + hauteur / 2;
  const ailettes = Math.round(largeur / 0.05);
  return {
    id,
    nom: "Radiateur",
    position: [x, z],
    rotation,
    estime: true,
    parties: [
      {
        forme: "boite",
        taille: [largeur, hauteur, 0.07],
        materiau: "nuit-radiateur-beige",
        decalage: [0, yc, 0],
      },
      ...Array.from({ length: ailettes }, (_, i) => ({
        forme: "boite" as const,
        taille: [0.012, hauteur - 0.06, 0.012] as [number, number, number],
        materiau: "nuit-radiateur-beige",
        decalage: [
          -largeur / 2 + (i + 0.5) * (largeur / ailettes),
          yc,
          0.04,
        ] as [number, number, number],
      })),
    ],
  };
}

/**
 * Tache de soleil en parallélogramme au sol : bord proche parallèle au mur
 * de fenêtre (x0 → x1 à z = zA), côtés fuyant vers le sud-ouest (pente
 * dx/dz), jusqu'à z = zB. Découpée en tranches (une boîte ne peut pas être
 * cisaillée).
 */
function tacheSoleil(
  id: string,
  x0: number,
  x1: number,
  zA: number,
  zB: number,
  pente: number,
  tranches = 24,
): Meuble {
  const dz = (zB - zA) / tranches;
  return {
    id,
    nom: "Tache de soleil",
    position: [(x0 + x1) / 2, zA],
    bloquant: false,
    estime: true,
    parties: Array.from({ length: tranches }, (_, i) => {
      const zm = (i + 0.5) * dz;
      return {
        forme: "boite" as const,
        taille: [x1 - x0, 0.003, dz + 0.002] as [number, number, number],
        materiau: "nuit-tache-soleil",
        decalage: [pente * zm, 0.002, zm] as [number, number, number],
      };
    }),
  };
}

// Relevés photo chambre brune.
const RAD_BRUNE = { x: 8.8, largeur: 0.84, hauteur: 0.68, bas: 0.1 };
const xTuyauBrune = RAD_BRUNE.x - RAD_BRUNE.largeur / 2 - 0.03;
// Soleil sur la photo : lumière venant du nord-est (≈ 29° à l'est du nord,
// ≈ 35° de hauteur) ; taches à l'ouest-sud-ouest de la fenêtre.
const PENTE_SOLEIL = -0.554; // dx/dz = −tan 29°

export const pieces: Piece[] = [
  {
    id: "chambre-brune",
    nom: "Chambre (mur brun)",
    contour: [
      [B_X0, B_Z0],
      [B_X1, B_Z0],
      [B_X1, B_Z1],
      [B_X0, B_Z1],
    ],
    sol: "nuit-stratifie",
    plafond: "plafond",
    meubles: [
      // Radiateur beige à ailettes sous la fenêtre (x 8,38 → 9,22 relevé).
      radiateurAilettes(
        "radiateur-ch1",
        RAD_BRUNE.x,
        bNord + 0.05,
        RAD_BRUNE.largeur,
        RAD_BRUNE.hauteur,
        RAD_BRUNE.bas,
      ),
      // Tuyau noir le long du bas du mur brun, puis remontée au radiateur.
      plaque(
        "tuyau-ch1",
        "Tuyau de chauffage",
        (bOuest + xTuyauBrune) / 2,
        bNord + 0.03,
        [xTuyauBrune - bOuest, 0.025, 0.025],
        0.12,
        "nuit-tuyau-noir",
      ),
      plaque(
        "tuyau-ch1-montee",
        "Tuyau de chauffage",
        xTuyauBrune,
        bNord + 0.03,
        [0.025, 0.22, 0.025],
        0.22,
        "nuit-tuyau-noir",
      ),
      // Plinthes claires (≈ 6 cm) sur les murs vus.
      plaque("plinthe-ch1-n", "Plinthe", (bOuest + bEst) / 2, bNord + 0.006, [bEst - bOuest, 0.06, 0.012], 0.03, "nuit-plinthe"),
      plaque("plinthe-ch1-e", "Plinthe", bEst - 0.006, (B_Z0 + B_Z1) / 2, [B_Z1 - B_Z0 - EXT, 0.06, 0.012], 0.03, "nuit-plinthe", 90),
      // Deux taches de soleil (un vantail chacune), relevées au sol.
      tacheSoleil("soleil-ch1-a", 7.5, 7.99, 1.27, 2.92, PENTE_SOLEIL),
      tacheSoleil("soleil-ch1-b", 8.18, 8.66, 1.22, 2.9, PENTE_SOLEIL),
    ],
    lumieres: [
      { type: "plafonnier", position: [(B_X0 + B_X1) / 2, 2.4, (B_Z0 + B_Z1) / 2], intensite: 0.3 },
    ],
    vues: [
      {
        // Recalé (résidu ≈ 1 px) : photo prise depuis l'intérieur de la
        // pièce, à ≈ 1,1 m du mur du séjour et 2 m du mur sud, vers l'angle
        // nord-est. Pas depuis la porte (il faudrait une focale de 35°).
        id: "chambre-brune",
        photo: ph("chambre-brune"),
        position: [6.77, 1.36, 3.49],
        cible: [8.79, 0.73, 1.35],
        fov: 50.4,
      },
    ],
  },
  {
    id: "chambre-bleue",
    nom: "Chambre (mur bleu)",
    contour: [
      [C_X0, C_Z0],
      [WC_X, C_Z0],
      [WC_X, WC_Z],
      [C_X1, WC_Z],
      [C_X1, C_Z1],
      [C_X0, C_Z1],
    ],
    sol: "nuit-stratifie",
    plafond: "plafond",
    meubles: [
      // Bleu peint sur la face intérieure du mur sud : bande basse sur toute
      // la largeur (jusqu'à l'appui), et pan sol-plafond à droite (ouest) de
      // la fenêtre.
      plaque(
        "peinture-bleue-bande",
        "Peinture bleue (bande basse)",
        (cOuest + cEst) / 2,
        cSud - 0.005,
        [cEst - cOuest, FEN_BLEUE.allege, 0.01],
        FEN_BLEUE.allege / 2,
        "nuit-bleu",
      ),
      plaque(
        "peinture-bleue-pan",
        "Peinture bleue (pan à droite de la fenêtre)",
        (cOuest + FEN_BLEUE.x0) / 2,
        cSud - 0.005,
        [FEN_BLEUE.x0 - cOuest, 2.48 - FEN_BLEUE.allege, 0.01],
        (2.48 + FEN_BLEUE.allege) / 2,
        "nuit-bleu",
      ),
      // Radiateur blanc à panneau lisse sous la moitié est de la fenêtre
      // (x 4,54 → 5,42 relevé).
      {
        id: "radiateur-ch2",
        nom: "Radiateur",
        position: [4.98, cSud - 0.06],
        estime: true,
        parties: [
          {
            forme: "boite",
            taille: [0.87, 0.56, 0.08],
            materiau: "nuit-radiateur-blanc",
            decalage: [0, 0.1 + 0.28, 0],
          },
        ],
      },
      // Tuyau blanc sous le plafond le long du mur est, qui redescend dans
      // l'angle sud-est (à gauche de la fenêtre).
      plaque(
        "tuyau-ch2",
        "Tuyau",
        cEst - 0.03,
        (cEstNord + cSud) / 2,
        [0.03, 0.03, cSud - cEstNord],
        2.4,
        "nuit-tuyau-blanc",
      ),
      plaque("tuyau-ch2-descente", "Tuyau", cEst - 0.03, cSud - 0.03, [0.03, 2.2, 0.03], 1.3, "nuit-tuyau-blanc"),
      // Plinthes claires.
      plaque("plinthe-ch2-e", "Plinthe", cEst - 0.006, (cEstNord + cSud) / 2, [cSud - cEstNord, 0.06, 0.012], 0.03, "nuit-plinthe", 90),
      plaque("plinthe-ch2-o", "Plinthe", cOuest + 0.006, (C_Z0 + C_Z1) / 2, [C_Z1 - C_Z0 - EXT, 0.06, 0.012], 0.03, "nuit-plinthe", 90),
      plaque("plinthe-ch2-s", "Plinthe", (cOuest + cEst) / 2, cSud - 0.016, [cEst - cOuest, 0.06, 0.012], 0.03, "nuit-plinthe"),
      {
        id: "suspension-boule",
        nom: "Suspension boule papier",
        position: [4.17, 14.99],
        bloquant: false,
        estime: true,
        parties: [
          {
            forme: "sphere",
            rayon: 0.25,
            materiau: "laque-blanc",
            decalage: [0, 2.2, 0],
          },
          {
            forme: "cylindre",
            rayon: 0.004,
            hauteur: 0.05,
            materiau: "laque-blanc",
            decalage: [0, 2.475, 0],
          },
        ],
      },
    ],
    lumieres: [
      { type: "plafonnier", position: [4.17, 1.9, 14.99], intensite: 0.35 },
    ],
    vues: [
      {
        // Recalé (résidu ≈ 5 px) : photo prise sur le seuil de la porte nord
        // (x ≈ 3,05), dans la longueur de la pièce, vers la fenêtre sud.
        // Le meilleur ajustement libre place l'appareil 0,5 m plus au nord
        // (z ≈ 12,34, dans le dégagement) avec une focale de 50° ; sur le
        // seuil, la focale compense (55°).
        id: "chambre-bleue",
        photo: ph("chambre-bleue"),
        position: [3.05, 1.52, 12.9],
        cible: [4.26, 1.0, 15.6],
        fov: 55.2,
      },
    ],
  },
];
