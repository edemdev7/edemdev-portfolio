# Blog Studio

L'espace privé du blog, à l'adresse `/admin`. Ce guide couvre le lot 1 : la base de données et la connexion.

## Mise en route

### 1. Créer la base dans Vercel

1. Ouvrez votre projet sur Vercel, puis l'onglet **Storage**.
2. Choisissez **Neon** (Postgres), le plan gratuit et une région en Europe, par exemple Francfort.
3. Reliez la base au projet `edemdev-portfolio`, pour tous les environnements. Vercel ajoute lui-même `DATABASE_URL` et `DATABASE_URL_UNPOOLED`.

### 2. Ajouter deux variables

Dans **Settings**, puis **Environment Variables** :

| Variable | Valeur |
| --- | --- |
| `BETTER_AUTH_SECRET` | Le résultat de `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"` |
| `BETTER_AUTH_URL` | `https://edemdev-portfolio.vercel.app`, pour l'environnement Production seulement |

Gardez une copie du secret : le changer ferme toutes les connexions et annule la double vérification.

### 3. Préparer votre ordinateur

Copiez dans `.env.local` les valeurs de `DATABASE_URL`, `DATABASE_URL_UNPOOLED` et `BETTER_AUTH_SECRET`. `BETTER_AUTH_URL` ne sert qu'en ligne : `npm run dev` l'ignore. Puis :

```bash
npm install
npm run db:migrate      # crée les tables
npm run admin:create    # crée votre compte
npm run dev
```

Ouvrez http://localhost:3000/admin et connectez-vous. La double vérification s'active à la première connexion.

## Commandes

| Commande | Rôle |
| --- | --- |
| `npm run db:migrate` | Applique les migrations en attente |
| `npm run db:generate` | Écrit une migration après un changement de `src/db/schema.ts` |
| `npm run admin:create` | Crée l'unique compte |
| `npm run admin:password` | Remplace un mot de passe oublié et ferme toutes les sessions |
| `npm run admin:reset-2fa` | Téléphone et codes de secours perdus |

Sur Vercel, chaque mise en production applique d'abord les migrations. Si une migration échoue, la version en ligne reste en place.

## Sécurité

- **Un seul compte.** L'inscription, la récupération par email et les connexions externes n'existent pas depuis l'extérieur (`src/app/api/auth`).
- **Vérification côté serveur.** Chaque page, action ou route du studio commence par `requireAdmin()` (`src/lib/admin.ts`). Le contrôle fait par `src/proxy.ts` évite seulement un chargement inutile : il ne protège rien à lui seul.
- **Double vérification obligatoire.** Rien ne s'ouvre avant son activation.
- **Essais limités** : 8 mots de passe par quart d'heure, 10 codes par tranche de 5 minutes.
- **En base** : mot de passe haché, clé et codes de secours chiffrés.

## Données

`src/db/schema.ts` décrit toutes les tables. Les brouillons (`article`, `article_translation`) et la version en ligne (`article_live`) sont séparés : le site public ne lira que la seconde.

## Plus tard, sur un VPS

Rien n'est propre à Vercel : c'est un PostgreSQL standard. Il faudra exporter la base avec `pg_dump`, l'importer, puis changer `DATABASE_URL` et `BETTER_AUTH_URL` en gardant le même `BETTER_AUTH_SECRET`. Le serveur web placé devant le site devra remplacer l'en-tête `X-Forwarded-For` envoyé par le visiteur, sinon la limite d'essais pourrait être contournée. Caddy le fait par défaut.
