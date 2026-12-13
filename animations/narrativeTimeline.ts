import { gsap } from "gsap";
import { SplitText } from "gsap/SplitText";
import { stops } from "@/lib/tour/layout";

gsap.registerPlugin(SplitText);

/** Durées exprimées en progression globale du parcours (timeline de durée 1). */
const IN = 0.018;
const OUT = 0.014;
const STAGGER = 0.0016;

/**
 * Construit la timeline typographique synchronisée sur la progression de la
 * visite : chaque texte apparaît mot à mot pendant l'arrêt dans sa pièce, puis
 * se dissipe avant le déplacement. Pilotée par `progress()`, donc réversible.
 */
export function buildNarrativeTimeline(root: HTMLElement) {
  const tl = gsap.timeline({ paused: true, defaults: { ease: "none" } });
  const splits: SplitText[] = [];

  for (const stop of stops) {
    const el = root.querySelector<HTMLElement>(`[data-block="${stop.id}"]`);
    if (!el) continue;
    const first = stop.index === 0;
    const last = stop.index === stops.length - 1;
    const dwell = stop.dwellEnd - stop.start;
    const enter = stop.start + dwell * 0.1;
    const exit = stop.start + dwell * 0.88;
    const titles = el.querySelectorAll<HTMLElement>("[data-split]");
    const words = [...titles].flatMap((t) => {
      const split = SplitText.create(t, { type: "words", mask: "words", wordsClass: "word" });
      splits.push(split);
      return split.words as HTMLElement[];
    });
    const fades = el.querySelectorAll<HTMLElement>("[data-fade]");

    if (!first) {
      tl.fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.002 }, enter);
      tl.fromTo(
        words,
        { yPercent: 115, rotate: 2 },
        { yPercent: 0, rotate: 0, duration: IN, stagger: STAGGER, ease: "power3.out" },
        enter,
      );
      tl.fromTo(
        fades,
        { autoAlpha: 0, y: 18, filter: "blur(6px)" },
        { autoAlpha: 1, y: 0, filter: "blur(0px)", duration: IN, stagger: IN * 0.35, ease: "power2.out" },
        enter + IN * 0.4,
      );
    }
    if (!last) {
      tl.to(el, { autoAlpha: 0, y: -24, filter: "blur(8px)", duration: OUT, ease: "power1.in" }, exit - OUT);
    }
  }
  tl.set({}, {}, 1);
  return {
    timeline: tl,
    revert: () => {
      tl.kill();
      splits.forEach((s) => s.revert());
    },
  };
}
