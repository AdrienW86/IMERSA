/**
 * Moteur de la visite : progression lissée, regard libre, chargement des pièces
 * voisines et rendu. Une seule source de vérité : `progress`, calculée ici à
 * chaque image puis publiée dans le store pour le texte et la navigation.
 */

import { experienceStore } from "@/lib/experience-store";
import { scrollToProgress } from "@/lib/scroll";
import { frameAt, stops, type TourFrame } from "./layout";
import { PanoramaRenderer, type SlotState } from "./renderer";
import { TextureManager, type PanoVariant } from "./textures";

export interface HotspotState {
  visible: boolean;
  x: number;
  y: number;
  label: string;
  /** Progression d'arrivée dans la pièce suivante. */
  target: number;
}

export interface DebugState {
  stop: string;
  yaw: number;
  pitch: number;
  progress: number;
}

interface EngineOptions {
  mobile: boolean;
  debug: boolean;
  onHotspot: (state: HotspotState) => void;
  onDebug?: (state: DebugState) => void;
  onFatal: (reason: string) => void;
}

const DEG = Math.PI / 180;
/** Vitesse maximale de la progression (par seconde) : un scroll brutal reste un déplacement. */
const MAX_SPEED = 0.42;
const DAMPING = 3.2;
const FADE_SECONDS = 0.35;
/** Chargement initial : au-delà, la visite démarre sur l'aperçu, la HD arrive en fondu. */
const FULL_WAIT_MS = 3500;

const wrap180 = (deg: number) => ((((deg + 180) % 360) + 360) % 360) - 180;

export class TourEngine {
  private renderer: PanoramaRenderer;
  private textures: TextureManager;
  private raf = 0;
  private last = 0;
  private progress = 0;
  private fade = 0;
  private startedAt = 0;
  private disposed = false;
  private time = 0;
  // Regard libre (degrés) et inertie.
  private yawOff = 0;
  private pitchOff = 0;
  private yawVel = 0;
  private pitchVel = 0;
  private dragging = false;
  private pointer: { id: number; x: number; y: number; t: number } | null = null;
  private lastKey = "";
  private width = 1;
  private height = 1;
  private resizeObserver: ResizeObserver;
  private cleanup: (() => void)[] = [];

  constructor(
    private canvas: HTMLCanvasElement,
    private options: EngineOptions,
  ) {
    this.renderer = new PanoramaRenderer(canvas);
    const variant: PanoVariant =
      options.mobile || this.renderer.maxTextureSize < 8192 || window.innerWidth < 1100 ? "4k" : "6k";
    this.textures = new TextureManager(this.renderer, variant);

    this.resizeObserver = new ResizeObserver(() => this.measure());
    this.resizeObserver.observe(canvas);
    this.measure();
    this.bindPointer();

    const onLost = (e: Event) => {
      e.preventDefault();
      options.onFatal("context-lost");
    };
    canvas.addEventListener("webglcontextlost", onLost);
    this.cleanup.push(() => canvas.removeEventListener("webglcontextlost", onLost));

    this.progress = experienceStore.getState().target;
    void this.boot();
  }

  /** Chargement initial : aperçu, puis HD de la première pièce affichée. */
  private async boot() {
    const first = stops[frameAt(this.progress).a.stop.index];
    try {
      experienceStore.setState({ loadProgress: 0.15 });
      await this.textures.loadPreview(first.panorama);
      experienceStore.setState({ loadProgress: 0.4 });
      this.textures.loadFull(first.panorama);
      const t0 = performance.now();
      while (!this.disposed && !this.textures.isFullReady(first.panorama) && performance.now() - t0 < FULL_WAIT_MS) {
        await this.textures.tick(1 / 60);
        experienceStore.setState({ loadProgress: 0.4 + 0.55 * Math.min(1, (performance.now() - t0) / FULL_WAIT_MS) });
        await new Promise((r) => requestAnimationFrame(r));
      }
    } catch (error) {
      if (this.disposed) return;
      console.error("[IMERSA] Chargement de la visite impossible", error);
      this.options.onFatal("load");
      return;
    }
    if (this.disposed) return;
    experienceStore.setState({ loadProgress: 1, status: "running" });
    this.startedAt = performance.now();
    // Les aperçus des autres pièces arrivent ensuite, en tâche de fond.
    for (const s of stops) void this.textures.loadPreview(s.panorama).catch(() => undefined);
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.loop);
  }

  private measure() {
    const rect = this.canvas.getBoundingClientRect();
    this.width = rect.width;
    this.height = rect.height;
    const dpr = Math.min(window.devicePixelRatio || 1, this.options.mobile ? 2 : 1.75);
    this.renderer.resize(rect.width, rect.height, dpr);
    this.lastKey = "";
  }

  /** Champ de vision vertical : élargi en portrait pour garder la largeur de la pièce. */
  private fov() {
    const aspect = this.width / this.height;
    const baseV = 62;
    const minH = 64;
    const vForH = (2 * Math.atan(Math.tan((minH * DEG) / 2) / aspect)) / DEG;
    return Math.min(Math.max(baseV, vForH), 100);
  }

  private bindPointer() {
    const c = this.canvas;
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      this.pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
      this.dragging = false;
      this.yawVel = 0;
      this.pitchVel = 0;
    };
    const onMove = (e: PointerEvent) => {
      const p = this.pointer;
      if (!p || p.id !== e.pointerId) return;
      const dx = e.clientX - p.x;
      const dy = e.clientY - p.y;
      if (!this.dragging) {
        // Tactile : un geste vertical reste un scroll de page.
        if (e.pointerType === "touch" && Math.abs(dy) > Math.abs(dx)) {
          this.pointer = null;
          return;
        }
        if (Math.hypot(dx, dy) < 4) return;
        this.dragging = true;
        c.setPointerCapture(e.pointerId);
        c.dataset.dragging = "true";
        if (!experienceStore.getState().looked) experienceStore.setState({ looked: true });
      }
      const now = performance.now();
      const dt = Math.max((now - p.t) / 1000, 1 / 240);
      const degPerPx = this.fov() / this.height;
      const dYaw = -dx * degPerPx;
      const dPitch = dy * degPerPx;
      this.yawOff += dYaw;
      this.pitchOff = Math.min(Math.max(this.pitchOff + dPitch, -55), 55);
      this.yawVel = dYaw / dt;
      this.pitchVel = dPitch / dt;
      this.pointer = { id: p.id, x: e.clientX, y: e.clientY, t: now };
    };
    const onUp = (e: PointerEvent) => {
      if (this.pointer?.id !== e.pointerId) return;
      this.pointer = null;
      this.dragging = false;
      delete c.dataset.dragging;
    };
    c.addEventListener("pointerdown", onDown);
    c.addEventListener("pointermove", onMove);
    c.addEventListener("pointerup", onUp);
    c.addEventListener("pointercancel", onUp);
    this.cleanup.push(() => {
      c.removeEventListener("pointerdown", onDown);
      c.removeEventListener("pointermove", onMove);
      c.removeEventListener("pointerup", onUp);
      c.removeEventListener("pointercancel", onUp);
    });
  }

  private loop = (now: number) => {
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min((now - this.last) / 1000, 0.1);
    this.last = now;
    this.time += dt;
    void this.textures.tick(dt);
    this.update(dt);
  };

  private update(dt: number) {
    const state = experienceStore.getState();
    const reduced = state.reducedMotion;

    // Raccord masqué (navigation par chapitre).
    if (state.jump) {
      if (state.jump.phase === "out") {
        this.fade = Math.max(0, this.fade - dt / FADE_SECONDS);
        if (this.fade === 0) {
          const to = state.jump.to;
          scrollToProgress(to);
          this.progress = to;
          this.yawOff = this.pitchOff = 0;
          const stop = frameAt(to).a.stop;
          void this.textures.loadPreview(stop.panorama).then(() => {
            experienceStore.setState({ target: to, jump: { to, phase: "in" } });
          });
        }
      } else {
        this.fade = Math.min(1, this.fade + dt / FADE_SECONDS);
        if (this.fade === 1) experienceStore.setState({ jump: null });
      }
    } else {
      // Ouverture en fondu au démarrage.
      this.fade = Math.min(1, this.fade + dt / 1.2);
    }

    // Progression lissée, vitesse plafonnée.
    if (!state.jump || state.jump.phase === "in") {
      const target = state.target;
      const k = 1 - Math.exp(-dt * (reduced ? 10 : DAMPING));
      let step = (target - this.progress) * k;
      const max = MAX_SPEED * dt;
      step = Math.min(Math.max(step, -max), max);
      this.progress = Math.abs(target - this.progress) < 1e-5 ? target : this.progress + step;
    }

    // Verrou : pas de déplacement vers une pièce dont l'image n'est pas encore prête.
    let frame = frameAt(this.progress, reduced);
    let waiting = false;
    if (frame.b && !this.textures.get(frame.b.stop.panorama)) {
      void this.textures.loadPreview(frame.b.stop.panorama);
      this.progress = Math.min(this.progress, frame.a.stop.dwellEnd - 1e-5);
      frame = frameAt(this.progress, reduced);
      waiting = true;
    }

    this.manageResidency(frame);

    // Regard libre : inertie, puis retour progressif au regard guidé quand on avance.
    if (!this.dragging) {
      const friction = Math.exp(-dt * 5);
      this.yawOff += this.yawVel * dt;
      this.pitchOff = Math.min(Math.max(this.pitchOff + this.pitchVel * dt, -55), 55);
      this.yawVel *= friction;
      this.pitchVel *= friction;
      const moving = Math.abs(state.target - this.progress) > 2e-4 || frame.b !== null;
      const last = frame.a.stop.index === stops.length - 1;
      if (moving && !last) {
        const back = Math.exp(-dt * 1.6);
        this.yawOff = wrap180(this.yawOff) * back;
        this.pitchOff *= back;
      }
    }

    // Respiration très légère du regard (caméra tenue à la main, imperceptible).
    const drift = reduced ? 0 : Math.sin(this.time * 0.21) * 0.35;
    const driftP = reduced ? 0 : Math.sin(this.time * 0.17 + 1.3) * 0.18;

    const texA = this.textures.get(frame.a.stop.panorama);
    if (!texA) return;
    const texB = frame.b ? this.textures.get(frame.b.stop.panorama) : null;

    const yawExtra = this.yawOff + drift;
    const pitchFor = (p: number) => Math.min(Math.max(p + this.pitchOff + driftP, -80), 80);
    const a: SlotState = {
      texture: texA,
      yaw: frame.a.yaw + yawExtra,
      pitch: pitchFor(frame.a.pitch),
      offset: frame.a.offset,
      room: frame.a.stop.room,
    };
    const b: SlotState | null =
      frame.b && texB
        ? {
            texture: texB,
            yaw: frame.b.yaw + yawExtra,
            pitch: pitchFor(frame.b.pitch),
            offset: frame.b.offset,
            room: frame.b.stop.room,
          }
        : null;
    const fov = this.fov();

    // Pas de nouveau rendu si l'image n'a pas changé (économie de batterie).
    const key = [
      a.yaw.toFixed(3), a.pitch.toFixed(3), frame.a.stop.id, texA.fullMix.toFixed(3), texA.full ? 1 : 0,
      b ? `${b.yaw.toFixed(3)}${b.texture.fullMix.toFixed(3)}${b.texture.full ? 1 : 0}` : "-",
      frame.blend.toFixed(4), frame.travel.toFixed(4), fov.toFixed(2), this.fade.toFixed(3),
      this.canvas.width, this.canvas.height,
    ].join("|");
    if (state.inView && key !== this.lastKey) {
      this.lastKey = key;
      this.renderer.draw({ a, b, blend: frame.blend, travel: frame.travel, fov, fade: this.fade });
    }

    const published = frame.blend > 0.5 && frame.b ? frame.b.stop.index : frame.a.stop.index;
    const patch: Partial<typeof state> = {};
    if (Math.abs(state.progress - this.progress) > 1e-6) patch.progress = this.progress;
    if (state.stopIndex !== published) patch.stopIndex = published;
    if (state.waiting !== waiting) patch.waiting = waiting;
    if (Object.keys(patch).length) experienceStore.setState(patch);

    this.publishHotspot(frame, a.yaw, a.pitch, fov);
    this.options.onDebug?.({ stop: frame.a.stop.id, yaw: wrap180(a.yaw), pitch: a.pitch, progress: this.progress });
  }

  /** HD pour la pièce affichée et ses voisines immédiates ; libération des autres. */
  private manageResidency(frame: TourFrame) {
    const i = frame.a.stop.index;
    const wanted = new Set<string>();
    for (const j of [i - 1, i, i + 1]) if (stops[j]) wanted.add(stops[j].panorama);
    // Priorité : la pièce affichée, puis la suivante.
    this.textures.loadFull(stops[i].panorama);
    if (performance.now() - this.startedAt > 600) {
      if (stops[i + 1]) this.textures.loadFull(stops[i + 1].panorama);
      if (stops[i - 1]) this.textures.loadFull(stops[i - 1].panorama);
    }
    for (const s of stops) if (!wanted.has(s.panorama)) this.textures.releaseFull(s.panorama);
  }

  /** Repère cliquable posé au sol, dans la direction de la sortie. */
  private publishHotspot(frame: TourFrame, yaw: number, pitch: number, fov: number) {
    const stop = frame.a.stop;
    const next = stops[stop.index + 1];
    const hidden = { visible: false, x: 0, y: 0, label: "", target: 0 };
    if (!stop.exit || !next || frame.b || frame.dwell < 0.55 || this.fade < 1) {
      this.options.onHotspot(hidden);
      return;
    }
    // Direction du repère dans le repère du panorama.
    const hy = stop.exit.yaw * DEG;
    const hp = -Math.atan2(stop.room.eye, stop.exit.distance + 0.6);
    const d = [Math.sin(hy) * Math.cos(hp), Math.sin(hp), -Math.cos(hy) * Math.cos(hp)];
    // Passage dans le repère caméra : transposée de R = Ry(yaw) · Rx(pitch).
    const cy = Math.cos(yaw * DEG);
    const sy = Math.sin(yaw * DEG);
    const cp = Math.cos(pitch * DEG);
    const sp = Math.sin(pitch * DEG);
    const x1 = cy * d[0] + sy * d[2];
    const z1 = -sy * d[0] + cy * d[2];
    const y2 = cp * d[1] + sp * z1;
    const z2 = -sp * d[1] + cp * z1;
    if (z2 > -0.05) {
      this.options.onHotspot(hidden);
      return;
    }
    const tanY = Math.tan((fov * DEG) / 2);
    const tanX = tanY * (this.width / this.height);
    const nx = x1 / -z2 / tanX;
    const ny = y2 / -z2 / tanY;
    const visible = Math.abs(nx) < 0.92 && Math.abs(ny) < 0.9;
    this.options.onHotspot({
      visible,
      x: ((nx + 1) / 2) * this.width,
      y: ((1 - ny) / 2) * this.height,
      label: stop.exit.label,
      target: next.start + (next.dwellEnd - next.start) * 0.06,
    });
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.resizeObserver.disconnect();
    this.cleanup.forEach((fn) => fn());
    this.textures.dispose();
    this.renderer.dispose();
  }
}
