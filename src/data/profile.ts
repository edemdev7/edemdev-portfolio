import { l } from "@/lib/text";

export const profile = {
  firstName: "Edem",
  lastName: "KPOMACHI",
  title: "Software Engineer",
  tagline: "Building systems. Creating possibilities.",
  location: l("Sèmè-Podji, Bénin", "Sèmè-Podji, Benin"),
  summary: l(
    "Ingénieur logiciel béninois spécialisé en backend. Je conçois des API, je relie des applications métier entre elles et je développe des modules Odoo.",
    "Benin-based software engineer focused on the backend. I design APIs, connect business applications to each other and build Odoo modules.",
  ),
  about: [
    l(
      "Je m'appelle Edem KPOMACHI. Je suis ingénieur logiciel au Bénin, et l'essentiel de mon travail se passe côté serveur : des API, des microservices, des modules Odoo et tout ce qui permet à des outils métier de se parler sans erreur.",
      "I'm Edem KPOMACHI, a software engineer in Benin. Most of my work happens on the server side: APIs, microservices, Odoo modules, and whatever it takes for business tools to talk to each other without errors.",
    ),
    l(
      "Depuis 2023, j'ai travaillé sur la gestion d'un office notarial, la gestion de stock et la facturation normalisée de PME, une plateforme entre coopératives et cultivateurs, et les applications de GARA. Chaque projet m'a appris la même chose : on construit un bon système quand on a compris le métier qu'il sert.",
      "Since 2023 I have worked on software for a notary's office, stock management and certified invoicing for small businesses, a platform linking cooperatives and farmers, and GARA's applications. Each project taught me the same thing: you build a good system once you understand the business it serves.",
    ),
  ],
  specialties: [
    { name: l("Backend", "Backend engineering"), text: l("API et microservices, surtout avec Spring Boot, Django et Laravel.", "APIs and microservices, mainly with Spring Boot, Django and Laravel.") },
    { name: l("Architecture logicielle", "Software architecture"), text: l("Le sujet de ma licence, et ma façon d'aborder un projet : découper avant de coder.", "The subject of my degree, and how I approach a project: divide it up before writing code.") },
    { name: l("Solutions d'entreprise et Odoo", "Enterprise solutions and Odoo"), text: l("Modules natifs, intégration d'API, stock, comptabilité et facturation.", "Native modules, API integration, stock, accounting and invoicing.") },
    { name: l("IA et données", "AI and data"), text: l("Un centre d'intérêt commencé en stage, avec le NLP et l'analyse de sentiment.", "An interest that started during an internship, with NLP and sentiment analysis.") },
  ],
  approach: [
    { name: l("Comprendre le métier", "Understand the business"), text: l("Une facture, un stock ou une tontine ont des règles. Je les clarifie avec ceux qui les appliquent avant d'écrire la première route.", "An invoice, a stock or a savings circle has rules. I clarify them with the people who apply them before writing the first route.") },
    { name: l("Garder le code testable", "Keep the code testable"), text: l("Des responsabilités séparées, des entrées validées et des tests là où une erreur coûterait cher.", "Separate responsibilities, validated inputs, and tests where a mistake would be expensive.") },
    { name: l("Livrer et suivre", "Ship and follow up"), text: l("Docker, déploiement, puis maintenance. Le travail continue une fois en production.", "Docker, deployment, then maintenance. The work goes on once it is in production.") },
  ],
  objectives: [
    l("Concevoir des systèmes backend de plus en plus exigeants.", "Design increasingly demanding backend systems."),
    l("Approfondir l'IA, l'analyse de données et le NLP.", "Go further into AI, data analysis and NLP."),
  ],
  languages: [
    { name: l("Français", "French"), level: l("Courant", "Fluent") },
    { name: l("Anglais", "English"), level: l("Intermédiaire", "Intermediate") },
  ],
  community: {
    name: "Python Bénin",
    role: l("Équipe d'organisation du Code Challenge", "Code Challenge organising team"),
    text: l("Je participe à l'organisation de compétitions de programmation.", "I help organise competitive programming contests."),
  },
  /** Every use of the character. See docs/IMAGES.md for sizes. */
  images: {
    full: { src: "/character/edem-full.webp", width: 1600, height: 1542 },
    portrait: { src: "/character/edem-portrait.webp", width: 1200, height: 1500 },
    card: { src: "/character/edem-card.webp", width: 800, height: 800 },
  },
};
