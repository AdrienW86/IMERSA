import panoramas from "./panoramas.json";
import type { PanoramaAsset } from "@/types/tour";

/** Origine et licence de chaque panorama de la visite (voir aussi ASSETS.md). */
export const credits = (panoramas as PanoramaAsset[]).map((p) => ({
  asset: `Panorama 360° « ${p.title} »`,
  file: `public/tour/${p.id}-*.webp`,
  author: p.author,
  license: p.license,
  url: p.url,
}));
