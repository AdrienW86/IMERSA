/** Visites créées par les agences (table `tours`, voir supabase/migrations). */

export type TourStatus = "uploading" | "queued" | "processing" | "ready" | "failed";

/** Réglages de la marche libre, calculés par le programme de reconstruction. */
export interface TourView {
  /** Position des yeux au départ (mètres, Y vers le haut, sol à 0). */
  start: [number, number, number];
  /** Cap initial du regard (degrés). */
  yaw: number;
  /** Zone praticable [minX, minZ, maxX, maxZ] (mètres). */
  bounds: [number, number, number, number];
}

export interface Tour {
  id: string;
  title: string;
  status: TourStatus;
  frame_count: number;
  progress: number;
  stage: string | null;
  scan_url: string | null;
  view: TourView | null;
  error: string | null;
  created_at: string;
  ready_at: string | null;
}

export interface PublicTour {
  id: string;
  title: string;
  scan_url: string;
  view: TourView;
  agency_name: string | null;
}

export const statusLabel: Record<TourStatus, string> = {
  uploading: "Envoi incomplet",
  queued: "En attente de calcul",
  processing: "Calcul en cours",
  ready: "Prête",
  failed: "Échec",
};

/** Chemin d'une photo de capture dans le stockage : <agence>/<visite>/0001.jpg. */
export function framePath(owner: string, tourId: string, index: number) {
  return `${owner}/${tourId}/${String(index + 1).padStart(4, "0")}.jpg`;
}

export function tourUrl(origin: string, id: string) {
  return `${origin}/v/${id}`;
}

export function embedCode(origin: string, id: string, title: string) {
  const safe = title.replace(/[<>"&]/g, "");
  return `<iframe src="${tourUrl(origin, id)}?embed=1" title="${safe} — visite IMERSA" width="100%" height="600" style="border:0;border-radius:8px" allow="fullscreen; xr-spatial-tracking" allowfullscreen loading="lazy"></iframe>`;
}
