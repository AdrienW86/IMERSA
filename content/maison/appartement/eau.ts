import type { Materiau, Meuble, Piece } from "@/lib/maison/types";
import { ph } from "./commun";

/**
 * Section « eau » : fichier de l'agent de conception de cette section.
 * Il ne modifie que ce fichier ; les murs sont dans commun.ts.
 *
 * Coordonnées ABSOLUES dans le plan d'ensemble de commun.ts.
 * Toutes les cotes sont estimées d'après les photos salle-eau.jpg et wc.jpg
 * (carreaux de sol ≈ 33 cm, porte ≈ 204 cm). Les deux photos semblent prises
 * au grand-angle : les champs de vision des points de vue sont larges.
 */

type Partie = Meuble["parties"][number];

/** Matériaux propres à la section (préfixés « eau- »). */
export const materiaux: Record<string, Materiau> = {
  /** Vitrage de douche strié : blanc laiteux, translucide. */
  "eau-verre-strie": { couleur: "#e9eef0", rugosite: 0.2, opacite: 0.38 },
  /** Fond de douche acrylique blanc. */
  "eau-acrylique": { couleur: "#f4f4f2", rugosite: 0.2 },
  /** Tablier du receveur, un peu plus soutenu pour se détacher du sol. */
  "eau-receveur": { couleur: "#eae9e5", rugosite: 0.25 },
  /** Ombre portée sous les tablettes moulées et joint du receveur. */
  "eau-ombre": { couleur: "#b8b8b2", rugosite: 0.6 },
  /** Céramique blanche de la vasque et de la cuvette. */
  "eau-ceramique": { couleur: "#f6f6f4", rugosite: 0.15 },
  /** Fond de cuve (ombre légère dans la céramique). */
  "eau-cuve": { couleur: "#d9dcdc", rugosite: 0.2 },
  /** Cadre aluminium laqué blanc des portes coulissantes. */
  "eau-alu-blanc": { couleur: "#f2f2f0", rugosite: 0.35 },
  /** Joints de la faïence beige. */
  "eau-joint": { couleur: "#f3eee6", rugosite: 0.6 },
  /** Miroir : reflète surtout la faïence beige et le mur clair d'en face. */
  "eau-miroir": { couleur: "#cfd2cf", rugosite: 0.12, metal: 0.15 },
  "eau-reglette": { couleur: "#ffffff", rugosite: 0.4, emission: "#fff6e8" },
  /** Abattant bleu canard du WC (dessus), et dessous plus clair. */
  "eau-bleu-canard": { couleur: "#0e6e85", rugosite: 0.25 },
  "eau-bleu-clair": { couleur: "#1f93a8", rugosite: 0.25 },
  /** Plinthes carrelées. */
  "eau-plinthe": { couleur: "#e4e2de", rugosite: 0.4 },
  /** Chromes : clairs et peu métalliques pour ne pas virer au noir sans reflets. */
  "eau-chrome": { couleur: "#d4d8db", rugosite: 0.18, metal: 0.25 },
  /** Équerres métalliques grises de l'étagère du WC. */
  "eau-equerre": { couleur: "#a3a7aa", rugosite: 0.35, metal: 0.2 },
  /** Bordure de la trappe de visite (léger relief ombré). */
  "eau-trappe-bord": { couleur: "#d3d1cb", rugosite: 0.6 },
  /** Patère turquoise au-dessus du miroir. */
  "eau-turquoise": { couleur: "#3aa6a6", rugosite: 0.4 },
};

/**
 * Ovale vertical (plan local x-y) approché par des tranches horizontales :
 * largeur `l`, hauteur `h`, épaisseur `e` (selon z local), centre `c`.
 */
function ovale(l: number, h: number, e: number, c: [number, number, number], materiau: string, n = 24): Partie[] {
  const dy = h / n;
  return Array.from({ length: n }, (_, i) => {
    const t = (i + 0.5) / n * 2 - 1; // −1 → 1
    const w = l * Math.sqrt(Math.max(0, 1 - t * t * 0.96));
    return {
      forme: "boite" as const,
      taille: [w, dy + 0.001, e] as [number, number, number],
      materiau,
      decalage: [c[0], c[1] + t * (h / 2), c[2]] as [number, number, number],
    };
  });
}

// ---------------------------------------------------------------------------
// Salle d'eau : axes x 1,42 → 2,72 ; z 8,45 → 11,55.
// Nus intérieurs : ouest 1,545 (façade 25 cm), est 2,68, nord 8,49, sud 11,51.
// Porte sur le mur est (z 9,63 → 10,46), fermée dans le modèle (circulations).
// La photo, prise depuis l'embrasure, regarde vers le nord-ouest :
// - au fond à droite, la cabine de douche 90 × 90 dans l'angle nord-ouest,
//   façade coulissante tournée vers le sud, joue vitrée côté est ;
// - à gauche, contre le mur ouest : deux colonnes ouvertes (face vers l'est),
//   puis un petit meuble-vasque (50 × 30) avec crédence, miroir et réglette.
// Le tiers sud de la pièce (z > 10,3) n'est pas visible : rien n'y est posé.
// ---------------------------------------------------------------------------

const SDE_O = 1.545;
const SDE_E = 2.68;
const SDE_N = 8.49;
const SDE_S = 11.51;
const DOUCHE_L = 0.9; // largeur (x)
const DOUCHE_P = 0.9; // profondeur (z)
const DOUCHE_AV = SDE_N + DOUCHE_P; // façade coulissante, z 9,39
const COL_L = 0.18; // largeur d'une colonne (selon z)
const COL_P = 0.2; // profondeur (selon x)

/** Colonne de rangement ouverte : dos à l'ouest (contre le mur), face à l'est. */
function colonne(id: string, z: number): Meuble {
  const L = COL_L;
  const P = COL_P;
  const Hc = 1.97;
  const e = 0.016;
  const etageres = Array.from({ length: 10 }, (_, i) => ({
    forme: "boite" as const,
    taille: [L - 2 * e, e, P - e] as [number, number, number],
    materiau: "laque-blanc",
    decalage: [0, 0.06 + i * 0.21, e / 2] as [number, number, number],
  }));
  return {
    id,
    nom: "Colonne de rangement",
    position: [SDE_O + P / 2, z],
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

/** Flexible de douche : chapelet de petites sphères le long d'une ligne brisée. */
function flexible(points: [number, number, number][], pas = 0.025): Partie[] {
  const parts: Partie[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b] = [points[i], points[i + 1]];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const n = Math.max(1, Math.round(d / pas));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      parts.push({
        forme: "sphere",
        rayon: 0.009,
        materiau: "eau-chrome",
        decalage: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
      });
    }
  }
  return parts;
}

/**
 * Cabine de douche dans l'angle nord-ouest (x 1,545 → 2,445 ; z 8,49 → 9,39).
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
    const hb = 0.16; // receveur
    const av = P / 2; // façade (sud)
    const fond = -P / 2;
    const h = Hd - hb;
    const parts: Partie[] = [
      // Receveur et son tablier avant, bien visible sous les portes.
      { forme: "boite", taille: [L, hb, P], materiau: "eau-acrylique", decalage: [0, hb / 2, 0] },
      { forme: "boite", taille: [L, hb, 0.03], materiau: "eau-receveur", decalage: [0, hb / 2, av + 0.015] },
      { forme: "boite", taille: [L, 0.012, 0.034], materiau: "eau-ombre", decalage: [0, 0.006, av + 0.016] },
      // Fond plat du receveur, légèrement grisé, et bonde.
      { forme: "boite", taille: [L - 0.08, 0.004, P - 0.1], materiau: "eau-cuve", decalage: [0, hb + 0.002, 0] },
      { forme: "cylindre", rayon: 0.035, hauteur: 0.006, materiau: "eau-chrome", decalage: [0.05, hb + 0.004, 0.05] },
      // Fond acrylique (nord) et joue ouest, contre les murs.
      { forme: "boite", taille: [L, h, 0.02], materiau: "eau-acrylique", decalage: [0, hb + h / 2, fond + 0.01] },
      { forme: "boite", taille: [0.02, h, P], materiau: "eau-acrylique", decalage: [-L / 2 + 0.01, hb + h / 2, 0] },
      // Deux tablettes moulées au fond (≈ 1,52 et 1,82 m), avec leur ombre.
      { forme: "boite", taille: [0.3, 0.03, 0.12], materiau: "eau-acrylique", decalage: [0, 1.52, fond + 0.08] },
      { forme: "boite", taille: [0.3, 0.025, 0.004], materiau: "eau-ombre", decalage: [0, 1.49, fond + 0.022] },
      { forme: "boite", taille: [0.3, 0.03, 0.12], materiau: "eau-acrylique", decalage: [0, 1.82, fond + 0.08] },
      { forme: "boite", taille: [0.3, 0.025, 0.004], materiau: "eau-ombre", decalage: [0, 1.79, fond + 0.022] },
      // Mitigeur chromé (corps horizontal, deux manettes, sortie vers le bas).
      { forme: "boite", taille: [0.2, 0.05, 0.06], materiau: "eau-chrome", decalage: [0.02, 1.08, fond + 0.05] },
      { forme: "cylindre", rayon: 0.028, hauteur: 0.07, materiau: "eau-chrome", decalage: [-0.09, 1.08, fond + 0.06] },
      { forme: "cylindre", rayon: 0.028, hauteur: 0.07, materiau: "eau-chrome", decalage: [0.13, 1.08, fond + 0.06] },
      { forme: "boite", taille: [0.03, 0.04, 0.09], materiau: "eau-chrome", decalage: [-0.06, 1.13, fond + 0.08] },
      { forme: "cylindre", rayon: 0.014, hauteur: 0.05, materiau: "eau-chrome", decalage: [0.02, 1.035, fond + 0.06] },
      // Flexible : descend du mitigeur, boucle au fond du bac, remonte à la douchette.
      ...flexible([
        [0.02, 1.01, fond + 0.06],
        [0.0, 0.75, fond + 0.1],
        [-0.04, 0.45, fond + 0.16],
        [-0.05, 0.22, fond + 0.3],
        [-0.02, hb + 0.02, fond + 0.42],
        [0.06, hb + 0.02, fond + 0.5],
      ]),
      // Douchette posée au fond du bac (manche + tête).
      { forme: "boite", taille: [0.14, 0.03, 0.035], materiau: "eau-chrome", decalage: [0.12, hb + 0.02, fond + 0.52] },
      { forme: "cylindre", rayon: 0.045, hauteur: 0.035, materiau: "eau-chrome", decalage: [0.22, hb + 0.02, fond + 0.53] },
      // Support de douchette en haut du fond et aérateur au plafond de la cabine.
      { forme: "cylindre", rayon: 0.025, hauteur: 0.04, materiau: "eau-chrome", decalage: [0.18, 1.88, fond + 0.04] },
      // Cadre alu blanc : montants d'angle et traverses de la façade.
      { forme: "boite", taille: [0.04, h, 0.04], materiau: "eau-alu-blanc", decalage: [L / 2 - 0.02, hb + h / 2, av - 0.02] },
      { forme: "boite", taille: [0.035, h, 0.035], materiau: "eau-alu-blanc", decalage: [-L / 2 + 0.018, hb + h / 2, av - 0.018] },
      { forme: "boite", taille: [L, 0.05, 0.06], materiau: "eau-alu-blanc", decalage: [0, Hd - 0.025, av - 0.03] },
      { forme: "boite", taille: [L, 0.03, 0.06], materiau: "eau-alu-blanc", decalage: [0, hb + 0.015, av - 0.03] },
      // Joue vitrée est : montant contre le mur nord et traverse haute.
      { forme: "boite", taille: [0.035, h, 0.035], materiau: "eau-alu-blanc", decalage: [L / 2 - 0.018, hb + h / 2, fond + 0.018] },
      { forme: "boite", taille: [0.04, 0.05, P], materiau: "eau-alu-blanc", decalage: [L / 2 - 0.02, Hd - 0.025, 0] },
      { forme: "boite", taille: [0.006, h - 0.06, P - 0.07], materiau: "eau-verre-strie", decalage: [L / 2 - 0.02, hb + (h - 0.06) / 2, 0] },
    ];
    // Deux portes coulissantes (rails décalés), montant blanc côté poignée,
    // stries horizontales sauf une bande claire vers 1,3–1,45 m.
    for (const [cx, dz] of [
      [-0.21, -0.012],
      [0.21, -0.04],
    ] as const) {
      const lp = 0.47;
      const hp = Hd - 0.22;
      parts.push(
        { forme: "boite", taille: [lp, hp, 0.006], materiau: "eau-verre-strie", decalage: [cx, 0.19 + hp / 2, av + dz] },
        { forme: "boite", taille: [0.03, hp, 0.02], materiau: "eau-alu-blanc", decalage: [cx + (cx < 0 ? lp / 2 - 0.015 : -lp / 2 + 0.015), 0.19 + hp / 2, av + dz] },
      );
      for (let i = 0; i < 14; i++) {
        const y = 0.42 + i * 0.1;
        if (y > 1.25 && y < 1.45) continue;
        parts.push({ forme: "boite", taille: [lp - 0.04, 0.008, 0.002], materiau: "laque-blanc", decalage: [cx, y, av + dz + 0.005] });
      }
    }
    return parts;
  })(),
};

/**
 * Petit meuble-vasque contre le mur ouest, façade vers l'est :
 * 50 cm de large (z 9,77 → 10,27), plan de 30 cm de profondeur.
 */
const VASQUE_Z0 = DOUCHE_AV + 2 * COL_L + 0.02; // 2 cm après les colonnes
const VASQUE_L = 0.5;
const VASQUE_P = 0.3;
const VASQUE_Z = VASQUE_Z0 + VASQUE_L / 2;
const PLAN_H = 0.88;
const meubleVasque: Meuble = {
  id: "lavabo",
  nom: "Meuble-vasque",
  position: [SDE_O + VASQUE_P / 2, VASQUE_Z],
  // Local −z (mur) → ouest ; façade (+z local) → est ; local +x → nord.
  rotation: 90,
  estime: true,
  parties: (() => {
    const mur = -VASQUE_P / 2;
    const parts: Partie[] = [
      // Caisson à une porte, en retrait de 4 cm sous le plan.
      { forme: "boite", taille: [0.46, 0.08, 0.24], materiau: "eau-ombre", decalage: [0, 0.04, mur + 0.12] },
      { forme: "boite", taille: [0.48, PLAN_H - 0.14, 0.26], materiau: "laque-blanc", decalage: [0, 0.08 + (PLAN_H - 0.14) / 2, mur + 0.13] },
      { forme: "boite", taille: [0.004, PLAN_H - 0.2, 0.004], materiau: "eau-ombre", decalage: [0.2, 0.11 + (PLAN_H - 0.2) / 2, mur + 0.261] },
      { forme: "cylindre", rayon: 0.012, hauteur: 0.02, materiau: "eau-chrome", decalage: [-0.16, 0.55, mur + 0.27] },
      // Plan-vasque céramique : arrière droit, avant arrondi débordant.
      { forme: "boite", taille: [VASQUE_L, 0.07, 0.16], materiau: "eau-ceramique", decalage: [0, PLAN_H - 0.035, mur + 0.08] },
      { forme: "cylindre", rayon: VASQUE_L / 2, hauteur: 0.07, materiau: "eau-ceramique", decalage: [0, PLAN_H - 0.035, mur + VASQUE_P + 0.03 - VASQUE_L / 2] },
      // Cuve (ombre claire) et dosseret arrière.
      { forme: "cylindre", rayon: 0.16, hauteur: 0.004, materiau: "eau-cuve", decalage: [0, PLAN_H + 0.001, mur + 0.17] },
      { forme: "boite", taille: [VASQUE_L, 0.04, 0.05], materiau: "eau-ceramique", decalage: [0, PLAN_H + 0.02, mur + 0.025] },
      // Mitigeur (bec vers l'est).
      { forme: "cylindre", rayon: 0.018, hauteur: 0.12, materiau: "eau-chrome", decalage: [0, PLAN_H + 0.08, mur + 0.03] },
      { forme: "boite", taille: [0.03, 0.025, 0.1], materiau: "eau-chrome", decalage: [0, PLAN_H + 0.13, mur + 0.08] },
      // Miroir (1,20 → 1,75 m) à chant blanc, réglette lumineuse au-dessus.
      { forme: "boite", taille: [0.46, 0.55, 0.02], materiau: "eau-miroir", decalage: [-0.02, 1.475, mur + 0.012] },
      { forme: "boite", taille: [0.03, 0.55, 0.03], materiau: "laque-blanc", decalage: [0.22, 1.475, mur + 0.015] },
      { forme: "boite", taille: [0.42, 0.05, 0.07], materiau: "eau-reglette", decalage: [-0.04, 1.87, mur + 0.035] },
      { forme: "boite", taille: [0.14, 0.025, 0.03], materiau: "eau-turquoise", decalage: [-0.05, 1.63, mur + 0.03] },
    ];
    // Crédence : joints clairs de la faïence beige (carreaux ≈ 15 cm) entre le
    // plan et le miroir ; la faïence elle-même est la face du mur (commun.ts).
    for (let i = 0; i <= 2; i++) {
      parts.push({ forme: "boite", taille: [0.6, 0.005, 0.004], materiau: "eau-joint", decalage: [0, PLAN_H + 0.04 + i * 0.15, mur + 0.002] });
    }
    for (let j = -2; j <= 2; j++) {
      parts.push({ forme: "boite", taille: [0.005, 0.3, 0.004], materiau: "eau-joint", decalage: [j * 0.15, PLAN_H + 0.04 + 0.15, mur + 0.002] });
    }
    return parts;
  })(),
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
    { forme: "boite", taille: [0.01, 0.08, SDE_S - (VASQUE_Z + VASQUE_L / 2)], materiau: "eau-plinthe", decalage: [SDE_O + 0.005, 0.04, (SDE_S + VASQUE_Z + VASQUE_L / 2) / 2] },
    // Mur sud.
    { forme: "boite", taille: [SDE_E - SDE_O, 0.08, 0.01], materiau: "eau-plinthe", decalage: [(SDE_O + SDE_E) / 2, 0.04, SDE_S - 0.005] },
  ],
};

// ---------------------------------------------------------------------------
// WC : axes x 4,77 → 6,1 ; z 11,95 → 13,55.
// Nus intérieurs : ouest 4,81, est 6,06, nord 11,99, sud 13,51.
// Porte sur le mur ouest (z 12,1 → 12,73), depuis le dégagement.
// La photo, prise du dégagement par la porte, regarde vers l'est-sud-est :
// - à gauche le chambranle nord (charnières) ;
// - au fond (mur est) la cuvette, l'étagère sur équerres et la trappe ;
// - à droite un coffrage blanc le long du mur sud, qui avance de ≈ 0,56 m
//   (la cuvette est centrée entre le mur nord et sa face) et s'arrête
//   ≈ 0,4 m avant le mur du fond (petit renfoncement visible).
// ---------------------------------------------------------------------------

const WC_O = 4.81;
const WC_E = 6.06;
const WC_N = 11.99;
const WC_S = 13.51;
const COFFRAGE_FIN = 5.65; // extrémité est du coffrage
const COFFRAGE_FACE = 12.95; // face nord du coffrage
const CUVETTE_Z = (WC_N + COFFRAGE_FACE) / 2; // 12,47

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

/**
 * Cuvette au sol, dos au mur est. Rotation 90 : local +z → est (mur),
 * local +x → nord. Abattant et lunette relevés contre le petit réservoir.
 */
const cuvette: Meuble = {
  id: "cuvette",
  nom: "WC",
  position: [WC_E - 0.34, CUVETTE_Z],
  rotation: 90,
  estime: true,
  parties: [
    // Pied étroit sous l'avant de la cuvette, plus large vers le mur.
    { forme: "cylindre", rayon: 0.1, hauteur: 0.3, materiau: "eau-ceramique", decalage: [0, 0.15, -0.06] },
    { forme: "boite", taille: [0.2, 0.3, 0.2], materiau: "eau-ceramique", decalage: [0, 0.15, 0.06] },
    // Cuvette ovale (vue de dessus) : demi-cercle avant + partie droite.
    { forme: "cylindre", rayon: 0.215, hauteur: 0.14, materiau: "eau-ceramique", decalage: [0, 0.33, -0.11] },
    { forme: "boite", taille: [0.43, 0.14, 0.22], materiau: "eau-ceramique", decalage: [0, 0.33, 0.05] },
    { forme: "boite", taille: [0.3, 0.1, 0.24], materiau: "eau-ceramique", decalage: [0, 0.22, 0.04] },
    // Intérieur : ouverture claire puis fond plus sombre.
    { forme: "cylindre", rayon: 0.17, hauteur: 0.004, materiau: "eau-cuve", decalage: [0, 0.401, -0.07] },
    { forme: "cylindre", rayon: 0.08, hauteur: 0.004, materiau: "eau-ombre", decalage: [0, 0.403, -0.05] },
    // Petit réservoir bas et arrivée d'eau (flexible gris en boucle à droite).
    { forme: "boite", taille: [0.38, 0.3, 0.16], materiau: "eau-ceramique", decalage: [0, 0.52, 0.25] },
    { forme: "boite", taille: [0.38, 0.03, 0.17], materiau: "eau-ceramique", decalage: [0, 0.685, 0.25] },
    { forme: "cylindre", rayon: 0.045, hauteur: 0.015, materiau: "eau-chrome", decalage: [-0.22, 0.8, 0.3] },
    // Lunette relevée (dessous bleu clair) et abattant (bleu canard) derrière.
    ...ovale(0.4, 0.48, 0.025, [0, 0.66, 0.155], "eau-bleu-canard"),
    ...ovale(0.39, 0.47, 0.02, [0, 0.655, 0.13], "eau-bleu-canard"),
    ...ovale(0.24, 0.31, 0.006, [0, 0.665, 0.118], "eau-bleu-clair", 16),
    // Tampons blancs de la lunette.
    { forme: "boite", taille: [0.04, 0.015, 0.012], materiau: "eau-ceramique", decalage: [0.12, 0.8, 0.114] },
    { forme: "boite", taille: [0.04, 0.015, 0.012], materiau: "eau-ceramique", decalage: [-0.12, 0.8, 0.114] },
    { forme: "boite", taille: [0.04, 0.015, 0.012], materiau: "eau-ceramique", decalage: [0.14, 0.57, 0.114] },
    { forme: "boite", taille: [0.04, 0.015, 0.012], materiau: "eau-ceramique", decalage: [-0.14, 0.57, 0.114] },
  ],
};

/** Équerre métallique (profil en L avec renfort), contre le mur est, sous la tablette. */
function equerre(z: number, y: number): Partie[] {
  const parts: Partie[] = [
    { forme: "boite", taille: [0.012, 0.22, 0.02], materiau: "eau-equerre", decalage: [WC_E - 0.006, y - 0.11, z] },
    { forme: "boite", taille: [0.2, 0.012, 0.02], materiau: "eau-equerre", decalage: [WC_E - 0.1, y - 0.006, z] },
  ];
  // Renfort diagonal en escalier.
  for (let i = 0; i < 6; i++) {
    const t = (i + 0.5) / 6;
    parts.push({ forme: "boite", taille: [0.03, 0.03, 0.012], materiau: "eau-equerre", decalage: [WC_E - 0.015 - t * 0.16, y - 0.2 + t * 0.18, z] });
  }
  return parts;
}

/** Étagère sur deux équerres (≈ 1,92 m) et trappe de visite, sur le mur est. */
const TABLETTE_Y = 1.92;
const TABLETTE_Z1 = 12.8;
const TRAPPE: [number, number, number, number] = [12.22, 12.7, 1.08, 1.68]; // z0, z1, y0, y1
const etagereWc: Meuble = {
  id: "etagere-wc",
  nom: "Étagère et trappe",
  position: [0, 0],
  bloquant: false,
  estime: true,
  parties: [
    // Tablette ≈ 0,24 m de profondeur, de l'angle nord jusqu'au droit de la cuvette.
    { forme: "boite", taille: [0.24, 0.022, TABLETTE_Z1 - WC_N], materiau: "laque-blanc", decalage: [WC_E - 0.12, TABLETTE_Y + 0.011, (WC_N + TABLETTE_Z1) / 2] },
    ...equerre(12.27, TABLETTE_Y),
    ...equerre(12.62, TABLETTE_Y),
    // Trappe de visite blanche, avec un chant ombré qui la détache du mur.
    {
      forme: "boite",
      taille: [0.012, TRAPPE[3] - TRAPPE[2], TRAPPE[1] - TRAPPE[0]],
      materiau: "eau-trappe-bord",
      decalage: [WC_E - 0.006, (TRAPPE[2] + TRAPPE[3]) / 2, (TRAPPE[0] + TRAPPE[1]) / 2],
    },
    {
      forme: "boite",
      taille: [0.016, TRAPPE[3] - TRAPPE[2] - 0.02, TRAPPE[1] - TRAPPE[0] - 0.02],
      materiau: "laque-blanc",
      decalage: [WC_E - 0.008, (TRAPPE[2] + TRAPPE[3]) / 2, (TRAPPE[0] + TRAPPE[1]) / 2],
    },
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
      colonne("colonne-1", DOUCHE_AV + COL_L / 2),
      colonne("colonne-2", DOUCHE_AV + (3 * COL_L) / 2),
      meubleVasque,
      plinthesSde,
    ],
    lumieres: [
      { type: "plafonnier", position: [2.1, 2.4, 9.9], intensite: 1.4 },
      // Réglette au-dessus du miroir.
      { type: "lampe", position: [SDE_O + 0.12, 1.85, VASQUE_Z], intensite: 0.35, portee: 2 },
    ],
    vues: [
      {
        // Dans l'embrasure de la porte (grand-angle), regard vers le nord-ouest.
        id: "salle-eau",
        photo: ph("salle-eau"),
        position: [2.7, 1.49, 10.11],
        cible: [1.63, 1.12, 9.12],
        fov: 90,
      },
    ],
  },
  {
    id: "wc",
    nom: "WC",
    contour: [
      [4.77, 11.95],
      [6.1, 11.95],
      [6.1, 13.55],
      [4.77, 13.55],
    ],
    sol: "carrelage",
    plafond: "plafond",
    meubles: [coffrage, cuvette, etagereWc, plinthesWc],
    lumieres: [
      // Plafonnier vers le fond : la face du coffrage s'assombrit vers la porte.
      { type: "plafonnier", position: [5.75, 2.4, 12.45], intensite: 3, couleur: "#ffeed8" },
    ],
    vues: [
      {
        // Dans le dégagement, ≈ 0,45 m devant la porte, un peu au sud du
        // chambranle nord, regard vers l'est-sud-est.
        id: "wc",
        photo: ph("wc"),
        position: [4.3, 1.6, 12.2],
        cible: [5.9, 0.95, 12.81],
        fov: 72,
      },
    ],
  },
];
