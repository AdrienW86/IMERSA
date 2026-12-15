"use client";

import dynamic from "next/dynamic";
import type { PublicTour } from "@/lib/tours";

const WalkViewer = dynamic(() => import("@/components/visits/WalkViewer"), { ssr: false });

/** Marche libre plein écran dans une visite créée par une agence. */
export function TourPlayer({ tour }: { tour: PublicTour }) {
  return (
    <WalkViewer
      name={tour.title}
      className="relative h-full w-full select-none overflow-hidden bg-ink"
      scan={{
        url: tour.scan_url,
        fileName: "scene.spz",
        start: tour.view.start,
        yaw: tour.view.yaw,
        bounds: tour.view.bounds,
        // Le programme de calcul livre le scan déjà redressé (Y vers le haut, sol à 0).
        flip: false,
      }}
    />
  );
}
