// Données du jeu : itinéraire, trésors, missions, boutique.
// Ordre des étapes vérifié (déc. 2026) : Bagofit est à ~12 km d'Abong-Mbang (Haut-Nyong) ;
// Doumé est sur la RN10 entre Abong-Mbang et Bertoua ; l'axe Bertoua → Batouri → Ngoura II → Ndélélé → Gari-Gombo → Yokadouma
// est cité tel quel par des voyageurs ; Kambélé (or artisanal) est près de Batouri, route de Yokadouma (Conseil régional de l'Est).
// Distances compressées : ~1 m de jeu pour 40 à 90 m réels.

// biomes: road (RN goudronnée), piste (latérite), village, forest, bridge, plantation, scierie, mine
// Chapitre 0 : entraînement dans Bagofit Sun City. Le parcours suit l'ordre de la visite filmée du complexe
// (vidéo transmise pour le projet) ; chaque étape a ses obstacles « du site ».
export const TOUR = [
  { id: 'esplanade', L: 80, surface: 'pavers', name: { fr: 'Esplanade', en: 'Esplanade' } },
  { id: 'allee', L: 75, surface: 'laterite', name: { fr: 'Allée des haies', en: 'Hedge alley' } },
  { id: 'jardins', L: 80, surface: 'laterite', name: { fr: 'Jardins et aire de jeux', en: 'Gardens and playground' } },
  { id: 'paillotes', L: 75, surface: 'laterite', name: { fr: 'Paillotes et terrain de sport', en: 'Kiosks and sports court' } },
  { id: 'monument', L: 70, surface: 'gravel', name: { fr: 'Allée du monument', en: 'Monument drive' } },
  { id: 'piscine', L: 80, surface: 'hexpave', name: { fr: 'Piscine', en: 'Swimming pool' } },
  { id: 'bungalows', L: 85, surface: 'crazy', name: { fr: 'Bungalows', en: 'Bungalows' } },
  { id: 'cases', L: 75, surface: 'laterite', name: { fr: 'Cases obus', en: 'Shell-shaped huts' } },
  { id: 'palmeraie', L: 80, surface: 'laterite', ground: 'farm', name: { fr: 'Palmeraie', en: 'Oil-palm plantation' } },
];
// Morceau officiel du jeu : laisser à null tant qu'aucune licence écrite n'a été obtenue de ses ayants droit.
// Une fois l'accord signé, déposer le fichier (ex. assets/music/theme.mp3) et indiquer son chemin ici.
export const MUSIC_FILE = null;

export const CHAPTERS = [
  { from: 'Bagofit Sun City', to: 'Bagofit Sun City', training: true, km: 0, len: TOUR.reduce((a, t) => a + t.L, 0), mix: {}, amb: 'jour', treasure: null },
  { from: 'Bagofit', to: 'Abong-Mbang', km: 12, len: 650, mix: { road: 5, village: 2, forest: 2, plantation: 1 }, amb: 'matin', treasure: 'abong' },
  { from: 'Abong-Mbang', to: 'Doumé', km: 55, len: 850, mix: { road: 4, forest: 3, bridge: 1, village: 2 }, amb: 'jour', treasure: 'doume' },
  { from: 'Doumé', to: 'Dimako', km: 40, len: 850, mix: { road: 3, forest: 3, plantation: 1, scierie: 1, village: 1 }, amb: 'brume', treasure: 'dimako' },
  { from: 'Dimako', to: 'Bertoua', km: 35, len: 850, mix: { road: 4, scierie: 2, village: 2, forest: 2 }, amb: 'jour', treasure: 'bertoua' },
  { from: 'Bertoua', to: 'Mandjou', km: 15, len: 600, mix: { village: 4, road: 3, plantation: 1 }, amb: 'couchant', treasure: 'mandjou' },
  { from: 'Mandjou', to: 'Batouri', km: 85, len: 1000, mix: { road: 4, forest: 3, village: 1, bridge: 1, plantation: 1 }, amb: 'pluie', treasure: 'batouri' },
  { from: 'Batouri', to: 'Kambélé', km: 10, len: 600, mix: { piste: 4, mine: 3, village: 1 }, amb: 'jour', treasure: 'kambele' },
  { from: 'Kambélé', to: 'Ndélélé', km: 60, len: 1000, mix: { piste: 4, forest: 3, village: 1 }, amb: 'matin', via: 'Ngoura II', treasure: 'ndelele' },
  { from: 'Ndélélé', to: 'Gari-Gombo', km: 75, len: 1000, mix: { piste: 3, forest: 4, bridge: 1, plantation: 1 }, amb: 'brume', treasure: 'garigombo' },
  { from: 'Gari-Gombo', to: 'Yokadouma', km: 45, len: 1100, mix: { piste: 3, forest: 4, village: 1, bridge: 1 }, amb: 'couchant', treasure: 'yoka' },
];

// « Trésors du Soleil Levant » : l'objet 3D est une création artistique du jeu ;
// la fiche donne un fait, sa source et son statut : ok (vérifié), check (à confirmer), brief (fourni par le complexe).
export const TREASURES = {
  sun: { mesh: 'sun', name: { fr: 'Clé du Soleil Levant', en: 'Rising Sun Key' }, place: 'Bagofit', status: 'ok',
    fact: { fr: "Bagofit Sun City est un complexe hôtelier, touristique, sportif et agro-pastoral situé au village de Bagofit, arrondissement d'Abong-Mbang (Haut-Nyong), à une douzaine de kilomètres d'Abong-Mbang.", en: 'Bagofit Sun City is a hotel, tourism, sports and agro-pastoral resort in the village of Bagofit, Abong-Mbang district (Haut-Nyong), about twelve kilometres from Abong-Mbang.' },
    photos: [ // photos réelles du complexe, transmises pour le projet (assets/bsc)
      ['portail', "L'entrée du complexe", 'The resort entrance'],
      ['bienvenue-bsc', 'Les lettres « Bienvenue BSC Welcome »', 'The “Bienvenue BSC Welcome” letters'],
      ['panneau-stade', 'Panneau du stade Jean Sembong', 'Jean Sembong stadium sign'],
      ['aerien-1', 'Vue aérienne depuis la route', 'Aerial view from the road'],
      ['aerien-2', 'Bâtiments et jardins', 'Buildings and gardens'],
      ['vue-haut-1', 'Vue du dessus : terrains de sport', 'Top view: sports courts'],
      ['vue-haut-2', 'Le complexe au milieu des palmeraies', 'The resort among oil-palm plantations'],
      ['cases', 'Les cases obus du parc', 'The shell-shaped huts in the grounds'],
    ],
    src: 'Wikipédia (Bagofit), Maresa Voyage, Tripadvisor ; photos du complexe fournies (panneau « Stade Jean Sembong »)' },
  abong: { mesh: 'paddle', name: { fr: 'Pagaie du Nyong', en: 'Nyong Paddle' }, place: 'Abong-Mbang', status: 'ok',
    fact: { fr: "Abong-Mbang, chef-lieu du département du Haut-Nyong, s'étend au bord du fleuve Nyong, en pays maka.", en: 'Abong-Mbang, capital of the Haut-Nyong department, lies on the Nyong river, in Maka country.' }, src: 'Wikipédia (Abong-Mbang, Haut-Nyong)' },
  doume: { mesh: 'stone', name: { fr: 'Pierre de Doumé-Station', en: 'Doumé Station Stone' }, place: 'Doumé', status: 'ok',
    fact: { fr: "Sous la colonisation allemande, Doumé (« Doumestation ») était un poste militaire fortifié qui contrôlait l'Est du Kamerun. Sa cathédrale est un grand édifice religieux de la région ; la date de pose de la première pierre (1933, selon des sources locales) reste à confirmer.", en: 'Under German rule, Doumé ("Doumestation") was a fortified military post controlling eastern Kamerun. Its cathedral is a major landmark; the 1933 foundation date given by local sources is still to be confirmed.' }, src: 'Wikipédia (Doumé) ; sources locales' },
  dimako: { mesh: 'plane', name: { fr: 'Rabot du menuisier', en: "Carpenter's Plane" }, place: 'Dimako', status: 'ok',
    fact: { fr: "Dimako (Haut-Nyong), d'abord simple gîte d'étape sur la route du poste allemand de Doumé, s'est développée autour d'une scierie créée en 1947, devenue la Société forestière et industrielle de la Doumé (SFID), grande usine de contreplaqué. L'usine a fermé au début des années 2000. Les Bakoum et les Pol y sont autochtones, avec des campements baka. Le rabot de cette carte est un objet du jeu.", en: "Dimako (Haut-Nyong), once a simple stopover on the way to the German post at Doumé, grew around a sawmill founded in 1947 that became the SFID (Société forestière et industrielle de la Doumé), a large plywood factory. The factory closed in the early 2000s. The Bakoum and Pol are the native peoples, with Baka camps nearby. The plane on this card is a game object." }, src: 'Camerlex, « Dimako en bref » (2011) ; Africabib, « Dimako, ville de la SFID »' },
  bertoua: { mesh: 'basket', name: { fr: 'Panier tressé', en: 'Woven Basket' }, place: 'Bertoua', status: 'ok',
    fact: { fr: "Bertoua est le chef-lieu de la région de l'Est, la plus vaste du Cameroun. Le panier tressé de cette carte est un objet générique de l'artisanat de la région, pas une pièce de musée.", en: "Bertoua is the capital of the East Region, Cameroon's largest. The woven basket on this card is a generic regional craft, not a museum piece." }, src: "Wikipédia (Bertoua, Région de l'Est)" },
  mandjou: { mesh: 'pod', name: { fr: 'Cabosse de cacao', en: 'Cocoa Pod' }, place: 'Mandjou', status: 'ok',
    fact: { fr: "Mandjou est une commune de la région de l'Est, dans le Lom-et-Djérem, voisine des communes de Bertoua I et II. Au recensement de 2005, elle comptait 17 097 habitants, dont 2 616 à Mandjou même. La cabosse de cette carte est un objet du jeu.", en: "Mandjou is a municipality of the East Region, in Lom-et-Djérem, next to Bertoua I and II. The 2005 census counted 17,097 inhabitants, 2,616 of them in Mandjou itself. The pod on this card is a game object." }, src: 'Wikipédia (Mandjou, d’après le recensement BUCREP 2005) ; OIDP Afrique, fiche de la commune de Mandjou' },
  batouri: { mesh: 'drum', name: { fr: 'Tambour', en: 'Drum' }, place: 'Batouri', status: 'ok',
    fact: { fr: "Batouri est le chef-lieu du département de la Kadey, sur la route qui relie Bertoua à Yokadouma et à la Centrafrique. Le tambour de cette carte est un instrument générique, pas un objet local précis.", en: 'Batouri is the capital of the Kadey department, on the road linking Bertoua to Yokadouma and the Central African Republic. The drum is a generic instrument, not a specific local object.' }, src: 'Wikipédia (Batouri), Apple Plans' },
  kambele: { mesh: 'nugget', name: { fr: "Pépite d'or (virtuelle)", en: 'Gold Nugget (virtual)' }, place: 'Kambélé', status: 'ok',
    fact: { fr: "Kambélé, près de Batouri sur la route de Yokadouma, est connue pour l'exploitation artisanale de l'or.", en: 'Kambélé, near Batouri on the Yokadouma road, is known for artisanal gold mining.' }, src: "Conseil régional de l'Est (monographie)" },
  ndelele: { mesh: 'balafon', name: { fr: 'Balafon', en: 'Balafon' }, place: 'Ndélélé', status: 'ok',
    fact: { fr: "Ndélélé, dans la Kadey, est arrondissement depuis 1962. La commune réunit Ndélélé, Mindourou et Yola, 65 villages et 8 campements baka ; elle touche la Centrafrique par la rivière Bombette. La route Batouri (Kambélé) – Ngoura II – Ndélélé – Yola – Gari-Gombo – Yokadouma la traverse. Le balafon de cette carte est un objet du jeu.", en: "Ndélélé, in Kadey, has been a district since 1962. The municipality brings together Ndélélé, Mindourou and Yola, 65 villages and 8 Baka camps; the Bombette river forms its border with the Central African Republic. The Batouri (Kambélé) – Ngoura II – Ndélélé – Yola – Gari-Gombo – Yokadouma road runs through it. The balafon on this card is a game object." }, src: 'Osidimbea, fiche de la commune de Ndélélé ; 237infos (2025), entretien de la route Batouri – Ngoura II – Yokadouma ; BAD, projet routier Ngoura II – Yokadouma' },
  garigombo: { mesh: 'feather', name: { fr: 'Plume de perroquet gris', en: 'Grey Parrot Feather' }, place: 'Gari-Gombo', status: 'ok',
    fact: { fr: "Gari-Gombo se trouve dans la Boumba-et-Ngoko. Le perroquet gris à queue rouge vit dans les forêts d'Afrique centrale ; c'est une espèce menacée et protégée : on l'admire, on ne le capture pas.", en: 'Gari-Gombo lies in Boumba-et-Ngoko. The red-tailed grey parrot lives in Central African forests; it is endangered and protected: admire it, never capture it.' }, src: 'UICN, CITES' },
  yoka: { mesh: 'print', name: { fr: "Empreinte d'éléphant de forêt", en: 'Forest Elephant Print' }, place: 'Yokadouma', status: 'ok',
    fact: { fr: "Yokadouma est le chef-lieu de la Boumba-et-Ngoko. Le département abrite de grandes forêts (parcs de Lobéké, Boumba-Bek et Nki) où vivent éléphants de forêt et gorilles. Les Baka font partie des peuples de la région. Espèces protégées : on observe, on ne chasse pas.", en: 'Yokadouma is the capital of Boumba-et-Ngoko, home to vast forests (Lobéké, Boumba-Bek and Nki parks) with forest elephants and gorillas. The Baka are among the peoples of the region. Protected species: watch, never hunt.' }, src: 'Wikipédia (Yokadouma, Boumba-et-Ngoko)' },
};
export const TREASURE_ORDER = ['sun', ...CHAPTERS.map(c => c.treasure).filter(Boolean)];
export const LAST = CHAPTERS.length - 1;

// Produits du terroir à ramasser (bonus) : effet immédiat.
export const FOOD = {
  cacao: { fr: 'Cabosse de cacao : +5 pièces', en: 'Cocoa pod: +5 coins' },
  mais: { fr: 'Épi de maïs : +250 points', en: 'Corn cob: +250 points' },
  kola: { fr: 'Bitter kola : souffle retrouvé !', en: 'Bitter kola: second wind!' },
};

export const DAILY_POOL = [
  { id: 'coins', goal: 250, run: true, fr: 'Ramasse {n} pièces en une course', en: 'Collect {n} coins in one run', reward: 300 },
  { id: 'dist', goal: 1000, run: true, fr: 'Cours {n} m en une course', en: 'Run {n} m in one run', reward: 300 },
  { id: 'jumps', goal: 30, fr: 'Saute {n} fois', en: 'Jump {n} times', reward: 200 },
  { id: 'slides', goal: 20, fr: 'Glisse {n} fois', en: 'Slide {n} times', reward: 200 },
  { id: 'dodged', goal: 60, fr: 'Évite {n} obstacles', en: 'Avoid {n} obstacles', reward: 250 },
  { id: 'powerups', goal: 5, fr: 'Attrape {n} bonus', en: 'Grab {n} power-ups', reward: 200 },
  { id: 'turns', goal: 25, fr: 'Prends {n} carrefours', en: 'Take {n} junctions', reward: 200 },
  { id: 'combo', goal: 15, run: true, fr: 'Fais un combo de {n}', en: 'Reach a {n} combo', reward: 300 },
  { id: 'food', goal: 12, fr: 'Ramasse {n} produits du terroir (cacao, maïs, kola)', en: 'Pick up {n} local produce (cocoa, corn, kola)', reward: 250 },
  { id: 'escapes', goal: 2, fr: 'Échappe à {n} poursuites', en: 'Escape {n} chases', reward: 300 },
];
export const MISSIONS = [
  { id: 'training', goal: 1, stat: 'trainingDone', fr: 'Termine l’entraînement à Bagofit Sun City', en: 'Finish the Bagofit Sun City training', reward: 300 },
  { id: 'bsc', goal: 1, stat: 'bscSeen', fr: 'Découvre Bagofit Sun City', en: 'Discover Bagofit Sun City', reward: 200 },
  { id: 'route', goal: 10, stat: 'chaptersDone', fr: 'Parcours Bagofit → Yokadouma', en: 'Travel Bagofit → Yokadouma', reward: 5000 },
  { id: 'coins1k', goal: 1000, stat: 'totalCoins', fr: 'Collecte 1 000 pièces', en: 'Collect 1,000 coins', reward: 500 },
  { id: 'dodge20', goal: 20, stat: 'totalDodged', fr: 'Évite 20 obstacles', en: 'Avoid 20 obstacles', reward: 150 },
  { id: 'treasures', goal: 11, stat: 'treasureCount', fr: 'Trouve les 11 Trésors du Soleil Levant', en: 'Find all 11 Rising Sun Treasures', reward: 3000 },
  { id: 'dist10k', goal: 10000, stat: 'totalDist', fr: 'Parcours 10 000 m au total', en: 'Run 10,000 m in total', reward: 1000 },
];

export const OUTFITS = [
  { id: 'trad', price: 0, trad: true, bag: 0x121012, fr: 'Tenue traditionnelle', en: 'Traditional dress' }, // tenue propre à chaque personnage (par défaut)
  { id: 'aventure', price: 0, shirt: 'shirt', shorts: 0x2b2f36, bag: 0x3a2a20, sleeve: 0xf2c01e, fr: 'Tenue d\'aventurier', en: 'Adventurer outfit' },
  { id: 'wax', price: 2500, shirt: 'shirtWax', shorts: 0x1f2a44, bag: 0xd3192b, fr: 'Chemise wax', en: 'Wax shirt' },
  { id: 'soleil', price: 4000, shirt: 'shirtSun', shorts: 0x0d5a33, bag: 0xf2c01e, fr: 'Maillot Soleil Levant', en: 'Rising Sun jersey' },
];
export const UPGRADES = [
  { id: 'magnet', base: 10, step: 2.5, max: 5, cost: [500, 1000, 2000, 3500, 5000], fr: 'Calebasse aimantée', en: 'Magnet gourd' },
  { id: 'shield', base: 12, step: 3, max: 5, cost: [500, 1000, 2000, 3500, 5000], fr: 'Masque protecteur', en: 'Guardian mask' },
  { id: 'sprint', base: 5, step: 1.2, max: 5, cost: [600, 1200, 2400, 4000, 6000], fr: 'Plantain turbo', en: 'Turbo plantain' },
];

export const AMBIANCES = {
  matin: { cover: 0.42, sky: [0x5fa6e0, 0xe6e6cc], fog: 0xb8d2d0, sun: 0xffe2b0, sunI: 2.7, hemi: [0xcfe6ff, 0x5a5030], hemiI: 1.1, sunPos: [-40, 30, -60], fogN: 70, fogF: 320, rain: false },
  jour: { cover: 0.5, sky: [0x3a8ce0, 0xc4e0ec], fog: 0xaecfd8, sun: 0xfff0d0, sunI: 3.1, hemi: [0xd8ecff, 0x6a5a38], hemiI: 1.15, sunPos: [30, 80, -20], fogN: 80, fogF: 330, rain: false },
  couchant: { cover: 0.38, sky: [0x5a6aa8, 0xf8a058], fog: 0xe8b890, sun: 0xffb070, sunI: 2.3, hemi: [0xffd0b0, 0x4a3828], hemiI: 1, sunPos: [60, 18, -80], fogN: 60, fogF: 243, rain: false },
  brume: { cover: 0.62, sky: [0x9ab0a8, 0xd8e0d4], fog: 0xb8c8bc, sun: 0xf0f0e0, sunI: 1.6, hemi: [0xe0f0e8, 0x4a5a40], hemiI: 1.3, sunPos: [20, 60, -40], fogN: 27, fogF: 162, rain: false },
  pluie: { cover: 0.85, sky: [0x6a7a84, 0xa8b4b4], fog: 0x9aa8a8, sun: 0xd8e0e8, sunI: 1.2, hemi: [0xc8d4dc, 0x3a4038], hemiI: 1.25, sunPos: [10, 70, -30], fogN: 37, fogF: 189, rain: true },
};

// Personnages jouables (choix à l'écran d'accueil). Tenues dessinées pour le jeu d'après des tenues traditionnelles
// réelles ; ce sont des interprétations simplifiées, pas des reproductions exactes (voir ART_DIRECTION.md §4).
// look : réglages du modèle 3D (recoloration de l'atlas, jupe/robe skinnée, accessoires).
// Personnages au choix. Tenues d'hommes simplifiées (voir ART_DIRECTION.md §4) : haut et manches longues, robe (gown)
// au mollet sur un pantalon, coiffe, sandales en cuir. sleeves.flare : manche évasée de boubou ; robe.len : thigh/knee/calf/ankle.
export const CHARACTERS = [ // tenues d'après les photos de référence transmises par le commanditaire (9 déc. 2026), motifs redessinés
  { id: 'asafor', perk: { k: 'magnet', s: 3 }, name: 'Asafor', region: 'nw', fr: 'Anglophone du Nord-Ouest, en toghu rouge brodé noir et jaune, toque rayée, colliers de cauris et de perles', en: 'Anglophone from the North-West, in a red toghu embroidered in black and yellow, striped cap, cowrie and bead necklaces',
    look: { shirtTex: 'toghuRed', torso: { tex: 'toghuRedTorso', ease: .03 }, sleeves: { tex: 'toghuSleeve', flare: .1 }, robe: { tex: 'toghuRed', len: 'calf', rHem: .36 }, trousers: { color: 0x141214 },
      cap: { type: 'pill', tex: 'zebra', h: .15, top: 0x16182a }, necklaces: [{ kind: 'cowrie', drop: .2, n: 30, r: .014 }, { kind: 'bead', color: 0xd04a1c, r: .02, drop: .14, n: 22 }, { kind: 'cowrie', drop: .3, n: 40, r: .014 }, { kind: 'bead', color: 0xe8702a, r: .015, drop: .25, n: 30 }],
      rope: true, sandal: 0x8a5a30 } },
  { id: 'oumarou', perk: { k: 'shield', s: 3 }, name: 'Oumarou', region: 'nord', fr: 'Originaire du Septentrion, en grand boubou bleu brodé de bandes multicolores, turban blanc, pantalon en pagne', en: 'From the Far North, in a blue grand boubou with multicoloured embroidery, white turban, printed trousers',
    look: { shirtTex: 'boubouTorso', torso: { tex: 'boubouTorso', ease: .04 }, sleeves: { tex: 'boubouSleeve', flare: .15 }, under: { color: 0xf2efe6, len: 'ankle', rHem: .25 }, robe: { tex: 'boubouBlue', len: 'calf', rHem: .42 },
      trousers: { tex: 'pagneNord' }, cap: { type: 'turban' }, neckScarf: { tex: 'turbanCloth', veil: true }, sandal: 0xb8844a } },
  { id: 'ndoumbe', perk: { k: 'jump', s: 4 }, name: 'Ndoumbe', region: 'sawa', fr: 'Sawa, en chemise blanche brodée, sanja noir brillant noué d’une écharpe noire, calot noir, collier de perles, chasse-mouches', en: 'Sawa man in an embroidered white shirt, shiny black sanja tied with a black sash, black cap, bead necklace, fly whisk',
    look: { shirt: 0xf4f2ec, torso: { tex: 'sawaShirt', ease: .018 }, sleeves: { tex: 'sawaSleeve', flare: .01 }, robe: { tex: 'sanjaWave', len: 'ankle', rHem: .24, top: .0 },
      hipScarf: { color: 0x0e0e10, knot: 'front', w: .1, y: .05 }, cap: { type: 'pill', color: 0x111113, h: .1, emblem: 0xc8962a, tilt: -.1 }, necklaces: [{ kind: 'bead', color: 0x5a3218, r: .016, drop: .26, n: 34 }],
      whisk: { color: 0xc9a462 }, sandal: 0x8a5a30 } },
  { id: 'sembong', perk: { k: 'cacao', n: 10 }, name: 'Sembong', region: 'est', fr: 'Maka de l’Est, en gilet imprimé léopard sur tunique de raphia à cauris, chemise blanche, toque léopard, collier de perles ivoire', en: 'Maka man from the East, in a leopard-print waistcoat over a raffia tunic with cowries, white shirt, leopard cap, ivory bead necklace',
    look: { shirt: 0xf4f2ec, torso: { tex: 'leopardVest', ease: .035 }, sleeves: { color: 0xf4f2ec, flare: .01 }, robe: { tex: 'raffiaWeave', len: 'thigh', rHem: .28, alpha: true, top: -.02 }, trousers: { color: 0xece8de },
      cap: { type: 'pill', tex: 'leopard', h: .15, flare: .012, band: 'raffiaBand', cowries: 12, tassel: true, top: 0xc98f3e }, necklaces: [{ kind: 'bead', color: 0xeee6cc, r: .024, drop: .22, n: 24 }], sandal: 0x9a6a38 } },
  { id: 'kamdem', perk: { k: 'x2', s: 6 }, name: 'Kamdem', region: 'ouest', fr: 'Bamiléké de l’Ouest, en tunique ndop sans manches à franges sur t-shirt blanc, bonnet ndop, collier à crocs', en: 'Bamileke man from the West, in a sleeveless fringed ndop tunic over a white T-shirt, ndop cap, fang necklace',
    look: { shirt: 0xf2f2ee, armsSkin: true, sleeves: { color: 0xf2f2ee, short: true, ease: .02, flare: .02 }, torso: { tex: 'ndopTorso', ease: .03 }, robe: { tex: 'ndopZ', len: 'thigh', rHem: .27, alpha: true, top: .0 }, trousers: { color: 0x1b2246 },
      cap: { type: 'pill', tex: 'ndopCap', h: .12, top: 0x212c5e }, necklaces: [{ kind: 'bead', color: 0xf0ece0, r: .014, drop: .2, n: 34, fangs: true }, { kind: 'bead', color: 0xb8641e, r: .012, drop: .12, n: 26 }], wrist: 'ndopCap', sandal: 0x8a5a30 } },
];
