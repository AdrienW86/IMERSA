import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { construireMaison, type Obstacle, type ZoneEscalier } from "./build";
import type { Maison, PointDeVue } from "./types";

const HAUTEUR_YEUX = 1.62;
const RAYON_VISITEUR = 0.25;
const VITESSE = 1.6; // m/s, marche tranquille
const SENSIBILITE = 0.0022;

export interface OptionsMoteur {
  /** Fige la caméra sur un point de vue de photo (comparaison). */
  vue?: PointDeVue;
  /** Pas de boucle d'animation : une image par appel à `rendre()`. */
  capture?: boolean;
  onPret?: () => void;
  onVerrou?: (verrouille: boolean) => void;
}

/** Repousse un cercle hors d'un segment épaissi. */
function repousser(p: THREE.Vector2, o: Obstacle, r: number) {
  const ax = o.a[0];
  const az = o.a[1];
  const bx = o.b[0] - ax;
  const bz = o.b[1] - az;
  const l2 = bx * bx + bz * bz;
  const t = l2 > 0 ? Math.max(0, Math.min(1, ((p.x - ax) * bx + (p.y - az) * bz) / l2)) : 0;
  const cx = ax + bx * t;
  const cz = az + bz * t;
  const dx = p.x - cx;
  const dz = p.y - cz;
  const d = Math.hypot(dx, dz);
  const min = r + o.rayon;
  if (d < min && d > 1e-6) {
    p.x = cx + (dx / d) * min;
    p.y = cz + (dz / d) * min;
  }
}

export class MoteurMaison {
  readonly renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private obstacles: Obstacle[] = [];
  private escaliers: ZoneEscalier[] = [];
  private altitudes: number[] = [0];
  private pos = new THREE.Vector2();
  /** Altitude des pieds du visiteur (change sur un escalier). */
  private y = 0;
  private yVu = 0;
  private cap = 0; // radians, 0 = regarde vers le haut du plan (-z)
  private tangage = 0;
  private touches = new Set<string>();
  private avanceTactile = 0;
  private horloge = new THREE.Clock();
  private raf = 0;
  private nettoyages: Array<() => void> = [];

  constructor(
    private canvas: HTMLCanvasElement,
    private maison: Maison,
    private opts: OptionsMoteur = {},
  ) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      preserveDrawingBuffer: !!opts.capture,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.camera = new THREE.PerspectiveCamera(opts.vue?.fov ?? 70, 1, 0.05, 200);
    this.scene.background = new THREE.Color(maison.ciel ?? "#cfd9e2");

    // Réflexions douces d'intérieur (pas de fichier HDR à charger).
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.4;

    this.scene.add(new THREE.HemisphereLight("#eef3ff", "#b3a690", 0.5));
    const s = maison.soleil;
    if (s) {
      const soleil = new THREE.DirectionalLight("#fff4e0", s.intensite);
      const az = THREE.MathUtils.degToRad(s.azimut);
      const el = THREE.MathUtils.degToRad(s.elevation);
      const centre = this.centrePlan();
      soleil.position.set(
        centre.x + Math.sin(az) * Math.cos(el) * 30,
        Math.sin(el) * 30,
        centre.y - Math.cos(az) * Math.cos(el) * 30,
      );
      soleil.target.position.set(centre.x, 0, centre.y);
      soleil.castShadow = true;
      soleil.shadow.mapSize.set(2048, 2048);
      soleil.shadow.bias = -0.0004;
      soleil.shadow.normalBias = 0.02;
      const cam = soleil.shadow.camera;
      cam.left = cam.bottom = -20;
      cam.right = cam.top = 20;
      cam.updateProjectionMatrix();
      this.scene.add(soleil, soleil.target);
    }

    const { racine, obstacles, escaliers, altitudes, pret } = construireMaison(maison);
    this.scene.add(racine);
    this.obstacles = obstacles;
    this.escaliers = escaliers;
    this.altitudes = altitudes;
    const nDepart = maison.niveaux?.find((n) => n.id === maison.depart.niveau);
    this.y = this.yVu = nDepart?.altitude ?? 0;
    pret.then(() => opts.onPret?.()).catch((e) => console.error("[maison]", e));

    this.pos.set(...maison.depart.position);
    this.cap = THREE.MathUtils.degToRad(maison.depart.cap);
    this.placerCamera();

    this.redimensionner();
    const onResize = () => this.redimensionner();
    window.addEventListener("resize", onResize);
    this.nettoyages.push(() => window.removeEventListener("resize", onResize));

    if (!opts.vue) this.ecouterControles();
    if (!opts.capture) this.boucle();
  }

  private centrePlan() {
    const b = new THREE.Box2();
    for (const mur of this.maison.murs) {
      b.expandByPoint(new THREE.Vector2(...mur.a));
      b.expandByPoint(new THREE.Vector2(...mur.b));
    }
    return b.getCenter(new THREE.Vector2());
  }

  private ecouterControles() {
    const c = this.canvas;
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (e.type === "keydown") this.touches.add(k);
      else this.touches.delete(k);
    };
    const onMouse = (e: MouseEvent) => {
      if (document.pointerLockElement !== c) return;
      this.tourner(e.movementX, e.movementY);
    };
    const onClick = () => {
      if (document.pointerLockElement !== c) c.requestPointerLock?.();
    };
    const onLock = () => this.opts.onVerrou?.(document.pointerLockElement === c);

    // Tactile : glisser pour regarder, deux doigts (ou appui long) pour avancer.
    let dernier: { x: number; y: number } | null = null;
    const onTouchStart = (e: TouchEvent) => {
      dernier = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      this.avanceTactile = e.touches.length >= 2 ? 1 : 0;
    };
    const onTouchMove = (e: TouchEvent) => {
      e.preventDefault();
      const t = e.touches[0];
      if (dernier) this.tourner((t.clientX - dernier.x) * 1.6, (t.clientY - dernier.y) * 1.6);
      dernier = { x: t.clientX, y: t.clientY };
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length === 0) dernier = null;
      this.avanceTactile = e.touches.length >= 2 ? 1 : 0;
    };

    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKey);
    document.addEventListener("mousemove", onMouse);
    document.addEventListener("pointerlockchange", onLock);
    c.addEventListener("click", onClick);
    c.addEventListener("touchstart", onTouchStart, { passive: true });
    c.addEventListener("touchmove", onTouchMove, { passive: false });
    c.addEventListener("touchend", onTouchEnd);
    this.nettoyages.push(() => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
      document.removeEventListener("mousemove", onMouse);
      document.removeEventListener("pointerlockchange", onLock);
      c.removeEventListener("click", onClick);
      c.removeEventListener("touchstart", onTouchStart);
      c.removeEventListener("touchmove", onTouchMove);
      c.removeEventListener("touchend", onTouchEnd);
    });
  }

  /** Avance tactile pilotée par un bouton de l'interface (-1, 0 ou 1). */
  setAvance(v: number) {
    this.avanceTactile = v;
  }

  private tourner(dx: number, dy: number) {
    this.cap -= dx * SENSIBILITE;
    this.tangage = THREE.MathUtils.clamp(this.tangage - dy * SENSIBILITE, -1.3, 1.3);
  }

  private deplacer(dt: number) {
    const t = this.touches;
    let av = this.avanceTactile;
    let lat = 0;
    if (t.has("z") || t.has("w") || t.has("arrowup")) av += 1;
    if (t.has("s") || t.has("arrowdown")) av -= 1;
    if (t.has("q") || t.has("a")) lat -= 1;
    if (t.has("d")) lat += 1;
    if (t.has("arrowleft")) this.cap += 1.8 * dt;
    if (t.has("arrowright")) this.cap -= 1.8 * dt;
    if (!av && !lat) return;
    const n = Math.hypot(av, lat);
    const v = (VITESSE * (t.has("shift") ? 1.8 : 1) * dt) / n;
    const fx = -Math.sin(this.cap);
    const fz = -Math.cos(this.cap);
    // Sous-pas pour ne pas traverser un mur fin en cas d'image lente.
    const pas = Math.ceil((v * n) / 0.05);
    for (let i = 0; i < pas; i++) {
      this.pos.x += ((fx * av - fz * lat) * v) / pas;
      this.pos.y += ((fz * av + fx * lat) * v) / pas;
      this.majHauteur();
      // Seuls les obstacles à hauteur du corps comptent (étages, dessous d'escalier).
      const bas = this.y + 0.3;
      const haut = this.y + 1.75;
      for (const o of this.obstacles) {
        if (o.bas !== undefined && o.haut !== undefined && (o.haut <= bas || o.bas >= haut)) continue;
        repousser(this.pos, o, RAYON_VISITEUR);
      }
    }
  }

  /** Suit les marches d'un escalier, sinon se cale sur le sol du niveau le plus proche. */
  private majHauteur() {
    for (const e of this.escaliers) {
      const h = e.hauteur(this.pos.x, this.pos.y);
      if (h !== null && Math.abs(h - this.y) < 0.45) {
        this.y = h;
        return;
      }
    }
    let best = this.altitudes[0];
    for (const a of this.altitudes) if (Math.abs(a - this.y) < Math.abs(best - this.y)) best = a;
    this.y = best;
  }

  private placerCamera() {
    const v = this.opts.vue;
    if (v) {
      this.camera.position.set(...v.position);
      this.camera.lookAt(...v.cible);
      return;
    }
    // Lissage vertical : les marches ne secouent pas la caméra.
    this.yVu += (this.y - this.yVu) * 0.35;
    if (Math.abs(this.y - this.yVu) < 1e-3) this.yVu = this.y;
    this.camera.position.set(this.pos.x, this.yVu + HAUTEUR_YEUX, this.pos.y);
    this.camera.rotation.set(this.tangage, this.cap, 0, "YXZ");
  }

  private redimensionner() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  private boucle = () => {
    this.raf = requestAnimationFrame(this.boucle);
    this.deplacer(Math.min(this.horloge.getDelta(), 0.1));
    this.placerCamera();
    this.renderer.render(this.scene, this.camera);
  };

  /** Rendu d'une seule image (mode capture). */
  rendre() {
    this.placerCamera();
    this.renderer.render(this.scene, this.camera);
  }

  /** Place le visiteur (débogage, tests automatisés). */
  placer(x: number, z: number, capDeg: number, y = 0) {
    this.pos.set(x, z);
    this.cap = THREE.MathUtils.degToRad(capDeg);
    this.y = this.yVu = y;
  }

  /** Position courante sur le plan, pour l'affichage et le débogage. */
  etat() {
    return { x: this.pos.x, z: this.pos.y, y: this.y, cap: THREE.MathUtils.radToDeg(this.cap) };
  }

  detruire() {
    cancelAnimationFrame(this.raf);
    this.nettoyages.forEach((f) => f());
    this.renderer.dispose();
  }
}
