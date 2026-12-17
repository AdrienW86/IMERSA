import type { Materiau, Meuble, Piece } from "@/lib/maison/types";
import { EXT, INT, ph } from "./commun";

/**
 * Section « nuit » : fichier de l'agent de conception de cette section.
 * Il ne modifie que ce fichier ; les murs sont dans commun.ts.
 *
 * Toutes les cotes sont ESTIMÉES : cadrage des deux photos recalé par
 * calcul (coins de pièce, lignes de sol, plafond à 2,50 m), puis lecture
 * des fenêtres, radiateurs et pans de couleur sur la photo.
 *
 * Géométrie visée (voir « Demandes murs » du rapport de conception) :
 * - les deux chambres vont de x = XO à x = XE (façade est) ;
 * - chambre brune : z 0 → ZB, fenêtre nord collée à l'angle est ;
 * - chambre bleue : z ZB → ZS (≈ 2,8 m de large, ≈ 4,9 m de long),
 *   fenêtre sur le petit côté est, collée à l'angle nord.
 */
const XO = 5.6; // cloison ouest (séjour / dégagement)
const XE = 9.6; // façade est (axe du mur)
const ZB = 5.6; // cloison chambre brune / chambre bleue (axe)
const ZS = 7.4; // mur sud (axe)

// Faces intérieures des murs.
const fNord = EXT / 2; // chambre brune, mur de fenêtre
const fEst = XE - EXT / 2;
const fBleueNord = ZB + INT / 2;
const fSud = ZS - EXT / 2;
const fOuest = XO + INT / 2;

/** Fenêtres (doivent correspondre à commun.ts). */
const FEN_BRUNE = { x0: XE - 0.12 - 1.5, x1: XE - 0.12, allege: 0.88 };
const FEN_BLEUE = { z0: ZB + 0.1, z1: ZB + 1.6, allege: 0.95, haut: 2.37 };

/** Matériaux propres à la section (s'ajoutent à ceux de commun.ts). */
export const materiaux: Record<string, Materiau> = {
  // Stratifié beige-blanc chaud, lames courtes et étroites (≈ 10 cm).
  stratifie: {
    couleur: "#f7ecdc",
    rugosite: 0.45,
    texture: {
      url: "/maison/appartement/textures/parquet.jpg",
      tailleM: [0.4, 0.8],
    },
  },
  // Bleu pétrole / turquoise : sombre à contre-jour sur la photo de la
  // chambre, vif depuis le couloir ; valeur intermédiaire.
  "bleu-chambre": { couleur: "#1670a8", rugosite: 0.85 },
  "radiateur-beige": { couleur: "#efe6d2", rugosite: 0.4 },
  "tuyau-noir": { couleur: "#1a1816", rugosite: 0.5 },
  "tuyau-blanc": { couleur: "#e9e6df", rugosite: 0.5 },
  plinthe: { couleur: "#e8dfd0", rugosite: 0.6 },
  "tache-soleil": {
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
        materiau: "radiateur-beige",
        decalage: [0, yc, 0],
      },
      ...Array.from({ length: ailettes }, (_, i) => ({
        forme: "boite" as const,
        taille: [0.012, hauteur - 0.06, 0.012] as [number, number, number],
        materiau: "radiateur-beige",
        decalage: [
          -largeur / 2 + (i + 0.5) * (largeur / ailettes),
          yc,
          0.04,
        ] as [number, number, number],
      })),
    ],
  };
}

const xRadBrune = 10.22;

export const pieces: Piece[] = [
  {
    id: "chambre-brune",
    nom: "Chambre (mur brun)",
    contour: [
      [XO, 0],
      [XE, 0],
      [XE, ZB],
      [XO, ZB],
    ],
    sol: "stratifie",
    plafond: "plafond",
    meubles: [
      // Radiateur beige sous la partie droite de la fenêtre.
      radiateurAilettes("radiateur-ch1", xRadBrune, fNord + 0.07, 0.85, 0.7, 0.08),
      // Tuyau noir le long de la plinthe du mur brun, puis remontée.
      plaque(
        "tuyau-ch1",
        "Tuyau de chauffage",
        (fOuest + xRadBrune - 0.45) / 2,
        fNord + 0.03,
        [xRadBrune - 0.45 - fOuest, 0.025, 0.025],
        0.09,
        "tuyau-noir",
      ),
      plaque(
        "tuyau-ch1-montee",
        "Tuyau de chauffage",
        xRadBrune - 0.45,
        fNord + 0.03,
        [0.025, 0.2, 0.025],
        0.18,
        "tuyau-noir",
      ),
      // Plinthes claires (≈ 6 cm).
      plaque("plinthe-ch1-n", "Plinthe", (XO + XE) / 2, fNord + 0.006, [XE - XO, 0.06, 0.012], 0.03, "plinthe"),
      plaque("plinthe-ch1-e", "Plinthe", fEst - 0.006, ZB / 2, [ZB, 0.06, 0.012], 0.03, "plinthe", 90),
      // Deux taches de soleil franches au sol (les deux vantaux).
      plaque("soleil-ch1-a", "Tache de soleil", 9.13, 1.37, [0.42, 0.003, 0.58], 0.002, "tache-soleil", -25),
      plaque("soleil-ch1-b", "Tache de soleil", 9.66, 1.41, [0.5, 0.003, 0.8], 0.002, "tache-soleil", -25),
    ],
    lumieres: [
      { type: "plafonnier", position: [(XO + XE) / 2, 2.4, ZB / 2], intensite: 0.3 },
    ],
    vues: [
      {
        // Recalé : photo prise vers l'angle nord-est, inclinée vers le bas.
        id: "chambre-brune",
        photo: ph("chambre-brune"),
        position: [8.32, 1.23, 3.28],
        cible: [10.34, 0.68, 1.06],
        fov: 52,
      },
    ],
  },
  {
    id: "chambre-bleue",
    nom: "Chambre (mur bleu)",
    contour: [
      [XO, ZB],
      [XE, ZB],
      [XE, ZS],
      [XO, ZS],
    ],
    sol: "stratifie",
    plafond: "plafond",
    meubles: [
      // Bleu peint sur le mur de fenêtre : bande basse sur toute la largeur
      // (jusqu'à l'appui), et pan sol-plafond à droite de la fenêtre.
      plaque(
        "peinture-bleue-bande",
        "Peinture bleue (bande basse)",
        fEst - 0.005,
        (fBleueNord + fSud) / 2,
        [fSud - fBleueNord, FEN_BLEUE.allege, 0.01],
        FEN_BLEUE.allege / 2,
        "bleu-chambre",
        90,
      ),
      plaque(
        "peinture-bleue-pan",
        "Peinture bleue (pan à droite de la fenêtre)",
        fEst - 0.005,
        (FEN_BLEUE.z1 + fSud) / 2,
        [fSud - FEN_BLEUE.z1, 2.5 - FEN_BLEUE.allege, 0.01],
        (2.5 + FEN_BLEUE.allege) / 2,
        "bleu-chambre",
        90,
      ),
      // Radiateur beige sous la moitié gauche de la fenêtre.
      radiateurAilettes("radiateur-ch2", fEst - 0.05, ZB + 0.72, 0.83, 0.55, 0.12, -90),
      // Tuyau blanc horizontal sous le plafond le long du mur nord, qui
      // redescend dans l'angle à gauche de la fenêtre.
      plaque("tuyau-ch2", "Tuyau", (XO + fEst) / 2, fBleueNord + 0.03, [fEst - XO, 0.03, 0.03], 2.35, "tuyau-blanc"),
      plaque("tuyau-ch2-descente", "Tuyau", fEst - 0.03, fBleueNord + 0.03, [0.03, 2.35, 0.03], 1.175, "tuyau-blanc"),
      // Plinthes claires.
      plaque("plinthe-ch2-e", "Plinthe", fEst - 0.016, (ZB + ZS) / 2, [ZS - ZB, 0.06, 0.012], 0.03, "plinthe", 90),
      plaque("plinthe-ch2-n", "Plinthe", (XO + XE) / 2, fBleueNord + 0.006, [XE - XO, 0.06, 0.012], 0.03, "plinthe"),
      plaque("plinthe-ch2-s", "Plinthe", (XO + XE) / 2, fSud - 0.006, [XE - XO, 0.06, 0.012], 0.03, "plinthe"),
      {
        id: "suspension-boule",
        nom: "Suspension boule papier",
        position: [(XO + XE) / 2, (ZB + ZS) / 2],
        bloquant: false,
        estime: true,
        parties: [
          {
            forme: "sphere",
            rayon: 0.24,
            materiau: "laque-blanc",
            decalage: [0, 2.12, 0],
          },
        ],
      },
    ],
    lumieres: [
      { type: "plafonnier", position: [(XO + XE) / 2, 1.85, (ZB + ZS) / 2], intensite: 0.35 },
    ],
    vues: [
      {
        // Recalé : photo prise depuis la porte (angle sud-ouest), dans la
        // longueur de la pièce, vers la fenêtre est.
        id: "chambre-bleue",
        photo: ph("chambre-bleue"),
        position: [6.1, 1.39, 7.19],
        cible: [8.87, 0.94, 6.03],
        fov: 53.5,
      },
    ],
  },
];

