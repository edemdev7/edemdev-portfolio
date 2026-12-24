# Modifier le contenu

Les textes bilingues s'écrivent avec `l("français", "English")`.
Une information à vérifier s'écrit avec `todo("français", "English")` : elle porte l'étiquette « À confirmer ». Une fois l'information sûre, remplacez `todo` par `l`. `npm run placeholders` donne la liste de ce qui reste.

## Ajouter une mission

Dans `src/data/projects.ts`, copiez un bloc existant dans `projects`. L'ordre de la liste donne les numéros de mission.

```ts
{
  slug: "mon-projet",                    // adresse : /fr/projects/mon-projet
  name: "Mon projet",
  type: l("Application web", "Web application"),
  status: "live",                        // live, development ou archived
  owner: "Nom de l'éditeur",
  pitch: l("…", "…"),
  problem: l("…", "…"),
  solution: l("…", "…"),
  features: [l("…", "…")],
  role: [l("…", "…")],
  stack: ["Spring Boot", "PostgreSQL"],  // null tant que ce n'est pas confirmé
  criteria: ["money", "integration"],    // une étoile par critère
  poster: "/missions/mon-projet.svg",    // SVG, WebP ou JPG
  screenshots: [],
  demo: "https://…",                     // facultatif
  github: "https://…",                   // facultatif
}
```

La page, la carte, le sitemap et les deux langues suivent automatiquement. Un lien absent ne laisse aucun bouton vide.

### Les étoiles de difficulté

Le nombre d'étoiles n'est jamais saisi à la main : c'est le nombre de critères remplis, parmi cinq.

| Critère | Signification |
| --- | --- |
| `money` | Gère de l'argent |
| `rules` | Suit des règles externes, fiscales ou d'identité |
| `integration` | Relie plusieurs systèmes |
| `countries` | Sert plusieurs pays |
| `platforms` | Fonctionne sur plusieurs supports |

## Mettre à jour les expériences

Dans `src/data/experiences.ts`, la plus récente en premier. Les dates s'écrivent `"2025-02"`, et `end: null` signifie « en cours ». La frise et les durées se calculent seules.
Lien direct vers une expérience : `/fr/experience?m=gara`.

Pour afficher un résultat, ajoutez `results` à l'expérience. La rubrique « Résultats » n'apparaît que si elle est remplie :

```ts
results: [l("…", "…")],
```

La formation est dans `src/data/education.ts`.

## Compétences et niveaux

Le niveau vient du champ `skills` des expériences :

- deux expériences ou plus : maîtrisée ;
- une expérience ou une formation : pratiquée ;
- aucune : à confirmer.

Pour imposer un niveau, ajoutez `level: "core"`, `"practiced"` ou `"interest"` à la compétence dans `src/data/skills.ts`.

## CV

1. Déposez le PDF dans `public/cv`.
2. Complétez sa ligne dans `src/data/cv.ts` : fichier, pages, poids, date.

Tant que `file` vaut `null`, l'emplacement s'affiche vide, sans bouton.
**Le CV est public et téléchargeable.** Relisez-le avant : il ne doit contenir ni projet confidentiel, ni numéro d'une autre personne.

## Coordonnées

Toutes dans `src/data/socials.ts`.

## Traductions

- Boutons, titres et messages : `src/i18n/translations.ts`. TypeScript signale toute clé manquante en anglais.
- Contenu (projets, expériences, profil) : à côté de la donnée, avec `l(…)`.

Pour ajouter une langue : complétez `src/i18n/config.ts`, `src/i18n/translations.ts` et le type `L10n` dans `src/lib/text.ts`. TypeScript indique ensuite chaque texte à traduire.

## Heures et couleurs des pages

`src/data/sections.ts` : pour chaque rubrique, son heure, son ciel (cinq couleurs, du zénith à l'horizon), la mer, le fond, l'accent et la position du soleil ou de la lune.
