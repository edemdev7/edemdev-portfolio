# Edemdev, portfolio d'Edem KPOMACHI

Une nuit à Cotonou, du coucher du soleil (18:52) à l'aube (06:50). Chaque page a son heure, et le ciel suit.
Next.js (App Router), TypeScript strict, Tailwind CSS, GSAP, Framer Motion, Lenis, Lucide.

## Démarrer

Il faut Node.js 20.12 ou plus récent.

```bash
npm install
cp .env.example .env.local
npm run dev            # http://localhost:3000
```

| Commande | Rôle |
| --- | --- |
| `npm run build` puis `npm start` | Version de production en local |
| `npm run typecheck` | Vérifie les types |
| `npm run placeholders` | Liste toutes les informations encore à confirmer |

## Variables d'environnement

| Variable | Rôle |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Adresse publique, pour le sitemap, les balises canoniques et Open Graph |
| `NEXT_PUBLIC_SHOW_PLACEHOLDERS` | `false` retire du site toutes les mentions « À confirmer ». À régler avant la mise en ligne |
| `RESEND_API_KEY` | Clé API Resend, pour le formulaire |
| `CONTACT_TO_EMAIL` | Adresse qui reçoit les messages |
| `CONTACT_FROM_EMAIL` | Expéditeur, sur un domaine vérifié dans Resend |
| `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` | Blog Studio, voir [docs/BLOG.md](docs/BLOG.md) |
| `GEMINI_API_KEY` | Version anglaise automatique des articles, voir le même guide |
| `BLOB_READ_WRITE_TOKEN` | Images du blog depuis votre ordinateur, voir le même guide |

Les variables `NEXT_PUBLIC_…` sont lues à la compilation : relancez un build après les avoir changées.

### Activer le formulaire de contact

1. Créez un compte sur https://resend.com et une clé API.
2. Vérifiez un domaine, puis utilisez une adresse de ce domaine dans `CONTACT_FROM_EMAIL`. Pour un simple essai, Resend fournit `onboarding@resend.dev`, qui n'écrit qu'à l'adresse de votre compte.
3. Renseignez les trois variables et redéployez.

Sans ces variables, le formulaire dit que le message n'est pas parti et propose de l'envoyer par email. Il n'affiche jamais un faux succès.
Protection anti-spam : champ piège, délai minimal de saisie, limite de 4 messages par tranche de 10 minutes et par adresse IP. Cette limite vit en mémoire, donc par instance du serveur ; pour une limite stricte, branchez un stockage partagé dans `src/app/api/contact/route.ts`.

## Déployer sur Vercel

1. Envoyez le projet sur GitHub.
2. Dans Vercel, importez le dépôt. Aucun réglage de build n'est nécessaire.
3. Ajoutez les variables ci-dessus dans Settings, puis Environment Variables.
4. Déployez. Pour remplacer l'ancien site, attribuez le domaine `edemdev7.vercel.app` à ce projet.

## Modifier le contenu

Tout est dans `src/data`. Les guides détaillés :

- [Projets, expériences, compétences, CV et traductions](docs/CONTENU.md)
- [Images et personnage](docs/IMAGES.md)
- [Animations et caméra](docs/ANIMATIONS.md)
- [Blog Studio : connexion, articles et images](docs/BLOG.md)

## Organisation

```
src/
  app/[locale]/      les pages (fr et en), 404 et erreur
  app/admin/         Blog Studio, l'espace privé
  app/api/           formulaire de contact et connexion
  components/        interface, classée par rubrique
  db/                schéma et accès à la base
  config/site.ts     nom, adresse, affichage des informations à confirmer
  data/              profil, expériences, formation, compétences, projets, liens, CV, rubriques
  i18n/              langues et textes d'interface
  lib/               dates, niveaux de compétence, SEO, validation, ambiance sonore
  proxy.ts           ajoute /fr ou /en aux adresses sans langue
drizzle/             migrations de la base
public/              personnage, décors, affiches des missions, CV
```

## Choix à connaître

- **Partage des animations** : GSAP gère la caméra, l'intro, les transitions de page et les titres. Framer Motion gère les composants. Aucun élément n'est animé par les deux à la fois.
- **Intro** : jouée une fois par navigateur, passable à tout moment (bouton, Échap ou défilement), absente si le visiteur demande moins d'animations. Le bouton « Revoir l'intro » est en pied de page.
- **Son** : coupé par défaut, synthétisé dans le navigateur (`src/lib/ambience.ts`). Aucun fichier audio, donc aucun droit à acquérir.
- **Pas de 3D** : React Three Fiber n'est pas installé. Les décors en SVG donnent la profondeur voulue pour une fraction du poids.
- **Icônes** : neutres, car les logos des technologies appartiennent à leurs marques.
- **Polices** : Anybody et Schibsted Grotesk, sous licence SIL Open Font, livrées avec le projet.
