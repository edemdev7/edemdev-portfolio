# Remplacer les images

Gardez les mêmes noms de fichier et rien d'autre n'est à changer. Si les dimensions diffèrent, mettez-les à jour dans `src/data/profile.ts`.

## Le personnage (`public/character`)

| Fichier | Usage | Dimensions | Format |
| --- | --- | --- | --- |
| `edem-full.webp` | Accueil et intro, plein écran | 1600 × 1542 | WebP **transparent**, buste coupé net en bas, tête à environ 1 % du haut |
| `edem-portrait.webp` | Page Character | 1200 × 1500 (4:5) | WebP avec décor |
| `edem-card.webp` | Carte de profil, emplacement de sauvegarde | 800 × 800 | WebP avec décor, visage centré |
| `/og.jpg` (dans `public`) | Aperçu sur les réseaux | 1200 × 630 | JPG, moins de 300 Ko |

Le personnage est un dessin original en style cartoon. Les yeux, les sourcils, le nez, la bouche et la mâchoire sont placés sur les points relevés sur la vraie photo d'Edem. Le haut porte un motif wax dessiné pour ce site.

Pour le remplacer par une autre illustration, transmettez à l'illustrateur la photo d'origine, les dimensions ci-dessus et la lumière : orange à droite, turquoise à gauche.

L'accueil affiche d'abord `edem-full.webp`, puis les calques animés de `public/character/rig`. Si vous changez l'illustration, changez les deux, ou supprimez le bloc `{load && …}` dans `src/components/home/Character.tsx` pour garder une image fixe.

## Captures des missions (`public/missions`)

1. Format conseillé : environ 1880 × 820, WebP ou PNG, sans donnée personnelle visible.
2. Déposez le fichier, par exemple `public/missions/paykko-accueil.webp`.
3. Ajoutez-le dans `src/data/projects.ts` :

```ts
screenshots: [
  { src: "/missions/paykko-accueil.webp", width: 1880, height: 820, alt: l("Accueil de Paykko", "Paykko home screen") },
],
```

La galerie apparaît sur la page de la mission. Pour remplacer aussi l'affiche, changez `poster`.

## Décors (`public/scenes`)

Des SVG originaux, dessinés sur une base de 1600 px de large, avec l'horizon à 62 % de la hauteur. Leur placement est dans `src/components/scene/Scene.tsx`.
