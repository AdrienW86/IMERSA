import type { RoomProxy } from "@/types/tour";

/**
 * Visites d'exemple de la page /visites : chaque visite est un ensemble de
 * panoramas 360° reliés par des points de passage (navigation au clic, comme une
 * visite immobilière classique).
 *
 * Conventions d'angles identiques à `content/tour.ts` (degrés, `yaw` 0 au centre
 * de l'image équirectangulaire, positif vers la droite ; `pitch` positif vers le haut).
 * Les fichiers sont lus dans `public/tour/<panorama>-{preview,4k,6k,poster}.webp`.
 * Ajouter `?tour-debug` à l'URL affiche le cap et l'inclinaison du regard pour régler
 * les points de passage.
 */

export interface VisitHotspot {
  /** Scène de destination. */
  to: string;
  /** Position du point de passage dans le panorama (degrés). */
  yaw: number;
  pitch?: number;
  label: string;
  /** Distance parcourue vers le point de passage pendant la transition (mètres). */
  distance?: number;
  /** Cap du regard à l'arrivée (par défaut, le cap initial de la scène). */
  arriveYaw?: number;
}

export interface VisitScene {
  id: string;
  label: string;
  panorama: string;
  /** Cap et inclinaison du regard à l'ouverture de la scène. */
  yaw: number;
  pitch: number;
  room: RoomProxy;
  hotspots: readonly VisitHotspot[];
}

/**
 * Scan 3D photoréaliste du lieu (Gaussian splatting : .spz, .ply, .splat, .ksplat,
 * .sog), parcouru librement à hauteur d'yeux. Fichier dans `public/scans/`.
 * Les positions se règlent avec `?tour-debug`, qui affiche la position du visiteur.
 */
export interface VisitScan {
  url: string;
  /** Nom du fichier, quand l'URL ne porte pas l'extension (fichier choisi par le visiteur). */
  fileName?: string;
  /** Point de départ : position des yeux du visiteur (mètres). */
  start: [number, number, number];
  /** Cap initial du regard (degrés). */
  yaw?: number;
  /** Zone praticable [minX, minZ, maxX, maxZ] (mètres). */
  bounds?: [number, number, number, number];
  /** Retourne le scan (la plupart des applications de capture l'exportent à l'envers). */
  flip?: boolean;
  scale?: number;
  offset?: [number, number, number];
}

export interface Visit {
  id: string;
  name: string;
  place: string;
  description: string;
  /**
   * Vrai tant que les photos du lieu ne sont pas intégrées : la visite utilise
   * alors des panoramas de démonstration, et la page l'indique.
   */
  placeholder: boolean;
  start: string;
  /** Scan 3D du lieu : active la visite libre. */
  scan?: VisitScan;
  scenes: readonly VisitScene[];
}

export const visits: readonly Visit[] = [
  {
    id: "chateau-de-projan",
    name: "Château de Projan",
    place: "Projan, Gers",
    description:
      "Un château devenu hôtel et restaurant. Passez du hall d’entrée au salon, puis jusqu’à la chambre.",
    placeholder: true,
    start: "hall",
    scenes: [
      {
        id: "hall",
        label: "Hall d’entrée",
        panorama: "chateau",
        yaw: 15,
        pitch: 4,
        room: { radius: 8, eye: 1.65, ceiling: 5 },
        hotspots: [{ to: "salon", yaw: 45, label: "Salon", distance: 3.6 }],
      },
      {
        id: "salon",
        label: "Salon",
        panorama: "salon",
        yaw: -60,
        pitch: -3,
        room: { radius: 3.4, eye: 1.45, ceiling: 1.25 },
        hotspots: [
          { to: "chambre", yaw: -92, label: "Chambre", distance: 2.4 },
          { to: "hall", yaw: -140, label: "Hall d’entrée", distance: 2.4, arriveYaw: -135 },
        ],
      },
      {
        id: "chambre",
        label: "Chambre",
        panorama: "finale",
        yaw: -120,
        pitch: 0,
        room: { radius: 5, eye: 1.55, ceiling: 1.4 },
        hotspots: [{ to: "salon", yaw: -160, label: "Salon", distance: 2.4, arriveYaw: 88 }],
      },
    ],
  },
  {
    id: "parc-de-gouts",
    name: "Parc de Gouts",
    place: "Gouts",
    description:
      "Explorez le lieu d’un espace à l’autre, à votre rythme.",
    placeholder: true,
    start: "entree",
    scenes: [
      {
        id: "entree",
        label: "Entrée",
        panorama: "villa",
        yaw: -10,
        pitch: -2,
        room: { radius: 3.6, eye: 1.5, ceiling: 1.2 },
        hotspots: [{ to: "atelier", yaw: -58, label: "Grande salle", distance: 2.8 }],
      },
      {
        id: "atelier",
        label: "Grande salle",
        panorama: "loft",
        yaw: 70,
        pitch: 2,
        room: { radius: 4.5, eye: 1.6, ceiling: 2.4 },
        hotspots: [{ to: "entree", yaw: 120, label: "Entrée", distance: 2.8, arriveYaw: 122 }],
      },
    ],
  },
];
