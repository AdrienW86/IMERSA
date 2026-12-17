"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { maisons } from "@/content/maison";
import { MoteurMaison } from "@/lib/maison/engine";
import type { Maison, PointDeVue } from "@/lib/maison/types";

declare global {
  interface Window {
    /** Utilisé par scripts/maison-capture.mjs. */
    __maison?: { pret: boolean; rendre: () => void; etat: () => { x: number; z: number; y: number; cap: number }; placer: (x: number, z: number, cap: number, y?: number) => void; vues: Array<PointDeVue & { piece: string }> };
  }
}

function trouverVue(maison: Maison, id: string | null): PointDeVue | undefined {
  if (!id) return undefined;
  for (const p of maison.pieces) for (const v of p.vues ?? []) if (v.id === id) return v;
  return undefined;
}

/**
 * Visite libre d'une maison de content/maison/.
 * - ?m=<id> choisit le modèle (sans ce paramètre : liste des modèles) ;
 * - &vue=<id> fige la caméra sur le point de vue d'une photo ;
 * - &capture coupe la boucle de rendu (captures automatisées).
 */
export default function MaisonViewer() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const moteur = useRef<MoteurMaison | null>(null);
  const [verrou, setVerrou] = useState(false);
  const [pret, setPret] = useState(false);
  const [vue, setVue] = useState<PointDeVue | undefined>();
  // Composant chargé sans rendu serveur : window est disponible dès le départ.
  const [maison] = useState<Maison | null>(() => {
    const id = new URLSearchParams(window.location.search).get("m");
    return id && maisons[id] ? maisons[id] : null;
  });

  useEffect(() => {
    if (!canvas.current || !maison) return;
    const params = new URLSearchParams(window.location.search);
    const v = trouverVue(maison, params.get("vue"));
    const capture = params.has("capture");
    setVue(v);
    const m = new MoteurMaison(canvas.current, maison, {
      vue: v,
      capture,
      onVerrou: setVerrou,
      onPret: () => {
        setPret(true);
        if (window.__maison) window.__maison.pret = true;
        if (capture) m.rendre();
      },
    });
    moteur.current = m;
    window.__maison = {
      pret: false,
      rendre: () => m.rendre(),
      etat: () => m.etat(),
      placer: (x, z, cap, y) => m.placer(x, z, cap, y),
      vues: maison.pieces.flatMap((p) => (p.vues ?? []).map((vv) => ({ ...vv, piece: p.id }))),
    };
    return () => {
      m.detruire();
      moteur.current = null;
      delete window.__maison;
    };
  }, [maison]);

  const avance = (v: number) => () => moteur.current?.setAvance(v);

  if (maison === null) {
    return (
      <div className="fixed inset-0 overflow-auto bg-ink px-6 py-16 text-bone">
        <h1 className="text-2xl font-medium">Maisons 3D</h1>
        <ul className="mt-6 space-y-3">
          {Object.entries(maisons).map(([id, m]) => (
            <li key={id}>
              <a className="underline underline-offset-4" href={`/maison?m=${id}`}>
                {m.nom}
              </a>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-ink text-bone">
      <canvas ref={canvas} className="block h-full w-full touch-none" />
      {!vue && (
        <>
          <div className="pointer-events-none absolute left-4 top-4 max-w-xs rounded-lg bg-black/45 px-4 py-3 text-sm backdrop-blur">
            <p className="font-medium">{maison.nom}</p>
            {!pret && <p className="mt-1 opacity-70">Chargement…</p>}
            {!verrou && (
              <p className="mt-1 opacity-80">
                Cliquez pour regarder à la souris. Z Q S D ou flèches pour marcher, Maj pour accélérer,
                Échap pour libérer la souris. Sur mobile : glissez pour regarder, maintenez « Avancer ».
              </p>
            )}
          </div>
          <Link
            href="/"
            className="absolute right-4 top-4 rounded-full bg-black/45 px-4 py-2 text-sm backdrop-blur"
          >
            Quitter
          </Link>
          <div className="absolute bottom-6 left-1/2 flex -translate-x-1/2 gap-3 md:hidden">
            {[
              ["Reculer", -1],
              ["Avancer", 1],
            ].map(([label, v]) => (
              <button
                key={label}
                type="button"
                className="select-none rounded-full bg-black/55 px-6 py-3 text-sm"
                onPointerDown={avance(v as number)}
                onPointerUp={avance(0)}
                onPointerLeave={avance(0)}
                onPointerCancel={avance(0)}
              >
                {label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
