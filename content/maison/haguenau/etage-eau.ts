import type { Materiau, Piece } from "@/lib/maison/types";
import { boite, meuble, ph, vantail } from "./commun";

/**
 * Section « salle de bain » de l'étage (10,05 m², 7,61 m² habitables) :
 * baignoire sous la fenêtre de toit, WC suspendu derrière un muret carrelé,
 * douche à l'italienne, double vasque. Carrelage imitation bois foncé.
 */

export const materiaux: Record<string, Materiau> = {
  "sdb-miroir": { couleur: "#cfd8dc", rugosite: 0.25, metal: 0 },
  "sdb-boite-verte": { couleur: "#7d9a6a", rugosite: 0.7 },
};

const N = "etage";

/** Meuble vasque suspendu en noyer, plan blanc à 0,88 m, armoire miroir au-dessus. */
function vasque(id: string, x: number) {
  return meuble(id, "Meuble vasque", [x, 2.5], [
    boite([0.78, 0.42, 0.46], "noyer", [0, 0.62, 0]),
    boite([0.8, 0.06, 0.5], "blanc-ceramique", [0, 0.85, -0.01]),
    boite([0.5, 0.012, 0.3], "blanc", [0, 0.884, -0.03]),
    { forme: "cylindre", rayon: 0.012, hauteur: 0.18, materiau: "chrome", decalage: [0, 0.97, 0.14] },
    boite([0.84, 0.88, 0.14], "sdb-miroir", [0, 1.74, 0.17]),
  ]);
}

/** Barres du sèche-serviettes (4 groupes, 11 barres de 0,62 à 2,0 m). */
const barres = [0.62, 0.7, 0.78, 1.0, 1.08, 1.16, 1.38, 1.46, 1.76, 1.84, 1.92];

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
    // Baignoire 160 × 70 habillée de carrelage bois (x 5,0 → 6,9), tablette carrelée au bout est.
    meuble("baignoire", "Baignoire", [5.82, 0.72], [
      boite([1.9, 0.56, 0.76], "bois-fonce", [0.13, 0.28, 0]),
      boite([1.6, 0.03, 0.72], "blanc-ceramique", [0, 0.575, 0]),
      boite([1.42, 0.012, 0.52], "blanc", [0, 0.592, 0]),
      boite([1.9, 0.78, 0.012], "bois-fonce", [0.13, 0.95, -0.375]),
      boite([0.04, 0.14, 0.04], "chrome", [0.0, 0.85, -0.34]),
      boite([0.42, 0.02, 0.18], "bambou", [-0.2, 0.6, 0]),
    ]),
    // Muret carrelé au bout de la baignoire, haut chanfreiné (z 0,34 → 1,12).
    meuble("muret-bain", "Muret carrelé", [7.0, 0.73], [
      boite([0.12, 1.62, 0.78], "bois-fonce", [0, 0.81, 0]),
      boite([0.12, 0.13, 0.65], "bois-fonce", [0, 1.685, -0.065]),
      { ...boite([0.12, 0.184, 0.184], "bois-fonce", [0, 1.62, 0.26]), rotation: [45, 0, 0] },
    ]),
    // WC suspendu devant un coffrage blanc côté nord (x 7,06 → 8,66), tourné vers le sud.
    meuble("wc-etage", "WC suspendu", [8.05, 0.55], [
      boite([1.6, 1.62, 0.26], "blanc", [-0.19, 0.81, -0.08]),
      boite([0.22, 0.15, 0.01], "blanc-ceramique", [0, 1.0, 0.055]),
      { forme: "sphere", rayon: 0.2, materiau: "blanc-ceramique", decalage: [0, 0.38, 0.3], etirement: [0.9, 0.45, 1.3] },
      { forme: "cylindre", rayon: 0.05, hauteur: 0.1, materiau: "blanc", decalage: [-0.3, 0.75, 0.1], rotation: [0, 0, 90] },
    ]),
    // Sèche-serviettes blanc sur le pignon, à droite du WC (0,55 → 2,05 m).
    meuble("seche-serviettes", "Sèche-serviettes", [8.62, 1.28], [
      ...barres.map((h) => boite([0.04, 0.06, 0.5], "laque-blanc", [0, h, 0])),
      boite([0.03, 1.45, 0.03], "laque-blanc", [-0.005, 1.3, -0.24]),
      boite([0.08, 0.12, 0.34], "laque-blanc", [-0.02, 0.52, 0.04]),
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
    vasque("vasque-1", 6.42),
    vasque("vasque-2", 7.32),
    // Chaise porte-serviettes en bambou (dossier-échelle au nord, assise vers le sud), panier dessus.
    meuble("echelle-bambou", "Chaise porte-serviettes", [4.79, 0.8], [
      boite([0.03, 1.4, 0.03], "bambou", [-0.17, 0.7, -0.22]),
      boite([0.03, 1.4, 0.03], "bambou", [0.17, 0.7, -0.22]),
      ...[0.85, 1.08, 1.32].map((h) => boite([0.34, 0.025, 0.02], "bambou", [0, h, -0.22])),
      boite([0.03, 0.45, 0.03], "bambou", [-0.17, 0.225, 0.22]),
      boite([0.03, 0.45, 0.03], "bambou", [0.17, 0.225, 0.22]),
      boite([0.37, 0.025, 0.47], "bambou", [0, 0.45, 0]),
      boite([0.34, 0.015, 0.44], "bambou", [0, 0.1, 0]),
      boite([0.32, 0.22, 0.26], "bambou", [0, 0.575, 0.02]),
      boite([0.3, 0.16, 0.3], "sdb-boite-verte", [0, 0.19, 0.02]),
    ]),
    // Deux tapis en bambou devant les vasques.
    meuble("tapis-bain", "Tapis en bambou", [6.42, 2.0], [boite([0.75, 0.01, 0.5], "bambou", [0, 0.005, 0])], { bloquant: false }),
    meuble("tapis-bain-2", "Tapis en bambou", [7.32, 1.95], [boite([0.75, 0.01, 0.5], "bambou", [0, 0.005, 0])], { bloquant: false }),
    vantail("vantail-sdb", 4.67, 2.37, 90),
  ],
  lumieres: [{ type: "plafonnier", position: [6.6, 2.4, 1.9], intensite: 0.45, portee: 5 }],
  vues: [
    { id: "sdb-baignoire", photo: ph("sdb-baignoire"), position: [5.8, 4.3, 2.65], cible: [5.75, 3.55, 0.5], fov: 58 },
    { id: "sdb-baignoire-2", photo: ph("sdb-baignoire-2"), position: [4.95, 4.15, 2.6], cible: [6.6, 3.45, 0.6], fov: 70 },
    { id: "sdb-baignoire-wc", photo: ph("sdb-baignoire-wc"), position: [5.6, 4.35, 1.95], cible: [8.66, 3.3, 0.9], fov: 64 },
    { id: "sdb-vasques", photo: ph("sdb-vasques"), position: [8.3, 4.35, 0.75], cible: [6.9, 3.55, 2.74], fov: 60 },
    { id: "sdb-douche-vasques", photo: ph("sdb-douche-vasques"), position: [5.1, 4.35, 1.25], cible: [8.3, 3.4, 2.3], fov: 60 },
  ],
};

export const pieces: Piece[] = [sdb];
