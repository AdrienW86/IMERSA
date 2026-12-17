import type { Materiau, Meuble, Piece } from "@/lib/maison/types";
import { ph } from "./commun";

/**
 * Section « eau » : fichier de l'agent de conception de cette section.
 * Il ne modifie que ce fichier ; les murs sont dans commun.ts.
 *
 * Toutes les cotes sont estimées d'après les photos salle-eau.jpg et wc.jpg
 * (carreaux de sol ≈ 33 cm, porte ≈ 204 cm).
 */

/** Matériaux propres à la section (s'ajoutent à ceux de commun.ts). */
export const materiaux: Record<string, Materiau> = {
  /** Vitrage de douche strié : blanc laiteux, translucide. */
  "verre-strie": { couleur: "#e9eef0", rugosite: 0.2, opacite: 0.38 },
  /** Fond de douche acrylique blanc. */
  acrylique: { couleur: "#f4f4f2", rugosite: 0.2 },
  /** Cadre aluminium laqué blanc des portes coulissantes. */
  "alu-blanc": { couleur: "#f2f2f0", rugosite: 0.35 },
  /** Carrelage mural beige de la crédence. */
  "credence-beige": { couleur: "#e3d3bb", rugosite: 0.3 },
  miroir: { couleur: "#b9c3c8", rugosite: 0.08 },
  reglette: { couleur: "#ffffff", rugosite: 0.4, emission: "#fff6e8" },
  /** Abattant bleu canard du WC. */
  "bleu-canard": { couleur: "#0e6e85", rugosite: 0.25 },
  /** Plinthes carrelées. */
  plinthe: { couleur: "#e4e2de", rugosite: 0.4 },
  chrome: { couleur: "#b4b8bc", rugosite: 0.2, metal: 0.3 },
};

// ---------------------------------------------------------------------------
// Salle d'eau : x 3,6 → 4,9 ; z 5,8 → 7,4 (cloisons de 8 cm : intérieur
// x 3,64 → 4,86 ; z 5,84 → 7,275 côté façade de 25 cm).
// Vue depuis la porte (nord), regard vers le sud : à gauche (est) le
// meuble-vasque puis les deux colonnes, au fond la cabine de douche.
// ---------------------------------------------------------------------------

const FOND_SDE = 7.275; // nu intérieur du mur de façade sud (EXT 25 cm)

/** Colonne de rangement ouverte (face ouverte vers le nord, -z local). */
function colonne(id: string, x: number, z: number): Meuble {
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
    position: [x, z],
    estime: true,
    parties: [
      // Joues, dos, dessus.
      { forme: "boite", taille: [e, Hc, P], materiau: "laque-blanc", decalage: [-L / 2 + e / 2, Hc / 2, 0] },
      { forme: "boite", taille: [e, Hc, P], materiau: "laque-blanc", decalage: [L / 2 - e / 2, Hc / 2, 0] },
      { forme: "boite", taille: [L, Hc, 0.006], materiau: "laque-blanc", decalage: [0, Hc / 2, P / 2 - 0.003] },
      { forme: "boite", taille: [L, e, P], materiau: "laque-blanc", decalage: [0, Hc - e / 2, 0] },
      ...etageres,
    ],
  };
}

/** Cabine de douche : bac, fond acrylique, cadre alu blanc, vitrages striés. */
const douche: Meuble = {
  id: "douche",
  nom: "Cabine de douche",
  // Emprise x 3,64 → 4,46 ; z 6,52 → 7,275.
  position: [4.05, 6.9],
  estime: true,
  bloquant: true,
  parties: (() => {
    const L = 0.82; // largeur (x)
    const P = 0.755; // profondeur (z)
    const Hd = 1.95;
    const avant = -P / 2; // face nord
    const parts: Meuble["parties"] = [
      // Bac.
      { forme: "boite", taille: [L, 0.14, P], materiau: "acrylique", decalage: [0, 0.07, 0] },
      // Fond acrylique (dos sud) et joue ouest, contre les murs.
      { forme: "boite", taille: [L, Hd - 0.14, 0.02], materiau: "acrylique", decalage: [0, 0.14 + (Hd - 0.14) / 2, P / 2 - 0.01] },
      { forme: "boite", taille: [0.02, Hd - 0.14, P], materiau: "acrylique", decalage: [-L / 2 + 0.01, 0.14 + (Hd - 0.14) / 2, 0] },
      // Tablettes moulées dans l'angle du fond.
      { forme: "boite", taille: [0.3, 0.025, 0.12], materiau: "acrylique", decalage: [-0.2, 1.3, P / 2 - 0.08] },
      { forme: "boite", taille: [0.3, 0.025, 0.12], materiau: "acrylique", decalage: [-0.2, 1.6, P / 2 - 0.08] },
      // Mitigeur et flexible.
      { forme: "boite", taille: [0.16, 0.05, 0.05], materiau: "chrome", decalage: [0.05, 1.05, P / 2 - 0.045] },
      { forme: "cylindre", rayon: 0.008, hauteur: 0.75, materiau: "chrome", decalage: [0.05, 0.68, P / 2 - 0.05] },
      // Cadre alu blanc : montants d'angle et traverse haute, face avant.
      { forme: "boite", taille: [0.035, Hd - 0.14, 0.035], materiau: "alu-blanc", decalage: [L / 2 - 0.018, 0.14 + (Hd - 0.14) / 2, avant + 0.018] },
      { forme: "boite", taille: [0.035, Hd - 0.14, 0.035], materiau: "alu-blanc", decalage: [-L / 2 + 0.018, 0.14 + (Hd - 0.14) / 2, avant + 0.018] },
      { forme: "boite", taille: [L, 0.05, 0.06], materiau: "alu-blanc", decalage: [0, Hd - 0.025, avant + 0.03] },
      { forme: "boite", taille: [L, 0.03, 0.06], materiau: "alu-blanc", decalage: [0, 0.155, avant + 0.03] },
      // Montant et traverse haute de la joue vitrée est (côté colonnes).
      { forme: "boite", taille: [0.035, Hd - 0.14, 0.035], materiau: "alu-blanc", decalage: [L / 2 - 0.018, 0.14 + (Hd - 0.14) / 2, P / 2 - 0.018] },
      { forme: "boite", taille: [0.04, 0.05, P], materiau: "alu-blanc", decalage: [L / 2 - 0.02, Hd - 0.025, 0] },
      // Joue vitrée est.
      { forme: "boite", taille: [0.006, Hd - 0.2, P - 0.07], materiau: "verre-strie", decalage: [L / 2 - 0.02, 0.14 + (Hd - 0.2) / 2, 0] },
    ];
    // Deux portes coulissantes (rails décalés), chacune avec un montant
    // vertical blanc côté poignée et des stries horizontales.
    for (const [cx, dz] of [
      [-0.19, 0.012],
      [0.19, 0.04],
    ] as const) {
      const lp = 0.43;
      const hp = Hd - 0.2;
      parts.push(
        { forme: "boite", taille: [lp, hp, 0.006], materiau: "verre-strie", decalage: [cx, 0.17 + hp / 2, avant + dz] },
        { forme: "boite", taille: [0.03, hp, 0.02], materiau: "alu-blanc", decalage: [cx + (cx < 0 ? lp / 2 - 0.015 : -lp / 2 + 0.015), 0.17 + hp / 2, avant + dz] },
      );
      // Stries horizontales sur le bas et le haut du vitrage.
      for (let i = 0; i < 14; i++) {
        const y = 0.4 + i * 0.1;
        if (y > 1.25 && y < 1.45) continue;
        parts.push({ forme: "boite", taille: [lp - 0.04, 0.008, 0.002], materiau: "laque-blanc", decalage: [cx, y, avant + dz - 0.005] });
      }
    }
    return parts;
  })(),
};

const meubleVasque: Meuble = {
  id: "lavabo",
  nom: "Meuble-vasque",
  // Contre le mur est (x 4,86), façade vers l'ouest.
  position: [4.635, 6.2],
  rotation: -90,
  estime: true,
  parties: [
    // Caisson (largeur 0,60 le long du mur, profondeur 0,45).
    { forme: "boite", taille: [0.58, 0.78, 0.42], materiau: "laque-blanc", decalage: [0, 0.39, -0.01] },
    // Plan-vasque en céramique, débordant.
    { forme: "boite", taille: [0.62, 0.1, 0.46], materiau: "laque-blanc", decalage: [0, 0.83, 0] },
    { forme: "boite", taille: [0.42, 0.02, 0.28], materiau: "acrylique", decalage: [0, 0.885, 0.02] },
    // Mitigeur.
    { forme: "cylindre", rayon: 0.02, hauteur: 0.16, materiau: "chrome", decalage: [0, 0.96, -0.17] },
    // Crédence carrelée beige, miroir et réglette lumineuse (contre le mur).
    { forme: "boite", taille: [0.66, 0.5, 0.01], materiau: "credence-beige", decalage: [0, 1.13, -0.22] },
    { forme: "boite", taille: [0.5, 0.62, 0.015], materiau: "miroir", decalage: [0, 1.62, -0.215] },
    { forme: "boite", taille: [0.45, 0.06, 0.07], materiau: "reglette", decalage: [0, 2.0, -0.19] },
  ],
};

// ---------------------------------------------------------------------------
// WC : x 4,9 → 6 ; z 5,8 → 7,4 (intérieur x 4,94 → 5,96 ; z 5,84 → 7,275).
// Vue depuis la porte : à droite (ouest) un coffrage de gaine blanc qui
// avance de ≈ 0,28 m ; au fond la cuvette, l'étagère et la trappe.
// ---------------------------------------------------------------------------

const FOND_WC = 7.275;
const OUEST_WC = 4.94;
const EST_WC = 5.96;

const coffrage: Meuble = {
  id: "coffrage-wc",
  nom: "Coffrage de gaine",
  // Le long du mur ouest, de l'entrée jusqu'à ≈ 0,4 m du fond.
  position: [OUEST_WC + 0.14, 6.37],
  estime: true,
  bloquant: true,
  parties: [{ forme: "boite", taille: [0.28, 2.5, 1.06], materiau: "blanc", decalage: [0, 1.25, 0] }],
};

const cuvette: Meuble = {
  id: "cuvette",
  nom: "WC",
  // Emprise ≈ 0,36 × 0,65, dos contre le mur du fond.
  position: [5.6, FOND_WC - 0.325],
  estime: true,
  parties: [
    // Pied (local +z = sud, côté mur).
    { forme: "boite", taille: [0.2, 0.3, 0.32], materiau: "laque-blanc", decalage: [0, 0.15, 0.03] },
    // Cuvette.
    { forme: "cylindre", rayon: 0.18, hauteur: 0.12, materiau: "laque-blanc", decalage: [0, 0.34, -0.1] },
    { forme: "boite", taille: [0.36, 0.12, 0.2], materiau: "laque-blanc", decalage: [0, 0.34, 0.06] },
    // Petit réservoir bas.
    { forme: "boite", taille: [0.36, 0.3, 0.15], materiau: "laque-blanc", decalage: [0, 0.55, 0.245] },
    // Abattant ouvert, bleu canard, appuyé contre le réservoir.
    { forme: "boite", taille: [0.36, 0.44, 0.03], materiau: "bleu-canard", decalage: [0, 0.63, 0.155] },
    // Anneau de lunette.
    { forme: "boite", taille: [0.34, 0.02, 0.36], materiau: "laque-blanc", decalage: [0, 0.41, -0.06] },
  ],
};

const etagereWc: Meuble = {
  id: "etagere-wc",
  nom: "Étagère et trappe",
  position: [(OUEST_WC + EST_WC) / 2, FOND_WC],
  bloquant: false,
  estime: true,
  parties: [
    // Tablette blanche ≈ 0,25 m de profondeur vers 2,0 m.
    { forme: "boite", taille: [1.0, 0.02, 0.25], materiau: "laque-blanc", decalage: [0, 2.0, -0.125] },
    // Deux équerres.
    { forme: "boite", taille: [0.02, 0.2, 0.18], materiau: "laque-blanc", decalage: [-0.18, 1.89, -0.09] },
    { forme: "boite", taille: [0.02, 0.2, 0.18], materiau: "laque-blanc", decalage: [0.18, 1.89, -0.09] },
    // Trappe de visite ≈ 0,55 × 0,70, entre 1,1 et 1,8 m.
    { forme: "boite", taille: [0.55, 0.7, 0.012], materiau: "laque-blanc", decalage: [0.2, 1.45, -0.006] },
  ],
};

/** Plinthes carrelées ≈ 8 cm sur le pourtour visible du WC. */
const plinthesWc: Meuble = {
  id: "plinthes-wc",
  nom: "Plinthes",
  position: [0, 0],
  bloquant: false,
  estime: true,
  parties: [
    { forme: "boite", taille: [1.02, 0.08, 0.01], materiau: "plinthe", decalage: [(OUEST_WC + EST_WC) / 2, 0.04, FOND_WC - 0.005] },
    { forme: "boite", taille: [0.01, 0.08, 1.43], materiau: "plinthe", decalage: [EST_WC - 0.005, 0.04, 6.56] },
    { forme: "boite", taille: [0.01, 0.08, 0.38], materiau: "plinthe", decalage: [OUEST_WC + 0.285, 0.04, 7.09] },
  ],
};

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
      douche,
      colonne("colonne-1", 4.56, 6.64),
      colonne("colonne-2", 4.765, 6.64),
      meubleVasque,
    ],
    lumieres: [
      { type: "plafonnier", position: [4.25, 2.4, 6.5], intensite: 1.6 },
      // Réglette au-dessus du miroir.
      { type: "lampe", position: [4.7, 2.0, 6.2], intensite: 0.4, portee: 2 },
    ],
    vues: [
      {
        // Depuis le couloir, dans l'embrasure, chambranle ouest au bord droit.
        id: "salle-eau",
        photo: ph("salle-eau"),
        position: [4.05, 1.5, 5.2],
        cible: [4.4, 1.05, FOND_SDE],
        fov: 68,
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
    meubles: [coffrage, cuvette, etagereWc, plinthesWc],
    lumieres: [{ type: "plafonnier", position: [5.55, 2.4, 6.7], intensite: 4 }],
    vues: [
      {
        // Depuis le couloir, décalé vers la charnière (ouest) ; chambranle
        // est (côté gâche) au bord gauche.
        id: "wc",
        photo: ph("wc"),
        position: [5.4, 1.5, 5.45],
        cible: [5.75, 0.9, FOND_WC],
        fov: 72,
      },
    ],
  },
];
