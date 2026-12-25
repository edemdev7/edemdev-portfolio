# Blog Studio

L'espace privé du blog, à l'adresse `/admin`. Ce guide couvre la base de données, la connexion, les articles, l'éditeur, les images, la traduction et les pages publiques.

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

### 4. Relier les images

1. Dans Vercel, onglet **Storage**, créez un stockage **Blob**.
2. Choisissez l'accès **Public** et une région en Europe. Ces deux choix sont définitifs : un stockage privé ne pourrait pas afficher les images aux visiteurs.
3. Reliez-le au projet (onglet **Projects** du stockage, puis **Connect to Project**). Vercel ajoute `BLOB_STORE_ID`. Déployez à nouveau.
4. Pour importer aussi depuis votre ordinateur, cochez **Add a read-write token env var to this connection**, puis copiez `BLOB_READ_WRITE_TOKEN` dans `.env.local`. Évitez `vercel env pull` : la commande remplace le fichier `.env.local`.

Limites du plan gratuit : 1 Go d'images et 2 000 envois par mois. Une image compte jusqu'à quatre envois, un par taille. Vercel prévient par email avant la limite ; au-delà, le stockage est coupé pendant 30 jours.

### 5. Relier la traduction automatique

1. Ouvrez [Google AI Studio](https://aistudio.google.com/apikey) avec votre compte Google, puis créez une clé API. Le palier gratuit suffit pour un blog.
2. Ajoutez-la sous le nom `GEMINI_API_KEY` dans `.env.local` et dans Vercel (**Settings**, **Environment Variables**), puis déployez à nouveau.

Avec le palier gratuit, Google peut utiliser les textes envoyés pour améliorer ses produits. Seuls partent les textes à traduire : ceux d'un article au moment de le publier, ou de « Traduire maintenant ». Pour l'éviter, activez la facturation dans AI Studio, ou utilisez DeepL avec `DEEPL_API_KEY`.

Sans clé, tout fonctionne et l'anglais s'écrit à la main.

### 6. Une base séparée pour les essais (conseillé)

Avec le même `DATABASE_URL` partout, un article publié depuis votre ordinateur est publié sur le vrai site. Pour essayer sans risque :

1. Ouvrez la base dans Neon, puis **Branches** et **New branch**. Nommez-la `essais`, gardez les données du parent, et désactivez **Auto-delete**.
2. Cliquez sur **Connect**, choisissez la branche `essais` et copiez l'adresse dans `DATABASE_URL` de `.env.local`. Mettez l'adresse directe, sans `-pooler`, dans `DATABASE_URL_UNPOOLED`.
3. Lancez `npm run db:migrate`.

Votre compte est copié avec la branche : même mot de passe, même double vérification.

| Sur votre ordinateur | Articles | Images |
| --- | --- | --- |
| Branche `essais`, sans jeton Blob | Séparés du site | Séparées du site |
| Base du site, avec jeton Blob | Ceux du site | Celles du site |
| Base du site, sans jeton Blob | Ceux du site | À éviter : elles manqueraient en ligne |

## Écrire

- **Enregistrement.** Chaque modification est enregistrée après une seconde de pause. Sans connexion, le texte reste sur l'appareil et repart au retour du réseau.
- **Brouillon et version en ligne.** Modifier un article publié ne change rien sur le site avant **Mettre à jour**. **Revenir à la version en ligne** annule les modifications.
- **Deux onglets.** Le second est prévenu et choisit quelle version garder. L'autre va dans l'historique.
- **Programmation.** L'heure est celle du Bénin, où que soit le serveur.
- **Adresse.** Elle suit le titre jusqu'à la première publication. Après un changement, l'ancienne est conservée pour rediriger les visiteurs.
- **Pour publier**, il faut un titre, une description, un contenu, une couverture et une catégorie. L'anglais se fait tout seul.
- **Images.** JPEG, PNG, WebP, AVIF ou GIF. Les grandes photos sont réduites avant l'envoi. Chaque image est redessinée en WebP, sans lieu de prise de vue ni autre donnée cachée. Une image utilisée ne peut pas être supprimée.

## L'éditeur

- **Raccourcis** : `Ctrl+B`, `Ctrl+I`, `Ctrl+U`, `Ctrl+K` pour un lien, `Ctrl+Z` et `Ctrl+Maj+Z`, `Ctrl+S`. En début de ligne : `## ` pour un titre, `- ` pour une liste, `> ` pour une citation, ` ```ts ` pour du code.
- **Titres** : « Titre 1 » à « Titre 4 ». Le titre de l'article reste le seul h1 de la page ; Titre 1 devient donc un h2 pour Google.
- **Images** : bouton Image, glisser-déposer ou coller. Cliquez sur une image pour régler sa taille, son côté et sa description.
- **Vidéos** : YouTube, Vimeo et Dailymotion. Rien n'est demandé à ces sites avant que le lecteur appuie sur lecture.
- **Collage** depuis Word, Google Docs ou une page web : la structure est gardée, les polices et les couleurs d'origine sont laissées de côté. Les images distantes sont à importer.
- **Affichage** : Écrire, Côte à côte (grand écran) ou Aperçu.
- **Historique** (menu à trois points) : une version toutes les dix minutes au plus, et chaque publication. Reprendre une version met l'actuelle dans l'historique.

`src/lib/blog/format.ts` décrit tout ce qu'un article peut contenir : blocs, polices, tailles, couleurs, langages, vidéos. Les couleurs et les polices y sont des noms, définis dans `src/components/blog/article.css` : les changer là restyle tous les articles. Le même fichier nettoie chaque enregistrement, et `ArticleBody.tsx` affiche les articles sans jamais injecter de HTML.

## La version anglaise

- **Rien à faire.** Le français est mis en ligne tout de suite. L'anglais suit, en général en moins d'une minute, même si la page est fermée. L'ancienne version anglaise reste en place pendant ce temps.
- **Ce qui est traduit** : titre, sous-titre, descriptions, texte, légendes, noms des catégories et des tags, descriptions des images. Les blocs de code restent tels quels, commentaires compris.
- **Corriger.** Dans l'onglet Anglais, modifiez la phrase et mettez à jour. La correction est gardée tant que le paragraphe français ne change pas. Ajouter ou supprimer un paragraphe en anglais rend cette version manuelle ; « Traduire automatiquement » revient en arrière.
- **En cas de panne**, le français est en ligne et le studio propose de réessayer. Les paragraphes déjà traduits ne sont pas redemandés.
- **Relire** est utile pour un texte important : une traduction automatique peut se tromper.

`src/lib/translate/engine.ts` est le seul fichier qui connaît Gemini et DeepL. Quand Google retire un modèle, le suivant de la liste `MODELS` prend le relais.

## Les pages publiques

`/fr/blog` et `/en/blog` ne lisent que la table `article_live`. Une publication apparaît aussitôt, un article programmé dans les dix minutes. Si la base est arrêtée, les pages déjà vues restent en ligne ; seule la recherche s'arrête.

- Changer de langue garde l'article. S'il n'est pas encore traduit, le lecteur arrive sur la liste.
- Une ancienne adresse redirige vers la nouvelle.
- Le nombre de vues s'affichera avec les statistiques.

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
- **Actions** (`src/lib/blog/actions.ts`) : session, puis données, puis travail. Le contenu est reconstruit à partir d'une liste d'éléments autorisés : un bloc inconnu est refusé, un attribut inconnu ou un lien dangereux disparaît.
- **En base** : mot de passe haché, clé et codes de secours chiffrés.

## Données

`src/db/schema.ts` décrit toutes les tables. Les brouillons (`article`, `article_translation`) et la version en ligne (`article_live`) sont séparés : le site public ne lira que la seconde.

Les articles désignent une image par son identifiant, jamais par une adresse. `src/lib/media/storage.ts` est le seul fichier qui connaît Vercel Blob.

## Plus tard, sur un VPS

Pour les images : copier les fichiers du stockage dans un dossier en gardant leurs chemins (`blog/…`), puis définir `STORAGE_DRIVER=local` et `MEDIA_DIR`. Aucun article n'est à modifier.

Pour la base : c'est un PostgreSQL standard. Il faudra exporter la base avec `pg_dump`, l'importer, puis changer `DATABASE_URL` et `BETTER_AUTH_URL` en gardant le même `BETTER_AUTH_SECRET`. Le serveur web placé devant le site devra remplacer l'en-tête `X-Forwarded-For` envoyé par le visiteur, sinon la limite d'essais pourrait être contournée. Caddy le fait par défaut.
