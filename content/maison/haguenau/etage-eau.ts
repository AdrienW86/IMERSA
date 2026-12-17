import type { Materiau, Piece } from "@/lib/maison/types";
import { boite, meuble, ph, vantail } from "./commun";

/**
 * Section « salle de bain » de l'étage (10,05 m², 7,61 m² habitables) :
 * baignoire sous la fenêtre de toit, WC suspendu derrière un muret carrelé,
 * douche à l'italienne, double vasque. Carrelage imitation bois foncé.
 */

export const materiaux: Record<string, Materiau> = {};

const N = "etage";

/** Meuble vasque suspendu en noyer, plan blanc, miroir armoire au-dessus. */
function vasque(id: string, x: number) {
  return meuble(id, "Meuble vasque", [x, 2.5], [
    boite([0.7, 0.42, 0.46], "noyer", [0, 0.76, 0]),
    boite([0.72, 0.05, 0.48], "blanc-ceramique", [0, 1.0, 0]),
    boite([0.42, 0.012, 0.3], "blanc", [0, 1.026, -0.02]),
    { forme: "cylindre", rayon: 0.012, hauteur: 0.18, materiau: "chrome", decalage: [0, 1.11, 0.15] },
    boite([0.66, 0.55, 0.12], "miroir", [0, 1.62, 0.17]),
  ]);
}

const sdb: Piece = {
  id: "sdb",
  nom: "Salle de bain",
  niveau: N,
  contour: [
    [4.6, 0.34],
    [8.66, 0.34],
    [8.66, 2.74],
    [4.6, 2.74],
  ],
  sol: "bois-fonce",
  plafond: "plafond",
  meubles: [
    // Baignoire 170 × 75 habillée de carrelage bois, sous la fenêtre de toit.
    meuble("baignoire", "Baignoire", [5.8, 0.72], [
      boite([1.7, 0.56, 0.76], "bois-fonce", [0, 0.28, 0]),
      boite([1.56, 0.02, 0.62], "blanc-ceramique", [0, 0.565, 0]),
      boite([1.7, 0.78, 0.012], "bois-fonce", [0, 0.95, -0.375]),
      boite([0.04, 0.14, 0.04], "chrome", [0.15, 0.85, -0.34]),
      boite([0.42, 0.02, 0.18], "bambou", [-0.2, 0.585, 0]),
    ]),
    // Muret carrelé entre la baignoire et le WC.
    meuble("muret-bain", "Muret carrelé", [6.71, 0.85], [boite([0.12, 1.75, 1.0], "bois-fonce", [0, 0.875, 0])]),
    // WC suspendu sur bâti, plaque de commande blanche.
    meuble("wc-etage", "WC suspendu", [7.25, 0.5], [
      boite([0.55, 1.05, 0.22], "blanc", [0, 0.525, -0.05]),
      boite([0.22, 0.15, 0.01], "blanc-ceramique", [0, 0.9, 0.065]),
      { forme: "sphere", rayon: 0.2, materiau: "blanc-ceramique", decalage: [0, 0.38, 0.28], etirement: [0.9, 0.45, 1.3] },
    ]),
    // Sèche-serviettes blanc sur le pignon.
    meuble("seche-serviettes", "Sèche-serviettes", [8.62, 1.3], [
      ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => boite([0.04, 0.07, 0.5], "laque-blanc", [0, 0.5 + i * 0.13, 0])),
      boite([0.08, 0.16, 0.3], "laque-blanc", [-0.02, 0.32, 0]),
    ]),
    // Douche à l'italienne 90 × 90 : receveur extra-plat, paroi fixe, faïence bois.
    meuble("douche", "Douche", [8.21, 2.29], [
      boite([0.9, 0.03, 0.9], "blanc-ceramique", [0, 0.015, 0]),
      boite([0.01, 2.0, 0.9], "verre", [-0.45, 1.03, 0]),
      boite([0.012, 2.2, 0.9], "bois-fonce", [0.444, 1.1, 0]),
      boite([0.9, 2.2, 0.012], "bois-fonce", [0, 1.1, 0.444]),
      { forme: "cylindre", rayon: 0.012, hauteur: 1.1, materiau: "chrome", decalage: [0.42, 1.35, 0.1] },
      { forme: "cylindre", rayon: 0.05, hauteur: 0.02, materiau: "chrome", decalage: [0.38, 1.9, 0.1] },
    ], { bloquant: false }),
    vasque("vasque-1", 6.12),
    vasque("vasque-2", 6.86),
    // Échelle porte-serviettes en bambou et tabouret.
    meuble("echelle-bambou", "Échelle en bambou", [4.85, 1.0], [
      boite([0.03, 1.6, 0.03], "bambou", [0, 0.8, -0.2]),
      boite([0.03, 1.6, 0.03], "bambou", [0, 0.8, 0.2]),
      ...[0, 1, 2, 3].map((i) => boite([0.02, 0.02, 0.4], "bambou", [0, 0.4 + i * 0.35, 0])),
      boite([0.32, 0.45, 0.32], "bambou", [0.14, 0.225, 0]),
    ]),
    // Tapis de bain en bambou.
    meuble("tapis-bain", "Tapis en bambou", [6.5, 2.0], [boite([0.5, 0.01, 0.8], "bambou", [0, 0.005, 0])], { bloquant: false }),
    vantail("vantail-sdb", 4.67, 2.37, 90),
  ],
  lumieres: [{ type: "plafonnier", position: [6.6, 2.4, 1.9], intensite: 0.45, portee: 5 }],
  vues: [
    { id: "sdb-baignoire", photo: ph("sdb-baignoire"), position: [5.8, 4.25, 2.55], cible: [5.8, 3.5, 0.3], fov: 62 },
    { id: "sdb-baignoire-2", photo: ph("sdb-baignoire-2"), position: [5.0, 4.3, 2.5], cible: [6.4, 3.4, 0.4], fov: 62 },
    { id: "sdb-baignoire-wc", photo: ph("sdb-baignoire-wc"), position: [6.0, 4.2, 2.3], cible: [7.6, 3.6, 0.6], fov: 64 },
    { id: "sdb-vasques", photo: ph("sdb-vasques"), position: [8.2, 4.3, 1.0], cible: [6.4, 3.9, 2.74], fov: 62 },
    { id: "sdb-douche-vasques", photo: ph("sdb-douche-vasques"), position: [5.6, 4.4, 0.9], cible: [7.6, 3.6, 2.74], fov: 68 },
  ],
};

export const pieces: Piece[] = [sdb];
