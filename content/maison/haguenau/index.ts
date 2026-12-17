import type { Maison } from "@/lib/maison/types";
import { escalier, HSP, materiaux, mursEtage, mursRdc, niveaux, surfaces } from "./commun";
import * as eau from "./etage-eau";
import * as nuit from "./etage-nuit";
import * as entree from "./rdc-entree";
import * as jour from "./rdc-jour";

/**
 * Maison de Haguenau (« maison du milieu », lot G07), deux niveaux.
 * Une section = un fichier = un couple agent de conception / agent critique.
 */
const sections = { jour, entree, eau, nuit };

export const haguenau: Maison = {
  nom: "Maison de Haguenau (plan de permis + photos)",
  source: "Plans Haguenau milieu.pdf — PC 4 RDC et étage 1/50, coupe PC 3, façades PC 5",
  hauteurSousPlafond: HSP,
  niveaux,
  materiaux: Object.assign({}, materiaux, ...Object.values(sections).map((s) => s.materiaux)),
  murs: [...mursRdc, ...mursEtage],
  pieces: Object.values(sections).flatMap((s) => s.pieces),
  escaliers: [escalier],
  surfaces,
  sections: [
    { id: "jour", nom: "Séjour, salle à manger et cuisine", pieces: ["sejour", "cuisine"] },
    { id: "entree", nom: "Entrée, WC, escalier, buanderie, garage", pieces: ["entree", "wc", "escalier", "buanderie", "garage"] },
    { id: "eau", nom: "Salle de bain", pieces: ["sdb"] },
    { id: "nuit", nom: "Chambres et dégagement", pieces: ["chambre-1", "chambre-2", "chambre-3", "degagement", "tremie"] },
  ],
  depart: { position: [3.6, 2.6], cap: 135, niveau: "rdc" },
  soleil: { azimut: 320, elevation: 40, intensite: 3.5 },
  // Points de vue calés à quelques centimètres près seulement : la projection
  // des photos donne des images doublées. Maquette seule par défaut (?photos=1 pour essayer).
  projectionPhotos: false,
  ciel: "#dfe8ef",
  exterieur: { materiau: "pelouse", altitude: -0.17 },
};
