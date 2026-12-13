"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import type { VisitScan } from "@/content/visits";

const WalkViewer = dynamic(() => import("./WalkViewer"), { ssr: false });

const ACCEPT = ".spz,.ply,.splat,.ksplat,.sog";

/**
 * Essai d'un scan 3D directement dans le navigateur : le fichier reste sur
 * l'appareil (aucun envoi), et l'on s'y promène aussitôt.
 */
export function ScanTester() {
  const [file, setFile] = useState<{ url: string; name: string } | null>(null);
  const [flip, setFlip] = useState(true);
  const [over, setOver] = useState(false);

  useEffect(() => () => {
    if (file) URL.revokeObjectURL(file.url);
  }, [file]);

  const pick = (f: File | undefined) => {
    if (!f) return;
    setFile({ url: URL.createObjectURL(f), name: f.name });
  };

  const scan: VisitScan | null = file ? { url: file.url, fileName: file.name, start: [0, 0, 0], flip } : null;

  return (
    <div>
      {scan ? (
        <>
          <WalkViewer key={`${file?.url}-${flip}`} scan={scan} name={file!.name} />
          <div className="mt-4 flex flex-wrap items-center gap-3 text-xs uppercase tracking-[0.25em] text-bone/60">
            <button
              type="button"
              onClick={() => setFlip((v) => !v)}
              className="rounded-full border border-bone/25 px-4 py-2 transition hover:bg-bone/10"
            >
              Retourner le scan
            </button>
            <button
              type="button"
              onClick={() => setFile(null)}
              className="rounded-full border border-bone/25 px-4 py-2 transition hover:bg-bone/10"
            >
              Choisir un autre fichier
            </button>
            <span className="normal-case tracking-normal text-bone/45">
              R / F pour monter ou descendre le point de vue.
            </span>
          </div>
        </>
      ) : (
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            pick(e.dataTransfer.files[0]);
          }}
          className={`flex h-56 cursor-pointer flex-col items-center justify-center gap-3 rounded-[6px] border border-dashed text-center transition ${
            over ? "border-bone/70 bg-bone/5" : "border-bone/25 hover:border-bone/50"
          }`}
        >
          <span className="display text-2xl">Déposez votre scan ici</span>
          <span className="text-xs uppercase tracking-[0.25em] text-bone/50">
            .spz, .ply, .splat, .ksplat ou .sog — le fichier reste sur votre appareil
          </span>
          <input type="file" accept={ACCEPT} className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
        </label>
      )}
    </div>
  );
}
