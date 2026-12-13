import { createStore, useStore } from "zustand";

export type ExperienceStatus = "detecting" | "loading" | "running" | "fallback";

export interface ExperienceState {
  /** Progression demandée par le scroll (0 → 1). */
  target: number;
  /** Progression effective, lissée par le moteur de visite. */
  progress: number;
  /** Index de l'étape affichée. */
  stopIndex: number;
  status: ExperienceStatus;
  /** Avancement du chargement initial (0 → 1). */
  loadProgress: number;
  reducedMotion: boolean;
  /** Appareil tactile à petit écran. */
  mobile: boolean;
  /** La visite est visible à l'écran (sinon le rendu est suspendu). */
  inView: boolean;
  /** Saut masqué par un fondu : sortie, chargement, entrée. */
  jump: { to: number; phase: "out" | "in" } | null;
  /** Le déplacement attend le chargement de la pièce suivante. */
  waiting: boolean;
  /** Le visiteur a déjà regardé autour de lui (masque l'indication). */
  looked: boolean;
  /** Affiche le cap et l'inclinaison du regard (?tour-debug). */
  debug: boolean;
  fallbackReason: string | null;
}

export const experienceStore = createStore<ExperienceState>(() => ({
  target: 0,
  progress: 0,
  stopIndex: 0,
  status: "detecting",
  loadProgress: 0,
  reducedMotion: false,
  mobile: false,
  inView: true,
  jump: null,
  waiting: false,
  looked: false,
  debug: false,
  fallbackReason: null,
}));

/** Demande un raccord masqué (fondu) vers une progression donnée. */
export function requestJump(to: number) {
  if (experienceStore.getState().jump) return;
  experienceStore.setState({ jump: { to: Math.min(Math.max(to, 0), 1), phase: "out" } });
}

export function useExperience<T>(selector: (state: ExperienceState) => T): T {
  return useStore(experienceStore, selector);
}

export function enterFallback(reason: string) {
  experienceStore.setState({ status: "fallback", fallbackReason: reason });
}
