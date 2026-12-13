"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { PanoramaRenderer, type SlotState } from "@/lib/tour/renderer";
import { TextureManager } from "@/lib/tour/textures";
import type { Visit, VisitHotspot, VisitScene } from "@/content/visits";

const DEG = Math.PI / 180;
const TURN_SECONDS = 0.55;
const MOVE_SECONDS = 1.7;

const clamp = (v: number, a: number, b: number) => Math.min(Math.max(v, a), b);
const clamp01 = (v: number) => clamp(v, 0, 1);
const smooth = (t: number) => t * t * (3 - 2 * t);
const smoother = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const noopSubscribe = () => () => undefined;
const wrap180 = (a: number) => ((((a + 180) % 360) + 360) % 360) - 180;

function forward(yawDeg: number, distance: number): [number, number, number] {
  return [Math.sin(yawDeg * DEG) * distance, 0, -Math.cos(yawDeg * DEG) * distance];
}

interface Transition {
  from: VisitScene;
  to: VisitScene;
  hotspot: VisitHotspot;
  /** Cap du regard au moment du clic. */
  startYaw: number;
  startPitch: number;
  time: number;
}

/**
 * Visite à 360° navigable au clic : on regarde librement en faisant glisser, et
 * les points de passage font avancer jusqu'à la pièce suivante (même moteur de
 * rendu et même transition « on avance » que la page d'accueil).
 */
export function VisitViewer({ visit }: { visit: Visit }) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const hotspotEls = useRef<(HTMLButtonElement | null)[]>([]);
  const debugBox = useRef<HTMLPreElement>(null);
  const goRef = useRef<(sceneId: string, hotspot?: VisitHotspot) => void>(() => undefined);
  const [sceneId, setSceneId] = useState(visit.start);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [moving, setMoving] = useState(false);
  const [looked, setLooked] = useState(false);
  const debug = useSyncExternalStore(
    noopSubscribe,
    () => new URLSearchParams(window.location.search).has("tour-debug"),
    () => false,
  );

  const scene = visit.scenes.find((s) => s.id === sceneId) ?? visit.scenes[0];

  useEffect(() => {
    const el = canvas.current;
    const box = root.current;
    if (!el || !box) return;

    let renderer: PanoramaRenderer;
    try {
      renderer = new PanoramaRenderer(el);
    } catch (error) {
      console.error("[IMERSA] Visite indisponible", error);
      queueMicrotask(() => setStatus("error"));
      return;
    }
    const mobile = window.matchMedia("(max-width: 767px)").matches;
    const textures = new TextureManager(renderer, mobile || renderer.maxTextureSize < 8192 ? "4k" : "6k");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const byId = new Map(visit.scenes.map((s) => [s.id, s]));

    let current = byId.get(visit.start) ?? visit.scenes[0];
    let yaw = current.yaw;
    let pitch = current.pitch;
    let fov = mobile ? 78 : 70;
    let yawVel = 0;
    let pitchVel = 0;
    let transition: Transition | null = null;
    let fade = 0;
    let inView = true;
    let disposed = false;
    let raf = 0;
    let last = performance.now();
    let lastKey = "";

    const wantFull = (s: VisitScene) => {
      const keep = new Set([s.panorama, ...s.hotspots.map((h) => byId.get(h.to)?.panorama)]);
      for (const sc of visit.scenes) {
        if (keep.has(sc.panorama)) textures.loadFull(sc.panorama);
        else textures.releaseFull(sc.panorama);
      }
    };

    void textures
      .loadPreview(current.panorama)
      .then(() => {
        if (disposed) return;
        setStatus("ready");
        wantFull(current);
        for (const s of visit.scenes) void textures.loadPreview(s.panorama).catch(() => undefined);
      })
      .catch((error) => {
        console.error("[IMERSA] Panorama introuvable", error);
        if (!disposed) setStatus("error");
      });

    goRef.current = (targetId, hotspot) => {
      const to = byId.get(targetId);
      if (!to || transition || to === current) return;
      void textures.loadPreview(to.panorama);
      const h: VisitHotspot = hotspot ?? {
        to: targetId,
        yaw: current.hotspots.find((x) => x.to === targetId)?.yaw ?? yaw,
        label: to.label,
        distance: 0,
      };
      transition = { from: current, to, hotspot: h, startYaw: yaw, startPitch: pitch, time: 0 };
      yawVel = pitchVel = 0;
      setMoving(true);
    };

    // Regard libre : glisser (souris, doigt), molette pour le zoom.
    let drag: { x: number; y: number; t: number } | null = null;
    const onDown = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest("button")) return;
      drag = { x: e.clientX, y: e.clientY, t: performance.now() };
      el.setPointerCapture(e.pointerId);
      yawVel = pitchVel = 0;
    };
    const onMove = (e: PointerEvent) => {
      if (!drag || transition) return;
      const now = performance.now();
      const k = fov / el.clientHeight;
      const dx = (e.clientX - drag.x) * k;
      const dy = (e.clientY - drag.y) * k;
      yaw -= dx;
      pitch = clamp(pitch + dy, -80, 80);
      const dt = Math.max((now - drag.t) / 1000, 1 / 120);
      yawVel = -dx / dt;
      pitchVel = dy / dt;
      drag = { x: e.clientX, y: e.clientY, t: now };
      setLooked(true);
    };
    const onUp = () => {
      drag = null;
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      fov = clamp(fov + e.deltaY * 0.03, 40, 90);
    };
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    el.addEventListener("wheel", onWheel, { passive: false });

    const io = new IntersectionObserver(([entry]) => (inView = entry.isIntersecting));
    io.observe(box);

    const project = (hYaw: number, hPitch: number, viewYaw: number, viewPitch: number) => {
      const r = (hYaw - viewYaw) * DEG;
      const hp = hPitch * DEG;
      const vp = viewPitch * DEG;
      const x = Math.sin(r) * Math.cos(hp);
      const y = Math.sin(hp);
      const z = -Math.cos(r) * Math.cos(hp);
      const yc = y * Math.cos(vp) + z * Math.sin(vp);
      const zc = z * Math.cos(vp) - y * Math.sin(vp);
      if (zc > -0.15) return null;
      const tanY = Math.tan((fov * DEG) / 2);
      const tanX = tanY * (el.clientWidth / el.clientHeight);
      return {
        x: (0.5 + (x / -zc / tanX) * 0.5) * el.clientWidth,
        y: (0.5 - (yc / -zc / tanY) * 0.5) * el.clientHeight,
      };
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      if (!inView) return;
      void textures.tick(dt);

      const dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2);
      renderer.resize(el.clientWidth, el.clientHeight, dpr);

      const texCur = textures.get(current.panorama);
      if (!texCur) return;
      fade = Math.min(1, fade + dt / 0.9);

      if (!drag && !transition) {
        const friction = Math.exp(-dt * 5);
        yaw += yawVel * dt;
        pitch = clamp(pitch + pitchVel * dt, -80, 80);
        yawVel *= friction;
        pitchVel *= friction;
      }

      let a: SlotState;
      let b: SlotState | null = null;
      let blend = 0;
      let travel = 0;

      if (transition) {
        const t = transition;
        t.time += dt;
        const turnTime = reduced ? 0 : TURN_SECONDS;
        const exitYaw = t.startYaw + wrap180(t.hotspot.yaw - t.startYaw);
        const arrive = t.hotspot.arriveYaw ?? t.to.yaw;
        const texTo = textures.get(t.to.panorama);
        if (t.time < turnTime) {
          // On se tourne d'abord vers le point de passage.
          const k = smooth(t.time / turnTime);
          yaw = t.startYaw + (exitYaw - t.startYaw) * k;
          pitch = t.startPitch * (1 - k);
          a = { texture: texCur, yaw, pitch, offset: [0, 0, 0], room: current.room };
        } else if (!texTo) {
          // La pièce suivante n'est pas encore chargée : on attend face au passage.
          t.time = turnTime;
          a = { texture: texCur, yaw: exitYaw, pitch: 0, offset: [0, 0, 0], room: current.room };
        } else {
          const s = clamp01((t.time - turnTime) / (reduced ? 0.8 : MOVE_SECONDS));
          const dA = reduced ? 0 : (t.hotspot.distance ?? 2.6);
          const dB = dA * 0.75;
          const move = smoother(s);
          blend = smooth(clamp01((s - (reduced ? 0 : 0.36)) / (reduced ? 1 : 0.3)));
          travel = s;
          a = { texture: texCur, yaw: exitYaw, pitch: 0, offset: forward(t.hotspot.yaw, dA * move), room: current.room };
          b = { texture: texTo, yaw: arrive, pitch: 0, offset: forward(arrive, -dB * (1 - move)), room: t.to.room };
          if (s >= 1) {
            current = t.to;
            yaw = arrive;
            pitch = 0;
            transition = null;
            a = b;
            b = null;
            blend = 0;
            travel = 0;
            wantFull(current);
            setSceneId(current.id);
            setMoving(false);
          }
        }
      } else {
        a = { texture: texCur, yaw, pitch, offset: [0, 0, 0], room: current.room };
      }

      const key = [
        a.yaw.toFixed(3), a.pitch.toFixed(3), a.texture.id, a.texture.fullMix.toFixed(3), a.texture.full ? 1 : 0,
        b ? `${b.texture.id}${b.texture.fullMix.toFixed(3)}${b.texture.full ? 1 : 0}` : "-",
        blend.toFixed(4), travel.toFixed(4), fov.toFixed(2), fade.toFixed(3), el.width, el.height,
      ].join("|");
      if (key !== lastKey) {
        lastKey = key;
        renderer.draw({ a, b, blend, travel, fov, fade });
      }

      // Points de passage de la scène affichée.
      current.hotspots.forEach((h, i) => {
        const node = hotspotEls.current[i];
        if (!node) return;
        const p = transition ? null : project(h.yaw, h.pitch ?? -8, yaw, pitch);
        node.dataset.visible = String(Boolean(p));
        if (p) node.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0)`;
      });

      if (debugBox.current) {
        debugBox.current.textContent = `scène ${current.id}\ncap ${wrap180(yaw).toFixed(1)}°\ninclinaison ${pitch.toFixed(1)}°\nchamp ${fov.toFixed(0)}°`;
      }
    };
    raf = requestAnimationFrame(frame);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      el.removeEventListener("wheel", onWheel);
      textures.dispose();
      renderer.dispose();
    };
  }, [visit]);

  const fullscreen = () => {
    const box = root.current;
    if (!box) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void box.requestFullscreen?.();
  };

  return (
    <div
      ref={root}
      className="visit-viewer relative h-[72svh] min-h-[420px] w-full overflow-hidden rounded-[6px] bg-graphite"
    >
      <canvas
        ref={canvas}
        role="img"
        aria-label={`Visite à 360° — ${visit.name}, ${scene.label}. Faites glisser pour regarder autour de vous.`}
        className="absolute inset-0 h-full w-full cursor-grab touch-none active:cursor-grabbing"
      />

      {scene.hotspots.map((h, i) => (
        <button
          key={`${scene.id}-${h.to}`}
          ref={(node) => {
            hotspotEls.current[i] = node;
          }}
          type="button"
          data-visible="false"
          onClick={() => goRef.current(h.to, h)}
          className="tour-hotspot pointer-events-auto absolute left-0 top-0 z-[6]"
        >
          <span className="tour-hotspot-ring" />
          <span className="tour-hotspot-label">{h.label}</span>
        </button>
      ))}

      <div className="pointer-events-none absolute inset-x-0 top-0 z-[7] flex items-start justify-between bg-gradient-to-b from-black/45 to-transparent p-5">
        <div>
          <p className="text-[0.62rem] uppercase tracking-[0.35em] text-bone/60">{visit.name}</p>
          <p className="display mt-1 text-2xl">{scene.label}</p>
        </div>
        <button
          type="button"
          onClick={fullscreen}
          className="pointer-events-auto rounded-full border border-bone/25 bg-black/30 px-4 py-2 text-[0.62rem] uppercase tracking-[0.3em] text-bone/90 backdrop-blur-md transition hover:bg-black/50"
        >
          Plein écran
        </button>
      </div>

      <nav
        aria-label={`Pièces — ${visit.name}`}
        className="absolute inset-x-0 bottom-0 z-[7] flex flex-wrap justify-center gap-2 bg-gradient-to-t from-black/55 to-transparent p-5"
      >
        {visit.scenes.map((s) => (
          <button
            key={s.id}
            type="button"
            aria-current={s.id === scene.id ? "true" : undefined}
            disabled={moving}
            onClick={() => goRef.current(s.id)}
            className={`rounded-full border px-4 py-2 text-[0.65rem] uppercase tracking-[0.25em] backdrop-blur-md transition ${
              s.id === scene.id
                ? "border-bone/70 bg-bone text-ink"
                : "border-bone/25 bg-black/30 text-bone/85 hover:bg-black/50"
            }`}
          >
            {s.label}
          </button>
        ))}
      </nav>

      {status === "ready" && !looked && (
        <div
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-1/2 z-[6] -translate-x-1/2 -translate-y-1/2"
        >
          <div className="flex items-center gap-4 rounded-full border border-bone/25 bg-black/25 px-5 py-3 text-[0.62rem] font-medium uppercase tracking-[0.35em] text-bone/90 backdrop-blur-md">
            <span className="tour-hint-hand" />
            Faites glisser pour regarder
          </div>
        </div>
      )}

      {status !== "ready" && (
        <div className="absolute inset-0 z-[8] flex items-center justify-center text-xs uppercase tracking-[0.3em] text-bone/60">
          {status === "loading" ? "Chargement de la visite…" : "La visite ne peut pas s’afficher sur cet appareil."}
        </div>
      )}

      {debug && (
        <pre
          ref={debugBox}
          className="pointer-events-none absolute left-4 top-24 z-[9] rounded bg-black/60 px-3 py-2 font-mono text-xs text-bone"
        />
      )}
    </div>
  );
}
