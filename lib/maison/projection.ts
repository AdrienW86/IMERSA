import * as THREE from "three";
import type { PointDeVue } from "./types";

/**
 * Projection des vraies photos sur le modèle.
 *
 * Chaque photo a un point de vue recalé (position, cible, champ). On s'en
 * sert comme d'un projecteur de diapositives : chaque surface visible depuis
 * l'appareil reçoit la couleur de la photo à cet endroit. Les surfaces cachées
 * (derrière un meuble, dans une autre pièce) sont exclues grâce à une carte
 * de distances calculée une fois depuis chaque projecteur. Là où plusieurs
 * photos voient la même surface, elles sont mélangées en favorisant celle qui
 * la voit de face et de près ; là où aucune ne la voit, le modèle garde ses
 * matériaux.
 *
 * Toutes les photos tiennent dans un atlas, et toutes les cartes de distance
 * dans un second : deux textures en tout, quel que soit le nombre de photos.
 */

const DMAX = 30; // m, distance maximale codée dans les cartes
const COLS = 4;
const TUILE_PHOTO = 1024;
const TUILE_PROF = 512;
export const MAX_PROJECTEURS = 16;

interface Projecteur {
  camera: THREE.PerspectiveCamera;
  tuile: THREE.Vector4; // x0, y0, largeur, hauteur dans l'atlas (UV)
}

export interface Projection {
  /** Force du mélange photo (0 = maquette seule, 1 = photos). */
  setForce(v: number): void;
  /** Ajoute la projection aux matériaux de la scène (une fois les meubles chargés). */
  appliquer(scene: THREE.Scene): void;
  /** Recalcule les cartes de distance (scène modifiée). */
  calculerDistances(scene: THREE.Scene): void;
}

function chargerImage(url: string) {
  return new Promise<HTMLImageElement>((ok, ko) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => ko(new Error(`photo introuvable : ${url}`));
    img.src = url;
  });
}

export async function creerProjection(
  renderer: THREE.WebGLRenderer,
  vues: PointDeVue[],
): Promise<Projection | null> {
  const liste = vues.slice(0, MAX_PROJECTEURS);
  if (!liste.length) return null;
  const images = await Promise.all(liste.map((v) => chargerImage(v.photo)));
  const lignes = Math.ceil(liste.length / COLS);

  // --- Atlas des photos (chaque photo étirée dans sa tuile carrée).
  const toile = document.createElement("canvas");
  toile.width = COLS * TUILE_PHOTO;
  toile.height = lignes * TUILE_PHOTO;
  const ctx = toile.getContext("2d")!;
  const projecteurs: Projecteur[] = liste.map((v, i) => {
    const c = i % COLS;
    const l = Math.floor(i / COLS);
    const img = images[i];
    // Le canvas a son origine en haut ; les UV de texture en bas (flipY).
    ctx.drawImage(img, c * TUILE_PHOTO, l * TUILE_PHOTO, TUILE_PHOTO, TUILE_PHOTO);
    const camera = new THREE.PerspectiveCamera(v.fov, img.naturalWidth / img.naturalHeight, 0.05, DMAX);
    camera.position.set(...v.position);
    camera.lookAt(...v.cible);
    camera.updateMatrixWorld(true);
    camera.updateProjectionMatrix();
    const tuile = new THREE.Vector4(c / COLS, 1 - (l + 1) / lignes, 1 / COLS, 1 / lignes);
    return { camera, tuile };
  });
  const atlasPhotos = new THREE.CanvasTexture(toile);
  // Couleurs laissées telles quelles (sRGB) : elles sont réinjectées après
  // la conversion de sortie, donc la photo s'affiche sans être retouchée.
  atlasPhotos.colorSpace = THREE.NoColorSpace;
  atlasPhotos.anisotropy = 4;
  atlasPhotos.needsUpdate = true;

  // --- Atlas des distances.
  const cibleProf = new THREE.WebGLRenderTarget(COLS * TUILE_PROF, lignes * TUILE_PROF, {
    depthBuffer: true,
    magFilter: THREE.NearestFilter,
    minFilter: THREE.NearestFilter,
    generateMipmaps: false,
  });
  const matDistance = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    toneMapped: false,
    uniforms: { uPos: { value: new THREE.Vector3() } },
    vertexShader: /* glsl */ `
      varying vec3 vMonde;
      void main() {
        vec4 p = modelMatrix * vec4(position, 1.0);
        vMonde = p.xyz;
        gl_Position = projectionMatrix * viewMatrix * p;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uPos;
      varying vec3 vMonde;
      const float PackUpscale = 256. / 255.;
      const vec3 PackFactors = vec3(256. * 256. * 256., 256. * 256., 256.);
      const float ShiftRight8 = 1. / 256.;
      vec4 coder(float v) {
        vec4 r = vec4(fract(v * PackFactors), v);
        r.yzw -= r.xyz * ShiftRight8;
        return r * PackUpscale;
      }
      void main() {
        gl_FragColor = coder(clamp(length(vMonde - uPos) / ${DMAX.toFixed(1)}, 0.0, 0.9999));
      }`,
  });

  const calculerDistances = (scene: THREE.Scene) => {
    const avantCible = renderer.getRenderTarget();
    const avantOverride = scene.overrideMaterial;
    const avantFond = scene.background;
    const avantAuto = renderer.autoClear;
    const avantScissor = renderer.getScissorTest();
    const avantCouleur = renderer.getClearColor(new THREE.Color());
    const avantAlpha = renderer.getClearAlpha();
    scene.overrideMaterial = matDistance;
    scene.background = null;
    renderer.setRenderTarget(cibleProf);
    renderer.setClearColor(0xffffff, 1);
    renderer.autoClear = false;
    renderer.clear();
    renderer.setScissorTest(true);
    projecteurs.forEach((p, i) => {
      const x = (i % COLS) * TUILE_PROF;
      // Les cibles de rendu ont leur origine en bas : même convention que les UV.
      const y = (lignes - 1 - Math.floor(i / COLS)) * TUILE_PROF;
      cibleProf.viewport.set(x, y, TUILE_PROF, TUILE_PROF);
      cibleProf.scissor.set(x, y, TUILE_PROF, TUILE_PROF);
      renderer.setRenderTarget(cibleProf);
      matDistance.uniforms.uPos.value.copy(p.camera.position);
      renderer.render(scene, p.camera);
    });
    cibleProf.viewport.set(0, 0, cibleProf.width, cibleProf.height);
    cibleProf.scissor.set(0, 0, cibleProf.width, cibleProf.height);
    renderer.setScissorTest(avantScissor);
    renderer.autoClear = avantAuto;
    renderer.setClearColor(avantCouleur, avantAlpha);
    renderer.setRenderTarget(avantCible);
    scene.overrideMaterial = avantOverride;
    scene.background = avantFond;
  };

  const uniforms = {
    uPrjPhotos: { value: atlasPhotos },
    uPrjProfs: { value: cibleProf.texture },
    uPrjVP: { value: projecteurs.map((p) => p.camera.projectionMatrix.clone().multiply(p.camera.matrixWorldInverse)) },
    uPrjPos: { value: projecteurs.map((p) => p.camera.position.clone()) },
    uPrjTuile: { value: projecteurs.map((p) => p.tuile) },
    uPrjForce: { value: 1 },
  };

  const patches = new WeakSet<THREE.Material>();
  const patcher = (m: THREE.Material) => {
    if (patches.has(m) || !(m instanceof THREE.MeshStandardMaterial) || m.transparent) return;
    patches.add(m);
    m.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.defines = { ...(shader.defines ?? {}), PRJ_N: projecteurs.length };
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vPrjMonde;\nvarying vec3 vPrjNormale;")
        .replace(
          "#include <project_vertex>",
          `#include <project_vertex>
          vPrjMonde = (modelMatrix * vec4(transformed, 1.0)).xyz;
          vPrjNormale = normalize(mat3(modelMatrix) * objectNormal);`,
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
          varying vec3 vPrjMonde;
          varying vec3 vPrjNormale;
          uniform sampler2D uPrjPhotos;
          uniform sampler2D uPrjProfs;
          uniform mat4 uPrjVP[PRJ_N];
          uniform vec3 uPrjPos[PRJ_N];
          uniform vec4 uPrjTuile[PRJ_N];
          uniform float uPrjForce;
          float prjDecoder(vec4 v) {
            v *= 255. / 256.;
            return dot(v, vec4(1. / (256. * 256. * 256.), 1. / (256. * 256.), 1. / 256., 1.));
          }`,
        )
        .replace(
          "#include <colorspace_fragment>",
          `#include <colorspace_fragment>
          if (uPrjForce > 0.0) {
            vec3 n = normalize(vPrjNormale) * (gl_FrontFacing ? 1.0 : -1.0);
            vec3 acc = vec3(0.0);
            float somme = 0.0;
            float couverture = 0.0;
            for (int i = 0; i < PRJ_N; i++) {
              vec4 c = uPrjVP[i] * vec4(vPrjMonde, 1.0);
              if (c.w <= 0.0) continue;
              vec2 uv = c.xy / c.w * 0.5 + 0.5;
              if (uv.x <= 0.0 || uv.x >= 1.0 || uv.y <= 0.0 || uv.y >= 1.0) continue;
              vec3 d = uPrjPos[i] - vPrjMonde;
              float dist = length(d);
              float face = dot(n, d / dist);
              if (face < 0.08) continue;
              vec2 a = uPrjTuile[i].xy + uv * uPrjTuile[i].zw;
              float vue = prjDecoder(texture2D(uPrjProfs, a)) * ${DMAX.toFixed(1)};
              if (dist > vue + 0.03 + 0.015 * dist) continue;
              float bord = smoothstep(0.0, 0.08, min(min(uv.x, 1.0 - uv.x), min(uv.y, 1.0 - uv.y)));
              float w = bord * face * face / (dist * dist);
              acc += texture2D(uPrjPhotos, a).rgb * w;
              somme += w;
              couverture = max(couverture, bord * smoothstep(0.08, 0.3, face));
            }
            if (somme > 0.0) gl_FragColor.rgb = mix(gl_FragColor.rgb, acc / somme, couverture * uPrjForce);
          }`,
        );
    };
    m.customProgramCacheKey = () => `prj${projecteurs.length}`;
    m.needsUpdate = true;
  };

  return {
    setForce: (v) => {
      uniforms.uPrjForce.value = v;
    },
    appliquer: (scene) => {
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach(patcher);
      });
    },
    calculerDistances,
  };
}
