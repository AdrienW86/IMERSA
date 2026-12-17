import type { Materiau, Meuble, Mur, Piece } from "@/lib/maison/types";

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
    couleur: "#bdbab3",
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
  brun: { couleur: "#2a1208", rugosite: 0.85 },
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
  "faience-beige": { couleur: "#dccdb4", rugosite: 0.5 },
};

/**
 * Déplace des pièces d'un bloc (contour, meubles, lumières, vues). Sert quand
 * le plan d'ensemble bouge sans que la section ait à tout recalculer.
 */
export function translater(pieces: Piece[], dx: number, dz: number): Piece[] {
  return pieces.map((p) => ({
    ...p,
    contour: p.contour.map(([x, z]) => [x + dx, z + dz] as [number, number]),
    meubles: p.meubles?.map((m) => ({
      ...m,
      position: [m.position[0] + dx, m.position[1] + dz] as [number, number],
    })),
    lumieres: p.lumieres?.map((l) => ({
      ...l,
      position: [l.position[0] + dx, l.position[1], l.position[2] + dz] as [
        number,
        number,
        number,
      ],
    })),
    vues: p.vues?.map((v) => ({
      ...v,
      position: [v.position[0] + dx, v.position[1], v.position[2] + dz] as [
        number,
        number,
        number,
      ],
      cible: [v.cible[0] + dx, v.cible[1], v.cible[2] + dz] as [
        number,
        number,
        number,
      ],
    })),
  }));
}

/**
 * Plan d'ensemble (tour 1), réconcilié à partir des recalages photo des
 * sections jour et circulations. Tout est estimé.
 * - Séjour 5,6 × 7,75 m (x 0 → 5,6, z 0 → 7,75), alcôve cuisine à l'ouest
 *   (x −0,825 → 2,72, z 4,75 → 8,45).
 * - Chambre brune à l'est du séjour (x 5,6 → 9,6, z 0 → 5,6), porte depuis le séjour.
 * - Hall au sud du séjour (x 2,72 → 5,6, z 7,75 → 11,95), porte palière à l'est,
 *   placard sur le fond de la niche (z 11,95).
 * - Salle d'eau à l'ouest du hall (x 1,42 → 2,72, z 8,45 → 11,55).
 * - Petit dégagement (x 2,72 → 4,77, z 11,55 → 12,85), cellier à l'ouest,
 *   WC à l'est (x 4,77 → 6,1, z 11,95 → 13,55), chambre bleue au sud
 *   (x 2,72 → 5,87, z 12,85 → 17,75), fenêtre sur la façade sud.
 */
export const murs: Mur[] = [
  // Séjour
  mur(
    [0, 0],
    [5.6, 0],
    EXT,
    ["exterieur", "gris-sejour"],
    [
      {
        type: "fenetre",
        depuisA: 1.28,
        largeur: 3.42,
        hauteur: 1.5,
        allege: 0.94,
        vantaux: 6,
      },
    ],
  ),
  mur([0, 4.75], [0, 0], EXT, ["exterieur", "jour-blanc"]),
  mur([0, 4.75], [-0.825, 4.75], INT, ["jour-blanc", "exterieur"]),
  mur([-0.825, 4.75], [-0.825, 8.45], EXT, ["jour-blanc", "exterieur"]),
  mur([-0.825, 8.45], [1.42, 8.45], INT, ["jour-blanc", "exterieur"]),
  mur([1.42, 8.45], [2.72, 8.45], INT, ["jour-blanc", "faience-beige"]),
  mur([2.72, 8.45], [2.72, 7.75], INT, ["jour-blanc", "blanc"]),
  mur(
    [2.72, 7.75],
    [5.6, 7.75],
    INT,
    ["jour-gris-sud", "blanc"],
    [{ type: "passage", depuisA: 1.13, largeur: 1.5, hauteur: 2.1 }],
  ),
  mur([5.6, 0], [5.6, 5.6], INT, ["rose", "jour-blanc"], [porte(4.38, 0.77)]),
  mur([5.685, 5.6], [5.685, 7.75], EXT, ["exterieur", "jour-blanc"]),
  // Chambre brune
  mur(
    [5.6, 0],
    [9.6, 0],
    EXT,
    ["exterieur", "brun"],
    [
      {
        type: "fenetre",
        depuisA: 2.38,
        largeur: 1.5,
        hauteur: 1.42,
        allege: 0.88,
        vantaux: 2,
      },
    ],
  ),
  mur([9.6, 0], [9.6, 5.6], EXT, ["exterieur", "rose"]),
  mur([9.6, 5.6], [5.6, 5.6], EXT, ["exterieur", "rose"]),
  // Hall, porte palière à l'est
  mur(
    [5.6, 7.75],
    [5.6, 11.95],
    EXT,
    ["exterieur", "circ-gris-entree"],
    [porte(2.4, 0.93)],
  ),
  mur(
    [2.72, 8.45],
    [2.72, 11.55],
    INT,
    ["circ-blanc-ombre", "faience-beige"],
    [porte(1.18)],
  ),
  mur([2.72, 11.55], [3.87, 11.55], INT, ["blanc", "blanc"], [porte(0.07)]),
  mur([3.87, 11.55], [3.87, 11.95], INT, ["blanc", "blanc"]),
  mur([3.87, 11.95], [6.1, 11.95], INT, ["blanc", "blanc"]),
  // Salle d'eau
  mur([1.42, 11.55], [1.42, 8.45], EXT, ["exterieur", "faience-beige"]),
  // Dégagement, cellier, WC
  mur(
    [2.72, 11.55],
    [2.72, 12.85],
    INT,
    ["blanc", "circ-rose-cellier"],
    [porte(0.4)],
  ),
  mur([1.12, 11.55], [2.72, 11.55], INT, [
    "faience-beige",
    "circ-rose-cellier",
  ]),
  mur([1.12, 12.85], [1.12, 11.55], EXT, ["exterieur", "circ-rose-cellier"]),
  mur([2.72, 12.85], [1.12, 12.85], INT, ["blanc", "circ-rose-cellier"]),
  mur(
    [4.77, 11.95],
    [4.77, 12.85],
    INT,
    ["blanc", "blanc"],
    [porte(0.15, 0.63)],
  ),
  mur([6.1, 11.95], [6.1, 13.55], INT, ["exterieur", "blanc"]),
  // Chambre bleue (WC en encoche dans son angle nord-est)
  mur(
    [2.72, 12.85],
    [4.77, 12.85],
    INT,
    ["circ-gris-entree", "blanc"],
    [porte(0.1)],
  ),
  mur([4.77, 12.85], [4.77, 13.55], INT, ["blanc", "blanc"]),
  mur([4.77, 13.55], [6.1, 13.55], INT, ["blanc", "blanc"]),
  mur([2.72, 17.75], [2.72, 12.85], EXT, ["exterieur", "blanc"]),
  mur([5.87, 13.55], [5.87, 17.75], EXT, ["exterieur", "blanc"]),
  mur(
    [5.87, 17.75],
    [2.72, 17.75],
    EXT,
    ["exterieur", "blanc"],
    [
      {
        type: "fenetre",
        depuisA: 0.17,
        largeur: 1.58,
        hauteur: 1.47,
        allege: 0.95,
        vantaux: 2,
      },
    ],
  ),
];
