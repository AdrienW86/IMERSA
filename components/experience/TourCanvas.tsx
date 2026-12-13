"use client";

import { useEffect, useRef, useState } from "react";
import { enterFallback, useExperience } from "@/lib/experience-store";
import { scrollToProgressSmooth } from "@/lib/scroll";
import { TourEngine, type DebugState, type HotspotState } from "@/lib/tour/engine";

/**
 * Surface de rendu de la visite, repère de passage vers la pièce suivante et
 * indication « regardez autour de vous ».
 */
export default function TourCanvas({ mobile, debug }: { mobile: boolean; debug: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const hotspot = useRef<HTMLButtonElement>(null);
  const hotspotLabel = useRef<HTMLSpanElement>(null);
  const hotspotTarget = useRef(0);
  const debugBox = useRef<HTMLPreElement>(null);
  const looked = useExperience((s) => s.looked);
  const status = useExperience((s) => s.status);
  const [hintVisible, setHintVisible] = useState(false);

  useEffect(() => {
    if (!canvas.current) return;
    let engine: TourEngine;
    try {
      engine = new TourEngine(canvas.current, {
        mobile,
        debug,
        onFatal: (reason) => enterFallback(reason),
        onHotspot: (h: HotspotState) => {
          const el = hotspot.current;
          if (!el) return;
          el.style.transform = `translate3d(${h.x.toFixed(1)}px, ${h.y.toFixed(1)}px, 0)`;
          if (el.dataset.visible !== String(h.visible)) el.dataset.visible = String(h.visible);
          if (h.visible) {
            hotspotTarget.current = h.target;
            if (hotspotLabel.current && hotspotLabel.current.textContent !== h.label) {
              hotspotLabel.current.textContent = h.label;
            }
          }
        },
        onDebug: debug
          ? (d: DebugState) => {
              if (debugBox.current) {
                debugBox.current.textContent = `pièce ${d.stop}\ncap ${d.yaw.toFixed(1)}°\ninclinaison ${d.pitch.toFixed(1)}°\nprogression ${d.progress.toFixed(4)}`;
              }
            }
          : undefined,
      });
    } catch (error) {
      console.error("[IMERSA] Démarrage de la visite impossible", error);
      enterFallback("webgl");
      return;
    }
    return () => engine.dispose();
  }, [mobile, debug]);

  // L'indication de regard libre apparaît peu après l'ouverture, jusqu'au premier geste.
  useEffect(() => {
    if (status !== "running" || looked) return;
    const show = setTimeout(() => setHintVisible(true), 2600);
    const hide = setTimeout(() => setHintVisible(false), 9000);
    return () => {
      clearTimeout(show);
      clearTimeout(hide);
    };
  }, [status, looked]);

  return (
    <>
      <canvas
        ref={canvas}
        aria-label="Visite à 360° : faites défiler pour avancer, faites glisser pour regarder autour de vous"
        role="img"
        className="tour-canvas absolute inset-0 h-full w-full"
      />
      <button
        ref={hotspot}
        type="button"
        data-visible="false"
        tabIndex={-1}
        aria-hidden
        onClick={() => scrollToProgressSmooth(hotspotTarget.current)}
        className="tour-hotspot pointer-events-auto absolute left-0 top-0 z-[16]"
      >
        <span className="tour-hotspot-ring" />
        <span ref={hotspotLabel} className="tour-hotspot-label" />
      </button>
      <div
        aria-hidden
        className={`pointer-events-none absolute left-1/2 top-[30%] z-[17] -translate-x-1/2 -translate-y-1/2 transition-opacity duration-700 ${
          hintVisible && !looked ? "opacity-100" : "opacity-0"
        }`}
      >
        <div className="flex items-center gap-4 rounded-full border border-bone/25 bg-black/25 px-5 py-3 text-[0.62rem] font-medium uppercase tracking-[0.35em] text-bone/90 backdrop-blur-md">
          <span className="tour-hint-hand" />
          {mobile ? "Glissez pour regarder" : "Faites glisser pour regarder"}
        </div>
      </div>
      {debug && (
        <pre
          ref={debugBox}
          className="pointer-events-none absolute left-4 top-24 z-[70] rounded bg-black/60 px-3 py-2 font-mono text-xs text-bone"
        />
      )}
    </>
  );
}
