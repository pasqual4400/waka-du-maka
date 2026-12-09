# La Waka du Maka’a : dossier de production

État au 8 décembre 2026. Ce document dit honnêtement ce qui existe, ce qui a été testé et ce qui reste à faire.

## 1. Audit de l'existant

Aucun projet de code « La Waka du Maka’a » n'a été transmis (titre d'abord écrit « La Waka du Maka », corrigé le 8 décembre 2026). Le seul existant était un prototype web, « Oku Run », réalisé plus tôt dans cette conversation : Three.js, un seul fichier, personnage en cubes, arbres en cônes. Ce prototype ne respectait pas les interdits artistiques du cahier des charges V2.0.

Il a donc été **refondu** sur le même moteur (Three.js). Ce n'était pas une migration : les principes de gameplay ont été gardés (3 voies, carrefours, saut et glissade), le reste a été réécrit en modules :

| Fichier | Rôle | Lignes |
|---|---|---|
| `index.html` | interface (écrans, HUD, CSS, logo du jeu, galerie photo), chargement des modules | 289 |
| `js/main.js` | boucle de jeu, états, physique du coureur, collisions, caméra, intro, post-traitement, UI, sauvegarde, chargement des modèles, tour complet, meute de gorilles | 922 |
| `js/world.js` | génération des tronçons, placement des obstacles et des pièces, décor par biome, instanciation des modèles glTF, statue de l'éléphant à Yokadouma | 681 |
| `js/bsc.js` | Bagofit Sun City reconstitué d'après les photos du complexe | 247 |
| `js/tour.js` | chapitre 0 : décor des espaces du complexe, d'après la vidéo de visite | 201 |
| `js/props.js` | constructeurs de décor (dont la végétation en cartes de feuillage), véhicules, obstacles, objets à ramasser ; bascule vers les modèles glTF quand ils sont chargés | 672 |
| `js/leaves.js` | atlas de feuillage peint par programme (8 vignettes : feuillus, palme, bananier, fougère, herbes, héliconia, liane) | 150 |
| `js/hero.js` | coureur : modèle skinné glTF animé (AnimationMixer), tenues par recoloration de l'atlas, costumes des personnages (robe et buste skinnés, coiffes, colliers, cauris, chasse-mouches, accessoires accrochés aux os, pantalons, manches, sandales) ; modèle articulé procédural en secours | 440 |
| `js/assets.js` | chargement des modèles glTF par niveau de qualité, morceaux instanciables, clone skinné du coureur, recoloration de l'atlas, vêtements en tube skinnés, buste ajusté au corps mesuré (`torsoFit`, `makeTorso`) | 296 |
| `js/kit.js` | fusion de géométries en couleurs de sommets (peu d'appels de dessin), cartes de feuillage | 196 |
| `js/textures.js` | textures procédurales sur canvas, cartes de normales, panneaux, tissus des 5 tenues dessinés d'après les photos fournies (toghu rouge, zèbre, boubou bleu, ndop, sanja, chemise sawa, léopard, raphia) | 578 |
| `js/fx.js` | ciel avec nuages procéduraux, collines lointaines, particules, pluie, oiseaux | 135 |
| `js/audio.js` | musique originale adaptative dans 5 styles régionaux (un par personnage) et bruitages synthétisés (Web Audio) | 273 |
| `js/data.js` | itinéraire, trésors et sources, légendes des photos, missions, boutique, personnages | 151 |
| `js/i18n.js` | textes FR / EN | 118 |
| `js/gorilla.js` | gorille procédural (marche sur les phalanges, galop, posture assise) | 62 |
| `js/ranking.js` | chronos : classement local par pseudo ; classement partagé par la base de l'artefact dans Claude, ou par Firebase (API REST) sur le site web | 166 |
| `models/*.gltf.json` | 19 modèles glTF (coureur, végétation, objets, arche, pont), voir ASSETS.md | 8,6 Mo |
| `textures/planches_*.jpg` | planches PBR des ponts en bois (couleur, relief, rugosité) | 0,5 Mo |
| `assets/bsc/*.jpg` | 8 photos du complexe transmises pour le projet, réduites à 1 100 px | 1,2 Mo |

## 2. Fonctionnalités en place

### Parcours

Le parcours compte un chapitre d'entraînement (chapitre 0, à l'intérieur du complexe, voir plus bas) puis 10 chapitres : Bagofit → Abong-Mbang → Doumé → Dimako → Bertoua → Mandjou → Batouri → Kambélé → Ndélélé (via Ngoura II) → Gari-Gombo → Yokadouma.

- Ni Ayos ni Atok ne sont sur ce trajet.
- Les distances sont compressées : environ 1 m de jeu pour 40 à 90 m réels.
- Le mode infini est débloqué à Yokadouma.

### Chapitre 0 : entraînement dans Bagofit Sun City

Ce chapitre suit la vidéo de visite transmise, dans l'ordre où elle montre les espaces (environ 690 m de jeu, 9 tronçons). Chaque espace a son sol, son décor, ses obstacles et une consigne qui apprend un geste :

| Espace (d'après la vidéo) | Sol | Obstacles | Geste appris |
|---|---|---|---|
| Esplanade : bâtiment jaune « BAGOFIT SUN CITY SINCE 2003 », petit train, quads, drapeaux | pavés gris à bandes rouges | quads garés, cônes | changer de voie |
| Allée des haies et lampadaires solaires | latérite | brouette, haie basse, sacs | sauter |
| Jardins : grand conifère, aire de jeux (jeux à ressort bleus), statue d'autruche | latérite | guirlandes de fanions, jeux à ressort | glisser |
| Paillotes (parasols verts) et terrain de sport | latérite | quads qui roulent en face | esquiver un véhicule |
| Monument à médaillon, allée à bordures blanches | gravier rouge | cônes, quad, haie | enchaîner |
| Piscine | pavés hexagonaux | transats, chaises colorées, fanions | sauter |
| Bungalows roses à toits verts | dallage irrégulier | caniveau ouvert, brouette, haie | sauter un trou |
| Cases obus et château d'eau | latérite | petit train qui traverse, banc, chaises | changer de voie |
| Palmeraie, puis panneau « MERCI ET À BIENTÔT » | latérite | palmes tombées, régimes, quad | réviser |

La vitesse y est réduite (10 à 11,5 m/s). Le chapitre ne contient ni poursuite, ni animal, ni trésor. Le texte du bâtiment et celui du panneau de sortie sont ceux que montre la vidéo ; le médaillon du monument n'est pas reproduit (simple disque), faute d'image nette et d'accord du complexe. Les distances et l'enchaînement exact des espaces sont interprétés.

Les anciennes sauvegardes sont converties automatiquement (les chapitres déjà faits restent faits ; leur numéro est décalé de un).

### Ouverture

L'ouverture se joue devant le portail de Bagofit Sun City, dans cet ordre :

1. vue aérienne du complexe (terrains de sport, toits, palmeraies) ;
2. descente de la caméra jusqu'à la route ;
3. portail vu de face, sous la banderole « Bienvenue à Bagofit Sun City » ;
4. personnage ;
5. passage de la caméra derrière lui ;
6. décompte 3-2-1, puis « GO — LA WAKA COMMENCE ! ».

On peut passer l'intro.

### Gameplay

- **Commandes :** glisser à gauche et à droite (voies et carrefours), vers le haut (saut), vers le bas (glissade). Une double touche lance le turbo. Au clavier : flèches, E pour le turbo, P pour la pause.
- **Équité :** chaque obstacle laisse au moins une voie praticable. Le premier obstacle d'un tronçon est à 26–36 m du virage, ce qui laisse environ 1,5 s de lecture.
- **Collisions :** les zones de contact sont un peu plus petites que les objets visibles.
  - Un obstacle bas ou haut mal passé fait trébucher. Au chapitre 0 (entraînement), deux faux pas en moins de 6 s font tomber. Ailleurs, le premier faux pas lâche une meute de gorilles (voir Septième passe) et un second faux pas dans les 10 s la laisse rattraper le coureur.
  - Foncer dans un obstacle plein (véhicule, rocher) met fin à la course.
  - Le message d'échec explique la cause et donne un conseil.
- **Combos et multiplicateur.**
- **Cinq bonus** (renforcés le 8 décembre 2026, dans l'esprit des runners du genre ; un effet visible entoure le coureur et une jauge s'affiche) :
  - **calebasse aimantée** (10 s, +2,5 s par niveau) : attire les pièces des 3 voies jusqu'à 26 m devant, ainsi que le cacao et le maïs ; deux anneaux dorés tournent autour du coureur ;
  - **masque protecteur** (12 s, +3 s par niveau) : pendant toute sa durée, on traverse les petits obstacles (bas, hauts, animaux qui s'écartent indemnes) sans trébucher ; il se brise pour sauver d'un choc franc (véhicule, rocher) ou d'une chute dans un trou (rebond de secours), puis donne 2 s d'invulnérabilité ; bulle dorée ;
  - **plantain turbo** (gardé en réserve, lancé par double touche ou E ; 5 s, +1,2 s par niveau) : vitesse ×1,7, invincible, virages pris automatiquement, pièces aimantées, poursuivant semé ; 1,5 s de répit à la sortie ;
  - **pièces et points ×2** (18 s) ;
  - **sandales à ressort** (nouveau, 12 s, objet inventé pour le jeu) : sauts de 3,6 m au lieu de 1,65 m, assez pour passer par-dessus les caisses, les taxis et les motos, et en haut du saut par-dessus les cars et les grumiers ; halo vert aux pieds.
  - Les bonus apparaissent un peu plus souvent (10 % des intervalles entre obstacles au lieu de 7 %). Les trois premiers s'améliorent en 5 niveaux dans la boutique, qui décrit maintenant l'effet de chacun.
- **Missions :** 3 missions du jour tirées au sort, plus 6 grandes missions.
- **Produits du terroir (bonus) :** cabosse de cacao (+10 pièces), épi de maïs (+500 points), bitter kola (efface un faux pas récent et fait lâcher prise à un poursuivant). Ils apparaissent davantage en plantation et en village.
- **Véhicules qui roulent :** cars Saviem et bus d'agence (livrée fictive, aucune vraie compagnie), grumiers, taxis, pick-up et motos, venant en face ou roulant dans le même sens en convoi. Dans le complexe : quads et petit train.
- **Poursuites (à la demande du commanditaire) :** sur certains tronçons à partir du chapitre 2, un policier (route, village) ou un écogarde (forêt, piste, plantation) court derrière le coureur pendant environ 9 s, sifflet compris. Il n'y a ni arme, ni coup, ni arrestation : si le coureur trébuche pendant la poursuite, il est « rattrapé pour un contrôle » et la course s'arrête, avec un message bienveillant ; sinon le poursuivant abandonne et la mission du jour « Échappe à 2 poursuites » progresse. Les uniformes sont génériques (aucun insigne réel).
- **Animaux de brousse :** vipère du Gabon (couchée sur la piste : on la saute), pangolin (traverse lentement : on le contourne ou on le saute), chat-tigre ou serval (traverse vite). Toucher un animal fait trébucher le coureur et l'animal s'enfuit indemne ; aucun animal n'est jamais blessé ni ramassé. Un message rappelle à la première rencontre que le pangolin est protégé.
- **Progression :** boutique de tenues, chronos et classement (voir Septième passe), reprise contre des pièces virtuelles.

### Passe de nuit du 9 décembre 2026 (finition et fidélisation)

Objectif : rapprocher les sensations et la lisibilité de celles des meilleurs runners mobiles. Toutes les récompenses ci-dessous sont en pièces virtuelles du jeu, sans valeur réelle ; le cadeau du jour, les atouts et le mot du jour sont des inventions du jeu.

- **Lisibilité :**
  - HUD compacté sur les écrans étroits (≤ 440 px), valeurs jamais tronquées ;
  - messages d'information en bas de l'écran, bannières plus petites et animées ;
  - pièces et record du menu, et mot du jour, posés sur des pastilles sombres, lisibles par-dessus la scène 3D ;
  - horizon : trois rangées de collines avec silhouettes de cimes, ciel teinté de vert en forêt.
- **Sensations :**
  - **frôlement** : passer à moins d'une demi-voie d'un obstacle sans le toucher rapporte 50 points × multiplicateur, avec un son et un texte ;
  - les pièces ramassées s'envolent vers le compteur, qui rebondit ; le multiplicateur rebondit aussi quand il augmente ;
  - ralenti bref au moment d'une chute (sauf chute dans un trou) ;
  - vibrations courtes sur téléphone (faux pas, chute, masque brisé, frôlement), coupées avec le réglage « Secousses et vibrations » ;
  - écran de fin : les messages en cours sont effacés et le score défile jusqu'à sa valeur.
- **Fidélisation :**
  - **cadeau du jour** : 7 jours de suite, 50 → 500 pièces ; la série repart à zéro si un jour est manqué ;
  - **atout de chaque personnage** : Asafor aimant +3 s, Oumarou masque +3 s, Ndoumbe sandales +4 s, Sembong cabosse +10 pièces, Kamdem ×2 +6 s ; affiché sous la fiche ;
  - **mot du jour WAKA** : une lettre par course, placée dans une voie libre ; les 4 lettres du jour donnent 300 pièces ; le menu montre les lettres déjà prises.
- **Record battu en pleine course :** dès que le score dépasse le meilleur score (à partir de 500), bannière « Nouveau record ! », gerbe de particules dorées et compteur du score en or jusqu'à la fin de la course.
- **Qualité Auto qui s'adapte :** la résolution dynamique existait déjà (0,6× à 2×). En plus, si le jeu reste lent à la définition minimale pendant environ 6 s, la qualité Auto baisse d'un cran à la course suivante (jamais en pleine course), avec un message ; le réglage est gardé et revient à zéro si on choisit de nouveau « Auto ».
- **Décor allégé en Basse et Moyenne :** les plantes modélisées (fougère 640 triangles, héliconia 1 948, bananier 2 822) ne sont plus utilisées qu'au premier rang le long de la route ; derrière, la version procédurale (une centaine à quelques centaines de triangles) prend le relais. Mesure à scène identique (graine aléatoire fixée, qualité Moyenne, chapitres 2 et 8) : 31 à 36 % de triangles en moins, pic du chapitre 8 de 960 000 à 492 000 ; au chapitre 5, moyenne inchangée et pic de 538 000 à 381 000. Captures comparées : pas de différence de densité visible. En qualité Basse seulement, le cœur sombre des couronnes passe de 80 à 20 faces : 18 à 34 % de triangles en moins en moyenne (chapitres 2, 5, 8 : de 195 000–208 000 à 138 000–162 000), un peu plus anguleux de près mais acceptable à ce niveau. Deux pistes essayées puis abandonnées : ce même cœur à 20 faces en Moyenne (anguleux, visible en paysage au coucher du soleil) et le masquage des tronçons noyés dans le brouillard (aucun gain mesuré, le tri par champ de vision le faisait déjà).
- **Son des pièces :** quand on enchaîne les pièces (moins de 0,45 s entre deux), le tintement monte sur une gamme pentatonique jusqu'à l'octave, puis repart du bas après une pause.
- **Fin de course :** sous le record, une barre montre la part du record atteinte et « Plus que N points pour battre ton record ».
- **Sol :** l'herbe reçoit de grandes plaques plus vertes ou plus sèches (bruit en coordonnées monde), ce qui casse la répétition de la texture.
- **Bogue corrigé, sol manquant aux carrefours :** au coin extérieur de chaque virage, au-delà de la route transversale, aucun tronçon ne posait de sol ; on voyait le ciel à travers (très visible au coucher du soleil : une grande zone jaune uniforme). Mesure par lancer de rayons verticaux sur une grille autour des virages (chapitres 1, 3, 5, 8) : 31 à 41 % des points sans sol avant, 0 après.
- **Couronnes vues d'en bas :** trois cartes de feuillage orientées vers le bas sous chaque couronne ; le cœur sombre n'apparaît plus comme un ballon lisse au-dessus de la route.
- **HUD :** les jauges de bonus sont remontées pour ne plus être cachées par les messages du bas (défaut introduit plus tôt dans la nuit en déplaçant ces messages).
- **Menu en portrait (téléphone) :** le personnage choisi était presque entièrement caché derrière les boutons. Le menu laisse maintenant une « scène » vide entre le score et le choix du personnage, et la caméra y cadre le personnage en entier (distance calculée d'après la taille de cette zone, image décalée pour l'y poser). Pour faire de la place : logo plus petit, les 6 boutons secondaires sur 3 colonnes (icône au-dessus du texte). Sur les petits écrans (hauteur ≤ 720 px), la phrase d'accroche disparaît et la scène rétrécit ; à 360 px de large, les noms des personnages ne sont plus tronqués.
- **Menu en paysage (PC 1280×720, tablette couchée) :** les boutons « Classement » et « Paramètres » sortaient de l'écran ; tout tient maintenant sans défiler (logo plus petit, 3 colonnes). Champ de la caméra resserré (50° → 40°) : le personnage paraît plus grand. La description du personnage a un fond sombre translucide, lisible sur la route claire.
- **3 étoiles par chapitre :** à l'arrivée, une étoile pour l'arrivée, une pour une course sans faux pas (ni reprise), une pour au moins la moitié des pièces posées dans le chapitre (le compte est affiché, par exemple 56/135). Les étoiles apparaissent une à une avec un son ; la meilleure note de chaque chapitre est gardée et affichée sur la carte des chapitres (★★☆). Pas d'étoiles pour le tour complet ni le mode infini.
- **Menu :** le personnage choisi lève les bras pour saluer.
- **Missions et boutique :** les barres de progression des missions ont un fond (on voyait rien à 0 %) ; une tenue trop chère a son bouton « Acheter » grisé ; dans Paramètres, le bouton « Auto » indique le niveau réellement choisi (Basse, Moyenne ou Ultra).
- **Son d'interface :** chaque bouton (hors course) fait un petit « tok » de bois synthétisé.
- **Écran de chargement :** titre du jeu, barre de progression réelle (modèles chargés / total) et un conseil de jeu qui change toutes les 3 s (6 conseils FR/EN).
- **Application installable (site web) :** installation sur l'écran d'accueil depuis Paramètres et jeu jouable sans connexion après une première visite ; détails dans « Version autonome ».
- **Première partie :** tutoriel intégré à la course. Au premier obstacle de chaque type, le temps se fige presque, une flèche et un doigt animé montrent le geste (gauche/droite, saut, glissade, virage), et le jeu repart dès que le bon geste est fait. Chaque geste n'est montré qu'une fois ; les joueurs qui ont déjà avancé (plus de 3 km ou plus d'un chapitre fini) ne le voient pas.

### Culture

La collection « Trésors du Soleil Levant » compte 11 fiches, chacune avec un statut et une source. L'objet 3D de chaque fiche est déclaré comme création artistique.

Les trois fiches qui restaient « À confirmer » ont été vérifiées en ligne le 7 décembre 2026 et passent en « Fait vérifié » :

| Fiche | Ce qui est affirmé | Sources |
|---|---|---|
| Dimako | gîte d'étape sur la route du poste allemand de Doumé ; scierie fondée en 1947, devenue l'usine de contreplaqué de la SFID, fermée au début des années 2000 ; populations Bakoum et Pol, campements baka | Camerlex, « Dimako en bref » (2011) ; Africabib, « Dimako, ville de la SFID » |
| Mandjou | commune voisine de Bertoua I et II ; 17 097 habitants au recensement de 2005, dont 2 616 à Mandjou même | Wikipédia (d'après BUCREP 2005) ; OIDP Afrique |
| Ndélélé | arrondissement depuis 1962 (Ndélélé, Mindourou, Yola ; 65 villages, 8 campements baka) ; la rivière Bombette marque la frontière avec la Centrafrique ; sur la route Batouri (Kambélé) – Ngoura II – Ndélélé – Yola – Gari-Gombo – Yokadouma | Osidimbea ; 237infos (2025) ; Banque africaine de développement (projet routier) |

Deux sources ont été écartées : la page Wikipédia « Ndélélé » parle d'un village homonyme de la région du Nord, et le site dimako.cm était inaccessible (erreur de certificat). Une vérification par des référents locaux reste souhaitable, en particulier pour les dates.

La fiche de Bagofit Sun City affiche maintenant une **galerie des 8 photos du complexe**, avec légendes FR/EN et agrandissement au toucher.

### Biomes et ambiances

Le jeu compte 9 types de tronçons (voir ART_DIRECTION.md) et 5 ambiances lumineuses. Les contrôles routiers restent des points de passage avec une voie libre. Les poursuites décrites plus haut ont été ajoutées à la demande du commanditaire, sous une forme non violente. Les animaux ne sont jamais des ennemis et ne sont jamais blessés.

### Qualité graphique

Il y a quatre réglages : Auto, Basse, Moyenne et Ultra. Ils agissent sur les ombres, la résolution, le niveau de détail des formes, la densité du décor et du feuillage, le post-traitement et le nombre de particules. Une résolution dynamique s'ajoute si les images par seconde chutent.

Rendu revu dans le style de l'image de référence (jungle dense, latérite rouge, lumière chaude) :

- **Végétation en cartes de feuillage :** un atlas de feuilles peint par programme (feuillus, palmes de palmier à huile, bananier, fougère, herbes hautes, héliconias, lianes), avec transparence découpée, normales « en boule » pour un éclairage doux et balancement au vent dans le shader. Les bas-côtés reçoivent herbes hautes, fougères et héliconias.
- **Sols :** cartes de normales calculées à partir des textures (latérite, herbe, asphalte) ; latérite enrichie de traces de pneus, de zones humides et de graviers ; flaques qui reflètent le ciel.
- **Ciel :** nuages procéduraux animés, deux rangées de collines boisées à l'horizon, environnement de réflexion calculé à partir du ciel de chaque ambiance.
- **Post-traitement** (Moyenne et Ultra) : étalonnage chaud, saturation, vignettage ; halo lumineux (bloom) en Ultra seulement.
- **Caméra** plus proche et plus basse derrière le coureur, comme sur la référence.
- **HUD** en pastilles : étoile et score, repère et distance, pièces, bouton pause, badge de multiplicateur ×N.
- **Pièce du jeu :** emblème soleil, sans valeur faciale (l'ancienne pièce portait « 100 »). Les mentions FCFA et Ayos visibles sur l'image de référence n'ont pas été reprises.

Deuxième passe d'après la nouvelle image de référence (8 décembre 2026) :

- **Latérite** refaite en 1 024 px : rouge-brun plus profond, zones humides, ornières adoucies, gravillons avec ombre, feuilles mortes, herbe qui déborde sur les bords. Bas-côtés en terre sombre mêlée d'herbe et de feuilles.
- **Géants de la forêt** au bord de la piste : tronc épais, contreforts, mousse, fougères épiphytes, lianes, couronne qui surplombe la route. Les arbres moyens ont des couronnes plus fournies.
- **Lisière plus dense :** bananiers (souvent avec régime et fleur), héliconias, fougères.
- **Produits du terroir en décor :** paniers tressés d'ananas, de cabosses ou de bananes, caisses en bois sur l'accotement.
- **Arche en rondins** au-dessus de certaines pistes, avec lianes fleuries et chevrons peints ; l'enseigne porte le nom de l'étape et celui du jeu (aucun logo de lieu inventé).
- **Rais de lumière** dans la canopée (Moyenne et Ultra, sauf sous la pluie) ; brume verdâtre sous la forêt.
- **Flaques** plus sombres, avec reflets de feuillage et bord de boue irrégulier ; **éclaboussures** et bruit d'eau quand Junior court dedans.
- **Junior :** manches jaunes, sac sombre avec écusson « La Waka du Maka’a » et bande à chevrons (drapeau gardé en petit).
- **Caméra** encore plus proche et plus basse ; étalonnage un peu plus saturé et contrasté.
- **HUD :** logo du jeu en haut à gauche, intitulés « Score », « Distance », « Pièces » sur les pastilles ; badge ×N sous la pause.
- **Correction :** le « GO » du départ grossissait en s'effaçant ; il disparaît maintenant avec son propre style.

Troisième passe (8 décembre 2026, même image de référence) :

- **Taches de soleil** sur la piste, les bas-côtés et l'herbe : motif procédural en coordonnées monde qui dérive lentement, plus marqué en forêt et sur piste, presque absent en ville, sous la pluie ou dans la brume.
- **Ciel et lointain :** ciel plus bleu, brume bleu-vert sous la canopée, brouillard repoussé pour voir la forêt au loin ; murs de forêt fermés par un étage de sous-bois.
- **Lisière collée à la piste :** fougères, héliconias, herbes et buissons sur l'accotement (hors des voies de jeu), voûte de feuillage au-dessus des pistes.
- **Arbres :** couronnes plus pleines par-dessous (fini l'effet « soucoupe »), cœur plus clair.
- **Obstacles :** tronc couché moussu (écorce, mousse, fougères, lianes à fleurs rouges, racines arrachées) ; branche basse en vrai feuillage ; rocher moussu.
- **Junior :** caméra plus proche (il occupe une plus grande part de l'écran), grand sac à dos, semelles sombres.
- **HUD** calqué sur la référence : logo dessiné (soleil, coureur), bandeau sombre translucide à liseré doré avec Score et Distance côte à côte, pièces à part, pause carrée, badge ×N rond orange.
- **Pièces** avec un léger éclat doré (halo en Ultra).

Quatrième passe (8 décembre 2026) : **modèles 3D intégrés** (paquet produit dans une autre discussion, détaillé dans ASSETS.md) :

- **Chargement :** `js/assets.js` charge les glTF (`models/*.gltf.json`, données en base64 car l'hébergement refuse les `.glb`) pendant l'écran « Préparation de la route ». Basse : Junior seul ; Moyenne : Junior et décor en version allégée (LOD1 pour l'arbre géant, le palmier et le cacaoyer) ; Ultra : versions complètes. Si un fichier manque ou si le chargement dépasse 15 s, le jeu démarre avec les formes procédurales et bascule sur les modèles dès qu'ils arrivent. `?nomodels` dans l'adresse force les formes procédurales (test du repli).
- **Junior :** maillage skinné (11 558 triangles, 23 os) piloté par un `AnimationMixer` : attente, course (cadence réglée sur la vitesse, comme avant), saut, glissade, virages gauche et droite, trébuchement, chute assise (figée sur la dernière image), célébration ; fondus de 0,08 à 0,25 s. Les bruits de pas suivent la foulée du modèle. Les tenues de la boutique recolorent l'atlas du modèle (motif du t-shirt, manches, short, sac). Les poursuivants utilisent le même modèle en tenue générique (chemise, short, chaussettes et bandeau recolorés, sac et pans du bandeau masqués, casquette ou chapeau de brousse ajoutés).
- **Décor :** arbre géant à contreforts, palmier à huile, bananier, héliconia, fougère, cacaoyer, paniers (ananas, cabosses, bananes), caisse et pile de caisses : un `InstancedMesh` par primitive et par modèle dans chaque tronçon. Les héliconias, fougères et bananiers éloignés de la piste restent en cartes procédurales (beaucoup moins de triangles). En plantation, seul le premier rang est en modèles.
- **Obstacles et ouvrages :** tronc couché moussu (10 m, 0,88 m de haut) à la place du tronc procédural ; arche en rondins avec le nom de l'étape posé sur son panneau vierge ; modules de pont en bois (6 m, étirés pour couvrir la rivière) quand le tablier n'a pas de trou ; planches PBR (couleur, relief, rugosité) sur les ponts en bois en Moyenne et Ultra.
- **Gardé procédural :** murs de forêt lointains, arbres moyens, maisons, véhicules, animaux, Bagofit Sun City, le panneau directionnel (le modèle `signpost` n'est pas utilisé : le carrefour a déjà son panneau texte), les textures boue, écorce et mousse (pas de surface du jeu qui en ait l'usage avec des UV), et la latérite PBR (la texture du jeu, réglée sur la référence, a été gardée).
- **Charge mesurée** (triangles par image, ombres comprises, relevé du moteur sur 3 chapitres, valeurs qui varient avec le tirage du décor) : Ultra 1,1 à 1,8 million avec modèles contre 1,0 à 1,1 sans ; Moyenne 0,4 à 0,9 million avec modèles contre 0,4 à 0,9 sans. Appels de dessin : 85 à 270 avec modèles contre 200 à 330 sans (l'instanciation en fait économiser). Les images par seconde sur téléphone ne sont toujours **pas mesurées**.

Cinquième passe (8 décembre 2026, demande du commanditaire) :

- **Nom :** le jeu s'appelle désormais « La Waka du Maka’a » (titre de la page, logos du menu et du HUD, arches, écusson du sac). L'apostrophe est typographique (’).
- **Vitesse progressive :** l'accélération au fil du chapitre est un peu plus forte, et chaque chapitre part un peu plus vite que le précédent. Formule (m/s, `prog` = part du chapitre parcourue, de 0 à 1) : chapitres `min(23,5 ; 11,5 + 0,7 × (chapitre − 1) + 4 × prog)` ; mode sans fin `min(27 ; 12 + 0,0045 × distance)`. Chapitre 0 (visite) inchangé : 10 à 12 m/s.
- **Vue plus large :** nouveau réglage Paramètres → Caméra : « Large (voir loin) », par défaut, ou « Proche » (l'ancienne vue). En vue large, la caméra recule de 1,25 m (1,5 m en portrait), monte de 0,85 m (1,05 m en portrait), vise 16 m devant le coureur au lieu de 9, et le champ de vision gagne 3°. Les obstacles sont lisibles plus tôt ; le coureur reste assez grand à l'écran.
- **Choix du personnage** sur l'écran d'accueil (rangée de 5 boutons au-dessus de « Jouer », mémorisé sur l'appareil) : Junior (par défaut, tenues de la boutique), Oumarou, Ndoumbe, Sembong, Kamdem. Les quatre nouveaux partagent le corps et les animations de Junior ; leur costume est fait d'une recoloration de l'atlas (motif du haut, manches, short, chaussures), d'une robe skinnée sur le squelette (elle suit les hanches et les cuisses) et d'accessoires accrochés aux os. Voir ART_DIRECTION.md §4 pour les costumes et leurs limites. Les tenues de la boutique ne s'appliquent qu'à Junior. Le message d'échec reprend le nom du personnage choisi.

Sixième passe (8 décembre 2026, demande du commanditaire) :

- **Décor qui encombrait la piste sans effet :** un balayage automatique de la géométrie (tout ce qui se trouve entre 0,1 et 2,4 m de haut sur les voies de course, chapitres 0 à 10, qualités Basse, Moyenne et Ultra) a trouvé trois causes, corrigées :
  - au chapitre 0 (visite de Bagofit), le décor d'une étape (palmiers, bâtiment des paillotes, bungalow) débordait sur la route d'une étape voisine : on le traversait ;
  - sur les ponts, les rochers de la rivière étaient posés au niveau du tablier au lieu de l'eau (3,2 m plus bas) : ils dépassaient du pont ;
  - dans les ravins, les éboulis flottaient au niveau de la piste au lieu du fond.
  - Garde-fou général : un objet de décor construit par `js/props.js` (arbre, buisson, panier…) est retiré en entier s'il empiète sur la chaussée d'un autre tronçon ; une pièce posée directement (mur, poteau) est retirée seule, en dernier recours (`guarded` dans `js/kit.js`, `roadGuard` dans `js/world.js`). Le tronçon suivant, pas encore construit, est pris en compte sur ses 70 premiers mètres. Après correction, il ne reste sur les voies que les obstacles du jeu, les pièces, les bonus et les rais de lumière (effet lumineux sans volume). Les flaques restent : elles sont au sol et font seulement des éclaboussures.
- **Bonus plus puissants :** voir Gameplay ci-dessus (5 bonus, effets visibles).

Septième passe (8 décembre 2026, demande du commanditaire) :

- **Chrono :** affiché en permanence dans le HUD (m:ss.d ; en portrait il passe sous le logo). Il ne tourne que pendant la course (pas pendant le compte à rebours, la chute ou la pause). Il s'affiche aussi sur les écrans d'échec et d'arrivée.
- **Classement des chronos** (menu → Classement), par parcours : tour complet ou chapitres 1 à 10 (pas l'entraînement ni le mode infini). Un temps n'est enregistré qu'à l'arrivée.
  - **Sur cet appareil :** les 15 meilleurs temps de chaque parcours, avec pseudo et personnage. Plusieurs joueurs peuvent se relayer sur un même téléphone ou PC, chacun avec son pseudo.
  - **Pseudo :** demandé à l'écran d'arrivée et modifiable dans le classement (18 caractères, caractères de balisage retirés). Un avertissement dit qu'il est visible des autres joueurs et conseille de ne pas mettre son nom complet. Sans pseudo, le temps reste local sous « Joueur ».
  - **Tous les joueurs (partagé) :** chaque joueur a un document à son identifiant dans la base de l'artefact (`times/<id>`) : pseudo et meilleur temps par parcours. Tout le monde lit, chacun n'écrit que le sien. Le jeu relit le document avant d'écrire, garde le meilleur temps et n'écrase rien sans lecture fraîche. Les valeurs lues sont vérifiées (types, bornes de 10 s à 10 h) et affichées en texte échappé.
  - **Limite importante :** la plateforme ne donne la base et l'identifiant joueur qu'aux personnes connectées à Claude qui ont accès à la page (organisation du propriétaire, invités). Les visiteurs du lien public sans compte, ou hors de ce cercle, voient seulement le classement de leur appareil, avec un message qui l'explique. Pour un vrai classement mondial ouvert à tous, il faudrait un service externe (base hébergée et anti-triche), à décider avec le commanditaire.
  - Pas d'anti-triche : un chrono est calculé dans le navigateur du joueur.
- **Mode « Tour complet »** (bouton rouge sous « Jouer », aussi dans Chapitres) : départ de Bagofit Sun City, puis les 10 étapes enchaînées jusqu'à Yokadouma, soit environ 10,3 km. Chaque ville d'étape est un point de passage : bannière avec le temps de passage, +1 000 points, confettis, et la course continue. La vitesse et la difficulté suivent l'étape en cours, et l'ambiance (matin, brume, pluie, couchant) change à chaque étape. Les trésors pas encore trouvés apparaissent dans leur étape. À Yokadouma, la course s'arrête sur « Yokadouma, ville de l'éléphant ! » et l'écran d'arrivée donne le temps total et les 10 temps de passage. Finir le tour valide les 10 chapitres. Le robot de test le termine en 9 min 15 s de temps de jeu.
- **Yokadouma, ville de l'éléphant :** une statue d'éléphant stylisée sur socle et un panneau « Yokadouma, ville de l'éléphant » se dressent avant le portique d'arrivée, sur une petite place dégagée. La ville a bien un monument de l'éléphant (réhabilité par la commune, d'après Cameroon Tribune), mais nous n'en avions pas de photo : la statue du jeu l'évoque sans le reproduire. Une photo permettrait de s'en rapprocher.
- **Meute de gorilles :** sur les étapes (pas à l'entraînement), le premier faux pas lâche trois gorilles des plaines de l'Ouest (un dos argenté et deux plus petits) qui surgissent derrière le coureur, en galop sur les phalanges, de part et d'autre de la route pour ne pas cacher la piste. Une bannière prévient, une jauge rouge « Gorilles : pas de faux pas ! » se vide en 10 s et la caméra recule un peu.
  - Second faux pas avant la fin de la jauge : la meute rattrape le coureur et l'encercle, assise, sans contact. Écran « Encerclé par les gorilles », avec un message bienveillant et un conseil.
  - Sinon, au bout de 10 s, la meute ralentit et retourne en forêt. Le turbo, la bitter kola et l'arrivée en ville la font aussi renoncer.
  - Un message, affiché une fois, rappelle que le gorille des plaines de l'Ouest vit dans les forêts de l'Est (Lobéké, Boumba-Bek), qu'il est en danger critique et protégé, et que dans la vraie vie on garde ses distances.
  - C'est une **fiction de jeu** : en réalité, les gorilles ne poursuivent pas les humains de cette façon. Aucun animal n'est blessé. Bruitage synthétisé (battements de poitrine, grognement).
- **Asafor remplace Junior.** **Tenues d'homme :** les 5 personnages portent maintenant une tenue d'homme de leur aire culturelle, sur pantalon, avec manches larges et sandales en cuir (voir ART_DIRECTION.md §4). La boutique garde les tenues de sport en option ; « Tenue traditionnelle » est la tenue par défaut. Les sauvegardes existantes passent automatiquement de Junior à Asafor.

Écarts qui restent avec l'image de référence : c'est une illustration peinte, pas une capture de jeu. Elle a une lumière volumétrique réelle, des textures photo, un personnage sculpté et des reflets exacts dans les flaques. Le jeu reste en 3D procédurale temps réel : formes plus simples, feuillage en cartes, reflets approximatifs. Pour s'en approcher davantage, il faut de vrais assets (voir §6).

### Accessibilité

L'interface est en FR/EN, respecte les zones sûres, a de grandes cibles tactiles et permet de couper les secousses de caméra.

### Son

**Neuvième passe (9 décembre 2026) : une musique par personnage.** La musique joue maintenant dès l'écran d'accueil (au premier appui, car les navigateurs bloquent le son avant un geste) et en course. Son style dépend du personnage choisi :

| Personnage | Style joué | Ce qui est programmé |
|---|---|---|
| Sembong (Est, Maka) | Est, traits baka (inchangé) | voix en tuilage, percussions d'eau, harpe, sanza, 12/8 |
| Ndoumbe (Sawa) | makossa | grille de 16 doubles-croches, basse syncopée, guitares en arpèges, batterie, cuivres, accords do/fa/sol/fa |
| Kamdem (Ouest) | ben skin | doubles-croches balancées, riff pentatonique en ré mineur, grosse caisse et caisse claire, sifflet |
| Asafor (Nord-Ouest) | njang | 12/8, deux balafons qui s'imbriquent, hochet, cloche agogo, tambours, voix en appel et réponse |
| Oumarou (Septentrion) | Sahel | 12/8, ostinato de luth, tambour d'aisselle, calebasse, claquements de mains, phrases de hautbois |

Ce sont des **compositions originales dans le style** de chaque région, pas les morceaux cultes eux-mêmes : ces titres sont protégés et leur reprise, même réinterprétée, demande l'accord des ayants droit. Pour écouter un vrai titre, « Ma musique » accepte maintenant **un fichier par personnage** (gardé sur l'appareil seulement). L'ancien fichier unique reste utilisé pour les personnages sans fichier propre. La description de chaque personnage à l'accueil indique le style joué.


Tout le son est synthétisé par le code (Web Audio). Il n'y a **aucun fichier audio tiers**.

La musique est une composition originale qui s'inspire de traits généraux des musiques de l'Est du Cameroun et des Baka, en 12/8 :

- **voix** synthétiques en tuilage (une voix lance, l'autre répond dans les silences), avec des sauts de registre qui évoquent le yodel ;
- **percussions d'eau** (frappes creuses et claquées, à la manière du liquindi) ;
- **harpe** pincée pour la basse, **sanza** pour l'ostinato, baguettes et hochet pour la cloche rythmique.

Elle a trois climats : calme (menu : harpe et voix), route (sanza, eau, voix) et forêt (polyphonie plus dense). Elle s'accélère et s'étoffe avec l'intensité de la course.

**Ce qui n'est pas repris :** aucun enregistrement, mélodie, parole ou arrangement de Paténgué, de Niara la Biss ni d'aucun autre artiste. Leurs morceaux ne peuvent entrer dans le jeu qu'avec leur accord écrit (licence de synchronisation et droits gérés par la SONACAM ou leur éditeur). Si cet accord est obtenu, le moteur peut lire des fichiers audio fournis à la place de la musique synthétique. Une voix synthétique reste loin d'un vrai chœur baka : la meilleure suite serait d'enregistrer des musiciens de la région, rémunérés et crédités.

Bruitages ajoutés : sifflet du poursuivant, ramassage d'un produit (deux notes de sanza), éclaboussure dans les flaques.

**« Ma musique » (Paramètres) :** le joueur peut choisir un fichier audio sur son appareil. Il est gardé dans le navigateur (IndexedDB), lu en boucle à la place de la musique synthétique, et n'est jamais envoyé ni ajouté au jeu publié. Il peut revenir à la musique du jeu ou retirer le fichier.

**Morceau demandé le 8 décembre 2026 :** la vidéo YouTube transmise (« Paul BIYA #musique #pygmée #baka », chaîne Christian FIFION, novembre 2025) n'a **pas** été intégrée. Deux raisons :

- **Droits :** l'enregistrement et la composition appartiennent à leurs auteurs. La version instrumentale est protégée elle aussi, et un téléchargement depuis YouTube n'en donne aucun droit.
- **Contenu :** les paroles font l'éloge d'un dirigeant et d'un parti politique. Les mettre dans le jeu l'associerait, ainsi que Bagofit Sun City, à une campagne politique.

Pour l'utiliser officiellement, il faut l'accord écrit des ayants droit, de préférence pour l'instrumental. Il suffit ensuite de déposer le fichier dans `assets/music/` et d'indiquer son chemin dans `MUSIC_FILE` (js/data.js). En attendant, « Ma musique » permet d'écouter un fichier qu'on possède sur son propre appareil.

### Version autonome (PC et hébergement hors de Claude)

Demandée le 9 décembre 2026 pour les joueurs qui n'ont pas Claude. `node outils/build_pc.mjs <node_modules>` (il faut `three@0.170.0` et `esbuild` dans ce dossier) produit `dist/La-Waka-du-Makaa/` et `dist/La-Waka-du-Makaa-PC.zip` (7,6 Mo) :

- le code et Three.js sont regroupés en un script classique `js/jeu.js`, car un navigateur refuse les modules ES ouverts depuis un fichier local ;
- les 19 modèles glTF et les textures des ponts sont embarqués dans `js/modeles.js` (`window.WAKA_MODELS`, `window.WAKA_TEX`) ; `assets.js` et `world.js` les utilisent quand ils existent, sinon ils chargent les fichiers comme avant ;
- les polices Lilita One et Nunito (licence OFL) sont embarquées : le jeu ne fait plus aucune requête réseau ;
- `LISEZ-MOI.txt` explique le lancement par double-clic et le dépôt sur itch.io, Netlify Drop ou GitHub Pages.

**Mise en ligne (9 décembre 2026) :** le dossier est publié sur GitHub Pages, dans le dépôt public du commanditaire (branche `gh-pages`, adresse dans `outils/site.json`). Pour mettre à jour : relancer le script, copier `dist/La-Waka-du-Makaa/` dans le dépôt, pousser `main` et `gh-pages`. Le projet complet (code, modèles, outils de construction) est sauvegardé dans la branche `source` du même dépôt : c'est la seule copie des outils de `outils/`, qui ne sont pas dans l'artefact.

**Aperçu de partage :** balises Open Graph et Twitter (titre, description, image 1200×630 `apercu.jpg` rendue depuis le jeu), icônes 48, 180 et 512 px. L'adresse du site vient de `outils/site.json`.

**Application installable et jeu hors connexion (site web) :** le script ajoute un manifeste (`manifest.webmanifest` : nom, icônes 192 et 512 px, plein écran, couleurs du jeu) et un service worker `sw.js`. À la première visite, celui-ci garde la page, `js/jeu.js` et `js/modeles.js` (8 Mo) en cache : les visites suivantes se chargent depuis le téléphone, et le jeu reste jouable sans connexion (seul le classement commun en demande une). Les deux scripts portent l'empreinte de leur contenu (`?v=…`) : une mise à jour ne mélange jamais l'ancienne et la nouvelle version, et l'ancien cache est effacé. La page est demandée au réseau d'abord (au plus 5 s, puis le cache). Les requêtes vers d'autres sites (Firebase) ne passent jamais par le cache. Sur les navigateurs qui le permettent (Chrome, Edge, Samsung Internet sur Android et PC), Paramètres affiche « Installer le jeu » : le jeu s'ajoute à l'écran d'accueil et s'ouvre en plein écran comme une application. Sur iPhone, l'ajout se fait par le menu Partager de Safari (« Sur l'écran d'accueil »). Rien de tout cela ne s'active en ouvrant le fichier depuis le disque, ni dans l'artefact Claude.

**Classement commun hors de Claude :** si `outils/site.json` contient une configuration Firebase (`apiKey`, `projectId`, identifiants publics par nature), la page reçoit `window.WAKA_FB` et `ranking.js` utilise Firebase par son API REST, sans bibliothèque :

- chaque joueur reçoit un compte anonyme (Firebase Authentication), gardé dans le navigateur ;
- il n'écrit que son propre document `times/<uid>`, de même forme que dans l'artefact : `{ n, b: { parcours: { t, c, at } } }` ;
- l'affichage lit les 50 meilleurs du parcours choisi (requête triée sur `b.<parcours>.t`) ;
- les règles `outils/firestore.rules` refusent tout le reste : écriture chez un autre joueur, sans compte, pseudo vide ou de plus de 18 caractères, chrono hors de 10 s à 10 h ou non numérique, parcours inconnu, champ en trop, suppression, autre collection.

Sans configuration, la version web garde le classement de l'appareil. Dans l'artefact Claude, rien ne change : la base de l'artefact reste utilisée.

## 3. Tests effectués

Les tests ont été faits en navigateur Chromium sans écran (Playwright, rendu logiciel SwiftShader) :

- **Chargement :** le jeu arrive au menu sans erreur JavaScript, en portrait 390×844 et 430×860 et en paysage 1280×720.
- **Écrans :** captures de tous les écrans (accueil, chapitres, missions, trésors, fiche, boutique, classement, paramètres) en FR et en EN.
- **Intro :** captures image par image de la séquence d'ouverture.
- **Simulation automatique :** un robot joue en temps simulé (pas de 1/60 s), avec les mêmes fonctions de mise à jour que le jeu. Passe du 7 décembre 2026, sur les 10 chapitres (qualité Basse) :
  - 8 chapitres sur 10 sont allés jusqu'à l'écran d'arrivée du premier coup ; les 2 autres (Batouri, Yokadouma) ont fini au cours de nouveaux essais ;
  - les échecs venaient du robot : deux tas de caisses côte à côte laissaient une voie libre, mais il n'en regardait qu'un. Il a été corrigé. Il lui arrive encore de rater un enchaînement serré ; à chaque fois, une voie restait libre ;
  - les 11 trésors sont ramassés ;
  - aucune erreur JavaScript.
- **Passe du 7 décembre 2026 (deuxième) :**
  - chapitre 0 joué en entier par le robot jusqu'au panneau de sortie (690 m, 9 virages, aucun obstacle touché) ; captures de chaque espace ;
  - chapitres 1 à 10 joués 50 à 100 s chacun : poursuites déclenchées et terminées (policier et écogarde), vipères, pangolins, servals, Saviem, bus et grumiers placés, cabosse de cacao ramassée ; aucune erreur JavaScript ;
  - musique : rendu hors ligne de 20 s pour chaque climat, sans erreur ni saturation (crête 0,27 à 0,48) ;
  - bogues corrigés : poursuite qui continuait sur le tronçon d'arrivée, poursuivant qui masquait Junior à l'écran (décalé sur le côté, caméra relevée), consigne manquante au panneau de sortie.
- **Passe du 8 décembre 2026 (troisième passe graphique) :** chapitres 0 à 10 joués par le robot ; 9 sur 11 jusqu'à l'arrivée au premier essai, les 2 autres (chapitres 8 et 10) au second, les deux échecs venant du robot (pangolin touché pendant une poursuite, taxi mal évité) ; aucune erreur JavaScript ; captures Ultra et Basse comparées à la référence.
- **Passe du 8 décembre 2026 :**
  - chapitres 0 à 10 joués par le robot (qualité Basse) : les 11 vont jusqu'à l'arrivée du premier coup, aucune erreur JavaScript ;
  - captures en Ultra et Moyenne (portrait 430×860 et 390×844, paysage 1280×720) des pistes, de la forêt, du pont, de l'arche et des flaques, comparées à l'image de référence ;
  - « Ma musique » : choix d'un fichier, lecture, conservation après rechargement, retour à la musique du jeu, retrait ;
  - bogues corrigés : fin de ligne de code commentée par erreur (le jeu ne démarrait plus, vu aussitôt au test), valeurs du HUD tronquées en 390 px, « GO » qui grossissait en s'effaçant.
- **Passe du 8 décembre 2026 (modèles 3D) :**
  - chapitres 0 à 10 joués par le robot avec les modèles (0 à 5 en Moyenne, 6 à 10 en Ultra) : les 11 vont jusqu'à l'arrivée du premier coup, aucune erreur JavaScript ;
  - captures : Junior au menu et en course (paysage 1280×720, portrait 430×860 et 390×844), saut, glissade, chute, tenue « Chemise wax », écogarde en tenue générique, arche avec le nom de l'étape, pont en bois en modules, tronc moussu, plantation de bananiers ;
  - qualité Basse (Junior modélisé, décor procédural) et repli `?nomodels` (tout procédural) : chargement et course sans erreur ;
  - empreintes SHA-256 des fichiers copiés identiques à celles de l'artefact des modèles ;
  - bogue corrigé : texte de l'arche à l'envers (convention d'UV du glTF).
- **Passe du 8 décembre 2026 (personnages, vitesse, caméra) :**
  - chapitres 0 à 10 joués par le robot en Moyenne avec la nouvelle vitesse : les 11 vont jusqu'à l'arrivée du premier coup (641 à 1 130 m), aucune erreur JavaScript ;
  - captures des 5 personnages au menu (paysage 1280×720) et en course, saut et chute (Oumarou, Ndoumbe, Kamdem) ;
  - bogues corrigés : bretelles du sac visibles sur les costumes, coureur caché derrière le menu à droite, nom « Kamdem » tronqué, coureur trop petit dans la première version de la vue large.
- **Passe du 8 décembre 2026 (chrono, tour complet, gorilles, tenues) :**
  - meute de gorilles : premier faux pas → poursuite, retour en forêt au bout de 10 s sans second faux pas, capture sur un second faux pas dans les 10 s (écran « Encerclé par les gorilles ») ; captures de la poursuite et de l'encerclement ; bogue corrigé : les gorilles, trop grands et trop près de la caméra, cachaient la route ;
  - tour complet joué en entier par le robot (invulnérable, virages automatiques) : 10 points de passage, arrivée à Yokadouma en 9 min 15,6 s de temps de jeu, écran d'arrivée avec temps de passage, temps enregistré dans le classement ; pseudo « Paco <b> » nettoyé en « Paco b » ;
  - classement : affichage du classement local ; hors de la plateforme Claude, message « classement partagé indisponible » (le classement partagé lui-même n'a pas pu être testé ici, il ne fonctionne que dans l'artefact publié) ;
  - statue de l'éléphant : bogue trouvé (ligne commentée par erreur, la statue n'était pas ajoutée) puis place dégagée pour qu'aucune maison ne la cache ;
  - HUD en portrait 390×844 : bogue corrigé (les valeurs étaient tronquées avec la 3ᵉ pastille, le chrono passe sous le logo) ;
  - captures des 5 tenues au menu ;
  - chapitres 0 à 10 joués par le robot (qualité Basse, gorilles actifs) : les 11 vont jusqu'à l'arrivée du premier coup ; mode infini : 6,5 km enchaînés sans erreur ; aucune erreur JavaScript.
- **Passe du 8 décembre 2026 (décor dégagé, bonus renforcés) :**
  - balayage géométrique des voies de course (chapitres 0 à 10, Basse, Moyenne, Ultra) : avant correction, palmiers et bâtiments sur la route au chapitre 0, rochers à travers les ponts, éboulis flottant dans les ravins ; après correction, plus rien d'autre sur les voies que les obstacles du jeu, les pièces, les bonus et les rais de lumière ;
  - bonus testés en course : avec l'aimant, 29 pièces en 10 s contre 6 sans ; avec le masque, 334 m sans rien esquiver et sans chute (un choc absorbé) ; turbo de 5 s sans aucune commande : virage pris seul, 26 m/s, pas de chute ; sandales : saut de 3,62 m (1,65 m sans), 0,97 s en l'air ; captures des effets (anneaux, bulle, halo) et de la boutique ;
  - chapitres 0 à 10 joués par le robot en Moyenne : 10 sur 11 jusqu'à l'arrivée au premier essai ; le chapitre 10 a échoué une fois (choc contre un véhicule à 112 m, erreur du robot), puis est allé deux fois jusqu'à l'arrivée ; aucune erreur JavaScript.
- **Passe du 9 décembre 2026 (tenues d'après photos, musiques régionales) :**
  - captures des 5 tenues de face (caméra de test `cam()`) et de dos en course, comparées aux photos fournies ; bogue corrigé : modèle tourné vers +Z, d'où devant de buste, colliers, nœud de ceinture, insigne et voile placés dans le dos ;
  - musique : rendu hors ligne de 16 s pour chaque style, au menu et en course : aucune erreur, pas de saturation (crête 0,19 à 0,56), pas de valeur NaN ; spectres et densités de frappes différents d'un style à l'autre ;
  - menu : contexte audio démarré au premier clic, style changé aussitôt à chaque choix de personnage ;
  - « Ma musique » par personnage : fichier choisi pour Ndoumbe, gardé après rechargement, absent pour Kamdem, retiré sans toucher aux autres ;
  - chapitres 0, 2, 5, 8 et 10 joués par le robot : tous jusqu'à l'arrivée, aucune erreur JavaScript.
- **Version autonome (9 décembre 2026) :** ouverte depuis le fichier local (`file://`) dans Chromium avec tout accès réseau coupé : menu, polices, 15 modèles chargés sans échec, course de 557 m au chapitre 4 sans erreur JavaScript ; aucune requête réseau. Firefox et Safari n'ont pas été testés.
- **Classement commun web (9 décembre 2026) :** avec les émulateurs officiels Firebase (Firestore et Authentication) :
  - règles : 16 cas vérifiés (écritures valides acceptées ; écriture chez un autre, sans compte, pseudo trop long ou vide, chrono de 5 s ou en texte, parcours inconnu, champ en trop, autre collection et suppression refusés ; lecture libre ; requête de classement triée) ;
  - jeu : version web construite avec une configuration de test, chapitre 1 joué jusqu'à l'arrivée par le robot avec le pseudo « Testeur », chrono envoyé (compte anonyme, lecture, écriture), puis affiché dans « Tous les joueurs (partagé) » ; tour complet affiché trié ; aucune erreur JavaScript ;
  - version Claude : chemin de la base de l'artefact vérifié avec une base simulée (écriture du meilleur chrono, pas de réécriture pour un chrono moins bon, lecture triée).
  Le vrai projet Firebase n'a pas encore été testé : il n'existe pas encore.
- **Passe de nuit (9 décembre 2026) :**
  - HUD en 390×844 : plus aucune valeur tronquée ; frôlements comptés ; pièces volantes créées ;
  - cadeau du jour : réclamation, ajout à la banque et série vérifiés ;
  - tutoriel : déclenché par le robot pour le virage, le saut et le changement de voie, temps figé en jeu réel ; l'étape glissade n'apparaît que si un obstacle haut se présente, elle peut donc se terminer sur une course suivante ;
  - mot du jour : 4 courses de suite, lettres W, A, K, A ramassées dans l'ordre, compteur sauvegardé ; la prime de 300 pièces n'a pas été vérifiée séparément ;
  - écran de fin capturé sans message parasite ; menu capturé ;
  - chapitres 1, 4 et 9 joués par le robot jusqu'à l'arrivée ; aucune erreur JavaScript ;
  - record en course : meilleur score fixé à 600, bannière et compteur en or au passage, remis à zéro à la course suivante ;
  - qualité Auto : en rendu logiciel (très lent), passage de Moyenne à Basse à la course suivante, message affiché ;
  - chapitres 0, 3, 6 et 10 joués par le robot en Moyenne après ces changements : aucune chute, aucune erreur JavaScript ;
  - son des pièces : 75 pièces sur 30 s, hauteurs relevées (0, 2, 4, 7, 9, 12 puis retour à 0 après une pause) ;
  - barre « plus que N points » : 726 points pour un record de 3 000, barre à 24 % ;
  - sol aux carrefours : test par lancers de rayons ci-dessus, et captures comparées à graine aléatoire fixe ;
  - étoiles : chapitre 1 joué par le robot (invulnérable, donc sans faux pas) : 2 étoiles sur 3, 56 pièces sur 135 ; note gardée et visible sur la carte ;
  - son d'interface : 3 boutons du menu pressés, 3 sons joués ;
  - écran de chargement : capturé pendant un chargement ralenti (barre à 33 %, conseil affiché), masqué à l'arrivée au menu ;
  - régression finale : chapitres 0, 2, 4, 6, 8, 10 joués par le robot ; 2 courses finies contre un obstacle plein (chapitres 6 et 10), non reproduites sur 12 essais instrumentés. Comparaison à même robot avec la version d'avant la nuit (chapitres 6, 8, 10, 4 courses chacun) : 1 choc sur 12 avant, 0 sur 12 après ; pas de signe de régression, ce sont des erreurs d'esquive du robot ;
  - site public (GitHub Pages) ouvert dans le navigateur de test : menu atteint, course de 213 m, aucune erreur JavaScript ;
  - application installable : site construit servi en local, Chrome de test : aucune erreur d'installabilité ni de manifeste, 5 fichiers en cache ; navigateur passé hors ligne puis page rechargée : menu atteint et course jouée (87 m en 10 s simulées), aucune erreur JavaScript. Bouton « Installer » : affiché quand le navigateur propose l'installation, il ouvre l'invite puis disparaît (invite simulée, Chrome sans écran ne la déclenche pas). Même test refait sur le site public après déploiement : mêmes résultats ;
  - menu capturé en 360×640, 390×844, 412×915, 1024×768 et 1280×720 ; passage du menu à la course : décalage d'image bien retiré ;
  - chapitres 2, 5 et 7 joués par le robot jusqu'au bout ; au chapitre 8, 2 courses sur 16 finies contre un obstacle plein (erreur d'esquive déjà rencontrée avec ce robot), non reproduit sur 7 essais instrumentés ; aucune erreur JavaScript ;
  - version web reconstruite et redéployée.
- **Bagofit Sun City :** captures de l'intro image par image et de la course le long du complexe, en Moyenne et Ultra.
- **Galerie :** ouverture de la fiche, agrandissement d'une photo et fermeture (Échap), en FR et en EN.
- **Bogues trouvés et corrigés grâce à ces tests :**
  - boucle infinie au tirage des missions du jour (dépassement de précision du générateur aléatoire) ;
  - trésor parfois caché derrière un obstacle (il est maintenant placé dans une voie libre) ;
  - obstacle trop proche de la sortie d'un virage aux vitesses élevées ;
  - fuite mémoire des géométries et textures temporaires ;
  - plusieurs défauts visuels : semelle, teinte du sol, cadrage du menu, bâtiments tournés dos à la route.

**Non mesuré :** les performances sur un vrai téléphone. Le rendu logiciel du serveur de test (environ 2 images/s) ne dit rien d'un appareil réel. Aucune valeur d'images par seconde n'est donc annoncée. À faire : profiler sur un Android d'entrée de gamme (par exemple 3 Go de RAM) et un milieu de gamme, avec l'affichage des FPS intégré (Paramètres → Afficher les FPS).

Le crochet de test automatisé ne s'active qu'avec `?qa` dans l'adresse.

## 4. Limites honnêtes

1. **Personnage :** les 5 coureurs partagent le même corps et le même visage ; les robes traversent un peu les jambes en pleine foulée ; les tenues suivent les photos fournies mais les motifs sont redessinés et simplifiés (ART_DIRECTION.md §4). Les musiques régionales sont synthétisées : elles évoquent un style, elles ne remplacent pas des musiciens. Le coureur est un modèle skinné animé (Blender → glTF), produit par script : visage simple, mains en moufles, vêtements rigides, légères interpénétrations dans la célébration et la glissade, pas de capture de mouvement. Le modèle procédural reste en secours.
2. **Décor :** les éléments proches de la piste sont des modèles glTF ; le lointain, les maisons, les véhicules et le complexe restent procéduraux. Les textures des modèles sont générées par programme (les bibliothèques CC0 étaient inaccessibles depuis l'environnement de production) : pas de texture scannée ni de photogrammétrie. La végétation modélisée ne bouge pas au vent (le feuillage procédural, lui, se balance).
3. **Bagofit Sun City :** le complexe est reconstitué d'après les 8 photos fournies (voir ART_DIRECTION.md §7). C'est une interprétation, pas un relevé : les distances, le nombre de bâtiments et les détails des toitures sont approximatifs, et les parties que les photos ne montrent pas sont imaginées. Aucun logo officiel n'a été fourni : aucun n'est inventé.
4. **Faits culturels :** toutes les fiches sont sourcées en ligne ; une relecture par des référents locaux reste souhaitable.
5. **Feuillage :** les feuilles sont peintes par programme, pas photographiées. C'est plus proche de la référence qu'avant, mais pas encore au niveau d'un atlas d'artiste.
6. **Classement :** dans l'artefact, le classement partagé ne fonctionne que pour les personnes connectées à Claude qui ont accès à la page. Sur le site web, il passe par Firebase une fois le projet créé. Pas d'anti-triche : les règles refusent les valeurs absurdes, mais un joueur habile peut envoyer un faux chrono plausible ou créer plusieurs comptes anonymes.
7. **Dépendances :** la police et Three.js sont chargés depuis des CDN publics (Google Fonts, jsDelivr). Hors ligne, le jeu ne démarre pas. Pour une application, il faudra les embarquer.

## 5. Moteur : garder Three.js ou passer à Unity ?

| Critère | Three.js (actuel) | Unity URP |
|---|---|---|
| Diffusion | lien web immédiat, aucune installation | APK / IPA via les stores |
| Rendu haut de gamme mobile | possible mais tout est à écrire (LOD, occlusion, lumière précalculée) | outils intégrés : lightmaps, LOD, Shader Graph, VFX, profiler |
| Personnage skinné et animations | glTF + AnimationMixer, faisable | Mecanim, retargeting, blend trees : beaucoup plus confortable |
| Performance Android d'entrée de gamme | limitée par WebGL et le navigateur | meilleure (Vulkan / GLES natifs, IL2CPP) |
| Pipeline d'assets | glTF uniquement | FBX, glTF, Addressables, compression ASTC |
| Coût | gratuit, open source | gratuit jusqu'au seuil de revenus Unity Personal, à vérifier selon la licence en vigueur |

**Recommandation :**

- **Garder Three.js** pour la démo jouable, les tests de gameplay, la promotion et une version web légère.
- **Pour l'application mobile « premium »**, ouvrir un projet **Unity URP** en reprenant la conception actuelle, qui se transpose directement : données des chapitres, trésors, missions, règles d'équité, réglages d'obstacles et textes FR/EN.

Cette migration n'est **pas lancée**. Elle demande ta validation, comme le prévoit le cahier des charges.

## 6. Pipeline d'assets cible

1. **Personnage :**
   - modelage dans Blender à partir d'une fiche de personnage validée (face, profil, dos, couleurs) ;
   - environ 15 à 25 k triangles ;
   - squelette humanoïde, textures 2K (albédo, normal, ORM) ;
   - animations : course, saut, glissade, virages, trébuchement, chute, célébration, attente ;
   - export glTF (web) et FBX (Unity).
2. **Décor modulaire :**
   - kits par biome : route, bas-côté, maison, étal, arbres en 3 niveaux de détail, véhicules ;
   - textures en atlas ;
   - lumière précalculée sous Unity.
3. **Bagofit Sun City :** modélisation fidèle dans Blender à partir des photos reçues (et de mesures sur place si possible), décalcomanie du logo officiel avec l'accord écrit du complexe.
4. **Licences :**
   - chaque asset externe est noté dans un registre (source, auteur, licence, preuve) ;
   - seulement des licences CC0, CC-BY (avec crédit) ou commerciales achetées ;
   - aucune ressource « trouvée sur Internet » sans licence claire.
5. **Audio :**
   - enregistrer de vrais musiciens (balafon, tambours) avec contrat de cession, ou garder la synthèse actuelle ;
   - prévoir des voix FR/EN, et pourquoi pas des expressions locales vérifiées.

## 7. Feuille de route proposée

| Étape | Contenu | Dépend de |
|---|---|---|
| A | ~~Photos de Bagofit Sun City intégrées au portail et à l'intro~~ (fait) ; reste le logo officiel | le complexe |
| B | ~~Vérification en ligne des fiches « À confirmer »~~ (fait) ; relecture par des référents locaux | référents |
| C | Tests sur 2 ou 3 téléphones réels ; réglage des préréglages de qualité selon les mesures | appareils |
| D | ~~Modèle skinné, animations et décor glTF intégrés dans la version web~~ (fait, version scriptée) ; reprise par un artiste 3D (visage, mains, vêtements, textures scannées, vent) | artiste 3D |
| E | Décision de moteur ; si Unity : prototype URP du chapitre 1 avec le même gameplay | ta validation |
| F | Kits de décor par biome, sons enregistrés, classement en ligne (avec politique de confidentialité) | budget |
| G | Version Play Store / App Store : icône, captures, fiche bilingue | A à F |

## 8. Matériel à fournir

- ~~Photos du portail et vues aériennes de Bagofit Sun City~~ : reçues et intégrées.
- Photos rapprochées utiles pour affiner : piscine, restaurant L'Autruche, chambres, petit train, portail de nuit.
- Logo officiel en vectoriel (SVG ou PDF) ou en PNG haute définition.
- Accord d'utilisation du logo et du nom.
- Éventuelles corrections sur l'itinéraire ou les faits locaux.
