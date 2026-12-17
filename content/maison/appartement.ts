import type { Maison, Meuble, Mur } from "@/lib/maison/types";

/**
 * Appartement T3 en étage (photos fournies le 17/12/2026).
 *
 * AUCUN PLAN COTÉ : toutes les cotes sont ESTIMÉES d'après les photos
 * (carreaux de sol d'environ 33 cm, portes standard de 83 cm, radiateurs,
 * menuiseries). L'agencement entre les pièces est une hypothèse déduite de
 * l'enchaînement des vues ; il sera corrigé dès qu'un croquis ou des mesures
 * seront fournis.
 *
 * Repère : nord = mur des fenêtres du séjour (z = 0), x vers l'est.
 */

const EXT = 0.25; // murs de façade
const INT = 0.08; // cloisons
const H = 2.5;

const ph = (n: string) => `/maison/appartement/photos/${n}.jpg`;

/** Cloison simple entre deux points, toutes ouvertures « estimées ». */
function mur(a: [number, number], b: [number, number], ep: number, faces: [string, string], ouvertures: Mur["ouvertures"] = []): Mur {
  return {
    a,
    b,
    epaisseur: ep,
    faceGauche: faces[0],
    faceDroite: faces[1],
    ouvertures: ouvertures.map((o) => ({ ...o, estime: true })),
    estime: true,
  };
}

const porte = (depuisA: number, largeur = 0.83) => ({ type: "porte" as const, depuisA, largeur, hauteur: 2.04 });

/** Vantail de porte, ouvert à 90° le long du mur (non bloquant). */
function vantail(id: string, x: number, z: number, rot: number, materiau: string): Meuble {
  return {
    id,
    nom: "Porte",
    position: [x, z],
    rotation: rot,
    bloquant: false,
    estime: true,
    parties: [{ forme: "boite", taille: [0.8, 2.02, 0.04], materiau, decalage: [0, 1.01, 0] }],
  };
}

function radiateur(id: string, x: number, z: number, largeur: number, rot = 0): Meuble {
  return {
    id,
    nom: "Radiateur",
    position: [x, z],
    rotation: rot,
    estime: true,
    parties: [{ forme: "boite", taille: [largeur, 0.5, 0.09], materiau: "laque-blanc", decalage: [0, 0.42, 0] }],
  };
}

export const appartement: Maison = {
  nom: "Appartement T3 (cotes estimées d’après photos)",
  source: "photos uniquement, aucun plan coté ; cotes estimées",
  hauteurSousPlafond: H,
  materiaux: {
    carrelage: { couleur: "#ffffff", rugosite: 0.35, texture: { url: "/maison/appartement/textures/carrelage.jpg", tailleM: [0.66, 0.66] } },
    parquet: { couleur: "#ffffff", rugosite: 0.55, texture: { url: "/maison/appartement/textures/parquet.jpg", tailleM: [0.76, 1.52] } },
    blanc: { couleur: "#ebe8e2", rugosite: 0.92 },
    gris: { couleur: "#6e6c68", rugosite: 0.9 },
    plafond: { couleur: "#f1f0ec", rugosite: 0.95 },
    bleu: { couleur: "#1f7aa6", rugosite: 0.85 },
    brun: { couleur: "#4b2c1b", rugosite: 0.85 },
    rose: { couleur: "#d4b7a3", rugosite: 0.9 },
    faience: { couleur: "#eef0f0", rugosite: 0.25 },
    exterieur: { couleur: "#c9c4ba", rugosite: 0.95 },
    granit: { couleur: "#aaa7a1", rugosite: 0.7 },
    "bois-clair": { couleur: "#c08e58", rugosite: 0.5 },
    "noir-brillant": { couleur: "#0f0f10", rugosite: 0.12, metal: 0.1 },
    "laque-blanc": { couleur: "#f3f3f1", rugosite: 0.3 },
    inox: { couleur: "#b9bcbf", rugosite: 0.3, metal: 1 },
    "verre-noir": { couleur: "#141618", rugosite: 0.08 },
    "porte-noire": { couleur: "#171717", rugosite: 0.4 },
    "porte-bleue": { couleur: "#3f5a7a", rugosite: 0.45 },
    "porte-grise": { couleur: "#3a3e44", rugosite: 0.45 },
    placard: { couleur: "#efebe2", rugosite: 0.5 },
  },
  murs: [
    // --- Façade nord : séjour (fenêtre 4 vantaux) puis chambre brune.
    mur([0, 0], [6, 0], EXT, ["exterieur", "gris"], [
      { type: "fenetre", depuisA: 2.4, largeur: 2.8, hauteur: 1.3, allege: 0.95, vantaux: 4 },
    ]),
    mur([6, 0], [9.4, 0], EXT, ["exterieur", "brun"], [
      { type: "fenetre", depuisA: 1.1, largeur: 1.2, hauteur: 1.3, allege: 0.95 },
    ]),
    // --- Façade est : chambre brune puis chambre bleue.
    mur([9.4, 0], [9.4, 3.8], EXT, ["exterieur", "rose"]),
    mur([9.4, 3.8], [9.4, 7.4], EXT, ["exterieur", "bleu"], [
      { type: "fenetre", depuisA: 1.2, largeur: 1.2, hauteur: 1.3, allege: 0.95 },
    ]),
    // --- Fond sud et ouest (mitoyens / palier).
    mur([9.4, 7.4], [3.6, 7.4], EXT, ["exterieur", "blanc"]),
    mur([3.6, 7.4], [3.6, 6.6], EXT, ["exterieur", "blanc"]),
    mur([3.6, 6.6], [0, 6.6], EXT, ["exterieur", "gris"], [porte(1.0, 0.9)]),
    mur([0, 6.6], [0, 0], EXT, ["exterieur", "blanc"]),

    // --- Cloisons intérieures.
    // Séjour / chambre brune (porte noire au milieu du mur blanc).
    mur([6, 0], [6, 4.8], INT, ["rose", "blanc"], [porte(2.5)]),
    // Séjour / entrée et dégagement : mur gris percé d'un large passage.
    mur([0, 4.8], [6, 4.8], INT, ["gris", "blanc"], [
      { type: "passage", depuisA: 2.0, largeur: 1.25, hauteur: 2.1 },
    ]),
    // Chambre brune / chambre bleue.
    mur([6, 3.8], [9.4, 3.8], INT, ["rose", "bleu"]),
    // Dégagement / chambre bleue (porte au bout du couloir).
    mur([6, 4.8], [6, 7.4], INT, ["bleu", "blanc"], [porte(0.1)]),
    // Cellier (angle sud-ouest), porte depuis l'entrée.
    mur([1.6, 4.8], [1.6, 6.6], INT, ["gris", "rose"], [porte(0.5, 0.73)]),
    // Dégagement / salle d'eau et WC.
    mur([3.6, 5.8], [6, 5.8], INT, ["blanc", "faience"], [porte(0.3, 0.73), porte(1.45, 0.63)]),
    // Salle d'eau / WC.
    mur([4.9, 5.8], [4.9, 7.4], INT, ["blanc", "faience"]),
  ],
  pieces: [
    {
      id: "sejour",
      nom: "Séjour et cuisine ouverte",
      contour: [[0, 0], [6, 0], [6, 4.8], [0, 4.8]],
      sol: "carrelage",
      plafond: "plafond",
      meubles: [
        // Cuisine le long du mur ouest : éléments bas noirs, évier, four colonne.
        {
          id: "cuisine-bas",
          nom: "Meubles bas noirs + plan de travail",
          position: [0.3, 2.95],
          rotation: 90,
          estime: true,
          parties: [
            { forme: "boite", taille: [2.0, 0.78, 0.58], materiau: "noir-brillant", decalage: [0, 0.47, 0] },
            { forme: "boite", taille: [2.0, 0.04, 0.6], materiau: "verre-noir", decalage: [0, 0.88, 0] },
            { forme: "boite", taille: [0.8, 0.03, 0.45], materiau: "inox", decalage: [-0.45, 0.905, 0] },
          ],
        },
        {
          id: "four-colonne",
          nom: "Colonne four blanche",
          position: [0.3, 1.6],
          rotation: 90,
          estime: true,
          parties: [
            { forme: "boite", taille: [0.62, 1.95, 0.6], materiau: "laque-blanc", decalage: [0, 0.975, 0] },
            { forme: "boite", taille: [0.56, 0.58, 0.02], materiau: "verre-noir", decalage: [0, 1.25, 0.305] },
          ],
        },
        {
          id: "hotte",
          nom: "Hotte",
          position: [0.25, 2.95],
          rotation: 90,
          bloquant: false,
          estime: true,
          parties: [{ forme: "boite", taille: [0.6, 0.12, 0.45], materiau: "noir-brillant", decalage: [0, 1.85, 0] }],
        },
        {
          id: "refrigerateur",
          nom: "Réfrigérateur",
          position: [0.35, 4.4],
          rotation: 90,
          estime: true,
          parties: [{ forme: "boite", taille: [0.6, 1.8, 0.62], materiau: "laque-blanc", decalage: [0, 0.9, 0] }],
        },
        // Bar en granit gris clair, plateau bois, parallèle à la cuisine.
        {
          id: "bar",
          nom: "Bar",
          position: [1.65, 2.9],
          rotation: 90,
          estime: true,
          parties: [
            { forme: "boite", taille: [2.0, 1.06, 0.3], materiau: "granit", decalage: [0, 0.53, 0] },
            { forme: "boite", taille: [2.05, 0.04, 0.45], materiau: "bois-clair", decalage: [0, 1.08, -0.05] },
          ],
        },
        radiateur("radiateur-1", 3.1, 0.18, 0.75),
        radiateur("radiateur-2", 4.6, 0.18, 0.75),
        vantail("porte-chambre-brune", 6.44, 2.52, 0, "porte-noire"),
      ],
      lumieres: [
        { type: "spot", position: [1.0, 2.45, 2.6], intensite: 0.6, couleur: "#fff0dc" },
        { type: "spot", position: [3.4, 2.45, 2.2], intensite: 0.6, couleur: "#fff0dc" },
      ],
      vues: [
        { id: "sejour-fenetres", photo: ph("sejour-fenetres"), position: [3.4, 1.45, 4.5], cible: [3.6, 1.15, 0], fov: 50 },
        { id: "sejour-cuisine", photo: ph("sejour-cuisine"), position: [5.4, 1.45, 1.0], cible: [0, 1.0, 3.2], fov: 50 },
        { id: "sejour-porte-chambre", photo: ph("sejour-porte-chambre"), position: [2.2, 1.45, 0.6], cible: [6, 1.1, 3.6], fov: 50 },
        { id: "sejour-vers-entree", photo: ph("sejour-vers-entree"), position: [4.6, 1.45, 0.6], cible: [2.6, 1.1, 4.8], fov: 50 },
      ],
    },
    {
      id: "entree",
      nom: "Entrée et dégagement",
      contour: [[1.6, 4.8], [6, 4.8], [6, 5.8], [3.6, 5.8], [3.6, 6.6], [1.6, 6.6]],
      sol: "carrelage",
      plafond: "plafond",
      meubles: [
        {
          id: "placard-entree",
          nom: "Placard coulissant",
          position: [3.1, 6.53],
          bloquant: false,
          estime: true,
          parties: [{ forme: "boite", taille: [0.9, 2.4, 0.03], materiau: "placard", decalage: [0, 1.2, 0] }],
        },
        {
          id: "placard-degagement",
          nom: "Placard coulissant",
          position: [4.6, 4.87],
          bloquant: false,
          estime: true,
          parties: [{ forme: "boite", taille: [1.6, 2.4, 0.03], materiau: "placard", decalage: [0, 1.2, 0] }],
        },
        { ...vantail("porte-palier", 2.15, 6.6, 0, "porte-noire"), bloquant: true },
      ],
      lumieres: [{ type: "plafonnier", position: [3.8, 2.4, 5.3], intensite: 0.4 }],
      vues: [
        { id: "entree", photo: ph("entree"), position: [3.2, 1.45, 5.2], cible: [1.6, 1.1, 6.6], fov: 50 },
        { id: "degagement", photo: ph("degagement"), position: [2.4, 1.45, 5.3], cible: [6, 1.1, 5.3], fov: 50 },
      ],
    },
    {
      id: "cellier",
      nom: "Cellier",
      contour: [[0, 4.8], [1.6, 4.8], [1.6, 6.6], [0, 6.6]],
      sol: "carrelage",
      plafond: "plafond",
      vues: [{ id: "cellier", photo: ph("cellier"), position: [2.2, 1.45, 5.6], cible: [0, 1.2, 5.4], fov: 50 }],
    },
    {
      id: "chambre-brune",
      nom: "Chambre (mur brun)",
      contour: [[6, 0], [9.4, 0], [9.4, 3.8], [6, 3.8]],
      sol: "parquet",
      plafond: "plafond",
      meubles: [radiateur("radiateur-ch1", 7.7, 0.18, 0.6)],
      lumieres: [{ type: "plafonnier", position: [7.7, 2.4, 1.9], intensite: 0.4 }],
      vues: [{ id: "chambre-brune", photo: ph("chambre-brune"), position: [8.6, 1.45, 3.4], cible: [7.4, 1.1, 0], fov: 50 }],
    },
    {
      id: "chambre-bleue",
      nom: "Chambre (mur bleu)",
      contour: [[6, 3.8], [9.4, 3.8], [9.4, 7.4], [6, 7.4]],
      sol: "parquet",
      plafond: "plafond",
      meubles: [
        radiateur("radiateur-ch2", 9.22, 5.6, 0.6, 90),
        {
          id: "suspension-boule",
          nom: "Suspension boule papier",
          position: [7.7, 5.6],
          bloquant: false,
          parties: [{ forme: "sphere", rayon: 0.2, materiau: "laque-blanc", decalage: [0, 2.15, 0] }],
        },
      ],
      lumieres: [{ type: "plafonnier", position: [7.7, 2.0, 5.6], intensite: 0.4 }],
      vues: [{ id: "chambre-bleue", photo: ph("chambre-bleue"), position: [6.4, 1.45, 4.2], cible: [9.4, 1.1, 6.2], fov: 50 }],
    },
    {
      id: "salle-eau",
      nom: "Salle d’eau",
      contour: [[3.6, 5.8], [4.9, 5.8], [4.9, 7.4], [3.6, 7.4]],
      sol: "carrelage",
      plafond: "plafond",
      meubles: [
        {
          id: "douche",
          nom: "Cabine de douche",
          position: [4.4, 6.95],
          estime: true,
          parties: [
            { forme: "boite", taille: [0.8, 0.1, 0.8], materiau: "laque-blanc", decalage: [0, 0.05, 0] },
            { forme: "boite", taille: [0.8, 1.9, 0.8], materiau: "verre-noir", decalage: [0, 1.0, 0] },
          ],
        },
        {
          id: "lavabo",
          nom: "Meuble lavabo",
          position: [3.85, 6.5],
          rotation: 90,
          estime: true,
          parties: [{ forme: "boite", taille: [0.5, 0.85, 0.4], materiau: "laque-blanc", decalage: [0, 0.425, 0] }],
        },
      ],
      lumieres: [{ type: "plafonnier", position: [4.25, 2.4, 6.6], intensite: 0.4 }],
      vues: [{ id: "salle-eau", photo: ph("salle-eau"), position: [4.2, 1.45, 5.9], cible: [4.2, 1.0, 7.4], fov: 50 }],
    },
    {
      id: "wc",
      nom: "WC",
      contour: [[4.9, 5.8], [6, 5.8], [6, 7.4], [4.9, 7.4]],
      sol: "carrelage",
      plafond: "plafond",
      meubles: [
        {
          id: "cuvette",
          nom: "WC",
          position: [5.45, 7.1],
          estime: true,
          parties: [
            { forme: "cylindre", rayon: 0.19, hauteur: 0.4, materiau: "laque-blanc", decalage: [0, 0.2, 0] },
            { forme: "boite", taille: [0.4, 0.38, 0.18], materiau: "laque-blanc", decalage: [0, 0.6, 0.15] },
          ],
        },
      ],
      vues: [{ id: "wc", photo: ph("wc"), position: [5.45, 1.45, 5.7], cible: [5.45, 0.6, 7.3], fov: 50 }],
    },
  ],
  sections: [
    { id: "jour", nom: "Séjour et cuisine", pieces: ["sejour"] },
    { id: "circulations", nom: "Entrée, dégagement et cellier", pieces: ["entree", "cellier"] },
    { id: "nuit", nom: "Chambres", pieces: ["chambre-brune", "chambre-bleue"] },
    { id: "eau", nom: "Salle d’eau et WC", pieces: ["salle-eau", "wc"] },
  ],
  depart: { position: [3.0, 4.2], cap: 0 },
  soleil: { azimut: 330, elevation: 48, intensite: 4 },
};
