# La Waka du Maka’a : assets 3D

Paquet de modèles glTF destiné au runner « La Waka du Maka’a » (titre corrigé depuis la livraison du paquet). Il remplace les formes procédurales de `js/hero.js` et `js/props.js`. Rien ici ne modifie le jeu : l'intégration se fait dans une autre session.

## Format publié : .gltf.json (à lire d'abord)

Les modèles ont été exportés en `.glb`. L'hébergement des artefacts claude.ai **refuse de servir les fichiers `.glb`**. Le jeu, publié lui aussi comme artefact, aura la même limite. Chaque modèle est donc publié en **glTF JSON autonome**, `models/<nom>.gltf.json` :

- c'est le même glTF, avec ses données binaires (géométrie, animations, images WebP) en base64 dans `buffers[0].uri` ;
- `GLTFLoader` le charge directement (`loader.loadAsync('models/junior.gltf.json')`), sans rien changer d'autre ;
- il pèse environ 33 % de plus que le glb (8,5 Mo au lieu de 6,5 Mo pour les 19 modèles) ;
- pour retrouver les `.glb` : `python3 scripts/glb_convert.py to-glb models/*.gltf.json`. La conversion aller-retour a été vérifiée sur `junior` : fichier identique à l'octet près (`cmp`).

Dans les tableaux ci-dessous, les poids sont ceux des `.glb`. Le poids du `.gltf.json` est dans `models/manifest.json` (`json_size`).

## Conventions communes

- **Format :** `.glb` (glTF 2.0 binaire), mètres, Y vers le haut.
- **Orientation :** l'avant des objets est vers **+Z**.
- **Origine :** au pied de l'objet (au sol). Seule exception : le pont, dont l'origine est le **dessus du tablier**, au centre (voir plus bas).
- **Textures embarquées en WebP** (extension `EXT_texture_webp`), lue nativement par `GLTFLoader` de three.js r170. Aucune autre extension requise (pas de Draco ni de meshopt).
- **Feuillage :** cartes alpha en mode `MASK` (seuil 0,5). Les feuilles larges sont `doubleSided`. Les cartes de houppier sont doublées (recto et verso avec normales « douces » vers l'extérieur) : elles restent claires vues de dessous.
- **Couleurs de sommets** (`COLOR_0`) : utilisées pour la mousse sur l'écorce, les teintes des fruits et les variations de bois. `GLTFLoader` active alors `vertexColors` automatiquement.
- **Attention, sens du héros :** dans `js/hero.js`, Junior regarde vers −Z (il court le long de −z). Le `junior.glb` livré regarde vers +Z, comme demandé. À l'intégration, il faut donc une rotation de π autour de Y (`model.rotation.y = Math.PI`).

## Fichiers

Triangles comptés dans les glb exportés. Poids mesurés sur disque.

### Personnage

| Fichier | Triangles | Poids | Encombrement | Contenu |
|---|---|---|---|---|
| `models/junior.glb` | 11 558 | 669 Ko | 1,71 m de haut (pose de liaison en A : 1,05 m bras écartés) | 1 maillage skinné, 1 matériau, atlas 1024 (albédo + rugosité), 23 os, 9 animations |

- **Tenue :**
  - coupe afro courte et bandeau rouge à zigzags avec deux pans (os `tail_L`, `tail_R`) ;
  - t-shirt vert à manches jaunes et bande géométrique (losanges et triangles, motif original, pas la copie d'un textile existant) ;
  - short cargo sombre avec poches, chaussettes blanches à bande vert-rouge-jaune ;
  - baskets blanches à semelle sombre, accents vert et rouge ;
  - bracelets (trois couleurs à gauche, un rouge à droite).
- **Sac à dos :** brun foncé, écusson « La Waka du Maka » avec soleil levant (le jeu redessine l'écusson en « La Waka du Maka’a » au chargement), bande à chevrons rouge-jaune-vert, bretelles et sangle de poitrine (os `bag`).
- **Os :**
  - `root` (non déformant), `hips`, `spine`, `chest`, `neck`, `head`, `bag` ;
  - pour chaque côté `_L` et `_R` : `shoulder`, `upperarm`, `forearm`, `hand`, `thigh`, `shin`, `foot`, `tail`.
- **Animations** (30 images/s, une animation glTF par action) :

| Nom | Durée | Type | Remarque |
|---|---|---|---|
| `idle` | 2,0 s | boucle | respiration, regard qui balaie |
| `run` | 0,67 s | boucle | foulée, contre-rotation des épaules, pans du bandeau au vent, rebond du sac |
| `jump` | 0,8 s | ponctuelle | appel, groupé, réception ; **pas de déplacement vertical** : la hauteur vient du gameplay |
| `slide` | 0,93 s | ponctuelle | bassin abaissé de 0,6 m, corps renversé, retour à la course |
| `turnL` / `turnR` | 0,53 s | ponctuelle | course qui continue, inclinaison et rotation vers le côté, retour à la course |
| `stumble` | 0,8 s | ponctuelle | pied accroché, bras en avant, rétablissement |
| `fall` | 1,6 s | ponctuelle, à figer sur la dernière image | perte d'équilibre puis chute **assise**, tête qui dodeline (non violent) |
| `cheer` | 1,2 s | boucle | sauts sur place, bras levés, poing qui bat |

Dans la visionneuse, les ponctuelles sont jouées en `LoopOnce` + `clampWhenFinished`.

### Végétation

| Fichier | Triangles | Poids | Encombrement (l × h × p) | Contenu |
|---|---|---|---|---|
| `models/tree_giant.glb` | 10 972 | 962 Ko | 27,8 × 27,4 × 23,6 m | tronc à 6 contreforts en lames, mousse (teinte + coussins), 6 touffes de fougères épiphytes, 7 lianes feuillues et fleuries, houppier en parasol |
| `models/tree_giant_lod1.glb` | 1 195 | 341 Ko | 25,4 × 28,4 × 22,1 m | même silhouette, sans épiphytes ni lianes |
| `models/oil_palm.glb` | 3 776 | 431 Ko | 9,3 × 9,6 × 10,0 m | stipe à bases de pétioles en spirale, 19 palmes vertes, 5 palmes sèches pendantes, 2 régimes rouge-orangé |
| `models/oil_palm_lod1.glb` | 568 | 314 Ko | 8,7 × 9,4 × 10,0 m | 12 palmes, sans bases de pétioles ni régimes |
| `models/banana.glb` | 2 822 | 302 Ko | 3,6 × 4,7 × 4,0 m | pied + rejet, feuilles déchirées, une feuille sèche, régime vert (6 mains), bourgeon mâle violacé |
| `models/heliconia.glb` | 1 948 | 275 Ko | 1,7 × 2,4 × 1,9 m | touffe, feuilles en pagaie, 3 inflorescences dressées à bractées rouges bordées de jaune |
| `models/fern.glb` | 640 | 229 Ko | 1,07 × 0,73 × 1,03 m | 16 frondes arquées |
| `models/cacao.glb` | 3 598 | 431 Ko | 4,2 × 4,2 × 5,9 m (h 4,2 m) | tronc et jorquette à 4 branches, rameaux pendants (jeunes feuilles rougeâtres), 12 cabosses côtelées sur le tronc et les branches |
| `models/cacao_lod1.glb` | 942 | 330 Ko | 5,1 × 4,6 × 7,5 m (cartes plus grandes) | moins de cartes, cabosses simplifiées |

Atlas de feuillage (1024 × 1024, embarqué dans chaque glb), régions en pixels (x, y, l, h) :

| Région | Position | Usage |
|---|---|---|
| bananier | 0, 0, 512, 256 | feuilles de bananier, héliconia |
| palme | 0, 256, 512, 256 | palmier à huile |
| fougère | 0, 512, 512, 256 | fougères |
| liane | 0, 768, 512, 256 | lianes fleuries |
| rameau feuillu | 512, 0, 512, 512 | houppiers |
| cacaoyer | 512, 512, 256, 256 | cacaoyer |
| herbes | 768, 512, 256, 256 | herbes |
| feuilles sèches | 512, 768, 256, 256 | palmes sèches |
| grappe fleurie | 768, 768, 256, 256 | grappes fleuries |

### Obstacles et objets

| Fichier | Triangles | Poids | Encombrement / cotes vérifiées | Contenu |
|---|---|---|---|---|
| `models/log_mossy.glb` | 3 548 | 640 Ko | tronc de **10,0 m** le long de X ; **hauteur max 0,877 m** (contrôle automatique ≤ 0,9 m) ; 10,8 m avec les fougères des bouts | écorce moussue, coussins de mousse, bouts cassés à cernes, 3 moignons de branches, fougères aux extrémités (hors chaussée) |
| `models/basket_pineapple.glb` | 3 520 | 165 Ko | Ø 0,57 m, h 0,74 m | panier tressé, 6 ananas à couronne |
| `models/basket_cacao.glb` | 2 800 | 112 Ko | Ø 0,57 m, h 0,53 m | panier tressé, 11 cabosses |
| `models/basket_banana.glb` | 2 464 | 100 Ko | Ø 0,57 m, h 0,57 m | panier tressé, 4 mains de bananes mûres |
| `models/crate.glb` | 180 | 126 Ko | cube de 0,90 m | planches, cadre sombre, écharpes diagonales |
| `models/crate_stack.glb` | 540 | 156 Ko | 1,9 × 1,8 × 1,0 m | deux caisses + une dessus |
| `models/arch.glb` | 2 576 | 487 Ko | 14,8 × 8,4 m ; **portée libre entre poteaux 11,30 m** ; **dégagement minimal au-dessus de \|x\| ≤ 5,5 m : 5,55 m** (contrôlés par script) | poteaux, sommier, traverse, jambes de force, ligatures en corde, lianes fleuries, herbes au pied ; **panneau vierge** 5,0 × 1,1 m |
| `models/bridge_module.glb` | 732 | 259 Ko | **6,0 m** de long (Z) × **10,0 m** de tablier (X) ; rambardes à 1,2 m ; pieux jusqu'à −3,2 m | 19 planches en travers, 5 longerons, chevêtre et 4 pieux à une extrémité (le module se répète sans doublon), bordures, poteaux, lisses, croix de Saint-André |
| `models/signpost.glb` | 134 | 209 Ko | 2,7 m de haut, flèches de 1,25 m | poteau rond, deux flèches à **faces vierges** |

**Faces vierges pour du texte.** Ce sont des nœuds séparés, avec leur matériau `panneau_vierge` et des UV 0..1 sur chaque face :

- dans l'arche, le nœud `panneau_vierge` (enfant de `arche_rondins`) : face avant vers +Z, face arrière lisible aussi ;
- dans le panneau directionnel, les nœuds `fleche_droite` et `fleche_gauche`.

Le jeu peut y poser une `CanvasTexture` avec le nom de l'étape. Rien n'y est écrit : aucun lieu, aucun logo.

### Textures de sol PBR (tileables, 1024 × 1024, JPEG)

| Texture | Fichiers | Poids des 3 cartes |
|---|---|---|
| Latérite (gravillons, quartz, fissures fines) | `textures/laterite_{color,normal,rough}.jpg` | 712 Ko |
| Boue humide (zones d'eau brillantes et plates) | `textures/boue_…` | 482 Ko |
| Écorce (plaques et fissures verticales, lichens) | `textures/ecorce_…` | 513 Ko |
| Mousse (touffes, sporophytes) | `textures/mousse_…` | 1,2 Mo |
| Planches (bois grisé, joints, clous) | `textures/planches_…` | 456 Ko |

- Les normal maps sont en convention **OpenGL** (vert vers le haut), celle de three.js et de glTF.
- La rugosité est en niveaux de gris : utiliser `roughnessMap`, que three.js lit dans le canal vert.
- Les cartes se répètent sans couture : la visionneuse les a testées en mosaïque 2 × 2.
- Échelle conseillée : une tuile pour 2 à 4 m de piste.

### Autres fichiers

- `index.html` : visionneuse three.js r170. Elle affiche chaque modèle sur la latérite, avec ses triangles, son poids et son encombrement mesuré, et joue les animations de Junior.
- `models/manifest.json` : liste lue par la visionneuse, générée à partir des glb.
- `captures/*.jpg` : planches de vérification rendues par la visionneuse (Junior, ses 9 animations, la végétation, les objets, les textures).
- `scripts/` : les scripts qui produisent tout le paquet (voir « Méthode »), plus `glb_convert.py` (glb ↔ gltf.json). Les fichiers `.py` sont servis en texte brut.

**Poids total :** environ 11 Mo, dont 6,4 Mo de modèles et 3,4 Mo de textures de sol. On reste sous le plafond de 25 Mo.

## Méthode de création

Tout a été **généré par script dans cette session**, sans aucun fichier externe.

1. **Textures** (`scripts/textures.py`, `scripts/atlas.py`, numpy + Pillow) :
   - bruits fractals périodiques (FFT) pour garantir le raccord ;
   - motifs dessinés par programme : gravillons, planches, feuilles, motifs de vêtements ;
   - normal maps calculées à partir de cartes de hauteur.
2. **Modèles** (`scripts/junior.py`, `vegetation.py`, `props.py`, bibliothèque `blib.py`) :
   - Blender 5.3 en module Python (`pip install bpy`), sans interface ;
   - géométrie construite par lofts d'anneaux, tubes le long de courbes, ellipsoïdes déformés et boîtes ;
   - UV calculées à la construction ;
   - export par l'exporteur glTF officiel de Blender.
3. **Junior** :
   - squelette créé par script ;
   - poids de skinning calculés par la distance de chaque sommet aux segments d'os, avec une liste d'os candidats par pièce de vêtement ou partie du corps ;
   - animations écrites image par image par des fonctions de pose (angles de flexion, d'abduction, de torsion), puis rangées en pistes NLA et exportées comme animations séparées.
4. **Vérification** :
   - captures de la visionneuse dans Chromium headless (Playwright, `scripts/shoot.js`) ;
   - corrections faites à partir de ces captures : yeux trop globuleux, cartes noires vues de dos, normales inversées sur les ellipsoïdes, houppier trop clair, tronc trop haut (0,913 m, refusé par le contrôle) ;
   - cotes demandées contrôlées par assertion à l'export.

**Sources externes demandées mais non utilisées.** Poly Haven et ambientCG étaient acceptés s'ils étaient accessibles. Le proxy réseau du conteneur les a refusés (HTTP 403), donc aucune texture CC0 tierce n'est incluse.

## Licence

- **Modèles, textures et atlas :** créés de zéro par les scripts ci-dessus. Aucun asset de boutique, scan, photo ni fichier tiers n'y entre. Aucune licence tierce ne s'y attache. Le choix de la licence de diffusion revient au propriétaire du projet (CC0 ou propriétaire, par exemple).
- **Police de l'écusson :** le texte « La Waka du Maka » a été rasterisé avec la police **DejaVu Sans Bold**, dont la licence libre permet cet usage. Le texte est désormais une image dans l'atlas ; aucun fichier de police n'est livré.
- **Visionneuse :** three.js r170 (licence MIT), chargé depuis jsDelivr.
- **Outils :** Blender est sous GPL, mais les fichiers qu'il produit n'en héritent pas.

## Règles du projet respectées

- Aucun logo inventé. Aucun nom ni logo de Bagofit Sun City ou d'un autre lieu réel. Le panneau de l'arche et les flèches sont vierges.
- Aucun nom « Ayos ». Aucune mention FCFA.
- Tenue du quotidien. Les motifs du t-shirt et du bandeau sont des créations géométriques, pas la copie d'un textile ou d'un costume traditionnel identifié.

## Limites honnêtes

Ce paquet est un **travail de programmeur, pas d'artiste 3D**. Il se rapproche de la référence « stylisé-réaliste » sans l'atteindre. Un modeleur ou un animateur humain apporterait ce qui suit.

**Junior**

- Le visage est simple : volumes d'ellipsoïdes, paupières rapportées, pas de sculpture ni de topologie de visage, aucune expression (pas de morph targets).
- Les mains sont des moufles : doigts non séparés, pouce rapporté.
- Les vêtements sont des coques rigides : pas de plis, pas de simulation de tissu.
- Il n'y a pas de normal map sur le personnage, seulement albédo + rugosité.
- Les poids sont calculés par distance, sans peinture manuelle. Aux angles extrêmes (bras levés de `cheer`, épaules dans `slide`), la manche et le torse s'interpénètrent un peu, et les épaules se déforment de façon raide.
- Les animations sont faites par code : pas de capture de mouvement, peu d'anticipation et de chevauchement, pieds non verrouillés au sol pendant la course (« tapis roulant »), aucun déplacement de racine.
- La pose de liaison est en A (bras à 32°). La boîte englobante de three.js au repos donne donc 1,05 m de large.
- Budget : 11 558 triangles, dans la fourchette demandée (8 à 15 k). Atlas en 1024.

**Végétation**

- Aucune animation de vent. Le balancement du jeu actuel est à refaire, en shader ou par l'animation des nœuds.
- Les feuillages sont des cartes peintes par programme, plus graphiques que photographiques.
- Les bananes, les fruits et les bractées sont des primitives simples.
- La mousse du tronc géant est surtout une teinte de sommets. Les coussins en relief restent peu nombreux.
- L'arbre géant LOD0 compte près de 11 k triangles. Sur mobile, il faut basculer tôt sur le LOD1 (1,2 k). Aucune distance de bascule n'a été mesurée en jeu.

**Objets et textures**

- Les textures de sol sont procédurales. Elles ont moins de micro-détails qu'un scan photogrammétrique.
- Chaque glb embarque ses propres textures (écorce, planches, atlas). Les mêmes images se répètent donc d'un fichier à l'autre. Un regroupement (glTF à textures externes partagées, ou KTX2) réduirait le poids, mais il n'a pas été fait.

**Performances**

- Aucune mesure n'a été faite (images/s, mémoire, temps de chargement), ni sur téléphone ni sur ordinateur. Les budgets ne sont que des triangles et des octets comptés dans les fichiers.
- Les captures viennent d'un rendu logiciel (SwiftShader). L'aspect sur GPU réel peut varier légèrement.

## Notes d'intégration (pour la session du jeu)

- **Junior :**
  - `const g = await loader.loadAsync('models/junior.gltf.json')` ;
  - `mixer = new THREE.AnimationMixer(g.scene)` ;
  - `mixer.clipAction(THREE.AnimationClip.findByName(g.animations, 'run'))` ;
  - tourner de π autour de Y pour qu'il regarde vers −Z, comme le héros actuel ;
  - fondus conseillés de 0,1 à 0,15 s entre `run` et les actions ponctuelles ;
  - pour `jump`, garder l'arc vertical calculé par le gameplay.
- **Ombres :** activer `castShadow` sur les maillages. Le matériau des cartes de feuillage est en `alphaTest` 0,5. Pour des ombres découpées, three.js prend en compte l'`alphaTest` du matériau quand le maillage projette une ombre.
- **Tronc couché :** il est centré en x = 0 et couvre la chaussée (RW = 9, demi-largeur 4,5). Il dépasse de 0,5 m de chaque côté.
- **Arche :** elle se pose en x = 0. Les poteaux sont à x = ±6. Le panneau va de 5,65 à 6,75 m de haut.
- **Pont :** poser le module à y = 0 (dessus du tablier au niveau de la route) et le répéter tous les 6 m le long de −Z.
- **Végétation :** placer en instances avec une rotation et une échelle aléatoires (0,8 à 1,2).
