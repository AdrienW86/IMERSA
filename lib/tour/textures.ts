/**
 * Chargement progressif des panoramas.
 *
 * - Un aperçu léger (1024 px) de chaque pièce est chargé dès le départ : une pièce
 *   peut toujours s'afficher immédiatement.
 * - La version haute définition n'est chargée que pour la pièce visible et ses
 *   voisines. Elle est décodée hors du fil principal (`createImageBitmap`), puis
 *   téléversée au GPU par bandes, une par image : aucune saccade, même pour une
 *   image de 6144 × 3072. Elle remplace l'aperçu par un fondu.
 * - Les versions haute définition qui ne sont plus voisines sont libérées.
 */

import type { PanoramaRenderer } from "./renderer";

export type PanoVariant = "4k" | "6k";

export interface PanoTexture {
  id: string;
  preview: WebGLTexture | null;
  full: WebGLTexture | null;
  /** Part de la version haute définition dans l'image (fondu 0 → 1). */
  fullMix: number;
}

interface Entry extends PanoTexture {
  previewPromise: Promise<void> | null;
  fullState: "none" | "loading" | "uploading" | "ready";
  /** Annule un chargement haute définition devenu inutile. */
  fullToken: number;
}

interface UploadJob {
  entry: Entry;
  token: number;
  texture: WebGLTexture;
  width: number;
  height: number;
  tiles: Promise<{ y: number; bitmap: ImageBitmap }>[];
  next: number;
  uploading?: boolean;
}

const TILE_ROWS = 256;
const FULL_FADE_SECONDS = 0.7;

export function panoramaUrl(id: string, variant: PanoVariant | "preview") {
  return `/tour/${id}-${variant}.webp`;
}

async function decode(url: string, signal?: AbortSignal): Promise<ImageBitmap> {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`${url} : HTTP ${response.status}`);
  const blob = await response.blob();
  return createImageBitmap(blob, { premultiplyAlpha: "none", colorSpaceConversion: "none" });
}

export class TextureManager {
  private entries = new Map<string, Entry>();
  private jobs: UploadJob[] = [];
  private disposed = false;

  constructor(
    private renderer: PanoramaRenderer,
    readonly variant: PanoVariant,
  ) {}

  private entry(id: string): Entry {
    let e = this.entries.get(id);
    if (!e) {
      e = { id, preview: null, full: null, fullMix: 0, previewPromise: null, fullState: "none", fullToken: 0 };
      this.entries.set(id, e);
    }
    return e;
  }

  /** Texture affichable (aperçu ou haute définition), sinon `null`. */
  get(id: string): PanoTexture | null {
    const e = this.entries.get(id);
    return e && (e.preview || e.full) ? e : null;
  }

  isFullReady(id: string) {
    return this.entries.get(id)?.fullState === "ready";
  }

  loadPreview(id: string): Promise<void> {
    const e = this.entry(id);
    if (!e.previewPromise) {
      e.previewPromise = decode(panoramaUrl(id, "preview")).then((bitmap) => {
        if (this.disposed) return bitmap.close();
        const gl = this.renderer.gl;
        const tex = gl.createTexture()!;
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, bitmap);
        gl.generateMipmap(gl.TEXTURE_2D);
        this.renderer.configureBoundTexture();
        bitmap.close();
        e.preview = tex;
      });
    }
    return e.previewPromise;
  }

  /** Demande la version haute définition (sans effet si elle est déjà chargée ou en cours). */
  loadFull(id: string) {
    const e = this.entry(id);
    if (e.fullState !== "none") return;
    e.fullState = "loading";
    const token = ++e.fullToken;
    decode(panoramaUrl(id, this.variant))
      .then((bitmap) => {
        if (this.disposed || token !== e.fullToken) return bitmap.close();
        const gl = this.renderer.gl;
        const { width, height } = bitmap;
        const tex = gl.createTexture()!;
        gl.bindTexture(gl.TEXTURE_2D, tex);
        const levels = Math.floor(Math.log2(Math.max(width, height))) + 1;
        gl.texStorage2D(gl.TEXTURE_2D, levels, gl.RGBA8, width, height);
        this.renderer.configureBoundTexture();
        const tiles: UploadJob["tiles"] = [];
        for (let y = 0; y < height; y += TILE_ROWS) {
          const h = Math.min(TILE_ROWS, height - y);
          tiles.push(
            createImageBitmap(bitmap, 0, y, width, h, { premultiplyAlpha: "none", colorSpaceConversion: "none" }).then(
              (tile) => ({ y, bitmap: tile }),
            ),
          );
        }
        // Le bitmap source peut être libéré une fois toutes les bandes extraites.
        Promise.all(tiles).finally(() => bitmap.close());
        e.fullState = "uploading";
        this.jobs.push({ entry: e, token, texture: tex, width, height, tiles, next: 0 });
      })
      .catch((error) => {
        // L'aperçu reste affiché : la visite continue en définition réduite.
        console.warn("[IMERSA] Panorama haute définition indisponible", error);
        if (token === e.fullToken) e.fullState = "none";
      });
  }

  /** Libère la version haute définition d'une pièce (l'aperçu est conservé). */
  releaseFull(id: string) {
    const e = this.entries.get(id);
    if (!e || e.fullState === "none") return;
    e.fullToken++;
    const job = this.jobs.find((j) => j.entry === e);
    if (job) {
      this.jobs = this.jobs.filter((j) => j !== job);
      this.renderer.gl.deleteTexture(job.texture);
      job.tiles.forEach((t) => t.then(({ bitmap }) => bitmap.close()));
    }
    if (e.full) this.renderer.gl.deleteTexture(e.full);
    e.full = null;
    e.fullMix = 0;
    e.fullState = "none";
  }

  /** Une étape de téléversement par image, et les fondus aperçu → haute définition. */
  async tick(dt: number) {
    for (const e of this.entries.values()) {
      if (e.full && e.fullMix < 1) e.fullMix = Math.min(1, e.fullMix + dt / FULL_FADE_SECONDS);
    }
    const job = this.jobs[0];
    if (!job || job.uploading) return;
    job.uploading = true;
    try {
      const { y, bitmap } = await job.tiles[job.next];
      if (this.disposed || job.token !== job.entry.fullToken) return bitmap.close();
      const gl = this.renderer.gl;
      gl.bindTexture(gl.TEXTURE_2D, job.texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, job.width, bitmap.height, gl.RGBA, gl.UNSIGNED_BYTE, bitmap);
      bitmap.close();
      job.next++;
      if (job.next === job.tiles.length) {
        gl.generateMipmap(gl.TEXTURE_2D);
        job.entry.full = job.texture;
        job.entry.fullMix = job.entry.preview ? 0 : 1;
        job.entry.fullState = "ready";
        this.jobs.shift();
      }
    } finally {
      job.uploading = false;
    }
  }

  dispose() {
    this.disposed = true;
    const gl = this.renderer.gl;
    for (const job of this.jobs) gl.deleteTexture(job.texture);
    for (const e of this.entries.values()) {
      if (e.preview) gl.deleteTexture(e.preview);
      if (e.full) gl.deleteTexture(e.full);
    }
    this.entries.clear();
    this.jobs = [];
  }
}
