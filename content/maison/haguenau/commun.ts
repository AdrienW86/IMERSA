import type { Escalier, Materiau, Meuble, Mur, Niveau, Ouverture, Surface, Vec2 } from "@/lib/maison/types";

/**
 * Maison individuelle à Haguenau (lot G07, « maison du milieu »).
 * Source : « Plans Haguenau milieu.pdf » (permis de construire Maisons
 * Candice, 23/03/2017) : plan du RDC et de l'étage au 1/50, coupe AA,
 * façades. Photos fournies le 17/12/2026.
 *
 * Repère : origine au coin extérieur haut-gauche des plans (façade nord-ouest,
 * côté baies coulissantes), x vers la droite du plan, z vers le bas (façade
 * sud-est, côté entrée et garage). Hauteurs depuis le sol fini du niveau.
 *
 * Cotes reprises du plan : emprise 9,00 × 8,80 (7,60 côté cuisine), murs de
 * façade 34 cm (20 + 14 de doublage), garage 20 cm, cloisons 7 cm, hauteur
 * sous plafond 2,51 aux deux niveaux, étage à +2,77, rampants à 45°, pied
 * droit 1,20 à l'étage, fenêtres de toit 134/98.
 */

export const EXT = 0.34;
export const GAR = 0.2;
export const CL = 0.07;
export const HSP = 2.51;
export const ETAGE = 2.77;

export const ph = (n: string) => `/maison/haguenau/photos/${n}.jpg`;
const tx = (n: string) => `/maison/haguenau/textures/${n}.jpg`;

export const niveaux: Niveau[] = [
  { id: "rdc", nom: "Rez-de-chaussée", altitude: 0, hauteurSousPlafond: HSP },
  { id: "etage", nom: "Étage", altitude: ETAGE, hauteurSousPlafond: HSP },
];

export function mur(
  a: Vec2,
  b: Vec2,
  ep: number,
  faces: [string, string],
  opts: { niveau?: string; ouvertures?: Ouverture[]; hauteur?: number; estime?: boolean } = {},
): Mur {
  return {
    a,
    b,
    epaisseur: ep,
    faceGauche: faces[0],
    faceDroite: faces[1],
    niveau: opts.niveau ?? "rdc",
    ouvertures: opts.ouvertures,
    hauteur: opts.hauteur,
    estime: opts.estime,
  };
}

export const porte = (depuisA: number, largeur = 0.73, hauteur = 2.04): Ouverture => ({
  type: "porte",
  depuisA,
  largeur,
  hauteur,
});

/** Boîte posée au sol : taille [largeur x, hauteur, profondeur z], décalage du centre. */
export function boite(
  taille: [number, number, number],
  materiau: string,
  decalage: [number, number, number] = [0, taille[1] / 2, 0],
) {
  return { forme: "boite" as const, taille, materiau, decalage };
}

export function meuble(
  id: string,
  nom: string,
  position: Vec2,
  parties: Meuble["parties"],
  opts: { rotation?: number; bloquant?: boolean; estime?: boolean } = {},
): Meuble {
  return { id, nom, position, parties, rotation: opts.rotation, bloquant: opts.bloquant, estime: opts.estime ?? true };
}

/** Vantail de porte intérieure blanche, ouvert le long du mur (non bloquant). */
export function vantail(id: string, x: number, z: number, rot: number, largeur = 0.73): Meuble {
  return meuble(
    id,
    "Porte",
    [x, z],
    [boite([largeur, 2.02, 0.04], "porte-blanche", [0, 1.01, 0]), boite([0.02, 0.02, 0.12], "inox", [largeur / 2 - 0.08, 1.0, 0])],
    { rotation: rot, bloquant: false },
  );
}

export const materiaux: Record<string, Materiau> = {
  carrelage: { couleur: "#ffffff", rugosite: 0.32, texture: { url: tx("carrelage-gris"), tailleM: [1.2, 1.2] } },
  "bois-fonce": { couleur: "#ffffff", rugosite: 0.4, texture: { url: tx("bois-fonce"), tailleM: [1.2, 1.2] } },
  "beton-clair": { couleur: "#ffffff", rugosite: 0.7, texture: { url: tx("beton-clair"), tailleM: [0.8, 0.8] } },
  "plan-travail": { couleur: "#ffffff", rugosite: 0.45, texture: { url: tx("plan-travail"), tailleM: [0.6, 0.6] } },
  noyer: { couleur: "#ffffff", rugosite: 0.45, texture: { url: tx("noyer"), tailleM: [0.5, 0.5] } },
  blanc: { couleur: "#efeee9", rugosite: 0.92 },
  plafond: { couleur: "#f6f5f1", rugosite: 0.95 },
  enduit: { couleur: "#e9e6df", rugosite: 0.95 },
  plinthe: { couleur: "#7d7873", rugosite: 0.4 },
  beton: { couleur: "#a3a09a", rugosite: 0.95 },
  pelouse: { couleur: "#6f8a4c", rugosite: 1 },
  anthracite: { couleur: "#35373a", rugosite: 0.6 },
  "anthracite-mat": { couleur: "#3b3d40", rugosite: 0.75 },
  "noir-mat": { couleur: "#1b1c1e", rugosite: 0.7 },
  "simili-noir": { couleur: "#202123", rugosite: 0.45 },
  "simili-gris": { couleur: "#4a4b4f", rugosite: 0.4 },
  "abat-jour": { couleur: "#f4f1ea", rugosite: 1, emission: "#3a3630" },
  fruits: { couleur: "#d6b23a", rugosite: 0.6 },
  "linge-lit": { couleur: "#e8e6e1", rugosite: 1 },
  "tissu-bleu": { couleur: "#5d6e80", rugosite: 1 },
  "tissu-gris": { couleur: "#8f8c8c", rugosite: 1 },
  "tissu-gris-clair": { couleur: "#b3aeb0", rugosite: 1 },
  "tissu-rose": { couleur: "#c9bcc2", rugosite: 1 },
  "porte-blanche": { couleur: "#f3f2ee", rugosite: 0.4 },
  "laque-blanc": { couleur: "#f4f4f2", rugosite: 0.25 },
  "blanc-ceramique": { couleur: "#f7f7f5", rugosite: 0.15 },
  inox: { couleur: "#b9bcbf", rugosite: 0.28, metal: 1 },
  chrome: { couleur: "#d9dcdf", rugosite: 0.1, metal: 1 },
  verre: { couleur: "#cfe0e6", rugosite: 0.05, opacite: 0.22 },
  "verre-noir": { couleur: "#111214", rugosite: 0.08 },
  miroir: { couleur: "#b9c3c9", rugosite: 0.08, metal: 0.35 },
  "bois-clair": { couleur: "#c69c6d", rugosite: 0.55 },
  bambou: { couleur: "#d2b07a", rugosite: 0.6 },
  ciel: { couleur: "#cfe2f2", rugosite: 1, emission: "#b8d3ea" },
  rideau: { couleur: "#d9d6d0", rugosite: 1, opacite: 0.55 },
  "rideau-gris": { couleur: "#6b6866", rugosite: 1, opacite: 0.85 },
  "ecran-noir": { couleur: "#0c0d0e", rugosite: 0.15 },
  ampoule: { couleur: "#fff6e5", emission: "#ffe9c4" },
  laiton: { couleur: "#c9a45a", rugosite: 0.35, metal: 1 },
};

// -----------------------------------------------------------------------------
// Murs. Segments sur l'axe du mur ; faces [gauche, droite] en allant de a vers b.
// -----------------------------------------------------------------------------

/** Rez-de-chaussée (plan PC 4, 1/50). */
export const mursRdc: Mur[] = [
  // Façade nord-ouest du séjour : deux baies coulissantes de 2,40 (85 | 2,40 | 1,00 | 2,40 | 65).
  mur([0, 0.17], [7.3, 0.17], EXT, ["enduit", "blanc"], {
    ouvertures: [
      { type: "baie", depuisA: 0.85, largeur: 2.4, hauteur: 2.15, allege: 0, vantaux: 2 },
      { type: "baie", depuisA: 4.25, largeur: 2.4, hauteur: 2.15, allege: 0, vantaux: 2 },
    ],
  }),
  // Buanderie : porte de service vers le jardin (10 | 80 | 80).
  mur([7.3, 0.1], [9, 0.1], GAR, ["enduit", "blanc"], { ouvertures: [porte(0.1, 0.8, 2.15)] }),
  // Pignon sud-ouest (cuisine, séjour) : aveugle.
  mur([0.17, 0], [0.17, 7.6], EXT, ["blanc", "enduit"]),
  // Façade sud-est de la cuisine : fenêtre (allège 1,00 + volet roulant ; bandeau bas sur la photo).
  mur([0, 7.43], [2.86, 7.43], EXT, ["blanc", "enduit"], {
    ouvertures: [{ type: "fenetre", depuisA: 1.0, largeur: 1.15, hauteur: 0.68, allege: 1.45, vantaux: 1, estime: true }],
  }),
  // Pan coupé de l'entrée (porte d'entrée).
  mur([2.86, 7.43], [4.1, 8.67], EXT, ["blanc", "enduit"], {
    ouvertures: [{ type: "porte", depuisA: 0.4, largeur: 0.9, hauteur: 2.15 }],
    estime: true,
  }),
  // Façade sud-est : escalier (fenêtre de 50) puis porte de garage de 2,40 (60 | 50 | 1,00 | 2,40 | 50).
  mur([4.1, 8.7], [9, 8.7], GAR, ["blanc", "enduit"], {
    ouvertures: [{ type: "fenetre", depuisA: 0.5, largeur: 0.5, hauteur: 0.9, allege: 1.1 }],
  }),
  // Pignon nord-est (buanderie, garage).
  mur([8.9, 0], [8.9, 8.8], GAR, ["blanc", "enduit"]),

  // Cloison séjour / buanderie (13 + 7).
  mur([7.2, 0.34], [7.2, 3.72], 0.2, ["blanc", "blanc"]),
  // Mur séjour / dégagement, WC et garage.
  mur([4.47, 3.62], [7.3, 3.62], 0.2, ["blanc", "blanc"]),
  // Buanderie / garage : poutre « S.P » sur le plan, passage supposé ouvert.
  mur([7.3, 3.62], [8.8, 3.62], 0.2, ["blanc", "blanc"], { ouvertures: [{ type: "passage", depuisA: 0.3, largeur: 0.8, hauteur: 2.04 }], estime: true }),
  // Mur entrée / garage, porte 73/204 vers le garage.
  mur([5.59, 3.72], [5.59, 8.6], 0.2, ["beton", "blanc"], { ouvertures: [porte(0.48)] }),
  // WC sous l'escalier : cloisons de 7 coupées sous la paillasse.
  mur([4.555, 4.96], [5.49, 4.96], CL, ["blanc", "blanc"], { ouvertures: [porte(0.1, 0.73, 2.0)], hauteur: 2.3 }),
  // Muret côté entrée : son arase suit la volée (garde-corps au-dessus).
  ...[4.96, 5.22, 5.48, 5.74, 5.99, 6.25].map((z0, i, t) =>
    mur([4.555, z0], [4.555, t[i + 1] ?? 6.51], CL, ["blanc", "blanc"], { hauteur: [2.35, 2.17, 1.99, 1.82, 1.64, 1.47][i] }),
  ),
  // Bas de la volée fermé côté entrée.
  mur([4.59, 6.51], [4.59, 7.25], CL, ["blanc", "blanc"], { hauteur: 1.1, estime: true }),
  mur([4.59, 6.475], [5.49, 6.475], CL, ["blanc", "blanc"], { hauteur: 1.38 }),
];

/** Étage sous combles (plan PC 4 étage, 1/50). */
const E = { niveau: "etage" };
export const mursEtage: Mur[] = [
  // Pignons pleins (hachurés sur le plan).
  mur([0.17, 0], [0.17, 7.6], EXT, ["blanc", "enduit"], E),
  mur([8.83, 0], [8.83, 7.6], EXT, ["enduit", "blanc"], E),
  // Murets de pied droit sous les rampants.
  mur([0.34, 0.3], [8.66, 0.3], 0.08, ["blanc", "blanc"], { ...E, hauteur: 1.34 }),
  mur([0.34, 7.3], [4.53, 7.3], 0.08, ["blanc", "blanc"], { ...E, hauteur: 1.2 }),
  mur([5.5, 7.3], [8.66, 7.3], 0.08, ["blanc", "blanc"], { ...E, hauteur: 1.2 }),
  // Cloisons.
  mur([0.34, 3.705], [4.53, 3.705], CL, ["blanc", "blanc"], E),
  mur([4.565, 0.34], [4.565, 7.3], CL, ["blanc", "blanc"], {
    ...E,
    ouvertures: [porte(2.51), porte(3.48)],
  }),
  mur([4.6, 2.775], [8.66, 2.775], CL, ["blanc", "blanc"], { ...E, ouvertures: [porte(0.08)] }),
  mur([5.535, 2.81], [5.535, 7.3], CL, ["blanc", "blanc"], { ...E, ouvertures: [porte(0.64)] }),
];

// -----------------------------------------------------------------------------
// Escalier quart tournant (bas), 15 hauteurs de 18,5 cm pour 2,77.
// -----------------------------------------------------------------------------
const arc: Vec2[] = [];
for (let i = 0; i <= 6; i++) {
  const t = (i / 6) * (Math.PI / 2);
  // Quart de cercle de 45 cm autour de l'angle intérieur (4,59 ; 7,70).
  arc.push([4.59 + 0.45 * Math.sin(t), 7.7 + 0.45 * Math.cos(t)]);
}
export const escalier: Escalier = {
  id: "escalier",
  de: "rdc",
  vers: "etage",
  trace: [[4.3, 8.15], ...arc, [5.04, 4.64]],
  largeur: 0.9,
  marches: 15,
  epaisseurMarche: 0.05,
  materiauMarche: "laque-blanc",
  materiauContremarche: "laque-blanc",
  materiauDessous: "blanc",
  gardeCorps: [{ cote: "gauche", depuis: 0.35, jusqua: 3.75, materiau: "laque-blanc" }],
  estime: true,
};

// -----------------------------------------------------------------------------
// Rampants (45°) et fenêtres de toit 134/98, hauteurs relatives à l'étage.
// Pente nord : 1,34 au muret (z = 0,34) → 2,51 à z = 1,51.
// Pente sud : 1,20 au muret (z = 7,26) → 2,51 à z = 5,95 ; elle descend
// jusqu'à 8,60 au-dessus de l'escalier (toit du garage dans le prolongement).
// -----------------------------------------------------------------------------
const hNord = (z: number) => 1.2 + (z - 0.2);
const hSud = (z: number) => 1.2 + (7.26 - z);

function rampant(id: string, x0: number, x1: number, z0: number, z1: number, h: (z: number) => number): Surface {
  return {
    id,
    niveau: "etage",
    materiau: "blanc",
    doubleFace: true,
    points: [
      [x0, h(z0), z0],
      [x1, h(z0), z0],
      [x1, h(z1), z1],
      [x0, h(z1), z1],
    ],
  };
}

/** Fenêtre de toit : vitrage lumineux et cadre blanc posés sur le rampant. */
function velux(id: string, xc: number, cote: "nord" | "sud"): Surface[] {
  const l = 1.34 / 2;
  const long = 0.98 / Math.SQRT2; // projection horizontale de 98 cm à 45°
  const [z0, z1] = cote === "nord" ? [0.62, 0.62 + long] : [6.9 - long, 6.9];
  const h = cote === "nord" ? hNord : hSud;
  const decal = 0.015;
  const sens = cote === "nord" ? 1 : -1;
  const p = (x: number, z: number, d = decal): [number, number, number] => [x, h(z) - d, z + sens * d];
  return [
    { id: `${id}-cadre`, niveau: "etage", materiau: "laque-blanc", doubleFace: true, points: [p(xc - l, z0), p(xc + l, z0), p(xc + l, z1), p(xc - l, z1)] },
    {
      id: `${id}-vitre`,
      niveau: "etage",
      materiau: "ciel",
      doubleFace: true,
      points: [
        p(xc - l + 0.07, z0 + 0.06, 0.025),
        p(xc + l - 0.07, z0 + 0.06, 0.025),
        p(xc + l - 0.07, z1 - 0.06, 0.025),
        p(xc - l + 0.07, z1 - 0.06, 0.025),
      ],
    },
  ];
}

export const surfaces: Surface[] = [
  rampant("rampant-nord", 0.34, 8.66, 0.34, 1.51, hNord),
  rampant("rampant-sud-ouest", 0.34, 4.53, 5.95, 7.26, hSud),
  rampant("rampant-sud-escalier", 4.53, 5.535, 5.95, 8.6, hSud),
  rampant("rampant-sud-est", 5.535, 8.66, 5.95, 7.26, hSud),
  ...velux("velux-chambre-2", 2.3, "nord"),
  ...velux("velux-sdb", 5.7, "nord"),
  ...velux("velux-chambre-1", 2.3, "sud"),
  ...velux("velux-chambre-3", 7.2, "sud"),
  // Joues de la cage d'escalier sous le toit du garage, et rives du plancher.
  { id: "tremie-nez", niveau: "etage", materiau: "blanc", doubleFace: true, points: [[4.6, -0.26, 4.64], [5.5, -0.26, 4.64], [5.5, 0, 4.64], [4.6, 0, 4.64]] },
  { id: "tremie-ouest-0", niveau: "etage", materiau: "blanc", doubleFace: true, points: [[4.555, -0.26, 4.96], [4.555, -0.26, 6.51], [4.555, 0, 6.51], [4.555, 0, 4.96]] },
  { id: "tremie-ouest-1", niveau: "etage", materiau: "blanc", doubleFace: true, points: [[4.59, -0.26, 6.51], [4.59, -0.26, 7.3], [4.59, 0, 7.3], [4.59, 0, 6.51]] },
  { id: "tremie-ouest-2", niveau: "etage", materiau: "blanc", doubleFace: true, points: [[4.59, -0.26, 7.3], [4.59, -0.26, 8.6], [4.59, hSud(8.6), 8.6], [4.59, hSud(7.3), 7.3]] },
  { id: "tremie-est", niveau: "etage", materiau: "blanc", doubleFace: true, points: [[5.5, 0, 7.3], [5.5, 0, 8.46], [5.5, hSud(7.3), 7.3]] },
];
