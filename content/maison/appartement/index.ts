import type { Maison } from "@/lib/maison/types";
import { materiaux, murs, translater } from "./commun";
import * as circulations from "./circulations";
import * as eau from "./eau";
import * as jour from "./jour";
import * as nuit from "./nuit";

/**
 * Appartement T3 en étage. Une section = un fichier = un couple
 * agent de conception / agent critique (voir docs/MAISON-3D.md).
 */
const sections = { jour, circulations, nuit, eau };

export const appartement: Maison = {
  nom: "Appartement T3 (cotes estimées d’après photos)",
  source: "photos uniquement, aucun plan coté ; cotes estimées",
  hauteurSousPlafond: 2.5,
  materiaux: Object.assign(
    {},
    materiaux,
    ...Object.values(sections).map((s) => s.materiaux),
  ),
  murs,
  pieces: [
    ...jour.pieces,
    // Recalée sur l'ancien plan : le hall a été décalé d'un bloc au sud du séjour.
    ...translater(circulations.pieces, -0.43, 2.95),
    ...nuit.pieces,
    // Provisoire en attendant le tour 2 de la section eau.
    ...translater(eau.pieces.filter((p) => p.id === "salle-eau"), -2.18, 2.65),
    ...translater(eau.pieces.filter((p) => p.id === "wc"), -0.13, 6.15),
  ],
  sections: [
    { id: "jour", nom: "Séjour et cuisine", pieces: ["sejour"] },
    {
      id: "circulations",
      nom: "Entrée, dégagement et cellier",
      pieces: ["entree", "cellier"],
    },
    { id: "nuit", nom: "Chambres", pieces: ["chambre-brune", "chambre-bleue"] },
    { id: "eau", nom: "Salle d’eau et WC", pieces: ["salle-eau", "wc"] },
  ],
  depart: { position: [3.0, 4.2], cap: 0 },
  soleil: { azimut: 330, elevation: 48, intensite: 4 },
};
