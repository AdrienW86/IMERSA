# Maison de Haguenau : ce qui n'est pas reproduit exactement

Modèle : `content/maison/haguenau/`, page `/maison?m=haguenau`.
Source : « Plans Haguenau milieu.pdf » (PC 3 coupe, PC 4 plans RDC et étage au 1/50, PC 5 façades) et 16 photos.
Méthode : 4 sections (jour, entrée, salle de bain, chambres), chacune avec un agent de conception et un agent critique
indépendant qui compare chaque rendu à la photo prise du même point de vue ; 2 cycles complets.

## Repris du plan
Emprise 9,00 × 8,80 (7,60 côté cuisine), murs de 34 cm (20 cm au garage), cloisons de 7 cm, hauteur sous plafond
2,51 aux deux niveaux, étage à +2,77, rampants à 45° avec pied droit de 1,20, fenêtres de toit 134/98, deux baies
coulissantes de 2,40, porte d'entrée dans le pan coupé, escalier de 0,90 quart tournant (15 hauteurs), WC sous
l'escalier, placards (cases barrées), lits 160 × 190 des chambres 1 et 2.

## Écarts connus
- **Chambres** : aucune photo. Seuls les lits du plan sont posés ; sol, couleurs et mobilier supposés.
- **Fenêtre de la cuisine** : 1,15 m d'après le plan ; elle paraît plus large (≈ 1,8 m) sur les photos.
- **Escalier** : marches balancées approximées (ligne de foulée en quart de cercle) ; garde-corps à barreaux plats
  sans poteau de départ ; le limon blanc continu de la photo n'est pas modélisé (muret en 6 gradins).
- **Position du poêle** : placé comme sur les photos (contre le placard) ; le conduit « CF » du plan est 80 cm plus à l'ouest.
- **Salle de bain** : WC placé selon le plan (x ≈ 8,05) ; façades arrondies des meubles vasques, receveur de douche
  plus grand sur la photo, objets de décoration non reproduits. Les miroirs ne reflètent pas la pièce.
- **Fenêtres de toit** : vitrage lumineux sans ouverture réelle ni vue sur l'extérieur.
- **Mobilier** : volumes simples (canapé, chaises matelassées, horloge, miroir à facettes, figurines dorées de la
  presqu'île, rideaux) ; pas de modèles 3D détaillés ni de tissus.
- **Rendu** : textures procédurales (`scripts/haguenau-textures.py`) ; pas de reflets du carrelage ; lumière plus
  plate que sur les photos ; les photos sont redressées (verticales parallèles), ce que la caméra 3D ne fait pas.
- **Extérieur** : pelouse et ciel unis ; toiture, façades et voisins non modélisés (on ne visite que l'intérieur).
- **Buanderie et garage** : sans photo, équipés sommairement (chauffe-eau, lave-linge, porte sectionnelle fermée).
