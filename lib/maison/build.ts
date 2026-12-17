import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { Maison, Materiau, Meuble, Mur, Vec2 } from "./types";

/** Segment de collision au sol, élargi de `rayon` de part et d'autre. */
export interface Obstacle {
  a: Vec2;
  b: Vec2;
  rayon: number;
}

export interface MaisonConstruite {
  racine: THREE.Group;
  obstacles: Obstacle[];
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

export function construireMaison(m: Maison): MaisonConstruite {
  const racine = new THREE.Group();
  const obstacles: Obstacle[] = [];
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
    const H = mur.hauteur ?? m.hauteurSousPlafond;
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
      racine.add(mesh);
    };
    const obstacle = (s0: number, s1: number) => {
      if (s1 - s0 < 1e-3) return;
      obstacles.push({
        a: [mur.a[0] + ux * s0, mur.a[1] + uz * s0],
        b: [mur.a[0] + ux * s1, mur.a[1] + uz * s1],
        rayon: ep / 2,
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
        racine.add(g);
        construireCadre(o.largeur, o.hauteur, o.vantaux ?? Math.max(1, Math.round(o.largeur / 0.7)), o.cadre, g);
        // Toile de fond à l'extérieur : elle reçoit la vue par la fenêtre
        // quand les photos sont projetées (sinon, un ciel uni).
        const cote = mur.faceGauche === "exterieur" ? -1 : mur.faceDroite === "exterieur" ? 1 : 0;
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
          racine.add(fond);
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
    const forme = new THREE.Shape(p.contour.map(([x, z]) => new THREE.Vector2(x, -z)));
    const geo = new THREE.ShapeGeometry(forme);
    const sol = new THREE.Mesh(geo, materiau(p.sol));
    sol.rotation.x = -Math.PI / 2;
    sol.receiveShadow = true;
    sol.name = `sol:${p.id}`;
    racine.add(sol);

    const matPlafond = materiau(p.plafond).clone();
    matPlafond.side = THREE.BackSide;
    const plafond = new THREE.Mesh(geo, matPlafond);
    plafond.rotation.x = -Math.PI / 2;
    plafond.position.y = p.hauteur ?? m.hauteurSousPlafond;
    // Le plafond fait office de toit pour le soleil : sinon la lumière
    // tombe partout dans la pièce au lieu de passer par les fenêtres.
    plafond.castShadow = true;
    racine.add(plafond);

    for (const meuble of p.meubles ?? []) attentes.push(construireMeuble(meuble));

    for (const l of p.lumieres ?? []) {
      const couleur = new THREE.Color(l.couleur ?? "#fff1dd");
      const lum =
        l.type === "spot"
          ? new THREE.SpotLight(couleur, l.intensite, l.portee ?? 0, Math.PI / 5, 0.5)
          : new THREE.PointLight(couleur, l.intensite, l.portee ?? 0);
      lum.position.set(...l.position);
      if (lum instanceof THREE.SpotLight) {
        lum.target.position.set(l.position[0], 0, l.position[2]);
        racine.add(lum.target);
      }
      racine.add(lum);
    }
  }

  // --- Mobilier -------------------------------------------------------------
  const gltf = new GLTFLoader();
  async function construireMeuble(meuble: Meuble) {
    const g = new THREE.Group();
    g.name = `meuble:${meuble.id}`;
    g.position.set(meuble.position[0], 0, meuble.position[1]);
    g.rotation.y = THREE.MathUtils.degToRad(meuble.rotation ?? 0);
    racine.add(g);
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
      g.add(obj);
    }
    if (meuble.bloquant === false) return;
    // Emprise au sol : rectangle englobant, en repère local puis tourné.
    g.updateMatrixWorld(true);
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
    const coins: Vec2[] = [
      [boite.min.x, boite.min.z],
      [boite.max.x, boite.min.z],
      [boite.max.x, boite.max.z],
      [boite.min.x, boite.max.z],
    ].map(([x, z]) => {
      const v = new THREE.Vector3(x, 0, z).applyMatrix4(g.matrixWorld);
      return [v.x, v.z] as Vec2;
    });
    for (let i = 0; i < 4; i++) obstacles.push({ a: coins[i], b: coins[(i + 1) % 4], rayon: 0 });
  }

  return { racine, obstacles, pret: Promise.all(attentes).then(() => undefined) };
}
