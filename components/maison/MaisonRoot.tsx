"use client";

import dynamic from "next/dynamic";

// Three.js n'est jamais rendu côté serveur.
const MaisonViewer = dynamic(() => import("./MaisonViewer"), { ssr: false });

export function MaisonRoot() {
  return <MaisonViewer />;
}
