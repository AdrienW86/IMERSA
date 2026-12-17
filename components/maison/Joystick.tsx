"use client";

import { useRef } from "react";

const RAYON = 52;

/**
 * Joystick tactile : on pose le pouce, on glisse dans la direction voulue.
 * Renvoie avance (+ vers le haut) et pas latéral (+ à droite), entre -1 et 1.
 */
export function Joystick({ onChange }: { onChange: (av: number, lat: number) => void }) {
  const zone = useRef<HTMLDivElement>(null);
  const bouton = useRef<HTMLDivElement>(null);
  const actif = useRef<number | null>(null);

  const placer = (dx: number, dy: number) => {
    const d = Math.hypot(dx, dy);
    const k = d > RAYON ? RAYON / d : 1;
    const x = dx * k;
    const y = dy * k;
    if (bouton.current) bouton.current.style.transform = `translate(${x}px, ${y}px)`;
    // Petite zone morte, puis réponse progressive (plus précise à faible vitesse).
    const n = Math.min(d / RAYON, 1);
    const g = n < 0.12 ? 0 : ((n - 0.12) / 0.88) ** 1.4;
    onChange(d ? (-y / (d * k)) * g : 0, d ? (x / (d * k)) * g : 0);
  };

  const centre = () => {
    const r = zone.current!.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  };

  return (
    <div
      ref={zone}
      aria-label="Se déplacer"
      className="absolute bottom-8 left-8 hidden h-36 w-36 touch-none select-none items-center justify-center rounded-full border border-white/25 bg-black/30 backdrop-blur [@media(pointer:coarse)]:flex"
      onPointerDown={(e) => {
        actif.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        const c = centre();
        placer(e.clientX - c.x, e.clientY - c.y);
      }}
      onPointerMove={(e) => {
        if (actif.current !== e.pointerId) return;
        const c = centre();
        placer(e.clientX - c.x, e.clientY - c.y);
      }}
      onPointerUp={() => {
        actif.current = null;
        placer(0, 0);
      }}
      onPointerCancel={() => {
        actif.current = null;
        placer(0, 0);
      }}
    >
      <div ref={bouton} className="h-14 w-14 rounded-full bg-white/70 shadow-lg" />
    </div>
  );
}
