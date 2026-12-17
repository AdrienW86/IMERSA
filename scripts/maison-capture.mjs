/**
 * Captures pour l'agent critique : pour chaque point de vue déclaré dans
 * content/maison/<id>.ts, rend la maison depuis la position de la photo et
 * produit une planche « photo | rendu » dans maison-captures/.
 *
 * Usage : npm run dev, puis
 *   node scripts/maison-capture.mjs <idModele> [http://localhost:3000] [idVue …]
 * Sans point de vue déclaré, capture la vue de départ (depart.png).
 */
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { createRequire } from "node:module";
import sharp from "sharp";

// Playwright n'est pas une dépendance du site : `npx playwright install chromium`
// ou une installation globale suffit (require suit NODE_PATH, import non).
const { chromium } = createRequire(import.meta.url)("playwright");

const modele = process.argv[2];
if (!modele) throw new Error("Usage : node scripts/maison-capture.mjs <idModele> [url] [idVue …]");
const base = process.argv[3] ?? "http://localhost:3000";
const filtre = new Set(process.argv.slice(4));
// Par défaut la maquette seule (pour juger la géométrie et les matériaux) ;
// MAISON_PHOTOS=1 capture le rendu avec les photos projetées.
const photos = process.env.MAISON_PHOTOS === "1";
const sortie = path.resolve("maison-captures", modele + (photos ? "-photos" : ""));
await mkdir(sortie, { recursive: true });

const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});

async function capturer(query, largeur, hauteur, fichier) {
  const page = await browser.newPage({ viewport: { width: largeur, height: hauteur } });
  page.on("console", (m) => m.type() === "error" && console.error("  [page]", m.text()));
  await page.goto(`${base}/maison?m=${modele}&capture${photos ? "" : "&photos=0"}${query}`);
  await page.waitForFunction(() => window.__maison?.pret, null, { timeout: 120_000 });
  // Badge de développement Next.js : hors de la comparaison.
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  await page.evaluate(() => window.__maison.rendre());
  const vues = await page.evaluate(() => window.__maison.vues);
  await page.locator("canvas").screenshot({ path: fichier });
  await page.close();
  return vues;
}

const vues = await capturer("", 1280, 800, path.join(sortie, "depart.png"));
console.log(`depart.png (${vues.length} point(s) de vue déclaré(s))`);

for (const v of vues) {
  if (filtre.size && !filtre.has(v.id)) continue;
  const photo = path.join("public", v.photo.replace(/^\//, ""));
  const meta = await sharp(photo).rotate().metadata();
  const h = 800;
  const w = Math.round((h * meta.width) / meta.height);
  const rendu = path.join(sortie, `${v.id}-rendu.png`);
  await capturer(`&vue=${encodeURIComponent(v.id)}`, w, h, rendu);
  const ref = await sharp(photo).rotate().resize(w, h).toBuffer();
  await sharp({ create: { width: w * 2 + 16, height: h, channels: 3, background: "#111" } })
    .composite([
      { input: ref, left: 0, top: 0 },
      { input: rendu, left: w + 16, top: 0 },
    ])
    .png()
    .toFile(path.join(sortie, `${v.id}-comparaison.png`));
  console.log(`${v.id} (${v.piece}) : ${v.id}-comparaison.png`);
}

await browser.close();
