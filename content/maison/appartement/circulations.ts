import type { Materiau, Meuble, Piece } from "@/lib/maison/types";
import { ph } from "./commun";

/**
 * Section « circulations » : fichier de l'agent de conception de cette section.
 * Il ne modifie que ce fichier ; les murs sont dans commun.ts.
 *
 * Agencement déduit des photos (tour 1, voir « Demandes murs » du rapport) :
 * - HALL d'entrée x 3,15 → 6,0 ; z 4,8 → 8,6. On y arrive du séjour par le
 *   passage (mur z = 4,8, x 4,6 → 5,85, contre l'angle est du séjour).
 *   Mur est (x = 6, gris texturé) : interphone puis porte palière noire, près
 *   de l'angle sud-est. Mur sud : placard coulissant 2 vantaux (1,7 m) dans
 *   une niche, de l'angle est jusqu'à x 4,3 ; à l'ouest du placard, en léger
 *   retrait, une baie à chambranle crème mène au petit dégagement (lobby).
 *   Mur ouest (x = 3,15, blanc) : porte gris-bleu (salle d'eau, charnières
 *   au nord).
 * - DÉGAGEMENT (lobby) x 3,15 → 5,2 ; z 8,6 → 9,9 : mur sud gris avec la porte
 *   de la chambre bleue dans l'axe de la baie ; mur ouest : porte du cellier
 *   (gris-bleu côté dégagement, blanche côté cellier) près de l'angle sud.
 * - CELLIER x 1,55 → 3,15 ; z 8,6 → 9,9 (1,6 m de profondeur × 1,3 m).
 * Cotes ESTIMÉES : positions des caméras ajustées par moindres carrés sur des
 * points relevés dans les photos (portes 83 × 204 cm, placard 1,7 m), fov 50.
 */

const OUEST = 3.15; // mur ouest du hall et du dégagement
const EST = 6.0; // axe du mur est (palier)
// Faces intérieures réelles des murs de commun.ts (repère de ce fichier,
// soit nouveau repère + (0,43 ; −2,95)) : le mur est (façade, 25 cm) a sa
// face hall à x = 5,475 + 0,43 ; le mur ouest du cellier (façade) à 1,245 + 0,43.
const FACE_EST = 5.905;
const FACE_NICHE_O = 4.34; // retour de la niche du placard (cloison x = 3,87)
const NORD = 4.8; // mur séjour / hall
const BAIE = 8.6; // mur hall / dégagement (baie à chambranle)
const NICHE = 9.0; // fond de la niche du placard
const FACE_PLACARD = 8.42;
const SUD = 9.9; // mur dégagement / chambre bleue
const EST_LOBBY = 5.2;
const OUEST_CELLIER = 1.55;
const E = 0.04; // demi-épaisseur d'une cloison

/** Matériaux propres à la section (préfixés pour éviter les collisions). */
export const materiaux: Record<string, Materiau> = {
  "circ-gris-entree": { couleur: "#979a9f", rugosite: 0.95 },
  "circ-placard": { couleur: "#f6ecd2", rugosite: 0.45, emission: "#3a3320" },
  "circ-chrome": { couleur: "#d9dbdd", rugosite: 0.25, metal: 0.25 },
  "circ-plinthe-gris": { couleur: "#b4b7ba", rugosite: 0.35 },
  "circ-coffret": { couleur: "#ece6d8", rugosite: 0.4 },
  "circ-alu": { couleur: "#c4c6c8", rugosite: 0.35, metal: 0.8 },
  "circ-profil-bleu": { couleur: "#3e4b6b", rugosite: 0.4, metal: 0.3 },
  "circ-chambranle": { couleur: "#e6dcc3", rugosite: 0.5 },
  "circ-plinthe": { couleur: "#d9d6cf", rugosite: 0.35 },
  "circ-porte-gris-bleu": { couleur: "#4a5a7a", rugosite: 0.45 },
  "circ-rose-cellier": { couleur: "#e6cfc3", rugosite: 0.92, emission: "#352923" },
  "circ-console": { couleur: "#1e1e1e", rugosite: 0.5, metal: 0.3 },
  "circ-laiton": { couleur: "#c9b386", rugosite: 0.35, metal: 0.45 },
  "circ-module": { couleur: "#b9bbbd", rugosite: 0.5 },
  "circ-bandeau": { couleur: "#d6b98c", rugosite: 0.5 },
  "circ-etiquette-jaune": { couleur: "#e8c632", rugosite: 0.5 },
  "circ-rouge": { couleur: "#d23a2a", rugosite: 0.5 },
  "circ-gris-fonce": { couleur: "#6c6f73", rugosite: 0.5 },
  /** Teinte proposée pour la face hall du mur ouest (dans l'ombre sur la
   * photo du dégagement) : voir « Demandes murs ». */
  "circ-blanc-ombre": { couleur: "#c6c1b8", rugosite: 0.92 },
};

type Partie = Meuble["parties"][number];

const boite = (
  taille: [number, number, number],
  decalage: [number, number, number],
  materiau: string,
): Partie => ({ forme: "boite", taille, materiau, decalage });

/**
 * Chambranle crème (2 montants + linteau, 7 cm) sur une face de mur.
 * axe "x" : mur parallèle à x, ouverture de x0 à x1, face à z = face.
 * axe "z" : mur parallèle à z, ouverture de z0 à z1, face à x = face.
 */
function chambranle(
  id: string,
  axe: "x" | "z",
  debut: number,
  fin: number,
  face: number,
): Meuble {
  const l = fin - debut;
  const c = (debut + fin) / 2;
  const t = 0.07;
  const parties: Partie[] =
    axe === "x"
      ? [
          boite([t, 2.04 + t, 0.02], [-l / 2 - t / 2, (2.04 + t) / 2, 0], "circ-chambranle"),
          boite([t, 2.04 + t, 0.02], [l / 2 + t / 2, (2.04 + t) / 2, 0], "circ-chambranle"),
          boite([l, t, 0.02], [0, 2.04 + t / 2, 0], "circ-chambranle"),
        ]
      : [
          boite([0.02, 2.04 + t, t], [0, (2.04 + t) / 2, -l / 2 - t / 2], "circ-chambranle"),
          boite([0.02, 2.04 + t, t], [0, (2.04 + t) / 2, l / 2 + t / 2], "circ-chambranle"),
          boite([0.02, t, l], [0, 2.04 + t / 2, 0], "circ-chambranle"),
        ];
  return {
    id,
    nom: "Chambranle",
    position: axe === "x" ? [c, face] : [face, c],
    bloquant: false,
    estime: true,
    parties,
  };
}

/** Plinthe carrelée de 8 cm : segments [x0, z0, x1, z1] (le long d'un mur). */
function plinthes(
  id: string,
  segments: [number, number, number, number][],
  materiau = "circ-plinthe",
): Meuble {
  return {
    id,
    nom: "Plinthes carrelées",
    position: [0, 0],
    bloquant: false,
    estime: true,
    parties: segments.map(([x0, z0, x1, z1]) =>
      boite(
        [Math.max(Math.abs(x1 - x0), 0.012), 0.08, Math.max(Math.abs(z1 - z0), 0.012)],
        [(x0 + x1) / 2, 0.04, (z0 + z1) / 2],
        materiau,
      ),
    ),
  };
}

// --- Hall d'entrée -------------------------------------------------------

/** Placard coulissant 2 vantaux beige, profils alu, montants d'extrémité bleutés. */
const placard: Meuble = {
  id: "placard-entree",
  nom: "Placard coulissant (2 vantaux)",
  position: [(FACE_NICHE_O + FACE_EST) / 2, (FACE_PLACARD + NICHE) / 2],
  bloquant: true,
  estime: true,
  parties: [
    boite([FACE_EST - FACE_NICHE_O, 2.45, NICHE - FACE_PLACARD], [0, 1.225, 0], "circ-placard"),
    boite([0.025, 2.45, 0.02], [-(FACE_EST - FACE_NICHE_O) / 2 + 0.013, 1.225, -0.3], "circ-profil-bleu"),
    boite([0.025, 2.45, 0.02], [(FACE_EST - FACE_NICHE_O) / 2 - 0.013, 1.225, -0.3], "circ-profil-bleu"),
    boite([0.02, 2.45, 0.02], [0, 1.225, -0.3], "circ-alu"),
    boite([FACE_EST - FACE_NICHE_O, 0.05, 0.03], [0, 2.45, -0.3], "circ-alu"),
    boite([FACE_EST - FACE_NICHE_O, 0.03, 0.03], [0, 0.015, -0.3], "circ-alu"),
  ],
};

/** Porte palière fermée (noire), au nu de la face hall du mur ; rosace ronde
 * chromée et béquille argent côté nord. */
const PALIER = { debut: 7.2, fin: 8.13 };
const portePalier: Meuble = {
  id: "porte-palier",
  nom: "Porte palière",
  position: [FACE_EST + 0.03, (PALIER.debut + PALIER.fin) / 2],
  rotation: 90,
  bloquant: true,
  estime: true,
  parties: [
    boite([0.93, 2.04, 0.05], [0, 1.02, 0], "porte-noire"),
    // locale +x = nord ; locale -z = face côté hall.
    { forme: "sphere", rayon: 0.035, materiau: "circ-chrome", decalage: [0.38, 1.02, -0.025] },
    boite([0.13, 0.024, 0.024], [0.32, 1.02, -0.075], "circ-chrome"),
    boite([0.02, 0.024, 0.05], [0.38, 1.02, -0.055], "circ-chrome"),
    { forme: "sphere", rayon: 0.022, materiau: "circ-chrome", decalage: [0.38, 0.86, -0.025] },
  ],
};

/** Poste d'interphone (base + combiné vertical + cordon spiralé), entre
 * 1,0 et 1,3 m ; interrupteur près du chambranle ; deux prises basses. */
const interphone: Meuble = {
  id: "interphone",
  nom: "Interphone, interrupteur et prises",
  position: [FACE_EST, 7.0],
  bloquant: false,
  estime: true,
  parties: [
    // Base murale (locale -x = côté hall).
    boite([0.03, 0.26, 0.09], [-0.015, 1.17, 0], "laque-blanc"),
    // Crochet en haut et combiné posé devant.
    boite([0.03, 0.04, 0.04], [-0.04, 1.3, 0], "laque-blanc"),
    boite([0.035, 0.22, 0.055], [-0.05, 1.12, 0], "laque-blanc"),
    boite([0.045, 0.05, 0.06], [-0.055, 1.24, 0], "laque-blanc"),
    boite([0.045, 0.05, 0.06], [-0.055, 1.02, 0], "laque-blanc"),
    // Cordon spiralé sous le combiné.
    { forme: "cylindre", rayon: 0.012, hauteur: 0.12, materiau: "laque-blanc", decalage: [-0.05, 0.93, 0] },
    // Interrupteur (près du chambranle de la porte palière).
    boite([0.012, 0.08, 0.08], [-0.006, 1.14, 0.085], "laque-blanc"),
    boite([0.01, 0.035, 0.035], [-0.015, 1.14, 0.085], "circ-plinthe-gris"),
    // Deux prises basses.
    boite([0.015, 0.075, 0.075], [-0.008, 0.2, 0.0], "laque-blanc"),
    boite([0.015, 0.075, 0.075], [-0.008, 0.2, 0.1], "laque-blanc"),
    boite([0.004, 0.03, 0.03], [-0.017, 0.2, 0.0], "circ-plinthe-gris"),
    boite([0.004, 0.03, 0.03], [-0.017, 0.2, 0.1], "circ-plinthe-gris"),
  ],
};

/** Porte gris-bleu de la salle d'eau (mur ouest du hall), fermée, poignée au sud. */
const SDE = { debut: 6.68, fin: 7.51 };
const porteSalleEau: Meuble = {
  id: "porte-salle-eau-hall",
  nom: "Porte de la salle d'eau",
  position: [OUEST, (SDE.debut + SDE.fin) / 2],
  rotation: 90,
  bloquant: true,
  estime: true,
  parties: [
    boite([0.83, 2.04, 0.04], [0, 1.02, 0], "circ-porte-gris-bleu"),
    // locale +x = nord, locale +z = est (côté hall) : poignée au sud.
    // Plaque longue beige/laiton ≈ 24 cm (béquille en haut, entrée de clé
    // en bas) et béquille laiton tournée vers les charnières.
    boite([0.045, 0.24, 0.01], [-0.34, 0.98, 0.025], "circ-laiton"),
    boite([0.012, 0.03, 0.004], [-0.34, 0.91, 0.031], "circ-console"),
    boite([0.018, 0.018, 0.045], [-0.34, 1.06, 0.048], "circ-laiton"),
    boite([0.11, 0.018, 0.018], [-0.29, 1.06, 0.068], "circ-laiton"),
  ],
};

// --- Dégagement (lobby) et cellier ----------------------------------------

/** Porte du cellier ouverte à 90° contre le mur sud du cellier. */
const CELLIER_PORTE = { debut: 9.0, fin: 9.83 };
const porteCellier: Meuble = {
  id: "porte-cellier",
  nom: "Porte du cellier (ouverte)",
  position: [OUEST - E - 0.42, CELLIER_PORTE.fin - 0.03],
  bloquant: false,
  estime: true,
  parties: [
    boite([0.83, 2.04, 0.02], [0, 1.02, -0.01], "laque-blanc"),
    boite([0.83, 2.04, 0.02], [0, 1.02, 0.01], "circ-porte-gris-bleu"),
    boite([0.045, 0.25, 0.012], [-0.34, 0.88, -0.026], "circ-chrome"),
    boite([0.12, 0.024, 0.024], [-0.29, 0.93, -0.07], "circ-chrome"),
  ],
};

const FACE_CELLIER_O = 1.675; // face cellier du mur de façade ouest
/** Coffret électrique beige-blanc ≈ 22 × 44 cm : en haut étiquette jaune et
 * voyant rouge, rangée de modules, bandeau beige ; en bas, disjoncteur
 * gris. Goulotte blanche descendant vers une prise à ≈ 0,85 m. */
const tableau: Meuble = {
  id: "tableau-electrique",
  nom: "Tableau électrique et goulotte",
  position: [FACE_CELLIER_O, 9.49],
  bloquant: false,
  estime: true,
  parties: [
    boite([0.09, 0.44, 0.22], [0.045, 1.635, 0], "circ-coffret"),
    // Bande haute : voyant rouge (sud) et étiquette jaune (nord).
    { forme: "sphere", rayon: 0.012, materiau: "circ-rouge", decalage: [0.092, 1.825, 0.07] },
    boite([0.004, 0.022, 0.07], [0.092, 1.825, -0.05], "circ-etiquette-jaune"),
    // Rangée de modules (gris clair, manettes sombres).
    boite([0.006, 0.065, 0.2], [0.093, 1.77, 0], "circ-module"),
    ...[-0.08, -0.05, -0.02, 0.01, 0.04, 0.07].map((dz) =>
      boite([0.012, 0.02, 0.012], [0.098, 1.775, dz], "circ-gris-fonce"),
    ),
    // Bandeau beige sous les modules.
    boite([0.005, 0.04, 0.2], [0.093, 1.715, 0], "circ-bandeau"),
    // Compartiment bas : disjoncteur de branchement gris.
    boite([0.004, 0.008, 0.2], [0.092, 1.685, 0], "circ-plinthe-gris"),
    boite([0.02, 0.1, 0.07], [0.1, 1.6, 0.005], "circ-module"),
    boite([0.012, 0.03, 0.03], [0.113, 1.61, 0.005], "circ-gris-fonce"),
    // Goulotte et prise.
    boite([0.02, 0.48, 0.025], [0.01, 1.175, -0.09], "laque-blanc"),
    boite([0.03, 0.07, 0.07], [0.015, 0.85, -0.09], "laque-blanc"),
  ],
};

/** Deux étagères blanches sur consoles noires à ≈ 1,9 m. */
const etageres: Meuble = {
  id: "etageres-cellier",
  nom: "Étagères",
  position: [0, 0],
  bloquant: false,
  estime: true,
  parties: [
    // Mur du fond (ouest), du tableau jusqu'à l'angle nord.
    boite([0.3, 0.025, 0.7], [FACE_CELLIER_O + 0.15, 1.9, 9.0], "laque-blanc"),
    // Consoles en équerre (bras vertical + bras horizontal fins).
    boite([0.025, 0.22, 0.02], [FACE_CELLIER_O + 0.012, 1.78, 9.1], "circ-console"),
    boite([0.22, 0.02, 0.02], [FACE_CELLIER_O + 0.11, 1.878, 9.1], "circ-console"),
    boite([0.025, 0.22, 0.02], [FACE_CELLIER_O + 0.012, 1.78, 8.78], "circ-console"),
    boite([0.22, 0.02, 0.02], [FACE_CELLIER_O + 0.11, 1.878, 8.78], "circ-console"),
    // Mur nord, du fond vers la porte.
    boite([1.0, 0.025, 0.3], [FACE_CELLIER_O + 0.5, 1.95, BAIE + E + 0.15], "laque-blanc"),
    boite([0.02, 0.22, 0.025], [FACE_CELLIER_O + 0.75, 1.83, BAIE + E + 0.012], "circ-console"),
    boite([0.02, 0.02, 0.22], [FACE_CELLIER_O + 0.75, 1.928, BAIE + E + 0.11], "circ-console"),
  ],
};

export const pieces: Piece[] = [
  {
    id: "entree",
    nom: "Entrée et dégagement",
    contour: [
      [OUEST, NORD],
      [EST, NORD],
      [EST, NICHE],
      [EST_LOBBY, NICHE],
      [EST_LOBBY, SUD],
      [OUEST, SUD],
    ],
    sol: "carrelage",
    plafond: "plafond",
    meubles: [
      placard,
      portePalier,
      chambranle("chambranle-palier", "z", PALIER.debut, PALIER.fin, FACE_EST - 0.01),
      interphone,
      porteSalleEau,
      chambranle("chambranle-salle-eau", "z", SDE.debut, SDE.fin, OUEST + E + 0.01),
      // Baie hall → dégagement (contre le mur ouest).
      chambranle("chambranle-baie-hall", "x", 3.22, 4.05, BAIE - E - 0.01),
      chambranle("chambranle-baie-lobby", "x", 3.22, 4.05, BAIE + E + 0.01),
      // Dégagement : porte du cellier et porte de la chambre bleue.
      chambranle("chambranle-cellier", "z", CELLIER_PORTE.debut, CELLIER_PORTE.fin, OUEST + E + 0.01),
      chambranle("chambranle-chambre-bleue", "x", 3.25, 4.08, SUD - E - 0.01),
      plinthes("plinthes-hall", [
        [OUEST + E + 0.005, NORD + E, OUEST + E + 0.005, SDE.debut - 0.07],
        [OUEST + E + 0.005, SDE.fin + 0.07, OUEST + E + 0.005, BAIE - E],
        [FACE_EST - 0.006, NORD + E, FACE_EST - 0.006, PALIER.debut - 0.07],
        [OUEST + E, NORD + E + 0.005, 4.28, NORD + E + 0.005],
        [5.78, NORD + E + 0.005, FACE_EST, NORD + E + 0.005],
        [4.12, BAIE - E - 0.005, 4.3, BAIE - E - 0.005],
      ]),
      plinthes("plinthes-degagement", [
        [4.15, SUD - E - 0.005, EST_LOBBY - E, SUD - E - 0.005],
        [EST_LOBBY - E - 0.005, NICHE + E, EST_LOBBY - E - 0.005, SUD - E],
        [4.3, NICHE + E + 0.005, EST_LOBBY - E, NICHE + E + 0.005],
        [OUEST + E + 0.005, BAIE + E, OUEST + E + 0.005, CELLIER_PORTE.debut - 0.07],
      ]),
    ],
    lumieres: [
      { type: "plafonnier", position: [4.6, 2.45, 6.7], intensite: 0.9 },
      { type: "plafonnier", position: [4.0, 2.45, 9.3], intensite: 0.25 },
    ],
    vues: [
      {
        // Depuis le hall, côté passage, vers l'angle sud-est : mur gris et
        // porte palière à gauche, placard à droite (ajustement : écart ≈ 11 px).
        id: "entree",
        photo: ph("entree"),
        position: [3.66, 1.35, 5.75],
        cible: [5.58, 1.07, 8.04],
        fov: 50,
      },
      {
        // Depuis le hall près du passage, vers le sud-sud-ouest : placard à
        // gauche, baie vers le dégagement au fond, porte gris-bleu à droite
        // (ajustement : écart ≈ 6 px).
        id: "degagement",
        photo: ph("degagement"),
        position: [5.63, 1.47, 5.19],
        cible: [4.14, 1.15, 7.77],
        fov: 50,
      },
    ],
  },
  {
    id: "cellier",
    nom: "Cellier",
    contour: [
      [OUEST_CELLIER, BAIE],
      [OUEST, BAIE],
      [OUEST, SUD],
      [OUEST_CELLIER, SUD],
    ],
    sol: "carrelage",
    plafond: "plafond",
    meubles: [
      porteCellier,
      tableau,
      etageres,
      plinthes(
        "plinthes-cellier",
        [
          [FACE_CELLIER_O + 0.006, BAIE + E, FACE_CELLIER_O + 0.006, SUD - E],
          [FACE_CELLIER_O, BAIE + E + 0.006, OUEST - E, BAIE + E + 0.006],
          [FACE_CELLIER_O, SUD - E - 0.006, OUEST - E - 0.85, SUD - E - 0.006],
        ],
        "circ-plinthe-gris",
      ),
    ],
    lumieres: [{ type: "plafonnier", position: [2.35, 2.45, 9.25], intensite: 0.6 }],
    vues: [
      {
        // Photo verticale : depuis le seuil (dégagement), vers le fond ouest ;
        // porte ouverte au bord gauche, chambranle au bord droit.
        id: "cellier",
        photo: ph("cellier"),
        position: [4.0, 1.45, 9.42],
        cible: [1.55, 0.8, 9.05],
        fov: 64,
      },
    ],
  },
];
