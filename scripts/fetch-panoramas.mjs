#!/usr/bin/env node
/**
 * Prépare les panoramas de la visite dans public/tour/.
 *
 * Source par défaut : Poly Haven (CC0), d'après content/panoramas.json
 * (version « Tonemapped JPG » de chaque panorama, en pleine résolution).
 *
 *   npm run assets:panoramas                 # télécharge depuis Poly Haven
 *   npm run assets:panoramas -- --from dir   # utilise vos propres photos 360°
 *                                            # (dir/<id>.jpg, équirectangulaires 2:1)
 *
 * Fichiers produits pour chaque panorama <id> :
 *   <id>-6k.webp       6144 × 3072  ordinateurs avec GPU récent
 *   <id>-4k.webp       4096 × 2048  mobiles, tablettes, petits écrans
 *   <id>-preview.webp  1024 × 512   affichage immédiat, remplacé en fondu
 *   <id>-poster.webp   1920 × 1080  vue à plat (parcours sans WebGL)
 * ainsi que public/images/og.jpg (vue à plat de la première pièce).
 */

import { mkdir, readFile, writeFile, access } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const manifestPath = join(root, "content/panoramas.json");
const outDir = join(root, "public/tour");
const cacheDir = join(root, ".cache/panoramas");

const args = process.argv.slice(2);
const fromIndex = args.indexOf("--from");
const localDir = fromIndex >= 0 ? resolve(args[fromIndex + 1]) : null;
const only = args.filter((a, i) => !a.startsWith("--") && (fromIndex < 0 || i !== fromIndex + 1));

sharp.cache(false);
sharp.concurrency(2);

const exists = (p) =>
  access(p).then(
    () => true,
    () => false,
  );

async function getJson(url) {
  const res = await fetch(url, { headers: { "User-Agent": "imersa-asset-pipeline" } });
  if (!res.ok) throw new Error(`${url} : HTTP ${res.status}`);
  return res.json();
}

/** Télécharge la version tonemappée (JPG) d'un panorama Poly Haven et en lit les auteurs. */
async function fromPolyHaven(entry) {
  const [files, info] = await Promise.all([
    getJson(`https://api.polyhaven.com/files/${entry.slug}`),
    getJson(`https://api.polyhaven.com/info/${entry.slug}`),
  ]);
  const url =
    files?.tonemapped?.url ??
    `https://dl.polyhaven.org/file/ph-assets/HDRIs/extra/Tonemapped%20JPG/${entry.slug}.jpg`;
  const file = join(cacheDir, `${entry.slug}.jpg`);
  if (!(await exists(file))) {
    console.log(`  ↓ ${url}`);
    const res = await fetch(url, { headers: { "User-Agent": "imersa-asset-pipeline" } });
    if (!res.ok) throw new Error(`${url} : HTTP ${res.status}`);
    await writeFile(file, Buffer.from(await res.arrayBuffer()));
  }
  const authors = Object.keys(info?.authors ?? {});
  return {
    file,
    meta: {
      title: info?.name ?? entry.title,
      author: authors.length ? authors.join(", ") : entry.author,
      license: "CC0 1.0",
      url: `https://polyhaven.com/a/${entry.slug}`,
    },
  };
}

/** Vue perspective (rectilinéaire) extraite d'un panorama équirectangulaire. */
function perspective(src, sw, sh, W, H, yawDeg, pitchDeg, hfovDeg) {
  const out = Buffer.alloc(W * H * 3);
  const y = (yawDeg * Math.PI) / 180;
  const p = (pitchDeg * Math.PI) / 180;
  const cy = Math.cos(y), sy = Math.sin(y), cp = Math.cos(p), sp = Math.sin(p);
  const tanX = Math.tan((hfovDeg * Math.PI) / 360);
  const tanY = (tanX * H) / W;
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      const rx = ((2 * (i + 0.5)) / W - 1) * tanX;
      const ry = (1 - (2 * (j + 0.5)) / H) * tanY;
      const rz = -1;
      // R = Ry(yaw) · Rx(pitch), identique au shader de rendu.
      const y1 = cp * ry - sp * rz;
      const z1 = sp * ry + cp * rz;
      const dx = cy * rx - sy * z1;
      const dz = sy * rx + cy * z1;
      const len = Math.hypot(dx, y1, dz);
      const u = 0.5 + Math.atan2(dx / len, -dz / len) / (2 * Math.PI);
      const v = 0.5 - Math.asin(y1 / len) / Math.PI;
      const fx = u * sw - 0.5;
      const fy = Math.min(Math.max(v * sh - 0.5, 0), sh - 1);
      const x0 = Math.floor(fx), y0 = Math.floor(fy);
      const tx = fx - x0, ty = fy - y0;
      const xa = ((x0 % sw) + sw) % sw, xb = (xa + 1) % sw;
      const ya = y0, yb = Math.min(y0 + 1, sh - 1);
      for (let c = 0; c < 3; c++) {
        const a = src[(ya * sw + xa) * 3 + c] * (1 - tx) + src[(ya * sw + xb) * 3 + c] * tx;
        const b = src[(yb * sw + xa) * 3 + c] * (1 - tx) + src[(yb * sw + xb) * 3 + c] * tx;
        out[(j * W + i) * 3 + c] = Math.round(a * (1 - ty) + b * ty);
      }
    }
  }
  return out;
}

async function build(entry, file) {
  const input = () => sharp(file, { limitInputPixels: false }).removeAlpha().toColourspace("srgb");
  const meta = await sharp(file, { limitInputPixels: false }).metadata();
  if (Math.abs(meta.width / meta.height - 2) > 0.02) {
    throw new Error(`${file} n'est pas équirectangulaire (2:1) : ${meta.width} × ${meta.height}`);
  }
  if (meta.width < 6144) console.warn(`  ! ${entry.id} : ${meta.width} px de large, la version 6k sera agrandie.`);

  await input().resize(6144, 3072, { kernel: "lanczos3" }).webp({ quality: 80, effort: 5 }).toFile(join(outDir, `${entry.id}-6k.webp`));
  await input().resize(4096, 2048, { kernel: "lanczos3" }).webp({ quality: 82, effort: 5 }).toFile(join(outDir, `${entry.id}-4k.webp`));
  await input().resize(1024, 512, { kernel: "lanczos3" }).webp({ quality: 72 }).toFile(join(outDir, `${entry.id}-preview.webp`));

  const { data, info } = await input().resize(4096, 2048).raw().toBuffer({ resolveWithObject: true });
  const view = entry.poster ?? { yaw: 0, pitch: 0 };
  const poster = perspective(data, info.width, info.height, 1920, 1080, view.yaw, view.pitch, 78);
  await sharp(poster, { raw: { width: 1920, height: 1080, channels: 3 } })
    .webp({ quality: 80 })
    .toFile(join(outDir, `${entry.id}-poster.webp`));
  return { data, info, view };
}

async function main() {
  const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
  await mkdir(outDir, { recursive: true });
  await mkdir(cacheDir, { recursive: true });

  for (const [index, entry] of manifest.entries()) {
    if (only.length && !only.includes(entry.id)) continue;
    console.log(`• ${entry.id} (${localDir ? "photo locale" : `Poly Haven : ${entry.slug}`})`);
    let file;
    if (localDir) {
      file = join(localDir, `${entry.id}.jpg`);
      if (!(await exists(file))) throw new Error(`Photo introuvable : ${file}`);
    } else {
      const result = await fromPolyHaven(entry);
      file = result.file;
      Object.assign(entry, result.meta);
    }
    const { data, info, view } = await build(entry, file);
    if (index === 0) {
      const og = perspective(data, info.width, info.height, 1200, 630, view.yaw, view.pitch, 80);
      await sharp(og, { raw: { width: 1200, height: 630, channels: 3 } })
        .jpeg({ quality: 84, mozjpeg: true })
        .toFile(join(root, "public/images/og.jpg"));
    }
  }

  if (!localDir) await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  console.log("Panoramas prêts dans public/tour/.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
