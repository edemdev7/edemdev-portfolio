# Animations

## La caméra (`src/lib/camera.ts`)

Le décor est fait de plans posés à une distance de la caméra. À chaque image, la position et l'objectif de la caméra sont projetés sur tous les plans : les plans proches défilent vite, le soleil bouge à peine.

Un plan est un élément avec `data-z` :

| Attribut | Effet |
| --- | --- |
| `data-z` | Distance à la caméra. Le personnage est à 100, le rivage à 900, `far` pour le ciel |
| `data-ref` | Plan traversé pendant l'intro : flou, il apparaît devant l'objectif puis le dépasse |
| `data-sway`, `data-bob`, `data-drift`, `data-spin` | Balancement, flottement, dérive, rotation lente |

La caméra se pilote avec `x`, `y`, `z` (position), `fov` (objectif), `pan`, `tilt` et `roll`. Souris, défilement et léger mouvement « à l'épaule » s'ajoutent tout seuls.

## Régler l'intro

Tout est dans `shoot`, dans `src/components/home/HomeStage.tsx`. Le dernier nombre de chaque ligne est l'instant de départ, en secondes.

- Durée sur téléphone : `k` (0.62 = 62 % de la durée sur ordinateur).
- Point de départ de la caméra : `Object.assign(L, …)`.
- Position finale, menu ouvert : `MENU`.

## Le personnage (`src/components/home/Character.tsx`, `src/lib/head.ts`)

Respiration, balancement, clignements, regard puis tête. Les amplitudes sont dans `rig.onFrame`.

La tête tourne en volume : le dessin est posé sur le relief du visage, mesuré sur la photo, puis tourné en 3D (WebGL, sans bibliothèque). L'angle maximal est dans `TURN`, en radians (0.37 = 21°). Au-delà de 0.45 environ, le dessin de face commence à s'étirer. Sans WebGL, des calques plats prennent le relais.

Les images sont dans `public/character/rig`, leurs positions et le relief dans `src/data/rig.ts` : à remplacer ensemble, car tout vient d'un seul dessin.

## Les transitions entre pages (`Providers.tsx`, `Passage.tsx`, `src/lib/passage.ts`)

| Trajet | Mouvement |
| --- | --- |
| Par défaut | La caméra traverse l'horizon, la page suivante est déjà derrière |
| Vers Story mode | Déplacement latéral le long de la route, lampadaires au premier plan |
| Vers Contact | Vague de couleurs de l'aube, depuis le soleil |
| Carte → mission ou article | L'affiche cliquée grandit jusqu'à devenir l'en-tête |
| Mission → mission, article → article | Glissement latéral, l'affiche suivante arrive en premier |
| Bouton retour | Arrivée seule, en marche arrière |

- Choisir le mouvement d'un trajet : `kindOf` dans `passage.ts`.
- Durées : `LEAVE` et `ARRIVE` dans `Providers.tsx`.
- Position de départ de la caméra sur la nouvelle page : `start` dans `passage.ts`.
- Dans un composant, utiliser `TLink` pour un lien avec transition, `Link` pour un lien sans.
- Si la page tarde plus de 0,4 s, son nom et son heure s'affichent.

## Le défilement (`src/components/motion/Film.tsx`)

Une page n'a qu'à porter un attribut, `Film` s'occupe du reste :

| Attribut | Effet |
| --- | --- |
| `data-lines` | Le texte monte ligne par ligne |
| `data-wipe` | Le titre se découvre de gauche à droite |
| `data-open` | L'image s'ouvre comme un iris |
| `data-travel` | Une rangée de cartes se resserre pendant que la caméra la longe |
| `data-zoom` | Zoom lent dans une image |
| `data-slide` | L'élément glisse avec le défilement |
| `data-cue` | Rejoue une lumière CSS quand l'élément arrive à l'écran |

Ce qui est déjà à l'écran n'est jamais masqué. ScrollTrigger et SplitText ne se chargent qu'une fois la page au repos.

Scènes à part :

- **Accueil** : la scène reste en place pendant que la suite monte par-dessus (`.stage`, `.rise`). Le coucher de soleil est dans `cam.onFrame`, dans `HomeStage.tsx`.
- **Story mode** (`src/components/story/Road.tsx`) : `GAP` est l'écart entre deux lampadaires, `AHEAD` la distance du lampadaire de la mission affichée. L'espace entre deux fiches est `margin-bottom: 15svh`, dans `globals.css`. Une expérience ajoutée dans `experiences.ts` reçoit son lampadaire toute seule. La route apparaît à partir de 1280 px de large ; en dessous, ce sont les fiches qui s'allument.
- **Skills** : les fenêtres sont dans `city-lights-0` à `3`. Changer de catégorie envoie `TURN` à la caméra (`src/lib/turn.ts`).
- **Save game, Contact, portrait, message envoyé** : animations CSS, dans « Scroll films » de `globals.css`.

## Les textes au survol (`src/lib/type.ts`, `src/components/motion/LiveType.tsx`)

Un attribut suffit pour donner vie à un texte ou à un bouton :

| Attribut | Effet | Où |
| --- | --- | --- |
| `data-type="roll"` | Chaque lettre roule vers sa face colorée | EDEM KPOMACHI |
| `data-type="glitch"` | Les lettres se brouillent, puis reviennent | EDEMDEV |
| `data-type="swell"` | Les lettres s'étirent autour de la souris | Titres de page |
| `data-type="wave"` | Une vague de couleur traverse le texte | Titres de section, noms des missions |
| `data-type="magnet"` | L'élément suit légèrement la souris | Boutons importants |

- `data-type-zone` sur un parent : survoler tout le bloc déclenche l'effet du texte qu'il contient.
- Réserver ces attributs à un élément qui ne contient que du texte simple, et sans `data-lines` ni `data-wipe`.
- Couleurs du nom : `DUSK`, dans `type.ts`. Vitesses : `duration` et `stagger` de chaque effet.
- Le soulignement des liens est en CSS : `.trace`, `.link` et la navigation, dans « Living type » de `globals.css`.
- Sur écran tactile, un appui joue l'effet une fois. Avec le mouvement réduit, rien ne se déclenche.

## Économies

- Tout s'arrête quand le décor sort de l'écran ou que l'onglet est inactif.
- Aucune lecture de mise en page pendant une image, seulement au démarrage et au redimensionnement.
- Sur une machine lente, la scène s'allège seule (attribut `data-lite`).
- Avec `prefers-reduced-motion`, l'image reste fixe et l'intro ne joue pas.
