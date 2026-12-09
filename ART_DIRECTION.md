# La Waka du Maka’a : direction artistique

Ce document fixe la direction artistique du jeu. Il s'appuie sur le collage de référence fourni avec le cahier des charges V2.0. Chaque règle dit ce que la version web actuelle applique déjà et ce qui attend de vrais assets.

## 1. Intention

Le jeu vise un rendu « stylisé-réaliste » chaleureux, proche des runners mobiles haut de gamme. Il doit montrer l'Est du Cameroun tel qu'il est : routes nationales goudronnées, pistes en latérite rouge, forêt équatoriale dense, villages, ponts sur les rivières, scieries et chantiers d'or artisanal.

La lumière tropicale est franche. L'humidité se voit dans l'air (brume, pluie). La palette s'organise autour du vert forêt, de l'ocre-rouge de la latérite et du jaune soleil, avec des touches de rouge, vert et jaune national.

## 2. Interdits (verrouillés)

| Interdit | Ce qui est fait dans le jeu |
|---|---|
| Personnage cubique ou « Minecraft » | Personnage articulé à volumes arrondis : capsules, sphères, cheveux afro texturés par bruit, mains et chaussures modelées. |
| Arbres en cône | Couronnes faites de cartes de feuillage (atlas de feuilles peint par programme) autour d'un cœur sombre, avec balancement au vent. Palmiers à huile à palmes courbes et palmes sèches, fromagers, bananiers, fougères, herbes hautes, héliconias, lianes. |
| Voitures-boîtes | Taxis, pick-up, bus et grumiers composés : capot, habitacle vitré, roues à jante, pare-chocs et phares. |
| Textures plates | Textures procédurales (asphalte fissuré, latérite à traces de pneus, planches, pagne) avec cartes de normales, fausse occlusion ambiante par couleurs de sommets, reflets calculés à partir du ciel de l'ambiance. |
| Route orange uniforme | Le revêtement change selon le biome : asphalte gris marqué, asphalte usé, latérite à ornières, planches de pont. Il y a des bas-côtés en terre et des flaques. |

## 3. Palette

| Rôle | Couleur |
|---|---|
| Vert forêt / UI | `#0d3b2a` |
| Or soleil / accents | `#f6c21c` |
| Rouge national | `#d3192b` |
| Vert national | `#138a48` |
| Latérite | `#b5552a` → `#8a3b1c` |
| Terre / bois | `#6a3a1a` |

L'interface reprend le vert profond, l'or et le blanc cassé. Les polices sont Lilita One pour les titres et Nunito pour le texte.

## 4. Personnages

Cinq coureurs au choix sur l'écran d'accueil. Junior a été retiré et remplacé par **Asafor** (8 décembre 2026). Le 9 décembre 2026, le commanditaire a transmis **5 photos de tenues traditionnelles d'homme**, une par aire culturelle (Maka, Nordiste, Bamiléké, Sawa, Anglophone du Nord-Ouest). Chaque personnage porte maintenant la tenue de sa photo, ajustée à son corps, avec des **sandales en cuir**. Les tenues de sport (boutique) restent disponibles en option.

**Modèle commun :** un maillage skinné (glTF, 23 os, 9 animations) partagé par les cinq personnages. Les vêtements sont des maillages skinnés générés par programme et attachés au même squelette :

- un **buste** ajusté au corps : le profil du torse est mesuré sur les sommets du modèle (32 angles × 14 hauteurs), puis le vêtement est posé avec une petite aisance ;
- une **robe** ou un pagne (mi-cuisse à cheville), des **manches** en tube (longues, évasées ou courtes), un **pantalon** ;
- des **coiffes** attachées à l'os de la tête ;
- des **colliers** (perles, cauris, corail, crocs) posés sur la surface du buste ;
- des **accessoires** tenus en main (chasse-mouches, corde de cauris) ou au poignet.

Les sandales sont peintes sur la texture des pieds (semelle de cuir, brides).

**Limite :** modèle produit par script, visage simple et mains en moufles. Les cinq personnages ont le même corps et le même visage. Le tissu traverse un peu les jambes en pleine foulée.

| Personnage | Aire culturelle | Tenue dans le jeu (d'après la photo fournie) |
|---|---|---|
| **Asafor** | Nord-Ouest (anglophone) | toghu rouge à rangées de triangles noirs et jaunes, panneau zébré noir et blanc sur la poitrine et aux manches, toque zébrée, colliers de cauris et de corail rouge, corde de cauris à la main ; sandales en cuir |
| **Oumarou** | Septentrion (Nordiste) | grand boubou bleu clair à bandes brodées multicolores et poche brodée, sous-robe blanche, pantalon en pagne imprimé, turban blanc et voile ; sandales en cuir clair |
| **Ndoumbe** | Sawa (Littoral) | chemise blanche brodée à liseré doré, sanja noir brillant à la cheville, ceinture noire nouée devant, toque noire à insigne doré, collier de perles brunes, chasse-mouches fauve ; sandales brunes |
| **Sembong** | Est, **Maka** | gilet à imprimé léopard bordé de cauris sur tunique de raphia à franges, chemise blanche à manches longues, pantalon clair, toque léopard à bande de raphia, cauris et pompon, collier de grosses perles ivoire ; sandales en cuir |
| **Kamdem** | Ouest (Bamiléké) | tunique ndop indigo sans manches (lignes ondulées blanches, motif de roue, franges) sur tee-shirt blanc, pantalon indigo, toque ndop, collier de perles blanches à crocs et perles ambrées, bracelet ndop ; sandales en cuir |

**Comment les photos ont servi :** elles ont guidé les coupes, les couleurs et les motifs. Les photos elles-mêmes ne sont **pas** dans le jeu ni dans l'artefact publié (l'une porte un filigrane d'agence photo). Tous les motifs ont été **redessinés par programme** et simplifiés : ils suivent les tons et le dessin des photos, sans en être une copie exacte.

**Limites et points à valider par des référents locaux :**

- Le nombre de rangs de cauris, la largeur des bandes brodées et la forme exacte des coiffes sont simplifiés.
- La photo transmise pour Sembong montre une tenue maka : cela remplace l'interprétation « ekang » des passes précédentes.
- Ces tenues se portent surtout lors des cérémonies ; le jeu les montre en course, ce qui est une fiction assumée.

## 5. Biomes

| Biome | Sol | Décor actuellement modélisé | Obstacles |
|---|---|---|---|
| Bagofit Sun City | asphalte | reconstitué d'après les photos : portail rose à grilles noires, banderole, lettres « Bienvenue BSC Welcome », panneau du stade Jean Sembong, bâtiments roses à toits de tôle, terrains de sport, cases obus, château d'eau, panneaux solaires, piscine, petit train, quads et vélos, palmeraies | cônes, barrières, véhicules garés, portiques |
| Bagofit Sun City, intérieur (chapitre 0) | pavés, latérite, gravier, pavés hexagonaux, dallage | les 9 espaces de la vidéo de visite (voir §7) | quads, petit train, fanions, transats, haies, caniveau |
| Route nationale | asphalte marqué | poteaux électriques, bornes et panneaux, palmiers, arbres de pluie, lisière de forêt | véhicules garés, venant en face ou en convoi (taxis, cars Saviem, bus d'agence à livrée fictive, grumiers), nids-de-poule, sacs, moto-taxis, contrôle routier |
| Village / ville | asphalte usé ou piste | maisons en terre et tôle, étals de marché, kiosques, manguiers, passants | caisses, brouettes, bâches, motos |
| Forêt équatoriale | asphalte ou piste | grands arbres (fromagers), fougères, lianes, singes et perroquets posés | troncs couchés, branches basses, grumiers |
| Pont et rivière | planches ou métal | rivière animée, berges boisées, bananiers | planches manquantes (à sauter), véhicules |
| Plantation | piste ou asphalte | rangées de cacaoyers ou de bananiers, claies de séchage | brouettes, sacs, branches |
| Scierie | latérite | piles de grumes, hangars de sciage avec planches | tas de bois, grumiers, portiques |
| Chantier d'or (Kambélé) | latérite | trous de creusage entourés de déblais, abris en bâche | fosses, brouettes, rochers |
| Piste en latérite | latérite rouge-brun à ornières, feuilles mortes, gravillons, herbe en bordure | géants de la forêt à contreforts et lianes, bananiers à régime, héliconias, paniers de produits et caisses sur l'accotement, arche en rondins avec le nom de l'étape | flaques (éclaboussures), nids-de-poule, véhicules |

**Animaux :** des oiseaux volent, des singes et des perroquets se posent dans les arbres. Sur la route : antilopes, vipère du Gabon (motif en losanges), pangolin et chat-tigre. « Chat-tigre » désigne au Cameroun le serval (*Leptailurus serval*), d'après la liste des espèces fauniques du Cameroun (FAOLEX). Le pangolin est protégé (classe A au Cameroun ; annexe I de la CITES depuis 2017). Le joueur les saute ou les contourne : les toucher fait trébucher le coureur, et l’animal s’enfuit indemne. Sur les grands axes, un faux pas lance une meute de gorilles des plaines de l’Ouest à ses trousses (voir PRODUCTION.md) : c’est une fiction de jeu, les gorilles ne poursuivent pas les humains, et ils restent indemnes. On ne peut ni les chasser ni les ramasser.

**Forces de l'ordre :** un contrôle routier est un point de passage, avec toujours une voie ouverte. **Changement demandé par le commanditaire :** des poursuites ont été ajoutées (policier sur route et en village, écogarde en forêt). Elles restent ludiques et non violentes : course-poursuite d'environ 9 s, sans arme, sans contact ni arrestation montrée. Le message de fin parle d'un « contrôle ». Les uniformes sont génériques (chemise bleu clair et casquette ; tenue olive et chapeau de brousse), sans insigne ni écusson réel.

**Produits du terroir :** cabosses de cacao, épis de maïs et noix de bitter kola servent de bonus.

**Image de référence du 8 décembre 2026 :** l'arche y porte « Bagofit » avec un logo en feuille, et un panneau indique Ayos. Ces deux éléments ne sont pas repris. Le logo serait inventé, et Ayos n'est pas sur le trajet. L'arche du jeu porte le nom de l'étape suivante.

## 6. Ambiances et lumière

Il y a cinq ambiances, choisies par chapitre : matin, jour, brume, couchant et pluie. Chacune règle :

- le ciel en dégradé, la couverture nuageuse (nuages procéduraux animés), les collines lointaines et la position du soleil ;
- la couleur et l'intensité de la lumière directionnelle et de la lumière hémisphérique ;
- la densité du brouillard ;
- l'exposition, avec le tone mapping ACES Filmic ;
- les reflets (environnement recalculé à partir du ciel de l'ambiance).

En qualité Moyenne et Ultra, un étalonnage chaud (saturation, chaleur, vignettage) s'applique à l'image, comme sur l'image de référence ; l'Ultra ajoute un léger halo sur les zones lumineuses.

La pluie ajoute des particules et une nappe sonore.

Sous la forêt (forêt, piste, pont, plantation), la brume tire vers le bleu-vert, et des taches de soleil mouchettent le sol. Des rais de lumière traversent la canopée en Moyenne et Ultra, sauf sous la pluie. Ils sont plus marqués le matin et dans la brume, et orangés au couchant.

## 7. Bagofit Sun City

Le complexe est reconstitué d'après les **8 photos fournies** : deux vues aériennes, deux vues du dessus, le portail, les lettres d'accueil, le panneau du stade et les cases obus. Les photos sont aussi visibles telles quelles dans la fiche « Clé du Soleil Levant ».

| Élément sur les photos | Dans le jeu |
|---|---|
| Portail : piliers roses, grilles noires ouvertes, guérite rose | modélisés ; grilles à barreaux à pointes, guérite avec porte, fenêtre et marches |
| Banderole bleue « BIENVENUE À BAGOFIT SUN CITY » au-dessus de l'entrée | reprise mot pour mot, lisible des deux côtés |
| Panneau vert « HOTEL ★★★ / BAGOFIT SUN CITY » | repris avec **3 étoiles** (l'ancienne version en affichait 4 par erreur) |
| Talus de pierres blanches jointées de noir de part et d'autre de l'entrée | texture dédiée |
| Lettres « BIENVENUE BSC WELCOME » sur socle turquoise, rouge et jaune | reprises en lettres en volume ; l'étoile du socle est simplifiée |
| Panneau « BIENVENUE À BAGOFIT SUN CITY / STADE Jean SEMBONG ← » | repris, tourné vers le coureur |
| Bâtiments roses à toits de tôle gris-vert, pavillon à pignons multiples, grand bâtiment en L autour d'une cour avec kiosque | volumes simplifiés, toits à quatre pans en tôle ondulée |
| Deux terrains de sport rose, turquoise et jaune, grillage vert | reproduits avec éclairage, paniers et joueurs |
| Trois cases obus à base peinte | reproduites (forme, relief en chevrons, base colorée) |
| Château d'eau à cuves noires, champ de panneaux solaires, palmeraies tout autour | reproduits |

**Chapitre 0 (intérieur du complexe) :** il reprend les espaces de la vidéo de visite, dans l'ordre : esplanade pavée et bâtiment jaune « BAGOFIT SUN CITY SINCE 2003 » (petit train, quads), allée des haies et lampadaires solaires, grand conifère, aire de jeux et statue d'autruche, paillotes et terrain, monument à médaillon et drapeaux, piscine à pavés hexagonaux, bungalows roses, caniveau, cases obus et château d'eau, palmeraie, panneau « MERCI ET À BIENTÔT ». Le médaillon du monument n'est pas reproduit : c'est un simple disque.

**Ce qui reste interprété :** les distances, le nombre exact de bâtiments, les façades non visibles sur les photos, l'emplacement de la piscine, du restaurant L'Autruche et du petit train (connus par les informations du complexe, pas par les photos). Les oriflammes sont unies : celles des photos portent des marques qui ne sont pas reprises.

**Aucun logo inventé.** Seuls les textes visibles sur les photos sont repris. Le logo officiel pourra être ajouté quand il sera fourni, avec l'accord du complexe.

## 8. Culture et authenticité

- Chaque « Trésor du Soleil Levant » est un **objet 3D inventé pour le jeu**, et sa fiche l'indique (« Objet du jeu : création artistique »).
- Le fait associé porte un statut visible : **Fait vérifié** (avec source), **À confirmer** ou **Information du complexe**.
- Aucun monument, rite, masque ou légende inventé n'est présenté comme réel.
- Les peuples (Maka, Baka, Gbaya, Kako…) ne sont pas représentés par des costumes ou des rites caricaturaux. Les personnages de décor portent des vêtements du quotidien. Les tenues traditionnelles des coureurs au choix (§4) ont été demandées par le commanditaire et restent à valider.

**Validation par des référents locaux.** Toute représentation culturelle précise doit être validée par des référents locaux avant d'être ajoutée : tenue de cérémonie, instrument, architecture traditionnelle d'un peuple donné.

## 9. Musique

La musique est originale et entièrement synthétisée. Depuis le 9 décembre 2026, **son style suit le personnage choisi**, dès l'écran d'accueil et pendant la course :

- Sembong (Est, Maka) : traits généraux des musiques de l'Est et des Baka (polyphonie en tuilage, sauts de registre façon yodel, percussions d'eau, harpe, sanza, 12/8) ;
- Ndoumbe (Sawa) : makossa (basse syncopée, guitares en arpèges, cuivres) ;
- Kamdem (Ouest) : ben skin (doubles-croches balancées, riff pentatonique, sifflet) ;
- Asafor (Nord-Ouest) : njang (balafons imbriqués, hochet, cloche, voix en appel et réponse, 12/8) ;
- Oumarou (Septentrion) : musique du Sahel (luth, tambour d'aisselle, calebasse, hautbois, 12/8).

Le commanditaire a demandé « une chanson culte » de chaque région. Le jeu ne reprend **aucun** morceau, enregistrement, mélodie ni parole d'un artiste : ces titres sont protégés, et les utiliser demande l'accord écrit des ayants droit. Ce sont donc des compositions nouvelles dans chaque style. Le joueur peut charger, **pour chaque personnage**, un fichier qu'il possède (« Ma musique ») ; ce fichier reste sur son appareil et n'est jamais publié avec le jeu.

La règle de validation par des référents locaux s'applique aussi à la musique : avant une sortie publique, faire écouter chaque style à des musiciens de la région.

## 10. Interface

- **Format :** pensée d'abord pour le portrait 9:16. Elle respecte les zones sûres (`env(safe-area-inset-*)`) et a de grandes cibles tactiles.
- **Langues :** bilingue FR/EN, modifiable à tout moment.
- **Monnaie :** les pièces portent un emblème soleil, sans valeur faciale ni ressemblance avec une vraie pièce. Elles sont marquées « virtuelles, sans valeur réelle » sur l'accueil.
- **HUD :** logo du jeu en haut à gauche, pastilles étoile + score, repère + distance, pièces (avec intitulés), bouton pause et badge ×N, dans l'esprit de l'image de référence. Les pièces restent « soleil » : la mention FCFA de l'image de référence n'est pas reprise, pour ne pas les confondre avec de la vraie monnaie.
- **Retours au joueur :** les messages d'échec expliquent la cause (obstacle, carrefour raté, chute, essoufflement) et donnent un conseil.
