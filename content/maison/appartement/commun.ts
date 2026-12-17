import type { Materiau, Meuble, Mur } from "@/lib/maison/types";

/**
 * Appartement T3 en étage (photos fournies le 17/12/2026).
 *
 * AUCUN PLAN COTÉ : toutes les cotes sont ESTIMÉES d'après les photos
 * (carreaux de sol d'environ 33 cm, portes standard de 83 cm, radiateurs,
 * menuiseries). L'agencement entre les pièces est une hypothèse déduite de
 * l'enchaînement des vues ; il sera corrigé dès qu'un croquis ou des mesures
 * seront fournis.
 *
 * Repère : nord = mur des fenêtres du séjour (z = 0), x vers l'est.
 */

export const EXT = 0.25; // murs de façade
export const INT = 0.08; // cloisons
export const H = 2.5;

export const ph = (n: string) => `/maison/appartement/photos/${n}.jpg`;

/** Cloison simple entre deux points, toutes ouvertures « estimées ». */
export function mur(
  a: [number, number],
  b: [number, number],
  ep: number,
  faces: [string, string],
  ouvertures: Mur["ouvertures"] = [],
): Mur {
  return {
    a,
    b,
    epaisseur: ep,
    faceGauche: faces[0],
    faceDroite: faces[1],
    ouvertures: ouvertures.map((o) => ({ ...o, estime: true })),
    estime: true,
  };
}

export const porte = (depuisA: number, largeur = 0.83) => ({
  type: "porte" as const,
  depuisA,
  largeur,
  hauteur: 2.04,
});

/** Vantail de porte, ouvert à 90° le long du mur (non bloquant). */
export function vantail(
  id: string,
  x: number,
  z: number,
  rot: number,
  materiau: string,
): Meuble {
  return {
    id,
    nom: "Porte",
    position: [x, z],
    rotation: rot,
    bloquant: false,
    estime: true,
    parties: [
      {
        forme: "boite",
        taille: [0.8, 2.02, 0.04],
        materiau,
        decalage: [0, 1.01, 0],
      },
    ],
  };
}

export function radiateur(
  id: string,
  x: number,
  z: number,
  largeur: number,
  rot = 0,
): Meuble {
  return {
    id,
    nom: "Radiateur",
    position: [x, z],
    rotation: rot,
    estime: true,
    parties: [
      {
        forme: "boite",
        taille: [largeur, 0.5, 0.09],
        materiau: "laque-blanc",
        decalage: [0, 0.42, 0],
      },
    ],
  };
}

/** Matériaux partagés. Une section peut ajouter les siens dans son fichier. */
export const materiaux: Record<string, Materiau> = {
  carrelage: {
    couleur: "#ffffff",
    rugosite: 0.35,
    texture: {
      url: "/maison/appartement/textures/carrelage.jpg",
      tailleM: [0.66, 0.66],
    },
  },
  parquet: {
    couleur: "#ffffff",
    rugosite: 0.55,
    texture: {
      url: "/maison/appartement/textures/parquet.jpg",
      tailleM: [0.76, 1.52],
    },
  },
  blanc: { couleur: "#ebe8e2", rugosite: 0.92 },
  gris: { couleur: "#6e6c68", rugosite: 0.9 },
  plafond: { couleur: "#f1f0ec", rugosite: 0.95 },
  bleu: { couleur: "#1f7aa6", rugosite: 0.85 },
  brun: { couleur: "#4b2c1b", rugosite: 0.85 },
  rose: { couleur: "#d4b7a3", rugosite: 0.9 },
  faience: { couleur: "#eef0f0", rugosite: 0.25 },
  exterieur: { couleur: "#c9c4ba", rugosite: 0.95 },
  granit: { couleur: "#aaa7a1", rugosite: 0.7 },
  "bois-clair": { couleur: "#c08e58", rugosite: 0.5 },
  "noir-brillant": { couleur: "#0f0f10", rugosite: 0.12, metal: 0.1 },
  "laque-blanc": { couleur: "#f3f3f1", rugosite: 0.3 },
  inox: { couleur: "#b9bcbf", rugosite: 0.3, metal: 1 },
  "verre-noir": { couleur: "#141618", rugosite: 0.08 },
  "porte-noire": { couleur: "#171717", rugosite: 0.4 },
  "porte-bleue": { couleur: "#3f5a7a", rugosite: 0.45 },
  "porte-grise": { couleur: "#3a3e44", rugosite: 0.45 },
  placard: { couleur: "#efebe2", rugosite: 0.5 },
};

/** Murs et cloisons de tout le logement (propriété de l’orchestrateur). */
export const murs: Mur[] = [
  // --- Façade nord : séjour (fenêtre 4 vantaux) puis chambre brune.
  mur(
    [0, 0],
    [6, 0],
    EXT,
    ["exterieur", "gris"],
    [
      {
        type: "fenetre",
        depuisA: 2.4,
        largeur: 2.8,
        hauteur: 1.3,
        allege: 0.95,
        vantaux: 4,
      },
    ],
  ),
  mur(
    [6, 0],
    [9.4, 0],
    EXT,
    ["exterieur", "brun"],
    [
      {
        type: "fenetre",
        depuisA: 1.1,
        largeur: 1.2,
        hauteur: 1.3,
        allege: 0.95,
      },
    ],
  ),
  // --- Façade est : chambre brune puis chambre bleue.
  mur([9.4, 0], [9.4, 3.8], EXT, ["exterieur", "rose"]),
  mur(
    [9.4, 3.8],
    [9.4, 7.4],
    EXT,
    ["exterieur", "bleu"],
    [
      {
        type: "fenetre",
        depuisA: 1.2,
        largeur: 1.2,
        hauteur: 1.3,
        allege: 0.95,
      },
    ],
  ),
  // --- Fond sud et ouest (mitoyens / palier).
  mur([9.4, 7.4], [3.6, 7.4], EXT, ["exterieur", "blanc"]),
  mur([3.6, 7.4], [3.6, 6.6], EXT, ["exterieur", "blanc"]),
  mur([3.6, 6.6], [0, 6.6], EXT, ["exterieur", "gris"], [porte(1.0, 0.9)]),
  mur([0, 6.6], [0, 0], EXT, ["exterieur", "blanc"]),

  // --- Cloisons intérieures.
  // Séjour / chambre brune (porte noire au milieu du mur blanc).
  mur([6, 0], [6, 4.8], INT, ["rose", "blanc"], [porte(2.5)]),
  // Séjour / entrée et dégagement : mur gris percé d'un large passage.
  mur(
    [0, 4.8],
    [6, 4.8],
    INT,
    ["gris", "blanc"],
    [{ type: "passage", depuisA: 2.0, largeur: 1.25, hauteur: 2.1 }],
  ),
  // Chambre brune / chambre bleue.
  mur([6, 3.8], [9.4, 3.8], INT, ["rose", "bleu"]),
  // Dégagement / chambre bleue (porte au bout du couloir).
  mur([6, 4.8], [6, 7.4], INT, ["bleu", "blanc"], [porte(0.1)]),
  // Cellier (angle sud-ouest), porte depuis l'entrée.
  mur([1.6, 4.8], [1.6, 6.6], INT, ["gris", "rose"], [porte(0.5, 0.73)]),
  // Dégagement / salle d'eau et WC.
  mur(
    [3.6, 5.8],
    [6, 5.8],
    INT,
    ["blanc", "faience"],
    [porte(0.3, 0.73), porte(1.45, 0.63)],
  ),
  // Salle d'eau / WC.
  mur([4.9, 5.8], [4.9, 7.4], INT, ["blanc", "faience"]),
];
