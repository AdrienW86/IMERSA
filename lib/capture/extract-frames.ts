/**
 * Découpe d'une vidéo en photos nettes, dans le navigateur (téléphone compris).
 *
 * La reconstruction 3D a besoin de photos qui se recouvrent largement et sans flou de
 * bougé. On prend environ deux photos par seconde de vidéo ; pour chacune, on essaie
 * plusieurs instants voisins et on garde le plus net (variance du laplacien sur une
 * vignette). Les photos sont réduites à 1600 px de grand côté : c'est suffisant pour
 * la reconstruction et cela reste sous la limite de taille de fichier du stockage.
 *
 * Avantage : on n'envoie jamais la vidéo elle-même (souvent plusieurs centaines de Mo).
 */

export const MIN_DURATION = 15;
export const MAX_DURATION = 6 * 60;
const FRAMES_PER_SECOND = 2;
const MIN_FRAMES = 40;
const MAX_FRAMES = 300;
const CANDIDATES = 3;
const MAX_SIDE = 1600;
const SHARPNESS_SIDE = 192;
const JPEG_QUALITY = 0.9;

export interface VideoInfo {
  duration: number;
  width: number;
  height: number;
  frames: number;
}

export class CaptureError extends Error {}

function once(target: EventTarget, ok: string, timeoutMs = 15000): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      cleanup();
      reject(new CaptureError("La vidéo ne répond pas. Essayez avec une autre vidéo ou un autre navigateur."));
    }, timeoutMs);
    const onOk = () => {
      cleanup();
      resolve();
    };
    const onError = () => {
      cleanup();
      reject(new CaptureError("Ce format de vidéo n'est pas lisible par ce navigateur."));
    };
    const cleanup = () => {
      clearTimeout(timer);
      target.removeEventListener(ok, onOk);
      target.removeEventListener("error", onError);
    };
    target.addEventListener(ok, onOk);
    target.addEventListener("error", onError);
  });
}

export function framesFor(duration: number) {
  return Math.round(Math.min(MAX_FRAMES, Math.max(MIN_FRAMES, duration * FRAMES_PER_SECOND)));
}

/** Ouvre la vidéo et vérifie qu'elle convient. */
export async function openVideo(file: File): Promise<{ video: HTMLVideoElement; info: VideoInfo; release: () => void }> {
  const url = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  video.src = url;
  const release = () => {
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(url);
  };
  try {
    await once(video, "loadeddata");
  } catch (error) {
    release();
    throw error;
  }
  const { duration, videoWidth: width, videoHeight: height } = video;
  if (!Number.isFinite(duration) || !width || !height) {
    release();
    throw new CaptureError("Impossible de lire la durée de cette vidéo.");
  }
  if (duration < MIN_DURATION) {
    release();
    throw new CaptureError(`La vidéo est trop courte (${Math.round(duration)} s). Filmez au moins ${MIN_DURATION} secondes.`);
  }
  if (duration > MAX_DURATION) {
    release();
    throw new CaptureError("La vidéo dépasse 6 minutes. Filmez le bien en plusieurs visites, ou plus rapidement.");
  }
  return { video, info: { duration, width, height, frames: framesFor(duration) }, release };
}

async function seek(video: HTMLVideoElement, time: number) {
  if (Math.abs(video.currentTime - time) < 1e-3) return;
  const done = once(video, "seeked");
  video.currentTime = time;
  await done;
}

/** Variance du laplacien de la luminance : plus elle est forte, plus l'image est nette. */
function sharpness(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const { data } = ctx.getImageData(0, 0, w, h);
  const lum = new Float32Array(w * h);
  for (let i = 0, p = 0; i < lum.length; i++, p += 4) lum[i] = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
  let sum = 0;
  let sum2 = 0;
  let n = 0;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const l = lum[i - 1] + lum[i + 1] + lum[i - w] + lum[i + w] - 4 * lum[i];
      sum += l;
      sum2 += l * l;
      n++;
    }
  }
  const mean = sum / n;
  return sum2 / n - mean * mean;
}

function toJpeg(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new CaptureError("Échec de l'encodage d'une photo."))), "image/jpeg", JPEG_QUALITY),
  );
}

/**
 * Produit les photos une par une, dans l'ordre de la vidéo. `onFrame` peut être
 * asynchrone (envoi) : la découpe attend, ce qui limite la mémoire utilisée.
 */
export async function extractFrames(
  video: HTMLVideoElement,
  info: VideoInfo,
  onFrame: (blob: Blob, index: number) => Promise<void>,
  signal?: AbortSignal,
) {
  const scale = Math.min(1, MAX_SIDE / Math.max(info.width, info.height));
  const w = Math.round(info.width * scale);
  const h = Math.round(info.height * scale);
  const frame = document.createElement("canvas");
  frame.width = w;
  frame.height = h;
  const best = document.createElement("canvas");
  best.width = w;
  best.height = h;
  const small = document.createElement("canvas");
  const s = SHARPNESS_SIDE / Math.max(w, h);
  small.width = Math.max(8, Math.round(w * s));
  small.height = Math.max(8, Math.round(h * s));
  const fctx = frame.getContext("2d")!;
  const bctx = best.getContext("2d")!;
  const sctx = small.getContext("2d", { willReadFrequently: true })!;

  // Petite marge au début et à la fin (images souvent floues ou noires).
  const start = Math.min(0.3, info.duration * 0.02);
  const span = info.duration - 2 * start;
  const slot = span / info.frames;

  for (let i = 0; i < info.frames; i++) {
    if (signal?.aborted) throw new DOMException("Annulé", "AbortError");
    let bestScore = -1;
    for (let c = 0; c < CANDIDATES; c++) {
      const t = start + slot * (i + (c + 0.5) / CANDIDATES);
      await seek(video, Math.min(t, info.duration - 0.05));
      fctx.drawImage(video, 0, 0, w, h);
      sctx.drawImage(frame, 0, 0, small.width, small.height);
      const score = sharpness(sctx, small.width, small.height);
      if (score > bestScore) {
        bestScore = score;
        bctx.drawImage(frame, 0, 0);
      }
    }
    await onFrame(await toJpeg(best), i);
  }
}
