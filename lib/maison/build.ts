import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { Escalier, Maison, Materiau, Meuble, Mur, Surface, Vec2 } from "./types";

/** Segment de collision au sol, élargi de `rayon` de part et d'autre. */
export interface Obstacle {
  a: Vec2;
  b: Vec2;
  rayon: number;
  /** Tranche de hauteur (absolue) où l'obstacle existe ; sans valeur : toute hauteur. */
  bas?: number;
  haut?: number;
}

/** Zone d'escalier : hauteur absolue du pas du visiteur en un point, ou null hors de l'escalier. */
export interface ZoneEscalier {
  hauteur: (x: number, z: number) => number | null;
}

export interface MaisonConstruite {
  racine: THREE.Group;
  obstacles: Obstacle[];
  escaliers: ZoneEscalier[];
  /** Altitudes des sols de chaque niveau, croissantes. */
  altitudes: number[];
  /** Résolu quand les textures et modèles sont chargés. */
  pret: Promise<void>;
}

const MATERIAU_PAR_DEFAUT: Materiau = { couleur: "#d9d6d0", rugosite: 0.9 };

/**
 * Coordonnées de texture en mètres (projection selon la normale dominante),
 * pour qu'une texture de parquet ou de carrelage garde sa taille réelle sur
 * des volumes de tailles différentes.
 */
function uvEnMetres(geo: THREE.BufferGeometry) {
  const pos = geo.getAttribute("position");
  const nor = geo.getAttribute("normal");
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const nx = Math.abs(nor.getX(i));
    const ny = Math.abs(nor.getY(i));
    const nz = Math.abs(nor.getZ(i));
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (ny >= nx && ny >= nz) uv.set([x, z], i * 2);
    else if (nx >= nz) uv.set([z, y], i * 2);
    else uv.set([x, y], i * 2);
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
}

/** Prisme vertical à base polygonale convexe (points [x, z]) entre y0 et y1. */
function prisme(pts: Vec2[], y0: number, y1: number): THREE.BufferGeometry {
  const pos: number[] = [];
  const n = pts.length;
  // Orientation : on veut les points dans le sens trigonométrique vu du dessus (+y).
  let aire = 0;
  for (let i = 0; i < n; i++) {
    const [x0, z0] = pts[i];
    const [x1, z1] = pts[(i + 1) % n];
    aire += x0 * z1 - x1 * z0;
  }
  const p = aire > 0 ? [...pts].reverse() : pts;
  for (let i = 1; i < n - 1; i++) {
    pos.push(p[0][0], y1, p[0][1], p[i + 1][0], y1, p[i + 1][1], p[i][0], y1, p[i][1]);
    pos.push(p[0][0], y0, p[0][1], p[i][0], y0, p[i][1], p[i + 1][0], y0, p[i + 1][1]);
  }
  for (let i = 0; i < n; i++) {
    const a = p[i];
    const b = p[(i + 1) % n];
    pos.push(a[0], y0, a[1], b[0], y0, b[1], b[0], y1, b[1]);
    pos.push(a[0], y0, a[1], b[0], y1, b[1], a[0], y1, a[1]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  uvEnMetres(geo);
  return geo;
}

/** Polygone plan convexe en 3D (triangulation en éventail). */
function polygone(points: Array<[number, number, number]>): THREE.BufferGeometry {
  const pos: number[] = [];
  for (let i = 1; i < points.length - 1; i++) pos.push(...points[0], ...points[i], ...points[i + 1]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  uvEnMetres(geo);
  return geo;
}

/**
 * Ligne de foulée d'un escalier : position et direction transversale en tout
 * point d'abscisse s. La direction transversale tourne progressivement d'un
 * segment à l'autre, ce qui dessine des marches balancées dans les virages.
 */
function ligneDeFoulee(trace: Vec2[]) {
  const seg: { a: Vec2; d: Vec2; l: number; s0: number }[] = [];
  let L = 0;
  for (let i = 0; i < trace.length - 1; i++) {
    const a = trace[i];
    const b = trace[i + 1];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    seg.push({ a, d: [(b[0] - a[0]) / l, (b[1] - a[1]) / l], l, s0: L });
    L += l;
  }
  // Directions aux sommets : bissectrice des segments voisins.
  const dirSommet = (k: number): Vec2 => {
    const d0 = seg[Math.max(0, k - 1)].d;
    const d1 = seg[Math.min(seg.length - 1, k)].d;
    const x = d0[0] + d1[0];
    const z = d0[1] + d1[1];
    const n = Math.hypot(x, z) || 1;
    return [x / n, z / n];
  };
  const en = (s: number) => {
    const sc = Math.max(0, Math.min(L, s));
    let k = seg.findIndex((g) => sc <= g.s0 + g.l + 1e-9);
    if (k < 0) k = seg.length - 1;
    const g = seg[k];
    const t = (sc - g.s0) / g.l;
    const p: Vec2 = [g.a[0] + g.d[0] * (sc - g.s0), g.a[1] + g.d[1] * (sc - g.s0)];
    const da = dirSommet(k);
    const db = dirSommet(k + 1);
    let dx = da[0] * (1 - t) + db[0] * t;
    let dz = da[1] * (1 - t) + db[1] * t;
    const n = Math.hypot(dx, dz) || 1;
    dx /= n;
    dz /= n;
    // Transversale vers la gauche en montant (repère plan : x droite, z bas).
    return { p, d: [dx, dz] as Vec2, gauche: [dz, -dx] as Vec2 };
  };
  /** Abscisse et écart latéral du point le plus proche sur la ligne. */
  const projeter = (x: number, z: number) => {
    let best = { s: 0, ecart: Infinity, signe: 0 };
    for (const g of seg) {
      const t = Math.max(0, Math.min(g.l, (x - g.a[0]) * g.d[0] + (z - g.a[1]) * g.d[1]));
      const px = g.a[0] + g.d[0] * t;
      const pz = g.a[1] + g.d[1] * t;
      const e = Math.hypot(x - px, z - pz);
      if (e < best.ecart) best = { s: g.s0 + t, ecart: e, signe: 0 };
    }
    return best;
  };
  return { L, en, projeter };
}

export function construireMaison(m: Maison): MaisonConstruite {
  const racine = new THREE.Group();
  const obstacles: Obstacle[] = [];
  const zonesEscalier: ZoneEscalier[] = [];
  const niveaux = m.niveaux?.length ? m.niveaux : [{ id: "rdc", nom: "", altitude: 0 }];
  const niveauDe = (id?: string) => niveaux.find((n) => n.id === id) ?? niveaux[0];
  const altitudes = niveaux.map((n) => n.altitude).sort((a, b) => a - b);
  /** Hauteur sous plafond d'un niveau. */
  const hsp = (id?: string) => niveauDe(id).hauteurSousPlafond ?? m.hauteurSousPlafond;
  /**
   * Hauteur des murs d'un niveau : jusqu'au sol du niveau supérieur, pour que
   * l'épaisseur du plancher soit pleine vue depuis une trémie ou un escalier.
   */
  const hauteurMurs = (id?: string) => {
    const a = niveauDe(id).altitude;
    const dessus = altitudes.find((x) => x > a + 1e-6);
    return dessus !== undefined ? dessus - a : hsp(id);
  };
  const groupes = new Map<string, THREE.Group>();
  const groupe = (id?: string) => {
    const n = niveauDe(id);
    let g = groupes.get(n.id);
    if (!g) {
      g = new THREE.Group();
      g.name = `niveau:${n.id}`;
      g.position.y = n.altitude;
      racine.add(g);
      groupes.set(n.id, g);
    }
    return g;
  };
  const attentes: Promise<unknown>[] = [];
  const texLoader = new THREE.TextureLoader();
  const cache = new Map<string, THREE.MeshStandardMaterial>();

  const materiau = (nom?: string): THREE.MeshStandardMaterial => {
    const cle = nom ?? "__defaut";
    const existant = cache.get(cle);
    if (existant) return existant;
    const def = (nom && m.materiaux[nom]) || MATERIAU_PAR_DEFAUT;
    const mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(def.couleur),
      roughness: def.rugosite ?? 0.8,
      metalness: def.metal ?? 0,
      transparent: def.opacite !== undefined && def.opacite < 1,
      opacity: def.opacite ?? 1,
      emissive: new THREE.Color(def.emission ?? "#000000"),
    });
    if (def.texture) {
      const { url, tailleM } = def.texture;
      attentes.push(
        texLoader.loadAsync(url).then((tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
          tex.repeat.set(1 / tailleM[0], 1 / tailleM[1]);
          tex.anisotropy = 8;
          // La couleur du matériau sert de teinte multipliée à la texture.
          mat.map = tex;
          mat.needsUpdate = true;
        }),
      );
    }
    cache.set(cle, mat);
    return mat;
  };

  // --- Murs ---------------------------------------------------------------
  const cadreBlanc = new THREE.MeshStandardMaterial({ color: "#f2f2ef", roughness: 0.35 });
  const verre = new THREE.MeshPhysicalMaterial({
    color: "#dfe9ef",
    roughness: 0.05,
    transmission: 0.9,
    transparent: true,
    opacity: 0.1,
  });
  const fondExterieur = new THREE.MeshStandardMaterial({
    color: "#cfd9e2",
    emissive: new THREE.Color("#cfd9e2"),
    emissiveIntensity: 0.9,
    roughness: 1,
  });

  /** Cadre et montants d'une fenêtre, dans le repère du vitrage `g`. */
  const construireCadre = (l: number, h: number, vantaux: number, nom: string | undefined, g: THREE.Mesh) => {
    const mat = nom ? materiau(nom) : cadreBlanc;
    const e = 0.06;
    const prof = 0.08;
    const barre = (w: number, hh: number, x: number, y: number) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, hh, prof), mat);
      b.position.set(x, y, 0);
      b.castShadow = true;
      g.add(b);
    };
    barre(l, e, 0, h / 2 - e / 2);
    barre(l, e, 0, -h / 2 + e / 2);
    barre(e, h, -l / 2 + e / 2, 0);
    barre(e, h, l / 2 - e / 2, 0);
    for (let i = 1; i < vantaux; i++) barre(e * 1.4, h, -l / 2 + (l * i) / vantaux, 0);
  };

  const construireMur = (mur: Mur) => {
    const H = mur.hauteur ?? hauteurMurs(mur.niveau);
    const parent = groupe(mur.niveau);
    const alt = niveauDe(mur.niveau).altitude;
    const dx = mur.b[0] - mur.a[0];
    const dz = mur.b[1] - mur.a[1];
    const L = Math.hypot(dx, dz);
    if (L < 1e-3) return;
    const ux = dx / L;
    const uz = dz / L;
    const angle = Math.atan2(-dz, dx);
    const ep = mur.epaisseur;
    // Ordre des faces de BoxGeometry : +x, -x, +y, -y, +z (droite), -z (gauche).
    const mGauche = materiau(mur.faceGauche);
    const mDroite = materiau(mur.faceDroite);
    const mats = [mDroite, mDroite, mDroite, mDroite, mDroite, mGauche];

    const bloc = (s0: number, s1: number, y0: number, y1: number) => {
      if (s1 - s0 < 1e-3 || y1 - y0 < 1e-3) return;
      const geo = new THREE.BoxGeometry(s1 - s0, y1 - y0, ep);
      uvEnMetres(geo);
      const mesh = new THREE.Mesh(geo, mats);
      const s = (s0 + s1) / 2;
      mesh.position.set(mur.a[0] + ux * s, (y0 + y1) / 2, mur.a[1] + uz * s);
      mesh.rotation.y = angle;
      mesh.castShadow = mesh.receiveShadow = true;
      parent.add(mesh);
    };
    const obstacle = (s0: number, s1: number) => {
      if (s1 - s0 < 1e-3) return;
      obstacles.push({
        a: [mur.a[0] + ux * s0, mur.a[1] + uz * s0],
        b: [mur.a[0] + ux * s1, mur.a[1] + uz * s1],
        rayon: ep / 2,
        bas: alt,
        haut: alt + H,
      });
    };

    const ouvertures = [...(mur.ouvertures ?? [])].sort((p, q) => p.depuisA - q.depuisA);
    let curseur = 0;
    for (const o of ouvertures) {
      const s0 = o.depuisA;
      const s1 = o.depuisA + o.largeur;
      const bas = o.allege ?? 0;
      bloc(curseur, s0, 0, H);
      bloc(s0, s1, bas + o.hauteur, H);
      bloc(s0, s1, 0, bas);
      if (o.type === "fenetre" || o.type === "baie") {
        const g = new THREE.Mesh(new THREE.BoxGeometry(o.largeur, o.hauteur, 0.02), verre);
        const s = (s0 + s1) / 2;
        g.position.set(mur.a[0] + ux * s, bas + o.hauteur / 2, mur.a[1] + uz * s);
        g.rotation.y = angle;
        parent.add(g);
        construireCadre(o.largeur, o.hauteur, o.vantaux ?? Math.max(1, Math.round(o.largeur / 0.7)), o.cadre, g);
        // Toile de fond à l'extérieur : elle reçoit la vue par la fenêtre
        // quand les photos sont projetées (sinon, un ciel uni). Inutile quand
        // la maison a un vrai extérieur (sol et ciel).
        const cote = m.exterieur ? 0 : mur.faceGauche === "exterieur" ? -1 : mur.faceDroite === "exterieur" ? 1 : 0;
        if (cote) {
          const fond = new THREE.Mesh(new THREE.PlaneGeometry(o.largeur + 4, o.hauteur + 3), fondExterieur);
          const recul = 2.5;
          // Normale droite du segment : (-uz, ux).
          fond.position.set(
            mur.a[0] + ux * s + -uz * cote * recul,
            bas + o.hauteur / 2,
            mur.a[1] + uz * s + ux * cote * recul,
          );
          fond.rotation.y = angle + (cote > 0 ? Math.PI : 0);
          fond.name = "fond-fenetre";
          parent.add(fond);
        }
      }
      // On ne traverse que les portes et passages.
      obstacle(curseur, o.type === "porte" || o.type === "passage" ? s0 : s1);
      curseur = s1;
    }
    bloc(curseur, L, 0, H);
    obstacle(curseur, L);
  };
  m.murs.forEach(construireMur);

  // --- Sols et plafonds -----------------------------------------------------
  for (const p of m.pieces) {
    const parent = groupe(p.niveau);
    const forme = new THREE.Shape(p.contour.map(([x, z]) => new THREE.Vector2(x, -z)));
    const geo = new THREE.ShapeGeometry(forme);
    // Coordonnées de texture en mètres (x, z du plan) une fois le sol couché.
    const uvs = geo.getAttribute("uv");
    const posSol = geo.getAttribute("position");
    for (let i = 0; i < uvs.count; i++) uvs.setXY(i, posSol.getX(i), -posSol.getY(i));
    if (!p.sansSol) {
      const sol = new THREE.Mesh(geo, materiau(p.sol));
      sol.rotation.x = -Math.PI / 2;
      sol.receiveShadow = true;
      sol.name = `sol:${p.id}`;
      parent.add(sol);
    }

    if (!p.sansPlafond) {
      const matPlafond = materiau(p.plafond).clone();
      matPlafond.side = THREE.BackSide;
      const plafond = new THREE.Mesh(geo, matPlafond);
      plafond.rotation.x = -Math.PI / 2;
      plafond.position.y = p.hauteur ?? hsp(p.niveau);
      // Le plafond fait office de toit pour le soleil : sinon la lumière
      // tombe partout dans la pièce au lieu de passer par les fenêtres.
      plafond.castShadow = true;
      parent.add(plafond);
    }

    for (const meuble of p.meubles ?? []) attentes.push(construireMeuble(meuble, p.niveau));

    for (const l of p.lumieres ?? []) {
      const couleur = new THREE.Color(l.couleur ?? "#fff1dd");
      const lum =
        l.type === "spot"
          ? new THREE.SpotLight(couleur, l.intensite, l.portee ?? 0, Math.PI / 5, 0.5)
          : new THREE.PointLight(couleur, l.intensite, l.portee ?? 0);
      lum.position.set(...l.position);
      if (lum instanceof THREE.SpotLight) {
        lum.target.position.set(l.position[0], 0, l.position[2]);
        parent.add(lum.target);
      }
      parent.add(lum);
    }
  }

  // --- Mobilier -------------------------------------------------------------
  const gltf = new GLTFLoader();
  async function construireMeuble(meuble: Meuble, niveau?: string) {
    const g = new THREE.Group();
    const alt = niveauDe(niveau).altitude;
    g.name = `meuble:${meuble.id}`;
    g.position.set(meuble.position[0], 0, meuble.position[1]);
    g.rotation.y = THREE.MathUtils.degToRad(meuble.rotation ?? 0);
    groupe(niveau).add(g);
    for (const partie of meuble.parties) {
      let obj: THREE.Object3D;
      if (partie.forme === "modele") {
        const res = await gltf.loadAsync(partie.url);
        obj = res.scene;
        obj.scale.setScalar(partie.echelle ?? 1);
        obj.traverse((o) => {
          if ((o as THREE.Mesh).isMesh) o.castShadow = o.receiveShadow = true;
        });
      } else {
        const geo =
          partie.forme === "boite"
            ? new THREE.BoxGeometry(...partie.taille)
            : partie.forme === "cylindre"
              ? new THREE.CylinderGeometry(partie.rayon, partie.rayon, partie.hauteur, 32)
              : new THREE.SphereGeometry(partie.rayon, 32, 16);
        uvEnMetres(geo);
        obj = new THREE.Mesh(geo, materiau(partie.materiau));
        obj.castShadow = obj.receiveShadow = true;
      }
      if (partie.decalage) obj.position.set(...partie.decalage);
      if (partie.rotation) {
        const [rx, ry, rz] = partie.rotation.map((d) => THREE.MathUtils.degToRad(d));
        obj.rotation.set(rx, ry, rz);
      }
      if (partie.etirement) obj.scale.set(...partie.etirement);
      g.add(obj);
    }
    if (meuble.bloquant === false) return;
    // Emprise au sol : rectangle englobant, en repère local puis tourné.
    g.updateWorldMatrix(true, true);
    const boite = new THREE.Box3();
    const inv = g.matrixWorld.clone().invert();
    g.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        const mesh = o as THREE.Mesh;
        mesh.geometry.computeBoundingBox();
        const b = mesh.geometry.boundingBox!.clone().applyMatrix4(mesh.matrixWorld).applyMatrix4(inv);
        boite.union(b);
      }
    });
    if (boite.isEmpty() || boite.min.y > 1.2) return;
    const bas = alt + Math.max(0, boite.min.y);
    const haut = alt + boite.max.y;
    const coins: Vec2[] = [
      [boite.min.x, boite.min.z],
      [boite.max.x, boite.min.z],
      [boite.max.x, boite.max.z],
      [boite.min.x, boite.max.z],
    ].map(([x, z]) => {
      const v = new THREE.Vector3(x, 0, z).applyMatrix4(g.matrixWorld);
      return [v.x, v.z] as Vec2;
    });
    for (let i = 0; i < 4; i++) obstacles.push({ a: coins[i], b: coins[(i + 1) % 4], rayon: 0, bas, haut });
  }

  // --- Surfaces libres (rampants, châssis…) ----------------------------------
  const construireSurface = (sf: Surface) => {
    const mat = sf.doubleFace ? materiau(sf.materiau).clone() : materiau(sf.materiau);
    if (sf.doubleFace) mat.side = THREE.DoubleSide;
    const mesh = new THREE.Mesh(polygone(sf.points), mat);
    mesh.name = `surface:${sf.id}`;
    mesh.castShadow = mesh.receiveShadow = true;
    groupe(sf.niveau).add(mesh);
  };
  (m.surfaces ?? []).forEach(construireSurface);

  // --- Escaliers ----------------------------------------------------------------
  const construireEscalier = (e: Escalier) => {
    const a0 = niveauDe(e.de).altitude;
    const a1 = niveauDe(e.vers).altitude;
    const parent = groupe(e.de);
    const ligne = ligneDeFoulee(e.trace);
    const { L } = ligne;
    const n = e.marches;
    const r = (a1 - a0) / n;
    const g = L / (n - 1); // giron sur la ligne de foulée
    const ep = e.epaisseurMarche ?? 0.04;
    const demi = e.largeur / 2;
    const coupe = (s: number): [Vec2, Vec2] => {
      const { p, gauche } = ligne.en(s);
      return [
        [p[0] + gauche[0] * demi, p[1] + gauche[1] * demi],
        [p[0] - gauche[0] * demi, p[1] - gauche[1] * demi],
      ];
    };
    const matMarche = materiau(e.materiauMarche);
    for (let i = 1; i < n; i++) {
      const s0 = (i - 1) * g;
      const s1 = i * g;
      const [g0, d0] = coupe(s0 - 0.03); // léger nez de marche
      const [g1, d1] = coupe(s1);
      const h = i * r;
      const marche = new THREE.Mesh(prisme([g0, g1, d1, d0], h - ep, h), matMarche);
      marche.castShadow = marche.receiveShadow = true;
      parent.add(marche);
      if (e.materiauContremarche) {
        const [gc, dc] = coupe(s0);
        const cm = new THREE.Mesh(
          polygone([
            [gc[0], h - r, gc[1]],
            [dc[0], h - r, dc[1]],
            [dc[0], h - ep, dc[1]],
            [gc[0], h - ep, gc[1]],
          ]),
          materiau(e.materiauContremarche).clone(),
        );
        (cm.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
        parent.add(cm);
      }
    }
    // Paillasse : dessous continu, parallèle à la pente.
    if (e.materiauDessous) {
      const mat = materiau(e.materiauDessous).clone();
      mat.side = THREE.DoubleSide;
      const pas = Math.max(8, Math.ceil(L / 0.15));
      // Sous la ligne des nez de marche, plus bas que l'arête inférieure des marches.
      const sous = (s: number) => Math.max(0, (s / L) * (a1 - a0 - r) - 0.12);
      for (let k = 0; k < pas; k++) {
        const sa = (k / pas) * L;
        const sb = ((k + 1) / pas) * L;
        const [ga, da] = coupe(sa);
        const [gb, db] = coupe(sb);
        const ha = sous(sa);
        const hb = sous(sb);
        parent.add(
          new THREE.Mesh(
            polygone([
              [ga[0], ha, ga[1]],
              [da[0], ha, da[1]],
              [db[0], hb, db[1]],
              [gb[0], hb, gb[1]],
            ]),
            mat,
          ),
        );
      }
    }
    // Garde-corps : main courante et barreaux plats verticaux.
    for (const gc of e.gardeCorps ?? []) {
      const mat = materiau(gc.materiau);
      const sDeb = gc.depuis ?? 0;
      const sFin = gc.jusqua ?? L;
      const cote = gc.cote === "gauche" ? 1 : -1;
      const pt = (s: number): Vec2 => {
        const { p, gauche } = ligne.en(s);
        const o = (demi - 0.03) * cote;
        return [p[0] + gauche[0] * o, p[1] + gauche[1] * o];
      };
      const hPas = (s: number) => Math.min(n - 1, Math.max(1, Math.ceil(s / g))) * r;
      for (let s = sDeb; s <= sFin + 1e-6; s += 0.12) {
        const [x, z] = pt(s);
        const h = hPas(s);
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.92, 0.02), mat);
        const { d } = ligne.en(s);
        b.position.set(x, h + 0.46, z);
        b.rotation.y = Math.atan2(-d[1], d[0]);
        b.castShadow = true;
        parent.add(b);
      }
      const pas = Math.max(2, Math.ceil((sFin - sDeb) / 0.2));
      for (let k = 0; k < pas; k++) {
        const sa = sDeb + ((sFin - sDeb) * k) / pas;
        const sb = sDeb + ((sFin - sDeb) * (k + 1)) / pas;
        const [xa, za] = pt(sa);
        const [xb, zb] = pt(sb);
        const ha = (sa / L) * (a1 - a0) + 0.92 + r / 2;
        const hb = (sb / L) * (a1 - a0) + 0.92 + r / 2;
        const lg = Math.hypot(xb - xa, zb - za, hb - ha);
        const rail = new THREE.Mesh(new THREE.BoxGeometry(lg, 0.045, 0.07), mat);
        rail.position.set((xa + xb) / 2, (ha + hb) / 2, (za + zb) / 2);
        rail.rotation.set(0, Math.atan2(-(zb - za), xb - xa), Math.atan2(hb - ha, Math.hypot(xb - xa, zb - za)), "YZX");
        parent.add(rail);
        obstacles.push({ a: [xa, za], b: [xb, zb], rayon: 0.03, bas: a0, haut: a1 + 1 });
      }
    }
    zonesEscalier.push({
      hauteur: (x, z) => {
        const pr = ligne.projeter(x, z);
        if (pr.ecart > demi + 0.05) return null;
        if (pr.s <= 1e-3 || pr.s >= L - 1e-3) {
          // Aux extrémités, seulement dans le prolongement direct.
          const { p, d } = ligne.en(pr.s <= 1e-3 ? 0 : L);
          const t = (x - p[0]) * d[0] + (z - p[1]) * d[1];
          if (pr.s <= 1e-3 && t < -0.15) return null;
          if (pr.s >= L - 1e-3 && t > 0.15) return null;
        }
        return a0 + Math.max(0, Math.min(1, pr.s / L)) * (a1 - a0);
      },
    });
  };
  (m.escaliers ?? []).forEach(construireEscalier);

  // --- Extérieur ------------------------------------------------------------------
  if (m.exterieur) {
    const sol = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), materiau(m.exterieur.materiau));
    sol.rotation.x = -Math.PI / 2;
    sol.position.y = (m.exterieur.altitude ?? 0) - 0.005;
    sol.receiveShadow = true;
    racine.add(sol);
  }

  return {
    racine,
    obstacles,
    escaliers: zonesEscalier,
    altitudes,
    pret: Promise.all(attentes).then(() => undefined),
  };
}
