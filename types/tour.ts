export interface NarrativeLine {
  kind: "eyebrow" | "title" | "lead" | "brand";
  text: string;
}

export interface TourNarrative {
  align: "left" | "right" | "center";
  lines: readonly NarrativeLine[];
  /** Affiche les appels à l'action. */
  cta?: boolean;
}

/**
 * Volume approximatif de la pièce autour du point de prise de vue (mètres) :
 * il sert de géométrie de projection pendant les déplacements.
 */
export interface RoomProxy {
  /** Distance moyenne aux murs. */
  radius: number;
  /** Hauteur de l'objectif au-dessus du sol. */
  eye: number;
  /** Distance de l'objectif au plafond. */
  ceiling: number;
}

export interface TourStop {
  id: string;
  /** Nom court affiché dans le rail de navigation. */
  label: string;
  /** Identifiant du panorama (content/panoramas.json). */
  panorama: string;
  /** Poids relatif dans la longueur de scroll. */
  weight: number;
  /**
   * Caps successifs du regard pendant l'arrêt (degrés). Le premier est le cap
   * d'arrivée (direction de marche), le dernier doit faire face à la sortie.
   */
  path: readonly number[];
  /** Inclinaison du regard pendant l'arrêt (degrés). */
  pitch: number;
  room: RoomProxy;
  /** Passage vers l'étape suivante (absent pour la dernière). */
  exit?: { yaw: number; distance: number; label: string };
  narrative: TourNarrative;
}

/** Étape placée sur la progression globale du parcours (0 → 1). */
export interface ResolvedStop extends TourStop {
  index: number;
  start: number;
  end: number;
  /** Fin de l'arrêt et début du déplacement vers l'étape suivante. */
  dwellEnd: number;
}

export interface PanoramaAsset {
  id: string;
  /** Identifiant Poly Haven. */
  slug: string;
  title: string;
  author: string;
  license: string;
  url: string;
  /** Cadrage de la vue à plat (parcours sans WebGL). */
  poster?: { yaw: number; pitch: number };
}
