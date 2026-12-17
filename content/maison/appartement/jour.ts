import type { Materiau, Meuble, Piece } from "@/lib/maison/types";
import { murs, ph, vantail } from "./commun";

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
  // Gris moyen neutre des murs nord et sud du séjour (#6e7074 sur photo ;
  // teinte légèrement chaude pour compenser la lumière bleutée du ciel).
  "gris-sejour": { couleur: "#646668", rugosite: 0.9 },
  // Gris du mur sud du séjour (autour du passage vers le hall) : face nord,
  // peu éclairée par le rendu ; plus clair, légèrement émissif et neutre
  // (photo ≈ #72726f ; rendu du tour 4 trop chaud, #66625f).
  "jour-gris-sud": { couleur: "#7e8082", rugosite: 0.9, emission: "#1e1f20" },
  // Crépi granité gris-beige moucheté du bar (texture générée, 40 cm).
  "crepi-bar": {
    couleur: "#ffffff",
    rugosite: 0.97,
    texture: { url: "/maison/appartement/textures/jour-crepi.jpg", tailleM: [0.4, 0.4] },
  },
  // Carrelage de la cuisine posé à 45° (même carreau de 33 cm, pivoté).
  "jour-carrelage-45": {
    couleur: "#ffffff",
    rugosite: 0.35,
    texture: {
      url: "/maison/appartement/textures/jour-carrelage-45.jpg",
      tailleM: [0.9334, 0.9334],
    },
  },
  // Plafond du séjour : blanc cassé clair, légère émission pour compenser
  // l'éclairage indirect que le rendu ne calcule pas.
  "jour-plafond": { couleur: "#ffffff", rugosite: 0.95, emission: "#707070" },
  // Blanc cassé des murs blancs du séjour (photo ≈ #e8e4dc) : plus clair que
  // `blanc` de commun.ts, avec une légère émission (éclairage indirect).
  "jour-blanc": { couleur: "#f7f4ee", rugosite: 0.92, emission: "#2e2c29" },
  // Bandeau horizontal sous les fenêtres et tuyaux le long du sol.
  "jour-bandeau": { couleur: "#807e7b", rugosite: 0.8 },
  "jour-tuyau": { couleur: "#5e5f61", rugosite: 0.5 },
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

/**
 * Position du retour (cloison z = Z_R, de x = 0 à x = -0,825) lue dans les
 * murs de commun.ts : la colonne four est collée contre sa face sud et la
 * cuisine suit, quel que soit le recalage retenu par l'orchestrateur.
 */
const retour = murs.find(
  (m) => m.a[0] === 0 && m.b[0] === -0.825 && m.a[1] === m.b[1],
);
const Z_R = retour ? retour.a[1] : 5.1;
/** Début (côté nord) de la colonne four, contre la face sud du retour. */
const Z_COL = Z_R + 0.045;
/** Fin de la colonne (0,62 m de large avec ses joues) = début des meubles bas. */
const Z_BAS = Z_COL + 0.62;
/** Fin sud des meubles bas (le long du réfrigérateur). */
const Z_FIN = 8.41;

/** Baie du mur nord, lue dans commun.ts (meneau central et cadre épaissi). */
const baie = murs
  .find((m) => m.a[0] === 0 && m.a[1] === 0 && m.b[0] === 5.6 && m.b[1] === 0)
  ?.ouvertures?.find((o) => o.type === "fenetre");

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

/**
 * Baie du mur nord : la photo montre deux blocs de trois vantaux séparés par
 * un meneau central plus épais (≈ 13 cm) et un dormant blanc plus large que
 * le cadre standard. Boîtes blanches posées dans le plan du cadre (axe du mur).
 */
function meneauBaie(depuisA: number, l: number, allege: number, h: number): Meuble {
  const e = 0.1;
  return {
    id: "baie-meneau",
    nom: "Meneau central et dormant de la baie",
    position: [depuisA + l / 2, 0],
    bloquant: false,
    estime: true,
    parties: [
      { forme: "boite", taille: [0.13, h, 0.1], materiau: "laque-blanc", decalage: [0, allege + h / 2, 0] },
      { forme: "boite", taille: [e, h, 0.1], materiau: "laque-blanc", decalage: [-l / 2 + e / 2, allege + h / 2, 0] },
      { forme: "boite", taille: [e, h, 0.1], materiau: "laque-blanc", decalage: [l / 2 - e / 2, allege + h / 2, 0] },
      { forme: "boite", taille: [l, e, 0.1], materiau: "laque-blanc", decalage: [0, allege + h - e / 2, 0] },
      { forme: "boite", taille: [l, e, 0.1], materiau: "laque-blanc", decalage: [0, allege + e / 2, 0] },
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
      [-0.825, Z_R],
      [0, Z_R],
    ],
    sol: "carrelage",
    plafond: "jour-plafond",
    meubles: [
      // --- Cuisine le long du mur ouest (du nord au sud : colonne four,
      // plaque, évier, réfrigérateur dans l'angle sud-ouest de l'alcôve).
      {
        // Colonne blanche (caisson et joues blancs, 0,62 × 0,66 m, plus
        // profonde que les meubles bas comme sur la photo de la cuisine),
        // collée contre le retour : porte basse noire laquée, four encastré
        // à façade blanche et vitre noire, bandeau noir au-dessus.
        id: "four-colonne",
        nom: "Colonne four blanche",
        position: [(K - 0.04) / 2, (Z_COL + Z_BAS) / 2],
        estime: true,
        parties: [
          {
            forme: "boite",
            taille: [0.66, 1.45, 0.62],
            materiau: "laque-blanc",
            decalage: [0, 0.825, 0],
          },
          // Pieds (socle en retrait).
          {
            forme: "boite",
            taille: [0.56, 0.1, 0.52],
            materiau: "verre-noir",
            decalage: [-0.02, 0.05, 0],
          },
          // Porte basse noire laquée (entre les joues blanches).
          {
            forme: "boite",
            taille: [0.012, 0.6, 0.54],
            materiau: "noir-brillant",
            decalage: [0.335, 0.42, 0],
          },
          // Four encastré : façade blanche, vitre noire, afficheur.
          {
            forme: "boite",
            taille: [0.014, 0.56, 0.56],
            materiau: "laque-blanc",
            decalage: [0.336, 1.02, 0],
          },
          {
            forme: "boite",
            taille: [0.018, 0.3, 0.4],
            materiau: "verre-noir",
            decalage: [0.34, 0.97, 0],
          },
          {
            forme: "boite",
            taille: [0.016, 0.03, 0.1],
            materiau: "verre-noir",
            decalage: [0.34, 1.25, -0.02],
          },
          // Bandeau noir brillant en haut de façade.
          {
            forme: "boite",
            taille: [0.014, 0.14, 0.58],
            materiau: "noir-brillant",
            decalage: [0.337, 1.42, 0],
          },
        ],
      },
      {
        // Fine bande grise à l'angle du retour, au-dessus de la colonne,
        // jusqu'au plafond (photo séjour-cuisine, x ≈ 0,65) : tranche grise du
        // retour vue de biais, posée en plaque sur la face du mur ouest.
        id: "angle-retour-gris",
        nom: "Bande grise à l'angle du retour",
        position: [F + 0.004, Z_R - 0.06],
        bloquant: false,
        estime: true,
        parties: [
          {
            forme: "boite",
            taille: [0.008, 0.95, 0.16],
            materiau: "gris-sejour",
            decalage: [0, 2.025, 0],
          },
        ],
      },
      {
        // Carrelage pivoté de 45° de la zone cuisine (derrière le bar) ;
        // plaque de 2 mm posée sur le sol, non bloquante.
        id: "sol-cuisine-45",
        nom: "Carrelage cuisine posé à 45°",
        position: [0, 0],
        bloquant: false,
        estime: true,
        parties: [
          {
            forme: "boite",
            taille: [3.225, 0.002, Z_FIN - Z_R],
            materiau: "jour-carrelage-45",
            decalage: [0.9125, 0.001, (Z_R + Z_FIN) / 2],
          },
          {
            forme: "boite",
            taille: [2.4, 0.002, Z_R - 4.42],
            materiau: "jour-carrelage-45",
            decalage: [1.325, 0.001, (4.42 + Z_R) / 2],
          },
        ],
      },
      {
        // Bandeau horizontal sous l'appui des fenêtres, sur tout le mur gris
        // nord, et deux tuyaux de chauffage le long du sol.
        id: "bandeau-tuyaux-nord",
        nom: "Bandeau et tuyaux du mur des fenêtres",
        position: [2.8425, F],
        bloquant: false,
        estime: true,
        parties: [
          {
            forme: "boite",
            taille: [5.435, 0.035, 0.04],
            materiau: "jour-bandeau",
            decalage: [0, 0.895, 0.02],
          },
          {
            forme: "boite",
            taille: [5.435, 0.028, 0.028],
            materiau: "jour-tuyau",
            decalage: [0, 0.075, 0.03],
          },
          {
            forme: "boite",
            taille: [5.435, 0.028, 0.028],
            materiau: "jour-tuyau",
            decalage: [0, 0.125, 0.065],
          },
        ],
      },
      {
        id: "cuisine-bas",
        nom: "Meubles bas noirs laqués + plan de travail",
        position: [K + 0.29, (Z_BAS + Z_FIN) / 2],
        estime: true,
        parties: [
          {
            forme: "boite",
            taille: [0.58, 0.76, Z_FIN - Z_BAS],
            materiau: "noir-brillant",
            decalage: [0, 0.5, 0],
          },
          // Socle en retrait (pieds).
          {
            forme: "boite",
            taille: [0.5, 0.12, Z_FIN - Z_BAS],
            materiau: "verre-noir",
            decalage: [-0.04, 0.06, 0],
          },
          {
            forme: "boite",
            taille: [0.62, 0.035, Z_FIN - Z_BAS],
            materiau: "plan-sombre",
            decalage: [0.02, 0.9, 0],
          },
          // Évier inox (côté réfrigérateur).
          {
            forme: "boite",
            taille: [0.45, 0.02, 0.8],
            materiau: "inox",
            decalage: [0.02, 0.925, 1.495 - (Z_FIN - Z_BAS) / 2],
          },
          // Plaque de cuisson vitrocéramique (côté colonne).
          {
            forme: "boite",
            taille: [0.5, 0.012, 0.58],
            materiau: "verre-noir",
            decalage: [0.02, 0.922, 0.575 - (Z_FIN - Z_BAS) / 2],
          },
        ],
      },
      {
        id: "credence",
        nom: "Crédence blanche à petits carreaux noirs",
        position: [K + 0.3, (Z_BAS + Z_FIN) / 2],
        bloquant: false,
        estime: true,
        parties: [
          {
            forme: "boite",
            taille: [0.01, 0.62, Z_FIN - Z_BAS],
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
        position: [K + 0.25, Z_BAS + 0.58],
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
        position: [K + 0.11, Z_BAS + 1.68],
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
      ...(baie ? [meneauBaie(baie.depuisA, baie.largeur, baie.allege ?? 0, baie.hauteur)] : []),
      radiateurNord("radiateur-1", 1.93),
      radiateurNord("radiateur-2", 3.98),
      // Vantail noir de la porte est (charnière côté sud), ouvert vers la chambre.
      vantail("porte-chambre-brune", 6.04, 5.12, 0, "porte-noire"),
    ],
    lumieres: [
      // Éclairage d'appoint doux (sans ombre) pour éclaircir murs et plafond.
      { type: "lampe", position: [2.8, 1.9, 1.8], intensite: 1.2, portee: 5 },
      // Écartée du bar (à 0,4 m de sa face est au tour 4 : face trop claire).
      { type: "lampe", position: [4.6, 1.9, 5.6], intensite: 1.2, portee: 5 },
      // Éclaire le bout nord du bar, au soleil sur les photos.
      { type: "lampe", position: [2.85, 1.2, 3.4], intensite: 1.3, portee: 2.2 },
      { type: "lampe", position: [0.9, 1.9, 6.8], intensite: 0.8, portee: 4 },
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
        // Recalé au tour 5 (moindres carrés sur le bar, l'angle du retour,
        // le réfrigérateur) : caméra plus à l'est, presque contre la cloison.
        position: [5.42, 1.15, 1.75],
        cible: [2.27, 0.45, 4.36],
        fov: 50,
      },
      {
        id: "sejour-porte-chambre",
        photo: ph("sejour-porte-chambre"),
        // Tour 5 : caméra abaissée (1,56 → 1,32 m) par moindres carrés sur
        // la porte est et le bout du bar (dessus du bar trop bas au tour 4).
        position: [1.05, 1.32, 1.47],
        cible: [4.02, 0.53, 3.66],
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
