import type { TourStop } from "@/types/tour";

/**
 * Le parcours de la page d'accueil : une suite de panoramas 360° photographiques
 * (pièces réelles), reliés par des transitions de déplacement.
 *
 * Conventions d'angles (degrés) :
 * - `yaw` 0 regarde le centre de l'image équirectangulaire, positif vers la droite ;
 * - `pitch` positif vers le haut.
 * Les angles de chaque pièce se règlent avec `?tour-debug` : le cap et l'inclinaison
 * du regard s'affichent à l'écran, et l'on peut regarder librement autour de soi.
 *
 * `panorama` désigne une entrée de `content/panoramas.json` : les fichiers sont
 * produits dans `public/tour/` par `npm run assets:panoramas`.
 */
export const tourStops: readonly TourStop[] = [
  {
    id: "villa",
    label: "Villa",
    panorama: "villa",
    weight: 1.15,
    path: [-18, 12, 34],
    pitch: -2,
    room: { radius: 4.5, eye: 1.55, ceiling: 1.35 },
    exit: { yaw: 34, distance: 2.6, label: "Continuer la visite" },
    narrative: {
      align: "left",
      lines: [
        { kind: "brand", text: "IMERSA" },
        { kind: "title", text: "L’immobilier prend une nouvelle dimension." },
        { kind: "lead", text: "Transformez chaque propriété en une expérience immersive." },
      ],
    },
  },
  {
    id: "salon",
    label: "Salon",
    panorama: "salon",
    weight: 1,
    path: [0, -26, 18],
    pitch: -3,
    room: { radius: 4, eye: 1.5, ceiling: 1.3 },
    exit: { yaw: 18, distance: 2.4, label: "Passer dans la pièce suivante" },
    narrative: {
      align: "right",
      lines: [
        { kind: "eyebrow", text: "02 — Le salon" },
        { kind: "title", text: "Chaque espace raconte une histoire." },
        { kind: "lead", text: "Offrez à vos clients la liberté de la découvrir." },
      ],
    },
  },
  {
    id: "loft",
    label: "Loft",
    panorama: "loft",
    weight: 1,
    path: [0, 30, -12],
    pitch: 2,
    room: { radius: 6, eye: 1.6, ceiling: 3.2 },
    exit: { yaw: -12, distance: 3, label: "Continuer la visite" },
    narrative: {
      align: "left",
      lines: [
        { kind: "eyebrow", text: "03 — Le loft" },
        { kind: "title", text: "Explorez au-delà des images." },
        { kind: "lead", text: "Une nouvelle façon de découvrir, ressentir et présenter les lieux." },
      ],
    },
  },
  {
    id: "chateau",
    label: "Château",
    panorama: "chateau",
    weight: 1.1,
    path: [0, -32, 10],
    pitch: 6,
    room: { radius: 8, eye: 1.65, ceiling: 5 },
    exit: { yaw: 10, distance: 3.4, label: "Dernière étape" },
    narrative: {
      align: "center",
      lines: [
        { kind: "eyebrow", text: "04 — Le château" },
        { kind: "title", text: "Aucune limite à l’exploration." },
        { kind: "lead", text: "Du plus petit appartement aux propriétés d’exception." },
      ],
    },
  },
  {
    id: "imersa",
    label: "À vous",
    panorama: "finale",
    weight: 1.2,
    path: [0, 40, 70],
    pitch: 0,
    room: { radius: 5, eye: 1.55, ceiling: 1.4 },
    narrative: {
      align: "left",
      cta: true,
      lines: [
        { kind: "eyebrow", text: "05 — IMERSA" },
        { kind: "title", text: "Créez des expériences immobilières extraordinaires." },
        {
          kind: "lead",
          text: "La nouvelle génération de visites virtuelles pour les professionnels de l’immobilier.",
        },
      ],
    },
  },
];

/** Part de chaque étape (sauf la dernière) consacrée au déplacement vers la suivante. */
export const TRANSITION_SHARE = 0.32;
