"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import type { Visit } from "@/content/visits";
import { VisitViewer } from "./VisitViewer";

const WalkViewer = dynamic(() => import("./WalkViewer"), { ssr: false });

/** Une visite : marche libre dans le scan 3D quand il existe, sinon (ou au choix) visite 360°. */
export function VisitBlock({ visit }: { visit: Visit }) {
  const [mode, setMode] = useState<"walk" | "pano">(visit.scan ? "walk" : "pano");

  return (
    <div>
      {visit.scan && (
        <div role="tablist" className="mb-4 flex gap-2">
          {(
            [
              ["walk", "Visite libre"],
              ["pano", "Points de vue 360°"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={mode === id}
              onClick={() => setMode(id)}
              className={`rounded-full border px-4 py-2 text-[0.65rem] uppercase tracking-[0.25em] transition ${
                mode === id ? "border-bone/70 bg-bone text-ink" : "border-bone/25 text-bone/80 hover:bg-bone/10"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      {mode === "walk" && visit.scan ? (
        <WalkViewer scan={visit.scan} name={visit.name} />
      ) : (
        <VisitViewer visit={visit} />
      )}
    </div>
  );
}
