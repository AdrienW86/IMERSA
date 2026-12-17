import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { construireMaison, type Obstacle, type ZoneEscalier } from "./build";
import { creerProjection, type Projection } from "./projection";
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
  /** Projette les vraies photos sur le modèle (par défaut : oui). */
  photos?: boolean;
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
  /** Commande analogique (joystick tactile) : avance et pas latéral, -1..1. */
  private joy = { av: 0, lat: 0 };
  /** Vitesse courante au sol (m/s), lissée pour des départs et arrêts doux. */
  private vit = new THREE.Vector2();
  /** Regard visé ; la caméra le rejoint en douceur. */
  private capVise = 0;
  private derniereImage = 0;
  /** Moteur arrêté (React peut en créer un second sur le même canvas). */
  private detruit = false;
  private tangageVise = 0;
  private dernierInstant = 0;
  private mobile = false;
  private projection: Projection | null = null;
  private dernierEtat = "";
  /** Force une image (textures chargées, redimensionnement). */
  private redessiner = true;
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
    this.mobile = window.matchMedia("(pointer: coarse)").matches;
    // Sur téléphone, la résolution native coûte trop cher pour peu de gain.
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.mobile ? 1.25 : 1.75));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    // La scène est statique : les ombres sont calculées une fois (et quand
    // les modèles ont fini de charger), pas à chaque image.
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;

    this.camera = new THREE.PerspectiveCamera(opts.vue?.fov ?? 70, 1, 0.05, 200);
    this.scene.background = new THREE.Color(maison.ciel ?? "#cfd9e2");

    // Réflexions douces d'intérieur (pas de fichier HDR à charger).
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.4;

    this.scene.add(new THREE.HemisphereLight("#eef3ff", "#e6dfd3", 0.6));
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
      soleil.shadow.mapSize.set(this.mobile ? 1024 : 2048, this.mobile ? 1024 : 2048);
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
    pret
      .then(async () => {
        if (this.detruit) return;
        if (opts.photos !== false) await this.preparerPhotos();
        // Compile tous les shaders avant la première image : sinon certains
        // objets (des murs entiers) manquent tant qu'on ne bouge pas.
        await this.renderer.compileAsync(this.scene, this.camera).catch(() => {});
        // Un moteur détruit entre-temps ne doit plus toucher au contexte WebGL
        // partagé : il fausserait l'état du moteur qui l'a remplacé.
        if (this.detruit) return;
        this.renderer.shadowMap.needsUpdate = true;
        this.redessiner = true;
        opts.onPret?.();
      })
      .catch((e) => console.error("[maison]", e));

    this.pos.set(...maison.depart.position);
    this.cap = this.capVise = THREE.MathUtils.degToRad(maison.depart.cap);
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

    // Tactile : un doigt qui glisse sur la scène fait tourner le regard
    // (le déplacement passe par le joystick de l'interface).
    let doigt: { id: number; x: number; y: number } | null = null;
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse" || doigt) return;
      doigt = { id: e.pointerId, x: e.clientX, y: e.clientY };
    };
    const onMove = (e: PointerEvent) => {
      if (!doigt || e.pointerId !== doigt.id) return;
      this.tourner((e.clientX - doigt.x) * 1.4, (e.clientY - doigt.y) * 1.4);
      doigt.x = e.clientX;
      doigt.y = e.clientY;
    };
    const onUp = (e: PointerEvent) => {
      if (doigt && e.pointerId === doigt.id) doigt = null;
    };

    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKey);
    document.addEventListener("mousemove", onMouse);
    document.addEventListener("pointerlockchange", onLock);
    c.addEventListener("click", onClick);
    c.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    this.nettoyages.push(() => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
      document.removeEventListener("mousemove", onMouse);
      document.removeEventListener("pointerlockchange", onLock);
      c.removeEventListener("click", onClick);
      c.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    });
  }

  private async preparerPhotos() {
    const vues = this.maison.pieces.flatMap((p) => p.vues ?? []);
    try {
      this.projection = await creerProjection(this.renderer, vues);
    } catch (e) {
      console.error("[maison] photos", e);
      return;
    }
    if (!this.projection || this.detruit) return;
    this.scene.updateMatrixWorld(true);
    this.projection.appliquer(this.scene);
    this.projection.calculerDistances(this.scene);
  }

  /** Bascule entre photos projetées et maquette seule. */
  setPhotos(actif: boolean) {
    this.projection?.setForce(actif ? 1 : 0);
    this.redessiner = true;
  }

  get aDesPhotos() {
    return this.projection !== null;
  }

  /** Avance tactile pilotée par un bouton de l'interface (-1, 0 ou 1). */
  setAvance(v: number) {
    this.joy = { av: v, lat: 0 };
  }

  /** Joystick tactile : avance (+ vers l'avant) et pas latéral (+ à droite), -1..1. */
  setJoystick(av: number, lat: number) {
    this.joy = { av, lat };
  }

  private tourner(dx: number, dy: number) {
    this.capVise -= dx * SENSIBILITE;
    this.tangageVise = THREE.MathUtils.clamp(this.tangageVise - dy * SENSIBILITE, -1.3, 1.3);
  }

  private deplacer(dt: number) {
    const t = this.touches;
    let av = this.joy.av;
    let lat = this.joy.lat;
    if (t.has("z") || t.has("w") || t.has("arrowup")) av += 1;
    if (t.has("s") || t.has("arrowdown")) av -= 1;
    if (t.has("q") || t.has("a")) lat -= 1;
    if (t.has("d")) lat += 1;
    if (t.has("arrowleft")) this.capVise += 1.8 * dt;
    if (t.has("arrowright")) this.capVise -= 1.8 * dt;

    // Regard : la caméra rejoint la direction visée sans à-coups.
    const kRegard = 1 - Math.exp(-dt * 22);
    this.cap += (this.capVise - this.cap) * kRegard;
    this.tangage += (this.tangageVise - this.tangage) * kRegard;

    // Vitesse visée, puis accélération / freinage doux.
    const n = Math.hypot(av, lat);
    const k = n > 1 ? 1 / n : 1;
    const vmax = VITESSE * (t.has("shift") ? 1.8 : 1);
    const fx = -Math.sin(this.cap);
    const fz = -Math.cos(this.cap);
    const cibleX = (fx * av - fz * lat) * k * vmax;
    const cibleZ = (fz * av + fx * lat) * k * vmax;
    const kVit = 1 - Math.exp(-dt * (n > 0 ? 8 : 10));
    this.vit.x += (cibleX - this.vit.x) * kVit;
    this.vit.y += (cibleZ - this.vit.y) * kVit;
    const d = this.vit.length() * dt;
    if (d < 1e-5) return;
    // Sous-pas pour ne pas traverser un mur fin en cas d'image lente.
    const pas = Math.ceil(d / 0.05);
    const avant = this.pos.clone();
    for (let i = 0; i < pas; i++) {
      this.pos.x += (this.vit.x * dt) / pas;
      this.pos.y += (this.vit.y * dt) / pas;
      this.majHauteur();
      // Seuls les obstacles à hauteur du corps comptent (étages, dessous d'escalier).
      const bas = this.y + 0.3;
      const haut = this.y + 1.75;
      for (const o of this.obstacles) {
        if (o.bas !== undefined && o.haut !== undefined && (o.haut <= bas || o.bas >= haut)) continue;
        repousser(this.pos, o, RAYON_VISITEUR);
      }
    }
    // Contre un mur, la vitesse suit le glissement réel (pas de rebond).
    if (dt > 0) this.vit.set((this.pos.x - avant.x) / dt, (this.pos.y - avant.y) / dt);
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
    // En portrait (téléphone), on garde un champ horizontal d'environ 80°
    // au lieu d'un champ vertical fixe qui donnerait une vue en tunnel.
    if (!this.opts.vue) {
      const hfov = THREE.MathUtils.degToRad(80);
      const vfov = 2 * Math.atan(Math.tan(hfov / 2) / this.camera.aspect);
      this.camera.fov = Math.min(95, Math.max(62, THREE.MathUtils.radToDeg(vfov)));
    }
    this.camera.updateProjectionMatrix();
    this.redessiner = true;
  }

  private boucle = () => {
    this.raf = requestAnimationFrame(this.boucle);
    const now = performance.now();
    const dt = this.dernierInstant ? Math.min((now - this.dernierInstant) / 1000, 0.1) : 0;
    this.dernierInstant = now;
    this.deplacer(dt);
    // Rien n'a bougé : on garde l'image (économise batterie et chauffe sur mobile).
    const etat = `${this.pos.x.toFixed(4)},${this.pos.y.toFixed(4)},${this.yVu.toFixed(4)},${this.cap.toFixed(5)},${this.tangage.toFixed(5)}`;
    // On redessine quand même deux fois par seconde : une texture ou un
    // shader qui arrive en retard finit ainsi toujours par s'afficher.
    const immobile = etat === this.dernierEtat && now - this.derniereImage < 500;
    if (immobile && !this.renderer.shadowMap.needsUpdate && !this.redessiner) return;
    this.dernierEtat = etat;
    this.derniereImage = now;
    this.redessiner = false;
    this.placerCamera();
    this.renderer.render(this.scene, this.camera);
  };

  /** Rendu d'une seule image (mode capture). */
  rendre() {
    if (this.detruit) return;
    this.placerCamera();
    this.renderer.render(this.scene, this.camera);
  }

  /** Place le visiteur (débogage, tests automatisés). */
  placer(x: number, z: number, capDeg: number, y = 0) {
    this.pos.set(x, z);
    this.cap = this.capVise = THREE.MathUtils.degToRad(capDeg);
    this.y = this.yVu = y;
    this.redessiner = true;
  }

  /** Position courante sur le plan, pour l'affichage et le débogage. */
  etat() {
    return { x: this.pos.x, z: this.pos.y, y: this.y, cap: THREE.MathUtils.radToDeg(this.cap) };
  }

  detruire() {
    this.detruit = true;
    cancelAnimationFrame(this.raf);
    this.nettoyages.forEach((f) => f());
    this.renderer.dispose();
  }
}
