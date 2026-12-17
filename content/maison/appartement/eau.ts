import type { Materiau, Meuble, Piece } from "@/lib/maison/types";
import { ph } from "./commun";

/**
 * Section « eau » : fichier de l'agent de conception de cette section.
 * Il ne modifie que ce fichier ; les murs sont dans commun.ts.
 *
 * Coordonnées ABSOLUES dans le plan d'ensemble de commun.ts (tour 2).
 * Toutes les cotes sont estimées d'après les photos salle-eau.jpg et wc.jpg
 * (carreaux de sol ≈ 33 cm, porte ≈ 204 cm).
 */

/** Matériaux propres à la section (préfixés « eau- »). */
export const materiaux: Record<string, Materiau> = {
  /** Vitrage de douche strié : blanc laiteux, translucide. */
  "eau-verre-strie": { couleur: "#e9eef0", rugosite: 0.2, opacite: 0.38 },
  /** Fond de douche acrylique blanc. */
  "eau-acrylique": { couleur: "#f4f4f2", rugosite: 0.2 },
  /** Cadre aluminium laqué blanc des portes coulissantes. */
  "eau-alu-blanc": { couleur: "#f2f2f0", rugosite: 0.35 },
  /** Carrelage mural beige de la crédence. */
  "eau-credence-beige": { couleur: "#e3d3bb", rugosite: 0.3 },
  "eau-miroir": { couleur: "#b9c3c8", rugosite: 0.08, metal: 0.4 },
  "eau-reglette": { couleur: "#ffffff", rugosite: 0.4, emission: "#fff6e8" },
  /** Abattant bleu canard du WC. */
  "eau-bleu-canard": { couleur: "#0e6e85", rugosite: 0.25 },
  /** Plinthes carrelées. */
  "eau-plinthe": { couleur: "#e4e2de", rugosite: 0.4 },
  "eau-chrome": { couleur: "#b4b8bc", rugosite: 0.2, metal: 0.6 },
  /** Patère turquoise au-dessus du miroir. */
  "eau-turquoise": { couleur: "#3aa6a6", rugosite: 0.4 },
};

// ---------------------------------------------------------------------------
// Salle d'eau : axes x 1,42 → 2,72 ; z 8,45 → 11,55.
// Nus intérieurs : ouest 1,545 (façade 25 cm), est 2,68, nord 8,49, sud 11,51.
// Porte sur le mur est (z 9,63 → 10,46), fermée dans le modèle (circulations).
// La photo, prise depuis l'embrasure, regarde vers le nord-ouest :
// - au fond à droite, la cabine de douche dans l'angle nord-ouest, façade
//   coulissante tournée vers le sud, joue vitrée côté est ;
// - à gauche, contre le mur ouest : deux colonnes ouvertes (face vers l'est),
//   puis le meuble-vasque avec crédence, miroir et réglette.
// Le tiers sud de la pièce (z > 10,3) n'est pas visible : rien n'y est posé.
// ---------------------------------------------------------------------------

const SDE_O = 1.545;
const SDE_E = 2.68;
const SDE_N = 8.49;
const SDE_S = 11.51;
const DOUCHE_L = 0.8; // largeur (x)
const DOUCHE_P = 0.8; // profondeur (z)
const DOUCHE_AV = SDE_N + DOUCHE_P; // façade coulissante, z 9,29

/** Colonne de rangement ouverte : dos à l'ouest (contre le mur), face à l'est. */
function colonne(id: string, z: number): Meuble {
  const L = 0.2;
  const P = 0.2;
  const Hc = 1.9;
  const e = 0.016;
  const etageres = Array.from({ length: 10 }, (_, i) => ({
    forme: "boite" as const,
    taille: [L - 2 * e, e, P - e] as [number, number, number],
    materiau: "laque-blanc",
    decalage: [0, 0.06 + i * 0.205, e / 2] as [number, number, number],
  }));
  return {
    id,
    nom: "Colonne de rangement",
    position: [SDE_O + 0.1, z],
    // Local +z (dos) → ouest ; face ouverte (−z local) → est.
    rotation: -90,
    estime: true,
    parties: [
      { forme: "boite", taille: [e, Hc, P], materiau: "laque-blanc", decalage: [-L / 2 + e / 2, Hc / 2, 0] },
      { forme: "boite", taille: [e, Hc, P], materiau: "laque-blanc", decalage: [L / 2 - e / 2, Hc / 2, 0] },
      { forme: "boite", taille: [L, Hc, 0.006], materiau: "laque-blanc", decalage: [0, Hc / 2, P / 2 - 0.003] },
      { forme: "boite", taille: [L, e, P], materiau: "laque-blanc", decalage: [0, Hc - e / 2, 0] },
      ...etageres,
    ],
  };
}

/**
 * Cabine de douche dans l'angle nord-ouest (x 1,545 → 2,345 ; z 8,49 → 9,29).
 * Repère local = repère du plan (pas de rotation) : façade au sud (+z),
 * fond acrylique au nord, joue acrylique à l'ouest, joue vitrée à l'est.
 */
const douche: Meuble = {
  id: "douche",
  nom: "Cabine de douche",
  position: [SDE_O + DOUCHE_L / 2, SDE_N + DOUCHE_P / 2],
  estime: true,
  bloquant: true,
  parties: (() => {
    const L = DOUCHE_L;
    const P = DOUCHE_P;
    const Hd = 1.95;
    const hb = 0.14; // bac
    const av = P / 2; // façade (sud)
    const h = Hd - hb;
    const parts: Meuble["parties"] = [
      // Bac.
      { forme: "boite", taille: [L, hb, P], materiau: "eau-acrylique", decalage: [0, hb / 2, 0] },
      // Fond acrylique (nord) et joue ouest, contre les murs.
      { forme: "boite", taille: [L, h, 0.02], materiau: "eau-acrylique", decalage: [0, hb + h / 2, -P / 2 + 0.01] },
      { forme: "boite", taille: [0.02, h, P], materiau: "eau-acrylique", decalage: [-L / 2 + 0.01, hb + h / 2, 0] },
      // Tablettes moulées sur le fond, côté est (photo : à droite du fond).
      { forme: "boite", taille: [0.28, 0.025, 0.1], materiau: "eau-acrylique", decalage: [0.18, 1.35, -P / 2 + 0.07] },
      { forme: "boite", taille: [0.28, 0.025, 0.1], materiau: "eau-acrylique", decalage: [0.18, 1.62, -P / 2 + 0.07] },
      // Mitigeur sous les tablettes, flexible et pommeau posé au fond du bac.
      { forme: "boite", taille: [0.16, 0.05, 0.05], materiau: "eau-chrome", decalage: [0.12, 1.1, -P / 2 + 0.045] },
      { forme: "cylindre", rayon: 0.008, hauteur: 0.8, materiau: "eau-chrome", decalage: [0.06, 0.62, -P / 2 + 0.06] },
      { forme: "cylindre", rayon: 0.035, hauteur: 0.04, materiau: "eau-chrome", decalage: [0.1, hb + 0.02, -0.05] },
      // Support de pommeau en haut du fond.
      { forme: "cylindre", rayon: 0.025, hauteur: 0.04, materiau: "eau-chrome", decalage: [0.12, 1.85, -P / 2 + 0.04] },
      // Cadre alu blanc : montants d'angle et traverses de la façade.
      { forme: "boite", taille: [0.035, h, 0.035], materiau: "eau-alu-blanc", decalage: [L / 2 - 0.018, hb + h / 2, av - 0.018] },
      { forme: "boite", taille: [0.035, h, 0.035], materiau: "eau-alu-blanc", decalage: [-L / 2 + 0.018, hb + h / 2, av - 0.018] },
      { forme: "boite", taille: [L, 0.05, 0.06], materiau: "eau-alu-blanc", decalage: [0, Hd - 0.025, av - 0.03] },
      { forme: "boite", taille: [L, 0.03, 0.06], materiau: "eau-alu-blanc", decalage: [0, hb + 0.015, av - 0.03] },
      // Joue vitrée est : montant contre le mur nord et traverse haute.
      { forme: "boite", taille: [0.035, h, 0.035], materiau: "eau-alu-blanc", decalage: [L / 2 - 0.018, hb + h / 2, -P / 2 + 0.018] },
      { forme: "boite", taille: [0.04, 0.05, P], materiau: "eau-alu-blanc", decalage: [L / 2 - 0.02, Hd - 0.025, 0] },
      { forme: "boite", taille: [0.006, h - 0.06, P - 0.07], materiau: "eau-verre-strie", decalage: [L / 2 - 0.02, hb + (h - 0.06) / 2, 0] },
    ];
    // Deux portes coulissantes (rails décalés), montant blanc côté poignée,
    // stries horizontales sauf une bande claire vers 1,3–1,45 m.
    for (const [cx, dz] of [
      [-0.19, -0.012],
      [0.19, -0.04],
    ] as const) {
      const lp = 0.42;
      const hp = Hd - 0.2;
      parts.push(
        { forme: "boite", taille: [lp, hp, 0.006], materiau: "eau-verre-strie", decalage: [cx, 0.17 + hp / 2, av + dz] },
        { forme: "boite", taille: [0.03, hp, 0.02], materiau: "eau-alu-blanc", decalage: [cx + (cx < 0 ? lp / 2 - 0.015 : -lp / 2 + 0.015), 0.17 + hp / 2, av + dz] },
      );
      for (let i = 0; i < 14; i++) {
        const y = 0.4 + i * 0.1;
        if (y > 1.25 && y < 1.45) continue;
        parts.push({ forme: "boite", taille: [lp - 0.04, 0.008, 0.002], materiau: "laque-blanc", decalage: [cx, y, av + dz + 0.005] });
      }
    }
    return parts;
  })(),
};

/** Meuble-vasque contre le mur ouest, façade vers l'est (z 9,81 → 10,41). */
const VASQUE_Z = DOUCHE_AV + 0.4 + 0.12 + 0.3; // 12 cm de jour après les colonnes
const meubleVasque: Meuble = {
  id: "lavabo",
  nom: "Meuble-vasque",
  position: [SDE_O + 0.225, VASQUE_Z],
  // Local −z (mur) → ouest ; façade (+z local) → est.
  rotation: 90,
  estime: true,
  parties: [
    // Caisson 0,60 × 0,45, porte unique avec bouton.
    { forme: "boite", taille: [0.58, 0.78, 0.42], materiau: "laque-blanc", decalage: [0, 0.39, -0.01] },
    { forme: "cylindre", rayon: 0.012, hauteur: 0.02, materiau: "eau-chrome", decalage: [-0.2, 0.55, 0.21] },
    // Plan-vasque en céramique, débordant, avec cuve.
    { forme: "boite", taille: [0.62, 0.1, 0.46], materiau: "laque-blanc", decalage: [0, 0.83, 0] },
    { forme: "boite", taille: [0.42, 0.02, 0.28], materiau: "eau-acrylique", decalage: [0, 0.885, 0.02] },
    // Mitigeur (bec vers l'est).
    { forme: "cylindre", rayon: 0.02, hauteur: 0.16, materiau: "eau-chrome", decalage: [0, 0.96, -0.17] },
    { forme: "boite", taille: [0.03, 0.03, 0.1], materiau: "eau-chrome", decalage: [0, 1.03, -0.12] },
    // Crédence carrelée beige, miroir, réglette lumineuse, patère.
    { forme: "boite", taille: [0.66, 0.5, 0.01], materiau: "eau-credence-beige", decalage: [0, 1.13, -0.22] },
    { forme: "boite", taille: [0.5, 0.62, 0.015], materiau: "eau-miroir", decalage: [0, 1.62, -0.215] },
    { forme: "boite", taille: [0.45, 0.06, 0.07], materiau: "eau-reglette", decalage: [0.04, 2.0, -0.19] },
    { forme: "boite", taille: [0.14, 0.025, 0.03], materiau: "eau-turquoise", decalage: [0.02, 1.85, -0.2] },
  ],
};

/** Plinthes carrelées sur le pourtour visible de la salle d'eau. */
const plinthesSde: Meuble = {
  id: "plinthes-salle-eau",
  nom: "Plinthes",
  position: [0, 0],
  bloquant: false,
  estime: true,
  parties: [
    // Mur ouest, au sud du meuble-vasque.
    { forme: "boite", taille: [0.01, 0.08, SDE_S - (VASQUE_Z + 0.3)], materiau: "eau-plinthe", decalage: [SDE_O + 0.005, 0.04, (SDE_S + VASQUE_Z + 0.3) / 2] },
    // Mur sud.
    { forme: "boite", taille: [SDE_E - SDE_O, 0.08, 0.01], materiau: "eau-plinthe", decalage: [(SDE_O + SDE_E) / 2, 0.04, SDE_S - 0.005] },
  ],
};

// ---------------------------------------------------------------------------
// WC : axes x 4,77 → 5,87 ; z 11,95 → 13,55.
// Nus intérieurs : ouest 4,81, est 5,745 (façade), nord 11,99, sud 13,51.
// Porte sur le mur ouest (z 12,1 → 12,73), depuis le dégagement.
// La photo, prise du dégagement par la porte, regarde vers le sud-est :
// - à gauche le chambranle nord (charnières) ;
// - au fond (mur est) la cuvette, l'étagère sur équerres et la trappe ;
// - à droite un coffrage blanc le long du mur sud, qui avance de ≈ 0,36 m
//   et s'arrête ≈ 0,45 m avant le mur du fond (petit renfoncement visible).
// ---------------------------------------------------------------------------

const WC_O = 4.81;
const WC_E = 5.745;
const WC_N = 11.99;
const WC_S = 13.51;
const COFFRAGE_FIN = 5.3; // extrémité est du coffrage
const COFFRAGE_FACE = 13.15; // face nord du coffrage
const CUVETTE_Z = 12.85;

const coffrage: Meuble = {
  id: "coffrage-wc",
  nom: "Coffrage de gaine",
  position: [(WC_O + COFFRAGE_FIN) / 2, (COFFRAGE_FACE + WC_S) / 2],
  estime: true,
  bloquant: true,
  parties: [
    { forme: "boite", taille: [COFFRAGE_FIN - WC_O, 2.5, WC_S - COFFRAGE_FACE], materiau: "blanc", decalage: [0, 1.25, 0] },
  ],
};

/** Cuvette au sol, dos au mur est ; local −z = face avant tournée vers l'ouest. */
const cuvette: Meuble = {
  id: "cuvette",
  nom: "WC",
  position: [WC_E - 0.325, CUVETTE_Z],
  // Local +z (côté mur) → est.
  rotation: 90,
  estime: true,
  parties: [
    // Pied.
    { forme: "boite", taille: [0.2, 0.3, 0.32], materiau: "laque-blanc", decalage: [0, 0.15, 0.03] },
    // Cuvette.
    { forme: "cylindre", rayon: 0.18, hauteur: 0.12, materiau: "laque-blanc", decalage: [0, 0.34, -0.1] },
    { forme: "boite", taille: [0.36, 0.12, 0.2], materiau: "laque-blanc", decalage: [0, 0.34, 0.06] },
    // Petit réservoir bas et tuyau d'alimentation.
    { forme: "boite", taille: [0.36, 0.3, 0.15], materiau: "laque-blanc", decalage: [0, 0.55, 0.245] },
    { forme: "cylindre", rayon: 0.04, hauteur: 0.02, materiau: "eau-chrome", decalage: [-0.22, 0.78, 0.29] },
    // Abattant ouvert, bleu canard, appuyé contre le réservoir.
    { forme: "boite", taille: [0.36, 0.44, 0.03], materiau: "eau-bleu-canard", decalage: [0, 0.63, 0.155] },
    // Lunette relevée (anneau) devant l'abattant.
    { forme: "boite", taille: [0.34, 0.4, 0.02], materiau: "eau-bleu-canard", decalage: [0, 0.62, 0.13] },
  ],
};

/** Étagère sur deux équerres (≈ 2,0 m) et trappe de visite, sur le mur est. */
const etagereWc: Meuble = {
  id: "etagere-wc",
  nom: "Étagère et trappe",
  position: [WC_E, 0],
  bloquant: false,
  estime: true,
  parties: [
    // Tablette ≈ 0,25 m de profondeur, de l'angle nord jusqu'au renfoncement.
    { forme: "boite", taille: [0.25, 0.02, 1.25], materiau: "laque-blanc", decalage: [-0.125, 2.0, WC_N + 0.625] },
    // Deux équerres.
    { forme: "boite", taille: [0.18, 0.2, 0.02], materiau: "laque-blanc", decalage: [-0.09, 1.89, 12.5] },
    { forme: "boite", taille: [0.18, 0.2, 0.02], materiau: "laque-blanc", decalage: [-0.09, 1.89, 12.9] },
    // Trappe de visite ≈ 0,55 × 0,70, entre 1,1 et 1,8 m.
    { forme: "boite", taille: [0.012, 0.7, 0.55], materiau: "laque-blanc", decalage: [-0.006, 1.45, CUVETTE_Z - 0.15] },
  ],
};

/** Plinthes carrelées ≈ 8 cm. */
const plinthesWc: Meuble = {
  id: "plinthes-wc",
  nom: "Plinthes",
  position: [0, 0],
  bloquant: false,
  estime: true,
  parties: [
    // Mur du fond (est).
    { forme: "boite", taille: [0.01, 0.08, WC_S - WC_N], materiau: "eau-plinthe", decalage: [WC_E - 0.005, 0.04, (WC_N + WC_S) / 2] },
    // Mur nord.
    { forme: "boite", taille: [WC_E - WC_O, 0.08, 0.01], materiau: "eau-plinthe", decalage: [(WC_O + WC_E) / 2, 0.04, WC_N + 0.005] },
    // Face du coffrage, puis renfoncement (mur sud et bout du coffrage).
    { forme: "boite", taille: [COFFRAGE_FIN - WC_O, 0.08, 0.01], materiau: "eau-plinthe", decalage: [(WC_O + COFFRAGE_FIN) / 2, 0.04, COFFRAGE_FACE - 0.005] },
    { forme: "boite", taille: [WC_E - COFFRAGE_FIN, 0.08, 0.01], materiau: "eau-plinthe", decalage: [(COFFRAGE_FIN + WC_E) / 2, 0.04, WC_S - 0.005] },
    { forme: "boite", taille: [0.01, 0.08, WC_S - COFFRAGE_FACE], materiau: "eau-plinthe", decalage: [COFFRAGE_FIN + 0.005, 0.04, (COFFRAGE_FACE + WC_S) / 2] },
  ],
};

export const pieces: Piece[] = [
  {
    id: "salle-eau",
    nom: "Salle d’eau",
    contour: [
      [1.42, 8.45],
      [2.72, 8.45],
      [2.72, 11.55],
      [1.42, 11.55],
    ],
    sol: "carrelage",
    plafond: "plafond",
    meubles: [
      douche,
      colonne("colonne-1", DOUCHE_AV + 0.1),
      colonne("colonne-2", DOUCHE_AV + 0.3),
      meubleVasque,
      plinthesSde,
    ],
    lumieres: [
      { type: "plafonnier", position: [2.1, 2.4, 9.9], intensite: 1.6 },
      // Réglette au-dessus du miroir.
      { type: "lampe", position: [SDE_O + 0.2, 2.0, VASQUE_Z], intensite: 0.4, portee: 2 },
    ],
    vues: [
      {
        // Juste derrière le vantail fermé (modélisé dans l'embrasure par la
        // section circulations), regard vers le nord-ouest.
        id: "salle-eau",
        photo: ph("salle-eau"),
        position: [2.64, 1.5, 10.4],
        cible: [1.75, 1.05, 9.25],
        fov: 76,
      },
    ],
  },
  {
    id: "wc",
    nom: "WC",
    contour: [
      [4.77, 11.95],
      [5.87, 11.95],
      [5.87, 13.55],
      [4.77, 13.55],
    ],
    sol: "carrelage",
    plafond: "plafond",
    meubles: [coffrage, cuvette, etagereWc, plinthesWc],
    lumieres: [{ type: "plafonnier", position: [5.3, 2.4, 12.6], intensite: 4 }],
    vues: [
      {
        // Dans le dégagement, ≈ 35 cm devant la porte, au droit du chambranle
        // nord, regard vers le sud-est.
        id: "wc",
        photo: ph("wc"),
        position: [4.42, 1.5, 12.0],
        cible: [5.6, 0.85, 13.1],
        fov: 68,
      },
    ],
  },
];
