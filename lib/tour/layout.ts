import { TRANSITION_SHARE, tourStops } from "@/content/tour";
import type { ResolvedStop } from "@/types/tour";

const totalWeight = tourStops.reduce((sum, s) => sum + s.weight, 0);

/** Étapes placées sur la progression globale (0 → 1), proportionnellement à leur poids. */
export const stops: readonly ResolvedStop[] = (() => {
  let cursor = 0;
  return tourStops.map((stop, index) => {
    const start = cursor;
    const end = index === tourStops.length - 1 ? 1 : cursor + stop.weight / totalWeight;
    cursor = end;
    const last = index === tourStops.length - 1;
    const dwellEnd = last ? end : end - (end - start) * TRANSITION_SHARE;
    return { ...stop, index, start, end, dwellEnd };
  });
})();

export const journeyWeight = totalWeight;

/** Progression globale d'un instant exprimé en progression locale d'une étape. */
export function toGlobal(stopId: string, local: number) {
  const s = stops.find((stop) => stop.id === stopId);
  if (!s) return 0;
  return s.start + local * (s.end - s.start);
}

/** Point d'entrée d'une étape : juste après l'arrivée, regard posé. */
export function entryOf(index: number) {
  const s = stops[index];
  return index === 0 ? 0 : s.start + (s.dwellEnd - s.start) * 0.08;
}

export function stopAt(progress: number) {
  for (const s of stops) if (progress < s.end) return s;
  return stops[stops.length - 1];
}

const smooth = (t: number) => t * t * (3 - 2 * t);
const smoother = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const clamp01 = (t: number) => Math.min(Math.max(t, 0), 1);

/** Interpolation de Catmull-Rom sur une suite de valeurs régulièrement espacées. */
function catmull(values: readonly number[], t: number) {
  if (values.length === 1) return values[0];
  const n = values.length - 1;
  const x = clamp01(t) * n;
  const i = Math.min(Math.floor(x), n - 1);
  const u = x - i;
  const p0 = values[Math.max(i - 1, 0)];
  const p1 = values[i];
  const p2 = values[i + 1];
  const p3 = values[Math.min(i + 2, n)];
  const u2 = u * u;
  const u3 = u2 * u;
  return 0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 + (-p0 + 3 * p1 - 3 * p2 + p3) * u3);
}

/** Pose de la caméra dans un panorama. */
export interface PanoPose {
  stop: ResolvedStop;
  /** Cap et inclinaison du regard dans le repère du panorama (degrés). */
  yaw: number;
  pitch: number;
  /** Déplacement de l'objectif depuis le point de prise de vue (mètres, repère du panorama). */
  offset: readonly [number, number, number];
}

export interface TourFrame {
  a: PanoPose;
  /** Panorama de destination pendant un déplacement. */
  b: PanoPose | null;
  /** Part du panorama de destination dans l'image (0 → 1). */
  blend: number;
  /** Avancement du déplacement (0 → 1), 0 hors déplacement. */
  travel: number;
  /** Progression de l'arrêt en cours (0 → 1), utile au texte et aux repères. */
  dwell: number;
}

const DEG = Math.PI / 180;

function forward(yawDeg: number, distance: number): [number, number, number] {
  return [Math.sin(yawDeg * DEG) * distance, 0, -Math.cos(yawDeg * DEG) * distance];
}

/**
 * Pose complète pour une progression : regard guidé pendant l'arrêt, puis
 * avancée vers la sortie, fondu vers la pièce suivante et fin de l'avancée dans celle-ci.
 */
export function frameAt(progress: number, reducedMotion = false): TourFrame {
  const p = clamp01(progress);
  const stop = stopAt(p);
  const next = stops[stop.index + 1];

  if (p < stop.dwellEnd || !next || !stop.exit) {
    const dwell = clamp01((p - stop.start) / Math.max(stop.dwellEnd - stop.start, 1e-6));
    const yaw = reducedMotion ? stop.path[Math.round(dwell * (stop.path.length - 1))] : catmull(stop.path, smooth(dwell));
    return {
      a: { stop, yaw, pitch: stop.pitch, offset: [0, 0, 0] },
      b: null,
      blend: 0,
      travel: 0,
      dwell,
    };
  }

  const s = clamp01((p - stop.dwellEnd) / (stop.end - stop.dwellEnd));
  if (reducedMotion) {
    // Mouvements réduits : simple fondu, sans déplacement.
    const blend = smooth(clamp01((s - 0.3) / 0.4));
    return {
      a: { stop, yaw: stop.exit.yaw, pitch: 0, offset: [0, 0, 0] },
      b: { stop: next, yaw: next.path[0], pitch: 0, offset: [0, 0, 0] },
      blend,
      travel: s,
      dwell: 1,
    };
  }

  // Le regard se redresse à l'horizontale pendant l'avancée.
  const level = smooth(clamp01(s / 0.35));
  const pitchA = stop.pitch * (1 - level);
  const pitchB = next.pitch * smooth(clamp01((s - 0.65) / 0.35));
  const pitch = s < 0.5 ? pitchA : pitchB;

  // Avancée continue : la distance parcourue dans la pièce de départ, puis la
  // distance restante dans la pièce d'arrivée, avec une vitesse sans à-coup.
  const move = smoother(s);
  const blend = smooth(clamp01((s - 0.36) / 0.3));
  const dA = stop.exit.distance;
  const dB = stop.exit.distance * 0.75;
  return {
    a: { stop, yaw: stop.exit.yaw, pitch, offset: forward(stop.exit.yaw, dA * move) },
    b: { stop: next, yaw: next.path[0], pitch, offset: forward(next.path[0], -dB * (1 - move)) },
    blend,
    travel: s,
    dwell: 1,
  };
}
