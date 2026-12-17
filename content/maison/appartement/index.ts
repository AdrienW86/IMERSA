import type { Maison } from "@/lib/maison/types";
import { materiaux, murs } from "./commun";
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
  pieces: Object.values(sections).flatMap((s) => s.pieces),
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
