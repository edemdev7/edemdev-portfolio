import { l, type L10n } from "@/lib/text";

/** One star per criterion met. The mission page says which ones, so the rating is never decorative. */
export const criteria = {
  money: l("Gère de l'argent : paiements, facturation ou épargne", "Handles money: payments, invoicing or savings"),
  rules: l("Suit des règles externes : normes fiscales ou contrôle d'identité", "Follows external rules: tax standards or identity checks"),
  integration: l("Relie plusieurs systèmes entre eux", "Connects several systems"),
  countries: l("Sert des utilisateurs dans plusieurs pays", "Serves users in several countries"),
  platforms: l("Fonctionne sur plusieurs supports", "Runs on several platforms"),
} satisfies Record<string, L10n>;
export type Criterion = keyof typeof criteria;

export type Project = {
  slug: string;
  name: string;
  type: L10n;
  status: "live" | "development" | "archived";
  owner: string;
  pitch: L10n;
  problem: L10n;
  solution: L10n;
  features: L10n[];
  role: L10n[];
  /** Plain names: a mission can use a technology that is not on the Skills page. */
  stack: string[] | null;
  criteria: Criterion[];
  poster: string;
  /** Files in public/missions, with a description of each. The gallery appears when the list has entries. */
  screenshots: { src: string; width: number; height: number; alt: L10n }[];
  demo?: string;
  github?: string;
  facts?: { source: string; items: L10n[] };
};

/** Mission numbers follow this order. */
export const projects: Project[] = [
  {
    slug: "oloroun", name: "Oloroun", type: l("Boutique de jeux vidéo", "Video game store"), status: "live", owner: "GARA",
    pitch: l("Une boutique de jeux vidéo avec son launcher, qui met en avant les jeux créés en Afrique.", "A video game store with its own launcher, giving games made in Africa a place up front."),
    problem: l(
      "Les jeux des studios africains sont peu visibles dans les grandes boutiques, et y payer en francs CFA est rarement simple.",
      "Games from African studios get little visibility in the major stores, where paying in CFA francs is rarely simple.",
    ),
    solution: l(
      "Oloroun réunit une boutique web, avec des prix en FCFA et une sélection de jeux faits en Afrique, et un launcher qui installe et lance les jeux achetés.",
      "Oloroun combines a web store, with prices in CFA francs and a selection of games made in Africa, and a launcher that installs and runs purchased games.",
    ),
    features: [
      l("Catalogue par genre, nouveautés et sélections", "Catalogue by genre, new releases and curated picks"),
      l("Achat à l'unité ou accès par pass", "Individual purchase or access through a pass"),
      l("Liste de souhaits et bibliothèque personnelle", "Wishlist and personal library"),
      l("Launcher pour installer et lancer les jeux", "Launcher to install and run games"),
      l("Interface en plusieurs langues", "Interface in several languages"),
    ],
    role: [
      l("Backend de la gestion des jeux", "Backend for game management"),
      l("Backend de la gestion des utilisateurs", "Backend for user management"),
      l("Backend des paiements", "Backend for payments"),
    ],
    stack: ["Spring Boot", "Docker"], criteria: ["money", "integration", "platforms"],
    poster: "/missions/oloroun.svg", screenshots: [
      { src: "/missions/oloroun-boutique.webp", width: 1886, height: 822, alt: l("Boutique Oloroun avec un jeu mis en avant et les nouvelles sorties", "Oloroun store with a featured game and new releases") },
      { src: "/missions/oloroun-launcher.webp", width: 1884, height: 822, alt: l("Page de téléchargement du launcher Oloroun", "Oloroun launcher download page") },
    ], demo: "https://www.oloroun.com/fr/discover",
  },
  {
    slug: "iwo-stock", name: "IWO Stock", type: l("Gestion de stock", "Stock management"), status: "live", owner: "IWO Group SARL",
    pitch: l("La gestion de stock des PME, reliée en direct à leur comptabilité et à leurs factures.", "Stock management for small businesses, wired straight into their accounts and invoices."),
    problem: l(
      "Quand le stock et la comptabilité vivent dans deux outils, chaque mouvement se saisit deux fois et les écarts s'accumulent.",
      "When stock and accounting live in separate tools, every movement is entered twice and discrepancies pile up.",
    ),
    solution: l(
      "Une API de gestion de stock pour les PME déjà clientes d'IWO : chaque action sur le stock apparaît en comptabilité, et chaque vente produit sa facture.",
      "A stock management API for businesses already using IWO: every stock action shows up in the accounts, and every sale produces its invoice.",
    ),
    features: [
      l("Suivi des entrées, des sorties et des ventes", "Tracking of stock in, stock out and sales"),
      l("Report des mouvements en comptabilité", "Movements carried over to the accounts"),
      l("Facturation normalisée des ventes", "Certified invoicing of sales"),
      l("Accès avec le compte IWO existant", "Access with an existing IWO account"),
    ],
    role: [
      l("Développement, déploiement et maintenance de l'API de gestion de stock", "Development, deployment and maintenance of the stock management API"),
      l("Développement du module de facturation normalisée", "Development of the certified invoicing module"),
      l("Intégration de la comptabilité à la gestion de stock", "Integration of accounting into stock management"),
    ],
    stack: ["Django", "Python"], criteria: ["money", "rules", "integration"],
    poster: "/missions/iwo-stock.svg", screenshots: [
      { src: "/missions/iwo-conformite.webp", width: 1884, height: 822, alt: l("Page Conformité du site IWO, la plateforme reliée à IWO Stock", "Compliance page of the IWO site, the platform IWO Stock connects to") },
      { src: "/missions/iwo-accueil.webp", width: 1670, height: 530, alt: l("Accueil du site IWO, la plateforme reliée à IWO Stock", "Home page of the IWO site, the platform IWO Stock connects to") },
    ], demo: "https://iwo.bj/",
  },
  {
    slug: "gara-store", name: "Gara Store", type: l("Distribution de contenus", "Content distribution"), status: "live", owner: "GARA",
    pitch: l("Jeux, bandes dessinées, webtoons et animations dans une même boutique panafricaine.", "Games, comics, webtoons and animations in a single pan-African store."),
    problem: l(
      "Les créateurs de contenus numériques ont besoin d'un canal qui les distribue et les rémunère sur le marché africain.",
      "Digital content creators need a channel that distributes their work and pays them on the African market.",
    ),
    solution: l(
      "Une plateforme et une boutique d'applications panafricaine consacrées à la distribution et à la monétisation de contenus numériques.",
      "A pan-African platform and app store dedicated to distributing and monetising digital content.",
    ),
    features: [
      l("Jeux, bandes dessinées, webtoons et animations", "Games, comics, webtoons and animations"),
      l("Mises en avant et classements par genre", "Featured titles and genre rankings"),
      l("Fiches avec note et présentation", "Title pages with ratings and descriptions"),
    ],
    role: [
      l("Gestion des jeux côté backend", "Game management on the backend"),
      l("Intégration des API dans le frontend Angular", "API integration in the Angular frontend"),
    ],
    stack: ["Spring Boot", "AWS", "Angular", "Redis"], criteria: ["money", "integration", "countries"],
    poster: "/missions/gara-store.svg", screenshots: [
      { src: "/missions/gara-store-accueil.webp", width: 1886, height: 822, alt: l("Accueil de Gara Store avec les contenus en vedette", "Gara Store home page with featured content") },
      { src: "/missions/gara-store-webtoons.webp", width: 1876, height: 822, alt: l("Rubrique Webtoon de Gara Store", "Webtoon section of Gara Store") },
    ], demo: "https://www.gara.store/",
  },
  {
    slug: "paykko", name: "Paykko", type: l("Finance mobile", "Mobile finance"), status: "live", owner: "GARA",
    pitch: l("La tontine et l'épargne collective, depuis un téléphone et un compte Mobile Money.", "Group savings circles, run from a phone and a Mobile Money account."),
    problem: l(
      "La tontine repose sur la confiance et souvent sur un cahier : difficile de savoir qui a cotisé, et de participer à distance.",
      "Savings circles run on trust and often on a notebook: it is hard to know who has paid, or to take part from afar.",
    ),
    solution: l(
      "Une application mobile pour épargner seul ou en groupe. Montants, participants et ordre de passage sont fixés au départ, et chaque cotisation laisse une trace.",
      "A mobile app for saving alone or as a group. Amounts, members and payout order are set at the start, and every contribution leaves a record.",
    ),
    features: [
      l("Épargne libre, par objectif ou avec discipline", "Flexible, goal-based or disciplined saving"),
      l("Tontines entre proches, même de pays différents", "Savings circles with friends and family, even across countries"),
      l("Dépôts et retraits par Mobile Money", "Mobile Money deposits and withdrawals"),
      l("Reçu automatique et historique complet", "Automatic receipts and full history"),
      l("Score de confiance fondé sur la régularité", "Trust score based on regular saving"),
    ],
    role: [
      l("Vérification d'identité des utilisateurs (KYC)", "User identity verification (KYC)"),
      l("Système de notifications", "Notification system"),
      l("Plusieurs parties du cœur de l'application", "Several parts of the application core"),
    ],
    stack: ["Spring Boot", "AWS", "Docker", "Firebase"], criteria: ["money", "rules", "integration", "countries"],
    poster: "/missions/paykko.svg", screenshots: [
      { src: "/missions/paykko-accueil.webp", width: 1884, height: 822, alt: l("Accueil de Paykko avec des exemples d'épargne et de tontine", "Paykko home page with sample savings and savings circles") },
      { src: "/missions/paykko-epargne.webp", width: 1884, height: 822, alt: l("Présentation de l'épargne et des chiffres publiés par Paykko", "Paykko's savings overview and published figures") },
    ], demo: "https://paykko.com/",
    facts: { source: "paykko.com", items: [l("Plus de 100 000 téléchargements", "More than 100,000 downloads"), l("Disponible dans plus de 10 pays", "Available in more than 10 countries")] },
  },
];

export const project = (slug: string) => projects.find((p) => p.slug === slug);
export const missionNumber = (slug: string) => String(projects.findIndex((p) => p.slug === slug) + 1).padStart(3, "0");
