/**
 * Description d'une maison à partir de son plan.
 *
 * Repère : toutes les longueurs sont en mètres, lues sur le plan.
 * - x croît vers la droite du plan, z vers le bas du plan (origine : coin
 *   haut-gauche du plan), y est la hauteur depuis le sol fini du niveau.
 * - Un mur est un segment [a, b] dont l'épaisseur est centrée sur le segment.
 *
 * Chaque valeur reprise du plan doit pouvoir être retrouvée sur le plan
 * (cote écrite). Une valeur estimée à partir d'une photo ou d'une échelle se
 * signale avec `estime: true` pour qu'elle apparaisse dans la liste des écarts.
 */

export type Vec2 = [number, number];

/** Matériau physique simple, réglé à l'œil contre la photo. */
export interface Materiau {
  /** Couleur de base, en hexadécimal (#rrggbb). */
  couleur: string;
  /** 0 = miroir, 1 = mat. */
  rugosite?: number;
  /** 0 = diélectrique (bois, plâtre), 1 = métal. */
  metal?: number;
  /** Texture répétée (chemin sous /public), et sa taille réelle en mètres. */
  texture?: { url: string; tailleM: Vec2 };
  /** Légère émission (lampes, écrans). */
  emission?: string;
  /** 0..1, pour le verre. */
  opacite?: number;
}

export interface Ouverture {
  type: "porte" | "fenetre" | "baie" | "passage";
  /** Distance depuis l'extrémité `a` du mur jusqu'au bord de l'ouverture. */
  depuisA: number;
  largeur: number;
  hauteur: number;
  /** Hauteur d'allège (0 pour une porte). */
  allege?: number;
  /** Fenêtres : nombre de vantaux (montants dessinés), sinon déduit de la largeur. */
  vantaux?: number;
  /** Matériau du cadre de fenêtre (blanc par défaut). */
  cadre?: string;
  estime?: boolean;
}

export interface Mur {
  a: Vec2;
  b: Vec2;
  epaisseur: number;
  /** Hauteur sous plafond si différente de celle du niveau. */
  hauteur?: number;
  ouvertures?: Ouverture[];
  /** Matériau de chaque face, vu depuis la gauche / la droite du segment a→b. */
  faceGauche?: string;
  faceDroite?: string;
  /** Niveau du mur (voir Maison.niveaux) ; sans valeur : le premier niveau. */
  niveau?: string;
  estime?: boolean;
}

export type Forme =
  | { forme: "boite"; taille: [number, number, number] }
  | { forme: "cylindre"; rayon: number; hauteur: number }
  | { forme: "sphere"; rayon: number }
  /** Modèle glTF placé sous /public ; son origine doit être au sol. */
  | { forme: "modele"; url: string; echelle?: number };

/** Une pièce de mobilier : un ou plusieurs volumes simples, ou un modèle. */
export interface Meuble {
  id: string;
  nom: string;
  /** Position du centre au sol, dans le repère du plan. */
  position: Vec2;
  /** Rotation autour de la verticale, en degrés. */
  rotation?: number;
  parties: Array<
    Forme & {
      materiau: string;
      decalage?: [number, number, number];
      /** Rotation propre de la partie, en degrés autour de x, y, z. */
      rotation?: [number, number, number];
      /** Étirement de la partie (ex. table ovale à partir d'un cylindre). */
      etirement?: [number, number, number];
    }
  >;
  /** Volume bloquant au sol (sinon calculé à partir des parties). */
  bloquant?: boolean;
  estime?: boolean;
}

export interface Lumiere {
  type: "plafonnier" | "lampe" | "spot";
  position: [number, number, number];
  couleur?: string;
  /** En candelas approximatives (rendu physique de Three.js). */
  intensite: number;
  portee?: number;
}

/** Point de vue d'une photo, pour comparer le rendu à la réalité. */
export interface PointDeVue {
  id: string;
  /** Chemin de la photo de référence sous /public. */
  photo: string;
  /** Position de l'appareil (x, hauteur, z). */
  position: [number, number, number];
  /** Point visé (x, hauteur, z). */
  cible: [number, number, number];
  /** Champ de vision vertical en degrés, estimé d'après la photo. */
  fov: number;
}

export interface Piece {
  id: string;
  nom: string;
  /** Contour intérieur du sol, sens indifférent. */
  contour: Vec2[];
  sol: string;
  plafond: string;
  hauteur?: number;
  meubles?: Meuble[];
  /** Positions relatives au sol du niveau de la pièce. */
  lumieres?: Lumiere[];
  /** Positions absolues (hauteur depuis le sol du premier niveau). */
  vues?: PointDeVue[];
  /** Niveau de la pièce (voir Maison.niveaux) ; sans valeur : le premier niveau. */
  niveau?: string;
  /** Pas de plafond plat (rampants, dessous d'escalier décrits par des surfaces). */
  sansPlafond?: boolean;
  /** Pas de sol (trémie d'escalier). */
  sansSol?: boolean;
}

/** Un étage : tout ce qui y est rattaché est décalé de son altitude. */
export interface Niveau {
  id: string;
  nom: string;
  /** Altitude du sol fini, en mètres, depuis le sol fini du premier niveau. */
  altitude: number;
  hauteurSousPlafond?: number;
}

/**
 * Polygone plan et convexe placé librement dans l'espace : rampants sous
 * toiture, dessous d'escalier, châssis de fenêtre de toit…
 * Points en [x, hauteur, z], hauteur relative au niveau.
 */
export interface Surface {
  id: string;
  niveau?: string;
  points: Array<[number, number, number]>;
  materiau: string;
  /** Visible des deux côtés (sinon seulement du côté où les points tournent dans le sens trigonométrique). */
  doubleFace?: boolean;
  estime?: boolean;
}

/**
 * Escalier entre deux niveaux, décrit par sa ligne de foulée (de la première
 * marche au palier d'arrivée). Le visiteur le monte en marchant dessus.
 */
export interface Escalier {
  id: string;
  de: string;
  vers: string;
  /** Ligne de foulée, du pied de l'escalier à l'arrivée. */
  trace: Vec2[];
  largeur: number;
  /** Nombre de hauteurs (contremarches). */
  marches: number;
  epaisseurMarche?: number;
  materiauMarche: string;
  /** Contremarches pleines (sinon escalier ajouré). */
  materiauContremarche?: string;
  /** Face inférieure (paillasse) vue d'en dessous. */
  materiauDessous?: string;
  /** Garde-corps à barreaux, côté gauche et/ou droit en montant. */
  gardeCorps?: { cote: "gauche" | "droite"; depuis?: number; jusqua?: number; materiau: string }[];
  estime?: boolean;
}

/** Une section confiée à un couple agent de conception / agent critique. */
export interface Section {
  id: string;
  nom: string;
  pieces: string[];
}

export interface Maison {
  nom: string;
  /** Source des cotes : nom du fichier du plan et éventuelle échelle. */
  source: string;
  hauteurSousPlafond: number;
  materiaux: Record<string, Materiau>;
  murs: Mur[];
  pieces: Piece[];
  sections: Section[];
  /** Étages. Sans cette liste, la maison est de plain-pied (altitude 0). */
  niveaux?: Niveau[];
  escaliers?: Escalier[];
  surfaces?: Surface[];
  /** Point de départ du visiteur (x, z) et direction du regard en degrés. */
  depart: { position: Vec2; cap: number; niveau?: string };
  /**
   * Projeter les photos sur le modèle par défaut (oui si absent). À couper
   * tant que les points de vue ne sont pas calés au pixel : sinon images doublées.
   * ?photos=1 ou ?photos=0 dans l'URL l'emporte.
   */
  projectionPhotos?: boolean;
  /** Couleur du ciel vu par les fenêtres. */
  ciel?: string;
  /** Sol extérieur (pelouse, terrasse) autour de la maison. */
  exterieur?: { materiau: string; altitude?: number };
  /** Lumière du jour : direction d'où vient le soleil (azimut, hauteur en degrés). */
  soleil?: { azimut: number; elevation: number; intensite: number };
}
