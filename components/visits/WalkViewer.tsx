"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { SparkRenderer, SplatFileType, SplatMesh } from "@sparkjsdev/spark";
import type { VisitScan } from "@/content/visits";

const DEG = Math.PI / 180;
const WALK_SPEED = 1.4; // m/s, allure de visite
const RUN_FACTOR = 2;
const ACCEL = 9;

/** Touches physiques : ZQSD (AZERTY) et WASD (QWERTY) partagent les mêmes codes. */
const KEYS: Record<string, [number, number]> = {
  KeyW: [1, 0], ArrowUp: [1, 0],
  KeyS: [-1, 0], ArrowDown: [-1, 0],
  KeyA: [0, -1], KeyD: [0, 1],
};
/** Format d'après l'extension (nécessaire pour un fichier local, dont l'URL n'en porte pas). */
function fileTypeOf(name?: string): SplatFileType | undefined {
  const ext = name?.split(".").pop()?.toLowerCase();
  const types: Record<string, SplatFileType> = {
    ply: SplatFileType.PLY,
    spz: SplatFileType.SPZ,
    splat: SplatFileType.SPLAT,
    ksplat: SplatFileType.KSPLAT,
    sog: SplatFileType.PCSOGSZIP,
  };
  return ext ? types[ext] : undefined;
}

/** Monter ou descendre le point de vue (réglage de la hauteur d'yeux). */
const LIFT_KEYS: Record<string, number> = { KeyR: 1, PageUp: 1, KeyF: -1, PageDown: -1 };
const TURN_KEYS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, KeyQ: -1, KeyE: 1 };

/**
 * Marche libre dans un scan 3D photoréaliste (Gaussian splatting) : on avance, on
 * recule, on se décale et on regarde partout, à hauteur d'yeux, comme dans un jeu vidéo.
 * Clavier (ZQSD / WASD / flèches), souris ou doigt pour regarder, boutons tactiles
 * pour avancer et reculer.
 */
export default function WalkViewer({
  scan,
  name,
  className = "relative h-[72svh] min-h-[420px] w-full select-none overflow-hidden rounded-[6px] bg-graphite",
}: {
  scan: VisitScan;
  name: string;
  /** Cadre du lecteur (par défaut : bloc arrondi dans la page). */
  className?: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const holdMove = useRef(0);
  const debugBox = useRef<HTMLPreElement>(null);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [active, setActive] = useState(false);
  const [debug] = useState(
    () => typeof window !== "undefined" && new URLSearchParams(window.location.search).has("tour-debug"),
  );

  useEffect(() => {
    const box = root.current;
    if (!box) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
    } catch (error) {
      console.error("[IMERSA] Marche libre indisponible", error);
      queueMicrotask(() => setStatus("error"));
      return;
    }
    const mobile = window.matchMedia("(pointer: coarse)").matches;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.25 : 1.75));
    const canvas = renderer.domElement;
    canvas.className = "absolute inset-0 h-full w-full cursor-grab touch-none active:cursor-grabbing outline-none";
    canvas.tabIndex = 0;
    canvas.setAttribute("aria-label", `Visite libre — ${name}. Flèches ou ZQSD pour se déplacer, glisser pour regarder.`);
    box.prepend(canvas);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#0b0c0e");
    const camera = new THREE.PerspectiveCamera(mobile ? 75 : 68, 1, 0.05, 200);
    camera.rotation.order = "YXZ";
    const spark = new SparkRenderer({ renderer });
    scene.add(spark);

    const splat = new SplatMesh({
      url: scan.url,
      fileName: scan.fileName,
      fileType: fileTypeOf(scan.fileName),
      onProgress: (e) => {
        if (e.lengthComputable) setProgress(e.loaded / e.total);
      },
    });
    if (scan.flip ?? true) splat.quaternion.set(1, 0, 0, 0);
    if (scan.scale) splat.scale.setScalar(scan.scale);
    if (scan.offset) splat.position.set(...scan.offset);
    scene.add(splat);
    let disposed = false;
    splat.initialized
      .then(() => !disposed && setStatus("ready"))
      .catch((error) => {
        console.error("[IMERSA] Scan introuvable", error);
        if (!disposed) setStatus("error");
      });

    // État du marcheur.
    const pos = new THREE.Vector3(...scan.start);
    let yaw = (scan.yaw ?? 0) * DEG;
    let pitch = 0;
    const vel = new THREE.Vector2(); // avant, côté
    const keys = new Set<string>();
    let turn = 0;

    const onKey = (down: boolean) => (e: KeyboardEvent) => {
      if (!(e.code in KEYS) && !(e.code in TURN_KEYS) && !(e.code in LIFT_KEYS) && e.code !== "ShiftLeft" && e.code !== "ShiftRight") return;
      if (down) keys.add(e.code);
      else keys.delete(e.code);
      e.preventDefault();
      setActive(true);
    };
    const keyDown = onKey(true);
    const keyUp = onKey(false);
    canvas.addEventListener("keydown", keyDown);
    canvas.addEventListener("keyup", keyUp);
    const clearKeys = () => keys.clear();
    canvas.addEventListener("blur", clearKeys);

    let drag: { x: number; y: number } | null = null;
    const onDown = (e: PointerEvent) => {
      canvas.focus({ preventScroll: true });
      drag = { x: e.clientX, y: e.clientY };
      canvas.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (!drag) return;
      const k = (camera.fov * DEG) / canvas.clientHeight;
      yaw -= (e.clientX - drag.x) * k;
      pitch = THREE.MathUtils.clamp(pitch - (e.clientY - drag.y) * k, -80 * DEG, 80 * DEG);
      drag = { x: e.clientX, y: e.clientY };
      setActive(true);
    };
    const onUp = () => (drag = null);
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);

    let inView = true;
    const io = new IntersectionObserver(([entry]) => (inView = entry.isIntersecting));
    io.observe(box);

    const clock = new THREE.Timer();
    renderer.setAnimationLoop((time) => {
      clock.update(time);
      const dt = Math.min(clock.getDelta(), 0.1);
      if (!inView || disposed) return;

      const w = box.clientWidth;
      const h = box.clientHeight;
      const size = renderer.getSize(new THREE.Vector2());
      if (size.x !== w || size.y !== h) {
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      }

      // Intention de déplacement (clavier + boutons tactiles).
      let fwd = holdMove.current;
      let side = 0;
      turn = 0;
      for (const k of keys) {
        if (KEYS[k]) {
          fwd += KEYS[k][0];
          side += KEYS[k][1];
        }
        if (TURN_KEYS[k]) turn += TURN_KEYS[k];
        if (LIFT_KEYS[k]) pos.y += LIFT_KEYS[k] * 0.8 * dt;
      }
      const len = Math.hypot(fwd, side) || 1;
      const speed = WALK_SPEED * (keys.has("ShiftLeft") || keys.has("ShiftRight") ? RUN_FACTOR : 1);
      const target = new THREE.Vector2((fwd / len) * speed, (side / len) * speed);
      vel.lerp(target, 1 - Math.exp(-ACCEL * dt));
      yaw -= turn * 1.6 * dt;

      // Déplacement horizontal, à hauteur d'yeux constante, dans les limites du lieu.
      const sin = Math.sin(yaw);
      const cos = Math.cos(yaw);
      pos.x += (-sin * vel.x + cos * vel.y) * dt;
      pos.z += (-cos * vel.x - sin * vel.y) * dt;
      if (scan.bounds) {
        const [minX, minZ, maxX, maxZ] = scan.bounds;
        pos.x = THREE.MathUtils.clamp(pos.x, minX, maxX);
        pos.z = THREE.MathUtils.clamp(pos.z, minZ, maxZ);
      }
      // Balancement de marche très léger.
      const stride = vel.length();
      const bob = Math.sin(time * 0.009) * 0.012 * Math.min(stride / WALK_SPEED, 1);

      camera.position.set(pos.x, pos.y + bob, pos.z);
      camera.rotation.set(pitch, yaw, 0);
      renderer.render(scene, camera);

      if (debugBox.current) {
        debugBox.current.textContent = `x ${pos.x.toFixed(2)}  z ${pos.z.toFixed(2)}  y ${pos.y.toFixed(2)}\ncap ${(yaw / DEG).toFixed(0)}°`;
      }
    });

    return () => {
      disposed = true;
      renderer.setAnimationLoop(null);
      io.disconnect();
      canvas.removeEventListener("keydown", keyDown);
      canvas.removeEventListener("keyup", keyUp);
      canvas.removeEventListener("blur", clearKeys);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      splat.dispose();
      spark.dispose();
      renderer.dispose();
      canvas.remove();
    };
  }, [scan, name]);

  const setHold = (dir: number) => {
    holdMove.current = dir;
    if (dir) setActive(true);
  };

  const fullscreen = () => {
    const box = root.current;
    if (!box) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void box.requestFullscreen?.();
  };

  return (
    <div ref={root} className={className}>
      <div className="pointer-events-none absolute inset-x-0 top-0 z-[7] flex items-start justify-between bg-gradient-to-b from-black/45 to-transparent p-5">
        <div>
          <p className="text-[0.62rem] uppercase tracking-[0.35em] text-bone/60">{name}</p>
          <p className="display mt-1 text-2xl">Visite libre</p>
        </div>
        <button
          type="button"
          onClick={fullscreen}
          className="pointer-events-auto rounded-full border border-bone/25 bg-black/30 px-4 py-2 text-[0.62rem] uppercase tracking-[0.3em] text-bone/90 backdrop-blur-md transition hover:bg-black/50"
        >
          Plein écran
        </button>
      </div>

      <div className="absolute bottom-5 right-5 z-[7] flex flex-col gap-2">
        <MoveButton label="Avancer" glyph="↑" onHold={setHold} dir={1} />
        <MoveButton label="Reculer" glyph="↓" onHold={setHold} dir={-1} />
      </div>

      {status === "ready" && !active && (
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-6 z-[6] flex justify-center">
          <div className="rounded-full border border-bone/25 bg-black/35 px-5 py-3 text-center text-[0.62rem] font-medium uppercase tracking-[0.3em] text-bone/90 backdrop-blur-md">
            Cliquez puis avancez avec ↑ ↓ ou ZQSD · glissez pour regarder
          </div>
        </div>
      )}

      {status !== "ready" && (
        <div className="absolute inset-0 z-[8] flex flex-col items-center justify-center gap-4 text-xs uppercase tracking-[0.3em] text-bone/60">
          {status === "loading" ? (
            <>
              <span>Chargement du lieu… {Math.round(progress * 100)} %</span>
              <span className="block h-px w-40 bg-bone/15">
                <span className="block h-px bg-bone/70" style={{ width: `${progress * 100}%` }} />
              </span>
            </>
          ) : (
            "Le lieu ne peut pas s’afficher sur cet appareil."
          )}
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

function MoveButton({ label, glyph, dir, onHold }: { label: string; glyph: string; dir: number; onHold: (dir: number) => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        onHold(dir);
      }}
      onPointerUp={() => onHold(0)}
      onPointerCancel={() => onHold(0)}
      onContextMenu={(e) => e.preventDefault()}
      className="h-14 w-14 touch-none rounded-full border border-bone/30 bg-black/35 text-xl text-bone backdrop-blur-md active:bg-bone active:text-ink"
    >
      {glyph}
    </button>
  );
}
