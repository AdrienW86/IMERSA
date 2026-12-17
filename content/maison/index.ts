import type { Maison } from "@/lib/maison/types";
import { appartement } from "./appartement";
import { essai } from "./essai";
import { haguenau } from "./haguenau";

/**
 * Modèles disponibles, ouverts par /maison?m=<id>.
 * Chaque modèle vit dans son propre fichier (et ses photos dans
 * public/maison/<id>/) pour que plusieurs maisons évoluent sans se gêner.
 */
export const maisons: Record<string, Maison> = {
  appartement,
  essai,
  haguenau,
};
